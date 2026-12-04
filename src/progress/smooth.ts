import type { DatedValue } from '../checkin/repo';
import { DAY_MS, parseDayKey } from '../lib/dates';

/*
 * Geglätteter Verlauf (z. B. Gewicht).
 * Das Körpergewicht schwankt von Tag zu Tag (z. B. durch Wasser und Essen). Die geglättete Linie
 * zeigt den Trend: Jeder neue Wert zieht die Linie nur ein Stück in seine Richtung – je länger
 * der Abstand zum letzten Wert, desto stärker (exponentieller Durchschnitt mit Zeitkonstante 7 Tage).
 * Das ist ein übliches Rechenverfahren, keine Gesundheitsaussage.
 */

export const SMOOTH_TAU_DAYS = 7;

function dayTime(key: string): number {
  return parseDayKey(key)?.getTime() ?? 0;
}

export function smoothSeries(series: DatedValue[], tauDays = SMOOTH_TAU_DAYS): DatedValue[] {
  const out: DatedValue[] = [];
  let avg: number | undefined;
  let lastT = 0;
  for (const p of series) {
    const t = dayTime(p.date);
    if (avg === undefined) avg = p.value;
    else {
      const dtDays = Math.max(0, (t - lastT) / DAY_MS);
      const alpha = 1 - Math.exp(-dtDays / tauDays);
      avg += alpha * (p.value - avg);
    }
    lastT = t;
    out.push({ date: p.date, value: Math.round(avg * 100) / 100 });
  }
  return out;
}
