import type { Experience, FixedSession, GoalId, ProfileData, Weekday } from '../profile/model';
import { EQUIPMENT, findExercise, hasExercise, isBodyweight, type Equipment, type Exercise, type Muscle } from '../training/exercises';
import { BUILTIN_TEMPLATES } from '../training/intervals';
import type { IntervalConfig } from '../training/model';
import type { PlannedExercise, PlannedKind, PlannedSession, Plan, SplitId, StrengthFocus } from './model';
import { NOT_FOR_BEGINNERS, REGION_BY_ID, SLOTS, templatesFor, type SessionTemplate } from './slots';
import type { WhyId } from './why';

/*
 * Das Regelwerk: baut aus den Profil-Angaben einen Wochenplan.
 *
 * Schritte:
 * 1. Wie viele Kraft- und wie viele Ausdauer-Einheiten? (nach Hauptziel)
 * 2. Welche Aufteilung? (Ganzkörper, Oberkörper/Unterkörper, Drücken/Ziehen/Beine)
 * 3. Welche Übungen, Sätze, Wiederholungen, Reserve (RIR) und Pausen? (nach Erfahrung, Ort, Zeit, Beschwerden)
 * 4. Welche Tage? (feste Termine, Wunsch-Tage, Erholung)
 *
 * Die Begründungen stehen in why.ts, die Quellen in sources.ts und QUELLEN.md.
 * Alles hier ist reine Rechnung ohne Datenbank – dadurch gut testbar.
 */

export interface BuildOptions {
  profileId: string;
  /** Block-Nummer (1 = erster Plan). */
  cycle: number;
  /** Zusätzliche Sätze bei Grundübungen (0–2). */
  volumeStep: number;
  /** Montag der ersten Woche, 'JJJJ-MM-TT'. */
  startDate: string;
  now: number;
  /** Für Tests: feste IDs. */
  idFactory?: () => string;
}

/* ---------- 1. Verteilung Kraft / Ausdauer ---------- */

export interface Mix {
  strength: number;
  /** Lockere Läufe */
  runs: number;
  /** Harte Intervall-Einheiten */
  intervals: number;
  /** Grund, warum ein Intervall durch einen Lauf ersetzt wurde. */
  intervalNote?: WhyId;
}

/** Wie viele Ausdauer-Einheiten (Lauf + Intervall) je Hauptziel und Anzahl Einheiten. */
export function enduranceCount(goal: GoalId, goals: GoalId[], n: number, hasFixedSport = false): number {
  switch (goal) {
    case 'muskelaufbau':
      if (goals.includes('ausdauer') && n >= 3) return 1;
      if (goals.includes('abnehmen') && n >= 4) return 1;
      return 0;
    case 'abnehmen':
      // Kraft bleibt der Kern: 2 Kraft-Einheiten bei 2–3, sonst 3 (bei 6: 4).
      return n - (n <= 3 ? 2 : n === 6 ? 4 : 3);
    case 'ausdauer':
      return { 2: 1, 3: 2, 4: 2, 5: 3, 6: 4 }[n] ?? Math.ceil(n / 2);
    default:
      // fitness: ausgewogen. Bei nur 2 Einheiten und festem Sporttermin: beide Kraft (WHO: Kraft an 2 Tagen).
      if (n === 2 && hasFixedSport) return 0;
      return { 2: 1, 3: 1, 4: 2, 5: 2, 6: 3 }[n] ?? Math.floor(n / 2);
  }
}

export function sessionMix(data: ProfileData, cycle: number): Mix {
  const n = clamp(Math.round(data.sessionsPerWeek || 3), 1, 7);
  const goal = data.primaryGoal ?? data.goals[0] ?? 'fitness';
  const endurance = clamp(enduranceCount(goal, data.goals, n, data.fixedSessions.length > 0), 0, n);
  const strength = n - endurance;
  let intervals = endurance >= 2 ? 1 : 0;
  let intervalNote: WhyId | undefined;
  if (intervals > 0 && data.limitations.includes('herz_kreislauf')) {
    intervals = 0;
    intervalNote = 'noIntervalsHeart';
  } else if (intervals > 0 && cycle === 1 && (data.experience ?? 'anfaenger') !== 'fortgeschritten') {
    intervals = 0;
    intervalNote = 'intervalsLater';
  }
  return { strength, runs: endurance - intervals, intervals, intervalNote };
}

