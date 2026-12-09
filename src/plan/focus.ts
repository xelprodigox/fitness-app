import type { Experience, LimitationArea, ProfileData } from '../profile/model';
import { findExercise, hasExercise, type Exercise, type Muscle } from '../training/exercises';
import {
  assemblePlan,
  availableEquipment,
  exerciseSeconds,
  sessionMix,
  targetsFor,
  WARMUP_SEC,
  type BuildOptions,
  type StrengthDraft,
} from './engine';
import type { PlannedExercise, Plan, SplitId, StrengthFocus } from './model';
import { BALANCED, NOT_FOR_BEGINNERS, PRESETS, REGIONS, type Family, type Focus, type FocusGroup, type FocusLevel, type Region } from './slots';
import type { WhyId } from './why';

/*
 * Schwerpunkt-Pläne (ab Version 1.2).
 *
 * Du wählst je Muskelgruppe "Erhalten", "Normal" oder "Schwerpunkt" und je Bereich (z. B. obere Brust)
 * deine Übung. Daraus rechnet die App:
 * 1. Sätze pro Woche je Bereich (Schwerpunkt mehr, Erhalten etwa ein Drittel) – siehe REGIONS in slots.ts.
 * 2. Arme: Rudern und Drücken zählen halb mit, der Rest kommt direkt dazu.
 * 3. Die Sätze werden auf mindestens 2 Tage verteilt (bei Erhalten 1), höchstens etwa 10 pro Muskel und Einheit.
 * 4. Passt eine Einheit nicht in deine Zeit, kürzt die App zuerst bei "Erhalten", dann bei kleinen Übungen.
 * Begründungen: why.ts, Quellen: sources.ts und QUELLEN.md.
 */

/** Höchstens so viele Sätze pro Muskel und Einheit (direkt 1, mithelfend 0,5). */
export const PER_SESSION_CAP = 10;

/** Sätze pro Woche für Bizeps und Trizeps (inkl. halb gezählter Sätze aus Rudern und Drücken). */
export const ARM_TARGET: Record<FocusLevel, number> = { erhalten: 4, normal: 10, schwerpunkt: 16 };

/** Anfänger etwas weniger, Fortgeschrittene etwas mehr Sätze. */
const SCALE: Record<Experience, number> = { anfaenger: 0.8, wiedereinsteiger: 1, fortgeschritten: 1.2 };

const LEVEL_RANK: Record<FocusLevel, number> = { schwerpunkt: 0, normal: 1, erhalten: 2 };

export function scaledSets(base: number, experience: Experience): number {
  if (base <= 0) return 0;
  return Math.max(2, Math.round(base * SCALE[experience]));
}

/** Schwerpunkt aus einem gespeicherten Plan (fehlende Gruppen = normal). */
export function focusOf(plan: Pick<Plan, 'focus'> | undefined): Focus {
  return { ...BALANCED, ...(plan?.focus ?? {}) };
}

/** Passender Name für eine Auswahl: Name des Vorschlags oder "Eigener Plan". */
export function focusName(focus: Focus): string {
  const preset = PRESETS.find((p) => (Object.keys(p.focus) as FocusGroup[]).every((g) => p.focus[g] === focus[g]));
  return preset?.label ?? 'Eigener Plan';
}

/* ---------- Übungen je Bereich ---------- */

export interface RegionChoice {
  exercise: Exercise;
  note?: string;
  why?: WhyId;
  /** Erste passende Übung: die Empfehlung der App. */
  recommended: boolean;
  /** Belastet Bereiche, bei denen du Beschwerden angegeben hast. */
  warn: LimitationArea[];
  /** Für Anfänger meist zu schwer. */
  hard: boolean;
}

