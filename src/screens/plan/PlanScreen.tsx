import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '../../db/db';
import { DAY_MS, formatDate, parseDayKey } from '../../lib/dates';
import { formatDecimal, sortedFixed, sportLabel, WEEKDAYS } from '../../profile/model';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { weeklySets } from '../../plan/engine';
import { usePlan } from '../../plan/hooks';
import { CYCLE_WEEKS } from '../../plan/model';
import { createPlan, isLighterWeek, mondayKey, savePlan } from '../../plan/repo';
import { Disclaimer, sessionSummary, WhyButton } from '../../plan/ui';
import { WHY } from '../../plan/why';
import { findExercise, MUSCLES } from '../../training/exercises';
import { PlanNotices } from './PlanWeek';

/*
 * Der ganze Plan: Aufbau, alle Einheiten der Woche, Sätze pro Muskel, alle Begründungen,
 * leichtere Woche, neu erstellen.
 */

const SPLIT_LABEL = { gk: 'Ganzkörper', okuk: 'Oberkörper / Unterkörper', ppl: 'Drücken / Ziehen / Beine', keine: 'Nur Ausdauer' };

export function PlanScreen() {
  const { profileId, data, plan, custom } = usePlan();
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
        <p className="screen-intro">Noch kein Plan. Erstelle ihn im Training-Tab.</p>
      </main>
    );
  }

  const now = Date.now();
  const start = parseDayKey(plan.startDate)?.getTime() ?? now;
  const reviewAt = start + CYCLE_WEEKS * 7 * DAY_MS;
  const lighter = isLighterWeek(plan, now);
  const sets = weeklySets(plan, (id) => findExercise(id, custom));
  const muscleRows = MUSCLES.filter((m) => (sets.get(m.id) ?? 0) > 0);
  const fixed = sortedFixed(data.fixedSessions);

  return (
    <main className="screen">
      <Link to="/training" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Training
      </Link>
      <h1 className="screen-title">Dein Plan</h1>
      <p className="detail-when num">
        Block {plan.cycle} · seit {formatDate(start)} · Anpassung ab {formatDate(reviewAt)}
      </p>

      <PlanNotices plan={plan} data={data} />

      <dl className="stats">
        <div>
          <dt>Aufteilung</dt>
          <dd>{SPLIT_LABEL[plan.split]}</dd>
        </div>
        <div>
          <dt>Einheiten</dt>
          <dd className="num">
            {plan.sessions.length}
            {fixed.length > 0 && ` + ${fixed.length} fest`}
          </dd>
        </div>
      </dl>

      <section className="section section--tight" aria-labelledby="plan-week-title">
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
          <WhyButton ids={['progression', 'rir', 'rest']} label="Gewicht, Reserve und Pausen" />
          <WhyButton ids={['comeback']} label={WHY.comeback.title} />
        </div>
      </section>

      {muscleRows.length > 0 && (
        <section className="section" aria-labelledby="sets-title">
          <h2 id="sets-title" className="section-title">
            Sätze pro Woche
          </h2>
          <p className="section-text">Direkt trainiert zählt 1, wenn ein Muskel nur mithilft, zählt der Satz halb.</p>
          <dl className="muscle-sets">
            {muscleRows.map((m) => (
              <div key={m.id}>
                <dt>{m.label}</dt>
                <dd className="num">{formatDecimal(sets.get(m.id), 1)}</dd>
              </div>
            ))}
          </dl>
          <WhyButton ids={['volume']} />
        </section>
      )}

      <section className="section" aria-labelledby="actions-title">
        <h2 id="actions-title" className="section-title">
          Plan ändern
        </h2>
        <p className="section-text">
          Einzelne Übungen tauschst du in der jeweiligen Einheit, dort kannst du auch den Tag ändern.
        </p>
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
            Plan neu erstellen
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
        title="Plan neu erstellen?"
        confirmLabel="Neu erstellen"
        onConfirm={() => {
          setConfirmNew(false);
          void createPlan(db, profileId, data).then(() => navigate('/training'));
        }}
        onCancel={() => setConfirmNew(false)}
      >
        <p className="dialog-text">
          Die App baut den Plan aus deinem aktuellen Profil neu und fängt mit Block 1 an. Getauschte Übungen und geänderte Tage gehen dabei
          verloren. Deine eingetragenen Einheiten bleiben.
        </p>
      </ConfirmDialog>
    </main>
  );
}
