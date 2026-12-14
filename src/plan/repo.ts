import type { FitnessDB } from '../db/db';
import { DAY_MS, startOfWeek, toDayKey, parseDayKey } from '../lib/dates';
import type { FixedSession, Weekday } from '../profile/model';
import { findExercise, hasExercise, type Exercise, type Muscle } from '../training/exercises';
import { createWorkout, exerciseHistory, getActiveWorkout, saveWorkout } from '../training/repo';
import { newId, type GymEntry, type Workout, type WorkoutType } from '../training/model';
import type { EntryTarget, Plan, PlannedExercise, PlannedKind, PlannedSession } from './model';
import { PROGRAM_DAYS, PROGRAM_ID, PROGRAM_NAME, PROGRAM_WEEKS, programDay, programSlot } from './program';
import { suggestNext } from './progression';

/*
 * Plan in der Datenbank: festen Plan starten, Übungen tauschen, Tage verschieben, Einheiten starten.
 * Pro Profil gibt es höchstens einen aktiven Plan. Frühere Pläne bleiben als 'alt' erhalten.
 */

/** Montag der Woche als 'JJJJ-MM-TT'. */
export function mondayKey(ts: number): string {
  return toDayKey(startOfWeek(ts));
}

/** Aktiver fester Plan. Ältere Pläne aus dem Plan-Baukasten (bis Version 1.2) zählen nicht. */
export async function getActivePlan(database: FitnessDB, profileId: string): Promise<Plan | undefined> {
  const list = await database.plans.where({ profileId, status: 'aktiv' }).toArray();
  return list.find((p) => p.program === PROGRAM_ID);
}

/** Gibt es noch einen Plan aus dem früheren Plan-Baukasten (aktiv oder gespeichert)? */
export async function hasOldPlan(database: FitnessDB, profileId: string): Promise<boolean> {
  const list = await database.plans
    .where('[profileId+status]')
    .anyOf([
      [profileId, 'aktiv'],
      [profileId, 'gespeichert'],
    ])
    .toArray();
  return list.some((p) => p.program !== PROGRAM_ID);
}

/** Den festen Plan als Datensatz bauen (alle Tage, Übungen und Ziele aus program.ts). */
export function buildProgramPlan(profileId: string, now: number, idFactory: () => string = newId): Plan {
  const sessions: PlannedSession[] = PROGRAM_DAYS.map((d) => ({
    id: idFactory(),
    weekday: d.weekday,
    kind: 'kraft',
    label: d.label,
    day: d.key,
    minutes: d.minutes,
    why: d.why,
    exercises: d.slots.map((s) => ({
      id: idFactory(),
      slot: s.key,
      exerciseId: s.exerciseId,
      sets: s.sets,
      repMin: s.repMin,
      repMax: s.repMax,
      rirMin: s.rirMin,
      rirMax: s.rirMax,
      restSec: s.restSec,
      restMaxSec: s.restMaxSec,
      perSide: s.perSide,
      superset: s.superset,
      note: s.note,
    })),
  }));
  return {
    id: idFactory(),
    profileId,
    createdAt: now,
    updatedAt: now,
    startDate: mondayKey(now),
    program: PROGRAM_ID,
    name: PROGRAM_NAME,
    sessions,
    why: ['volume', 'frequency', 'perSession', 'rirIsolation', 'lengthened', 'rest'],
    status: 'aktiv',
  };
}

/**
 * Den festen Plan starten (oder neu starten): Woche 1 ist die aktuelle Woche.
 * Alle bisherigen Pläne werden archiviert ('alt'). Deine eingetragenen Einheiten bleiben.
 */
export async function startProgram(database: FitnessDB, profileId: string, now = Date.now()): Promise<Plan> {
  const plan = buildProgramPlan(profileId, now);
  await database.transaction('rw', database.plans, async () => {
    const current = await database.plans
      .where('[profileId+status]')
      .anyOf([
        [profileId, 'aktiv'],
        [profileId, 'gespeichert'],
      ])
      .toArray();
    for (const p of current) await database.plans.put({ ...p, status: 'alt', updatedAt: now });
    await database.plans.add(plan);
  });
  return plan;
}

export async function savePlan(database: FitnessDB, plan: Plan, now = Date.now()): Promise<Plan> {
  const next = { ...plan, updatedAt: now };
  await database.plans.put(next);
  return next;
}

/* ---------- Übungen tauschen ---------- */