export function splitFor(strength: number): SplitId {
  if (strength === 0) return 'keine';
  if (strength <= 3) return 'gk';
  if (strength <= 5) return 'okuk';
  return 'ppl';
}

const SPLIT_WHY: Record<SplitId, WhyId | null> = { gk: 'splitGk', okuk: 'splitOkUk', ppl: 'splitPpl', keine: null };

/* ---------- 3. Übungen und Ziele ---------- */

/** Welche Geräte gibt es? Nur draußen = nur Körpergewicht. Nichts gewählt = Studio. */
export function availableEquipment(data: ProfileData): Set<Equipment> {
  if (data.locations.length > 0 && !data.locations.includes('studio')) return new Set<Equipment>(['koerper']);
  return new Set(EQUIPMENT.map((e) => e.id));
}

/** Übung für einen Slot wählen: passend zu Geräten, Erfahrung und Beschwerden; ohne Doppelte. */
export function pickExercise(
  slotId: string,
  variant: number,
  data: ProfileData,
  used: Set<string>,
): Exercise | undefined {
  const slot = SLOTS[slotId];
  const equipment = availableEquipment(data);
  let list = slot.candidates.map((id) => findExercise(id)).filter((e) => equipment.has(e.equipment));
  if ((data.experience ?? 'anfaenger') === 'anfaenger') {
    const easier = list.filter((e) => !NOT_FOR_BEGINNERS.includes(e.id));
    if (easier.length > 0) list = easier;
  }
  // Übungen, die einen Bereich mit Beschwerden belasten, möglichst vermeiden.
  const gentle = list.filter((e) => !e.stresses.some((a) => data.limitations.includes(a)));
  if (gentle.length > 0) list = gentle;
  const free = list.filter((e) => !used.has(e.id));
  if (free.length === 0) return undefined;
  // Variante: andere Übung für Einheit B/C, falls vorhanden.
  const preferred = list[variant % list.length];
  return free.includes(preferred) ? preferred : free[0];
}

export interface Targets {
  repMin: number;
  repMax: number;
  rirMin: number;
  rirMax: number;
  restSec: number;
}

const LOWER_BODY: Muscle[] = ['beine_vorne', 'beine_hinten', 'po', 'waden'];

/** Wiederholungen, Reserve und Pause für eine Übung. */
export function targetsFor(
  exercise: Exercise,
  experience: Experience,
  cycle: number,
  sessionMinutes: number,
  heavy: boolean,
): Targets {
  let repMin: number;
  let repMax: number;
  if (exercise.unit === 'sek') {
    [repMin, repMax] = experience === 'anfaenger' ? [20, 30] : [30, 45];
  } else if (isBodyweight(exercise)) {
    [repMin, repMax] = exercise.compound ? (LOWER_BODY.includes(exercise.muscle) ? [12, 20] : [6, 15]) : [10, 15];
  } else if (exercise.compound) {
    [repMin, repMax] = heavy && experience === 'fortgeschritten' ? [6, 10] : [8, 12];
  } else {
    [repMin, repMax] = [10, 15];
  }
  const careful = experience === 'anfaenger' || (experience === 'wiedereinsteiger' && cycle === 1);
  let [rirMin, rirMax] = careful ? [2, 3] : [1, 2];
  // Kleine Übungen (z. B. Curls) dürfen näher an die Grenze: eine Wiederholung weniger Reserve.
  // Ausnahme: echte Anfänger lernen erst, die Reserve einzuschätzen.
  if (!exercise.compound && exercise.unit === 'wdh' && experience !== 'anfaenger') {
    rirMin -= 1;
    rirMax -= 1;
  }
  const short = sessionMinutes <= 30;
  const restSec = exercise.compound ? (short ? 90 : 120) : short ? 60 : 90;
  return { repMin, repMax, rirMin, rirMax, restSec };
}

