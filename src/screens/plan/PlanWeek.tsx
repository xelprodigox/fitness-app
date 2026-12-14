import { useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, ChevronRight } from 'lucide-react';
import { db } from '../../db/db';
import { formatDate } from '../../lib/dates';
import { sportLabel } from '../../profile/model';
import { usePlan } from '../../plan/hooks';
import type { Plan } from '../../plan/model';
import { PROGRAM_NAME, PROGRAM_WEEKS } from '../../plan/program';
import { hasOldPlan, isLighterWeek, legDaysTooClose, planEnd, planFinished, startProgram, weekdayOf, weekOfPlan, type DayOverview } from '../../plan/repo';
import { Disclaimer, sessionSummary, WhyButton } from '../../plan/ui';
import { workoutTitle } from '../../training/model';
import { ConfirmDialog } from '../../components/ConfirmDialog';

/*
 * Training-Tab oben: "Diese Woche" mit deinem Plan, erledigten Einheiten und Hinweisen.
 * Ohne Plan: Karte "Plan starten".
 */

const dayShort = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });

export function PlanWeek() {
  const { profileId, plan, week } = usePlan();

  if (plan === undefined) return null;
  if (plan === null) return <StartCard profileId={profileId} />;

  const now = Date.now();
  const weekNo = Math.min(weekOfPlan(plan, now), PROGRAM_WEEKS);
  const lighter = isLighterWeek(plan, now);

  return (
    <section aria-labelledby="week-title">
      <PlanNotices plan={plan} />
      <div className="week-head">
        <h2 id="week-title" className="section-title">
          Diese Woche
        </h2>
        <span className="week-meta num">
          Woche {weekNo} von {PROGRAM_WEEKS}
          {lighter && ' · leichter'}
        </span>
      </div>
      {week && <WeekList week={week} />}
      <div className="btn-row">
        <Link to="/training/plan" className="btn btn-secondary btn-block">
          Ganzer Plan mit „Warum?“
        </Link>
      </div>
    </section>
  );
}

/** Noch kein Plan (oder noch ein Plan aus dem früheren Baukasten): festen Plan starten. */
function StartCard({ profileId }: { profileId: string }) {
  const old = useLiveQuery(() => hasOldPlan(db, profileId), [profileId]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const start = () => {
    setBusy(true);
    void startProgram(db, profileId).finally(() => {
      setBusy(false);
      setConfirm(false);
    });
  };

  return (
    <section className="plan-intro" aria-labelledby="plan-title">
      <h2 id="plan-title" className="section-title">
        Dein Trainingsplan
      </h2>
      <p className="plan-intro-name">{PROGRAM_NAME}</p>
      <p className="section-text">
        5 Krafttage pro Woche, {PROGRAM_WEEKS} Wochen lang. Brust und Arme trainierst du je 3-mal pro Woche. Zu jeder Übung stehen Sätze,
        Wiederholungen, Reserve, Pause und die Ausführung aus deinem Plan-Dokument – dazu eine Tauschliste.
      </p>
      {old && (
        <p className="section-text">
          Dein bisheriger Plan aus dem Plan-Baukasten wird dabei ersetzt. Deine eingetragenen Einheiten bleiben erhalten.
        </p>
      )}
      <div className="btn-row">
        <button type="button" className="btn btn-primary btn-block" disabled={busy || old === undefined} onClick={() => (old ? setConfirm(true) : start())}>
          Plan starten
        </button>
      </div>
      <p className="section-text plan-intro-note">Woche 1 ist die aktuelle Woche. Tage und Übungen kannst du danach anpassen.</p>
      <Disclaimer />
      <ConfirmDialog
        open={confirm}
        title="Neuen Plan starten?"
        confirmLabel="Plan starten"
        busy={busy}
        onConfirm={start}
        onCancel={() => setConfirm(false)}
      >
        <p className="dialog-text">
          „{PROGRAM_NAME}“ ersetzt deinen bisherigen Plan. Deine eingetragenen Einheiten, Bestleistungen und Check-ins bleiben erhalten.
        </p>
      </ConfirmDialog>
    </section>
  );
}

function WeekList({ week }: { week: DayOverview[] }) {
  const today = weekdayOf(Date.now());
  return (
    <ol className="week">
      {week.map((day) => {
        const empty = day.planned.length === 0 && day.fixed.length === 0 && day.extra.length === 0;
        return (
          <li key={day.weekday} className={`week-day${day.weekday === today ? ' is-today' : ''}${day.weekday < today ? ' is-past' : ''}`}>
            <span className="week-date num">
              <span>{dayShort.format(day.date).replace('.', '')}</span>
              <span>{formatDate(day.date).slice(0, 6)}</span>
            </span>
            <div className="week-items">
              {day.planned.map(({ session, workoutId }) => (
                <Link key={session.id} to={`/training/plan/${session.id}`} className={`week-item${workoutId ? ' is-done' : ''}`}>
                  <span className="week-item-main">
                    <span className="week-item-title">{session.label}</span>
                    <span className="week-item-sub">{workoutId ? 'Erledigt' : sessionSummary(session)}</span>
                  </span>
                  {workoutId ? <Check size={22} strokeWidth={3} className="week-check" aria-label="erledigt" /> : <ChevronRight size={20} className="row-chevron" aria-hidden="true" />}
                </Link>
              ))}
              {day.fixed.map(({ fixed, workoutId }) => (
                <div key={fixed.id} className={`week-item week-item--fixed${workoutId ? ' is-done' : ''}`}>
                  <span className="week-item-main">
                    <span className="week-item-title">{sportLabel(fixed)}</span>
                    <span className="week-item-sub">{workoutId ? 'Erledigt' : `Fester Termin · ${fixed.durationMin} Min.`}</span>
                  </span>
                  {workoutId && <Check size={22} strokeWidth={3} className="week-check" aria-label="erledigt" />}
                </div>
              ))}
              {day.extra.map((w) => (
                <Link key={w.id} to={`/training/einheit/${w.id}`} className="week-item is-done week-item--extra">
                  <span className="week-item-main">
                    <span className="week-item-title">{workoutTitle(w)}</span>
                    <span className="week-item-sub">Zusätzlich</span>
                  </span>
                  <Check size={22} strokeWidth={3} className="week-check" aria-label="erledigt" />
                </Link>
              ))}
              {empty && <span className="week-rest">Ruhetag</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Hinweise: Plan vorbei, Beintage zu nah beieinander. */
export function PlanNotices({ plan }: { plan: Plan }) {
  const now = Date.now();
  const [busy, setBusy] = useState(false);

  if (planFinished(plan, now)) {
    return (
      <div className="notice" role="status">
        <p className="notice-title">Dein Plan ist geschafft</p>
        <p className="notice-text num">
          Die {PROGRAM_WEEKS} Wochen endeten am {formatDate(planEnd(plan))}. Du kannst einfach weitertrainieren oder den Plan mit Woche 1 neu
          starten.
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void startProgram(db, plan.profileId).finally(() => setBusy(false));
            }}
          >
            Neu starten
          </button>
        </div>
      </div>
    );
  }

  if (legDaysTooClose(plan)) {
    return (
      <div className="notice notice--warn" role="status">
        <p className="notice-title">Beintage direkt hintereinander</p>
        <p className="notice-text">
          Deine beiden Beintage liegen ohne freien Tag dazwischen. Dein Plan rät zu mindestens einem Ruhetag zwischen den Beintagen. Tipp auf
          eine Einheit und dann auf „Anderer Tag?“.
        </p>
        <WhyButton ids={['placement']} />
      </div>
    );
  }
  return null;
}
