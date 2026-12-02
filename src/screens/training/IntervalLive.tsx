import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Pause, Play, SkipForward } from 'lucide-react';
import { db } from '../../db/db';
import { useNow } from '../../hooks/useNow';
import { useWakeLock } from '../../hooks/useWakeLock';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatClock } from '../../lib/time';
import { sounds, unlockAudio } from '../../lib/sound';
import {
  buildPhases,
  catchUp,
  completedRounds,
  nextPhase,
  pauseState,
  phaseElapsedMs,
  phaseRemainingMs,
  phaseTitle,
  PHASE_LABELS,
  resumeState,
  startState,
} from '../../training/intervals';
import { deleteWorkout, finishedCopy, saveWorkout } from '../../training/repo';
import type { IntervalWorkout } from '../../training/model';
import { LiveHeader } from '../../training/ui';
import { CommonFields, type CommonValues } from './fields';

/*
 * Intervall-Timer live. Große Anzeige, Töne beim Wechsel und 3-2-1 vor dem Ende eines Abschnitts.
 * Der Stand wird laufend gespeichert; nach dem Wiederöffnen holt der Timer die verpasste Zeit auf.
 */

export function IntervalLive({ initial }: { initial: IntervalWorkout }) {
  const navigate = useNavigate();
  const [w, setW] = useState(initial);
  const ref = useRef(initial);
  const update = useCallback((fn: (w: IntervalWorkout) => IntervalWorkout) => {
    const next = fn(ref.current);
    ref.current = next;
    setW(next);
    void saveWorkout(db, next);
  }, []);

  const phases = useMemo(() => buildPhases(w.config), [w.config]);
  const state = w.state ?? startState(w.startedAt);
  const allDone = state.phaseIndex >= phases.length;

  const [finishing, setFinishing] = useState(allDone);
  const [discarding, setDiscarding] = useState(false);
  const [values, setValues] = useState<CommonValues>({ note: '' });
  const now = useNow(200, !finishing);
  const wakeLock = useWakeLock(!finishing);

  /* ---------- Aufholen und Wechsel ---------- */
  useEffect(() => {
    if (finishing || !ref.current.state) return;
    const { state: s, changes } = catchUp(phases, ref.current.state, now);
    if (!changes) return;
    update((x) => ({ ...x, state: s, completedRounds: completedRounds(phases, s.phaseIndex) }));
    // Ton nur, wenn der Wechsel gerade eben war (nicht nach langem Schließen der App).
    const fresh = now - s.phaseStartedAt < 1500;
    if (s.phaseIndex >= phases.length) {
      if (fresh) sounds.finish();
      setFinishing(true);
    } else if (fresh) {
      sounds.phase();
    }
  }, [now, finishing, phases, update]);

  /* ---------- 3-2-1 vor dem Ende ---------- */
  const phase = phases[state.phaseIndex];
  const remaining = phaseRemainingMs(phase, state, now);
  const lastTick = useRef('');
  useEffect(() => {
    if (remaining === undefined || state.pausedAt !== undefined || finishing) return;
    const secLeft = Math.ceil(remaining / 1000);
    if (secLeft < 1 || secLeft > 3) return;
    const key = `${state.phaseIndex}-${secLeft}`;
    // Nur am Anfang der jeweiligen Sekunde piepen.
    if (lastTick.current !== key && remaining > secLeft * 1000 - 400) {
      lastTick.current = key;
      sounds.tick();
    }
  }, [remaining, state.phaseIndex, state.pausedAt, finishing]);

  /* ---------- Bedienung ---------- */
  const paused = state.pausedAt !== undefined;

  const togglePause = () => {
    unlockAudio();
    update((x) => {
      const s = x.state ?? startState(x.startedAt);
      return { ...x, state: s.pausedAt !== undefined ? resumeState(s, Date.now()) : pauseState(s, Date.now()) };
    });
  };

  /** Zum nächsten Abschnitt. Bei Strecke: Zeit festhalten. */
  const advance = (recordSplit: boolean) => {
    unlockAudio();
    const at = Date.now();
    const x = ref.current;
    const s = x.state ?? startState(x.startedAt);
    const split = recordSplit ? Math.round(phaseElapsedMs(s, at) / 1000) : undefined;
    const next = nextPhase(s, at);
    update(() => ({
      ...x,
      state: next,
      completedRounds: completedRounds(phases, next.phaseIndex),
      splitsSec: split !== undefined ? [...x.splitsSec, split] : x.splitsSec,
    }));
    if (next.phaseIndex >= phases.length) {
      sounds.finish();
      setFinishing(true);
    } else {
      sounds.phase();
    }
  };

  const openFinish = () => {
    // Timer anhalten, solange das Abschluss-Fenster offen ist.
    update((x) => ({ ...x, state: pauseState(x.state ?? startState(x.startedAt), Date.now()) }));
    setFinishing(true);
  };

  const cancelFinish = () => {
    if (allDone) return;
    update((x) => ({ ...x, state: resumeState(x.state ?? startState(x.startedAt), Date.now()) }));
    setFinishing(false);
  };

  const save = async () => {
    const x = ref.current;
    const done = finishedCopy(x, Date.now()) as IntervalWorkout;
    await saveWorkout(db, { ...done, rpe: values.rpe, note: values.note.trim() || undefined });
    navigate(`/training/einheit/${x.id}?neu=1`, { replace: true });
  };

  const discard = async () => {
    await deleteWorkout(db, w.id);
    navigate('/training', { replace: true });
  };

  const rounds = w.config.rounds;
  const following = phases[state.phaseIndex + 1];
  const isWork = phase?.kind === 'belastung';
  const isDistance = phase?.durationSec === undefined;

  return (
    <main className="screen live">
      <LiveHeader
        title={w.templateName ?? 'Intervalle'}
        clock={formatClock((now - w.startedAt) / 1000)}
        wakeLock={wakeLock}
        onBack={() => navigate('/training')}
        onFinish={openFinish}
      />

      {phase && (
        <div className={`stage stage--${phase.kind}${paused ? ' is-paused' : ''}`} role="timer" aria-live="polite">
          <p className="stage-phase">{phaseTitle(phase, rounds)}</p>
          {isDistance ? (
            <>
              <p className="stage-distance num">{phase.distanceM} m</p>
              <p className="stage-time stage-time--small num">{formatClock(phaseElapsedMs(state, now) / 1000)}</p>
            </>
          ) : (
            <p className="stage-time num">{formatClock(Math.ceil((remaining ?? 0) / 1000))}</p>
          )}
          {paused && <p className="stage-paused">Angehalten</p>}
          <p className="stage-next">
            {following
              ? `Danach: ${following.kind === 'belastung' ? `Belastung ${following.round}` : PHASE_LABELS[following.kind]}${
                  following.durationSec ? ` ${formatClock(following.durationSec)}` : following.distanceM ? ` ${following.distanceM} m` : ''
                }`
              : 'Danach: geschafft!'}
          </p>
        </div>
      )}

      <div className="rounds" aria-label={`${w.completedRounds} von ${rounds} Runden geschafft`}>
        {Array.from({ length: rounds }, (_, i) => (
          <span
            key={i}
            className={i < w.completedRounds ? 'is-done' : isWork && phase?.round === i + 1 ? 'is-current' : undefined}
          />
        ))}
      </div>

      {isDistance && isWork ? (
        <div className="btn-row">
          <button type="button" className="btn btn-primary btn-block btn-huge" onClick={() => advance(true)}>
            Geschafft
          </button>
        </div>
      ) : null}

      <div className="btn-row stage-controls">
        <button type="button" className="btn btn-secondary btn-big" onClick={togglePause}>
          {paused ? <Play size={24} aria-hidden="true" /> : <Pause size={24} aria-hidden="true" />}
          {paused ? 'Weiter' : 'Anhalten'}
        </button>
        <button type="button" className="btn btn-secondary btn-big" onClick={() => advance(isDistance && isWork)}>
          <SkipForward size={24} aria-hidden="true" /> Überspringen
        </button>
      </div>

      {w.splitsSec.length > 0 && (
        <p className="section-text splits num">
          Deine Zeiten: {w.splitsSec.map((s) => formatClock(s)).join(' · ')}
        </p>
      )}

      <div className="btn-row live-discard">
        <button type="button" className="btn btn-quiet" onClick={() => setDiscarding(true)}>
          Einheit verwerfen
        </button>
      </div>

      <ConfirmDialog
        open={finishing}
        title={allDone ? 'Geschafft!' : 'Intervalle beenden?'}
        confirmLabel="Speichern"
        cancelLabel={allDone ? 'Verwerfen' : 'Weiter trainieren'}
        onConfirm={() => void save()}
        onCancel={allDone ? () => setDiscarding(true) : cancelFinish}
      >
        <p className="dialog-text num">
          {w.completedRounds} von {rounds} Runden · {formatClock((Date.now() - w.startedAt) / 1000)}
        </p>
        {w.splitsSec.length > 0 && <p className="dialog-text num">Zeiten: {w.splitsSec.map((s) => formatClock(s)).join(' · ')}</p>}
        <CommonFields values={values} set={(p) => setValues((v) => ({ ...v, ...p }))} />
      </ConfirmDialog>

      <ConfirmDialog
        open={discarding}
        title="Einheit verwerfen?"
        confirmLabel="Verwerfen"
        danger
        onConfirm={() => void discard()}
        onCancel={() => setDiscarding(false)}
      >
        <p className="dialog-text">Die Einheit wird nicht gespeichert.</p>
      </ConfirmDialog>
    </main>
  );
}
