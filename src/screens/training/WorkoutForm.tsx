import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft } from 'lucide-react';
import { db, profileData } from '../../db/db';
import { useApp } from '../../hooks/useApp';
import { Chips, Field, Group, NumberField, TextField } from '../../components/form';
import { toDayKey } from '../../lib/dates';
import { BUILTIN_TEMPLATES, describeConfig } from '../../training/intervals';
import { createWorkout, listIntervalTemplates, saveWorkout } from '../../training/repo';
import { KIND_OPTIONS, WORKOUT_TYPES, workoutTitle, type IntervalConfig, type Workout, type WorkoutType } from '../../training/model';
import { DurationField } from '../../training/ui';
import { CommonFields, RunFields, validateDuration, validateRun, type FieldErrors } from './fields';
import { NotFound } from './LiveScreen';

/*
 * Einheit nachtragen (/training/nachtragen/:type) oder Angaben bearbeiten (/training/einheit/:id/bearbeiten).
 * Gym-Sätze werden danach auf einem eigenen Bildschirm eingetragen.
 */

interface FormState {
  type: WorkoutType;
  date: string;
  time: string;
  durationSec?: number;
  rpe?: number;
  note: string;
  distanceKm?: number;
  avgHr?: number;
  feeling?: number;
  kind: 'match' | 'training';
  sportName: string;
  templateId?: string;
  completedRounds?: number;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

function timeOf(ts: number): string {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Datum ('JJJJ-MM-TT') und Uhrzeit ('HH:MM') zu Zeitpunkt (lokale Zeit). */
function toTimestamp(date: string, time: string): number | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m || !t) return undefined;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(t[1]), Number(t[2])).getTime();
}

function stateFromWorkout(w: Workout): FormState {
  return {
    type: w.type,
    date: toDayKey(w.startedAt),
    time: timeOf(w.startedAt),
    durationSec: w.durationSec,
    rpe: w.rpe,
    note: w.note ?? '',
    distanceKm: w.type === 'lauf' ? w.distanceKm : undefined,
    avgHr: w.type === 'lauf' ? w.avgHr : undefined,
    feeling: w.type === 'lauf' ? w.feeling : undefined,
    kind: w.type === 'padel' || w.type === 'fussball' || w.type === 'andere' ? w.kind : 'training',
    sportName: w.type === 'andere' ? (w.sportName ?? '') : '',
    completedRounds: w.type === 'intervall' ? w.completedRounds : undefined,
  };
}

/** Route: neue Einheit nachtragen. */
export function LogNewScreen() {
  const { type } = useParams();
  const valid = WORKOUT_TYPES.some((t) => t.id === type) ? (type as WorkoutType) : 'gym';
  return <WorkoutForm mode="neu" initialType={valid} />;
}

/** Route: Angaben einer Einheit bearbeiten. */
export function LogEditScreen() {
  const { id } = useParams();
  const [workout, setWorkout] = useState<Workout | null | undefined>(undefined);
  useEffect(() => {
    void db.workouts.get(id ?? '').then((w) => setWorkout(w ?? null));
  }, [id]);
  if (workout === undefined) return null;
  if (workout === null) return <NotFound />;
  return <WorkoutForm mode="bearbeiten" workout={workout} initialType={workout.type} />;
}

