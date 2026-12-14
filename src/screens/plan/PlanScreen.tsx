import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '../../db/db';
import { formatDate, parseDayKey } from '../../lib/dates';
import { formatDecimal, sortedFixed, sportLabel, WEEKDAYS } from '../../profile/model';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { usePlan } from '../../plan/hooks';
import { PROGRAM_NAME, PROGRAM_WEEKS, PROGRESSION_RULES, TECHNIQUE_RULES, WARMUP_TEXT, WEEKLY_SETS } from '../../plan/program';
import { isLighterWeek, mondayKey, planEnd, savePlan, startProgram, weekOfPlan } from '../../plan/repo';
import { Disclaimer, sessionSummary, WhyButton } from '../../plan/ui';
import { WHY } from '../../plan/why';
import { PlanNotices } from './PlanWeek';

/*
 * Der ganze Plan: Woche, So trainierst du (Aufwärmen, Technik, Steigern), Sätze pro Woche,
 * alle Begründungen, leichtere Woche, neu starten.
 */

export function PlanScreen() {
  const { profileId, data, plan } = usePlan();
  const navigate = useNavigate();
  const [confirmNew, setConfirmNew] = useState(false);

  if (plan === undefined) return null;
  if (plan === null) {
    return (
      <main className="screen">
        <Link to="/training" className="back-link">
          <ChevronLeft size={22} aria-hidden="true" /> Training
        </Link>
        <h1 className="screen-title">Dein Plan</h1>
        <p className="screen-intro">Du hast deinen Plan „{PROGRAM_NAME}“ noch nicht gestartet.</p>
        <div className="btn-row">
          <Link to="/training" className="btn btn-primary btn-block">
            Zum Start im Training-Tab
          </Link>
        </div>
      </main>
    );
  }

  const now = Date.now();
  const start = parseDayKey(plan.startDate)?.getTime() ?? now;
  const weekNo = Math.min(weekOfPlan(plan, now), PROGRAM_WEEKS);
  const lighter = isLighterWeek(plan, now);
  const fixed = sortedFixed(data.fixedSessions);
  const strength = plan.sessions.filter((s) => s.kind === 'kraft');
  const durations = [...new Set(strength.map((s) => s.minutes).filter((m): m is number => !!m))].sort((a, b) => a - b);

  return (
    <main className="screen">
      <Link to="/training" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Training
      </Link>
      <h1 className="screen-title">{plan.name ?? PROGRAM_NAME}</h1>
      <p className="detail-when num">
        {formatDate(start)} bis {formatDate(planEnd(plan))} · Woche {weekNo} von {PROGRAM_WEEKS}
      </p>

      <PlanNotices plan={plan} />

      <dl className="stats">
        <div>
          <dt>Krafttage</dt>
          <dd className="num">
            {strength.length}
            {fixed.length > 0 && ` + ${fixed.length} fest`}
          </dd>
        </div>
        <div>
          <dt>Dauer</dt>
          <dd className="num">
            {durations.length > 1 ? `${durations[0]}–${durations[durations.length - 1]}` : durations[0]} Min.
          </dd>
        </div>
      </dl>

      <section className="section" aria-labelledby="plan-week-title">
        <h2 id="plan-week-title" className="section-title">
          Deine Woche
        </h2>
        <ul className="rows">
          {WEEKDAYS.map((d) => {
            const sessions = plan.sessions.filter((s) => s.weekday === d.id);
            const fixedToday = fixed.filter((f) => f.weekday === d.id);
            if (sessions.length === 0 && fixedToday.length === 0)
              return (
                <li key={d.id} className="row plan-row is-rest">
                  <span className="row-label">{d.long}</span>
                  <span className="row-value">Ruhetag</span>
                </li>
              );
            return (
              <li key={d.id}>
                {sessions.map((s) => (
                  <Link key={s.id} to={`/training/plan/${s.id}`} className="row plan-row">
                    <span>
                      <span className="row-label">{d.long}</span>
                      <span className="row-sub">
                        {s.label} · {sessionSummary(s)}
                      </span>
                    </span>
                    <ChevronRight size={20} className="row-chevron" aria-hidden="true" />
                  </Link>
                ))}
                {fixedToday.map((f) => (
                  <div key={f.id} className="row plan-row">
                    <span>
                      <span className="row-label">{d.long}</span>
                      <span className="row-sub">
                        {sportLabel(f)} · fester Termin, {f.durationMin} Min.
                      </span>
                    </span>
                  </div>
                ))}
              </li>
            );
          })}
        </ul>
        <p className="section-text">Die Tage kannst du in jeder Einheit verschieben. Zwischen den beiden Beintagen sollte mindestens ein Ruhetag liegen.</p>
        <WhyButton ids={['placement', 'frequency']} />
      </section>

      <section className="section" aria-labelledby="how-title">
        <h2 id="how-title" className="section-title">
          So trainierst du
        </h2>
        <h3 className="plan-subtitle">Aufwärmen</h3>
        <p className="section-text">{WARMUP_TEXT}</p>
        <h3 className="plan-subtitle">Technik</h3>
        <ul className="plan-rules">
          {TECHNIQUE_RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <WhyButton ids={['lengthened', 'lengthenedPartials', 'rir']} />
        <h3 className="plan-subtitle">Gewicht steigern</h3>
        <ul className="plan-rules">
          {PROGRESSION_RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="section-text">Die App rechnet dir vor jeder Einheit das passende Gewicht aus deinen letzten Sätzen aus.</p>
        <WhyButton ids={['progression', 'stall', 'comeback']} />
      </section>

      <section className="section" aria-labelledby="sets-title">
        <h2 id="sets-title" className="section-title">
          Sätze pro Woche
        </h2>
        <p className="section-text">Laut deinem Plan. Direkt trainiert zählt voll; wenn ein Muskel nur mithilft, zählt der Satz halb.</p>
        <table className="plan-sets">
          <thead>
            <tr>
              <th scope="col">Muskel</th>
              <th scope="col" className="num">
                Sätze
              </th>
              <th scope="col" className="num">
                Tage
              </th>
            </tr>
          </thead>
          <tbody>
            {WEEKLY_SETS.map((m) => (
              <tr key={m.label}>
                <th scope="row">{m.label}</th>
                <td className="num">
                  {m.total}
                  {m.indirect !== undefined && (
                    <span className="plan-sets-sub">
                      {m.direct} + {formatDecimal(m.indirect, 1)} halb
                    </span>
                  )}
                </td>
                <td className="num">{m.perWeek}×</td>
              </tr>
            ))}
          </tbody>
        </table>
        <WhyButton ids={['volume', 'perSession']} />
      </section>

      <section className="section" aria-labelledby="why-title">
        <h2 id="why-title" className="section-title">
          Warum so?
        </h2>
        <p className="section-text">Tipp auf einen Punkt, um die Begründung und die Quelle zu sehen.</p>
        <div className="why-list">
          {plan.why.map((id) => (
            <WhyButton key={id} ids={[id]} label={WHY[id].title} />
          ))}
          <WhyButton ids={['upperChest', 'tricepsOverhead', 'bicepsRegions', 'legCurlSeated']} label="Warum diese Übungen?" />
        </div>
      </section>

      <section className="section" aria-labelledby="actions-title">
        <h2 id="actions-title" className="section-title">
          Plan ändern
        </h2>
        <p className="section-text">Übungen tauschst du in der jeweiligen Einheit (mit der Tauschliste aus deinem Plan). Dort kannst du auch den Tag ändern.</p>
        <div className="btn-row">
          {lighter ? (
            <button type="button" className="btn btn-secondary btn-block" onClick={() => void savePlan(db, { ...plan, lighterWeek: undefined })}>
              Leichtere Woche beenden
            </button>
          ) : (
            <button type="button" className="btn btn-secondary btn-block" onClick={() => void savePlan(db, { ...plan, lighterWeek: mondayKey(now) })}>
              Diese Woche leichter trainieren
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-block" onClick={() => setConfirmNew(true)}>
            Plan neu starten
          </button>
          <Link to="/training/quellen" className="btn btn-quiet btn-block">
            Alle Quellen
          </Link>
        </div>
        <WhyButton ids={['deload']} label="Wozu eine leichtere Woche?" />
      </section>

      <Disclaimer />

      <ConfirmDialog
        open={confirmNew}
        title="Plan neu starten?"
        confirmLabel="Neu starten"
        onConfirm={() => {
          setConfirmNew(false);
          void startProgram(db, profileId).then(() => navigate('/training'));
        }}
        onCancel={() => setConfirmNew(false)}
      >
        <p className="dialog-text">
          Der Plan beginnt in dieser Woche wieder mit Woche 1. Getauschte Übungen und verschobene Tage gehen zurück auf den Stand aus deinem
          Plan. Deine eingetragenen Einheiten bleiben.
        </p>
      </ConfirmDialog>
    </main>
  );
}
