import { formatClock, formatDuration } from '../lib/time';
import type { IntervalConfig, IntervalState } from './model';

/*
 * Intervall-Timer: Aus den Einstellungen wird eine Liste von Abschnitten gebaut
 * (Aufwärmen, Belastung 1, Pause 1, Belastung 2, …, Abwärmen).
 *
 * Der Timer rechnet nur mit Zeitpunkten. Wird die App geschlossen und später wieder geöffnet,
 * springt er rechnerisch an die richtige Stelle ("aufholen"). Strecken-Abschnitte (z. B. 200 m)
 * haben keine feste Dauer: Sie enden, wenn du tippst – dort bleibt der Timer stehen.
 */

export type PhaseKind = 'aufwaermen' | 'belastung' | 'pause' | 'abwaermen';

export interface Phase {
  kind: PhaseKind;
  /** Runde (bei Belastung und Pause), ab 1. */
  round?: number;
  /** Dauer in Sekunden. Fehlt = endet durch Tippen (Strecke). */
  durationSec?: number;
  /** Strecke in Metern (nur Strecken-Belastung). */
  distanceM?: number;
}

export const PHASE_LABELS: Record<PhaseKind, string> = {
  aufwaermen: 'Aufwärmen',
  belastung: 'Belastung',
  pause: 'Pause',
  abwaermen: 'Abwärmen',
};

export const INTERVAL_LIMITS = {
  roundsMin: 1,
  roundsMax: 30,
  /** Sekunden */
  workMin: 5,
  workMax: 60 * 60,
  restMax: 30 * 60,
  warmMax: 60 * 60,
  distanceMin: 50,
  distanceMax: 10000,
};

/** Fertige Vorlagen. Die Werte sind Vorschläge und vor dem Start anpassbar. */
export const BUILTIN_TEMPLATES: { id: string; name: string; description: string; config: IntervalConfig }[] = [
  {
    id: '4x4',
    name: '4×4 Minuten',
    description: '4 Minuten hart (Sprechen fällt schwer), 3 Minuten locker. Ein bekanntes Ausdauer-Intervall.',
    config: { warmupSec: 600, workMode: 'zeit', workSec: 240, workDistanceM: 400, restSec: 180, rounds: 4, cooldownSec: 300 },
  },
  {
    id: '10x200',
    name: '10×200 Meter',
    description: '10-mal 200 Meter zügig, dazwischen 90 Sekunden Pause. Am Ende jeder Strecke tippst du auf „Geschafft“.',
    config: { warmupSec: 600, workMode: 'strecke', workSec: 60, workDistanceM: 200, restSec: 90, rounds: 10, cooldownSec: 300 },
  },
  {
    id: 'tabata',
    name: 'Tabata',
    description: '20 Sekunden Vollgas, 10 Sekunden Pause, 8 Runden. Kurz und sehr hart.',
    config: { warmupSec: 300, workMode: 'zeit', workSec: 20, workDistanceM: 200, restSec: 10, rounds: 8, cooldownSec: 180 },
  },
];

/** Abschnitte aus den Einstellungen bauen. Nach der letzten Belastung gibt es keine Pause. */
export function buildPhases(c: IntervalConfig): Phase[] {
  const phases: Phase[] = [];
  if (c.warmupSec > 0) phases.push({ kind: 'aufwaermen', durationSec: c.warmupSec });
  for (let r = 1; r <= c.rounds; r++) {
    phases.push(
      c.workMode === 'zeit'
        ? { kind: 'belastung', round: r, durationSec: c.workSec }
        : { kind: 'belastung', round: r, distanceM: c.workDistanceM },
    );
    if (c.restSec > 0 && r < c.rounds) phases.push({ kind: 'pause', round: r, durationSec: c.restSec });
  }
  if (c.cooldownSec > 0) phases.push({ kind: 'abwaermen', durationSec: c.cooldownSec });
  return phases;
}

/** Neuer Zustand beim Start. */
export function startState(now: number): IntervalState {
  return { phaseIndex: 0, phaseStartedAt: now };
}

/**
 * Timer "aufholen": Alle zeitbasierten Abschnitte, die bis `now` abgelaufen sind, überspringen.
 * Gibt den neuen Zustand und die Zahl der Wechsel zurück.
 */
export function catchUp(phases: Phase[], state: IntervalState, now: number): { state: IntervalState; changes: number } {
  if (state.pausedAt !== undefined) return { state, changes: 0 };
  let { phaseIndex, phaseStartedAt } = state;
  let changes = 0;
  while (phaseIndex < phases.length) {
    const p = phases[phaseIndex];
    if (p.durationSec === undefined) break; // Strecke: wartet auf Tippen
    const end = phaseStartedAt + p.durationSec * 1000;
    if (now < end) break;
    phaseStartedAt = end;
    phaseIndex++;
    changes++;
  }
  return { state: changes ? { phaseIndex, phaseStartedAt } : state, changes };
}

