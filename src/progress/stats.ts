import type { Checkin } from '../checkin/model';
import { valueSeries, type DatedValue } from '../checkin/repo';
import { DAY_MS, formatDayKey, parseDayKey, startOfWeek, toDayKey } from '../lib/dates';
import { formatClock, paceSecPerKm } from '../lib/time';
import { countsAsWorkout } from '../motivation/level';
import type { Facts } from '../motivation/facts';
import { formatDecimal, type ProfileData } from '../profile/model';
import { isBodyweight, type Exercise } from '../training/exercises';
import { estimate1RM } from '../training/records';
import { gymStats } from '../training/summary';
import type { GymWorkout, RunWorkout, Workout } from '../training/model';
import { smoothSeries } from './smooth';

/*
 * Auswertungen für den Bereich "Fortschritt" (Phase 7).
 * Alles sind reine Rechnungen auf deinen Daten – ohne Schätzungen über dich als Person.
 * Erkenntnisse (Sätze) gibt es nur, wenn genug Daten da sind (Mindestmengen stehen jeweils dabei).
 */

const WEEK_MS = 7 * DAY_MS;

/* ---------- Wochen ---------- */

export interface WeekBucket {
  /** Montag 00:00 der Woche. */
  start: number;
  sessions: number;
  /** Gym-, Lauf- und Intervall-Einheiten (zählen fürs Wochenziel). */
  planSessions: number;
  /** Bewegtes Gewicht im Gym (kg). */
  volumeKg: number;
}

const PLAN_TYPES = new Set(['gym', 'lauf', 'intervall']);

/** Montag N Wochen vor der Woche von `ts`. */
function weekStartBefore(ts: number, weeks: number): number {
  const d = startOfWeek(ts);
  d.setDate(d.getDate() - 7 * weeks);
  return d.getTime();
}

/**
 * Die letzten Wochen (älteste zuerst, diese Woche zuletzt).
 * Gezeigt werden höchstens `max` Wochen, mindestens `min` – aber nicht vor deiner ersten Einheit.
 */
export function weeklyBuckets(workouts: Workout[], exerciseOf: (id: string) => Exercise, now = Date.now(), max = 12, min = 4): WeekBucket[] {
  const counted = workouts.filter(countsAsWorkout);
  const first = counted.length ? Math.min(...counted.map((w) => w.startedAt)) : now;
  let weeks = 1;
  while (weeks < max && weekStartBefore(now, weeks) >= startOfWeek(first).getTime()) weeks++;
  weeks = Math.max(min, weeks);
  const buckets: WeekBucket[] = [];
  for (let i = weeks - 1; i >= 0; i--) buckets.push({ start: weekStartBefore(now, i), sessions: 0, planSessions: 0, volumeKg: 0 });
  const index = new Map(buckets.map((b, i) => [b.start, i]));
  for (const w of counted) {
    const b = buckets[index.get(startOfWeek(w.startedAt).getTime()) ?? -1];
    if (!b) continue;
    b.sessions++;
    if (PLAN_TYPES.has(w.type)) b.planSessions++;
    if (w.type === 'gym') b.volumeKg += gymStats(w, exerciseOf).tonnageKg;
  }
  return buckets;
}

/* ---------- Kraft pro Übung ---------- */

export interface StrengthPoint {
  t: number;
  /** Schwerstes Gewicht der Einheit. */
  heaviestKg: number;
  /** Bestes geschätztes Maximum (Epley, nur 1–12 Wiederholungen). */
  e1rmKg?: number;
}

