import { useState, type ReactElement } from 'react';
import { Trash2 } from 'lucide-react';
import { ChoiceCards, Chips, Field, Group, NumberField, Stepper, TextField, toggleIn } from '../components/form';
import { daysUntil, describeCountdown, formatDayKey, parseDayKey, toDayKey } from '../lib/dates';
import {
  ageFromBirthYear,
  birthYearFromAge,
  EXPERIENCE_OPTIONS,
  FIXED_DURATION_OPTIONS,
  formatDecimal,
  GOAL_OPTIONS,
  labelOf,
  LIMITATION_OPTIONS,
  LOCATION_OPTIONS,
  MEASUREMENTS,
  SESSION_MINUTE_OPTIONS,
  SESSIONS_MAX,
  SESSIONS_MIN,
  SEX_OPTIONS,
  sortedFixed,
  SPORT_OPTIONS,
  sportLabel,
  WEEKDAYS,
  type FixedSession,
  type FixedSport,
  type GoalId,
  type ProfileData,
  type Weekday,
} from './model';
import {
  validateAbout,
  validateFixed,
  validateGoals,
  validateStart,
  validateTraining,
  validateWow,
  type Errors,
} from './validate';

/*
 * Die Abschnitte des Profils. Jeder Abschnitt hat ein Formular, eine Prüfung und eine Kurzfassung.
 * Dieselben Formulare werden in der Einrichtung (Schritt für Schritt) und im Profil (Bearbeiten) benutzt.
 */

export interface SectionProps {
  data: ProfileData;
  set: (patch: Partial<ProfileData>) => void;
  errors: Errors;
}

export type SectionId = 'ueber-dich' | 'ziele' | 'training' | 'termine' | 'einschraenkungen' | 'warum' | 'staunen' | 'startwerte';

export interface SectionDef {
  id: SectionId;
  /** Überschrift im Profil */
  title: string;
  /** Große Frage in der Einrichtung */
  question: string;
  intro?: string;
  /** Darf in der Einrichtung übersprungen werden. */
  optional?: boolean;
  Form: (props: SectionProps) => ReactElement;
  validate: (d: ProfileData) => Errors;
  summary: (d: ProfileData) => string;
}

/* ---------- Über dich ---------- */

function AboutForm({ data, set, errors }: SectionProps) {
  return (
    <>
      <NumberField
        label="Alter"
        unit="Jahre"
        integer
        value={ageFromBirthYear(data.birthYear)}
        onChange={(age) => set({ birthYear: birthYearFromAge(age) })}
        error={errors.age}
      />
      <Group label="Geschlecht" hint="Optional.">
        <Chips
          label="Geschlecht"
          options={SEX_OPTIONS}
          selected={data.sex ? [data.sex] : []}
          onToggle={(id) => set({ sex: data.sex === id ? undefined : id })}
        />
      </Group>
      <div className="field-row">
        <NumberField
          label="Größe"
          unit="cm"
          integer
          value={data.heightCm}
          onChange={(heightCm) => set({ heightCm })}
          error={errors.heightCm}
        />
        <NumberField
          label="Gewicht"
          unit="kg"
          value={data.start.weightKg}
          onChange={(weightKg) => set({ start: { ...data.start, weightKg } })}
          error={errors.weightKg}
        />
      </div>
      <Group label="Trainingserfahrung" error={errors.experience}>
        <ChoiceCards
          options={EXPERIENCE_OPTIONS}
          selected={data.experience ? [data.experience] : []}
          onToggle={(experience) => set({ experience })}
        />
      </Group>
    </>
  );
}

/* ---------- Ziele ---------- */

function GoalsForm({ data, set, errors }: SectionProps) {
  const toggleGoal = (id: GoalId) => {
    const goals = toggleIn(data.goals, id);
    let primaryGoal = data.primaryGoal && goals.includes(data.primaryGoal) ? data.primaryGoal : undefined;
    if (goals.length === 1) primaryGoal = goals[0];
    set({ goals, primaryGoal });
  };
  const chosen = GOAL_OPTIONS.filter((g) => data.goals.includes(g.id));

  return (
    <>
      <Group label="Deine Ziele" hint="Du kannst mehrere wählen." error={errors.goals}>
        <ChoiceCards options={GOAL_OPTIONS} selected={data.goals} onToggle={toggleGoal} multiple />
      </Group>
      {chosen.length >= 2 && (
        <Group
          label="Was ist dein Hauptziel?"
          hint="Dein wichtigstes Ziel. Die anderen zählen als Nebenziele."
          error={errors.primaryGoal}
        >
          <Chips
            label="Hauptziel"
            options={chosen}
            selected={data.primaryGoal ? [data.primaryGoal] : []}
            onToggle={(primaryGoal) => set({ primaryGoal })}
          />
        </Group>
      )}
    </>
  );
}