/** Zum nächsten Abschnitt (Tippen bei Strecke oder "Überspringen"). */
export function nextPhase(state: IntervalState, now: number): IntervalState {
  return state.pausedAt !== undefined
    ? { phaseIndex: state.phaseIndex + 1, phaseStartedAt: now, pausedAt: now }
    : { phaseIndex: state.phaseIndex + 1, phaseStartedAt: now };
}

export function pauseState(state: IntervalState, now: number): IntervalState {
  return state.pausedAt !== undefined ? state : { ...state, pausedAt: now };
}

export function resumeState(state: IntervalState, now: number): IntervalState {
  if (state.pausedAt === undefined) return state;
  return { phaseIndex: state.phaseIndex, phaseStartedAt: state.phaseStartedAt + (now - state.pausedAt) };
}

/** Vergangene Zeit im aktuellen Abschnitt (ms), berücksichtigt Pause. */
export function phaseElapsedMs(state: IntervalState, now: number): number {
  return Math.max(0, (state.pausedAt ?? now) - state.phaseStartedAt);
}

/** Verbleibende Zeit im Abschnitt (ms); undefined bei Strecke. */
export function phaseRemainingMs(phase: Phase | undefined, state: IntervalState, now: number): number | undefined {
  if (!phase || phase.durationSec === undefined) return undefined;
  return Math.max(0, phase.durationSec * 1000 - phaseElapsedMs(state, now));
}

/** Wie viele Belastungen sind abgeschlossen, wenn wir bei `phaseIndex` stehen? */
export function completedRounds(phases: Phase[], phaseIndex: number): number {
  return phases.slice(0, phaseIndex).filter((p) => p.kind === 'belastung').length;
}

/** "Belastung 2 von 4" */
export function phaseTitle(phase: Phase, rounds: number): string {
  if (phase.kind === 'belastung') return `Belastung ${phase.round} von ${rounds}`;
  if (phase.kind === 'pause') return 'Pause';
  return PHASE_LABELS[phase.kind];
}

/** Kurzbeschreibung, z. B. "4 × 4:00 Min., Pause 3:00 Min." */
export function describeConfig(c: IntervalConfig): string {
  const work = c.workMode === 'strecke' ? `${c.workDistanceM} m` : c.workSec < 60 ? `${c.workSec} Sek.` : `${formatClock(c.workSec)} Min.`;
  const parts = [`${c.rounds} × ${work}`];
  if (c.restSec > 0) parts.push(`Pause ${c.restSec < 60 ? `${c.restSec} Sek.` : `${formatClock(c.restSec)} Min.`}`);
  return parts.join(', ');
}

/** Aufwärmen/Abwärmen als Text. */
export function describeWarmCool(c: IntervalConfig): string {
  const parts: string[] = [];
  if (c.warmupSec > 0) parts.push(`${formatDuration(c.warmupSec)} Aufwärmen`);
  if (c.cooldownSec > 0) parts.push(`${formatDuration(c.cooldownSec)} Abwärmen`);
  return parts.join(', ');
}

/** Gesamtdauer, falls rein zeitbasiert (sonst undefined). */
export function totalDurationSec(c: IntervalConfig): number | undefined {
  if (c.workMode === 'strecke') return undefined;
  return c.warmupSec + c.rounds * c.workSec + Math.max(0, c.rounds - 1) * c.restSec + c.cooldownSec;
}

/** Prüft die Einstellungen und gibt Fehlertexte zurück. */
export function validateConfig(c: IntervalConfig): Partial<Record<keyof IntervalConfig, string>> {
  const e: Partial<Record<keyof IntervalConfig, string>> = {};
  const L = INTERVAL_LIMITS;
  const bad = (v: number) => !Number.isFinite(v);
  if (bad(c.rounds) || c.rounds < L.roundsMin || c.rounds > L.roundsMax) e.rounds = `Bitte ${L.roundsMin} bis ${L.roundsMax} Runden.`;
  if (c.workMode === 'zeit' && (bad(c.workSec) || c.workSec < L.workMin || c.workSec > L.workMax))
    e.workSec = 'Bitte eine Zeit zwischen 0:05 und 60:00 eingeben.';
  if (c.workMode === 'strecke' && (bad(c.workDistanceM) || c.workDistanceM < L.distanceMin || c.workDistanceM > L.distanceMax))
    e.workDistanceM = `Bitte ${L.distanceMin} bis ${L.distanceMax} Meter.`;
  if (bad(c.restSec) || c.restSec < 0 || c.restSec > L.restMax) e.restSec = 'Bitte eine Pause bis 30:00 eingeben (0 = keine).';
  if (bad(c.warmupSec) || c.warmupSec < 0 || c.warmupSec > L.warmMax) e.warmupSec = 'Bitte 0 bis 60 Minuten.';
  if (bad(c.cooldownSec) || c.cooldownSec < 0 || c.cooldownSec > L.warmMax) e.cooldownSec = 'Bitte 0 bis 60 Minuten.';
  return e;
}