function WorkoutForm({ mode, workout, initialType }: { mode: 'neu' | 'bearbeiten'; workout?: Workout; initialType: WorkoutType }) {
  const { profileId, profile } = useApp();
  const navigate = useNavigate();
  const fixed = profileData(profile).fixedSessions;
  const customTemplates = useLiveQuery(() => listIntervalTemplates(db, profileId), [profileId]) ?? [];
  const templates = [
    ...BUILTIN_TEMPLATES.map((t) => ({ id: t.id, name: t.name, config: t.config })),
    ...customTemplates.map((t) => ({ id: t.id, name: t.name, config: t.config })),
  ];

  /** Vorschlag für die Dauer je Sportart (bei Padel/Fußball aus deinen festen Terminen). */
  const defaultDuration = (type: WorkoutType): number | undefined => {
    if (type === 'padel' || type === 'fussball' || type === 'andere') {
      const f = fixed.find((s) => s.sport === type);
      return (f?.durationMin ?? 90) * 60;
    }
    if (type === 'gym') return 60 * 60;
    return undefined;
  };

  const [form, setForm] = useState<FormState>(() => {
    if (workout) return stateFromWorkout(workout);
    const now = new Date();
    now.setMinutes(Math.floor(now.getMinutes() / 15) * 15);
    return {
      type: initialType,
      date: toDayKey(now),
      time: timeOf(now.getTime()),
      durationSec: defaultDuration(initialType),
      note: '',
      kind: 'training',
      sportName: initialType === 'andere' ? (fixed.find((s) => s.sport === 'andere')?.name ?? '') : '',
    };
  });
  const [durationTouched, setDurationTouched] = useState(mode === 'bearbeiten');
  const [showErrors, setShowErrors] = useState(false);
  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const changeType = (type: WorkoutType) => {
    set({
      type,
      ...(durationTouched ? {} : { durationSec: defaultDuration(type) }),
      ...(type === 'andere' && !form.sportName ? { sportName: fixed.find((s) => s.sport === 'andere')?.name ?? '' } : {}),
    });
    navigate(`/training/nachtragen/${type}`, { replace: true });
  };

  const template = templates.find((t) => t.id === form.templateId);
  const intervalConfig: IntervalConfig | undefined = workout?.type === 'intervall' ? workout.config : template?.config;

  /* ---------- Prüfen ---------- */
  const validate = (): FieldErrors => {
    const e: FieldErrors = {};
    const ts = toTimestamp(form.date, form.time);
    if (ts === undefined) e.date = 'Bitte Datum und Uhrzeit wählen.';
    else if (ts > Date.now() + 5 * 60_000) e.date = 'Das liegt in der Zukunft.';
    if (form.type === 'lauf') Object.assign(e, validateRun(form));
    else {
      const d = validateDuration(form.durationSec);
      if (d) e.durationSec = d;
    }
    if (form.type === 'andere' && form.sportName.trim().length < 2) e.sportName = 'Bitte die Sportart eintragen.';
    if (form.type === 'intervall') {
      if (!intervalConfig) e.template = 'Bitte wähle, welche Intervalle du gemacht hast.';
      const r = form.completedRounds;
      if (intervalConfig && r !== undefined && (Number.isNaN(r) || !Number.isInteger(r) || r < 0 || r > intervalConfig.rounds)) {
        e.rounds = `Bitte 0 bis ${intervalConfig.rounds} eingeben.`;
      }
    }
    return e;
  };
  const errors = showErrors ? validate() : {};

  const save = async () => {
    if (Object.keys(validate()).length) {
      setShowErrors(true);
      requestAnimationFrame(() => document.querySelector('.field-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    const startedAt = toTimestamp(form.date, form.time)!;
    const base: Workout =
      workout ??
      createWorkout(
        profileId,
        form.type === 'intervall'
          ? { type: 'intervall', config: intervalConfig!, templateName: template?.name }
          : form.type === 'padel' || form.type === 'fussball' || form.type === 'andere'
            ? { type: form.type, kind: form.kind }
            : { type: form.type },
        { live: false, startedAt },
      );
    const common = {
      startedAt,
      durationSec: Math.round(form.durationSec!),
      rpe: form.rpe,
      note: form.note.trim() || undefined,
    };
    let next: Workout;
    switch (base.type) {
      case 'lauf':
        next = { ...base, ...common, distanceKm: form.distanceKm, avgHr: form.avgHr, feeling: form.feeling };
        break;
      case 'intervall':
        next = { ...base, ...common, completedRounds: form.completedRounds ?? base.config.rounds };
        break;
      case 'padel':
      case 'fussball':
      case 'andere':
        next = { ...base, ...common, kind: form.kind, sportName: base.type === 'andere' ? form.sportName.trim() : undefined };
        break;
      default:
        next = { ...base, ...common };
    }
    await saveWorkout(db, next);
    if (mode === 'neu' && next.type === 'gym') navigate(`/training/einheit/${next.id}/saetze`, { replace: true });
    else navigate(`/training/einheit/${next.id}${mode === 'neu' ? '?neu=1' : ''}`, { replace: true });
  };

  const type = form.type;
  const sport = type === 'padel' || type === 'fussball' || type === 'andere';

  return (
    <main className="screen">
      <Link to={workout ? `/training/einheit/${workout.id}` : '/training'} className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> {workout ? 'Zurück' : 'Training'}
      </Link>
      <h1 className="screen-title">{mode === 'neu' ? 'Nachtragen' : 'Bearbeiten'}</h1>
      {workout && <p className="screen-intro">{workoutTitle(workout)}</p>}

      {mode === 'neu' && (
        <Group label="Was hast du gemacht?">
          <Chips label="Sportart" options={WORKOUT_TYPES} selected={[type]} onToggle={changeType} />
        </Group>
      )}

      {type === 'andere' && (
        <TextField label="Sportart" placeholder="z. B. Schwimmen" value={form.sportName} onChange={(v) => set({ sportName: v })} maxLength={40} error={errors.sportName} />
      )}

      <div className="field-row">
        <Field label="Datum" htmlFor="log-date" error={errors.date}>
          <input id="log-date" className="input" type="date" value={form.date} max={toDayKey(Date.now())} onChange={(e) => set({ date: e.target.value })} />
        </Field>
        <Field label="Beginn" htmlFor="log-time">
          <input id="log-time" className="input" type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} />
        </Field>
      </div>

      {sport && (
        <Group label="Art">
          <div className="segments" role="radiogroup" aria-label="Art">
            {KIND_OPTIONS.map((k) => (
              <button key={k.id} type="button" role="radio" className="segment" aria-checked={form.kind === k.id} onClick={() => set({ kind: k.id })}>
                {k.label}
              </button>
            ))}
          </div>
        </Group>
      )}

      {type === 'intervall' && mode === 'neu' && (
        <Group label="Welche Intervalle?" error={errors.template}>
          <Chips
            label="Intervalle"
            options={templates.map((t) => ({ id: t.id, label: t.name }))}
            selected={form.templateId ? [form.templateId] : []}
            onToggle={(id) => set({ templateId: id, completedRounds: templates.find((t) => t.id === id)?.config.rounds })}
          />
        </Group>
      )}
      {type === 'intervall' && intervalConfig && (
        <>
          <p className="section-text form-note">{describeConfig(intervalConfig)}</p>
          <NumberField
            label="Geschaffte Runden"
            unit={`von ${intervalConfig.rounds}`}
            integer
            value={form.completedRounds}
            onChange={(v) => set({ completedRounds: v })}
            error={errors.rounds}
          />
        </>
      )}

      {type === 'lauf' ? (
        <RunFields values={form} set={set} errors={errors} />
      ) : (
        <DurationField
          label="Dauer"
          minutesOnly
          value={form.durationSec}
          onChange={(v) => {
            setDurationTouched(true);
            set({ durationSec: v });
          }}
          error={errors.durationSec}
        />
      )}

      <CommonFields values={form} set={set} />

      {mode === 'neu' && type === 'gym' && <p className="section-text form-note">Als Nächstes trägst du deine Übungen und Sätze ein.</p>}

      <div className="btn-row">
        <button type="button" className="btn btn-primary btn-block" onClick={() => void save()}>
          {mode === 'neu' && type === 'gym' ? 'Weiter zu den Sätzen' : 'Speichern'}
        </button>
      </div>
    </main>
  );
}
