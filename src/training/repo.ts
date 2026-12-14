import Dexie from 'dexie';
import type { FitnessDB } from '../db/db';
import type { CustomExercise } from './exercises';
import type { PastSet } from './records';
import {
  newId,
  type GymSet,
  type GymWorkout,
  type IntervalConfig,
  type IntervalTemplate,
  type Workout,
  type WorkoutType,
} from './model';

/*
 * Lesen und Schreiben von Trainingseinheiten in der Datenbank.
 * Jede Änderung wird sofort gespeichert – so überlebt eine laufende Einheit,
 * wenn die App geschlossen wird.
 */

/** Die laufende Einheit des Profils (höchstens eine). */
export function getActiveWorkout(database: FitnessDB, profileId: string): Promise<Workout | undefined> {
  return database.workouts.where({ profileId, status: 'aktiv' }).first();
}

/** Speichert eine Einheit (neu oder geändert). */
export async function saveWorkout(database: FitnessDB, workout: Workout, now = Date.now()): Promise<Workout> {
  const next = { ...workout, updatedAt: now } as Workout;
  next.exerciseIds = next.type === 'gym' ? [...new Set(next.entries.map((e) => e.exerciseId))] : [];
  await database.workouts.put(next);
  return next;
}

type NewWorkoutFields =
  | { type: 'gym' }
  | { type: 'lauf' }
  | { type: 'intervall'; config: IntervalConfig; templateName?: string }
  | { type: 'padel' | 'fussball' | 'andere'; kind: 'match' | 'training'; sportName?: string };

/** Erstellt eine neue Einheit (ohne sie zu speichern). */
export function createWorkout(
  profileId: string,
  fields: NewWorkoutFields,
  options: { live: boolean; startedAt?: number; now?: number },
): Workout {
  const now = options.now ?? Date.now();
  const base = {
    id: newId(),
    profileId,
    status: options.live ? ('aktiv' as const) : ('fertig' as const),
    source: options.live ? ('live' as const) : ('nachgetragen' as const),
    startedAt: options.startedAt ?? now,
    updatedAt: now,
    exerciseIds: [] as string[],
  };
  switch (fields.type) {
    case 'gym':
      return { ...base, type: 'gym', entries: [] };
    case 'lauf':
      return { ...base, type: 'lauf', stopwatch: options.live ? { runningSince: now, accumulatedMs: 0 } : undefined };
    case 'intervall':
      return {
        ...base,
        type: 'intervall',
        config: fields.config,
        templateName: fields.templateName,
        completedRounds: 0,
        splitsSec: [],
        state: options.live ? { phaseIndex: 0, phaseStartedAt: now } : undefined,
      };
    default:
      return { ...base, type: fields.type, kind: fields.kind, sportName: fields.sportName };
  }
}

/**
 * Schließt eine Einheit ab: Dauer festhalten, Timer-Zustände entfernen.
 * Bei Gym werden nicht abgehakte Sätze und leere Übungen entfernt.
 */
export function finishedCopy(workout: Workout, now = Date.now(), durationSec?: number): Workout {
  const duration = durationSec ?? Math.max(60, Math.round((now - workout.startedAt) / 1000));
  const done = { ...workout, status: 'fertig' as const, durationSec: duration };
  switch (done.type) {
    case 'gym': {
      const entries = done.entries
        .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
        .filter((e) => e.sets.length > 0);
      return { ...done, entries, rest: undefined };
    }
    case 'lauf':
      return { ...done, stopwatch: undefined };
    case 'intervall':
      return { ...done, state: undefined };
    default:
      return done;
  }
}

export function deleteWorkout(database: FitnessDB, id: string): Promise<void> {
  return database.workouts.delete(id);
}

/** Fertige Einheiten, neueste zuerst. Optional nur eine Sportart. */
export function listWorkouts(database: FitnessDB, profileId: string, limit: number, type?: WorkoutType): Promise<Workout[]> {
  return database.workouts
    .where('[profileId+startedAt]')
    .between([profileId, Dexie.minKey], [profileId, Dexie.maxKey])
    .reverse()
    .filter((w) => w.status === 'fertig' && (!type || w.type === type))
    .limit(limit)
    .toArray();
}

export interface ExerciseHistory {
  /** Alle früheren abgehakten Sätze je Übung (für Bestleistungen). */
  sets: Map<string, PastSet[]>;
  /** Letzte Einheit je Übung: wann und welche Sätze. */
  last: Map<string, { startedAt: number; sets: GymSet[] }>;
  /** Alle früheren Einheiten je Übung, älteste zuerst (für "kein Fortschritt seit 3 Einheiten"). */
  sessions: Map<string, { startedAt: number; sets: GymSet[] }[]>;
}

