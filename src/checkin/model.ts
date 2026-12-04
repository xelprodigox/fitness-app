import type { StartValues, Weekday } from '../profile/model';

/*
 * Check-ins (Phase 5): Gewicht, Körpermaße, Gefühl/Energie/Schlaf, Notiz und Fortschrittsfotos.
 * Kalendertage als Text 'JJJJ-MM-TT', Zeitpunkte als Millisekunden.
 */

export type PhotoView = 'vorne' | 'seite' | 'ruecken';

export const PHOTO_VIEWS: { id: PhotoView; label: string; hint: string }[] = [
  { id: 'vorne', label: 'Vorne', hint: 'Gerade stehen, Arme locker neben dem Körper, Blick in die Kamera.' },
  { id: 'seite', label: 'Seite', hint: 'Seitlich drehen (immer dieselbe Seite), Arme locker.' },
  { id: 'ruecken', label: 'Rücken', hint: 'Rücken zur Kamera, Arme locker neben dem Körper.' },
];

/** Körpermaße in cm – gleiche Felder wie bei den Startwerten. */
export type MeasureKey = 'waistCm' | 'chestCm' | 'armCm' | 'thighCm' | 'hipCm';
export const MEASURE_KEYS: MeasureKey[] = ['waistCm', 'chestCm', 'armCm', 'thighCm', 'hipCm'];

export interface Checkin extends Pick<StartValues, MeasureKey | 'weightKg'> {
  id: string;
  profileId: string;
  /** 'JJJJ-MM-TT' */
  date: string;
  createdAt: number;
  updatedAt: number;
  /** Nur Gewicht schnell eingetragen: zählt für die Gewichtskurve, aber nicht als Check-in. */
  quick?: boolean;
  /** Skalen 1–10 */
  mood?: number;
  energy?: number;
  sleep?: number;
  note?: string;
}

/**
 * Ein Fortschrittsfoto. Liegt nur in der App-Datenbank, nicht in der Foto-Galerie des iPhones.
 * `image` ist verkleinert (lange Seite max. 1600 px), `thumb` ein kleines Vorschaubild.
 */
export interface Photo {
  id: string;
  profileId: string;
  checkinId?: string;
  view: PhotoView;
  /** 'JJJJ-MM-TT' (wie der Check-in) */
  date: string;
  takenAt: number;
  image: Blob;
  thumb: Blob;
  width: number;
  height: number;
}

export type CheckinRhythm = 'woche' | 'monat';

export interface CheckinSchedule {
  rhythm: CheckinRhythm;
  /** Bei wöchentlich: Wochentag (0 = Montag). */
  weekday: Weekday;
  /** Bei monatlich: Tag im Monat (1–28, damit es ihn in jedem Monat gibt). */
  monthDay: number;
}

export const DEFAULT_SCHEDULE: CheckinSchedule = { rhythm: 'woche', weekday: 0, monthDay: 1 };

/** Skalen beim Check-in, mit Beschriftung. */
export const CHECKIN_SCALES: { key: 'mood' | 'energy' | 'sleep'; label: string; hint: string; low: string; high: string }[] = [
  { key: 'mood', label: 'Gefühl', hint: 'Wie geht es dir insgesamt?', low: 'mies', high: 'richtig gut' },
  { key: 'energy', label: 'Energie', hint: 'Wie viel Energie hattest du in letzter Zeit?', low: 'leer', high: 'voller Energie' },
  { key: 'sleep', label: 'Schlaf', hint: 'Wie gut hast du in letzter Zeit geschlafen?', low: 'sehr schlecht', high: 'sehr gut' },
];

/** 1–10 in Worten (für Gefühl, Energie, Schlaf). */
export function scaleWord(n: number, low: string, high: string): string {
  if (n <= 2) return low;
  if (n <= 4) return 'eher schlecht';
  if (n <= 6) return 'mittel';
  if (n <= 8) return 'gut';
  return high;
}

/** Hat der Check-in irgendeinen Messwert? */
export function hasValues(c: Partial<Checkin>): boolean {
  return c.weightKg !== undefined || MEASURE_KEYS.some((k) => c[k] !== undefined);
}
