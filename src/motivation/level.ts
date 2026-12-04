import type { Checkin, Photo } from '../checkin/model';
import type { Exercise } from '../training/exercises';
import type { GymWorkout, Workout } from '../training/model';
import { recordsInWorkout, type PastSet } from '../training/records';
import { DAY_MS, startOfWeek, toDayKey } from '../lib/dates';

/*
 * Level-System (Phase 6).
 *
 * Die Erfahrungspunkte (XP) werden jedes Mal aus deinen Daten berechnet, nicht gespeichert.
 * Vorteil: Löschst oder änderst du eine Einheit, stimmen die Punkte trotzdem.
 *
 * Fair: XP gibt es für Regelmäßigkeit, nicht fürs Überlasten.
 * - Einheit abgeschlossen (mind. 10 Minuten bzw. ein abgehakter Satz): 20 XP –
 *   höchstens 2 Einheiten pro Tag und höchstens (Wochenziel + feste Termine + 2) pro Woche zählen.
 * - Wochenziel geschafft (so viele Gym-/Lauf-/Intervall-Einheiten wie im Profil): 50 XP.
 * - Check-in: 30 XP, höchstens einer alle 5 Tage. Mit Fotos: 15 XP extra.
 * - Bestleistung: 10 XP pro Einheit mit mindestens einer Bestleistung (nicht pro Satz).
 * Das sind Faustregeln der App, keine Studie.
 */

export const XP = {
  workout: 20,
  weekGoal: 50,
  checkin: 30,
  photos: 15,
  record: 10,
} as const;

export const MAX_WORKOUTS_PER_DAY = 2;
export const EXTRA_WORKOUTS_PER_WEEK = 2;
export const CHECKIN_MIN_GAP_DAYS = 5;

export interface LevelDef {
  level: number;
  name: string;
  xp: number;
  /** Ein Satz, was dieses Level bedeutet. */
  story: string;
}

/** Die Level erzählen eine Entwicklung: vom ersten Schritt bis zur Maschine. */
export const LEVELS: LevelDef[] = [
  { level: 1, name: 'Neustarter', xp: 0, story: 'Du hast angefangen. Das schaffen viele nicht mal.' },
  { level: 2, name: 'Dranbleiber', xp: 100, story: 'Die erste Woche ist rum. Jetzt zählt die zweite.' },
  { level: 3, name: 'Wiederholungstäter', xp: 300, story: 'Du kommst wieder. Genau daraus wird eine Gewohnheit.' },
  { level: 4, name: 'Gewohnheitstier', xp: 600, story: 'Training gehört jetzt zu deiner Woche.' },
  { level: 5, name: 'Stammgast', xp: 1000, story: 'Man kennt dich. Du gehörst dazu.' },
  { level: 6, name: 'Durchzieher', xp: 1500, story: 'Auch an zähen Tagen ziehst du es durch.' },
  { level: 7, name: 'Eisern', xp: 2100, story: 'Ausreden haben bei dir kaum noch eine Chance.' },
  { level: 8, name: 'Vorbild', xp: 2800, story: 'Andere fragen langsam, was du machst.' },
  { level: 9, name: 'Unaufhaltsam', xp: 3700, story: 'Pausen werfen dich nicht mehr aus der Bahn.' },
  { level: 10, name: 'Athlet', xp: 4800, story: 'Du trainierst nicht mehr für den Anfang, sondern für dich.' },
  { level: 11, name: 'Kraftpaket', xp: 6200, story: 'Monate an Arbeit. Das sieht und spürt man.' },
  { level: 12, name: 'Maschine', xp: 8000, story: 'Läuft. Woche für Woche. Ohne Diskussion.' },
];

export interface XpEvent {
  at: number;
  xp: number;
  kind: keyof typeof XP;
}

export interface XpInput {
  workouts: Workout[];
  checkins: Checkin[];
  photos: Pick<Photo, 'checkinId'>[];
  /** Geplante Einheiten pro Woche (ohne feste Termine). */
  sessionsPerWeek: number;
  fixedPerWeek: number;
  exerciseOf: (id: string) => Exercise;
  now?: number;
}

/**
 * Zählt eine Einheit? Fertig und
 * - Gym: mindestens ein abgehakter Satz (nachgetragen ohne Sätze: mind. 10 Minuten),
 * - alles andere: mindestens 10 Minuten.
 */
export function countsAsWorkout(w: Workout): boolean {
  if (w.status !== 'fertig') return false;
  if (w.type === 'gym') {
    if (w.entries.some((e) => e.sets.some((s) => s.done))) return true;
    if (w.entries.some((e) => e.sets.length > 0)) return false;
  }
  return (w.durationSec ?? 0) >= 10 * 60;
}

