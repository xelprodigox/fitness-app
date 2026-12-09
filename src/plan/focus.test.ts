import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { FitnessDB } from '../db/db';
import { ensureProfile } from '../db/init';
import { createBackup, readBackup, restoreBackup } from '../db/backup';
import { emptyProfileData, type Experience, type ProfileData } from '../profile/model';
import { EXERCISES, findExercise, type Muscle } from '../training/exercises';
import { estimateMinutes, swapOptions, weeklySets } from './engine';
import {
  ARM_TARGET,
  buildFocusPlan,
  dayPattern,
  focusName,
  partsFor,
  PER_SESSION_CAP,
  regionChoices,
  regionDoses,
} from './focus';
import type { Plan, PlannedSession } from './model';
import {
  activatePlan,
  createFocusPlan,
  createPlan,
  deletePlan,
  getActivePlan,
  listPlans,
  renamePlan,
  renewPlan,
  updateFocusPlan,
} from './repo';
import { BALANCED, FOCUS_GROUPS, PRESETS, REGION_BY_ID, REGIONS, type Focus } from './slots';
import { WHY } from './why';

/** Montag, 30.11.2026, 10:00 Uhr (lokale Zeit) */
const MONDAY = new Date(2026, 10, 30, 10, 0).getTime();
const DAY = 24 * 60 * 60 * 1000;

const preset = (id: string): Focus => PRESETS.find((p) => p.id === id)!.focus;

function profile(p: Partial<ProfileData> = {}): ProfileData {
  return {
    ...emptyProfileData(),
    experience: 'wiedereinsteiger',
    primaryGoal: 'muskelaufbau',
    goals: ['muskelaufbau'],
    locations: ['studio'],
    sessionsPerWeek: 4,
    sessionMinutes: 75,
    ...p,
  };
}

function plan(focus: Focus, p: Partial<ProfileData> = {}, extra: { cycle?: number; choices?: Record<string, string> } = {}): Plan {
  let i = 0;
  return buildFocusPlan(profile(p), {
    profileId: 'p',
    cycle: extra.cycle ?? 1,
    volumeStep: 0,
    startDate: '2026-11-30',
    now: MONDAY,
    focus,
    choices: extra.choices,
    idFactory: () => `id${i++}`,
  });
}

const strength = (pl: Plan) => pl.sessions.filter((s) => s.kind === 'kraft');

/** Sätze je Muskel in einer Einheit (direkt 1, mithelfend 0,5). */
function sessionLoad(s: PlannedSession): Map<Muscle, number> {
  const load = new Map<Muscle, number>();
  for (const e of s.exercises) {
    const ex = findExercise(e.exerciseId);
    load.set(ex.muscle, (load.get(ex.muscle) ?? 0) + e.sets);
    for (const m of ex.secondary ?? []) load.set(m, (load.get(m) ?? 0) + e.sets / 2);
  }
  return load;
}

const EXPERIENCES: Experience[] = ['anfaenger', 'wiedereinsteiger', 'fortgeschritten'];