/** Sätze pro Übung. */
export function setsFor(
  exercise: Exercise,
  experience: Experience,
  strengthSessions: number,
  sessionMinutes: number,
  volumeStep: number,
  rank: number,
): number {
  if (exercise.muscle === 'rumpf') return 2;
  if (exercise.compound) {
    let base =
      experience === 'anfaenger'
        ? strengthSessions >= 3 && sessionMinutes < 60
          ? 2
          : 3
        : experience === 'fortgeschritten' && strengthSessions <= 2
          ? 4
          : 3;
    // Mehr Sätze nur bei den ersten beiden Grundübungen der Einheit.
    if (rank < 2) base += volumeStep;
    return Math.min(5, base);
  }
  return experience === 'fortgeschritten' ? 3 : 2;
}

/** Geschätzte Dauer einer Übung in Sekunden (Satz ca. 45 s, dazu Pausen und Umbau). */
export function exerciseSeconds(sets: number, restSec: number): number {
  return sets * 45 + Math.max(0, sets - 1) * restSec + 60;
}

/** Aufwärmen am Anfang jeder Kraft-Einheit (Sekunden). */
export const WARMUP_SEC = 5 * 60;

/** Kraft-Einheit aus einer Vorlage bauen, passend zur verfügbaren Zeit. */
export function buildStrengthExercises(
  template: SessionTemplate,
  data: ProfileData,
  strengthSessions: number,
  cycle: number,
  volumeStep: number,
  newId: () => string,
): PlannedExercise[] {
  const experience = data.experience ?? 'anfaenger';
  const minutes = data.sessionMinutes || 60;
  const budget = minutes * 60 - WARMUP_SEC;
  const used = new Set<string>();
  const result: PlannedExercise[] = [];
  let time = 0;
  let compoundRank = 0;
  for (const [slotId, variant] of template.slots) {
    const exercise = pickExercise(slotId, variant, data, used);
    if (!exercise) continue;
    const heavy = exercise.compound && compoundRank < 2;
    const t = targetsFor(exercise, experience, cycle, minutes, heavy);
    let sets = setsFor(exercise, experience, strengthSessions, minutes, volumeStep, exercise.compound ? compoundRank : 9);
    // Passt die Übung nicht mehr in die Zeit? Erst mit weniger Sätzen versuchen, sonst weglassen.
    while (sets > 2 && time + exerciseSeconds(sets, t.restSec) > budget) sets--;
    const need = exerciseSeconds(sets, t.restSec);
    if (time + need > budget && result.length >= 3) continue;
    time += need;
    used.add(exercise.id);
    if (exercise.compound) compoundRank++;
    result.push({ id: newId(), slot: slotId, exerciseId: exercise.id, sets, ...t });
  }
  return result;
}

/** Geschätzte Dauer einer Kraft-Einheit in Minuten (inkl. Aufwärmen). */
export function estimateMinutes(exercises: PlannedExercise[]): number {
  const sec = WARMUP_SEC + exercises.reduce((n, e) => n + exerciseSeconds(e.sets, e.restSec), 0);
  return Math.round(sec / 60 / 5) * 5;
}

/* ---------- Ausdauer ---------- */

/** Dauer eines lockeren Laufs in Minuten. +5 Minuten pro Steigerungsstufe (nur nach einem regelmäßigen Block, siehe renewPlan). */
export function runMinutes(experience: Experience, step: number, sessionMinutes: number, long: boolean): number {
  const base = { anfaenger: 20, wiedereinsteiger: 25, fortgeschritten: 30 }[experience];
  const minutes = base + 5 * step + (long ? 15 : 0);
  return clamp(minutes, 15, Math.max(15, sessionMinutes));
}

/** 4×4-Intervalle, passend zur verfügbaren Zeit. */
export function intervalFor(experience: Experience, sessionMinutes: number): { name: string; config: IntervalConfig } {
  const base = BUILTIN_TEMPLATES.find((t) => t.id === '4x4')!.config;
  const config: IntervalConfig = { ...base, rounds: experience === 'fortgeschritten' ? 4 : 3 };
  const total = (c: IntervalConfig) => c.warmupSec + c.rounds * c.workSec + (c.rounds - 1) * c.restSec + c.cooldownSec;
  const budget = sessionMinutes * 60;
  if (total(config) > budget) {
    config.warmupSec = 8 * 60;
    config.cooldownSec = 3 * 60;
  }
  while (total(config) > budget && config.rounds > 2) config.rounds--;
  return { name: `Intervalle ${config.rounds}×4`, config };
}