/** Übungen mit Gewicht, die in mindestens 2 Einheiten vorkamen (häufigste zuerst). */
export function strengthExercises(workouts: Workout[], exerciseOf: (id: string) => Exercise): { id: string; name: string; sessions: number }[] {
  const count = new Map<string, number>();
  for (const w of workouts.filter((x): x is GymWorkout => x.type === 'gym' && countsAsWorkout(x))) {
    for (const e of w.entries) {
      const ex = exerciseOf(e.exerciseId);
      if (ex.unit !== 'wdh' || isBodyweight(ex)) continue;
      if (e.sets.some((s) => s.done && (s.weightKg ?? 0) > 0 && (s.reps ?? 0) > 0)) count.set(e.exerciseId, (count.get(e.exerciseId) ?? 0) + 1);
    }
  }
  return [...count]
    .filter(([, n]) => n >= 2)
    .map(([id, sessions]) => ({ id, name: exerciseOf(id).name, sessions }))
    .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name, 'de'));
}

export function strengthSeries(workouts: Workout[], exerciseId: string): StrengthPoint[] {
  const out: StrengthPoint[] = [];
  for (const w of workouts.filter((x): x is GymWorkout => x.type === 'gym' && countsAsWorkout(x)).sort((a, b) => a.startedAt - b.startedAt)) {
    const sets = w.entries.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets.filter((s) => s.done && (s.weightKg ?? 0) > 0 && (s.reps ?? 0) > 0));
    if (!sets.length) continue;
    const e1rms = sets.map((s) => estimate1RM(s.weightKg, s.reps)).filter((x): x is number => x !== undefined);
    out.push({ t: w.startedAt, heaviestKg: Math.max(...sets.map((s) => s.weightKg!)), e1rmKg: e1rms.length ? Math.round(Math.max(...e1rms) * 10) / 10 : undefined });
  }
  return out;
}

/* ---------- Laufen ---------- */

export interface RunPoint {
  t: number;
  distanceKm: number;
  durationSec: number;
  paceSec: number;
}

export function runSeries(workouts: Workout[]): RunPoint[] {
  return workouts
    .filter((w): w is RunWorkout => w.type === 'lauf' && countsAsWorkout(w) && (w.distanceKm ?? 0) >= 0.5 && (w.durationSec ?? 0) > 0)
    .sort((a, b) => a.startedAt - b.startedAt)
    .map((w) => ({ t: w.startedAt, distanceKm: w.distanceKm!, durationSec: w.durationSec!, paceSec: paceSecPerKm(w.durationSec, w.distanceKm)! }));
}

/* ---------- Check-in-Werte ---------- */

export type ScaleKey = 'mood' | 'energy' | 'sleep';

/** Gefühl/Energie/Schlaf aus den Check-ins (ältester zuerst, pro Tag der neueste). */
export function scaleSeries(key: ScaleKey, checkins: Checkin[]): DatedValue[] {
  const byDay = new Map<string, { value: number; at: number }>();
  for (const c of checkins) {
    const v = c[key];
    if (c.quick || typeof v !== 'number') continue;
    const prev = byDay.get(c.date);
    if (!prev || c.updatedAt > prev.at) byDay.set(c.date, { value: v, at: c.updatedAt });
  }
  return [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([date, { value }]) => ({ date, value }));
}

/** Gewicht: Einzelwerte und geglätteter Trend. */
export function weightSeries(checkins: Checkin[], start?: ProfileData['start']): { raw: DatedValue[]; trend: DatedValue[] } {
  const raw = valueSeries('weightKg', checkins, start);
  return { raw, trend: smoothSeries(raw) };
}

export const dayTime = (key: string) => parseDayKey(key)?.getTime() ?? 0;

/* ---------- Erkenntnisse ---------- */

export interface Insight {
  id: string;
  text: string;
  /** Kleiner Hinweis darunter (z. B. "Zusammenhang, kein Beweis"). */
  note?: string;
}

export interface InsightInput {
  workouts: Workout[];
  checkins: Checkin[];
  profile: ProfileData;
  facts: Facts;
  now?: number;
}

