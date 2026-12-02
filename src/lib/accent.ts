import { ACCENTS, DEFAULT_ACCENT, type AccentId } from '../config/app';

const CACHE_KEY = 'accent';

/** Setzt die Akzentfarbe für die ganze App (CSS-Variablen). */
export function applyAccent(id: AccentId): void {
  const accent = ACCENTS[id] ?? ACCENTS[DEFAULT_ACCENT];
  const root = document.documentElement.style;
  root.setProperty('--accent', accent.color);
  root.setProperty('--accent-ink', accent.ink);
  // Zusätzlich im schnellen Browser-Speicher merken, damit beim nächsten Start
  // nicht kurz die falsche Farbe aufblitzt. Die echte Einstellung liegt in der Datenbank.
  try {
    localStorage.setItem(CACHE_KEY, id);
  } catch {
    /* privat/gesperrt – egal */
  }
}

export function applyCachedAccent(): void {
  try {
    const cached = localStorage.getItem(CACHE_KEY) as AccentId | null;
    if (cached && cached in ACCENTS) applyAccent(cached);
  } catch {
    /* egal */
  }
}
