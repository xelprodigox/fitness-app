/** Farbe für eine Bewertung 1–10 (höher = besser): Grün ab 7, Gelb ab 4, sonst Rot. */
export function scoreColor(v: number): string {
  return v >= 7 ? 'var(--c-good)' : v >= 4 ? 'var(--c-mid)' : 'var(--c-low)';
}