/* ---------- Training ---------- */

function TrainingForm({ data, set, errors }: SectionProps) {
  return (
    <>
      <Group
        label="Einheiten pro Woche"
        hint="Dein Wochenziel: Gym, Laufen oder Intervalle. Feste Termine wie Padel kommen noch dazu. Dein Trainingsplan hat 5 Krafttage."
        error={errors.sessionsPerWeek}
      >
        <Stepper
          label="Einheiten pro Woche"
          value={data.sessionsPerWeek}
          min={SESSIONS_MIN}
          max={SESSIONS_MAX}
          unit={data.sessionsPerWeek === 1 ? 'Einheit' : 'Einheiten'}
          onChange={(sessionsPerWeek) => set({ sessionsPerWeek })}
        />
      </Group>
      <Group label="Dauer pro Einheit">
        <Chips
          label="Dauer pro Einheit"
          options={SESSION_MINUTE_OPTIONS.map((m) => ({ id: m, label: `${m} Min.` }))}
          selected={[data.sessionMinutes]}
          onToggle={(sessionMinutes) => set({ sessionMinutes })}
        />
      </Group>
      <Group label="Wo trainierst du?" hint="Auch beides möglich." error={errors.locations}>
        <Chips
          label="Trainingsorte"
          multiple
          options={LOCATION_OPTIONS}
          selected={data.locations}
          onToggle={(id) => set({ locations: toggleIn(data.locations, id) })}
        />
      </Group>
      <Group label="Welche Tage passen dir meistens?" hint="Optional. Die Tage deines Trainingsplans verschiebst du direkt im Plan.">
        <Chips
          label="Trainingstage"
          week
          multiple
          options={WEEKDAYS.map((d) => ({ id: d.id, label: d.short }))}
          selected={data.preferredDays}
          onToggle={(id) => set({ preferredDays: toggleIn(data.preferredDays, id).sort() })}
        />
      </Group>
    </>
  );
}

/* ---------- Feste Termine ---------- */

function describeFixed(s: FixedSession): string {
  return `${sportLabel(s)} am ${labelOf(
    WEEKDAYS.map((d) => ({ id: d.id, label: d.long })),
    s.weekday,
  )}, ${s.durationMin} Minuten`;
}