/** Original-Übung und Tauschliste eines Platzes (nur vorhandene Übungen). */
export function planOptions(planned: Pick<PlannedExercise, 'slot'>, all: Exercise[]): string[] {
  const slot = programSlot(planned.slot);
  if (!slot) return [];
  return [slot.exerciseId, ...slot.alternatives].filter((id) => hasExercise(id, all));
}

/**
 * Tausch-Vorschläge: zuerst die Original-Übung und die Tauschliste aus deinem Plan,
 * dann weitere Übungen für denselben Muskel (gleiche Art: Grund- oder kleine Übung, gleiche Einheit).
 */
export function swapOptions(planned: PlannedExercise, all: Exercise[]): { plan: Exercise[]; more: Exercise[] } {
  const current = findExercise(planned.exerciseId, all);
  const fromPlan = planOptions(planned, all).filter((id) => id !== current.id);
  const original = findExercise(programSlot(planned.slot)?.exerciseId ?? current.id, all);
  const plan = fromPlan.map((id) => findExercise(id, all));
  const more = all.filter(
    (e) =>
      e.id !== current.id &&
      !fromPlan.includes(e.id) &&
      e.muscle === original.muscle &&
      e.compound === original.compound &&
      e.unit === original.unit,
  );
  return { plan, more };
}

/**
 * Übung im Plan tauschen. Sätze, Wiederholungen, Reserve und Pause bleiben wie im Plan.
 * Die Ausführung aus dem Plan gilt nur für die Original-Übung.
 */
export async function swapPlannedExercise(
  database: FitnessDB,
  plan: Plan,
  sessionId: string,
  plannedId: string,
  exercise: Exercise,
  now = Date.now(),
): Promise<Plan> {
  const sessions = plan.sessions.map((s) => {
    if (s.id !== sessionId) return s;
    const exercises = s.exercises.map((e) => {
      if (e.id !== plannedId) return e;
      const slot = programSlot(e.slot);
      return { ...e, exerciseId: exercise.id, note: slot && slot.exerciseId === exercise.id ? slot.note : undefined };
    });
    return { ...s, exercises };
  });
  return savePlan(database, { ...plan, sessions }, now);
}

/** Einheit auf einen anderen Wochentag legen. Liegt dort schon eine Einheit, tauschen beide die Tage. */
export async function moveSession(database: FitnessDB, plan: Plan, sessionId: string, weekday: Weekday, now = Date.now()): Promise<Plan> {
  const moving = plan.sessions.find((s) => s.id === sessionId);
  if (!moving || moving.weekday === weekday) return plan;
  const from = moving.weekday;
  const sessions = plan.sessions
    .map((s) => (s.id === sessionId ? { ...s, weekday } : s.weekday === weekday ? { ...s, weekday: from } : s))
    .sort((a, b) => a.weekday - b.weekday);
  return savePlan(database, { ...plan, sessions }, now);
}

/** Ist es ein Beintag? */
export function isLegDay(session: Pick<PlannedSession, 'day'>): boolean {
  return session.day ? (programDay(session.day)?.legs ?? false) : false;
}

/**
 * Liegen zwei Beintage ohne freien Tag dazwischen (auch über das Wochenende: Sonntag und Montag)?
 * Laut Plan soll zwischen den Beintagen mindestens ein Ruhetag liegen.
 */
export function legDaysTooClose(plan: Pick<Plan, 'sessions'>): boolean {
  const days = plan.sessions.filter(isLegDay).map((s) => s.weekday);
  for (let i = 0; i < days.length; i++)
    for (let j = i + 1; j < days.length; j++) {
      const diff = Math.abs(days[i] - days[j]);
      if (Math.min(diff, 7 - diff) < 2) return true;
    }
  return false;
}

/* ---------- Wochen ---------- */

/** Woche des Plans, in der `now` liegt (1 = erste Woche). */
export function weekOfPlan(plan: Pick<Plan, 'startDate'>, now: number): number {
  const start = parseDayKey(plan.startDate)?.getTime() ?? now;
  return Math.floor(Math.round((startOfWeek(now).getTime() - start) / DAY_MS) / 7) + 1;
}

/** Letzter Tag des Plans (Sonntag der letzten Woche, Mitternacht). */
export function planEnd(plan: Pick<Plan, 'startDate'>): number {
  const start = parseDayKey(plan.startDate) ?? startOfWeek(Date.now());
  const end = new Date(start);
  end.setDate(end.getDate() + PROGRAM_WEEKS * 7 - 1);
  return end.getTime();
}