/** Übungen zur Auswahl für einen Bereich (nur passende Geräte), Empfehlung zuerst markiert. */
export function regionChoices(region: Region, data: ProfileData, custom: Exercise[] = []): RegionChoice[] {
  const equipment = availableEquipment(data);
  const beginner = (data.experience ?? 'anfaenger') === 'anfaenger';
  const list = region.options
    .filter((o) => hasExercise(o.exerciseId, custom))
    .map((o) => {
      const exercise = findExercise(o.exerciseId, custom);
      return {
        exercise,
        note: o.note,
        why: o.why,
        recommended: false,
        warn: exercise.stresses.filter((a) => data.limitations.includes(a)),
        hard: beginner && NOT_FOR_BEGINNERS.includes(exercise.id),
      };
    })
    .filter((c) => equipment.has(c.exercise.equipment));
  // Empfehlung: nicht zu schwer und mit möglichst wenig belasteten Problem-Bereichen (bei Gleichstand die erste).
  const pool = list.some((c) => !c.hard) ? list.filter((c) => !c.hard) : list;
  const best = pool.reduce<RegionChoice | undefined>((a, c) => (!a || c.warn.length < a.warn.length ? c : a), undefined);
  if (best) best.recommended = true;
  return list;
}

/** Übung für einen Bereich: deine Wahl, sonst die Empfehlung. Ohne Doppelte im Plan. */
export function exerciseForRegion(
  region: Region,
  data: ProfileData,
  choices: Record<string, string>,
  used: Set<string>,
  custom: Exercise[] = [],
): RegionChoice | undefined {
  const list = regionChoices(region, data, custom).filter((c) => !used.has(c.exercise.id));
  const chosen = list.find((c) => c.exercise.id === choices[region.id]);
  if (chosen) return chosen;
  if (list.some((c) => c.recommended)) return list.find((c) => c.recommended);
  // Empfehlung schon vergeben: die nächstbeste freie Übung.
  const pool = list.some((c) => !c.hard) ? list.filter((c) => !c.hard) : list;
  return pool.reduce<RegionChoice | undefined>((a, c) => (!a || c.warn.length < a.warn.length ? c : a), undefined);
}

/* ---------- Sätze pro Woche ---------- */

export interface RegionDose {
  region: Region;
  level: FocusLevel;
  choice: RegionChoice;
  /** Sätze pro Woche (direkt). */
  sets: number;
}

/** Bereiche im Plan mit Übung und Sätzen pro Woche. */
export function regionDoses(focus: Focus, data: ProfileData, choices: Record<string, string> = {}, custom: Exercise[] = []): RegionDose[] {
  const experience = data.experience ?? 'anfaenger';
  const used = new Set<string>();
  const doses: RegionDose[] = [];

  // 1. Alles außer Armen: feste Sätze je Stufe.
  for (const region of REGIONS) {
    if (!region.sets) continue;
    const level = focus[region.group];
    const sets = scaledSets(region.sets[level], experience);
    if (sets === 0) continue;
    const choice = exerciseForRegion(region, data, choices, used, custom);
    if (!choice) continue;
    used.add(choice.exercise.id);
    doses.push({ region, level, choice, sets });
  }

  // 2. Arme: Rudern und Drücken zählen halb mit, der Rest kommt direkt dazu.
  const level = focus.arme;
  for (const muscle of ['bizeps', 'trizeps'] as const) {
    const indirect = doses.reduce((n, d) => n + (d.choice.exercise.secondary?.includes(muscle) ? d.sets / 2 : 0), 0);
    const needed = scaledSets(ARM_TARGET[level], experience) - indirect;
    for (const region of REGIONS.filter((r) => r.share && r.muscle === muscle)) {
      const share = region.share![level];
      if (share <= 0) continue;
      // Bei Schwerpunkt immer direkt trainieren, sonst nur, wenn wirklich etwas fehlt.
      if (level !== 'schwerpunkt' && needed < 1.5) continue;
      const sets = Math.max(2, Math.round(Math.max(needed, 0) * share));
      const choice = exerciseForRegion(region, data, choices, used, custom);
      if (!choice) continue;
      used.add(choice.exercise.id);
      doses.push({ region, level, choice, sets });
    }
  }
  return doses;
}

/** Sätze pro Woche je Muskel: direkt 1, mithelfend 0,5. */
export function muscleTotals(doses: Pick<RegionDose, 'choice' | 'sets'>[]): Map<Muscle, number> {
  const totals = new Map<Muscle, number>();
  const add = (m: Muscle, n: number) => totals.set(m, (totals.get(m) ?? 0) + n);
  for (const d of doses) {
    add(d.choice.exercise.muscle, d.sets);
    for (const m of d.choice.exercise.secondary ?? []) add(m, d.sets / 2);
  }
  return totals;
}

/* ---------- Tage ---------- */

export type DayType = 'gk' | 'ok' | 'uk' | 'push' | 'pull' | 'beine';

