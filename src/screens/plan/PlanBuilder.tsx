import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, ChevronLeft } from 'lucide-react';
import { db } from '../../db/db';
import { TextField } from '../../components/form';
import { LIMITATION_OPTIONS, WEEKDAYS, formatDecimal, type ProfileData } from '../../profile/model';
import { weeklySets } from '../../plan/engine';
import { buildFocusPlan, focusName, focusOf, muscleTotals, regionChoices, regionDoses, type RegionDose } from '../../plan/focus';
import { usePlan } from '../../plan/hooks';
import { formatRange, formatRir, type Plan } from '../../plan/model';
import { createFocusPlan, mondayKey, updateFocusPlan } from '../../plan/repo';
import { BALANCED, FOCUS_GROUPS, FOCUS_LEVELS, PRESETS, REGION_BY_ID, type Focus, type FocusGroup } from '../../plan/slots';
import { Disclaimer, planTitle, sessionSummary, WhyButton } from '../../plan/ui';
import type { WhyId } from '../../plan/why';
import { findExercise, MUSCLES, type Exercise, type Muscle } from '../../training/exercises';

/*
 * Plan erstellen oder ändern – in drei Schritten:
 * 1. Schwerpunkt je Muskelgruppe (Erhalten / Normal / Schwerpunkt)
 * 2. Übung je Bereich (z. B. obere Brust) – Empfehlung oben, Wahl bei dir
 * 3. Vorschau: Sätze, Wiederholungen und Reserve je Bereich, die Woche, Name
 */

const STEPS = ['Schwerpunkt', 'Übungen', 'Vorschau'];

/** Welche Muskeln zu einer Gruppe gehören (für die Anzeige „Sätze pro Woche“). */
const GROUP_MUSCLES: Record<FocusGroup, Muscle[]> = {
  brust: ['brust'],
  ruecken: ['ruecken'],
  schultern: ['schultern'],
  arme: ['bizeps', 'trizeps'],
  beine: ['beine_vorne', 'beine_hinten', 'po'],
  rumpf: ['rumpf'],
};

const SHORT: Partial<Record<Muscle, string>> = { bizeps: 'Bizeps', trizeps: 'Trizeps', beine_vorne: 'vorne', beine_hinten: 'hinten', po: 'Po' };

const sameFocus = (a: Focus, b: Focus) => FOCUS_GROUPS.every((g) => a[g.id] === b[g.id]);

export function PlanBuilder() {
  const { planId } = useParams();
  const { profileId, data, plan: active, custom } = usePlan();
  const editing = useLiveQuery(async () => (planId ? ((await db.plans.get(planId)) ?? null) : null), [planId]);

  if (active === undefined || editing === undefined) return null;
  if (planId && (editing === null || editing.profileId !== profileId)) {
    return (
      <main className="screen">
        <Link to="/training/plan" className="back-link">
          <ChevronLeft size={22} aria-hidden="true" /> Plan
        </Link>
        <h1 className="screen-title">Plan nicht gefunden</h1>
        <p className="screen-intro">Diesen Plan gibt es nicht mehr. Vielleicht wurde er gelöscht.</p>
      </main>
    );
  }
  return <Builder key={editing?.id ?? 'neu'} profileId={profileId} data={data} active={active} editing={editing ?? undefined} custom={custom} />;
}