/** Ist der Plan vorbei (nach Woche 28)? */
export function planFinished(plan: Pick<Plan, 'startDate'>, now: number): boolean {
  return weekOfPlan(plan, now) > PROGRAM_WEEKS;
}

export function isLighterWeek(plan: Pick<Plan, 'lighterWeek'>, now: number): boolean {
  return plan.lighterWeek === mondayKey(now);
}

const KIND_TYPE: Record<PlannedKind, WorkoutType> = { kraft: 'gym', lauf: 'lauf', intervall: 'intervall' };

export function weekdayOf(ts: number): Weekday {
  return ((new Date(ts).getDay() + 6) % 7) as Weekday;
}

export interface DayOverview {
  weekday: Weekday;
  /** Mitternacht des Tages */
  date: number;
  planned: { session: PlannedSession; workoutId?: string }[];
  fixed: { fixed: FixedSession; workoutId?: string }[];
  /** Andere Einheiten an diesem Tag (nicht aus dem Plan). */
  extra: Workout[];
}

/**
 * Übersicht einer Woche: geplante Einheiten, feste Termine und was davon erledigt ist.
 * Erledigt = aus dem Plan gestartet, oder an diesem Tag eine passende Einheit eingetragen.
 */
export function weekOverview(
  plan: Pick<Plan, 'id' | 'sessions'> | undefined,
  fixed: FixedSession[],
  workouts: Workout[],
  weekStart: number,
): DayOverview[] {
  const done = workouts.filter((w) => w.status === 'fertig');
  const used = new Set<string>();
  const days: DayOverview[] = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + i);
    return { weekday: i as Weekday, date: date.getTime(), planned: [], fixed: [], extra: [] };
  });

  const sessions = plan?.sessions ?? [];
  // 1. Aus dem Plan gestartete Einheiten (egal an welchem Tag).
  for (const s of sessions) {
    const w = done.find((x) => !used.has(x.id) && x.plan?.planId === plan?.id && x.plan?.sessionId === s.id);
    if (w) used.add(w.id);
    days[s.weekday].planned.push({ session: s, workoutId: w?.id });
  }
  // 2. Passende Einheit am selben Tag (z. B. ohne Plan gestartet oder nachgetragen).
  for (const day of days) {
    for (const p of day.planned) {
      if (p.workoutId) continue;
      const w = done.find((x) => !used.has(x.id) && !x.plan && x.type === KIND_TYPE[p.session.kind] && weekdayOf(x.startedAt) === day.weekday);
      if (w) {
        used.add(w.id);
        p.workoutId = w.id;
      }
    }
  }
  // 3. Feste Termine.
  for (const f of fixed) {
    const w = done.find((x) => !used.has(x.id) && x.type === f.sport && weekdayOf(x.startedAt) === f.weekday);
    if (w) used.add(w.id);
    days[f.weekday].fixed.push({ fixed: f, workoutId: w?.id });
  }
  // 4. Alles andere.
  for (const w of done) if (!used.has(w.id)) days[weekdayOf(w.startedAt)].extra.push(w);
  return days;
}

export interface NextSession {
  session: PlannedSession;
  /** Tage ab heute (0 = heute). */
  inDays: number;
}

/** Nächste offene Einheit ab heute (diese Woche), sonst die erste der nächsten Woche. */
export function nextPlannedSession(plan: Plan, week: DayOverview[], now: number): NextSession | undefined {
  const today = weekdayOf(now);
  for (let d = today; d < 7; d++) {
    const open = week[d]?.planned.find((p) => !p.workoutId);
    if (open) return { session: open.session, inDays: d - today };
  }
  const first = [...plan.sessions].sort((a, b) => a.weekday - b.weekday)[0];
  return first ? { session: first, inDays: 7 - today + first.weekday } : undefined;
}

/** Fertige Einheiten zwischen zwei Zeitpunkten. */
export function workoutsBetween(database: FitnessDB, profileId: string, from: number, to: number): Promise<Workout[]> {
  return database.workouts
    .where('[profileId+startedAt]')
    .between([profileId, from], [profileId, to], true, false)
    .filter((w) => w.status === 'fertig')
    .toArray();
}

/* ---------- Sätze pro Woche ---------- */