describe('Schwerpunkt-Pläne: Sätze pro Woche', () => {
  it('Schwerpunkt etwa 16, normal etwa 10, erhalten nur wenig (Wiedereinsteiger)', () => {
    const sets = weeklySets(plan(preset('brust-arme')));
    expect(sets.get('brust')).toBeGreaterThanOrEqual(15);
    expect(sets.get('brust')).toBeLessThanOrEqual(18);
    expect(sets.get('bizeps')).toBeCloseTo(ARM_TARGET.schwerpunkt, 0);
    expect(sets.get('trizeps')).toBeCloseTo(ARM_TARGET.schwerpunkt, 0);
    expect(sets.get('ruecken')).toBeGreaterThanOrEqual(9);
    expect(sets.get('ruecken')).toBeLessThan(15);
    // Beine nur erhalten.
    expect(sets.get('beine_vorne') ?? 0).toBeGreaterThanOrEqual(2);
    expect(sets.get('beine_vorne') ?? 0).toBeLessThanOrEqual(5);
  });

  it('Arme: Rudern und Drücken zählen halb mit, nur der Rest kommt direkt dazu', () => {
    const doses = regionDoses(BALANCED, profile());
    const direct = doses.filter((d) => d.region.muscle === 'bizeps').reduce((n, d) => n + d.sets, 0);
    const total = weeklySets(plan(BALANCED)).get('bizeps') ?? 0;
    expect(direct).toBeLessThan(total);
    expect(total).toBeGreaterThanOrEqual(ARM_TARGET.normal - 1);
    expect(total).toBeLessThanOrEqual(ARM_TARGET.normal + 2);
  });

  it('Schwerpunkt Arme: beide Arten Curls (gedehnt und Scott)', () => {
    const ids = strength(plan(preset('brust-arme'))).flatMap((s) => s.exercises.map((e) => e.slot));
    expect(ids).toContain('bizeps_gedehnt');
    expect(ids).toContain('bizeps_scott');
    expect(ids).toContain('trizeps_ueberkopf');
  });

  it('Anfänger etwas weniger, Fortgeschrittene etwas mehr', () => {
    const f = preset('brust-arme');
    const a = weeklySets(plan(f, { experience: 'anfaenger', sessionMinutes: 90 })).get('brust') ?? 0;
    const w = weeklySets(plan(f, { experience: 'wiedereinsteiger', sessionMinutes: 90 })).get('brust') ?? 0;
    const v = weeklySets(plan(f, { experience: 'fortgeschritten', sessionMinutes: 90 })).get('brust') ?? 0;
    expect(a).toBeLessThan(w);
    expect(v).toBeGreaterThan(w);
  });

  it('jeder Bereich hat mindestens 2 Sätze pro Woche', () => {
    for (const p of PRESETS) for (const d of regionDoses(p.focus, profile({ experience: 'anfaenger' }))) expect(d.sets, d.region.id).toBeGreaterThanOrEqual(2);
  });
});