const ACCEPTS: Record<DayType, Family[]> = {
  gk: ['push', 'pull', 'legs', 'core'],
  ok: ['push', 'pull', 'core'],
  uk: ['legs', 'core'],
  push: ['push', 'core'],
  pull: ['pull', 'core'],
  beine: ['legs', 'core'],
};

const DAY_FOCUS: Record<DayType, StrengthFocus> = {
  gk: 'ganzkoerper',
  ok: 'oberkoerper',
  uk: 'unterkoerper',
  push: 'druecken',
  pull: 'ziehen',
  beine: 'beine',
};

export const DAY_LABEL: Record<DayType, string> = {
  gk: 'Ganzkörper',
  ok: 'Oberkörper',
  uk: 'Unterkörper',
  push: 'Drücken',
  pull: 'Ziehen',
  beine: 'Beine',
};

const UPPER: FocusGroup[] = ['brust', 'ruecken', 'schultern', 'arme'];

/**
 * Art der Kraft-Tage je Anzahl. Werden die Beine nur erhalten, gibt es statt reiner Bein-Tage
 * Ganzkörper-Tage (sonst wären sie fast leer).
 */
export function dayPattern(n: number, focus: Focus): DayType[] {
  const legsLight = focus.beine === 'erhalten';
  const upperLight = UPPER.every((g) => focus[g] === 'erhalten');
  if (n <= 0) return [];
  if (n <= 3) return Array<DayType>(n).fill('gk');
  if (n === 4) return legsLight ? ['ok', 'gk', 'ok', 'gk'] : upperLight ? ['gk', 'uk', 'gk', 'uk'] : ['ok', 'uk', 'ok', 'uk'];
  if (n === 5) return legsLight ? ['ok', 'gk', 'ok', 'gk', 'ok'] : upperLight ? ['gk', 'uk', 'gk', 'uk', 'gk'] : ['ok', 'uk', 'gk', 'ok', 'uk'];
  return legsLight ? ['push', 'pull', 'gk', 'push', 'pull', 'gk'] : ['push', 'pull', 'beine', 'push', 'pull', 'beine'];
}

function splitId(pattern: DayType[]): SplitId {
  if (pattern.length === 0) return 'keine';
  if (pattern.every((d) => d === 'gk')) return 'gk';
  if (pattern.includes('push')) return 'ppl';
  return 'okuk';
}

/** "Ganzkörper A", "Oberkörper B" … (ohne Buchstaben, wenn es die Art nur einmal gibt). */
export function dayLabels(pattern: DayType[]): string[] {
  const seen = new Map<DayType, number>();
  return pattern.map((d) => {
    const total = pattern.filter((x) => x === d).length;
    const i = seen.get(d) ?? 0;
    seen.set(d, i + 1);
    return total > 1 ? `${DAY_LABEL[d]} ${String.fromCharCode(65 + i)}` : DAY_LABEL[d];
  });
}

/* ---------- Verteilen ---------- */

interface Item {
  dose: RegionDose;
  sets: number;
}

interface Day {
  type: DayType;
  items: Item[];
  load: Map<Muscle, number>;
}

function addLoad(day: Day, ex: Exercise, sets: number): void {
  day.load.set(ex.muscle, (day.load.get(ex.muscle) ?? 0) + sets);
  for (const m of ex.secondary ?? []) day.load.set(m, (day.load.get(m) ?? 0) + sets / 2);
}

/** In wie viele Teile die Wochen-Sätze eines Bereichs aufgeteilt werden. */
export function partsFor(sets: number, level: FocusLevel, maxPerDay: number, days: number): number[] {
  if (sets <= 0 || days <= 0) return [];
  let k = Math.ceil(sets / maxPerDay);
  if (level !== 'erhalten' && sets >= 4) k = Math.max(k, 2);
  k = Math.min(k, days);
  while (k > 1 && Math.floor(sets / k) < 2) k--;
  const base = Math.floor(sets / k);
  return Array.from({ length: k }, (_, i) => base + (i < sets % k ? 1 : 0));
}

const cyclic = (a: number, b: number, n: number) => Math.min(Math.abs(a - b), n - Math.abs(a - b));