/** Mindestmengen für Erkenntnisse. */
export const INSIGHT_RULES = {
  /** Check-ins pro Gruppe (gut/nicht gut bewertet). */
  minPerGroup: 3,
  /** Mindestunterschied in Einheiten pro Woche. */
  minDiff: 0.5,
  /** Schwelle für "gut" auf der Skala 1–10. */
  goodScale: 7,
  /** Gewichts-Trend: Zeitraum, Mindestzahl Wiegungen. */
  weightDays: 28,
  weightMinPoints: 4,
  /** Trainingstag: Mindestzahl Einheiten und Anteil. */
  weekdayMinSessions: 8,
  weekdayMinShare: 0.3,
};

const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
const fmt1 = (x: number) => formatDecimal(Math.round(x * 10) / 10, 1);

/** Einheiten in den 7 Tagen bis einschließlich `dayKey`. */
function sessionsWeekBefore(counted: Workout[], dayKey: string): number {
  const end = dayTime(dayKey) + DAY_MS;
  const from = end - WEEK_MS;
  return counted.filter((w) => w.startedAt >= from && w.startedAt < end).length;
}

/** Schlaf/Energie gut bewertet -> mehr oder weniger trainiert? */
function scaleInsight(key: 'sleep' | 'energy', counted: Workout[], checkins: Checkin[]): Insight | undefined {
  const r = INSIGHT_RULES;
  const series = scaleSeries(key, checkins);
  const good = series.filter((p) => p.value >= r.goodScale).map((p) => sessionsWeekBefore(counted, p.date));
  const bad = series.filter((p) => p.value < r.goodScale).map((p) => sessionsWeekBefore(counted, p.date));
  if (good.length < r.minPerGroup || bad.length < r.minPerGroup) return undefined;
  const g = avg(good);
  const b = avg(bad);
  if (Math.abs(g - b) < r.minDiff) return undefined;
  const what = key === 'sleep' ? 'deinen Schlaf' : 'deine Energie';
  return {
    id: key,
    text: `Wenn du ${what} mit ${r.goodScale} oder besser bewertet hast, hast du in der Woche davor im Schnitt ${fmt1(g)} Einheiten gemacht – sonst ${fmt1(b)}.`,
    note: `Aus ${good.length + bad.length} Check-ins. Ein Zusammenhang, kein Beweis für Ursache und Wirkung.`,
  };
}

/** Gewichts-Trend der letzten Wochen (geglättet). */
function weightInsight(checkins: Checkin[], start: ProfileData['start'], now: number): Insight | undefined {
  const r = INSIGHT_RULES;
  const { raw, trend } = weightSeries(checkins, start);
  if (!raw.length) return undefined;
  const lastT = dayTime(raw[raw.length - 1].date);
  if (now - lastT > 14 * DAY_MS) return undefined;
  const fromT = lastT - r.weightDays * DAY_MS;
  const inRange = raw.filter((p) => dayTime(p.date) >= fromT - 14 * DAY_MS);
  if (inRange.length < r.weightMinPoints) return undefined;
  // Trendwert etwa 4 Wochen vor dem letzten Wert (zwischen 3 und 6 Wochen davor)
  const old = trend.filter((p) => {
    const t = dayTime(p.date);
    return t <= lastT - 21 * DAY_MS && t >= lastT - 42 * DAY_MS;
  });
  if (!old.length) return undefined;
  const ref = old.reduce((best, p) => (Math.abs(dayTime(p.date) - fromT) < Math.abs(dayTime(best.date) - fromT) ? p : best));
  const weeks = (lastT - dayTime(ref.date)) / WEEK_MS;
  const perWeek = (trend[trend.length - 1].value - ref.value) / weeks;
  const span = Math.round(weeks);
  if (Math.abs(perWeek) < 0.1) {
    return { id: 'weight', text: `Dein Gewicht ist in den letzten ${span} Wochen stabil.`, note: 'Geglätteter Durchschnitt, Veränderung unter 0,1 kg pro Woche.' };
  }
  return {
    id: 'weight',
    text: `Dein Gewicht der letzten ${span} Wochen: ${perWeek < 0 ? '−' : '+'}${fmt1(Math.abs(perWeek))} kg pro Woche.`,
    note: 'Geglätteter Durchschnitt – einzelne Tage schwanken mehr.',
  };
}

