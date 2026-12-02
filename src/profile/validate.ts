import { daysUntil, parseDayKey } from '../lib/dates';
import {
  ageFromBirthYear,
  MEASUREMENTS,
  RANGES,
  SESSIONS_MAX,
  SESSIONS_MIN,
  type ProfileData,
} from './model';

/** Fehlermeldungen je Feld. Leer = alles in Ordnung. */
export type Errors = Record<string, string>;

function checkRange(errors: Errors, field: string, value: number | undefined, range: { min: number; max: number }, label: string, unit: string, required: boolean) {
  if (value === undefined) {
    if (required) errors[field] = `Bitte gib ${label} ein.`;
    return;
  }
  if (Number.isNaN(value)) {
    errors[field] = 'Bitte nur eine Zahl eingeben, z. B. 82,5.';
    return;
  }
  if (value < range.min || value > range.max) {
    errors[field] = `Bitte einen Wert zwischen ${range.min} und ${range.max} ${unit} eingeben.`;
  }
}

export function validateAbout(d: ProfileData, now = new Date()): Errors {
  const e: Errors = {};
  checkRange(e, 'age', ageFromBirthYear(d.birthYear, now), RANGES.age, 'dein Alter', 'Jahren', true);
  checkRange(e, 'heightCm', d.heightCm, RANGES.heightCm, 'deine Größe', 'cm', true);
  checkRange(e, 'weightKg', d.start.weightKg, RANGES.weightKg, 'dein Gewicht', 'kg', true);
  if (!d.experience) e.experience = 'Bitte wähle aus, wie viel Erfahrung du hast.';
  return e;
}

export function validateGoals(d: ProfileData): Errors {
  const e: Errors = {};
  if (d.goals.length === 0) e.goals = 'Bitte wähle mindestens ein Ziel.';
  else if (!d.primaryGoal || !d.goals.includes(d.primaryGoal)) e.primaryGoal = 'Bitte wähle dein Hauptziel.';
  return e;
}

export function validateTraining(d: ProfileData): Errors {
  const e: Errors = {};
  if (d.sessionsPerWeek < SESSIONS_MIN || d.sessionsPerWeek > SESSIONS_MAX) {
    e.sessionsPerWeek = `Bitte ${SESSIONS_MIN} bis ${SESSIONS_MAX} Einheiten wählen.`;
  }
  if (d.locations.length === 0) e.locations = 'Bitte wähle mindestens einen Ort.';
  return e;
}

export function validateFixed(d: ProfileData): Errors {
  const e: Errors = {};
  d.fixedSessions.forEach((s) => {
    if (s.sport === 'andere' && !s.name?.trim()) e[`fixed-${s.id}`] = 'Bitte gib der Sportart einen Namen.';
  });
  return e;
}

export function validateWow(d: ProfileData, now = new Date()): Errors {
  const e: Errors = {};
  const wow = d.wow;
  if (!wow || (!wow.title.trim() && !wow.date && !wow.people?.trim())) return e; // optional
  if (!wow.title.trim()) e.wowTitle = 'Wie heißt das Ereignis?';
  if (!wow.date || !parseDayKey(wow.date)) e.wowDate = 'Bitte wähle ein Datum.';
  else if ((daysUntil(wow.date, now) ?? -1) < 0) e.wowDate = 'Das Datum liegt in der Vergangenheit.';
  return e;
}

export function validateStart(d: ProfileData): Errors {
  const e: Errors = {};
  for (const m of MEASUREMENTS) {
    const range = RANGES[m.key as keyof typeof RANGES];
    checkRange(e, m.key, d.start[m.key] as number | undefined, range, m.label, 'cm', false);
  }
  return e;
}

export const hasErrors = (e: Errors) => Object.keys(e).length > 0;
