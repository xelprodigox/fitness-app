import { formatDecimal } from '../profile/model';
import { formatClock } from '../lib/time';
import { isBodyweight, type Exercise } from './exercises';
import type { GymSet, GymWorkout } from './model';

/*
 * Bestleistungen (PR = "persönlicher Rekord").
 *
 * Ein Satz ist eine Bestleistung, wenn er etwas schafft, was es bei dieser Übung vorher nie gab:
 * - Gewicht: schwerer als je zuvor.
 * - Geschätztes Maximum (1RM): rechnerisch stärker als je zuvor (nur bei 1–12 Wiederholungen,
 *   nicht bei Körpergewichts-Übungen). Formel nach Epley: Gewicht × (1 + Wiederholungen / 30).
 * - Wiederholungen: mehr Wiederholungen als je zuvor mit diesem oder einem schwereren Gewicht.
 * - Zeit (z. B. Unterarmstütz): länger gehalten als je zuvor.
 *
 * Beim allerersten Mal gibt es keine Bestleistung – da wird erst die Messlatte gelegt.
 * Pro Satz zählt nur die wichtigste Art (Gewicht vor 1RM vor Wiederholungen).
 */

export type RecordKind = 'gewicht' | 'e1rm' | 'wdh' | 'zeit';

/** Ein früherer Satz (nur Gewicht und Wiederholungen zählen). */
export interface PastSet {
  weightKg?: number;
  reps?: number;
}

/** Geschätztes Maximum für eine Wiederholung (Epley). Nur für 1–12 Wiederholungen. */
export function estimate1RM(weightKg: number | undefined, reps: number | undefined): number | undefined {
  if (!weightKg || weightKg <= 0 || !reps || reps < 1 || reps > 12) return undefined;
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

/** Auf 0,5 kg runden (für die Anzeige). */
export function roundHalf(kg: number): number {
  return Math.round(kg * 2) / 2;
}

/** Prüft, ob `set` gegenüber allen früheren Sätzen eine Bestleistung ist. */
export function recordFor(set: PastSet, previous: PastSet[], exercise: Exercise): RecordKind | null {
  if (previous.length === 0) return null;
  const weight = set.weightKg ?? 0;
  const reps = set.reps ?? 0;
  if (reps <= 0) return null;

  const maxWeight = Math.max(0, ...previous.map((p) => (p.reps ? (p.weightKg ?? 0) : 0)));
  // Wiederholungen (bzw. Sekunden) mit mindestens diesem Gewicht
  const maxRepsAtLeast = Math.max(0, ...previous.filter((p) => (p.weightKg ?? 0) >= weight).map((p) => p.reps ?? 0));

  if (weight > 0 && weight > maxWeight) return 'gewicht';

  if (exercise.unit === 'sek') return reps > maxRepsAtLeast ? 'zeit' : null;

  if (!isBodyweight(exercise)) {
    const e1rm = estimate1RM(weight, reps);
    const best = Math.max(0, ...previous.map((p) => estimate1RM(p.weightKg, p.reps) ?? 0));
    // Kleine Toleranz, damit Rundungsunterschiede nicht als Rekord zählen.
    if (e1rm !== undefined && best > 0 && e1rm > best + 0.01) return 'e1rm';
  }

  return reps > maxRepsAtLeast ? 'wdh' : null;
}

/**
 * Bestleistungen einer ganzen Einheit: Jeder abgehakte Satz wird mit allen früheren Einheiten
 * und den vorherigen Sätzen derselben Einheit verglichen.
 * `history`: frühere Sätze je Übung (nur Einheiten vor dieser).
 */
export function recordsInWorkout(
  workout: Pick<GymWorkout, 'entries'>,
  history: Map<string, PastSet[]>,
  exerciseOf: (id: string) => Exercise,
): Map<string, RecordKind> {
  const result = new Map<string, RecordKind>();
  const seen = new Map<string, PastSet[]>();
  for (const entry of workout.entries) {
    const before = history.get(entry.exerciseId) ?? [];
    const earlierHere = seen.get(entry.exerciseId) ?? [];
    for (const set of entry.sets) {
      if (!set.done) continue;
      // Nur wenn es schon frühere Einheiten mit dieser Übung gab.
      if (before.length > 0) {
        const kind = recordFor(set, [...before, ...earlierHere], exerciseOf(entry.exerciseId));
        if (kind) result.set(set.id, kind);
      }
      earlierHere.push(set);
    }
    seen.set(entry.exerciseId, earlierHere);
  }
  return result;
}

export const RECORD_LABELS: Record<RecordKind, string> = {
  gewicht: 'Schwerstes Gewicht',
  e1rm: 'Geschätztes Maximum',
  wdh: 'Meiste Wiederholungen',
  zeit: 'Am längsten gehalten',
};

/** Satz kurz: "60 kg × 8", "+10 kg × 6", "× 12", "1:30" (Zeit). */
export function formatSet(set: PastSet, exercise: Exercise): string {
  const bw = isBodyweight(exercise);
  const w = set.weightKg ? `${bw ? '+' : ''}${formatDecimal(set.weightKg, 2)} kg` : '';
  if (exercise.unit === 'sek') {
    const t = set.reps ? formatClock(set.reps) : '–';
    return w ? `${w} · ${t}` : t;
  }
  const r = set.reps ?? '–';
  return w ? `${w} × ${r}` : `${r} Wdh.`;
}

/** Feier-Text, z. B. "Schwerstes Gewicht: 62,5 kg". */
export function describeRecord(kind: RecordKind, set: PastSet, exercise: Exercise): string {
  switch (kind) {
    case 'gewicht':
      return `${RECORD_LABELS.gewicht}: ${formatDecimal(set.weightKg, 2)} kg`;
    case 'e1rm':
      return `${RECORD_LABELS.e1rm}: ${formatDecimal(roundHalf(estimate1RM(set.weightKg, set.reps) ?? 0), 1)} kg (aus ${formatSet(set, exercise)})`;
    case 'wdh':
      return `${RECORD_LABELS.wdh}: ${formatSet(set, exercise)}`;
    case 'zeit':
      return `${RECORD_LABELS.zeit}: ${formatClock(set.reps ?? 0)}`;
  }
}

/** Sätze für "Letztes Mal": abgehakte Sätze. */
export function doneSets(sets: GymSet[]): GymSet[] {
  return sets.filter((s) => s.done);
}
