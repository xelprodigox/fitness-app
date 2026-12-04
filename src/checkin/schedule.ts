import type { Settings } from '../db/db';
import { DAY_MS, parseDayKey, toDayKey } from '../lib/dates';
import type { Weekday } from '../profile/model';
import { DEFAULT_SCHEDULE, type CheckinSchedule } from './model';

/*
 * Wann ist der nächste Check-in fällig?
 *
 * Regel: Es gibt feste Termine (jede Woche am gewählten Wochentag oder jeden Monat am gewählten Tag).
 * Ein Termin gilt als erledigt, wenn es einen Check-in ab ein paar Tagen vorher gibt
 * (wöchentlich 2 Tage, monatlich 5 Tage) – wer am Samstag statt Montag eincheckt, hat es erledigt.
 * Noch nie eingecheckt -> sofort fällig (Start-Check-in mit Startfotos).
 */

const GRACE_DAYS = { woche: 2, monat: 5 } as const;

export function scheduleOf(settings: Partial<Settings>): CheckinSchedule {
  return {
    rhythm: settings.checkinRhythm ?? DEFAULT_SCHEDULE.rhythm,
    weekday: settings.checkinWeekday ?? DEFAULT_SCHEDULE.weekday,
    monthDay: Math.min(28, Math.max(1, settings.checkinMonthDay ?? DEFAULT_SCHEDULE.monthDay)),
  };
}

function midnight(ts: number | Date): Date {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Letzter Termin an oder vor dem Tag `now`. */
export function lastScheduledDay(s: CheckinSchedule, now: number): Date {
  const today = midnight(now);
  if (s.rhythm === 'woche') {
    const weekday = ((today.getDay() + 6) % 7) as Weekday;
    const back = (weekday - s.weekday + 7) % 7;
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
  }
  if (today.getDate() >= s.monthDay) return new Date(today.getFullYear(), today.getMonth(), s.monthDay);
  return new Date(today.getFullYear(), today.getMonth() - 1, s.monthDay);
}

/** Erster Termin nach dem Tag `now` (morgen oder später). */
export function nextScheduledDay(s: CheckinSchedule, now: number): Date {
  const last = lastScheduledDay(s, now);
  if (s.rhythm === 'woche') return new Date(last.getFullYear(), last.getMonth(), last.getDate() + 7);
  return new Date(last.getFullYear(), last.getMonth() + 1, s.monthDay);
}

export interface CheckinStatus {
  /** Jetzt ein Check-in fällig? */
  due: boolean;
  /** Noch nie eingecheckt (Start-Check-in). */
  first: boolean;
  /** Fälliger Termin ('JJJJ-MM-TT'), wenn fällig. */
  dueDay?: string;
  /** Nächster Termin, wenn gerade nichts fällig ist. */
  nextDay: string;
  /** Tage seit dem fälligen Termin (0 = heute). */
  overdueDays: number;
}

/**
 * @param lastCheckinDay Tag des letzten vollständigen Check-ins ('JJJJ-MM-TT'), schnelle Gewichts-Einträge zählen nicht.
 */
export function checkinStatus(s: CheckinSchedule, lastCheckinDay: string | undefined, now = Date.now()): CheckinStatus {
  const today = midnight(now);
  const last = lastScheduledDay(s, now);
  const next = nextScheduledDay(s, now);
  if (!lastCheckinDay) {
    return { due: true, first: true, dueDay: toDayKey(today), nextDay: toDayKey(next), overdueDays: 0 };
  }
  const done = parseDayKey(lastCheckinDay);
  const coveredFrom = last.getTime() - GRACE_DAYS[s.rhythm] * DAY_MS;
  const covered = !!done && done.getTime() >= coveredFrom;
  if (covered) return { due: false, first: false, nextDay: toDayKey(next), overdueDays: 0 };
  return {
    due: true,
    first: false,
    dueDay: toDayKey(last),
    nextDay: toDayKey(next),
    overdueDays: Math.round((today.getTime() - last.getTime()) / DAY_MS),
  };
}

/** "Jeden Montag" / "Jeden Monat am 1." */
export function describeSchedule(s: CheckinSchedule): string {
  const days = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  return s.rhythm === 'woche' ? `Jeden ${days[s.weekday]}` : `Jeden Monat am ${s.monthDay}.`;
}
