import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, ArrowLeftRight, ChevronLeft, Info } from 'lucide-react';
import { db } from '../../db/db';
import { LIMITATION_OPTIONS, labelOf, sportLabel, WEEKDAYS, type LimitationArea, type ProfileData, type Weekday } from '../../profile/model';
import { usePlan, useStartSession } from '../../plan/hooks';
import type { Plan, PlannedExercise, PlannedSession } from '../../plan/model';
import { programDay, programSlot, WARMUP_TEXT } from '../../plan/program';
import { isStalled, suggestNext, type PastSession, type Suggestion } from '../../plan/progression';
import { isLegDay, isLighterWeek, legDaysTooClose, lighterTarget, moveSession, supersetPartner, swapOptions, swapPlannedExercise } from '../../plan/repo';
import { Disclaimer, exerciseNumbers, exerciseWhy, formatRestRange, sessionSummary, targetParts, WhyButton } from '../../plan/ui';
import { EQUIPMENT, EXERCISES, findExercise, MUSCLES, type Exercise } from '../../training/exercises';
import { exerciseHistory, getActiveWorkout } from '../../training/repo';

/*
 * Eine geplante Einheit: Übungen mit Zielen, Ausführung und Gewichts-Vorschlag, "Warum?",
 * Tauschen (Tauschliste aus dem Plan), Tag ändern, Starten.
 */

export function PlanSessionScreen() {
  const { sessionId } = useParams();
  const { profileId, data, plan, custom } = usePlan();
  const start = useStartSession();
  const active = useLiveQuery(() => getActiveWorkout(db, profileId), [profileId]);
  const [busy, setBusy] = useState(false);
  const [swapping, setSwapping] = useState<PlannedExercise | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(() => setMessage(null), 4000);
    return () => window.clearTimeout(t);
  }, [message]);

  if (plan === undefined) return null;
  const session = plan?.sessions.find((s) => s.id === sessionId);
  if (!plan || !session) {
    return (
      <main className="screen">
        <Link to="/training" className="back-link">
          <ChevronLeft size={22} aria-hidden="true" /> Training
        </Link>
        <h1 className="screen-title">Nicht gefunden</h1>
        <p className="screen-intro">Diese Einheit gehört nicht zu deinem aktuellen Plan. Vielleicht wurde der Plan neu gestartet.</p>
      </main>
    );
  }

  const lighter = isLighterWeek(plan, Date.now());
  const day = session.day ? programDay(session.day) : undefined;

  const onStart = () => {
    setBusy(true);
    void start(plan, session).finally(() => setBusy(false));
  };

  return (
    <main className="screen">
      <Link to="/training" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Training
      </Link>
      <h1 className="screen-title detail-title">{session.label}</h1>
      <p className="detail-when num">
        {WEEKDAYS[session.weekday].long} · {sessionSummary(session)}
      </p>

      {lighter && (
        <div className="notice" role="status">
          <p className="notice-title">Leichtere Woche</p>
          <p className="notice-text">Diese Woche: pro Übung ein Satz weniger und eine Wiederholung mehr in Reserve. Kein Steigern.</p>
        </div>
      )}

      <div className="btn-row">
        {active ? (
          <Link to={`/training/live/${active.id}`} className="btn btn-secondary btn-block">
            Es läuft schon eine Einheit – öffnen
          </Link>
        ) : (
          <button type="button" className="btn btn-primary btn-block btn-big" disabled={busy} onClick={onStart}>
            Einheit starten
          </button>
        )}
      </div>

      <div className="plan-warmup">
        <p className="plan-warmup-title">Vor dem Start</p>
        <p className="plan-warmup-text">{WARMUP_TEXT}</p>
      </div>

      {day?.tip && (
        <p className="entry-warn plan-tip">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{day.tip}</span>
        </p>
      )}

      <WhyButton ids={session.why} label="Warum diese Einheit?" />

      <StrengthList plan={plan} session={session} data={data} custom={custom} lighter={lighter} onSwap={setSwapping} />

      <DayPicker plan={plan} session={session} data={data} onMoved={(text) => setMessage(text)} />

      <Disclaimer />

      {message && (
        <p className="toast" role="status">
          {message}
        </p>
      )}

      {swapping && (
        <SwapSheet
          planned={swapping}
          data={data}
          custom={custom}
          onClose={() => setSwapping(null)}
          onPick={(exercise) => {
            const p = swapping;
            setSwapping(null);
            void swapPlannedExercise(db, plan, session.id, p.id, exercise).then(() => setMessage(`Getauscht: ${exercise.name}`));
          }}
        />
      )}
    </main>
  );
}

/* ---------- Übungsliste ---------- */