/** Sätze pro Muskel und Woche: direkt trainiert zählt voll, mithelfende Muskeln halb. */
export function weeklySets(plan: Pick<Plan, 'sessions'>, exerciseOf: (id: string) => Exercise = (id) => findExercise(id)): Map<Muscle, number> {
  const sets = new Map<Muscle, number>();
  const add = (m: Muscle, n: number) => sets.set(m, (sets.get(m) ?? 0) + n);
  for (const s of plan.sessions) {
    for (const e of s.exercises) {
      const ex = exerciseOf(e.exerciseId);
      add(ex.muscle, e.sets);
      for (const m of ex.secondary ?? []) add(m, e.sets / 2);
    }
  }
  return sets;
}

/* ---------- Einheit aus dem Plan starten ---------- */

/** Ziele einer Übung in einer leichteren Woche: ein Satz weniger, eine Wiederholung mehr in Reserve. */
export function lighterTarget(e: PlannedExercise): PlannedExercise {
  return { ...e, sets: Math.max(1, e.sets - 1), rirMin: e.rirMin + 1, rirMax: e.rirMax + 1 };
}

/** Partner-Übung im Supersatz (die andere Übung derselben Gruppe). */
export function supersetPartner(session: PlannedSession, planned: PlannedExercise): { partner: PlannedExercise; first: boolean } | undefined {
  if (!planned.superset) return undefined;
  const group = session.exercises.filter((e) => e.superset === planned.superset);
  const partner = group.find((e) => e.id !== planned.id);
  if (!partner) return undefined;
  return { partner, first: group[0].id === planned.id };
}

/** Kurzer Supersatz-Hinweis für den Live-Modus. */
export function supersetText(session: PlannedSession, planned: PlannedExercise, custom: Exercise[] = []): string | undefined {
  const s = supersetPartner(session, planned);
  if (!s) return undefined;
  const name = findExercise(s.partner.exerciseId, custom).name;
  return s.first ? `Supersatz mit ${name}: nach jedem Satz ohne Pause direkt weiter.` : `Supersatz mit ${name}: Pause erst nach dieser Übung.`;
}

/**
 * Erstellt die Einheit und speichert sie. Bei Gym sind die Übungen mit Sätzen, Gewichts-Vorschlag,
 * Ziel und Ausführung schon eingetragen. Läuft schon eine Einheit, wird diese zurückgegeben.
 */
export async function startPlannedSession(
  database: FitnessDB,
  profileId: string,
  plan: Plan,
  session: PlannedSession,
  custom: Exercise[] = [],
  now = Date.now(),
): Promise<Workout> {
  const running = await getActiveWorkout(database, profileId);
  if (running) return running;
  const ref = { planId: plan.id, sessionId: session.id, label: session.label };

  if (session.kind === 'lauf') {
    const w = createWorkout(profileId, { type: 'lauf' }, { live: true, now });
    return saveWorkout(database, { ...w, plan: ref }, now);
  }
  if (session.kind === 'intervall' && session.interval) {
    const w = createWorkout(profileId, { type: 'intervall', config: session.interval.config, templateName: session.interval.name }, { live: true, now });
    return saveWorkout(database, { ...w, plan: ref }, now);
  }

  const lighter = isLighterWeek(plan, now);
  const ids = session.exercises.map((e) => e.exerciseId);
  const history = await exerciseHistory(database, profileId, ids, now);
  const entries: GymEntry[] = session.exercises.map((planned) => {
    const p = lighter ? lighterTarget(planned) : planned;
    const exercise = findExercise(p.exerciseId, custom);
    const s = suggestNext(exercise, p, history.last.get(p.exerciseId), now, lighter);
    const target: EntryTarget = { sets: p.sets, repMin: p.repMin, repMax: p.repMax, rirMin: p.rirMin, rirMax: p.rirMax };
    if (p.perSide) target.perSide = true;
    if (p.note) target.note = p.note;
    const superset = supersetText(session, planned, custom);
    if (superset) target.superset = superset;
    return {
      id: newId(),
      exerciseId: p.exerciseId,
      restSec: p.restSec,
      target,
      sets: Array.from({ length: p.sets }, () => ({ id: newId(), weightKg: s.weightKg, reps: s.reps, done: false })),
    };
  });
  const w = createWorkout(profileId, { type: 'gym' }, { live: true, now });
  return saveWorkout(database, { ...w, type: 'gym', entries, plan: ref } as Workout, now);
}
