import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, ArrowLeftRight, ChevronLeft, Info } from 'lucide-react';
import { db } from '../../db/db';
import { DAY_MS, formatDate } from '../../lib/dates';
import { LIMITATION_OPTIONS, labelOf, sportLabel, WEEKDAYS, type LimitationArea, type ProfileData, type Weekday } from '../../profile/model';
import { swapOptions } from '../../plan/engine';
import { usePlan, useStartSession } from '../../plan/hooks';
import type { Plan, PlannedExercise, PlannedSession } from '../../plan/model';
import { suggestNext, type Suggestion } from '../../plan/progression';
import { isLighterWeek, lighterTarget, moveSession, swapPlannedExercise, workoutsBetween } from '../../plan/repo';
import { describePlanned, Disclaimer, exerciseWhy, km, sessionSummary, WhyButton } from '../../plan/ui';
import { EQUIPMENT, EXERCISES, findExercise, MUSCLES, type Exercise } from '../../training/exercises';
import { describeConfig, describeWarmCool } from '../../training/intervals';
import { exerciseHistory, getActiveWorkout } from '../../training/repo';
import type { GymSet } from '../../training/model';

/*
 * Eine geplante Einheit: Übungen mit Zielen und Gewichts-Vorschlag, "Warum?", Tauschen, Tag ändern, Starten.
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
    const t = window.setTimeout(() => setMessage(null), 3500);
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
        <p className="screen-intro">Diese Einheit gehört nicht zu deinem aktuellen Plan. Vielleicht wurde der Plan neu erstellt.</p>
      </main>
    );
  }

  const lighter = isLighterWeek(plan, Date.now());
  const weekdayLabel = WEEKDAYS[session.weekday].long;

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
        {weekdayLabel} · {sessionSummary(session)}
      </p>

      {lighter && session.kind === 'kraft' && (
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

      <WhyButton ids={session.why} label="Warum diese Einheit?" />

      {session.kind === 'kraft' && (
        <StrengthList plan={plan} session={session} data={data} custom={custom} lighter={lighter} onSwap={setSwapping} />
      )}
      {session.kind === 'lauf' && <RunInfo session={session} profileId={profileId} />}
      {session.kind === 'intervall' && session.interval && (
        <section className="section section--tight">
          <p className="plan-big">{describeConfig(session.interval.config)}</p>
          <p className="section-text">{describeWarmCool(session.interval.config)}</p>
          <p className="section-text">„Hart“ heißt: Sprechen fällt schwer, aber du hältst das Tempo die 4 Minuten durch. Pausen locker gehen oder traben.</p>
        </section>
      )}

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
            void swapPlannedExercise(db, plan, session.id, p.id, exercise, data, custom).then(() => setMessage(`Getauscht: ${exercise.name}`));
          }}
        />
      )}
    </main>
  );
}

/* ---------- Kraft: Übungsliste ---------- */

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
  const [last, setLast] = useState<Map<string, { startedAt: number; sets: GymSet[] }> | null>(null);
  useEffect(() => {
    void exerciseHistory(db, plan.profileId, ids, Date.now()).then((h) => setLast(h.last));
    // key fasst die Übungs-IDs zusammen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, plan.profileId]);

  const experience = data.experience ?? 'anfaenger';
  const careful = experience === 'anfaenger' || (experience === 'wiedereinsteiger' && plan.cycle === 1);
  const short = (data.sessionMinutes || 60) <= 30;

  return (
    <ol className="plan-exercises">
      {session.exercises.map((planned) => {
        const target = lighter ? lighterTarget(planned) : planned;
        const exercise = findExercise(planned.exerciseId, custom);
        const suggestion: Suggestion | null = last ? suggestNext(exercise, target, last.get(planned.exerciseId), Date.now(), lighter) : null;
        return (
          <PlannedCard
            key={planned.id}
            planned={planned}
            target={target}
            exercise={exercise}
            suggestion={suggestion}
            warn={exercise.stresses.filter((a) => data.limitations.includes(a))}
            why={exerciseWhy(exercise, planned, careful, short)}
            onSwap={() => onSwap(planned)}
          />
        );
      })}
    </ol>
  );
}

function PlannedCard({
  planned,
  target,
  exercise,
  suggestion,
  warn,
  why,
  onSwap,
}: {
  planned: PlannedExercise;
  target: PlannedExercise;
  exercise: Exercise;
  suggestion: Suggestion | null;
  warn: LimitationArea[];
  why: ReturnType<typeof exerciseWhy>;
  onSwap: () => void;
}) {
  const [hint, setHint] = useState(false);
  return (
    <li className="plan-ex" aria-label={exercise.name}>
      <div className="entry-head">
        <div>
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
        {describePlanned(target, exercise)
          .split(' · ')
          .map((part, i) => (
            <span key={part}>
              {i > 0 && ' · '}
              <span className="plan-target-part">{part}</span>
            </span>
          ))}
      </p>
      {suggestion && <p className="plan-suggest">{suggestion.text}</p>}
      {warn.length > 0 && (
        <p className="entry-warn">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>
            Belastet {warn.map((a) => labelOf(LIMITATION_OPTIONS, a)).join(', ')} – dort hast du Beschwerden angegeben. Es gab keine
            passende Alternative. Tausch die Übung, wenn sie unangenehm ist, und brich bei Schmerzen ab.
          </span>
        </p>
      )}
      <div className="plan-ex-actions">
        <WhyButton ids={why} />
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
  const options = swapOptions(planned, data, [...EXERCISES, ...custom]);
  return (
    <div className="picker" role="dialog" aria-modal="true" aria-labelledby="swap-title">
      <button type="button" className="back-link" onClick={onClose}>
        <ChevronLeft size={22} aria-hidden="true" /> Zurück
      </button>
      <h2 id="swap-title" className="section-title">
        {current.name} tauschen
      </h2>
      <p className="section-text">Übungen für dieselbe Bewegung oder Muskelgruppe. Wiederholungen und Pause passen sich an.</p>
      <WhyButton ids={['swap']} />
      {options.length === 0 && <p className="section-text picker-empty">Keine passende Alternative für deinen Trainingsort.</p>}
      <ul className="picker-list">
        {options.map((e) => {
          const warn = e.stresses.filter((a) => data.limitations.includes(a));
          return (
            <li key={e.id}>
              <button type="button" className="picker-item" onClick={() => onPick(e)}>
                <span className="picker-name">{e.name}</span>
                <span className="picker-sub">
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
        })}
      </ul>
    </div>
  );
}

/* ---------- Laufen ---------- */

function RunInfo({ session, profileId }: { session: PlannedSession; profileId: string }) {
  const now = Date.now();
  const recent = useLiveQuery(() => workoutsBetween(db, profileId, now - 30 * DAY_MS, now + 1), [profileId]);
  const runs = (recent ?? []).filter((w) => w.type === 'lauf' && w.distanceKm);
  const longest = runs.reduce<{ km: number; at: number } | null>(
    (best, w) => (w.type === 'lauf' && w.distanceKm && (!best || w.distanceKm > best.km) ? { km: w.distanceKm, at: w.startedAt } : best),
    null,
  );
  return (
    <section className="section section--tight">
      <p className="plan-big num">{session.run?.minutes ?? 30} Minuten locker</p>
      <p className="section-text">
        Locker heißt: Du kannst dabei in ganzen Sätzen reden. Gehpausen sind völlig in Ordnung.
        {session.run?.long && ' Das ist dein längerer Lauf der Woche – genauso locker, nur etwas länger.'}
      </p>
      <div className="plan-limit">
        {longest ? (
          <p>
            Dein längster Lauf der letzten 30 Tage: <strong className="num">{km(longest.km)}</strong> ({formatDate(longest.at)}). Heute am besten
            höchstens etwa <strong className="num">{km(longest.km * 1.1)}</strong>.
          </p>
        ) : (
          <p>Trag nach dem Lauf die Strecke ein. Dann zeigt dir die App hier, wie weit du beim nächsten Mal höchstens laufen solltest.</p>
        )}
        <WhyButton ids={['runSpike']} />
      </div>
    </section>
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
            Tipp: Liegt dort schon eine Einheit, tauschen beide die Tage. Möglichst keine Bein-Einheit direkt vor Padel oder Fußball.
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
                    void moveSession(db, plan, session.id, d.id).then(() => onMoved(`${session.label} liegt jetzt am ${d.long}.`));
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