function StrengthList({
  plan,
  session,
  data,
  custom,
  lighter,
  onSwap,
}: {
  plan: Plan;
  session: PlannedSession;
  data: ProfileData;
  custom: Exercise[];
  lighter: boolean;
  onSwap: (e: PlannedExercise) => void;
}) {
  const ids = session.exercises.map((e) => e.exerciseId);
  const key = ids.join('|');
  const [history, setHistory] = useState<Map<string, PastSession[]> | null>(null);
  useEffect(() => {
    void exerciseHistory(db, plan.profileId, ids, Date.now()).then((h) => setHistory(h.sessions));
    // key fasst die Übungs-IDs zusammen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, plan.profileId]);

  const numbers = exerciseNumbers(session.exercises);

  return (
    <ol className="plan-exercises">
      {session.exercises.map((planned) => {
        const target = lighter ? lighterTarget(planned) : planned;
        const exercise = findExercise(planned.exerciseId, custom);
        const past = history?.get(planned.exerciseId) ?? [];
        const suggestion: Suggestion | null = history ? suggestNext(exercise, target, past[past.length - 1], Date.now(), lighter) : null;
        const partner = supersetPartner(session, planned);
        return (
          <PlannedCard
            key={planned.id}
            number={numbers.get(planned.id) ?? ''}
            planned={planned}
            target={target}
            exercise={exercise}
            suggestion={suggestion}
            stalled={!!history && isStalled(exercise, past)}
            superset={partner ? { name: findExercise(partner.partner.exerciseId, custom).name, first: partner.first } : undefined}
            warn={exercise.stresses.filter((a) => data.limitations.includes(a))}
            onSwap={() => onSwap(planned)}
          />
        );
      })}
    </ol>
  );
}

function PlannedCard({
  number,
  planned,
  target,
  exercise,
  suggestion,
  stalled,
  superset,
  warn,
  onSwap,
}: {
  number: string;
  planned: PlannedExercise;
  target: PlannedExercise;
  exercise: Exercise;
  suggestion: Suggestion | null;
  stalled: boolean;
  superset?: { name: string; first: boolean };
  warn: LimitationArea[];
  onSwap: () => void;
}) {
  const [hint, setHint] = useState(false);
  const restAfter = superset && !superset.first ? formatRestRange(planned.restSec, planned.restMaxSec) : undefined;
  return (
    <li className="plan-ex" aria-label={exercise.name}>
      <div className="entry-head">
        <span className="plan-ex-no num" aria-hidden="true">
          {number}
        </span>
        <div className="plan-ex-head">
          <h2 className="entry-name">{exercise.name}</h2>
          <p className="entry-sub">
            {labelOf(MUSCLES, exercise.muscle)} · {labelOf(EQUIPMENT, exercise.equipment)}
          </p>
        </div>
        {exercise.hint && (
          <div className="entry-tools">
            <button type="button" className="icon-btn" aria-label="So geht’s" aria-expanded={hint} onClick={() => setHint(!hint)}>
              <Info size={22} />
            </button>
          </div>
        )}
      </div>
      {hint && <p className="entry-hint">{exercise.hint}</p>}
      <p className="plan-target num">
        {targetParts(target, exercise).map((part, i) => (
          <span key={part}>
            {i > 0 && ' · '}
            <span className="plan-target-part">{part}</span>
          </span>
        ))}
      </p>
      {superset && (
        <p className="plan-superset">
          {superset.first
            ? `Supersatz mit ${superset.name}: nach jedem Satz ohne Pause direkt weiter.`
            : `Supersatz mit ${superset.name}: ${restAfter} Pause erst nach dieser Übung.`}
        </p>
      )}
      {planned.note && (
        <p className="plan-note">
          <span className="plan-note-label">Ausführung:</span> {planned.note}
        </p>
      )}
      {suggestion && <p className="plan-suggest">{suggestion.text}</p>}
      {stalled && (
        <p className="plan-stall">
          Seit 3 Einheiten kein Fortschritt. Dein Plan rät: Wenn Schlaf und Essen passen, tausch die Übung gegen eine aus der Tauschliste.
        </p>
      )}
      {warn.length > 0 && (
        <p className="entry-warn">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>
            Belastet {warn.map((a) => labelOf(LIMITATION_OPTIONS, a)).join(', ')} – dort hast du Beschwerden angegeben. Tausch die Übung, wenn
            sie unangenehm ist, und brich bei Schmerzen ab.
          </span>
        </p>
      )}
      <div className="plan-ex-actions">
        <WhyButton ids={stalled ? [...exerciseWhy(exercise, planned), 'stall'] : exerciseWhy(exercise, planned)} />
        <button type="button" className="why-btn" onClick={onSwap} aria-label={`${exercise.name} tauschen`} data-slot={planned.slot}>
          <ArrowLeftRight size={18} aria-hidden="true" /> Tauschen
        </button>
      </div>
    </li>
  );
}

/* ---------- Tauschen ---------- */

function SwapSheet({
  planned,
  data,
  custom,
  onClose,
  onPick,
}: {
  planned: PlannedExercise;
  data: ProfileData;
  custom: Exercise[];
  onClose: () => void;
  onPick: (e: Exercise) => void;
}) {
  const current = findExercise(planned.exerciseId, custom);
  const options = swapOptions(planned, [...EXERCISES, ...custom]);
  const original = programSlot(planned.slot)?.exerciseId;

  const item = (e: Exercise) => {
    const warn = e.stresses.filter((a) => data.limitations.includes(a));
    return (
      <li key={e.id}>
        <button type="button" className="picker-item" onClick={() => onPick(e)}>
          <span className="picker-name">{e.name}</span>
          <span className="picker-sub">
            {e.id === original ? 'Original aus deinem Plan · ' : ''}
            {labelOf(MUSCLES, e.muscle)} · {labelOf(EQUIPMENT, e.equipment)}
            {e.custom ? ' · Eigene' : ''}
          </span>
          {warn.length > 0 && (
            <span className="picker-warn">
              <AlertTriangle size={15} aria-hidden="true" /> Belastet {warn.map((a) => labelOf(LIMITATION_OPTIONS, a)).join(', ')}
            </span>
          )}
        </button>
      </li>
    );
  };

  return (
    <div className="picker" role="dialog" aria-modal="true" aria-labelledby="swap-title">
      <button type="button" className="back-link" onClick={onClose}>
        <ChevronLeft size={22} aria-hidden="true" /> Zurück
      </button>
      <h2 id="swap-title" className="section-title">
        {current.name} tauschen
      </h2>
      <p className="section-text">Sätze, Wiederholungen, Reserve und Pause bleiben wie im Plan.</p>
      <WhyButton ids={['swap']} />
      {options.plan.length > 0 && (
        <>
          <h3 className="picker-group" id="swap-plan">
            Tauschliste aus deinem Plan
          </h3>
          <ul className="picker-list" aria-labelledby="swap-plan">
            {options.plan.map(item)}
          </ul>
        </>
      )}
      <h3 className="picker-group" id="swap-more">
        Weitere für denselben Muskel
      </h3>
      {options.more.length === 0 && <p className="section-text picker-empty">Keine weitere passende Übung.</p>}
      <ul className="picker-list" aria-labelledby="swap-more">
        {options.more.map(item)}
      </ul>
    </div>
  );
}

/* ---------- Tag ändern ---------- */

function DayPicker({ plan, session, data, onMoved }: { plan: Plan; session: PlannedSession; data: ProfileData; onMoved: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  const label = (d: Weekday) => {
    const other = plan.sessions.find((s) => s.weekday === d && s.id !== session.id);
    const fixed = data.fixedSessions.filter((f) => f.weekday === d).map(sportLabel);
    return [other?.label, ...fixed].filter(Boolean).join(', ');
  };
  return (
    <section className="section section--tight" aria-labelledby="day-title">
      <h2 id="day-title" className="visually-hidden">
        Tag ändern
      </h2>
      {!open ? (
        <button type="button" className="btn btn-quiet" onClick={() => setOpen(true)}>
          Anderer Tag?
        </button>
      ) : (
        <>
          <p className="section-text">
            Liegt dort schon eine Einheit, tauschen beide die Tage. Laut deinem Plan sind die Reihenfolge und mindestens ein Ruhetag zwischen
            den beiden Beintagen wichtig{isLegDay(session) ? ' – das ist ein Beintag' : ''}.
          </p>
          <ul className="day-list">
            {WEEKDAYS.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  className="day-option"
                  aria-pressed={session.weekday === d.id}
                  onClick={() => {
                    setOpen(false);
                    if (d.id === session.weekday) return;
                    void moveSession(db, plan, session.id, d.id).then((next) =>
                      onMoved(
                        legDaysTooClose(next)
                          ? `${session.label} liegt jetzt am ${d.long}. Achtung: Deine Beintage liegen jetzt direkt hintereinander.`
                          : `${session.label} liegt jetzt am ${d.long}.`,
                      ),
                    );
                  }}
                >
                  <span className="day-option-name">{d.long}</span>
                  <span className="day-option-sub">{label(d.id) || 'frei'}</span>
                </button>
              </li>
            ))}
          </ul>
          <WhyButton ids={['placement', 'fixedSport']} />
        </>
      )}
    </section>
  );
}
