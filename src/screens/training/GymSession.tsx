import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, ArrowDown, ArrowUp, Check, Ellipsis, Info, Minus, Plus, Trash2, Trophy, X } from 'lucide-react';
import { db, profileData } from '../../db/db';
import { useApp } from '../../hooks/useApp';
import { useNow } from '../../hooks/useNow';
import { useWakeLock } from '../../hooks/useWakeLock';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TextField } from '../../components/form';
import { formatDecimal, LIMITATION_OPTIONS, labelOf, parseDecimal, type LimitationArea } from '../../profile/model';
import { formatDate } from '../../lib/dates';
import { formatClock, formatRest } from '../../lib/time';
import { sounds, unlockAudio } from '../../lib/sound';
import { defaultRestSec, EQUIPMENT, findExercise, isBodyweight, MUSCLES, type Exercise } from '../../training/exercises';
import { describeRecord, formatSet, recordsInWorkout, type RecordKind } from '../../training/records';
import {
  addCustomExercise,
  deleteWorkout,
  exerciseHistory,
  finishedCopy,
  listCustomExercises,
  recentExerciseIds,
  saveWorkout,
  type ExerciseHistory,
} from '../../training/repo';
import { newId, RIR_HINT, rpeLabel, RPE_HINT, type GymEntry, type GymSet, type GymWorkout } from '../../training/model';
import { gymStats } from '../../training/summary';
import { LiveHeader, ScalePicker } from '../../training/ui';
import { ExercisePicker } from './ExercisePicker';
import { formatRange, formatRir } from '../../plan/model';
import { sideLabel } from '../../plan/ui';

/*
 * Gym-Einheit: live mitschreiben (Status "aktiv") oder nachträglich bearbeiten (Status "fertig").
 *
 * Live: Satz abhaken -> Pausentimer startet, Bestleistung wird gefeiert.
 * Bearbeiten: einfache Tabelle ohne Haken und ohne Timer; alle Sätze mit Wiederholungen zählen.
 * Jede Änderung wird sofort gespeichert.
 */

const REST_STEP = 15;
const REST_MIN = 0;
const REST_MAX = 600;
const EMPTY_HISTORY: ExerciseHistory = { sets: new Map(), last: new Map(), sessions: new Map() };

