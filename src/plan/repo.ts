import type { FitnessDB } from '../db/db';
import { DAY_MS, startOfWeek, toDayKey, parseDayKey } from '../lib/dates';
import type { FixedSession, ProfileData, Weekday } from '../profile/model';
import { findExercise, hasExercise, type Exercise } from '../training/exercises';
import { createWorkout, exerciseHistory, getActiveWorkout, saveWorkout } from '../training/repo';
import { newId, type GymEntry, type Workout, type WorkoutType } from '../training/model';
import { availableEquipment, buildPlan, retarget } from './engine';
import { buildFocusPlan } from './focus';
import { CYCLE_WEEKS, type Plan, type PlannedExercise, type PlannedKind, type PlannedSession } from './model';
import type { Focus } from './slots';
import { suggestNext } from './progression';

/*
 * Plan in der Datenbank: erstellen, anpassen, Übungen tauschen, Einheiten aus dem Plan starten.
 * Pro Profil gibt es höchstens einen aktiven Plan. Weitere Pläne sind 'gespeichert' (du kannst wechseln),
 * frühere Blöcke bleiben als 'alt' erhalten.
 */

/** Montag der Woche als 'JJJJ-MM-TT'. */
export function mondayKey(ts: number): string {
  return toDayKey(startOfWeek(ts));
}

export function getActivePlan(database: FitnessDB, profileId: string): Promise<Plan | undefined> {
  return database.plans.where({ profileId, status: 'aktiv' }).first();
}

async function archiveActive(database: FitnessDB, profileId: string, now: number, status: 'alt' | 'gespeichert' = 'alt'): Promise<void> {
  const active = await database.plans.where({ profileId, status: 'aktiv' }).toArray();
  for (const p of active) await database.plans.put({ ...p, status, updatedAt: now });
}

/** Schwerpunkt, Übungswahl und Name eines Plans. */
export interface FocusInput {
  focus: Focus;
  choices: Record<string, string>;
  name?: string;
}

/** Schwerpunkt-Angaben eines gespeicherten Plans (ältere Pläne ohne Schwerpunkt: undefined). */
export function focusInput(plan: Plan | undefined): FocusInput | undefined {
  if (!plan?.focus) return undefined;
  return { focus: plan.focus, choices: plan.choices ?? {}, name: plan.name };
}

function build(
  data: ProfileData,
  input: FocusInput | undefined,
  opts: { profileId: string; cycle: number; volumeStep: number; startDate: string; now: number },
): Plan {
  return input ? buildFocusPlan(data, { ...opts, ...input }) : buildPlan(data, opts);
}

/**
 * Plan neu aus dem Profil erstellen (Block 1), z. B. nach geänderten Profil-Angaben.
 * Mit `input` (Schwerpunkt-Plan) bleiben Schwerpunkt, Übungen und Name gleich. Der bisherige Plan wird archiviert.
 */
export async function createPlan(
  database: FitnessDB,
  profileId: string,
  data: ProfileData,
  now = Date.now(),
  input?: FocusInput,
): Promise<Plan> {
  const plan = build(data, input, { profileId, cycle: 1, volumeStep: 0, startDate: mondayKey(now), now });
  await database.transaction('rw', database.plans, async () => {
    await archiveActive(database, profileId, now);
    await database.plans.add(plan);
  });
  return plan;
}

/** Neuen Schwerpunkt-Plan erstellen und aktiv setzen. Der bisherige aktive Plan bleibt gespeichert. */
export async function createFocusPlan(
  database: FitnessDB,
  profileId: string,
  data: ProfileData,
  input: FocusInput,
  now = Date.now(),
): Promise<Plan> {
  const plan = build(data, input, { profileId, cycle: 1, volumeStep: 0, startDate: mondayKey(now), now });
  await database.transaction('rw', database.plans, async () => {
    await archiveActive(database, profileId, now, 'gespeichert');
    await database.plans.add(plan);
  });
  return plan;
}

/**
 * Schwerpunkt oder Übungen eines Plans ändern. Der Plan behält ID, Block, Startdatum und Status;
 * Einheiten und Übungen werden neu berechnet.
 */
