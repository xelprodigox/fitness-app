import type { Checkin } from '../checkin/model';
import { changeSinceStart, valueSeries } from '../checkin/repo';
import { daysUntil, DAY_MS, startOfWeek, toDayKey } from '../lib/dates';
import { paceSecPerKm } from '../lib/time';
import type { ProfileData } from '../profile/model';
import type { Exercise } from '../training/exercises';
import type { GymWorkout, RunWorkout, Workout } from '../training/model';
import { smoothSeries } from '../progress/smooth';
import { countsAsWorkout } from './level';

/*
 * Fakten aus deinen eigenen Daten – Grundlage für die "Fakten"-Sprüche.
 * Jede Zahl gibt es nur, wenn die Daten sie wirklich hergeben (Mindestabstände, Mindestveränderung).
 */

export interface Facts {
  /** Gezählte Einheiten insgesamt. */
  sessions: number;
  /** Einheiten diese Woche. */
  weekSessions: number;
  /** Wochen mit mindestens einer Einheit. */
  activeWeeks: number;
  /** Wochen am Stück mit mindestens einer Einheit (bis diese oder letzte Woche). */
  streakWeeks: number;
  /** Erster Tag mit Training oder Check-in. */
  firstDay?: string;
  /** Tage seit dem letzten Eintrag (Training oder Check-in). */
  daysSinceActivity?: number;
  /** Größte Steigerung bei einer Übung (schwerstes Gewicht). */
  strength?: { name: string; gainKg: number; sinceTs: number };
  /** Bauchumfang seit dem Start (nur wenn mind. 1 cm weniger). */
  waistDelta?: number;
  /** Gewicht weniger seit dem Start, geglättet (nur bei Ziel Abnehmen und mind. 1 kg). */
  weightLoss?: number;
  /** Oberarm mehr seit dem Start (nur bei Ziel Muskelaufbau und mind. 0,5 cm). */
  armGain?: number;
  /** Lauf: gleiche Strecke schneller als vor ein paar Wochen. */
  run?: { distanceKm: number; fasterSec: number; weeksAgo: number };
  /** Staunen-Moment mit Countdown (nur wenn er in der Zukunft liegt). */
  wow?: { title: string; people?: string; days: number; weeks: number; sessionsLeft: number };
}

export interface FactsInput {
  workouts: Workout[];
  checkins: Checkin[];
  profile: ProfileData;
  exerciseOf: (id: string) => Exercise;
  now?: number;
}

/** Schwerstes Gewicht pro Einheit und Übung. */
function strengthFact(workouts: GymWorkout[], exerciseOf: (id: string) => Exercise, now: number): Facts['strength'] {
  const perExercise = new Map<string, { at: number; kg: number }[]>();
  for (const w of workouts) {
    for (const e of w.entries) {
      const ex = exerciseOf(e.exerciseId);
      if (ex.unit !== 'wdh' || ex.equipment === 'koerper') continue;
      const kg = Math.max(0, ...e.sets.filter((s) => s.done && (s.reps ?? 0) > 0).map((s) => s.weightKg ?? 0));
      if (kg <= 0) continue;
      const list = perExercise.get(e.exerciseId) ?? [];
      list.push({ at: w.startedAt, kg });
      perExercise.set(e.exerciseId, list);
    }
  }
  let best: Facts['strength'];
  for (const [id, list] of perExercise) {
    list.sort((a, b) => a.at - b.at);
    const first = list[0];
    if (now - first.at < 21 * DAY_MS) continue;
    const recent = list.filter((x) => now - x.at <= 28 * DAY_MS);
    if (!recent.length) continue;
    const gain = Math.max(...recent.map((x) => x.kg)) - first.kg;
    if (gain >= 2.5 && (!best || gain > best.gainKg)) best = { name: exerciseOf(id).name, gainKg: Math.round(gain * 10) / 10, sinceTs: first.at };
  }
  return best;
}

