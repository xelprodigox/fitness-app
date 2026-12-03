import { formatDecimal } from '../profile/model';
import { DAY_MS } from '../lib/dates';
import { isBodyweight, type Equipment, type Exercise } from '../training/exercises';
import type { GymSet } from '../training/model';

/*
 * Gewichts-Vorschläge nach der "doppelten Progression":
 * - Gleiches Gewicht, bis in allen geplanten Sätzen die obere Wiederholungszahl geschafft ist.
 * - Dann etwa 5 % mehr (mindestens ein Gewichts-Schritt) und wieder unten im Bereich anfangen.
 *   Grundlage: ACSM 2009 empfiehlt 2–10 % mehr, wenn 1–2 Wiederholungen über dem Ziel gehen.
 * - Nach mehr als 14 Tagen Pause: 10 % weniger, nach mehr als 28 Tagen: 20 % weniger (Faustregel der App).
 * - Letztes Mal überall unter dem Bereich: einen Schritt weniger (Faustregel der App).
 */

export type SuggestionKind = 'erstes' | 'mehr' | 'gleich' | 'weniger' | 'pause' | 'leicht' | 'koerper' | 'zeit';

export interface Suggestion {
  kind: SuggestionKind;
  /** Vorgeschlagenes Gewicht (kg). Fehlt bei Körpergewicht ohne Zusatz und beim ersten Mal. */
  weightKg?: number;
  /** Ziel-Wiederholungen (bzw. Sekunden) für den ersten Satz. */
  reps?: number;
  text: string;
}

export interface ProgressionTarget {
  sets: number;
  repMin: number;
  repMax: number;
  rirMin: number;
}

/** Kleinster sinnvoller Gewichts-Schritt je Gerät (kg). */
export const WEIGHT_STEP: Record<Equipment, number> = {
  langhantel: 2.5,
  kurzhantel: 2,
  maschine: 2.5,
  kabel: 2.5,
  kettlebell: 4,
  koerper: 2.5,
};

/** Tage Pause, ab denen weniger Gewicht vorgeschlagen wird. */
export const BREAK_DAYS = 14;
export const LONG_BREAK_DAYS = 28;

function roundTo(value: number, step: number, mode: 'nearest' | 'up' | 'down' = 'nearest'): number {
  const f = mode === 'up' ? Math.ceil : mode === 'down' ? Math.floor : Math.round;
  // Kleine Toleranz gegen Rundungsfehler (z. B. 62.49999).
  return Math.max(0, f(value / step - (mode === 'up' ? 1e-9 : mode === 'down' ? -1e-9 : 0)) * step);
}

const kg = (n: number) => `${formatDecimal(n, 2)} kg`;

export function suggestNext(
  exercise: Exercise,
  target: ProgressionTarget,
  last: { startedAt: number; sets: GymSet[] } | undefined,
  now: number,
  lighter = false,
): Suggestion {
  const sec = exercise.unit === 'sek';
  const unit = sec ? 'Sekunden' : 'Wiederholungen';
  const working = (last?.sets ?? []).filter((s) => s.done && (s.reps ?? 0) > 0);

  if (working.length === 0) {
    if (sec) return { kind: 'erstes', text: `Erstes Mal: Halte so lange, wie es sauber geht – Ziel ${target.repMin}–${target.repMax} Sekunden.` };
    if (isBodyweight(exercise))
      return { kind: 'erstes', text: `Erstes Mal: Mach ${target.repMin}–${target.repMax} saubere Wiederholungen und hör auf, wenn noch etwa ${target.rirMin} gehen würden.` };
    return {
      kind: 'erstes',
      text: `Erstes Mal: Wähle ein Gewicht, mit dem du etwa ${target.repMax} saubere Wiederholungen schaffst und noch ${target.rirMin} in Reserve hast. Lieber etwas zu leicht anfangen.`,
    };
  }

  const days = Math.floor((now - (last?.startedAt ?? now)) / DAY_MS);
  const top = Math.max(...working.map((s) => s.weightKg ?? 0));
  const atTop = working.filter((s) => (s.weightKg ?? 0) === top);
  const firstReps = atTop[0].reps ?? 0;
  const reachedTop = atTop.length >= target.sets && atTop.every((s) => (s.reps ?? 0) >= target.repMax);
  const allBelow = atTop.every((s) => (s.reps ?? 0) < target.repMin);

  if (sec) {
    return reachedTop
      ? { kind: 'zeit', weightKg: top || undefined, reps: target.repMax + 5, text: `Letztes Mal überall ${target.repMax} Sekunden geschafft: Versuch heute 5 Sekunden länger oder eine schwerere Variante.` }
      : { kind: 'zeit', weightKg: top || undefined, reps: Math.min(target.repMax, firstReps + 5), text: 'Halte etwas länger als letztes Mal (etwa 5 Sekunden mehr).' };
  }

  if (top === 0) {
    if (isBodyweight(exercise)) {
      return reachedTop
        ? {
            kind: 'koerper',
            reps: target.repMax,
            text: `Letztes Mal überall ${target.repMax} Wiederholungen: Nimm Zusatzgewicht, eine schwerere Variante oder mach die Bewegung langsamer.`,
          }
        : { kind: 'koerper', reps: Math.min(target.repMax, firstReps + 1), text: 'Versuch 1 Wiederholung mehr als letztes Mal.' };
    }
    return { kind: 'erstes', reps: firstReps, text: 'Letztes Mal ohne Gewicht eingetragen. Trag heute dein Gewicht ein, dann kann die App steigern.' };
  }

  const step = WEIGHT_STEP[exercise.equipment];
  const extra = isBodyweight(exercise) ? 'Zusatzgewicht ' : '';

  if (days > BREAK_DAYS) {
    const factor = days > LONG_BREAK_DAYS ? 0.8 : 0.9;
    const weight = roundTo(top * factor, step, 'down');
    return {
      kind: 'pause',
      weightKg: weight || undefined,
      reps: target.repMin,
      text: `${days} Tage Pause bei dieser Übung: Starte mit ${extra}${kg(weight)} (${Math.round((1 - factor) * 100)} % weniger) und steigere dich wieder.`,
    };
  }

  if (lighter) {
    return {
      kind: 'leicht',
      weightKg: top,
      reps: Math.max(target.repMin, Math.min(target.repMax, firstReps)),
      text: `Leichtere Woche: ${extra}${kg(top)} wie letztes Mal, weniger Sätze und mehr Reserve.`,
    };
  }

  if (reachedTop) {
    const weight = top + Math.max(step, roundTo(top * 0.05, step, 'up'));
    return {
      kind: 'mehr',
      weightKg: weight,
      reps: target.repMin,
      text: `Letztes Mal alle Sätze mit ${target.repMax} ${unit} geschafft: Nimm ${extra}${kg(weight)} und fang wieder bei ${target.repMin} an.`,
    };
  }

  if (allBelow && top - step > 0) {
    const weight = roundTo(top - step, step, 'down');
    return {
      kind: 'weniger',
      weightKg: weight,
      reps: target.repMin,
      text: `Letztes Mal unter ${target.repMin} ${unit}: Nimm ${extra}${kg(weight)}, dann landest du im Zielbereich.`,
    };
  }

  return {
    kind: 'gleich',
    weightKg: top,
    reps: Math.max(target.repMin, Math.min(target.repMax, firstReps + 1)),
    text: `Bleib bei ${extra}${kg(top)} und versuch 1 Wiederholung mehr als letztes Mal. Wenn alle Sätze ${target.repMax} schaffen, steigt das Gewicht.`,
  };
}