function FixedForm({ data, set }: SectionProps) {
  const [adding, setAdding] = useState(false);
  const [sport, setSport] = useState<FixedSport>('padel');
  const [name, setName] = useState('');
  const [weekday, setWeekday] = useState<Weekday | undefined>();
  const [duration, setDuration] = useState(90);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setAdding(false);
    setSport('padel');
    setName('');
    setWeekday(undefined);
    setDuration(90);
    setError(null);
  };

  const add = () => {
    if (sport === 'andere' && !name.trim()) return setError('Bitte gib der Sportart einen Namen.');
    if (weekday === undefined) return setError('Bitte wähle den Wochentag.');
    const session: FixedSession = {
      id: crypto.randomUUID(),
      sport,
      ...(sport === 'andere' ? { name: name.trim() } : {}),
      weekday,
      durationMin: duration,
    };
    set({ fixedSessions: sortedFixed([...data.fixedSessions, session]) });
    reset();
  };

  return (
    <>
      {data.fixedSessions.length > 0 && (
        <ul className="fixed-list">
          {sortedFixed(data.fixedSessions).map((s) => (
            <li key={s.id} className="fixed-item">
              <span>{describeFixed(s)}</span>
              <button
                type="button"
                className="icon-btn"
                aria-label={`${sportLabel(s)} entfernen`}
                onClick={() => set({ fixedSessions: data.fixedSessions.filter((x) => x.id !== s.id) })}
              >
                <Trash2 size={20} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <div className="panel">
          <Group label="Sportart">
            <Chips label="Sportart" options={SPORT_OPTIONS} selected={[sport]} onToggle={setSport} />
          </Group>
          {sport === 'andere' && <TextField label="Name der Sportart" value={name} onChange={setName} placeholder="z. B. Tennis" />}
          <Group label="Wochentag">
            <Chips
              label="Wochentag"
              week
              options={WEEKDAYS.map((d) => ({ id: d.id, label: d.short }))}
              selected={weekday === undefined ? [] : [weekday]}
              onToggle={setWeekday}
            />
          </Group>
          <Group label="Dauer">
            <Chips
              label="Dauer"
              options={FIXED_DURATION_OPTIONS.map((m) => ({ id: m, label: `${m} Min.` }))}
              selected={[duration]}
              onToggle={setDuration}
            />
          </Group>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="btn-row">
            <button type="button" className="btn btn-primary" onClick={add}>
              Termin speichern
            </button>
            <button type="button" className="btn btn-quiet" onClick={reset}>
              Abbrechen
            </button>
          </div>
        </div>
      ) : (
        <div className="btn-row">
          <button type="button" className="btn btn-secondary btn-block" onClick={() => setAdding(true)}>
            Termin hinzufügen
          </button>
        </div>
      )}
    </>
  );
}

/* ---------- Einschränkungen ---------- */

function LimitsForm({ data, set }: SectionProps) {
  const any = data.limitations.length > 0 || data.limitationsNote.trim() !== '';
  const heart = data.limitations.includes('herz_kreislauf');
  return (
    <>
      <Group label="Wo hast du Beschwerden oder Verletzungen?" hint="Tippe alles an, was zutrifft. Nichts dabei? Einfach weiter.">
        <Chips
          label="Beschwerden"
          multiple
          options={LIMITATION_OPTIONS}
          selected={data.limitations}
          onToggle={(id) => set({ limitations: toggleIn(data.limitations, id) })}
        />
      </Group>
      <TextField
        label="Was genau?"
        hint="Optional."
        multiline
        value={data.limitationsNote}
        onChange={(limitationsNote) => set({ limitationsNote })}
        placeholder="z. B. Knie zwickt beim tiefen Beugen"
      />
      {any && (
        <div className="notice notice--warn" role="note">
          <p className="notice-title">Lass das abklären</p>
          <p className="notice-text">
            Sprich mit einem Arzt oder Physiotherapeuten, bevor du loslegst. Die App warnt dich bei Übungen, die diese Stellen
            stark belasten, und du kannst sie tauschen.
          </p>
          {heart && (
            <p className="notice-text">
              Bei Herz-, Kreislauf- oder Atemproblemen: Lass dir vor dem ersten Training ärztlich bestätigen, dass du
              trainieren darfst.
            </p>
          )}
        </div>
      )}
    </>
  );
}

/* ---------- Warum ---------- */

function WhyForm({ data, set }: SectionProps) {
  return (
    <TextField
      label="Dein Warum"
      hint="Schreib es so, wie du es dir selbst sagen würdest. Wenn du mal länger Pause machst, zeigt dir die App genau diesen Text."
      multiline
      maxLength={600}
      value={data.why}
      onChange={(why) => set({ why })}
      placeholder="z. B. Ich will mich im Spiegel wieder gut finden. Ich will beim Fußball bis zur letzten Minute mithalten."
    />
  );
}

/* ---------- Staunen-Moment ---------- */

const WOW_EXAMPLES = ['Sommerurlaub', 'Hochzeit', 'Klassentreffen', 'Weihnachten mit der Familie', 'Geburtstag'];

function WowForm({ data, set, errors }: SectionProps) {
  const wow = data.wow ?? { title: '', date: '' };
  const update = (patch: Partial<typeof wow>) => set({ wow: { ...wow, ...patch } });
  const days = wow.date ? daysUntil(wow.date) : null;
  const dateId = 'wow-date';

  return (
    <>
      <Group label="Beispiele" hint="Antippen übernimmt den Namen, du kannst ihn danach ändern.">
        <Chips
          label="Beispiele"
          options={WOW_EXAMPLES.map((t) => ({ id: t, label: t }))}
          selected={WOW_EXAMPLES.includes(wow.title) ? [wow.title] : []}
          onToggle={(title) => update({ title })}
        />
      </Group>
      <TextField label="Ereignis" value={wow.title} onChange={(title) => update({ title })} error={errors.wowTitle} maxLength={60} />
      <Field label="Datum" htmlFor={dateId} error={errors.wowDate}>
        <input
          id={dateId}
          className="input"
          type="date"
          min={toDayKey(Date.now())}
          value={wow.date}
          onChange={(e) => update({ date: e.target.value })}
        />
      </Field>
      <TextField
        label="Wer wird dich sehen?"
        hint="Optional."
        value={wow.people ?? ''}
        onChange={(people) => update({ people })}
        placeholder="z. B. die ganze Familie"
        maxLength={80}
      />
      {wow.title.trim() && days !== null && days >= 0 && parseDayKey(wow.date) && (
        <p className="countdown-preview">
          {wow.title.trim()}: {describeCountdown(days)}.
        </p>
      )}
    </>
  );
}

/* ---------- Startwerte ---------- */

function StartForm({ data, set, errors }: SectionProps) {
  return (
    <>
      <div className="tips">
        <p className="field-label">So misst du richtig</p>
        <ul>
          <li>Morgens vor dem Frühstück, Maßband direkt auf der Haut.</li>
          <li>Locker anlegen, nicht einschnüren.</li>
          <li>Bei Arm und Bein immer dieselbe Seite messen.</li>
        </ul>
      </div>
      <div className="field-grid">
        {MEASUREMENTS.map((m) => (
          <NumberField
            key={m.key}
            label={m.optional ? `${m.label} (optional)` : m.label}
            hint={m.hint}
            unit="cm"
            value={data.start[m.key] as number | undefined}
            onChange={(v) => set({ start: { ...data.start, [m.key]: v } })}
            error={errors[m.key]}
          />
        ))}
      </div>
      <p className="field-hint">Startfotos machst du beim ersten Check-in (Tab „Check-in“). Dort hilft dir die Kamera mit Selbstauslöser.</p>
    </>
  );
}

/* ---------- Kurzfassungen fürs Profil ---------- */

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} und ${items[items.length - 1]}`;
}

function summaryAbout(d: ProfileData): string {
  const parts: string[] = [];
  const age = ageFromBirthYear(d.birthYear);
  if (age) parts.push(`${age} Jahre`);
  if (d.heightCm) parts.push(`${d.heightCm} cm`);
  if (d.start.weightKg) parts.push(`Start ${formatDecimal(d.start.weightKg)} kg`);
  if (d.experience) parts.push(labelOf(EXPERIENCE_OPTIONS, d.experience));
  return parts.join(', ') || 'Noch nicht ausgefüllt';
}

function summaryGoals(d: ProfileData): string {
  if (!d.primaryGoal) return 'Noch nicht ausgefüllt';
  const others = d.goals.filter((g) => g !== d.primaryGoal).map((g) => labelOf(GOAL_OPTIONS, g));
  const main = `Hauptziel ${labelOf(GOAL_OPTIONS, d.primaryGoal)}`;
  return others.length ? `${main}, dazu ${joinList(others)}` : main;
}

function summaryTraining(d: ProfileData): string {
  // Im Satz klein: "Fitnessstudio und draußen"
  const places = d.locations.map((l) => (l === 'draussen' ? 'draußen' : labelOf(LOCATION_OPTIONS, l)));
  return `${d.sessionsPerWeek} Einheiten à ${d.sessionMinutes} Minuten${places.length ? `, ${joinList(places)}` : ''}`;
}

function summaryFixed(d: ProfileData): string {
  if (d.fixedSessions.length === 0) return 'Keine festen Termine';
  return sortedFixed(d.fixedSessions)
    .map((s) => `${sportLabel(s)} (${WEEKDAYS[s.weekday].short})`)
    .join(', ');
}

function summaryLimits(d: ProfileData): string {
  const areas = d.limitations.map((l) => labelOf(LIMITATION_OPTIONS, l));
  if (areas.length) return joinList(areas);
  return d.limitationsNote.trim() ? 'Siehe Notiz' : 'Keine';
}

function summaryWhy(d: ProfileData): string {
  const t = d.why.trim();
  if (!t) return 'Noch nicht ausgefüllt';
  return t.length > 70 ? `„${t.slice(0, 67)}…“` : `„${t}“`;
}

function summaryWow(d: ProfileData): string {
  if (!d.wow?.title.trim() || !d.wow.date) return 'Keiner eingetragen';
  const days = daysUntil(d.wow.date);
  return `${d.wow.title.trim()} am ${formatDayKey(d.wow.date)}${days !== null ? `, ${describeCountdown(days)}` : ''}`;
}

function summaryStart(d: ProfileData): string {
  const parts = MEASUREMENTS.filter((m) => d.start[m.key] !== undefined).map(
    (m) => `${m.label} ${formatDecimal(d.start[m.key] as number)} cm`,
  );
  return parts.length ? parts.join(', ') : 'Noch keine Maße';
}

/* ---------- Liste aller Abschnitte (Reihenfolge = Reihenfolge der Einrichtung) ---------- */

export const SECTIONS: SectionDef[] = [
  {
    id: 'ueber-dich',
    title: 'Über dich',
    question: 'Erzähl kurz von dir.',
    intro: 'Damit die App zu dir passt.',
    Form: AboutForm,
    validate: (d) => validateAbout(d),
    summary: summaryAbout,
  },
  {
    id: 'ziele',
    title: 'Ziele',
    question: 'Was willst du erreichen?',
    Form: GoalsForm,
    validate: validateGoals,
    summary: summaryGoals,
  },
  {
    id: 'training',
    title: 'Training',
    question: 'Wie viel Zeit nimmst du dir?',
    intro: 'Lieber realistisch als zu viel. Dranbleiben schlägt alles.',
    Form: TrainingForm,
    validate: validateTraining,
    summary: summaryTraining,
  },
  {
    id: 'termine',
    title: 'Feste Termine',
    question: 'Hast du feste Termine?',
    intro: 'Sport, der jede Woche feststeht, z. B. Padel am Dienstag oder Fußball am Samstag. Er steht mit in deiner Trainingswoche und zählt als Training.',
    optional: true,
    Form: FixedForm,
    validate: validateFixed,
    summary: summaryFixed,
  },
  {
    id: 'einschraenkungen',
    title: 'Einschränkungen',
    question: 'Gibt es etwas, worauf wir achten müssen?',
    optional: true,
    Form: LimitsForm,
    validate: () => ({}),
    summary: summaryLimits,
  },
  {
    id: 'warum',
    title: 'Dein Warum',
    question: 'Warum machst du das?',
    intro: 'Der wichtigste Schritt. An motivierten Tagen brauchst du ihn nicht. An allen anderen schon.',
    optional: true,
    Form: WhyForm,
    validate: () => ({}),
    summary: summaryWhy,
  },
  {
    id: 'staunen',
    title: 'Staunen-Moment',
    question: 'Wer soll staunen?',
    intro: 'Gibt es einen Tag, an dem dich andere sehen werden? Darauf arbeitest du hin.',
    optional: true,
    Form: WowForm,
    validate: (d) => validateWow(d),
    summary: summaryWow,
  },
  {
    id: 'startwerte',
    title: 'Startmaße',
    question: 'Wo stehst du heute?',
    intro: 'Miss dich jetzt, dann siehst du später schwarz auf weiß, was sich getan hat. Alles optional.',
    optional: true,
    Form: StartForm,
    validate: validateStart,
    summary: summaryStart,
  },
];

export function sectionById(id: string | undefined): SectionDef | undefined {
  return SECTIONS.find((s) => s.id === id);
}

/** Leere Staunen-Angaben entfernen, Startdatum setzen – vor dem Speichern. */
export function cleanProfileData(d: ProfileData, now = Date.now()): ProfileData {
  const wow = d.wow && d.wow.title.trim() && d.wow.date ? { ...d.wow, title: d.wow.title.trim(), people: d.wow.people?.trim() || undefined } : undefined;
  return {
    ...d,
    wow,
    why: d.why.trim(),
    limitationsNote: d.limitationsNote.trim(),
    start: { ...d.start, date: d.start.date ?? toDayKey(now) },
  };
}