const PLAN_TYPES = new Set(['gym', 'lauf', 'intervall']);

/** Alle XP-Ereignisse, ältestes zuerst. */
export function xpEvents(input: XpInput): XpEvent[] {
  const now = input.now ?? Date.now();
  const events: XpEvent[] = [];
  const workouts = input.workouts.filter(countsAsWorkout).sort((a, b) => a.startedAt - b.startedAt);

  // Einheiten (mit Obergrenzen pro Tag und Woche) und Wochenziel
  const perDay = new Map<string, number>();
  const perWeek = new Map<number, number>();
  const planPerWeek = new Map<number, number>();
  const weekCap = Math.max(1, input.sessionsPerWeek) + input.fixedPerWeek + EXTRA_WORKOUTS_PER_WEEK;
  const goalHit = new Set<number>();
  for (const w of workouts) {
    const day = toDayKey(w.startedAt);
    const week = startOfWeek(w.startedAt).getTime();
    const d = perDay.get(day) ?? 0;
    const wk = perWeek.get(week) ?? 0;
    if (d < MAX_WORKOUTS_PER_DAY && wk < weekCap) {
      perDay.set(day, d + 1);
      perWeek.set(week, wk + 1);
      events.push({ at: w.startedAt, xp: XP.workout, kind: 'workout' });
    }
    if (PLAN_TYPES.has(w.type)) {
      const n = (planPerWeek.get(week) ?? 0) + 1;
      planPerWeek.set(week, n);
      if (n >= Math.max(1, input.sessionsPerWeek) && !goalHit.has(week)) {
        goalHit.add(week);
        events.push({ at: w.startedAt, xp: XP.weekGoal, kind: 'weekGoal' });
      }
    }
  }

  // Bestleistungen: pro Einheit höchstens einmal
  const history = new Map<string, PastSet[]>();
  for (const w of workouts.filter((x): x is GymWorkout => x.type === 'gym')) {
    if (recordsInWorkout(w, history, input.exerciseOf).size > 0) events.push({ at: w.startedAt, xp: XP.record, kind: 'record' });
    for (const e of w.entries) {
      const list = history.get(e.exerciseId) ?? [];
      list.push(...e.sets.filter((s) => s.done).map((s) => ({ weightKg: s.weightKg, reps: s.reps })));
      history.set(e.exerciseId, list);
    }
  }

  // Check-ins (höchstens einer alle 5 Tage), Fotos
  const withPhotos = new Set(input.photos.map((p) => p.checkinId).filter(Boolean));
  let lastCounted: number | undefined;
  for (const c of input.checkins.filter((x) => !x.quick).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)) {
    const at = new Date(`${c.date}T12:00:00`).getTime();
    if (lastCounted !== undefined && at - lastCounted < CHECKIN_MIN_GAP_DAYS * DAY_MS) continue;
    lastCounted = at;
    events.push({ at, xp: XP.checkin, kind: 'checkin' });
    if (withPhotos.has(c.id)) events.push({ at, xp: XP.photos, kind: 'photos' });
  }

  return events.filter((e) => e.at <= now + DAY_MS).sort((a, b) => a.at - b.at);
}

export function totalXp(events: XpEvent[]): number {
  return events.reduce((sum, e) => sum + e.xp, 0);
}

export interface LevelState {
  xp: number;
  current: LevelDef;
  next?: LevelDef;
  /** Fortschritt zum nächsten Level, 0–1 (beim letzten Level 1). */
  progress: number;
  /** XP bis zum nächsten Level. */
  toNext: number;
}

export function levelFor(xp: number): LevelState {
  let current = LEVELS[0];
  for (const l of LEVELS) if (xp >= l.xp) current = l;
  const next = LEVELS.find((l) => l.level === current.level + 1);
  if (!next) return { xp, current, progress: 1, toNext: 0 };
  return { xp, current, next, progress: (xp - current.xp) / (next.xp - current.xp), toNext: next.xp - xp };
}

/** Was seit einem Zeitpunkt geschafft wurde (für die Level-Feier). */
export function summarySince(events: XpEvent[], since: number): { workouts: number; checkins: number; records: number; weekGoals: number; xp: number } {
  const recent = events.filter((e) => e.at > since);
  const n = (kind: XpEvent['kind']) => recent.filter((e) => e.kind === kind).length;
  return { workouts: n('workout'), checkins: n('checkin'), records: n('record'), weekGoals: n('weekGoal'), xp: totalXp(recent) };
}

/** XP dieser Woche (Montag bis jetzt). */
export function xpThisWeek(events: XpEvent[], now = Date.now()): number {
  const from = startOfWeek(now).getTime();
  return totalXp(events.filter((e) => e.at >= from));
}