function Builder({
  profileId,
  data,
  active,
  editing,
  custom,
}: {
  profileId: string;
  data: ProfileData;
  active: Plan | null;
  editing?: Plan;
  custom: Exercise[];
}) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [focus, setFocus] = useState<Focus>(editing?.focus ? focusOf(editing) : BALANCED);
  const [choices, setChoices] = useState<Record<string, string>>(editing?.choices ?? {});
  // Eigener Name? Sonst folgt der Name dem Schwerpunkt ("Brust & Arme").
  const autoName = !editing?.name || (editing.focus && editing.name === focusName(focusOf(editing)));
  const [name, setName] = useState<string | null>(autoName ? null : (editing?.name ?? null));
  const [busy, setBusy] = useState(false);

  const doses = regionDoses(focus, data, choices, custom);
  const shownName = name ?? focusName(focus);

  const go = (next: number) => {
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const back = () => {
    if (step > 0) go(step - 1);
    else navigate(active || editing ? '/training/plan' : '/training');
  };

  const save = async () => {
    setBusy(true);
    const input = { focus, choices, name: shownName };
    try {
      if (editing) await updateFocusPlan(db, editing, data, input);
      else await createFocusPlan(db, profileId, data, input);
      navigate('/training/plan');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="screen builder">
      <div className="onb-top">
        <button type="button" className="back-link onb-back" onClick={back}>
          <ChevronLeft size={22} aria-hidden="true" /> {step > 0 ? 'Zurück' : 'Abbrechen'}
        </button>
        <div className="onb-progress" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label={`Schritt ${step + 1} von ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <span key={s} className={i <= step ? 'is-done' : undefined} />
          ))}
        </div>
        <p className="onb-step num">
          Schritt {step + 1} von {STEPS.length}: {STEPS[step]}
        </p>
      </div>

      <h1 className="screen-title">{editing ? 'Plan ändern' : 'Neuer Plan'}</h1>

      {step === 0 && <FocusStep focus={focus} setFocus={setFocus} doses={doses} data={data} />}
      {step === 1 && <ExerciseStep doses={doses} data={data} custom={custom} choices={choices} setChoices={setChoices} />}
      {step === 2 && (
        <PreviewStep
          data={data}
          focus={focus}
          choices={choices}
          name={shownName}
          setName={setName}
          editing={editing}
          active={active}
          profileId={profileId}
          custom={custom}
        />
      )}

      <div className="btn-row builder-actions">
        {step < 2 ? (
          <button type="button" className="btn btn-primary btn-block" onClick={() => go(step + 1)} disabled={doses.length === 0}>
            {step === 0 ? 'Weiter: Übungen wählen' : 'Weiter: Vorschau'}
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-block" onClick={() => void save()} disabled={busy}>
            {editing ? 'Änderungen speichern' : 'Plan speichern und starten'}
          </button>
        )}
      </div>
      <Disclaimer />
    </main>
  );
}

/* ---------- Schritt 1: Schwerpunkt ---------- */

function FocusStep({ focus, setFocus, doses, data }: { focus: Focus; setFocus: (f: Focus) => void; doses: RegionDose[]; data: ProfileData }) {
  const totals = muscleTotals(doses);
  const legSport = data.fixedSessions.some((f) => f.sport === 'padel' || f.sport === 'fussball');
  const presetMatch = PRESETS.find((p) => sameFocus(p.focus, focus));

  return (
    <>
      <p className="screen-intro">
        Stell für jede Muskelgruppe ein, wie viel sie bekommen soll. Die App rechnet daraus Sätze, Tage und Übungen.
      </p>

      <section className="section section--tight" aria-labelledby="preset-title">
        <h2 id="preset-title" className="section-title">
          Vorschläge
        </h2>
        <div className="chips" role="radiogroup" aria-labelledby="preset-title">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" role="radio" className="chip" aria-checked={presetMatch?.id === p.id} onClick={() => setFocus({ ...p.focus })}>
              {p.label}
            </button>
          ))}
        </div>
        {!presetMatch && <p className="section-text builder-own">Eigene Auswahl</p>}
      </section>

      <section className="section" aria-labelledby="groups-title">
        <h2 id="groups-title" className="section-title">
          Muskelgruppen
        </h2>
        <ul className="focus-list">
          {FOCUS_GROUPS.map((g) => {
            const muscles = GROUP_MUSCLES[g.id];
            const values = muscles.map((m) => totals.get(m) ?? 0);
            const max = Math.max(...values);
            const text =
              muscles.length === 1
                ? `ca. ${Math.round(values[0])} Sätze pro Woche`
                : 'Sätze pro Woche: ' + muscles.map((m, i) => `${SHORT[m]} ${Math.round(values[i])}`).join(' · ');
            return (
              <li key={g.id} className="focus-group" data-level={focus[g.id]}>
                <div className="focus-head">
                  <span className="focus-name">{g.label}</span>
                </div>
                <p className="focus-hint">{g.hint}</p>
                <div className="segments focus-levels" role="radiogroup" aria-label={g.label}>
                  {FOCUS_LEVELS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      role="radio"
                      className="segment"
                      data-level={l.id}
                      aria-checked={focus[g.id] === l.id}
                      onClick={() => setFocus({ ...focus, [g.id]: l.id })}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
                <div className="focus-meter">
                  <span className="focus-bar" aria-hidden="true">
                    <span style={{ width: `${Math.min(100, (max / 20) * 100)}%` }} />
                  </span>
                  <span className="focus-sets num">{text}</span>
                </div>
                {g.id === 'beine' && focus.beine === 'erhalten' && legSport && (
                  <p className="focus-note">Padel und Fußball belasten deine Beine zusätzlich.</p>
                )}
              </li>
            );
          })}
        </ul>
        <WhyButton ids={['focusVolume', 'maintain', 'frequency']} label="Warum diese Zahlen?" />
      </section>
    </>
  );
}

/* ---------- Schritt 2: Übungen ---------- */

function ExerciseStep({
  doses,
  data,
  custom,
  choices,
  setChoices,
}: {
  doses: RegionDose[];
  data: ProfileData;
  custom: Exercise[];
  choices: Record<string, string>;
  setChoices: (c: Record<string, string>) => void;
}) {
  // Welche Übung schon in welchem Bereich steckt (jede Übung nur einmal im Plan).
  const usedBy = new Map(doses.map((d) => [d.choice.exercise.id, d.region.id]));
  // Bei Schwerpunkt alle Übungen zeigen, sonst nur die gewählte (aufklappbar) – so bleibt die Liste kürzer.
  const [open, setOpen] = useState<Set<string>>(() => new Set(doses.filter((d) => d.level === 'schwerpunkt').map((d) => d.region.id)));
  const limitLabel = (ids: string[]) => ids.map((id) => LIMITATION_OPTIONS.find((o) => o.id === id)?.label ?? id).join(', ');

  return (
    <>
      <p className="screen-intro">
        Für jeden Bereich steht die Empfehlung der App oben. Nimm die Übung, bei der du dich am wohlsten fühlst – fürs Wachstum zählt vor
        allem, dass du sie sauber und anstrengend machst.
      </p>
      <WhyButton ids={['ownChoice', 'lengthened']} label="Warum darf ich wählen?" />

      {FOCUS_GROUPS.map((g) => {
        const list = doses.filter((d) => d.region.group === g.id);
        if (list.length === 0) return null;
        return (
          <section key={g.id} className="section" aria-labelledby={`grp-${g.id}`}>
            <h2 id={`grp-${g.id}`} className="section-title">
              {g.label}
            </h2>
            {list.map((d) => {
              const all = regionChoices(d.region, data, custom);
              const expanded = open.has(d.region.id) || all.length <= 1;
              const options = expanded ? all : all.filter((c) => c.exercise.id === d.choice.exercise.id);
              const why = [...new Set(d.region.options.map((o) => o.why).filter((w): w is WhyId => !!w))];
              return (
                <div key={d.region.id} className="region">
                  <div className="region-head">
                    <h3 className="region-title" id={`reg-${d.region.id}`}>
                      {d.region.label}
                    </h3>
                    <span className="region-sets num">{d.sets} Sätze pro Woche</span>
                  </div>
                  <div className="choices" role="radiogroup" aria-labelledby={`reg-${d.region.id}`}>
                    {options.map((c) => {
                      const selected = d.choice.exercise.id === c.exercise.id;
                      const other = usedBy.get(c.exercise.id);
                      const taken = !!other && other !== d.region.id;
                      return (
                        <button
                          key={c.exercise.id}
                          type="button"
                          role="radio"
                          className="choice ex-choice"
                          aria-checked={selected}
                          disabled={taken}
                          data-exercise={c.exercise.id}
                          onClick={() => setChoices({ ...choices, [d.region.id]: c.exercise.id })}
                        >
                          <span className="choice-text">
                            <span className="choice-label">{c.exercise.name}</span>
                            {(c.recommended || c.warn.length > 0 || c.hard || taken) && (
                              <span className="ex-tags">
                                {c.recommended && <span className="tag tag--accent">Empfehlung</span>}
                                {c.warn.length > 0 && <span className="tag tag--warn">Belastet: {limitLabel(c.warn)}</span>}
                                {c.hard && <span className="tag">Eher für Geübte</span>}
                                {taken && <span className="tag">Schon bei {REGION_BY_ID.get(other)?.label}</span>}
                              </span>
                            )}
                            {c.note && <span className="choice-desc">{c.note}</span>}
                          </span>
                          <span className="choice-mark" aria-hidden="true">
                            {selected && <Check size={18} strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {!expanded && (
                    <button type="button" className="why-btn region-more" onClick={() => setOpen(new Set([...open, d.region.id]))}>
                      {all.length - 1 === 1 ? 'Andere Übung zeigen' : `${all.length - 1} andere Übungen zeigen`}
                    </button>
                  )}
                  {why.length > 0 && <WhyButton ids={why} label="Warum diese Empfehlung?" />}
                </div>
              );
            })}
          </section>
        );
      })}
    </>
  );
}

/* ---------- Schritt 3: Vorschau ---------- */

interface Prescription {
  slot: string;
  label: string;
  exercise: string;
  sets: number;
  /** Sätze an jedem Tag, an dem der Bereich drankommt. */
  perDay: number[];
  reps: string;
  rir?: string;
}

function prescriptions(plan: Plan, custom: Exercise[]): Prescription[] {
  const bySlot = new Map<string, Prescription>();
  for (const s of plan.sessions) {
    for (const e of s.exercises) {
      const ex = findExercise(e.exerciseId, custom);
      const p = bySlot.get(e.slot);
      if (p) {
        p.sets += e.sets;
        p.perDay.push(e.sets);
        continue;
      }
      const sec = ex.unit === 'sek';
      bySlot.set(e.slot, {
        slot: e.slot,
        label: REGION_BY_ID.get(e.slot)?.label ?? ex.name,
        exercise: ex.name,
        sets: e.sets,
        perDay: [e.sets],
        reps: `${formatRange(e.repMin, e.repMax)} ${sec ? 'Sek.' : 'Wdh.'}`,
        rir: sec ? undefined : formatRir(e),
      });
    }
  }
  const order = [...REGION_BY_ID.keys()];
  return [...bySlot.values()].sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
}

function PreviewStep({
  data,
  focus,
  choices,
  name,
  setName,
  editing,
  active,
  profileId,
  custom,
}: {
  data: ProfileData;
  focus: Focus;
  choices: Record<string, string>;
  name: string;
  setName: (n: string) => void;
  editing?: Plan;
  active: Plan | null;
  profileId: string;
  custom: Exercise[];
}) {
  const now = Date.now();
  const preview = buildFocusPlan(data, {
    profileId,
    cycle: editing?.cycle ?? 1,
    volumeStep: editing?.volumeStep ?? 0,
    startDate: editing?.startDate ?? mondayKey(now),
    now,
    focus,
    choices,
    name,
    custom,
  });
  const rows = prescriptions(preview, custom);
  const sets = weeklySets(preview, (id) => findExercise(id, custom));
  const muscleRows = MUSCLES.filter((m) => (sets.get(m.id) ?? 0) > 0);
  const strength = preview.sessions.filter((s) => s.kind === 'kraft');

  return (
    <>
      <p className="screen-intro">So sieht dein Plan aus. Wenn etwas nicht passt, geh zurück und ändere es.</p>

      <TextField label="Name des Plans" value={name} onChange={setName} maxLength={40} hint="Zum Beispiel „Sommer“ oder „Brust & Arme“." />

      <section className="section" aria-labelledby="rx-title">
        <h2 id="rx-title" className="section-title">
          So trainierst du jeden Bereich
        </h2>
        <p className="section-text">
          Pro Woche, verteilt auf {strength.length === 1 ? 'eine Kraft-Einheit' : `${strength.length} Kraft-Einheiten`}. RIR heißt
          „Wiederholungen in Reserve“: RIR 1 = aufhören, wenn noch etwa 1 saubere Wiederholung gegangen wäre.
        </p>
        <ul className="rx-list">
          {rows.map((r) => (
            <li key={r.slot} className="rx" data-slot={r.slot}>
              <p className="rx-region">{r.label}</p>
              <p className="rx-exercise">{r.exercise}</p>
              <p className="rx-dose num">
                <span className="plan-target-part">{r.sets} Sätze</span>
                {' · '}
                <span className="plan-target-part">{r.perDay.length === 1 ? 'an 1 Tag' : `an ${r.perDay.length} Tagen (${r.perDay.join(' + ')})`}</span>
                {' · '}
                <span className="plan-target-part">{r.reps}</span>
                {r.rir && (
                  <>
                    {' · '}
                    <span className="plan-target-part">{r.rir}</span>
                  </>
                )}
              </p>
            </li>
          ))}
        </ul>
        {preview.trimmed && (
          <p className="notice-text builder-trim">
            Damit jede Einheit in deine {data.sessionMinutes} Minuten passt, hat die App bei einigen Bereichen Sätze gekürzt – zuerst bei
            „Erhalten“ und bei kleinen Übungen.
          </p>
        )}
        <div className="why-list">
          <WhyButton ids={['frequency', 'perSession']} label="Warum auf mehrere Tage verteilt?" />
          <WhyButton ids={['rirIsolation']} label="Wie nah ans Muskelversagen?" />
        </div>
      </section>

      {muscleRows.length > 0 && (
        <section className="section" aria-labelledby="pv-sets-title">
          <h2 id="pv-sets-title" className="section-title">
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
        </section>
      )}

      <section className="section" aria-labelledby="pv-week-title">
        <h2 id="pv-week-title" className="section-title">
          Deine Woche
        </h2>
        <ul className="rows">
          {preview.sessions.map((s) => (
            <li key={s.id} className="row plan-row">
              <span>
                <span className="row-label">{WEEKDAYS.find((d) => d.id === s.weekday)?.long}</span>
                <span className="row-sub">
                  {s.label} · {sessionSummary(s)}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="section-text">Tage und einzelne Übungen kannst du später im Plan noch ändern.</p>
      </section>

      {!editing && active && (
        <p className="section-text builder-keep">
          Dein bisheriger Plan „{planTitle(active)}“ bleibt gespeichert. Du kannst jederzeit zurückwechseln.
        </p>
      )}
    </>
  );
}
