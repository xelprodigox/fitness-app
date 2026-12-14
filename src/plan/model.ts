import type { Weekday } from '../profile/model';
import type { IntervalConfig } from '../training/model';
import type { WhyId } from './why';

/*
 * Datenmodell für den Trainingsplan.
 *
 * Ab Version 2.0 gibt es einen festen Plan: „Sommer 2027 – Brust & Arme“ (src/plan/program.ts).
 * Beim Start wird er in die Datenbank kopiert. Danach kannst du Übungen tauschen und Tage verschieben.
 * Wochentage: 0 = Montag … 6 = Sonntag.
 *
 * Ältere Pläne (bis Version 1.2, vom Plan-Baukasten erstellt) bleiben als 'alt' in der Datenbank
 * und in Backups erhalten. Sie haben kein Feld `program`.
 */

export type PlannedKind = 'kraft' | 'lauf' | 'intervall';

/** Eine Übung im Plan mit ihren Zielen. */
export interface PlannedExercise {
  /** Feste ID innerhalb des Plans (bleibt beim Tauschen gleich). */
  id: string;
  /** Platz im Plan (z. B. 'oka-1', siehe program.ts). Bei älteren Plänen: Bewegungsmuster. */
  slot: string;
  exerciseId: string;
  sets: number;
  /** Wiederholungen (bei Halteübungen: Sekunden) von–bis. */
  repMin: number;
  repMax: number;
  /** Wiederholungen in Reserve von–bis. */
  rirMin: number;
  rirMax: number;
  /** Pause nach jedem Satz. 0 = direkt weiter (Supersatz). */
  restSec: number;
  /** Oberer Wert, wenn die Pause eine Spanne ist (z. B. 2–3 Minuten). */
  restMaxSec?: number;
  /** Wiederholungen je Bein bzw. je Arm. */
  perSide?: boolean;
  /** Supersatz-Gruppe: Übungen mit derselben Gruppe wechseln sich ab. */
  superset?: string;
  /** Ausführung laut Plan (nur bei der Original-Übung). */
  note?: string;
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
  /** z. B. "Oberkörper A – Brust-Fokus" */
  label: string;
  /** Tag im festen Plan (z. B. 'oka'). */
  day?: string;
  /** Dauer laut Plan (ca. Minuten). */
  minutes?: number;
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
  /** Montag der ersten Woche, 'JJJJ-MM-TT'. */
  startDate: string;
  /** Fester Plan (z. B. 'sommer-2027'). Fehlt bei älteren Plänen. */
  program?: string;
  /** Name, z. B. "Sommer 2027 – Brust & Arme". */
  name?: string;
  sessions: PlannedSession[];
  /** Gründe für den ganzen Plan (Warum?). */
  why: WhyId[];
  /**
   * 'aktiv' = aktueller Plan (höchstens einer pro Profil),
   * 'gespeichert' = weiterer Plan (nur bei älteren Daten),
   * 'alt' = frühere Pläne (Verlauf).
   */
  status: 'aktiv' | 'gespeichert' | 'alt';
  /** Montag einer leichteren Woche, 'JJJJ-MM-TT'. */
  lighterWeek?: string;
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
  /** Wiederholungen je Bein bzw. je Arm. */
  perSide?: boolean;
  /** Ausführung laut Plan. */
  note?: string;
  /** Supersatz-Hinweis, z. B. "Supersatz mit …: ohne Pause direkt weiter". */
  superset?: string;
}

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