/**
 * Frühere Sätze für die angegebenen Übungen, nur aus fertigen Einheiten,
 * die vor `before` begonnen haben (die aktuelle Einheit ausgenommen).
 */
export async function exerciseHistory(
  database: FitnessDB,
  profileId: string,
  exerciseIds: string[],
  before: number,
  excludeId?: string,
): Promise<ExerciseHistory> {
  const result: ExerciseHistory = { sets: new Map(), last: new Map(), sessions: new Map() };
  if (exerciseIds.length === 0) return result;
  const wanted = new Set(exerciseIds);
  const workouts = (await database.workouts.where('exerciseIds').anyOf(exerciseIds).distinct().toArray())
    .filter(
      (w): w is GymWorkout =>
        w.type === 'gym' && w.profileId === profileId && w.status === 'fertig' && w.id !== excludeId && w.startedAt < before,
    )
    .sort((a, b) => a.startedAt - b.startedAt);

  for (const w of workouts) {
    for (const entry of w.entries) {
      if (!wanted.has(entry.exerciseId)) continue;
      const done = entry.sets.filter((s) => s.done);
      if (done.length === 0) continue;
      const list = result.sets.get(entry.exerciseId) ?? [];
      list.push(...done.map((s) => ({ weightKg: s.weightKg, reps: s.reps })));
      result.sets.set(entry.exerciseId, list);
      const prev = result.last.get(entry.exerciseId);
      // Dieselbe Übung zweimal in einer Einheit: Sätze zusammenfassen.
      const session = prev && prev.startedAt === w.startedAt ? { startedAt: w.startedAt, sets: [...prev.sets, ...done] } : { startedAt: w.startedAt, sets: done };
      result.last.set(entry.exerciseId, session);
      const all = result.sessions.get(entry.exerciseId) ?? [];
      if (all.length > 0 && all[all.length - 1].startedAt === w.startedAt) all[all.length - 1] = session;
      else all.push(session);
      result.sessions.set(entry.exerciseId, all);
    }
  }
  return result;
}

/** Zuletzt benutzte Übungen (neueste zuerst, ohne Doppelte). */
export async function recentExerciseIds(database: FitnessDB, profileId: string, max = 8): Promise<string[]> {
  const recent = await listWorkouts(database, profileId, 10, 'gym');
  const ids: string[] = [];
  for (const w of recent) {
    if (w.type !== 'gym') continue;
    for (const e of w.entries) if (!ids.includes(e.exerciseId)) ids.push(e.exerciseId);
  }
  return ids.slice(0, max);
}

/* ---------- Eigene Übungen ---------- */

export function listCustomExercises(database: FitnessDB, profileId: string): Promise<CustomExercise[]> {
  return database.exercises.where('profileId').equals(profileId).sortBy('name');
}

export async function addCustomExercise(
  database: FitnessDB,
  profileId: string,
  fields: Pick<CustomExercise, 'name' | 'muscle' | 'equipment' | 'unit'> & { hint?: string },
  now = Date.now(),
): Promise<CustomExercise> {
  const exercise: CustomExercise = {
    id: `eigene-${newId()}`,
    profileId,
    custom: true,
    createdAt: now,
    name: fields.name.trim(),
    muscle: fields.muscle,
    equipment: fields.equipment,
    unit: fields.unit,
    compound: false,
    stresses: [],
    hint: fields.hint?.trim() ?? '',
  };
  await database.exercises.add(exercise);
  return exercise;
}

/* ---------- Eigene Intervall-Vorlagen ---------- */

export function listIntervalTemplates(database: FitnessDB, profileId: string): Promise<IntervalTemplate[]> {
  return database.intervalTemplates.where('profileId').equals(profileId).sortBy('createdAt');
}

export async function addIntervalTemplate(
  database: FitnessDB,
  profileId: string,
  name: string,
  config: IntervalConfig,
  now = Date.now(),
): Promise<IntervalTemplate> {
  const template: IntervalTemplate = { id: newId(), profileId, name: name.trim(), config, createdAt: now };
  await database.intervalTemplates.add(template);
  return template;
}

export function deleteIntervalTemplate(database: FitnessDB, id: string): Promise<void> {
  return database.intervalTemplates.delete(id);
}