describe('Schwerpunkt-Pläne: Verteilung', () => {
  it('teilt Sätze auf: höchstens 4 pro Übung und Tag, mindestens 2 Tage ab 4 Sätzen', () => {
    expect(partsFor(16, 'schwerpunkt', 4, 3)).toEqual([6, 5, 5]);
    expect(partsFor(8, 'schwerpunkt', 4, 3)).toEqual([4, 4]);
    expect(partsFor(4, 'normal', 4, 3)).toEqual([2, 2]);
    expect(partsFor(4, 'erhalten', 4, 3)).toEqual([4]);
    expect(partsFor(3, 'normal', 4, 3)).toEqual([3]);
    expect(partsFor(6, 'normal', 4, 1)).toEqual([6]);
  });

  it('Beine nur erhalten: keine reinen Bein-Tage, sonst Ober-/Unterkörper', () => {
    expect(dayPattern(4, preset('brust-arme'))).not.toContain('uk');
    expect(dayPattern(4, BALANCED)).toEqual(['ok', 'uk', 'ok', 'uk']);
    expect(dayPattern(3, BALANCED)).toEqual(['gk', 'gk', 'gk']);
    expect(dayPattern(6, BALANCED)).toEqual(['push', 'pull', 'beine', 'push', 'pull', 'beine']);
    expect(dayPattern(6, preset('brust-arme'))).not.toContain('beine');
  });

  it('Normal und Schwerpunkt mit mindestens 4 Sätzen: an mindestens 2 Tagen', () => {
    for (const p of PRESETS) {
      for (const n of [2, 3, 4, 5, 6]) {
        const pl = plan(p.focus, { sessionsPerWeek: n, sessionMinutes: 90 });
        if (strength(pl).length < 2) continue;
        for (const d of regionDoses(p.focus, profile({ sessionsPerWeek: n }))) {
          if (d.level === 'erhalten' || d.sets < 4) continue;
          const days = strength(pl).filter((s) => s.exercises.some((e) => e.slot === d.region.id)).length;
          expect(days, `${p.id} ${n}x ${d.region.id}`).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it(`höchstens etwa ${PER_SESSION_CAP} Sätze pro Muskel und Einheit (ab 3 Kraft-Einheiten)`, () => {
    for (const p of PRESETS) {
      for (const experience of EXPERIENCES) {
        for (const n of [3, 4, 5, 6]) {
          const pl = plan(p.focus, { experience, sessionsPerWeek: n, sessionMinutes: 120 });
          for (const s of strength(pl)) {
            for (const [m, v] of sessionLoad(s)) expect(v, `${p.id} ${experience} ${n}x ${s.label} ${m}`).toBeLessThanOrEqual(PER_SESSION_CAP);
          }
        }
      }
    }
  });

  it('jede Einheit passt in die Zeit und hat keine Übung doppelt', () => {
    for (const p of PRESETS) {
      for (const minutes of [30, 45, 60, 75]) {
        for (const n of [2, 3, 4, 5, 6]) {
          const pl = plan(p.focus, { sessionsPerWeek: n, sessionMinutes: minutes });
          for (const s of strength(pl)) {
            expect(estimateMinutes(s.exercises), `${p.id} ${n}x${minutes} ${s.label}`).toBeLessThanOrEqual(minutes + 2);
            const ids = s.exercises.map((e) => e.exerciseId);
            expect(new Set(ids).size).toBe(ids.length);
            expect(s.exercises.length).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('keine leere Einheit, auch bei ungewöhnlicher Auswahl (alle Kombinationen, 6 Einheiten)', () => {
    const levels = ['erhalten', 'normal', 'schwerpunkt'] as const;
    const combos: Focus[] = [];
    const rec = (i: number, f: Partial<Focus>) => {
      if (i === FOCUS_GROUPS.length) return void combos.push(f as Focus);
      for (const l of levels) rec(i + 1, { ...f, [FOCUS_GROUPS[i].id]: l });
    };
    rec(0, {});
    for (const focus of combos) {
      for (const locations of [['studio'], ['draussen']] as ProfileData['locations'][]) {
        const pl = plan(focus, { experience: 'anfaenger', sessionsPerWeek: 6, sessionMinutes: 45, locations });
        for (const s of strength(pl)) expect(s.exercises.length, JSON.stringify(focus)).toBeGreaterThan(0);
      }
    }
  }, 30000);

  it('bei wenig Zeit: kürzt zuerst bei „Erhalten“ und sagt das', () => {
    const pl = plan(preset('brust-arme'), { sessionsPerWeek: 2, sessionMinutes: 30 });
    expect(pl.trimmed?.length).toBeGreaterThan(0);
    const roomy = plan(preset('brust-arme'), { sessionsPerWeek: 4, sessionMinutes: 90 });
    expect(roomy.trimmed).toBeUndefined();
  });

  it('Grundübungen zuerst, Bauch zuletzt', () => {
    for (const s of strength(plan(BALANCED))) {
      const compound = s.exercises.map((e) => findExercise(e.exerciseId).compound);
      const firstSmall = compound.indexOf(false);
      if (firstSmall >= 0) expect(compound.slice(firstSmall).includes(true)).toBe(false);
      const core = s.exercises.map((e) => REGION_BY_ID.get(e.slot)?.family === 'core');
      const firstCore = core.indexOf(true);
      if (firstCore >= 0) expect(core.slice(firstCore).every(Boolean)).toBe(true);
    }
  });
});

describe('Schwerpunkt-Pläne: Übungswahl', () => {
  it('deine Wahl wird übernommen, sonst die Empfehlung', () => {
    const pl = plan(preset('brust-arme'), {}, { choices: { brust_oben: 'schraeg-brustpresse' } });
    const upper = strength(pl).flatMap((s) => s.exercises.filter((e) => e.slot === 'brust_oben'));
    expect(upper.length).toBeGreaterThanOrEqual(2);
    expect(upper.every((e) => e.exerciseId === 'schraeg-brustpresse')).toBe(true);
    expect(pl.choices).toEqual({ brust_oben: 'schraeg-brustpresse' });
    const def = strength(plan(preset('brust-arme'))).flatMap((s) => s.exercises.filter((e) => e.slot === 'brust_oben'));
    expect(def[0].exerciseId).toBe('schraegbank-kh');
  });

  it('jeder Bereich hat genau eine Empfehlung, und alle Übungen gibt es', () => {
    for (const r of REGIONS) {
      for (const o of r.options) expect(EXERCISES.some((e) => e.id === o.exerciseId), `${r.id}: ${o.exerciseId}`).toBe(true);
      for (const o of r.options) if (o.why) expect(WHY[o.why]).toBeDefined();
      const list = regionChoices(r, profile());
      expect(list.filter((c) => c.recommended).length, r.id).toBe(1);
    }
  });

  it('Beschwerden: Empfehlung mit möglichst wenig Belastung, Hinweis bei den anderen', () => {
    const list = regionChoices(REGION_BY_ID.get('brust_flach')!, profile({ limitations: ['schulter'] }));
    const best = list.find((c) => c.recommended)!;
    expect(best.warn.length).toBe(Math.min(...list.map((c) => c.warn.length)));
    expect(list.some((c) => c.warn.includes('schulter'))).toBe(true);
  });

  it('Anfänger: schwere Übungen nicht als Empfehlung', () => {
    const list = regionChoices(REGION_BY_ID.get('ruecken_breite')!, profile({ experience: 'anfaenger' }));
    expect(list.find((c) => c.recommended)?.exercise.id).not.toBe('klimmzuege');
  });

  it('nur draußen: nur Übungen mit Körpergewicht', () => {
    for (const p of PRESETS) {
      const pl = plan(p.focus, { locations: ['draussen'] });
      for (const s of strength(pl)) for (const e of s.exercises) expect(findExercise(e.exerciseId).equipment).toBe('koerper');
    }
  });

  it('Tauschen bietet die Übungen des Bereichs an', () => {
    const s = strength(plan(preset('brust-arme')))[0];
    const e = s.exercises.find((x) => x.slot === 'brust_oben') ?? strength(plan(preset('brust-arme')))[1].exercises.find((x) => x.slot === 'brust_oben')!;
    const ids = swapOptions(e, profile(), EXERCISES).map((x) => x.id);
    expect(ids).toContain('schraegbank-lh');
    expect(ids).toContain('schraeg-brustpresse');
    expect(ids).not.toContain(e.exerciseId);
  });
});

describe('Schwerpunkt-Pläne: Reserve (RIR)', () => {
  const rirOf = (pl: Plan, compound: boolean) =>
    strength(pl).flatMap((s) => s.exercises.filter((e) => findExercise(e.exerciseId).compound === compound && findExercise(e.exerciseId).unit === 'wdh'));

  it('Block 2: große Übungen 1–2, kleine Übungen 0–1', () => {
    const pl = plan(preset('brust-arme'), {}, { cycle: 2 });
    for (const e of rirOf(pl, true)) expect([e.rirMin, e.rirMax]).toEqual([1, 2]);
    for (const e of rirOf(pl, false)) expect([e.rirMin, e.rirMax]).toEqual([0, 1]);
  });

  it('Wiedereinsteiger im ersten Block und Anfänger: mehr Reserve', () => {
    const w = plan(preset('brust-arme'), {}, { cycle: 1 });
    for (const e of rirOf(w, true)) expect(e.rirMin).toBe(2);
    for (const e of rirOf(w, false)) expect(e.rirMin).toBe(1);
    const a = plan(preset('brust-arme'), { experience: 'anfaenger' });
    for (const e of [...rirOf(a, true), ...rirOf(a, false)]) expect(e.rirMin).toBeGreaterThanOrEqual(2);
  });
});

describe('Schwerpunkt-Pläne: Name und Begründungen', () => {
  it('Name aus dem Vorschlag, sonst „Eigener Plan“', () => {
    for (const p of PRESETS) expect(focusName(p.focus)).toBe(p.label);
    expect(focusName({ ...BALANCED, rumpf: 'schwerpunkt' })).toBe('Eigener Plan');
    expect(plan(preset('brust-arme')).name).toBe('Brust & Arme');
  });

  it('jede Einheit nennt ihre Gründe; „Erhalten“ wird erklärt', () => {
    const pl = plan(preset('brust-arme'));
    for (const id of pl.why) expect(WHY[id]).toBeDefined();
    expect(pl.why).toContain('maintain');
    expect(pl.why).toContain('perSession');
    for (const s of strength(pl)) for (const id of s.why) expect(WHY[id]).toBeDefined();
  });
});

describe('Mehrere Pläne in der Datenbank', () => {
  async function setup() {
    const database = new FitnessDB(`focus-${Math.random()}`);
    const profileId = await ensureProfile(database, 1000);
    return { database, profileId };
  }
  const input = (id: string, name?: string) => ({ focus: preset(id), choices: {}, name });

  it('neuer Plan wird aktiv, der bisherige bleibt gespeichert; wechseln und löschen', async () => {
    const { database, profileId } = await setup();
    const data = profile();
    const a = await createFocusPlan(database, profileId, data, input('ausgewogen'), MONDAY);
    const b = await createFocusPlan(database, profileId, data, input('brust-arme', 'Sommer'), MONDAY + DAY);
    expect((await getActivePlan(database, profileId))?.id).toBe(b.id);
    expect(b.name).toBe('Sommer');
    let list = await listPlans(database, profileId);
    expect(list.map((p) => [p.id, p.status])).toEqual([
      [b.id, 'aktiv'],
      [a.id, 'gespeichert'],
    ]);

    // Wechseln: Plan startet in dieser Woche neu.
    const later = MONDAY + 15 * DAY;
    const switched = await activatePlan(database, profileId, a.id, later);
    expect(switched?.status).toBe('aktiv');
    expect(switched?.startDate).toBe('2026-12-14');
    expect((await database.plans.get(b.id))?.status).toBe('gespeichert');

    // Aktiven Plan nicht löschen, gespeicherten schon.
    expect(await deletePlan(database, a.id)).toBe(false);
    expect(await deletePlan(database, b.id)).toBe(true);
    list = await listPlans(database, profileId);
    expect(list.map((p) => p.id)).toEqual([a.id]);
    await Dexie.delete(database.name);
  });

  it('umbenennen und Schwerpunkt ändern behalten den Plan', async () => {
    const { database, profileId } = await setup();
    const data = profile();
    const a = await createFocusPlan(database, profileId, data, input('ausgewogen'), MONDAY);
    const renamed = await renamePlan(database, a, '  Winterplan  ', MONDAY);
    expect(renamed.name).toBe('Winterplan');
    expect((await renamePlan(database, renamed, '   ', MONDAY)).name).toBe('Winterplan');
    const changed = await updateFocusPlan(database, renamed, data, { focus: preset('brust-arme'), choices: { brust_oben: 'schraegbank-lh' }, name: 'Winterplan' }, MONDAY + DAY);
    expect(changed.id).toBe(a.id);
    expect(changed.status).toBe('aktiv');
    expect(changed.startDate).toBe(a.startDate);
    expect(changed.focus).toEqual(preset('brust-arme'));
    expect(changed.sessions.some((s) => s.exercises.some((e) => e.exerciseId === 'schraegbank-lh'))).toBe(true);
    expect((await database.plans.toArray()).length).toBe(1);
    await Dexie.delete(database.name);
  });

  it('nächster Block und „Neu erstellen“ behalten Schwerpunkt, Übungen und Name', async () => {
    const { database, profileId } = await setup();
    const data = profile();
    const a = await createFocusPlan(database, profileId, data, { focus: preset('brust-arme'), choices: { brust_oben: 'schraeg-brustpresse' }, name: 'Mein Plan' }, MONDAY);
    const b = await renewPlan(database, a, data, 0.9, MONDAY + 42 * DAY);
    expect(b.cycle).toBe(2);
    expect(b.volumeStep).toBe(1);
    expect(b.name).toBe('Mein Plan');
    expect(b.focus).toEqual(a.focus);
    expect(b.sessions.some((s) => s.exercises.some((e) => e.exerciseId === 'schraeg-brustpresse'))).toBe(true);
    expect((await database.plans.get(a.id))?.status).toBe('alt');
    const c = await createPlan(database, profileId, profile({ sessionsPerWeek: 3 }), MONDAY + 50 * DAY, { focus: b.focus!, choices: b.choices!, name: b.name });
    expect(c.focus).toEqual(a.focus);
    expect(c.name).toBe('Mein Plan');
    expect((await listPlans(database, profileId)).map((p) => p.id)).toEqual([c.id]);
    await Dexie.delete(database.name);
  });

  it('Backup-Rundreise enthält Schwerpunkt, Übungswahl und gespeicherte Pläne', async () => {
    const { database, profileId } = await setup();
    const data = profile();
    await createFocusPlan(database, profileId, data, input('ausgewogen'), MONDAY);
    const b = await createFocusPlan(database, profileId, data, { focus: preset('brust-arme'), choices: { brust_oben: 'schraegbank-lh' }, name: 'B' }, MONDAY);
    const { bytes, manifest } = await createBackup(database, '1.2.0', 5000);
    expect(manifest.counts.plans).toBe(2);
    const target = new FitnessDB(`focus-ziel-${Math.random()}`);
    await ensureProfile(target, 2000);
    await restoreBackup(target, readBackup(bytes, target));
    const restored = await getActivePlan(target, profileId);
    expect(restored?.focus).toEqual(b.focus);
    expect(restored?.choices).toEqual(b.choices);
    expect(restored?.name).toBe('B');
    expect((await listPlans(target, profileId)).length).toBe(2);
    await Dexie.delete(target.name);
    await Dexie.delete(database.name);
  });
});
