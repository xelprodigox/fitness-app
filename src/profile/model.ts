/*
 * Profil-Daten aus der Einrichtung (Onboarding). Alles später im Profil änderbar.
 * Wochentage: 0 = Montag … 6 = Sonntag. Kalendertage als Text 'JJJJ-MM-TT'.
 */

export type Sex = 'maennlich' | 'weiblich' | 'divers';
export type Experience = 'anfaenger' | 'wiedereinsteiger' | 'fortgeschritten';
export type GoalId = 'muskelaufbau' | 'abnehmen' | 'ausdauer' | 'fitness';
export type LocationId = 'studio' | 'draussen';
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type LimitationArea =
  | 'schulter'
  | 'ellbogen'
  | 'handgelenk'
  | 'nacken'
  | 'unterer_ruecken'
  | 'huefte'
  | 'knie'
  | 'sprunggelenk'
  | 'herz_kreislauf';
export type FixedSport = 'padel' | 'fussball' | 'andere';

/** Fester Termin, der jede Woche stattfindet (z. B. Padel am Dienstag). */
export interface FixedSession {
  id: string;
  sport: FixedSport;
  /** Nur bei "andere": Name der Sportart. */
  name?: string;
  weekday: Weekday;
  durationMin: number;
}

/** Staunen-Moment: Ereignis, bei dem dich andere sehen werden. */
export interface WowMoment {
  title: string;
  /** 'JJJJ-MM-TT' */
  date: string;
  /** Wer wird dich sehen? (optional) */
  people?: string;
}

/** Startwerte (Gewicht und Maße zu Beginn). Vergleichsbasis für "seit dem Start". */
export interface StartValues {
  /** 'JJJJ-MM-TT' */
  date?: string;
  weightKg?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  hipCm?: number;
}

export interface ProfileData {
  /** Geburtsjahr (aus dem Alter berechnet, damit das Alter mitwächst). */
  birthYear?: number;
  sex?: Sex;
  heightCm?: number;
  experience?: Experience;
  /** Alle gewählten Ziele (inkl. Hauptziel). */
  goals: GoalId[];
  primaryGoal?: GoalId;
  /** Trainingseinheiten pro Woche (Gym, Laufen, Intervalle) – feste Termine kommen dazu. */
  sessionsPerWeek: number;
  sessionMinutes: number;
  /** Tage, an denen es meistens passt (optional, leer = egal). */
  preferredDays: Weekday[];
  locations: LocationId[];
  fixedSessions: FixedSession[];
  limitations: LimitationArea[];
  limitationsNote: string;
  why: string;
  wow?: WowMoment;
  start: StartValues;
}

export function emptyProfileData(): ProfileData {
  return {
    goals: [],
    sessionsPerWeek: 3,
    sessionMinutes: 60,
    preferredDays: [],
    locations: [],
    fixedSessions: [],
    limitations: [],
    limitationsNote: '',
    why: '',
    start: {},
  };
}

/* ---------- Auswahl-Optionen (Texte für die Oberfläche) ---------- */

export const SEX_OPTIONS: { id: Sex; label: string }[] = [
  { id: 'maennlich', label: 'Männlich' },
  { id: 'weiblich', label: 'Weiblich' },
  { id: 'divers', label: 'Divers' },
];

export const EXPERIENCE_OPTIONS: { id: Experience; label: string; description: string }[] = [
  { id: 'anfaenger', label: 'Anfänger', description: 'Noch nie oder kaum regelmäßig mit Gewichten trainiert.' },
  {
    id: 'wiedereinsteiger',
    label: 'Wiedereinsteiger',
    description: 'Früher regelmäßig trainiert, dann länger Pause gemacht.',
  },
  {
    id: 'fortgeschritten',
    label: 'Fortgeschritten',
    description: 'Seit über einem Jahr regelmäßig dabei und kennst die Grundübungen.',
  },
];

export const GOAL_OPTIONS: { id: GoalId; label: string; description: string }[] = [
  { id: 'muskelaufbau', label: 'Muskelaufbau', description: 'Sichtbar mehr Muskeln und mehr Kraft.' },
  { id: 'abnehmen', label: 'Abnehmen', description: 'Fett loswerden und dabei Muskeln behalten.' },
  { id: 'ausdauer', label: 'Ausdauer & Kondition', description: 'Länger und schneller laufen, nicht mehr außer Atem.' },
  { id: 'fitness', label: 'Allgemein fit & gesund', description: 'Fit für den Alltag und den Sport, den du magst.' },
];

export const LOCATION_OPTIONS: { id: LocationId; label: string }[] = [
  { id: 'studio', label: 'Fitnessstudio' },
  { id: 'draussen', label: 'Draußen' },
];

