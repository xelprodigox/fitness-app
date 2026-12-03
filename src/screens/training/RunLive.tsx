import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Pause, Play } from 'lucide-react';
import { db } from '../../db/db';
import { useNow } from '../../hooks/useNow';
import { useWakeLock } from '../../hooks/useWakeLock';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatClock } from '../../lib/time';
import { unlockAudio } from '../../lib/sound';
import { deleteWorkout, finishedCopy, saveWorkout } from '../../training/repo';
import type { RunWorkout } from '../../training/model';
import { elapsedSec, LiveHeader } from '../../training/ui';
import { CommonFields, RunFields, validateRun, type CommonValues, type FieldErrors, type RunValues } from './fields';

/*
 * Laufen mit Stoppuhr. Die Stoppuhr rechnet mit Zeitpunkten und läuft deshalb weiter,
 * auch wenn die App geschlossen oder das Handy gesperrt ist.
 * Kein GPS: Die Strecke trägst du am Ende ein (z. B. von deiner Uhr oder der Laufbahn).
 */

export function RunLive({ initial }: { initial: RunWorkout }) {
  const navigate = useNavigate();
  const [w, setW] = useState(initial);
  const ref = useRef(initial);
  const update = useCallback((fn: (w: RunWorkout) => RunWorkout) => {
    const next = fn(ref.current);
    ref.current = next;
    setW(next);
    void saveWorkout(db, next);
  }, []);

  const [finishing, setFinishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [values, setValues] = useState<RunValues & CommonValues>({ note: '' });
  const [showErrors, setShowErrors] = useState(false);

  const running = !!w.stopwatch?.runningSince;
  const now = useNow(250, !finishing);
  const wakeLock = useWakeLock(!finishing);
  const elapsed = elapsedSec(w, now);

  const pause = () =>
    update((x) => {
      const sw = x.stopwatch ?? { accumulatedMs: 0 };
      if (!sw.runningSince) return x;
      return { ...x, stopwatch: { accumulatedMs: sw.accumulatedMs + (Date.now() - sw.runningSince) } };
    });

  const resume = () => {
    unlockAudio();
    update((x) => ({ ...x, stopwatch: { accumulatedMs: x.stopwatch?.accumulatedMs ?? 0, runningSince: Date.now() } }));
  };

  const openFinish = () => {
    pause();
    setValues((v) => ({ ...v, durationSec: Math.max(1, Math.round(elapsedSec(ref.current, Date.now()))) }));
    setShowErrors(false);
    setFinishing(true);
    window.scrollTo(0, 0);
  };

  const errors: FieldErrors = showErrors ? validateRun(values) : {};

  const save = async () => {
    if (Object.keys(validateRun(values)).length) {
      setShowErrors(true);
      requestAnimationFrame(() => document.querySelector('.field-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    const done = finishedCopy(ref.current, Date.now(), Math.round(values.durationSec!)) as RunWorkout;
    await saveWorkout(db, {
      ...done,
      distanceKm: values.distanceKm,
      avgHr: values.avgHr,
      feeling: values.feeling,
      rpe: values.rpe,
      note: values.note.trim() || undefined,
    });
    navigate(`/training/einheit/${w.id}?neu=1`, { replace: true });
  };

  const discard = async () => {
    await deleteWorkout(db, w.id);
    navigate('/training', { replace: true });
  };

  if (finishing) {
    return (
      <main className="screen live">
        <LiveHeader title="Lauf eintragen" onBack={() => navigate('/training')} />
        <p className="screen-intro">Trag ein, wie weit du gelaufen bist. Das Tempo rechnet die App aus.</p>
        <RunFields values={values} set={(p) => setValues((v) => ({ ...v, ...p }))} errors={errors} />
        <CommonFields values={values} set={(p) => setValues((v) => ({ ...v, ...p }))} />
        <div className="btn-row">
          <button type="button" className="btn btn-primary btn-block" onClick={() => void save()}>
            Speichern
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={() => {
              setFinishing(false);
              resume();
            }}
          >
            Weiter laufen
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="screen live">
      <LiveHeader title={w.plan?.label ?? 'Laufen'} wakeLock={wakeLock} onBack={() => navigate('/training')} onFinish={openFinish} />
      <div className={`stopwatch${running ? '' : ' is-paused'}`} role="timer" aria-label="Stoppuhr">
        <p className="stopwatch-time num">{formatClock(elapsed)}</p>
        <p className="stopwatch-state">{running ? 'Läuft' : 'Angehalten'}</p>
      </div>
      <div className="btn-row">
        {running ? (
          <button type="button" className="btn btn-secondary btn-block btn-big" onClick={pause}>
            <Pause size={26} aria-hidden="true" /> Anhalten
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-block btn-big" onClick={resume}>
            <Play size={26} aria-hidden="true" /> Weiter
          </button>
        )}
      </div>
      <p className="section-text live-note">
        Die Uhr läuft weiter, auch wenn du das Handy sperrst. Am Ende tippst du oben auf „Beenden“ und trägst die Strecke ein.
      </p>
      <div className="btn-row live-discard">
        <button type="button" className="btn btn-quiet" onClick={() => setDiscarding(true)}>
          Lauf verwerfen
        </button>
      </div>
      <ConfirmDialog
        open={discarding}
        title="Lauf verwerfen?"
        confirmLabel="Verwerfen"
        danger
        onConfirm={() => void discard()}
        onCancel={() => setDiscarding(false)}
      >
        <p className="dialog-text">Die Zeit wird nicht gespeichert.</p>
      </ConfirmDialog>
    </main>
  );
}
