/*
 * Datums-Hilfen. Format TT.MM.JJJJ, Woche beginnt am Montag.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

const dateFmt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const weekdayFmt = new Intl.DateTimeFormat('de-DE', { weekday: 'long' });

/** 02.12.2026 */
export function formatDate(ts: number | Date): string {
  return dateFmt.format(ts);
}

/** Mittwoch */
export function formatWeekday(ts: number | Date): string {
  return weekdayFmt.format(ts);
}

/** Montag 00:00 der Woche, in der `ts` liegt (lokale Zeit). */
export function startOfWeek(ts: number | Date): Date {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const offset = (d.getDay() + 6) % 7; // Montag = 0 … Sonntag = 6
  d.setDate(d.getDate() - offset);
  return d;
}

/** Kalenderwoche nach ISO 8601 (Woche mit dem ersten Donnerstag des Jahres = KW 1). */
export function isoWeek(ts: number | Date): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); // Donnerstag dieser Woche
  const firstThursday = new Date(d.getFullYear(), 0, 4);
  firstThursday.setDate(firstThursday.getDate() + 3 - ((firstThursday.getDay() + 6) % 7));
  return 1 + Math.round((d.getTime() - firstThursday.getTime()) / (7 * DAY_MS));
}

/** Ganze Tage zwischen zwei Zeitpunkten (abgerundet). */
export function daysBetween(from: number, to: number): number {
  return Math.floor((to - from) / DAY_MS);
}