/* ---------- 4. Wochentage ---------- */

export interface DraftSession {
  kind: PlannedKind;
  label: string;
  focus?: StrengthFocus;
  /** Reihenfolge der Kraft-Einheiten (A vor B vor C). */
  order?: number;
}

const LEG_FOCUS: StrengthFocus[] = ['ganzkoerper', 'unterkoerper', 'beine'];

function isLegHeavy(s: DraftSession): boolean {
  return s.kind === 'kraft' && LEG_FOCUS.includes(s.focus!);
}

function isHard(s: DraftSession): boolean {
  return isLegHeavy(s) || s.kind === 'intervall';
}

function overlaps(a: DraftSession, b: DraftSession): boolean {
  if (a.kind !== 'kraft' || b.kind !== 'kraft') return false;
  if (a.focus === 'ganzkoerper' || b.focus === 'ganzkoerper') return true;
  return a.focus === b.focus;
}

/** Bewertet eine Verteilung (kleiner = besser). `days[i]` = Wochentag von Einheit i. */
export function scorePlacement(
  sessions: DraftSession[],
  days: Weekday[],
  fixed: FixedSession[],
  preferred: Weekday[],
): number {
  let score = 0;
  const byDay: (DraftSession | undefined)[] = Array(7).fill(undefined);
  sessions.forEach((s, i) => (byDay[days[i]] = s));
  const fixedOn = (d: number) => fixed.filter((f) => f.weekday === ((d + 7) % 7));
  const at = (d: number) => byDay[(d + 7) % 7];

  for (let d = 0; d < 7; d++) {
    const s = byDay[d];
    if (!s) continue;
    const fixedToday = fixedOn(d);
    if (fixedToday.length > 0) score += 12;
    // Nicht am selben Tag wie Padel/Fußball schwer trainieren.
    if (isHard(s)) for (const f of fixedToday) if (f.sport !== 'andere') score += 10;
    if (preferred.length > 0 && !preferred.includes(d as Weekday)) score += 3;
    if (isHard(s)) {
      // Am Tag vor Padel/Fußball frisch sein.
      for (const f of fixedOn(d + 1)) score += f.sport === 'andere' ? 2 : 8;
      // Nach einem Fußballspiel braucht der Körper Erholung.
      for (const f of fixedOn(d - 1)) score += f.sport === 'fussball' ? 3 : 1;
    }
    const next = at(d + 1);
    if (next) {
      score += 1; // Einheiten lieber verteilen
      if (overlaps(s, next)) score += 10;
      if ((s.kind === 'intervall' && isLegHeavy(next)) || (isLegHeavy(s) && next.kind === 'intervall')) score += 3;
    }
  }
  // Nicht mehr als 3 Trainingstage am Stück (Woche wiederholt sich: Sonntag -> Montag).
  const busy = (d: number) => !!at(d) || fixedOn(d).length > 0;
  if ([0, 1, 2, 3, 4, 5, 6].some((d) => !busy(d))) {
    for (let start = 0; start < 7; start++) {
      if (busy(start - 1) || !busy(start)) continue;
      let len = 0;
      while (len < 7 && busy(start + len)) len++;
      if (len > 3) score += 5 * (len - 3);
    }
  }
  return score;
}

function* combinations(n: number, k: number, start = 0, prefix: number[] = []): Generator<number[]> {
  if (prefix.length === k) {
    yield prefix;
    return;
  }
  for (let i = start; i < n; i++) yield* combinations(n, k, i + 1, [...prefix, i]);
}

function* permutations<T>(items: T[]): Generator<T[]> {
  if (items.length <= 1) {
    yield items;
    return;
  }
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const p of permutations(rest)) yield [items[i], ...p];
  }
}

