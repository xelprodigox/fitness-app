/*
 * Töne im Training (Pausenende, Intervallwechsel, Bestleistung).
 * Erzeugt kurze Pieptöne direkt im Browser (Web Audio) – keine Audiodateien, kein Internet.
 *
 * Wichtig (iPhone):
 * - Töne dürfen erst nach einem Tippen abgespielt werden. Deshalb ruft jeder Start-Knopf `unlockAudio()` auf.
 * - Töne kommen nur, solange die App offen und im Vordergrund ist. Ist das Handy gesperrt
 *   oder die App im Hintergrund, pausiert iOS die App – dann gibt es keinen Ton.
 * - Ist das iPhone lautlos gestellt, sind die Töne eventuell nicht zu hören.
 */

let ctx: AudioContext | null = null;
let enabled = true;

/** Töne an/aus (aus den Einstellungen). */
export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

/** Bei einem Tippen aufrufen, damit iOS später Töne erlaubt. */
export function unlockAudio(): void {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
    }
    if (ctx.state !== 'running') void ctx.resume();
    // Ein stiller, winziger Ton "entsperrt" die Ausgabe auf iOS.
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ohne Ton geht es auch.
  }
}

/** Ein einzelner Piepton. */
function tone(freq: number, offsetSec: number, durationSec: number, volume = 0.3): void {
  if (!ctx) return;
  const t = ctx.currentTime + offsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  gain.gain.setValueAtTime(volume, t + durationSec * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + durationSec);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + durationSec + 0.05);
}

function play(fn: () => void): void {
  if (!enabled || !ctx) return;
  if (ctx.state !== 'running') void ctx.resume();
  try {
    fn();
  } catch {
    // ignorieren
  }
}

export const sounds = {
  /** Kurzer Tick (3-2-1 vor einem Wechsel). */
  tick: () => play(() => tone(880, 0, 0.12)),
  /** Pause vorbei: drei Töne, der letzte höher. */
  restDone: () =>
    play(() => {
      tone(988, 0, 0.16);
      tone(988, 0.22, 0.16);
      tone(1319, 0.44, 0.4);
    }),
  /** Wechsel im Intervall-Timer: zwei Töne aufwärts. */
  phase: () =>
    play(() => {
      tone(660, 0, 0.18);
      tone(990, 0.2, 0.45);
    }),
  /** Ende des Intervall-Trainings. */
  finish: () =>
    play(() => {
      tone(784, 0, 0.2);
      tone(988, 0.22, 0.2);
      tone(1175, 0.44, 0.2);
      tone(1568, 0.66, 0.6);
    }),
  /** Bestleistung. */
  record: () =>
    play(() => {
      tone(1047, 0, 0.12);
      tone(1319, 0.12, 0.12);
      tone(1568, 0.24, 0.12);
      tone(2093, 0.36, 0.35);
    }),
};
