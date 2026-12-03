/*
 * Datenmodell für Trainingseinheiten (Phase 3).
 *
 * Eine Einheit (Workout) wird beim Start sofort gespeichert und bei jeder Änderung aktualisiert.
 * So geht nichts verloren, wenn die App geschlossen oder das Handy gesperrt wird.
 * Alle Zeitpunkte sind Millisekunden-Zahlen (Date.now()), Dauern in Sekunden.
 */

import type { EntryTarget, PlanRef } from '../plan/model';

export type WorkoutType = 'gym' | 'lauf' | 'intervall' | 'padel' | 'fussball' | 'andere';

/** 'aktiv' = läuft gerade (höchstens eine pro Profil), 'fertig' = abgeschlossen. */
export type WorkoutStatus = 'aktiv' | 'fertig';

interface WorkoutBase {
  id: string;
  profileId: string;
  type: WorkoutType;
  status: WorkoutStatus;
  /** 'live' = mit der App mitgeschrieben, 'nachgetragen' = später eingetragen. */
  source: 'live' | 'nachgetragen';
  startedAt: number;
  /** Dauer in Sekunden (bei fertigen Einheiten immer gesetzt). */
  durationSec?: number;
  /** Anstrengung 1–10 (RPE). */
  rpe?: number;
  note?: string;
  updatedAt: number;
  /**
   * Übungs-IDs der Einheit (nur Gym). Steht doppelt (auch in `entries`), damit die Datenbank
   * schnell findet, wann eine Übung zuletzt gemacht wurde (Index `*exerciseIds`).
   */
  exerciseIds: string[];
  /** Aus dem Plan gestartet (Phase 4). */
  plan?: PlanRef;
}

/* ---------- Gym ---------- */

export interface GymSet {
  id: string;
  /** Gewicht in kg. Bei Körpergewichts-Übungen: Zusatzgewicht (leer = ohne). */
  weightKg?: number;
  /** Wiederholungen (bei Übungen auf Zeit: Sekunden). */
  reps?: number;
  /** Wiederholungen in Reserve: wie viele noch gegangen wären. */
  rir?: number;
  done: boolean;
  doneAt?: number;
}

export interface GymEntry {
  id: string;
  exerciseId: string;
  /** Pause nach jedem Satz in Sekunden. */
  restSec: number;
  sets: GymSet[];
  /** Ziel aus dem Plan (nur bei Einheiten aus dem Plan). */
  target?: EntryTarget;
}

export interface RestTimer {
  /** Zeitpunkt, an dem die Pause endet. */
  endsAt: number;
  totalSec: number;
}

export interface GymWorkout extends WorkoutBase {
  type: 'gym';
  entries: GymEntry[];
  /** Laufender Pausentimer (nur während der Einheit). */
  rest?: RestTimer;
}

/* ---------- Laufen ---------- */

/** Stoppuhr, die auch weiterläuft, wenn die App zu ist (rechnet mit Zeitpunkten). */
export interface Stopwatch {
  /** Seit wann sie läuft. Fehlt = angehalten. */
  runningSince?: number;
  /** Bereits gelaufene Zeit vor dem letzten Start (ms). */
  accumulatedMs: number;
}

export interface RunWorkout extends WorkoutBase {
  type: 'lauf';
  distanceKm?: number;
  avgHr?: number;
  /** Gefühl 1–10: 1 = richtig zäh, 10 = lief super. */
  feeling?: number;
  stopwatch?: Stopwatch;
}

/* ---------- Intervalle ---------- */

export interface IntervalConfig {
  warmupSec: number;
  /** Belastung nach Zeit oder nach Strecke (dann tippst du am Ende jeder Strecke). */
  workMode: 'zeit' | 'strecke';
  workSec: number;
  workDistanceM: number;
  restSec: number;
  rounds: number;
  cooldownSec: number;
}

export interface IntervalState {
  /** Aktueller Abschnitt (Index in der Abschnittsliste, siehe intervals.ts). */
  phaseIndex: number;
  /** Beginn des aktuellen Abschnitts. Wird bei Pause verschoben. */
  phaseStartedAt: number;
  /** Angehalten seit. */
  pausedAt?: number;
}

export interface IntervalWorkout extends WorkoutBase {
  type: 'intervall';
  templateName?: string;
  config: IntervalConfig;
  /** Fertige Belastungs-Runden. */
  completedRounds: number;
  /** Bei Strecken-Intervallen: Zeit pro Strecke in Sekunden. */
  splitsSec: number[];
  state?: IntervalState;
}

/* ---------- Padel, Fußball, andere Sportart ---------- */

export interface SportWorkout extends WorkoutBase {
  type: 'padel' | 'fussball' | 'andere';
  kind: 'match' | 'training';
  /** Nur bei "andere": Name der Sportart. */
  sportName?: string;
}

export type Workout = GymWorkout | RunWorkout | IntervalWorkout | SportWorkout;

/** Eigene Intervall-Vorlage. */
export interface IntervalTemplate {
  id: string;
  profileId: string;
  name: string;
  config: IntervalConfig;
  createdAt: number;
}

/* ---------- Anzeige ---------- */

export const WORKOUT_TYPES: { id: WorkoutType; label: string }[] = [
  { id: 'gym', label: 'Gym' },
  { id: 'lauf', label: 'Laufen' },
  { id: 'intervall', label: 'Intervalle' },
  { id: 'padel', label: 'Padel' },
  { id: 'fussball', label: 'Fußball' },
  { id: 'andere', label: 'Andere Sportart' },
];

export const KIND_OPTIONS: { id: SportWorkout['kind']; label: string }[] = [
  { id: 'match', label: 'Match' },
  { id: 'training', label: 'Training' },
];

/** Name der Einheit, z. B. "Gym" oder "Padel-Match". */
export function workoutTitle(w: Workout): string {
  switch (w.type) {
    case 'gym':
      return w.plan?.label ? `Gym · ${w.plan.label}` : 'Gym';
    case 'lauf':
      return 'Laufen';
    case 'intervall':
      return w.templateName ? `Intervalle: ${w.templateName}` : 'Intervalle';
    default: {
      const name = w.type === 'andere' ? w.sportName?.trim() || 'Sport' : w.type === 'padel' ? 'Padel' : 'Fußball';
      return `${name} · ${w.kind === 'match' ? 'Match' : 'Training'}`;
    }
  }
}

/** Erklärung der Anstrengungs-Skala (RPE), einfach gehalten. */
export const RPE_HINT =
  'Wie anstrengend war es insgesamt? 1 = ganz locker, 5 = spürbar, du kannst noch reden, 8 = richtig hart, 10 = mehr ging nicht.';

/** Kurztext zu einer Anstrengungs-Stufe. */
export function rpeLabel(rpe: number): string {
  if (rpe <= 2) return 'ganz locker';
  if (rpe <= 4) return 'locker';
  if (rpe <= 6) return 'spürbar';
  if (rpe <= 8) return 'hart';
  if (rpe === 9) return 'sehr hart';
  return 'mehr ging nicht';
}

export const FEELING_HINT = 'Wie hat sich der Lauf angefühlt? 1 = richtig zäh, 10 = lief super.';

export const RIR_HINT =
  'RIR heißt „Wiederholungen in Reserve“: Wie viele hättest du noch sauber geschafft? 0 = keine mehr, 2 = noch zwei. Optional.';

/** Neue zufällige ID. */
export function newId(): string {
  return crypto.randomUUID();
}