export async function updateFocusPlan(database: FitnessDB, plan: Plan, data: ProfileData, input: FocusInput, now = Date.now()): Promise<Plan> {
  const fresh = build(data, input, {
    profileId: plan.profileId,
    cycle: plan.cycle,
    volumeStep: plan.volumeStep,
    startDate: plan.startDate,
    now,
  });
  const next: Plan = {
    ...fresh,
    id: plan.id,
    createdAt: plan.createdAt,
    status: plan.status,
    lighterWeek: plan.lighterWeek,
    reviewSnoozedUntil: plan.reviewSnoozedUntil,
  };
  await database.plans.put(next);
  return next;
}

/** Aktiver Plan und gespeicherte Pläne: der aktive zuerst, dann die zuletzt geänderten. */
export async function listPlans(database: FitnessDB, profileId: string): Promise<Plan[]> {
  const list = await database.plans
    .where('[profileId+status]')
    .anyOf([
      [profileId, 'aktiv'],
      [profileId, 'gespeichert'],
    ])
    .toArray();
  return list.sort((a, b) => (a.status === b.status ? b.updatedAt - a.updatedAt : a.status === 'aktiv' ? -1 : 1));
}

/** Zu einem gespeicherten Plan wechseln. Er beginnt in dieser Woche neu; der bisherige bleibt gespeichert. */
export async function activatePlan(database: FitnessDB, profileId: string, planId: string, now = Date.now()): Promise<Plan | undefined> {
  return database.transaction('rw', database.plans, async () => {
    const target = await database.plans.get(planId);
    if (!target || target.profileId !== profileId || target.status === 'alt') return undefined;
    if (target.status === 'aktiv') return target;
    await archiveActive(database, profileId, now, 'gespeichert');
    const next: Plan = { ...target, status: 'aktiv', startDate: mondayKey(now), updatedAt: now, lighterWeek: undefined, reviewSnoozedUntil: undefined };
    await database.plans.put(next);
    return next;
  });
}

/** Gespeicherten Plan löschen. Der aktive Plan kann nicht gelöscht werden (erst wechseln). */
export async function deletePlan(database: FitnessDB, planId: string): Promise<boolean> {
  return database.transaction('rw', database.plans, async () => {
    const plan = await database.plans.get(planId);
    if (!plan || plan.status === 'aktiv') return false;
    await database.plans.delete(planId);
    return true;
  });
}

/** Plan umbenennen (leerer Name: bisheriger Name bleibt). */
export async function renamePlan(database: FitnessDB, plan: Plan, name: string, now = Date.now()): Promise<Plan> {
  const trimmed = name.trim().slice(0, 40);
  if (!trimmed) return plan;
  return savePlan(database, { ...plan, name: trimmed }, now);
}

/**
 * Plan für den nächsten Block: Lief es regelmäßig (mindestens 75 % der Einheiten), gibt es
 * einen Satz mehr bei den ersten Grundübungen (höchstens 2 zusätzlich). Läufe werden etwas länger.
 * Schwerpunkt, Name und getauschte Übungen bleiben erhalten, wenn sie noch passen.
 */
export async function renewPlan(database: FitnessDB, current: Plan, data: ProfileData, ratio: number, now = Date.now()): Promise<Plan> {
  const volumeStep = ratio >= 0.75 ? Math.min(2, current.volumeStep + 1) : current.volumeStep;
  const next = carryOverExercises(
    build(data, focusInput(current), { profileId: current.profileId, cycle: current.cycle + 1, volumeStep, startDate: mondayKey(now), now }),
    current,
    data,
  );
  await database.transaction('rw', database.plans, async () => {
    await archiveActive(database, current.profileId, now);
    await database.plans.add(next);
  });
  return next;
}

/** Übungen aus dem alten Plan übernehmen (gleiche Einheit, gleicher Platz, gleiche Bewegung), wenn sie noch passen. */
export function carryOverExercises(next: Plan, old: Plan, data: ProfileData, custom: Exercise[] = []): Plan {
  const equipment = availableEquipment(data);
  const sessions = next.sessions.map((s) => {
    const before = old.sessions.find((o) => o.kind === 'kraft' && o.label === s.label);
    if (!before) return s;
    const exercises = s.exercises.map((e, i) => {
      const prev = before.exercises[i];
      if (!prev || prev.slot !== e.slot || prev.exerciseId === e.exerciseId) return e;
      if (!hasExercise(prev.exerciseId, custom)) return e;
      const ex = findExercise(prev.exerciseId, custom);
      if (!equipment.has(ex.equipment)) return e;
      if (ex.stresses.some((a) => data.limitations.includes(a))) return e;
      return retarget(e, ex, data, next.cycle, compoundRank(s.exercises, i, custom));
    });
    return { ...s, exercises };
  });
  return { ...next, sessions };
}