/** Beste Verteilung der Einheiten auf die Wochentage (probiert alle Möglichkeiten durch). */
export function placeSessions(sessions: DraftSession[], fixed: FixedSession[], preferred: Weekday[]): Weekday[] {
  const n = Math.min(sessions.length, 7);
  let best: { score: number; days: Weekday[] } | null = null;
  const indexes = sessions.map((_, i) => i);
  for (const combo of combinations(7, n)) {
    for (const order of permutations(indexes)) {
      // Kraft-Einheiten in ihrer Reihenfolge (A vor B vor C) lassen.
      const strengthOrder = order.filter((i) => sessions[i].order !== undefined).map((i) => sessions[i].order!);
      if (strengthOrder.some((o, j) => j > 0 && o < strengthOrder[j - 1])) continue;
      const days: Weekday[] = Array(n);
      order.forEach((sessionIndex, j) => (days[sessionIndex] = combo[j] as Weekday));
      const score = scorePlacement(sessions, days, fixed, preferred);
      if (!best || score < best.score) best = { score, days };
    }
  }
  return best?.days ?? [];
}

/* ---------- Alles zusammen ---------- */

/** Die Profil-Angaben, aus denen der Plan entsteht (zum Erkennen von Änderungen). */
export function planBasis(data: ProfileData): string {
  return JSON.stringify({
    experience: data.experience ?? null,
    primaryGoal: data.primaryGoal ?? null,
    goals: [...data.goals].sort(),
    sessionsPerWeek: data.sessionsPerWeek,
    sessionMinutes: data.sessionMinutes,
    preferredDays: [...data.preferredDays].sort(),
    locations: [...data.locations].sort(),
    fixed: data.fixedSessions.map((f) => `${f.sport}:${f.weekday}`).sort(),
    limitations: [...data.limitations].sort(),
  });
}

/** Fertig gebaute Kraft-Einheit (noch ohne Wochentag). */
export interface StrengthDraft {
  label: string;
  focus: StrengthFocus;
  exercises: PlannedExercise[];
  why: WhyId[];
}

/**
 * Plan zusammensetzen: Kraft-Einheiten (schon gebaut) + Ausdauer nach Hauptziel, dann Wochentage.
 * Wird vom Vorlagen-Plan (buildPlan) und vom Schwerpunkt-Plan (focus.ts) genutzt.
 */
export function assemblePlan(
  data: ProfileData,
  opts: BuildOptions,
  strength: StrengthDraft[],
  split: SplitId,
  head: WhyId[],
  extra: Partial<Plan> = {},
): Plan {
  const newId = opts.idFactory ?? (() => crypto.randomUUID());
  const experience = data.experience ?? 'anfaenger';
  const goal = data.primaryGoal ?? data.goals[0] ?? 'fitness';
  const minutes = data.sessionMinutes || 60;
  const mix = sessionMix(data, opts.cycle);

  // Entwürfe: erst Kraft, dann Intervall, dann Läufe.
  const drafts: (DraftSession & { strength?: StrengthDraft; long?: boolean })[] = strength.map((t, i) => ({
    kind: 'kraft',
    label: t.label,
    focus: t.focus,
    order: i,
    strength: t,
  }));
  for (let i = 0; i < mix.intervals; i++) drafts.push({ kind: 'intervall', label: 'Intervalle' });
  for (let i = 0; i < mix.runs; i++) {
    const long = mix.runs >= 2 && i === mix.runs - 1;
    drafts.push({ kind: 'lauf', label: long ? 'Längerer Lauf' : 'Lockerer Lauf', long });
  }

  const days = placeSessions(drafts, data.fixedSessions, data.preferredDays);
  const hasStrength = strength.length > 0;

  const sessions: PlannedSession[] = drafts.map((d, i) => {
    const base = { id: newId(), weekday: days[i], kind: d.kind, label: d.label, exercises: [] as PlannedExercise[] };
    if (d.kind === 'kraft') return { ...base, focus: d.focus, exercises: d.strength!.exercises, why: d.strength!.why };
    if (d.kind === 'intervall') {
      const interval = intervalFor(experience, minutes);
      return { ...base, label: interval.name, interval, why: ['intervals', 'concurrent'] as WhyId[] };
    }
    const why: WhyId[] = d.long ? ['longRun', 'easyRun'] : ['easyRun'];
    // Der erste Lauf erklärt, warum (noch) keine Intervalle geplant sind.
    if (mix.intervalNote && drafts.findIndex((x) => x.kind === 'lauf') === i) why.push(mix.intervalNote);
    if (hasStrength) why.push('concurrent');
    return { ...base, run: { minutes: runMinutes(experience, opts.volumeStep, minutes, !!d.long), long: d.long || undefined }, why };
  });
  sessions.sort((a, b) => a.weekday - b.weekday);

  const why: WhyId[] = [...head];
  why.push('mixGoal');
  if (goal === 'abnehmen') why.push('fatLoss');
  if (hasStrength && mix.runs + mix.intervals > 0) why.push('concurrent');
  if (data.fixedSessions.length > 0) why.push('fixedSport');
  why.push('placement', 'consistency', 'who', 'review');

  return {
    id: newId(),
    profileId: opts.profileId,
    createdAt: opts.now,
    updatedAt: opts.now,
    startDate: opts.startDate,
    cycle: opts.cycle,
    volumeStep: opts.volumeStep,
    split,
    sessions,
    why,
    basis: planBasis(data),
    status: 'aktiv',
    ...extra,
  };
}

