import type { Weekday } from '../profile/model';
import type { IntervalConfig } from '../training/model';
import type { Focus } from './slots';
import type { WhyId } from './why';

/*
 * Datenmodell für den Trainingsplan (Phase 4).
 *
 * Der Plan wird von einem Regelwerk in der App erstellt (src/plan/engine.ts) – ohne KI und ohne Internet.
 * Ein Plan gilt für einen "Block" von 6 Wochen. Danach schlägt die App eine Anpassung vor (neuer Block).
 * Wochentage: 0 = Montag … 6 = Sonntag.
 */

export type PlannedKind = 'kraft' | 'lauf' | 'intervall';

/** Schwerpunkt einer Kraft-Einheit. */
export type StrengthFocus = 'ganzkoerper' | 'oberkoerper' | 'unterkoerper' | 'druecken' | 'ziehen' | 'beine';

export type SplitId = 'gk' | 'okuk' | 'ppl' | 'keine';

/** Eine Übung im Plan mit ihren Zielen. */
export interface PlannedExercise {
  /** Feste ID innerhalb des Plans (bleibt beim Tauschen gleich). */
  id: string;
  /** Bewegungsmuster (für Tausch-Vorschläge), siehe slots.ts. */
  slot: string;
  exerciseId: string;
  sets: number;
  /** Wiederholungen (bei Halteübungen: Sekunden) von–bis. */
  repMin: number;
  repMax: number;
  /** Wiederholungen in Reserve von–bis. */
  rirMin: number;
  rirMax: number;
  restSec: number;
}

export interface PlannedRun {
  /** Dauer in Minuten (locker). */
  minutes: number;
  /** Längerer Lauf der Woche. */
  long?: boolean;
}

export interface PlannedInterval {
  name: string;
  config: IntervalConfig;
}

export interface PlannedSession {
  id: string;
  weekday: Weekday;
  kind: PlannedKind;
  /** z. B. "Ganzkörper A", "Lockerer Lauf", "Intervalle 4×4" */
  label: string;
  focus?: StrengthFocus;
  exercises: PlannedExercise[];
  run?: PlannedRun;
  interval?: PlannedInterval;
  /** Gründe für diese Einheit (Warum?). */
  why: WhyId[];
}

export interface Plan {
  id: string;
  profileId: string;
  createdAt: number;
  updatedAt: number;
  /** Montag der ersten Woche dieses Blocks, 'JJJJ-MM-TT'. */
  startDate: string;
  /** Block-Nummer: 1, 2, 3 … (steigt bei jeder Anpassung). */
  cycle: number;
  /** Zusätzliche Sätze (0–2), steigt bei regelmäßigem Training. */
  volumeStep: number;
  split: SplitId;
  sessions: PlannedSession[];
  /** Gründe für den ganzen Plan (Warum?). */
  why: WhyId[];
  /** Profil-Angaben, aus denen der Plan entstand (zum Erkennen von Änderungen). */
  basis: string;
  /**
   * 'aktiv' = aktueller Plan (höchstens einer pro Profil),
   * 'gespeichert' = weiterer Plan, zu dem du wechseln kannst,
   * 'alt' = frühere Blöcke (Verlauf, nicht in der Liste).
   */
  status: 'aktiv' | 'gespeichert' | 'alt';
  /** Name, z. B. "Brust & Arme" (ab Version 1.2; ältere Pläne haben keinen). */
  name?: string;
  /** Schwerpunkt je Muskelgruppe (ab Version 1.2; ältere Pläne: Aufbau nach Vorlagen). */
  focus?: Focus;
  /** Gewählte Übung je Bereich (Bereich-ID -> Übungs-ID). */
  choices?: Record<string, string>;
  /** Bereiche, bei denen die App Sätze kürzen musste, damit die Einheit in deine Zeit passt. */
  trimmed?: string[];
  /** Montag einer leichteren Woche, 'JJJJ-MM-TT'. */
  lighterWeek?: string;
  /** Hinweis zur Anpassung erst wieder ab diesem Zeitpunkt zeigen ("Später"). */
  reviewSnoozedUntil?: number;
}

/** Verknüpfung einer Trainingseinheit mit dem Plan. */
export interface PlanRef {
  planId: string;
  sessionId: string;
  label: string;
}

/** Ziel für eine Übung im Live-Modus (aus dem Plan übernommen). */
export interface EntryTarget {
  sets: number;
  repMin: number;
  repMax: number;
  rirMin: number;
  rirMax: number;
}

/** Länge eines Blocks in Wochen. */
export const CYCLE_WEEKS = 6;

/** "8–12" oder "10" */
export function formatRange(min: number, max: number): string {
  return min === max ? String(min) : `${min}–${max}`;
}

/** "3 × 8–12" */
export function formatTarget(t: { sets: number; repMin: number; repMax: number }, unitSec = false): string {
  return `${t.sets} × ${formatRange(t.repMin, t.repMax)}${unitSec ? ' Sek.' : ''}`;
}

/** "RIR 1–2" */
export function formatRir(t: { rirMin: number; rirMax: number }): string {
  return `RIR ${formatRange(t.rirMin, t.rirMax)}`;
}