/** Regelmäßigkeit der letzten 4 abgeschlossenen Wochen. */
function regularityInsight(counted: Workout[], profile: ProfileData, now: number): Insight | undefined {
  if (!counted.length || profile.sessionsPerWeek < 1) return undefined;
  const from = weekStartBefore(now, 4);
  const to = startOfWeek(now).getTime();
  const first = Math.min(...counted.map((w) => w.startedAt));
  if (first > from + 3 * DAY_MS) return undefined;
  const done = counted.filter((w) => PLAN_TYPES.has(w.type) && w.startedAt >= from && w.startedAt < to).length;
  const planned = profile.sessionsPerWeek * 4;
  const pct = Math.round((done / planned) * 100);
  return {
    id: 'regularity',
    text: `In den letzten 4 Wochen: ${done} von ${planned} geplanten Gym-, Lauf- und Intervall-Einheiten (${pct} %).`,
    note: 'Feste Termine wie Padel oder Fußball zählen hier nicht mit.',
  };
}

/** Häufigster Trainingstag der letzten 12 Wochen. */
function weekdayInsight(counted: Workout[], now: number): Insight | undefined {
  const r = INSIGHT_RULES;
  const recent = counted.filter((w) => w.startedAt >= weekStartBefore(now, 11));
  if (recent.length < r.weekdayMinSessions) return undefined;
  const per = new Array(7).fill(0) as number[];
  for (const w of recent) per[new Date(w.startedAt).getDay()]++;
  const max = Math.max(...per);
  if (max / recent.length < r.weekdayMinShare || per.filter((n) => n === max).length > 1) return undefined;
  return { id: 'weekday', text: `Dein häufigster Trainingstag ist der ${WEEKDAYS[per.indexOf(max)]}: ${max} von ${recent.length} Einheiten in den letzten 12 Wochen.` };
}

export function insights(input: InsightInput): Insight[] {
  const now = input.now ?? Date.now();
  const counted = input.workouts.filter(countsAsWorkout);
  const f = input.facts;
  const out: (Insight | undefined)[] = [];

  out.push(regularityInsight(counted, input.profile, now));
  if (f.streakWeeks >= 3) out.push({ id: 'streak', text: `Seit ${f.streakWeeks} Wochen trainierst du jede Woche.` });
  if (f.strength) {
    const since = new Date(f.strength.sinceTs);
    out.push({
      id: 'strength',
      text: `${f.strength.name}: ${fmt1(f.strength.gainKg)} kg mehr als am ${formatDayKey(toDayKey(since))}.`,
      note: 'Schwerstes Gewicht der letzten 4 Wochen gegen deine erste Einheit mit dieser Übung.',
    });
  }
  if (f.run) {
    const faster = f.run.fasterSec >= 60 ? `${formatClock(f.run.fasterSec)} min` : `${f.run.fasterSec} Sekunden`;
    out.push({ id: 'run', text: `Laufen: Für ${fmt1(f.run.distanceKm)} km brauchst du ${faster} weniger als vor ${f.run.weeksAgo} Wochen.`, note: 'Verglichen mit einem Lauf über eine ähnliche Strecke (±15 %), umgerechnet aufs Tempo.' });
  }
  out.push(weightInsight(input.checkins, input.profile.start, now));
  if (f.waistDelta !== undefined) out.push({ id: 'waist', text: `Bauchumfang: ${fmt1(Math.abs(f.waistDelta))} cm weniger als beim Start.` });
  out.push(scaleInsight('sleep', counted, input.checkins));
  out.push(scaleInsight('energy', counted, input.checkins));
  out.push(weekdayInsight(counted, now));
  return out.filter((x): x is Insight => !!x);
}