export const WEEKDAYS: { id: Weekday; short: string; long: string }[] = [
  { id: 0, short: 'Mo', long: 'Montag' },
  { id: 1, short: 'Di', long: 'Dienstag' },
  { id: 2, short: 'Mi', long: 'Mittwoch' },
  { id: 3, short: 'Do', long: 'Donnerstag' },
  { id: 4, short: 'Fr', long: 'Freitag' },
  { id: 5, short: 'Sa', long: 'Samstag' },
  { id: 6, short: 'So', long: 'Sonntag' },
];

export const SESSION_MINUTE_OPTIONS = [30, 45, 60, 75, 90];
export const FIXED_DURATION_OPTIONS = [60, 90, 120];
export const SESSIONS_MIN = 2;
export const SESSIONS_MAX = 6;

export const SPORT_OPTIONS: { id: FixedSport; label: string }[] = [
  { id: 'padel', label: 'Padel' },
  { id: 'fussball', label: 'Fußball' },
  { id: 'andere', label: 'Andere' },
];

export const LIMITATION_OPTIONS: { id: LimitationArea; label: string }[] = [
  { id: 'schulter', label: 'Schulter' },
  { id: 'ellbogen', label: 'Ellbogen' },
  { id: 'handgelenk', label: 'Handgelenk' },
  { id: 'nacken', label: 'Nacken' },
  { id: 'unterer_ruecken', label: 'Unterer Rücken' },
  { id: 'huefte', label: 'Hüfte' },
  { id: 'knie', label: 'Knie' },
  { id: 'sprunggelenk', label: 'Sprunggelenk / Fuß' },
  { id: 'herz_kreislauf', label: 'Herz, Kreislauf oder Atmung' },
];

/** Körpermaße mit Messhinweis. */
export const MEASUREMENTS: { key: keyof StartValues; label: string; hint: string; optional?: boolean }[] = [
  { key: 'waistCm', label: 'Bauch', hint: 'Auf Höhe des Bauchnabels, normal ausatmen.' },
  { key: 'chestCm', label: 'Brust', hint: 'Auf Höhe der Brustwarzen, Arme hängen locker.' },
  { key: 'armCm', label: 'Oberarm', hint: 'Dickste Stelle, Arm entspannt hängen lassen.' },
  { key: 'thighCm', label: 'Oberschenkel', hint: 'Dickste Stelle, im Stehen.' },
  { key: 'hipCm', label: 'Hüfte', hint: 'Breiteste Stelle am Po.', optional: true },
];

/** Erlaubte Bereiche für Zahlen (Schutz vor Tippfehlern). */
export const RANGES = {
  age: { min: 14, max: 99 },
  heightCm: { min: 120, max: 230 },
  weightKg: { min: 35, max: 250 },
  waistCm: { min: 40, max: 200 },
  chestCm: { min: 50, max: 200 },
  armCm: { min: 15, max: 70 },
  thighCm: { min: 30, max: 110 },
  hipCm: { min: 50, max: 200 },
} as const;

/* ---------- Hilfsfunktionen ---------- */

export function ageFromBirthYear(birthYear: number | undefined, now = new Date()): number | undefined {
  return birthYear === undefined ? undefined : now.getFullYear() - birthYear;
}

export function birthYearFromAge(age: number | undefined, now = new Date()): number | undefined {
  return age === undefined ? undefined : now.getFullYear() - age;
}

export function labelOf<T extends string | number>(options: { id: T; label: string }[], id: T | undefined): string {
  return options.find((o) => o.id === id)?.label ?? '';
}

export function sportLabel(session: FixedSession): string {
  return session.sport === 'andere' ? session.name?.trim() || 'Andere Sportart' : labelOf(SPORT_OPTIONS, session.sport);
}

/** Feste Termine nach Wochentag sortiert. */
export function sortedFixed(sessions: FixedSession[]): FixedSession[] {
  return [...sessions].sort((a, b) => a.weekday - b.weekday);
}

/**
 * Deutsche Dezimalzahl lesen: "82,5" oder "82.5" -> 82.5. Leer -> undefined. Unlesbar -> NaN.
 */
export function parseDecimal(text: string): number | undefined {
  const t = text.trim().replace(/\s/g, '').replace(',', '.');
  if (t === '') return undefined;
  if (!/^\d+(\.\d+)?$/.test(t)) return Number.NaN;
  return Number(t);
}

/** 82.5 -> "82,5" */
export function formatDecimal(value: number | undefined, maxDigits = 1): string {
  if (value === undefined || Number.isNaN(value)) return '';
  return value.toLocaleString('de-DE', { maximumFractionDigits: maxDigits, useGrouping: false });
}