function priority(d: RegionDose): number {
  const core = d.region.family === 'core' ? 1 : 0;
  return core * 100 + LEVEL_RANK[d.level] * 10 + (d.choice.exercise.compound ? 0 : 5);
}

/** Verteilt die Bereiche auf die Kraft-Tage. Ergebnis: Übungen und Sätze je Tag. */
export function distribute(doses: RegionDose[], pattern: DayType[], experience: Experience): Item[][] {
  const days: Day[] = pattern.map((type) => ({ type, items: [], load: new Map() }));
  const maxPerDay = experience === 'fortgeschritten' ? 5 : 4;
  const order = [...doses].sort((a, b) => priority(a) - priority(b) || REGIONS.indexOf(a.region) - REGIONS.indexOf(b.region));

  for (const dose of order) {
    const accepting = days.map((_, i) => i).filter((i) => ACCEPTS[days[i].type].includes(dose.region.family));
    const parts = partsFor(dose.sets, dose.level, maxPerDay, accepting.length);
    const placed: number[] = [];
    const ex = dose.choice.exercise;
    for (const sets of parts) {
      const free = accepting.filter((i) => !placed.includes(i));
      if (free.length === 0) break;
      let best = free[0];
      let bestCost = Infinity;
      for (const i of free) {
        const load = days[i].load.get(ex.muscle) ?? 0;
        const total = days[i].items.reduce((n, it) => n + it.sets, 0);
        let cost = load + 0.4 * total + (load + sets > PER_SESSION_CAP ? 100 : 0);
        if (placed.length > 0) cost -= 1.5 * Math.min(...placed.map((p) => cyclic(p, i, days.length)));
        if (cost < bestCost - 1e-9) {
          bestCost = cost;
          best = i;
        }
      }
      days[best].items.push({ dose, sets });
      addLoad(days[best], ex, sets);
      placed.push(best);
    }
  }
  // Leerer Tag (selten, z. B. viele Einheiten mit wenig Übungen)? Eine Übung vom vollsten passenden Tag herüberholen.
  for (const day of days) {
    if (day.items.length > 0) continue;
    let from: Day | undefined;
    let item: Item | undefined;
    for (const other of days) {
      if (other === day || other.items.length < 2 || (from && other.items.length <= from.items.length)) continue;
      const movable = [...other.items].reverse().find((it) => ACCEPTS[day.type].includes(it.dose.region.family));
      if (movable) {
        from = other;
        item = movable;
      }
    }
    if (from && item) {
      from.items = from.items.filter((it) => it !== item);
      day.items.push(item);
    }
  }
  return days.map((d) => d.items);
}

/** Reihenfolge in der Einheit: Grundübungen zuerst (Schwerpunkt vorne), kleine Übungen danach, Rumpf zuletzt. */
function sortItems(items: Item[]): Item[] {
  return [...items].sort((a, b) => {
    const ca = a.dose.region.family === 'core' ? 1 : 0;
    const cb = b.dose.region.family === 'core' ? 1 : 0;
    if (ca !== cb) return ca - cb;
    const xa = a.dose.choice.exercise.compound ? 0 : 1;
    const xb = b.dose.choice.exercise.compound ? 0 : 1;
    if (xa !== xb) return xa - xb;
    return LEVEL_RANK[a.dose.level] - LEVEL_RANK[b.dose.level] || REGIONS.indexOf(a.dose.region) - REGIONS.indexOf(b.dose.region);
  });
}

/** Je kleiner, desto eher wird hier gekürzt: zuerst Erhalten, dann kleine Übungen. */
function trimScore(it: Item): number {
  return LEVEL_RANK[it.dose.level] * 10 + (it.dose.choice.exercise.compound ? 0 : 5) + (it.dose.region.family === 'core' ? 3 : 0);
}

/* ---------- Ganzer Plan ---------- */

export interface FocusOptions extends BuildOptions {
  focus: Focus;
  choices?: Record<string, string>;
  name?: string;
  custom?: Exercise[];
}