function compoundRank(exercises: PlannedExercise[], index: number, custom: Exercise[]): number {
  return exercises.slice(0, index).filter((e) => findExercise(e.exerciseId, custom).compound).length;
}

export async function savePlan(database: FitnessDB, plan: Plan, now = Date.now()): Promise<Plan> {
  const next = { ...plan, updatedAt: now };
  await database.plans.put(next);
  return next;
}

/** Übung im Plan tauschen. Wiederholungen, Reserve und Pause passen sich der neuen Übung an. */
export async function swapPlannedExercise(
  database: FitnessDB,
  plan: Plan,
  sessionId: string,
  plannedId: string,
  exercise: Exercise,
  data: ProfileData,
  custom: Exercise[] = [],
  now = Date.now(),
): Promise<Plan> {
  const sessions = plan.sessions.map((s) => {
    if (s.id !== sessionId) return s;
    const exercises = s.exercises.map((e, i) => (e.id === plannedId ? retarget(e, exercise, data, plan.cycle, compoundRank(s.exercises, i, custom)) : e));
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

/* ---------- Wochen und Fortschritt ---------- */

/** Woche des Blocks, in der `now` liegt (1 = erste Woche). */
export function weekOfCycle(plan: Pick<Plan, 'startDate'>, now: number): number {
  const start = parseDayKey(plan.startDate)?.getTime() ?? now;
  return Math.floor(Math.round((startOfWeek(now).getTime() - start) / DAY_MS) / 7) + 1;
}

/** Ist es Zeit für die Anpassung (nach 6 Wochen)? */
export function reviewDue(plan: Plan, now: number): boolean {
  if (plan.reviewSnoozedUntil && plan.reviewSnoozedUntil > now) return false;
  return weekOfCycle(plan, now) > CYCLE_WEEKS;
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

/** Wie regelmäßig wurde im Block trainiert? Zählt Gym, Laufen und Intervalle (feste Termine nicht). */
export async function adherence(database: FitnessDB, plan: Plan, now: number): Promise<{ planned: number; done: number; ratio: number }> {
  const start = parseDayKey(plan.startDate)?.getTime() ?? now;
  const weeks = Math.max(1, Math.min(CYCLE_WEEKS, weekOfCycle(plan, now) - 1));
  const end = start + weeks * 7 * DAY_MS;
  const list = await workoutsBetween(database, plan.profileId, start, Math.min(end, now + 1));
  const planned = plan.sessions.length * weeks;
  const done = Math.min(planned, list.filter((w) => w.type === 'gym' || w.type === 'lauf' || w.type === 'intervall').length);
  return { planned, done, ratio: planned > 0 ? done / planned : 0 };
}

/* ---------- Einheit aus dem Plan starten ---------- */

/** Ziele einer Übung in einer leichteren Woche: ein Satz weniger, eine Wiederholung mehr in Reserve. */
export function lighterTarget(e: PlannedExercise): PlannedExercise {
  return { ...e, sets: Math.max(1, e.sets - 1), rirMin: e.rirMin + 1, rirMax: e.rirMax + 1 };
}

/**
 * Erstellt die Einheit und speichert sie. Bei Gym sind die Übungen mit Sätzen, Gewichts-Vorschlag
 * und Ziel schon eingetragen. Läuft schon eine Einheit, wird diese zurückgegeben.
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
    return {
      id: newId(),
      exerciseId: p.exerciseId,
      restSec: p.restSec,
      target: { sets: p.sets, repMin: p.repMin, repMax: p.repMax, rirMin: p.rirMin, rirMax: p.rirMax },
      sets: Array.from({ length: p.sets }, () => ({ id: newId(), weightKg: s.weightKg, reps: s.reps, done: false })),
    };
  });
  const w = createWorkout(profileId, { type: 'gym' }, { live: true, now });
  return saveWorkout(database, { ...w, type: 'gym', entries, plan: ref } as Workout, now);
}