/** Plan nach festen Vorlagen (Ganzkörper, Oberkörper/Unterkörper, Drücken/Ziehen/Beine). */
export function buildPlan(data: ProfileData, opts: BuildOptions): Plan {
  const newId = opts.idFactory ?? (() => crypto.randomUUID());
  const mix = sessionMix(data, opts.cycle);
  const split = splitFor(mix.strength);
  const strengthWhy: WhyId[] = [mix.strength === 1 ? 'splitGk1' : SPLIT_WHY[split]!, 'exerciseChoice', 'volume'].filter(Boolean) as WhyId[];
  const strength: StrengthDraft[] = templatesFor(mix.strength).map((t) => ({
    label: t.name,
    focus: t.focus,
    exercises: buildStrengthExercises(t, data, mix.strength, opts.cycle, opts.volumeStep, newId),
    why: strengthWhy,
  }));
  const head: WhyId[] = mix.strength === 1 ? ['splitGk1'] : SPLIT_WHY[split] ? [SPLIT_WHY[split]!] : [];
  return assemblePlan(data, { ...opts, idFactory: newId }, strength, split, head);
}

/* ---------- Auswertung ---------- */

/** Sätze pro Muskel und Woche: direkt = 1, mithelfend = 0,5 (wie bei Pelland u. a. 2025). */
export function weeklySets(plan: Pick<Plan, 'sessions'>, exerciseOf: (id: string) => Exercise = (id) => findExercise(id)): Map<Muscle, number> {
  const sets = new Map<Muscle, number>();
  const add = (m: Muscle, n: number) => sets.set(m, (sets.get(m) ?? 0) + n);
  for (const s of plan.sessions) {
    for (const e of s.exercises) {
      const ex = exerciseOf(e.exerciseId);
      add(ex.muscle, e.sets);
      for (const m of ex.secondary ?? []) add(m, e.sets / 2);
    }
  }
  return sets;
}

/** Ziele für eine getauschte Übung neu berechnen (Sätze bleiben). */
export function retarget(planned: PlannedExercise, exercise: Exercise, data: ProfileData, cycle: number, rank: number): PlannedExercise {
  const t = targetsFor(exercise, data.experience ?? 'anfaenger', cycle, data.sessionMinutes || 60, exercise.compound && rank < 2);
  return { ...planned, exerciseId: exercise.id, ...t };
}

/** Tausch-Vorschläge: erst gleiche Bewegung, dann gleiche Muskelgruppe. Nur passende Geräte. */
export function swapOptions(planned: PlannedExercise, data: ProfileData, all: Exercise[]): Exercise[] {
  const current = findExercise(planned.exerciseId, all);
  const equipment = availableEquipment(data);
  const region = REGION_BY_ID.get(planned.slot);
  const slot = region ? { muscle: region.muscle, candidates: region.options.map((o) => o.exerciseId) } : SLOTS[planned.slot];
  const fits = (e: Exercise) => e.id !== current.id && equipment.has(e.equipment);
  const bySlot = (slot?.candidates ?? []).filter((id) => hasExercise(id, all)).map((id) => findExercise(id, all)).filter(fits);
  const byMuscle = all.filter((e) => fits(e) && e.muscle === (slot?.muscle ?? current.muscle) && !bySlot.includes(e));
  return [...bySlot, ...byMuscle];
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
