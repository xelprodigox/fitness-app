import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Check, ChevronRight } from 'lucide-react';
import { db } from '../../db/db';
import { formatDate } from '../../lib/dates';
import { sportLabel, type ProfileData } from '../../profile/model';
import { planBasis } from '../../plan/engine';
import { usePlan } from '../../plan/hooks';
import { CYCLE_WEEKS, type Plan } from '../../plan/model';
import { adherence, createPlan, isLighterWeek, mondayKey, renewPlan, reviewDue, savePlan, weekdayOf, weekOfCycle, type DayOverview } from '../../plan/repo';
import { Disclaimer, sessionSummary, WhyButton } from '../../plan/ui';
import { workoutTitle } from '../../training/model';

/*
 * Training-Tab oben: "Diese Woche" mit Plan, erledigten Einheiten und Hinweisen
 * (Anpassung nach 6 Wochen, Profil geändert). Ohne Plan: Knopf "Plan erstellen".
 */

const dayShort = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });

export function PlanWeek() {
  const { profileId, data, plan, week } = usePlan();
  const [busy, setBusy] = useState(false);

  if (plan === undefined) return null;

  if (plan === null) {
    return (
      <section className="plan-intro" aria-labelledby="plan-title">
        <h2 id="plan-title" className="section-title">
          Dein Trainingsplan
        </h2>
        <p className="section-text">
          Die App baut dir aus deinem Profil einen Wochenplan: welche Einheit an welchem Tag, mit Übungen, Sätzen und Pausen.
          Zu jedem Teil gibt es ein „Warum?“ mit Quelle. Alles bleibt auf deinem Handy.
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void createPlan(db, profileId, data).finally(() => setBusy(false));
            }}
          >
            Plan erstellen
          </button>
        </div>
        <Disclaimer />
      </section>
    );
  }

  const now = Date.now();
  const weekNo = Math.min(weekOfCycle(plan, now), CYCLE_WEEKS);
  const lighter = isLighterWeek(plan, now);

  return (
    <section aria-labelledby="week-title">
      <PlanNotices plan={plan} data={data} />
      <div className="week-head">
        <h2 id="week-title" className="section-title">
          Diese Woche
        </h2>
        <span className="week-meta num">
          Woche {weekNo} von {CYCLE_WEEKS}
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

/** Hinweise: Anpassung nach 6 Wochen fällig, Profil geändert. */
export function PlanNotices({ plan, data }: { plan: Plan; data: ProfileData }) {
  const now = Date.now();
  const due = reviewDue(plan, now);
  const changed = plan.basis !== planBasis(data);
  const [stats, setStats] = useState<{ planned: number; done: number; ratio: number } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!due) return;
    void adherence(db, plan, now).then(setStats);
    // Nur neu rechnen, wenn sich der Plan ändert.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [due, plan.id]);

  const run = (fn: () => Promise<unknown>) => {
    setBusy(true);
    void fn().finally(() => setBusy(false));
  };

  if (changed) {
    return (
      <div className="notice" role="status">
        <p className="notice-title">Dein Profil hat sich geändert</p>
        <p className="notice-text">Soll die App den Plan passend zu deinen neuen Angaben neu erstellen? Dein Verlauf bleibt erhalten.</p>
        <div className="btn-row">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(() => createPlan(db, plan.profileId, data))}>
            Neu erstellen
          </button>
          <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => run(() => savePlan(db, { ...plan, basis: planBasis(data) }))}>
            Plan behalten
          </button>
        </div>
      </div>
    );
  }

  if (!due || !stats) return null;
  const percent = Math.round(stats.ratio * 100);
  const text =
    stats.ratio >= 0.75
      ? 'Stark! Im nächsten Block gibt es bei den ersten Grundübungen einen Satz mehr und die Läufe werden etwas länger.'
      : stats.ratio >= 0.5
        ? 'Gut dabei. Der nächste Block bleibt beim gleichen Umfang, die Läufe werden etwas länger.'
        : `Vielleicht sind ${data.sessionsPerWeek} Einheiten pro Woche gerade zu viel. Du kannst die Zahl im Profil senken – ein kleiner Plan, den du schaffst, bringt mehr.`;

  return (
    <div className="notice" role="status">
      <p className="notice-title">{CYCLE_WEEKS} Wochen mit diesem Plan – Zeit für ein Update</p>
      <p className="notice-text num">
        Du hast {stats.done} von {stats.planned} geplanten Einheiten gemacht ({percent} %).
      </p>
      <p className="notice-text">{text}</p>
      <div className="btn-row">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(() => renewPlan(db, plan, data, stats.ratio))}>
          Plan anpassen
        </button>
        {!isLighterWeek(plan, now) && (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => run(() => savePlan(db, { ...plan, lighterWeek: mondayKey(now), reviewSnoozedUntil: now + 7 * 24 * 60 * 60 * 1000 }))}
          >
            Erst eine leichtere Woche
          </button>
        )}
        <button
          type="button"
          className="btn btn-quiet"
          disabled={busy}
          onClick={() => run(() => savePlan(db, { ...plan, reviewSnoozedUntil: now + 3 * 24 * 60 * 60 * 1000 }))}
        >
          Später
        </button>
      </div>
      <WhyButton ids={['review', 'deload', 'volume']} />
    </div>
  );
}
