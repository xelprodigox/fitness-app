import { formatDecimal } from '../profile/model';
import { formatClock, formatDuration, formatPace, paceSecPerKm } from '../lib/time';
import { describeConfig } from './intervals';
import { isBodyweight, type Exercise } from './exercises';
import { rpeLabel, type GymWorkout, type Workout } from './model';

/*
 * Kurze Zusammenfassungen einer Einheit für Verlauf und Detailansicht.
 */

export interface GymStats {
  exercises: number;
  sets: number;
  /** Bewegtes Gewicht: Summe Gewicht × Wiederholungen (ohne Körpergewichts- und Zeit-Übungen). */
  tonnageKg: number;
}

export function gymStats(w: GymWorkout, exerciseOf: (id: string) => Exercise): GymStats {
  let sets = 0;
  let tonnageKg = 0;
  const ids = new Set<string>();
  for (const entry of w.entries) {
    const ex = exerciseOf(entry.exerciseId);
    const done = entry.sets.filter((s) => s.done);
    if (done.length) ids.add(entry.exerciseId);
    sets += done.length;
    if (ex.unit === 'wdh' && !isBodyweight(ex)) {
      for (const s of done) tonnageKg += (s.weightKg ?? 0) * (s.reps ?? 0);
    }
  }
  return { exercises: ids.size, sets, tonnageKg: Math.round(tonnageKg) };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Eine Zeile für den Verlauf. */
export function summaryLine(w: Workout, exerciseOf: (id: string) => Exercise): string {
  const parts: string[] = [];
  switch (w.type) {
    case 'gym': {
      const s = gymStats(w, exerciseOf);
      parts.push(plural(s.exercises, 'Übung', 'Übungen'), plural(s.sets, 'Satz', 'Sätze'));
      break;
    }
    case 'lauf':
      if (w.distanceKm) parts.push(`${formatDecimal(w.distanceKm, 2)} km`);
      if (w.durationSec) parts.push(formatClock(w.durationSec));
      if (w.distanceKm && w.durationSec) parts.push(formatPace(paceSecPerKm(w.durationSec, w.distanceKm)));
      return parts.join(' · ');
    case 'intervall':
      parts.push(describeConfig(w.config).split(',')[0]);
      if (w.completedRounds < w.config.rounds) parts.push(`${w.completedRounds} von ${w.config.rounds} Runden`);
      break;
    default:
      if (w.durationSec) parts.push(formatDuration(w.durationSec));
      if (w.rpe) parts.push(`Anstrengung ${w.rpe}`);
      return parts.join(' · ');
  }
  if (w.durationSec) parts.push(formatDuration(w.durationSec));
  return parts.join(' · ');
}

export { rpeLabel };