/** Gleiche Strecke (±15 %) schneller als vor 4–17 Wochen. */
function runFact(runs: RunWorkout[], now: number): Facts['run'] {
  const valid = runs.filter((r) => (r.distanceKm ?? 0) >= 1 && (r.durationSec ?? 0) > 0).sort((a, b) => a.startedAt - b.startedAt);
  const latest = valid[valid.length - 1];
  if (!latest || now - latest.startedAt > 30 * DAY_MS) return undefined;
  const dist = latest.distanceKm!;
  const latestPace = paceSecPerKm(latest.durationSec, dist)!;
  const old = valid.find((r) => {
    const gap = latest.startedAt - r.startedAt;
    return gap >= 28 * DAY_MS && gap <= 120 * DAY_MS && Math.abs(r.distanceKm! - dist) / dist <= 0.15;
  });
  if (!old) return undefined;
  const fasterSec = Math.round((paceSecPerKm(old.durationSec, old.distanceKm)! - latestPace) * dist);
  if (fasterSec < 10) return undefined;
  return { distanceKm: Math.round(dist * 10) / 10, fasterSec, weeksAgo: Math.round((latest.startedAt - old.startedAt) / (7 * DAY_MS)) };
}

export function computeFacts(input: FactsInput): Facts {
  const now = input.now ?? Date.now();
  const workouts = input.workouts.filter(countsAsWorkout).sort((a, b) => a.startedAt - b.startedAt);
  const weekOf = (ts: number) => startOfWeek(ts).getTime();
  const thisWeek = weekOf(now);
  const weeks = new Set(workouts.map((w) => weekOf(w.startedAt)));

  // Wochen am Stück: von dieser (oder, falls hier noch nichts war, der letzten) Woche rückwärts.
  let streakWeeks = 0;
  let cursor = weeks.has(thisWeek) ? thisWeek : weekOf(thisWeek - DAY_MS);
  while (weeks.has(cursor)) {
    streakWeeks++;
    cursor = weekOf(cursor - DAY_MS);
  }

  const activity = [
    ...workouts.map((w) => w.startedAt + (w.durationSec ?? 0) * 1000),
    ...input.checkins.map((c) => new Date(`${c.date}T12:00:00`).getTime()),
  ];
  const last = activity.length ? Math.max(...activity) : undefined;
  const first = activity.length ? Math.min(...activity) : undefined;

  const goals = new Set([input.profile.primaryGoal, ...input.profile.goals]);
  const start = input.profile.start;
  const waist = changeSinceStart(valueSeries('waistCm', input.checkins, start));
  const arm = changeSinceStart(valueSeries('armCm', input.checkins, start));
  const weight = smoothSeries(valueSeries('weightKg', input.checkins, start));
  const weightLoss = weight.length >= 3 ? Math.round((weight[0].value - weight[weight.length - 1].value) * 10) / 10 : undefined;

  const facts: Facts = {
    sessions: workouts.length,
    weekSessions: workouts.filter((w) => w.startedAt >= thisWeek).length,
    activeWeeks: weeks.size,
    streakWeeks,
    firstDay: first !== undefined ? toDayKey(first) : undefined,
    daysSinceActivity: last !== undefined ? Math.floor((now - last) / DAY_MS) : undefined,
    strength: strengthFact(workouts.filter((w): w is GymWorkout => w.type === 'gym'), input.exerciseOf, now),
    run: runFact(workouts.filter((w): w is RunWorkout => w.type === 'lauf'), now),
  };
  if (waist && waist.delta <= -1) facts.waistDelta = waist.delta;
  if (goals.has('abnehmen') && weightLoss !== undefined && weightLoss >= 1) facts.weightLoss = weightLoss;
  if (goals.has('muskelaufbau') && arm && arm.delta >= 0.5) facts.armGain = arm.delta;

  const wow = input.profile.wow;
  const days = wow?.title.trim() && wow.date ? daysUntil(wow.date, now) : null;
  if (wow && days !== null && days >= 0) {
    const perWeek = input.profile.sessionsPerWeek + input.profile.fixedSessions.length;
    facts.wow = {
      title: wow.title.trim(),
      people: wow.people?.trim() || undefined,
      days,
      weeks: Math.floor(days / 7),
      sessionsLeft: Math.round((days / 7) * perWeek),
    };
  }
  return facts;
}