/** Kraft-Einheiten eines Schwerpunkt-Plans bauen (Übungen, Sätze, Ziele), passend zur Zeit. */
export function buildFocusStrength(
  data: ProfileData,
  focus: Focus,
  choices: Record<string, string>,
  strengthSessions: number,
  cycle: number,
  volumeStep: number,
  newId: () => string,
  custom: Exercise[] = [],
): { drafts: StrengthDraft[]; pattern: DayType[]; trimmed: string[] } {
  const experience = data.experience ?? 'anfaenger';
  const minutes = data.sessionMinutes || 60;
  const budget = minutes * 60 - WARMUP_SEC;
  const doses = regionDoses(focus, data, choices, custom);
  const fullPattern = dayPattern(Math.min(strengthSessions, 6), focus);
  const distributed = distribute(doses, fullPattern, experience);
  // Tage ohne Übung fallen weg (nur in seltenen Fällen, wenn es weniger Übungen als Tage gibt).
  const keep = fullPattern.map((_, i) => i).filter((i) => distributed[i].length > 0);
  const pattern = keep.map((i) => fullPattern[i]);
  const perDay = keep.map((i) => distributed[i]);
  const labels = dayLabels(pattern);
  const trimmed = new Set<string>();
  const why: WhyId[] = ['focusVolume', 'frequency', 'perSession', 'rirIsolation'];

  const drafts = perDay.map((raw, d) => {
    let items = sortItems(raw).map((it) => ({ ...it }));
    // Mehr Sätze bei regelmäßigem Training: die ersten beiden Grundübungen.
    items
      .filter((it) => it.dose.choice.exercise.compound)
      .slice(0, 2)
      .forEach((it) => (it.sets = Math.min(5, it.sets + volumeStep)));

    const build = (list: Item[]): PlannedExercise[] => {
      let rank = 0;
      return list.map((it) => {
        const ex = it.dose.choice.exercise;
        const t = targetsFor(ex, experience, cycle, minutes, ex.compound && rank < 2);
        if (ex.compound) rank++;
        return { id: '', slot: it.dose.region.id, exerciseId: ex.id, sets: it.sets, ...t };
      });
    };
    const seconds = (list: PlannedExercise[]) => list.reduce((n, e) => n + exerciseSeconds(e.sets, e.restSec), 0);

    // Zu lang? Erst Sätze kürzen (Erhalten, kleine Übungen zuerst), dann ganze Übungen weglassen.
    let planned = build(items);
    while (seconds(planned) > budget) {
      const reducible = items.filter((it) => it.sets > 2);
      if (reducible.length > 0) {
        const it = reducible.reduce((a, b) => (trimScore(b) > trimScore(a) ? b : a));
        it.sets--;
        trimmed.add(it.dose.region.id);
      } else if (items.length > 3) {
        const it = items.reduce((a, b) => (trimScore(b) > trimScore(a) ? b : a));
        items = items.filter((x) => x !== it);
        trimmed.add(it.dose.region.id);
      } else break;
      planned = build(items);
    }

    const extraWhy = new Set<WhyId>();
    for (const it of items) if (it.dose.choice.why) extraWhy.add(it.dose.choice.why);
    if (items.some((it) => it.dose.level === 'erhalten')) extraWhy.add('maintain');
    return {
      label: labels[d],
      focus: DAY_FOCUS[pattern[d]],
      exercises: planned.map((e) => ({ ...e, id: newId() })),
      why: [...why, ...extraWhy],
    };
  });
  return { drafts, pattern, trimmed: [...trimmed] };
}

/** Schwerpunkt-Plan aus Profil, Schwerpunkt und gewählten Übungen bauen. */
export function buildFocusPlan(data: ProfileData, opts: FocusOptions): Plan {
  const newId = opts.idFactory ?? (() => crypto.randomUUID());
  const choices = opts.choices ?? {};
  const mix = sessionMix(data, opts.cycle);
  const { drafts, pattern, trimmed } = buildFocusStrength(data, opts.focus, choices, mix.strength, opts.cycle, opts.volumeStep, newId, opts.custom);
  const head: WhyId[] = drafts.length > 0 ? ['focusVolume', 'frequency', 'perSession', 'rirIsolation', 'lengthened', 'ownChoice'] : [];
  if (drafts.length > 0 && Object.values(opts.focus).includes('erhalten')) head.push('maintain');
  return assemblePlan(data, { ...opts, idFactory: newId }, drafts, splitId(pattern), head, {
    name: opts.name?.trim() || focusName(opts.focus),
    focus: { ...opts.focus },
    choices: { ...choices },
    trimmed: trimmed.length > 0 ? trimmed : undefined,
  });
}
