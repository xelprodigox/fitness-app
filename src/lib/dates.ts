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

/* ---------- Kalendertage als Text 'JJJJ-MM-TT' (so werden sie gespeichert) ---------- */

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Zeitpunkt -> '2026-12-02' (lokale Zeit). */
export function toDayKey(ts: number | Date): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** '2026-12-02' -> Date (lokale Zeit, 00:00). Ungültig -> null. */
export function parseDayKey(key: string | undefined): Date | null {
  const m = key ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(key) : null;
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getMonth() === Number(m[2]) - 1 ? d : null;
}

/** '2026-12-02' -> '02.12.2026' */
export function formatDayKey(key: string | undefined): string {
  const d = parseDayKey(key);
  return d ? formatDate(d) : '';
}

/** Kalendertage von heute bis zum Tag `key` (heute = 0, morgen = 1, gestern = -1). */
export function daysUntil(key: string, now: number | Date = Date.now()): number | null {
  const target = parseDayKey(key);
  if (!target) return null;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  // Runden gleicht Sommer-/Winterzeit-Wechsel aus (23 oder 25 Stunden).
  return Math.round((target.getTime() - today.getTime()) / DAY_MS);
}

/** "noch 32 Wochen und 2 Tage", "noch 5 Tage", "heute", "vorbei" */
export function describeCountdown(days: number): string {
  if (days < 0) return 'vorbei';
  if (days === 0) return 'heute';
  if (days === 1) return 'morgen';
  if (days < 14) return `noch ${days} Tage`;
  const weeks = Math.floor(days / 7);
  const rest = days % 7;
  if (rest === 0) return `noch ${weeks} Wochen`;
  return `noch ${weeks} Wochen und ${rest} ${rest === 1 ? 'Tag' : 'Tage'}`;
}
