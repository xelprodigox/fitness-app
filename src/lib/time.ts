/*
 * Zeit-Anzeigen: Uhr (min:sek), Dauer, Tempo.
 */

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Sekunden als Uhr: 75 -> "1:15", 3725 -> "1:02:05". Negative Werte werden 0. */
export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${pad2(m)}:${pad2(sec)}` : `${m}:${pad2(sec)}`;
}

/**
 * Eingabe "27:30", "1:02:05" oder "45" (= Minuten) in Sekunden.
 * Gibt undefined bei leerer Eingabe und NaN bei ungültiger zurück.
 */
export function parseClock(text: string): number | undefined {
  const t = text.trim().replace(/[.,]/g, ':');
  if (t === '') return undefined;
  if (/^\d+$/.test(t)) return Number(t) * 60;
  const m = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(t);
  if (!m) return Number.NaN;
  const [a, b, c] = [Number(m[1]), Number(m[2]), m[3] === undefined ? undefined : Number(m[3])];
  if (c === undefined) return b < 60 ? a * 60 + b : Number.NaN;
  return b < 60 && c < 60 ? a * 3600 + b * 60 + c : Number.NaN;
}

/** Dauer in Worten: 3720 -> "1 Std. 2 Min.", 2700 -> "45 Min.", 30 -> "30 Sek.". */
export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  if (s < 60) return `${s} Sek.`;
  const min = Math.round(s / 60);
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} Min.`;
  return m === 0 ? `${h} Std.` : `${h} Std. ${m} Min.`;
}

/** Tempo in Sekunden pro km, oder undefined, wenn nicht berechenbar. */
export function paceSecPerKm(durationSec: number | undefined, distanceKm: number | undefined): number | undefined {
  if (!durationSec || !distanceKm || distanceKm <= 0) return undefined;
  return durationSec / distanceKm;
}

/** Tempo als "5:17 /km". */
export function formatPace(secPerKm: number | undefined): string {
  if (secPerKm === undefined || !Number.isFinite(secPerKm)) return '–';
  return `${formatClock(Math.round(secPerKm))} /km`;
}

/** Uhrzeit "14:05". */
export function formatTimeOfDay(ts: number): string {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Sekunden als "1:30 Min." bzw. "45 Sek." für Pausen. */
export function formatRest(sec: number): string {
  return sec < 60 ? `${sec} Sek.` : `${formatClock(sec)} Min.`;
}
