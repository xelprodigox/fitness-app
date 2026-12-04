/*
 * Runde Achsen-Werte für Diagramme (z. B. 80 / 82 / 84 statt 79,3 / 81,7 …).
 */

const STEPS = [1, 2, 2.5, 5, 10];

/**
 * Etwa `target` gleichmäßige, runde Abschnitte, die `lo` bis `hi` einschließen.
 * `exact`: Grenzen genau übernehmen (z. B. Skala 1–10).
 */
export function niceTicks(lo: number, hi: number, target = 3, exact = false): number[] {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (hi < lo) [lo, hi] = [hi, lo];
  if (hi - lo < 1e-9) {
    const pad = Math.abs(lo) > 0 ? Math.max(0.5, Math.abs(lo) * 0.02) : 1;
    lo -= pad;
    hi += pad;
  }
  const raw = (hi - lo) / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = (STEPS.find((s) => s * mag >= raw - 1e-12) ?? 10) * mag;
  if (exact) {
    const out: number[] = [];
    for (let v = lo; v <= hi + 1e-9; v += step) out.push(Math.round(v * 1000) / 1000);
    if (out[out.length - 1] < hi) out.push(hi);
    return out;
  }
  const start = Math.floor(lo / step + 1e-9) * step;
  const end = Math.ceil(hi / step - 1e-9) * step;
  const out: number[] = [];
  for (let v = start; v <= end + step / 2; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
}