export function GymSession({ initial }: { initial: GymWorkout }) {
  const { profileId, profile } = useApp();
  const navigate = useNavigate();
  const [w, setW] = useState(initial);
  const ref = useRef(initial);
  const live = w.status === 'aktiv';

  /** Änderung anwenden und sofort speichern. */
  const update = useCallback((fn: (w: GymWorkout) => GymWorkout) => {
    const next = fn(ref.current);
    ref.current = next;
    setW(next);
    void saveWorkout(db, next);
  }, []);

  const custom = useLiveQuery(() => listCustomExercises(db, profileId), [profileId]);
  const exerciseOf = useCallback((id: string) => findExercise(id, custom ?? []), [custom]);
  const limitations = profileData(profile).limitations;

  // Frühere Sätze der Übungen dieser Einheit (für "Letztes Mal" und Bestleistungen).
  const ids = [...new Set(w.entries.map((e) => e.exerciseId))];
  const idsKey = ids.join('|');
  const [history, setHistory] = useState<ExerciseHistory>(EMPTY_HISTORY);
  useEffect(() => {
    void exerciseHistory(db, profileId, ids, w.startedAt, w.id).then(setHistory);
    // ids ändern sich genau dann, wenn idsKey sich ändert
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, profileId, w.startedAt, w.id]);

  const records = useMemo(() => recordsInWorkout(w, history.sets, exerciseOf), [w, history, exerciseOf]);

  const now = useNow(250, live);
  const wakeLock = useWakeLock(live);

  const [picker, setPicker] = useState<{ recent: string[] } | null>(null);
  const [celebration, setCelebration] = useState<{ exercise: string; text: string } | null>(null);
  const [restOver, setRestOver] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [rpe, setRpe] = useState<number | undefined>(w.rpe);
  const [note, setNote] = useState(w.note ?? '');
  const [message, setMessage] = useState<string | null>(null);

  /* ---------- Pausentimer ---------- */
  const notifiedRest = useRef<number | null>(null);
  useEffect(() => {
    const rest = w.rest;
    if (!live || !rest || now < rest.endsAt) return;
    // Ton nur, wenn das Ende gerade eben war (nicht nach Stunden beim Wiederöffnen).
    if (now - rest.endsAt < 3000 && notifiedRest.current !== rest.endsAt) {
      notifiedRest.current = rest.endsAt;
      sounds.restDone();
      setRestOver(true);
    }
    update((x) => ({ ...x, rest: undefined }));
  }, [now, live, w.rest, update]);

  useEffect(() => {
    if (!restOver) return;
    const t = window.setTimeout(() => setRestOver(false), 5000);
    return () => window.clearTimeout(t);
  }, [restOver]);

  useEffect(() => {
    if (!celebration) return;
    const t = window.setTimeout(() => setCelebration(null), 4500);
    return () => window.clearTimeout(t);
  }, [celebration]);

  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(() => setMessage(null), 3500);
    return () => window.clearTimeout(t);
  }, [message]);

  /* ---------- Änderungen ---------- */
  const changeEntry = (entryId: string, fn: (e: GymEntry) => GymEntry | null) =>
    update((x) => ({
      ...x,
      entries: x.entries.flatMap((e) => {
        if (e.id !== entryId) return [e];
        const next = fn(e);
        return next ? [next] : [];
      }),
    }));

  const changeSet = (entryId: string, setId: string, field: 'weightKg' | 'reps' | 'rir', value: number | undefined) =>
    changeEntry(entryId, (e) => {
      const index = e.sets.findIndex((s) => s.id === setId);
      const old = e.sets[index]?.[field];
      return {
        ...e,
        sets: e.sets.map((s, i) => {
          if (i === index) return { ...s, [field]: value };
          // Gewicht in die folgenden Sätze übernehmen, wenn sie gleich waren (live nur in noch offene Sätze).
          if (field === 'weightKg' && i > index && (!s.done || !live) && Object.is(s.weightKg, old)) return { ...s, weightKg: value };
          return s;
        }),
      };
    });

  const toggleDone = (entry: GymEntry, set: GymSet) => {
    unlockAudio();
    const exercise = exerciseOf(entry.exerciseId);
    if (set.done) {
      changeEntry(entry.id, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === set.id ? { ...s, done: false, doneAt: undefined } : s)) }));
      return;
    }
    if (!set.reps) {
      setMessage(exercise.unit === 'sek' ? 'Trag zuerst die Sekunden ein.' : 'Trag zuerst die Wiederholungen ein.');
      return;
    }
    const at = Date.now();
    const next: GymWorkout = {
      ...ref.current,
      entries: ref.current.entries.map((e) =>
        e.id !== entry.id ? e : { ...e, sets: e.sets.map((s) => (s.id === set.id ? { ...s, done: true, doneAt: at } : s)) },
      ),
      // Pause 0 (z. B. erste Übung im Supersatz): kein Timer, direkt weiter.
      rest: entry.restSec > 0 ? { endsAt: at + entry.restSec * 1000, totalSec: entry.restSec } : undefined,
    };
    update(() => next);
    setRestOver(false);
    const kind = recordsInWorkout(next, history.sets, exerciseOf).get(set.id);
    if (kind) {
      sounds.record();
      setCelebration({ exercise: exercise.name, text: describeRecord(kind, set, exercise) });
    }
  };

  const addSet = (entry: GymEntry) =>
    changeEntry(entry.id, (e) => {
      const last = e.sets[e.sets.length - 1];
      return { ...e, sets: [...e.sets, { id: newId(), weightKg: last?.weightKg, reps: last?.reps, done: !live }] };
    });

  const removeSet = (entry: GymEntry) => changeEntry(entry.id, (e) => ({ ...e, sets: e.sets.slice(0, -1) }));

  const changeRest = (entry: GymEntry, delta: number) =>
    changeEntry(entry.id, (e) => ({ ...e, restSec: Math.min(REST_MAX, Math.max(REST_MIN, e.restSec + delta)) }));

  const moveEntry = (entryId: string, dir: -1 | 1) =>
    update((x) => {
      const i = x.entries.findIndex((e) => e.id === entryId);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= x.entries.length) return x;
      const entries = [...x.entries];
      [entries[i], entries[j]] = [entries[j], entries[i]];
      return { ...x, entries };
    });

  const addExercise = async (exercise: Exercise) => {
    setPicker(null);
    const h = await exerciseHistory(db, profileId, [exercise.id], ref.current.startedAt, ref.current.id);
    const last = h.last.get(exercise.id);
    // Vorschlag: Sätze wie beim letzten Mal, sonst 3 leere Sätze.
    const sets: GymSet[] = last
      ? last.sets.map((s) => ({ id: newId(), weightKg: s.weightKg, reps: s.reps, done: !live }))
      : [0, 1, 2].map(() => ({ id: newId(), done: !live }));
    update((x) => ({ ...x, entries: [...x.entries, { id: newId(), exerciseId: exercise.id, restSec: defaultRestSec(exercise), sets }] }));
    requestAnimationFrame(() => document.querySelector('.entry:last-of-type')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const openPicker = async () => {
    unlockAudio();
    setPicker({ recent: await recentExerciseIds(db, profileId) });
  };

  /* ---------- Beenden ---------- */
  const doneCount = w.entries.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  const openCount = w.entries.reduce((n, e) => n + e.sets.filter((s) => !s.done && s.reps).length, 0);

  const finish = async () => {
    if (doneCount === 0) {
      await deleteWorkout(db, w.id);
      navigate('/training', { replace: true });
      return;
    }
    const done = finishedCopy(ref.current, Date.now()) as GymWorkout;
    await saveWorkout(db, { ...done, rpe, note: note.trim() || undefined });
    navigate(`/training/einheit/${w.id}?neu=1`, { replace: true });
  };

  /** Bearbeiten abschließen: Sätze ohne Wiederholungen und leere Übungen entfernen. */
  const finishEdit = async () => {
    const x = ref.current;
    const entries = x.entries
      .map((e) => ({ ...e, sets: e.sets.filter((s) => s.reps).map((s) => ({ ...s, done: true })) }))
      .filter((e) => e.sets.length > 0);
    await saveWorkout(db, { ...x, entries });
    navigate(`/training/einheit/${x.id}`, { replace: true });
  };

  const discard = async () => {
    await deleteWorkout(db, w.id);
    navigate('/training', { replace: true });
  };

  const stats = gymStats(w, exerciseOf);
  const recordCount = records.size;

  return (
    <main className={`screen live${live ? '' : ' is-edit'}`}>
      {live ? (
        <LiveHeader
          title={w.plan?.label ?? 'Gym'}
          clock={formatClock((now - w.startedAt) / 1000)}
          wakeLock={wakeLock}
          onBack={() => navigate('/training')}
          onFinish={() => setFinishing(true)}
        />
      ) : (
        <LiveHeader title="Sätze bearbeiten" clock={formatDate(w.startedAt)} onBack={() => navigate(`/training/einheit/${w.id}`)} onFinish={() => void finishEdit()} finishLabel="Fertig" />
      )}

      {w.entries.length === 0 && (
        <p className="screen-intro live-empty">
          {live ? 'Füg deine erste Übung hinzu. Die Werte vom letzten Mal schlägt die App automatisch vor.' : 'Noch keine Übungen. Füg hinzu, was du gemacht hast.'}
        </p>
      )}

      {w.entries.map((entry, i) => (
        <EntryCard
          key={entry.id}
          entry={entry}
          exercise={exerciseOf(entry.exerciseId)}
          live={live}
          first={i === 0}
          lastEntry={i === w.entries.length - 1}
          lastTime={history.last.get(entry.exerciseId)}
          records={records}
          warn={exerciseOf(entry.exerciseId).stresses.filter((a) => limitations.includes(a))}
          onSet={changeSet}
          onToggle={toggleDone}
          onAddSet={addSet}
          onRemoveSet={removeSet}
          onRest={changeRest}
          onMove={moveEntry}
          onRemove={(id) => changeEntry(id, () => null)}
        />
      ))}

      <div className="btn-row">
        <button type="button" className="btn btn-secondary btn-block" onClick={() => void openPicker()}>
          <Plus size={22} aria-hidden="true" /> Übung hinzufügen
        </button>
      </div>

      {live && (
        <div className="btn-row live-discard">
          <button type="button" className="btn btn-quiet" onClick={() => setDiscarding(true)}>
            Einheit verwerfen
          </button>
        </div>
      )}

      {/* Pausentimer unten */}
      {live && (w.rest || restOver) && (
        <RestBar
          rest={w.rest}
          now={now}
          over={restOver && !w.rest}
          onAdjust={(d) => update((x) => (x.rest ? { ...x, rest: { ...x.rest, endsAt: Math.max(Date.now() + 1000, x.rest.endsAt + d * 1000), totalSec: Math.max(1, x.rest.totalSec + d) } } : x))}
          onSkip={() => update((x) => ({ ...x, rest: undefined }))}
          onClose={() => setRestOver(false)}
        />
      )}

      {celebration && (
        <button type="button" className="celebrate" onClick={() => setCelebration(null)} aria-live="assertive">
          <Trophy size={34} aria-hidden="true" />
          <span>
            <strong>Neue Bestleistung!</strong>
            <span className="celebrate-ex">{celebration.exercise}</span>
            <span>{celebration.text}</span>
          </span>
        </button>
      )}

      {message && (
        <p className="toast" role="alert">
          {message}
        </p>
      )}

      {picker && (
        <ExercisePicker
          custom={custom ?? []}
          recentIds={picker.recent}
          limitations={limitations}
          onClose={() => setPicker(null)}
          onPick={(e) => void addExercise(e)}
          onCreate={(fields) => void addCustomExercise(db, profileId, fields).then(addExercise)}
        />
      )}

      <ConfirmDialog
        open={finishing}
        title={doneCount === 0 ? 'Noch kein Satz abgehakt' : 'Einheit beenden?'}
        confirmLabel={doneCount === 0 ? 'Ohne Speichern beenden' : 'Speichern'}
        cancelLabel="Weiter trainieren"
        danger={doneCount === 0}
        onConfirm={() => void finish()}
        onCancel={() => setFinishing(false)}
      >
        {doneCount === 0 ? (
          <p className="dialog-text">Ohne abgehakte Sätze wird die Einheit nicht gespeichert.</p>
        ) : (
          <>
            <p className="dialog-text num">
              {stats.exercises} {stats.exercises === 1 ? 'Übung' : 'Übungen'} · {stats.sets} {stats.sets === 1 ? 'Satz' : 'Sätze'} ·{' '}
              {formatClock((now - w.startedAt) / 1000)}
              {recordCount > 0 && ` · ${recordCount} ${recordCount === 1 ? 'Bestleistung' : 'Bestleistungen'}`}
            </p>
            {openCount > 0 && (
              <p className="dialog-text">
                {openCount === 1 ? '1 Satz ist' : `${openCount} Sätze sind`} nicht abgehakt und {openCount === 1 ? 'wird' : 'werden'} nicht
                gespeichert.
              </p>
            )}
            <ScalePicker label="Anstrengung" hint={RPE_HINT} value={rpe} onChange={setRpe} describe={rpeLabel} />
            <TextField label="Notiz" hint="Optional" value={note} onChange={setNote} maxLength={500} />
          </>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={discarding}
        title="Einheit verwerfen?"
        confirmLabel="Verwerfen"
        danger
        onConfirm={() => void discard()}
        onCancel={() => setDiscarding(false)}
      >
        <p className="dialog-text">Alles, was du in dieser Einheit eingetragen hast, wird gelöscht.</p>
      </ConfirmDialog>
    </main>
  );
}

/* ---------- Eine Übung mit ihren Sätzen ---------- */

interface EntryCardProps {
  entry: GymEntry;
  exercise: Exercise;
  live: boolean;
  first: boolean;
  lastEntry: boolean;
  lastTime?: { startedAt: number; sets: GymSet[] };
  records: Map<string, RecordKind>;
  warn: LimitationArea[];
  onSet: (entryId: string, setId: string, field: 'weightKg' | 'reps' | 'rir', value: number | undefined) => void;
  onToggle: (entry: GymEntry, set: GymSet) => void;
  onAddSet: (entry: GymEntry) => void;
  onRemoveSet: (entry: GymEntry) => void;
  onRest: (entry: GymEntry, delta: number) => void;
  onMove: (entryId: string, dir: -1 | 1) => void;
  onRemove: (entryId: string) => void;
}

function EntryCard(p: EntryCardProps) {
  const { entry, exercise, live } = p;
  const [showHint, setShowHint] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showRir, setShowRir] = useState(false);
  const bw = isBodyweight(exercise);
  const sec = exercise.unit === 'sek';

  return (
    <section className="entry" aria-label={exercise.name}>
      <div className="entry-head">
        <div>
          <h2 className="entry-name">{exercise.name}</h2>
          <p className="entry-sub">
            {labelOf(MUSCLES, exercise.muscle)} · {labelOf(EQUIPMENT, exercise.equipment)}
          </p>
          {entry.target && (
            <p className="entry-target num">
              Ziel: {entry.target.sets} × {formatRange(entry.target.repMin, entry.target.repMax)} {sec ? 'Sek.' : 'Wdh.'}
              {entry.target.perSide && ` ${sideLabel(exercise)}`}
              {!sec && ` · ${formatRir(entry.target)}`}
            </p>
          )}
        </div>
        <div className="entry-tools">
          {exercise.hint && (
            <button type="button" className="icon-btn" aria-label="So geht’s" aria-expanded={showHint} onClick={() => setShowHint(!showHint)}>
              <Info size={22} />
            </button>
          )}
          <button type="button" className="icon-btn" aria-label="Mehr" aria-expanded={showMenu} onClick={() => setShowMenu(!showMenu)}>
            <Ellipsis size={22} />
          </button>
        </div>
      </div>

      {showMenu && (
        <div className="entry-menu">
          <button type="button" className="btn btn-secondary" disabled={p.first} onClick={() => p.onMove(entry.id, -1)}>
            <ArrowUp size={18} aria-hidden="true" /> Hoch
          </button>
          <button type="button" className="btn btn-secondary" disabled={p.lastEntry} onClick={() => p.onMove(entry.id, 1)}>
            <ArrowDown size={18} aria-hidden="true" /> Runter
          </button>
          <button type="button" className="btn btn-danger" onClick={() => p.onRemove(entry.id)}>
            <Trash2 size={18} aria-hidden="true" /> Entfernen
          </button>
        </div>
      )}

      {showHint && <p className="entry-hint">{exercise.hint}</p>}

      {entry.target?.superset && <p className="plan-superset">{entry.target.superset}</p>}
      {entry.target?.note && (
        <p className="plan-note">
          <span className="plan-note-label">Ausführung:</span> {entry.target.note}
        </p>
      )}

      {p.warn.length > 0 && (
        <p className="entry-warn">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>
            Belastet {p.warn.map((a) => labelOf(LIMITATION_OPTIONS, a)).join(', ')} – dort hast du Beschwerden angegeben. Bei
            Schmerzen abbrechen.
          </span>
        </p>
      )}

      {p.lastTime ? (
        <p className="entry-last">
          <span>Letztes Mal ({formatDate(p.lastTime.startedAt)}):</span> {formatLast(p.lastTime.sets, exercise)}
        </p>
      ) : (
        <p className="entry-last">Erstes Mal – heute legst du die Messlatte.</p>
      )}

      <div className={`sets${live ? '' : ' sets--edit'}`} role="table" aria-label={`Sätze ${exercise.name}`}>
        <div className="set-row set-head" role="row">
          <span role="columnheader">Satz</span>
          <span role="columnheader">{bw ? '+ kg' : 'kg'}</span>
          <span role="columnheader">{sec ? 'Sek.' : 'Wdh.'}</span>
          <span role="columnheader">
            <button type="button" className="rir-help" aria-expanded={showRir} onClick={() => setShowRir(!showRir)}>
              RIR <span aria-hidden="true">?</span>
            </button>
          </span>
          {live && (
            <span role="columnheader" className="visually-hidden">
              Erledigt
            </span>
          )}
        </div>
        {showRir && <p className="entry-hint rir-hint">{RIR_HINT}</p>}
        {entry.sets.map((set, i) => {
          const record = p.records.get(set.id);
          return (
            <div key={set.id} className={`set-row${set.done && live ? ' is-done' : ''}`} role="row">
              <span className="set-no num" role="cell">
                {record ? <Trophy size={18} aria-label="Bestleistung" /> : i + 1}
              </span>
              <span role="cell">
                <SetInput
                  label={`Satz ${i + 1}: ${bw ? 'Zusatzgewicht' : 'Gewicht'} in kg`}
                  value={set.weightKg}
                  decimal
                  placeholder={bw ? '–' : 'kg'}
                  onChange={(v) => p.onSet(entry.id, set.id, 'weightKg', v)}
                />
              </span>
              <span role="cell">
                <SetInput
                  label={`Satz ${i + 1}: ${sec ? 'Sekunden' : 'Wiederholungen'}`}
                  value={set.reps}
                  placeholder={entry.target ? formatRange(entry.target.repMin, entry.target.repMax) : sec ? 'Sek.' : 'Wdh.'}
                  onChange={(v) => p.onSet(entry.id, set.id, 'reps', v)}
                />
              </span>
              <span role="cell">
                <select
                  className="set-input set-select num"
                  aria-label={`Satz ${i + 1}: RIR`}
                  value={set.rir ?? ''}
                  onChange={(e) => p.onSet(entry.id, set.id, 'rir', e.target.value === '' ? undefined : Number(e.target.value))}
                >
                  <option value="">–</option>
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n === 5 ? '5+' : n}
                    </option>
                  ))}
                </select>
              </span>
              {live && (
                <span role="cell">
                  <button
                    type="button"
                    className="set-check"
                    aria-pressed={set.done}
                    aria-label={`Satz ${i + 1} ${set.done ? 'erledigt – rückgängig' : 'abhaken'}`}
                    onClick={() => p.onToggle(entry, set)}
                  >
                    <Check size={26} strokeWidth={3} />
                  </button>
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="entry-foot">
        <div className="entry-setbtns">
          <button type="button" className="btn btn-secondary entry-small" onClick={() => p.onAddSet(entry)}>
            <Plus size={18} aria-hidden="true" /> Satz
          </button>
          <button
            type="button"
            className="btn btn-secondary entry-small"
            aria-label="Letzten Satz entfernen"
            disabled={entry.sets.length === 0}
            onClick={() => p.onRemoveSet(entry)}
          >
            <Minus size={18} aria-hidden="true" />
          </button>
        </div>
        {live && (
          <div className="entry-rest" aria-label="Pause nach jedem Satz">
            <button type="button" className="icon-btn" aria-label="Pause kürzer" onClick={() => p.onRest(entry, -REST_STEP)}>
              <Minus size={18} />
            </button>
            <span className="num">{entry.restSec > 0 ? `Pause ${formatClock(entry.restSec)}` : 'Keine Pause'}</span>
            <button type="button" className="icon-btn" aria-label="Pause länger" onClick={() => p.onRest(entry, REST_STEP)}>
              <Plus size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/** "60 kg × 8, 8, 7" wenn das Gewicht gleich war, sonst einzeln. */
function formatLast(sets: GymSet[], exercise: Exercise): string {
  if (sets.length === 0) return '–';
  const sameWeight = sets.every((s) => s.weightKg === sets[0].weightKg);
  if (sameWeight && exercise.unit === 'wdh' && sets[0].weightKg) {
    return `${formatDecimal(sets[0].weightKg, 2)} kg × ${sets.map((s) => s.reps ?? '–').join(', ')}`;
  }
  return sets.map((s) => formatSet(s, exercise)).join(' · ');
}

/** Kleines Zahlenfeld in der Satz-Tabelle. Akzeptiert Komma. Ungültig = rot und leer gespeichert. */
function SetInput({
  label,
  value,
  onChange,
  decimal,
  placeholder,
}: {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  decimal?: boolean;
  placeholder?: string;
}) {
  const [text, setText] = useState(formatDecimal(value, 2));
  const lastSent = useRef(value);
  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value;
      setText(formatDecimal(value, 2));
    }
  }, [value]);
  const parsed = parseDecimal(text);
  const invalid = parsed !== undefined && (Number.isNaN(parsed) || (!decimal && !Number.isInteger(parsed)) || parsed > 2000);
  return (
    <input
      className="set-input num"
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      autoComplete="off"
      enterKeyHint="done"
      aria-label={label}
      aria-invalid={invalid || undefined}
      placeholder={placeholder}
      value={text}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setText(e.target.value);
        const v = parseDecimal(e.target.value);
        const ok = v !== undefined && !Number.isNaN(v) && (decimal || Number.isInteger(v)) && v <= 2000;
        const next = ok ? v : undefined;
        lastSent.current = next;
        onChange(next);
      }}
    />
  );
}

/* ---------- Pausentimer-Leiste ---------- */

function RestBar({
  rest,
  now,
  over,
  onAdjust,
  onSkip,
  onClose,
}: {
  rest?: { endsAt: number; totalSec: number };
  now: number;
  over: boolean;
  onAdjust: (deltaSec: number) => void;
  onSkip: () => void;
  onClose: () => void;
}) {
  if (over || !rest) {
    return (
      <div className="restbar is-over" role="status">
        <p className="restbar-over">Pause vorbei – nächster Satz!</p>
        <button type="button" className="icon-btn" aria-label="Schließen" onClick={onClose}>
          <X size={22} />
        </button>
      </div>
    );
  }
  const left = Math.max(0, (rest.endsAt - now) / 1000);
  const progress = Math.min(1, Math.max(0, 1 - left / rest.totalSec));
  return (
    <div className="restbar" role="timer" aria-label="Pausentimer">
      <div className="restbar-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
      <div className="restbar-main">
        <span className="restbar-label">Pause</span>
        <span className="restbar-time num">{formatClock(Math.ceil(left))}</span>
      </div>
      <div className="restbar-btns">
        <button type="button" className="btn btn-secondary" aria-label={`Pause ${formatRest(REST_STEP)} kürzer`} onClick={() => onAdjust(-REST_STEP)}>
          −15
        </button>
        <button type="button" className="btn btn-secondary" aria-label={`Pause ${formatRest(REST_STEP)} länger`} onClick={() => onAdjust(REST_STEP)}>
          +15
        </button>
        <button type="button" className="btn btn-primary" onClick={onSkip}>
          Weiter
        </button>
      </div>
    </div>
  );
}
