import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '../../db/db';
import { DAY_MS, formatDate, parseDayKey } from '../../lib/dates';
import { formatDecimal, sortedFixed, sportLabel, WEEKDAYS } from '../../profile/model';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { weeklySets } from '../../plan/engine';
import { usePlan } from '../../plan/hooks';
import { focusOf } from '../../plan/focus';
import { CYCLE_WEEKS, type Plan } from '../../plan/model';
import { activatePlan, createPlan, deletePlan, focusInput, isLighterWeek, listPlans, mondayKey, savePlan } from '../../plan/repo';
import { FOCUS_GROUPS, FOCUS_LEVELS } from '../../plan/slots';
import { Disclaimer, planTitle, sessionSummary, WhyButton } from '../../plan/ui';
import { WHY } from '../../plan/why';
import { findExercise, MUSCLES } from '../../training/exercises';
import { PlanNotices } from './PlanWeek';

/*
 * Der ganze Plan: Schwerpunkt, alle Einheiten der Woche, Sätze pro Muskel, alle Begründungen,
 * leichtere Woche, neu erstellen – und deine gespeicherten Pläne zum Wechseln.
 */

/** Aufteilung aus den Namen der Kraft-Einheiten, z. B. "Oberkörper / Ganzkörper". */
function splitText(plan: Plan): string {
  const kinds = [...new Set(plan.sessions.filter((s) => s.kind === 'kraft').map((s) => s.label.replace(/ [A-Z]$/, '')))];
  return kinds.length > 0 ? kinds.join(' / ') : 'Nur Ausdauer';
}

const LEVEL_LABEL = Object.fromEntries(FOCUS_LEVELS.map((l) => [l.id, l.label]));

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
        <p className="screen-intro">Noch kein aktiver Plan.</p>
        <div className="btn-row">
          <Link to="/training/plan/neu" className="btn btn-primary btn-block">
            Plan erstellen
          </Link>
        </div>
        <PlanList profileId={profileId} />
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
      <h1 className="screen-title">{plan.name ?? 'Dein Plan'}</h1>
      <p className="detail-when num">
        Block {plan.cycle} · seit {formatDate(start)} · Anpassung ab {formatDate(reviewAt)}
      </p>

      <PlanNotices plan={plan} data={data} />

      <dl className="stats">
        <div>
          <dt>Aufteilung</dt>
          <dd>{splitText(plan)}</dd>
        </div>
        <div>
          <dt>Einheiten</dt>
          <dd className="num">
            {plan.sessions.length}
            {fixed.length > 0 && ` + ${fixed.length} fest`}
          </dd>
        </div>
      </dl>

      <section className="section section--tight" aria-labelledby="focus-title">
        <h2 id="focus-title" className="section-title">
          Schwerpunkt
        </h2>
        {plan.focus ? (
          <dl className="focus-summary">
            {FOCUS_GROUPS.map((g) => {
              const level = focusOf(plan)[g.id];
              return (
                <div key={g.id}>
                  <dt>{g.label}</dt>
                  <dd data-level={level}>{LEVEL_LABEL[level]}</dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="section-text">Dieser Plan ist noch ohne Schwerpunkt entstanden. Du kannst jetzt einen wählen.</p>
        )}
        {plan.trimmed && (
          <p className="section-text builder-trim">
            Damit jede Einheit in deine {data.sessionMinutes} Minuten passt, hat die App bei einigen Bereichen Sätze gekürzt.
          </p>
        )}
        <div className="btn-row">
          <Link to={`/training/plan/bearbeiten/${plan.id}`} className="btn btn-secondary btn-block">
            {plan.focus ? 'Schwerpunkt & Übungen ändern' : 'Schwerpunkt wählen'}
          </Link>
        </div>
      </section>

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
          <WhyButton ids={plan.focus ? ['focusVolume', 'volume'] : ['volume']} />
        </section>
      )}

      <PlanList profileId={profileId} />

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
          void createPlan(db, profileId, data, Date.now(), focusInput(plan)).then(() => navigate('/training'));
        }}
        onCancel={() => setConfirmNew(false)}
      >
        <p className="dialog-text">
          Die App baut den Plan aus deinem aktuellen Profil neu und fängt mit Block 1 an. Schwerpunkt und gewählte Übungen bleiben, einzeln
          getauschte Übungen und geänderte Tage gehen verloren. Deine eingetragenen Einheiten bleiben.
        </p>
      </ConfirmDialog>
    </main>
  );
}

/** Deine Pläne: aktiver Plan und gespeicherte Pläne zum Wechseln oder Löschen. */
function PlanList({ profileId }: { profileId: string }) {
  const plans = useLiveQuery(() => listPlans(db, profileId), [profileId]);
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState<{ kind: 'wechseln' | 'loeschen'; plan: Plan } | null>(null);
  const [busy, setBusy] = useState(false);
  if (!plans) return null;

  const run = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.kind === 'wechseln') {
        await activatePlan(db, profileId, confirm.plan.id);
        navigate('/training');
      } else await deletePlan(db, confirm.plan.id);
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <section className="section" aria-labelledby="plans-title">
      <h2 id="plans-title" className="section-title">
        Deine Pläne
      </h2>
      <p className="section-text">Du kannst mehrere Pläne speichern und jederzeit wechseln. Dein Verlauf bleibt dabei erhalten.</p>
      {plans.length > 0 && (
        <ul className="plan-list">
          {plans.map((p) => {
            const isActive = p.status === 'aktiv';
            const strength = p.sessions.filter((s) => s.kind === 'kraft').length;
            return (
              <li key={p.id} className={`plan-card${isActive ? ' is-active' : ''}`} data-plan={p.id}>
                <div className="plan-card-head">
                  <span className="plan-card-name">{planTitle(p)}</span>
                  {isActive && <span className="tag tag--accent">Aktiv</span>}
                </div>
                <p className="plan-card-sub num">
                  {strength} Kraft-Einheiten{p.sessions.length > strength && ` + ${p.sessions.length - strength} Ausdauer`} · {splitText(p)}
                </p>
                {!isActive && (
                  <div className="btn-row">
                    <button type="button" className="btn btn-secondary" onClick={() => setConfirm({ kind: 'wechseln', plan: p })}>
                      Zu diesem Plan wechseln
                    </button>
                    <Link to={`/training/plan/bearbeiten/${p.id}`} className="btn btn-quiet">
                      Ändern
                    </Link>
                    <button type="button" className="btn btn-quiet btn-danger-text" onClick={() => setConfirm({ kind: 'loeschen', plan: p })}>
                      Löschen
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="btn-row">
        <Link to="/training/plan/neu" className="btn btn-secondary btn-block">
          Neuen Plan erstellen
        </Link>
      </div>
      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === 'loeschen' ? 'Plan löschen?' : 'Zu diesem Plan wechseln?'}
        confirmLabel={confirm?.kind === 'loeschen' ? 'Löschen' : 'Wechseln'}
        danger={confirm?.kind === 'loeschen'}
        busy={busy}
        onConfirm={() => void run()}
        onCancel={() => setConfirm(null)}
      >
        <p className="dialog-text">
          {confirm?.kind === 'loeschen'
            ? `„${confirm ? planTitle(confirm.plan) : ''}“ wird gelöscht. Deine eingetragenen Einheiten bleiben.`
            : `„${confirm ? planTitle(confirm.plan) : ''}“ wird dein aktiver Plan und beginnt in dieser Woche. Dein bisheriger Plan bleibt gespeichert.`}
        </p>
      </ConfirmDialog>
    </section>
  );
}
