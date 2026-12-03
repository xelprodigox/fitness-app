import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { FitnessDB } from '../db/db';
import { ensureProfile } from '../db/init';
import { createBackup, readBackup, restoreBackup } from '../db/backup';
import { emptyProfileData, type ProfileData } from '../profile/model';
import { EXERCISES, findExercise } from '../training/exercises';
import { createWorkout, saveWorkout } from '../training/repo';
import type { GymSet, GymWorkout, Workout } from '../training/model';
import {
  buildPlan,
  enduranceCount,
  pickExercise,
  planBasis,
  scorePlacement,
  sessionMix,
  swapOptions,
  weeklySets,
  estimateMinutes,
} from './engine';
import { suggestNext } from './progression';
import {
  adherence,
  createPlan,
  getActivePlan,
  isLighterWeek,
  lighterTarget,
  mondayKey,
  moveSession,
  nextPlannedSession,
  renewPlan,
  reviewDue,
  startPlannedSession,
  swapPlannedExercise,
  weekOfCycle,
  weekOverview,
} from './repo';
import { SLOTS, templatesFor } from './slots';
import { SOURCES } from './sources';
import { WHY } from './why';
import type { Plan } from './model';

const DAY = 24 * 60 * 60 * 1000;
/** Montag, 30.11.2026, 10:00 Uhr (lokale Zeit) */
const MONDAY = new Date(2026, 10, 30, 10, 0).getTime();

function profile(p: Partial<ProfileData>): ProfileData {
  return { ...emptyProfileData(), experience: 'anfaenger', primaryGoal: 'muskelaufbau', goals: ['muskelaufbau'], locations: ['studio'], ...p };
}

function plan(p: Partial<ProfileData>, cycle = 1, volumeStep = 0): Plan {
  let i = 0;
  return buildPlan(profile(p), { profileId: 'p', cycle, volumeStep, startDate: '2026-11-30', now: MONDAY, idFactory: () => `id${i++}` });
}

describe('Regelwerk: Verteilung Kraft / Ausdauer', () => {
  it('Muskelaufbau: nur Kraft, mit Ausdauer-Nebenziel ein Lauf', () => {
    expect(enduranceCount('muskelaufbau', ['muskelaufbau'], 4)).toBe(0);
    expect(enduranceCount('muskelaufbau', ['muskelaufbau', 'ausdauer'], 3)).toBe(1);
  });
  it('Abnehmen: Kraft bleibt der Kern', () => {
    for (const n of [2, 3, 4, 5, 6]) expect(n - enduranceCount('abnehmen', ['abnehmen'], n)).toBeGreaterThanOrEqual(2);
  });
  it('Ausdauer: mindestens die Hälfte Ausdauer, aber immer Kraft', () => {
    for (const n of [2, 3, 4, 5, 6]) {
      const e = enduranceCount('ausdauer', ['ausdauer'], n);
      expect(e).toBeGreaterThanOrEqual(n / 2);
      expect(n - e).toBeGreaterThanOrEqual(1);
    }
  });
  it('Fitness mit 2 Einheiten und festem Sport: zweimal Kraft (WHO)', () => {
    expect(enduranceCount('fitness', ['fitness'], 2, true)).toBe(0);
    expect(enduranceCount('fitness', ['fitness'], 2, false)).toBe(1);
  });
  it('Intervalle: nicht im ersten Block für Anfänger, nie bei Herz-Kreislauf-Angabe', () => {
    const base = { primaryGoal: 'ausdauer' as const, goals: ['ausdauer' as const], sessionsPerWeek: 4 };
    expect(sessionMix(profile(base), 1)).toMatchObject({ intervals: 0, intervalNote: 'intervalsLater' });
    expect(sessionMix(profile(base), 2).intervals).toBe(1);
    expect(sessionMix(profile({ ...base, experience: 'fortgeschritten' }), 1).intervals).toBe(1);
    expect(sessionMix(profile({ ...base, experience: 'fortgeschritten', limitations: ['herz_kreislauf'] }), 3)).toMatchObject({
      intervals: 0,
      intervalNote: 'noIntervalsHeart',
    });
  });
});

describe('Regelwerk: Aufteilung und Übungen', () => {
  it('wählt die Aufteilung nach Anzahl Kraft-Einheiten', () => {
    expect(plan({ sessionsPerWeek: 2 }).split).toBe('gk');
    expect(plan({ sessionsPerWeek: 3 }).split).toBe('gk');
    expect(plan({ sessionsPerWeek: 4 }).split).toBe('okuk');
    expect(plan({ sessionsPerWeek: 6 }).split).toBe('ppl');
  });
  it('trainiert bei 2 oder mehr Kraft-Einheiten jeden großen Muskel mindestens 2-mal pro Woche', () => {
    for (const n of [2, 3, 4, 5, 6]) {
      const templates = templatesFor(n);
      for (const muscle of ['brust', 'ruecken', 'beine_vorne', 'beine_hinten'] as const) {
        const times = templates.filter((t) => t.slots.slice(0, 4).some(([slot]) => SLOTS[slot].muscle === muscle || (muscle === 'beine_hinten' && slot === 'huefte'))).length;
        expect(times, `${n} Einheiten, ${muscle}`).toBeGreaterThanOrEqual(2);
      }
    }
  });
  it('baut jede Kraft-Einheit mit Grundübungen zuerst und ohne doppelte Übungen', () => {
    for (const n of [2, 3, 4, 5, 6]) {
      for (const s of plan({ sessionsPerWeek: n }).sessions.filter((x) => x.kind === 'kraft')) {
        const ids = s.exercises.map((e) => e.exerciseId);
        expect(new Set(ids).size).toBe(ids.length);
        expect(findExercise(ids[0]).compound).toBe(true);
        expect(s.exercises.length).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it('passt die Einheit an die Zeit an', () => {
    for (const minutes of [30, 45, 60, 75, 90]) {
      for (const s of plan({ sessionsPerWeek: 3, sessionMinutes: minutes }).sessions) {
        expect(estimateMinutes(s.exercises)).toBeLessThanOrEqual(minutes + 5);
      }
    }
  });
  it('nur draußen: nur Übungen mit Körpergewicht', () => {
    const p = plan({ sessionsPerWeek: 3, locations: ['draussen'] });
    const all = p.sessions.flatMap((s) => s.exercises.map((e) => findExercise(e.exerciseId)));
    expect(all.length).toBeGreaterThan(8);
    expect(all.every((e) => e.equipment === 'koerper')).toBe(true);
    // Auch Beine sind dabei.
    expect(all.some((e) => e.muscle === 'beine_vorne')).toBe(true);
  });
  it('meidet Übungen, die Bereiche mit Beschwerden belasten, wenn es Alternativen gibt', () => {
    const data = profile({ limitations: ['unterer_ruecken'] });
    expect(pickExercise('huefte', 0, data, new Set())?.id).not.toBe('rumaenisches-kreuzheben');
    const shoulder = profile({ limitations: ['schulter'] });
    expect(pickExercise('zugH', 0, shoulder, new Set())?.stresses).not.toContain('schulter');
  });
  it('gibt Anfängern keine Klimmzüge, wenn es eine leichtere Alternative gibt', () => {
    const p = plan({ sessionsPerWeek: 4, experience: 'anfaenger' });
    expect(p.sessions.flatMap((s) => s.exercises.map((e) => e.exerciseId))).not.toContain('klimmzuege');
  });
  it('Ziele: Anfänger mehr Reserve, Grundübungen längere Pause, Halteübungen in Sekunden', () => {
    const a = plan({ sessionsPerWeek: 3, experience: 'anfaenger' }).sessions[0].exercises;
    expect(a.every((e) => e.rirMin >= 2)).toBe(true);
    const f = plan({ sessionsPerWeek: 3, experience: 'fortgeschritten' }).sessions[0].exercises;
    expect(f[0]).toMatchObject({ repMin: 6, repMax: 10, rirMin: 1, rirMax: 2, restSec: 120 });
    const iso = f.find((e) => !findExercise(e.exerciseId).compound && findExercise(e.exerciseId).unit === 'wdh')!;
    expect(iso).toMatchObject({ repMin: 10, repMax: 15, restSec: 90 });
  });
  it('mehr Sätze bei regelmäßigem Training (Volumen-Stufe)', () => {
    const before = weeklySets(plan({ sessionsPerWeek: 3, sessionMinutes: 90 }, 2, 0)).get('brust')!;
    const after = weeklySets(plan({ sessionsPerWeek: 3, sessionMinutes: 90 }, 2, 1)).get('brust')!;
    expect(after).toBeGreaterThan(before);
  });
  it('längere Läufe nur nach regelmäßigem Training, nicht einfach mit jedem Block', () => {
    const p = { primaryGoal: 'ausdauer' as const, goals: ['ausdauer' as const], sessionsPerWeek: 3, sessionMinutes: 60 };
    const runs = (cycle: number, step: number) =>
      plan(p, cycle, step)
        .sessions.filter((s) => s.kind === 'lauf' && !s.run?.long)
        .map((s) => s.run!.minutes);
    expect(runs(1, 0)).toEqual([20]);
    expect(runs(3, 0)).toEqual(runs(1, 0));
    expect(runs(3, 1)).toEqual([25]);
  });
  it('zählt Sätze pro Muskel: mithelfende Muskeln halb', () => {
    const sets = weeklySets({
      sessions: [{ id: 's', weekday: 0, kind: 'kraft', label: 'x', why: [], exercises: [{ id: 'e', slot: 'druckH', exerciseId: 'bankdruecken-lh', sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 120 }] }],
    });
    expect(sets.get('brust')).toBe(3);
    expect(sets.get('trizeps')).toBe(1.5);
  });
});

describe('Regelwerk: Wochentage', () => {
  it('legt keine Einheit auf feste Termine, wenn es genug freie Tage gibt', () => {
    const p = plan({ sessionsPerWeek: 3, fixedSessions: [{ id: 'f', sport: 'padel', weekday: 1, durationMin: 90 }] });
    expect(p.sessions.map((s) => s.weekday)).not.toContain(1);
  });
  it('keine Bein-Einheit und keine Intervalle am Tag vor Fußball', () => {
    const p = plan({
      sessionsPerWeek: 4,
      experience: 'fortgeschritten',
      primaryGoal: 'ausdauer',
      goals: ['ausdauer'],
      fixedSessions: [{ id: 'f', sport: 'fussball', weekday: 3, durationMin: 90 }],
    });
    const dayBefore = p.sessions.filter((s) => s.weekday === 2);
    for (const s of dayBefore) expect(s.kind === 'intervall' || s.focus === 'ganzkoerper').toBe(false);
  });
  it('legt gleiche Ganzkörper-Einheiten nicht auf zwei Tage hintereinander', () => {
    const days = plan({ sessionsPerWeek: 3 }).sessions.map((s) => s.weekday).sort();
    for (let i = 1; i < days.length; i++) expect(days[i] - days[i - 1]).toBeGreaterThan(1);
  });
  it('nutzt Wunsch-Tage', () => {
    const p = plan({ sessionsPerWeek: 2, preferredDays: [1, 4] });
    expect(p.sessions.map((s) => s.weekday).sort()).toEqual([1, 4]);
  });
  it('bestraft mehr als 3 Trainingstage am Stück', () => {
    const s = [{ kind: 'lauf' as const, label: 'a' }, { kind: 'lauf' as const, label: 'b' }, { kind: 'lauf' as const, label: 'c' }, { kind: 'lauf' as const, label: 'd' }];
    expect(scorePlacement(s, [0, 1, 2, 3], [], [])).toBeGreaterThan(scorePlacement(s, [0, 1, 3, 4], [], []));
  });
  it('hat für jedes Profil eine Einheit pro Tag (nie zwei geplante am selben Tag)', () => {
    for (const n of [2, 3, 4, 5, 6]) {
      const days = plan({ sessionsPerWeek: n, fixedSessions: [{ id: 'f', sport: 'fussball', weekday: 5, durationMin: 90 }] }).sessions.map((s) => s.weekday);
      expect(new Set(days).size).toBe(n);
    }
  });
});

describe('Regelwerk: Warum? und Quellen', () => {
  it('jedes Planelement hat eine Begründung, und jede Begründung existiert', () => {
    for (const n of [2, 4, 6]) {
      for (const goal of ['muskelaufbau', 'abnehmen', 'ausdauer', 'fitness'] as const) {
        const p = plan({ sessionsPerWeek: n, primaryGoal: goal, goals: [goal] }, 2);
        expect(p.why.length).toBeGreaterThan(0);
        for (const id of [...p.why, ...p.sessions.flatMap((s) => s.why)]) expect(WHY[id]).toBeDefined();
        for (const s of p.sessions) expect(s.why.length).toBeGreaterThan(0);
      }
    }
  });
  it('Begründungen sind kurz (höchstens 3 Sätze) und verweisen auf Quellen oder sind als Faustregel markiert', () => {
    for (const [id, why] of Object.entries(WHY)) {
      const sentences = why.text.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ])/).length;
      expect(sentences, id).toBeLessThanOrEqual(3);
      expect(why.sources.length > 0 || ('rule' in why && why.rule), id).toBe(true);
      for (const s of why.sources) expect(SOURCES[s], `${id} -> ${s}`).toBeDefined();
    }
  });
  it('jede Quelle steht auch in QUELLEN.md', () => {
    const md = readFileSync(new URL('../../QUELLEN.md', import.meta.url), 'utf8');
    for (const [id, s] of Object.entries(SOURCES)) {
      expect(md, id).toContain(s.title);
      if ('link' in s && s.link) expect(md, id).toContain(s.link);
    }
  });
});

describe('Gewichts-Vorschläge (doppelte Progression)', () => {
  const target = { sets: 3, repMin: 8, repMax: 12, rirMin: 2 };
  const sets = (weight: number | undefined, reps: number[]): GymSet[] => reps.map((r, i) => ({ id: `s${i}`, weightKg: weight, reps: r, done: true }));
  const last = (weight: number | undefined, reps: number[], daysAgo = 3) => ({ startedAt: MONDAY - daysAgo * DAY, sets: sets(weight, reps) });
  const bench = findExercise('bankdruecken-lh');
  const db = findExercise('bankdruecken-kh');

  it('erstes Mal: kein Gewicht, nur Anleitung', () => {
    const s = suggestNext(bench, target, undefined, MONDAY);
    expect(s.kind).toBe('erstes');
    expect(s.weightKg).toBeUndefined();
  });
  it('alle Sätze oben im Bereich: Gewicht steigt um 2–10 %, Wiederholungen unten', () => {
    const s = suggestNext(bench, target, last(60, [12, 12, 12]), MONDAY);
    expect(s.kind).toBe('mehr');
    expect(s.weightKg).toBe(65);
    expect(s.reps).toBe(8);
    const heavy = suggestNext(bench, target, last(100, [12, 12, 12]), MONDAY);
    expect(heavy.weightKg).toBe(105);
    const dumbbell = suggestNext(db, target, last(20, [12, 12, 12]), MONDAY);
    expect(dumbbell.weightKg).toBe(22);
  });
  it('noch nicht alle Sätze oben: gleiches Gewicht, eine Wiederholung mehr', () => {
    expect(suggestNext(bench, target, last(60, [12, 11, 10]), MONDAY)).toMatchObject({ kind: 'gleich', weightKg: 60, reps: 12 });
    expect(suggestNext(bench, target, last(60, [9, 8, 8]), MONDAY)).toMatchObject({ kind: 'gleich', weightKg: 60, reps: 10 });
    // Zu wenige Sätze geschafft -> noch nicht steigern
    expect(suggestNext(bench, target, last(60, [12, 12]), MONDAY).kind).toBe('gleich');
  });
  it('überall unter dem Bereich: einen Schritt leichter', () => {
    expect(suggestNext(bench, target, last(60, [6, 5, 5]), MONDAY)).toMatchObject({ kind: 'weniger', weightKg: 57.5 });
  });
  it('nach längerer Pause weniger Gewicht', () => {
    expect(suggestNext(bench, target, last(60, [10, 10, 10], 20), MONDAY)).toMatchObject({ kind: 'pause', weightKg: 52.5 });
    expect(suggestNext(bench, target, last(60, [10, 10, 10], 40), MONDAY)).toMatchObject({ kind: 'pause', weightKg: 47.5 });
  });
  it('leichtere Woche: kein Steigern', () => {
    expect(suggestNext(bench, target, last(60, [12, 12, 12]), MONDAY, true)).toMatchObject({ kind: 'leicht', weightKg: 60 });
  });
  it('Körpergewicht und Halteübungen', () => {
    const push = findExercise('liegestuetze');
    expect(suggestNext(push, { ...target, repMin: 6, repMax: 15 }, last(undefined, [10, 9, 8]), MONDAY)).toMatchObject({ kind: 'koerper', reps: 11 });
    expect(suggestNext(push, { ...target, repMin: 6, repMax: 15 }, last(undefined, [15, 15, 15]), MONDAY).text).toContain('Zusatzgewicht');
    const plank = findExercise('unterarmstuetz');
    expect(suggestNext(plank, { ...target, repMin: 20, repMax: 30 }, last(undefined, [30, 30, 30]), MONDAY)).toMatchObject({ kind: 'zeit', reps: 35 });
  });
});

describe('Plan in der Datenbank', () => {
  async function setup() {
    const database = new FitnessDB(`plan-${Math.random()}`);
    const profileId = await ensureProfile(database, 1000);
    return { database, profileId };
  }

  it('erstellt einen aktiven Plan und archiviert den alten', async () => {
    const { database, profileId } = await setup();
    const a = await createPlan(database, profileId, profile({ sessionsPerWeek: 3 }), MONDAY);
    expect(a.startDate).toBe('2026-11-30');
    const b = await createPlan(database, profileId, profile({ sessionsPerWeek: 4 }), MONDAY + DAY);
    expect((await getActivePlan(database, profileId))?.id).toBe(b.id);
    expect((await database.plans.get(a.id))?.status).toBe('alt');
    expect(b.basis).toBe(planBasis(profile({ sessionsPerWeek: 4 })));
  });

  it('startet eine Gym-Einheit aus dem Plan mit Zielen und Gewichts-Vorschlag', async () => {
    const { database, profileId } = await setup();
    const p = await createPlan(database, profileId, profile({ sessionsPerWeek: 2 }), MONDAY);
    const session = p.sessions[0];
    const first = session.exercises[0];
    // Letztes Mal: alle Sätze oben im Bereich
    const old = createWorkout(profileId, { type: 'gym' }, { live: false, startedAt: MONDAY - 3 * DAY }) as GymWorkout;
    old.entries = [{ id: 'e', exerciseId: first.exerciseId, restSec: 120, sets: [0, 1, 2].map((i) => ({ id: `s${i}`, weightKg: 60, reps: first.repMax, done: true })) }];
    await saveWorkout(database, old);

    const w = (await startPlannedSession(database, profileId, p, session, [], MONDAY)) as GymWorkout;
    expect(w.status).toBe('aktiv');
    expect(w.plan).toEqual({ planId: p.id, sessionId: session.id, label: session.label });
    expect(w.entries).toHaveLength(session.exercises.length);
    expect(w.entries[0].target).toMatchObject({ sets: first.sets, repMin: first.repMin });
    expect(w.entries[0].sets).toHaveLength(first.sets);
    expect(w.entries[0].sets[0].weightKg).toBe(65);
    expect(w.entries[0].sets[0].reps).toBe(first.repMin);
    // Läuft schon eine Einheit, wird keine zweite gestartet.
    expect((await startPlannedSession(database, profileId, p, p.sessions[1], [], MONDAY)).id).toBe(w.id);
  });

  it('leichtere Woche: ein Satz weniger, mehr Reserve', async () => {
    const { database, profileId } = await setup();
    const p = await createPlan(database, profileId, profile({ sessionsPerWeek: 2 }), MONDAY);
    const lighter = { ...p, lighterWeek: mondayKey(MONDAY) };
    expect(isLighterWeek(lighter, MONDAY + 2 * DAY)).toBe(true);
    expect(isLighterWeek(lighter, MONDAY + 8 * DAY)).toBe(false);
    const w = (await startPlannedSession(database, profileId, lighter, p.sessions[0], [], MONDAY)) as GymWorkout;
    expect(w.entries[0].sets).toHaveLength(p.sessions[0].exercises[0].sets - 1);
    expect(lighterTarget(p.sessions[0].exercises[0]).rirMin).toBe(p.sessions[0].exercises[0].rirMin + 1);
  });

  it('startet Lauf und Intervalle aus dem Plan', async () => {
    const { database, profileId } = await setup();
    const p = await createPlan(database, profileId, profile({ sessionsPerWeek: 4, experience: 'fortgeschritten', primaryGoal: 'ausdauer', goals: ['ausdauer'] }), MONDAY);
    const interval = p.sessions.find((s) => s.kind === 'intervall')!;
    const w = await startPlannedSession(database, profileId, p, interval, [], MONDAY);
    expect(w.type).toBe('intervall');
    expect(w.type === 'intervall' && w.config.rounds).toBe(interval.interval!.config.rounds);
  });

  it('Wochenübersicht: erledigt über Plan-Verknüpfung oder passende Einheit am selben Tag', async () => {
    const p = plan({ sessionsPerWeek: 2, fixedSessions: [{ id: 'f', sport: 'padel', weekday: 1, durationMin: 90 }] });
    const [a, b] = p.sessions;
    const fromPlan = { ...createWorkout('p', { type: 'gym' }, { live: false, startedAt: MONDAY + 6 * DAY }), plan: { planId: p.id, sessionId: a.id, label: a.label } } as Workout;
    const sameDay = createWorkout('p', { type: 'gym' }, { live: false, startedAt: MONDAY + b.weekday * DAY });
    const padel = createWorkout('p', { type: 'padel', kind: 'match' }, { live: false, startedAt: MONDAY + DAY });
    const week = weekOverview(p, profile({}).fixedSessions.concat([{ id: 'f', sport: 'padel', weekday: 1, durationMin: 90 }]), [fromPlan, sameDay, padel], MONDAY);
    expect(week[a.weekday].planned[0].workoutId).toBe(fromPlan.id);
    expect(week[b.weekday].planned[0].workoutId).toBe(sameDay.id);
    expect(week[1].fixed[0].workoutId).toBe(padel.id);
    // Nächste Einheit: alles erledigt -> erste Einheit nächste Woche
    const next = nextPlannedSession(p, week, MONDAY + 6 * DAY);
    expect(next?.inDays).toBe(1 + a.weekday);
  });

  it('nächste Einheit: heute oder die nächste offene', () => {
    const p = plan({ sessionsPerWeek: 2, preferredDays: [1, 4] });
    const week = weekOverview(p, [], [], MONDAY);
    expect(nextPlannedSession(p, week, MONDAY)).toMatchObject({ inDays: 1 });
    expect(nextPlannedSession(p, week, MONDAY + DAY)).toMatchObject({ inDays: 0 });
    expect(nextPlannedSession(p, week, MONDAY + 2 * DAY)).toMatchObject({ inDays: 2 });
  });

  it('Anpassung nach 6 Wochen: Hinweis, Regelmäßigkeit und neuer Block', async () => {
    const { database, profileId } = await setup();
    const data = profile({ sessionsPerWeek: 2 });
    const p = await createPlan(database, profileId, data, MONDAY);
    expect(weekOfCycle(p, MONDAY + 3 * DAY)).toBe(1);
    expect(reviewDue(p, MONDAY + 5 * 7 * DAY)).toBe(false);
    expect(reviewDue(p, MONDAY + 6 * 7 * DAY)).toBe(true);
    expect(reviewDue({ ...p, reviewSnoozedUntil: MONDAY + 50 * DAY }, MONDAY + 6 * 7 * DAY)).toBe(false);

    // 10 von 12 Einheiten erledigt
    for (let i = 0; i < 10; i++) await saveWorkout(database, createWorkout(profileId, { type: 'gym' }, { live: false, startedAt: MONDAY + i * 4 * DAY }));
    const now = MONDAY + 6 * 7 * DAY + DAY;
    const a = await adherence(database, p, now);
    expect(a).toMatchObject({ planned: 12, done: 10 });

    // Getauschte Übung bleibt erhalten
    const session = p.sessions[0];
    const swapped = await swapPlannedExercise(database, p, session.id, session.exercises[0].id, findExercise('goblet-squat'), data, [], MONDAY);
    const next = await renewPlan(database, swapped, data, a.ratio, now);
    expect(next.cycle).toBe(2);
    expect(next.volumeStep).toBe(1);
    expect(next.startDate).toBe(mondayKey(now));
    expect(next.sessions.find((s) => s.label === session.label)?.exercises[0].exerciseId).toBe('goblet-squat');
    expect((await getActivePlan(database, profileId))?.id).toBe(next.id);
  });

  it('Übung tauschen und Tag ändern', async () => {
    const { database, profileId } = await setup();
    const data = profile({ sessionsPerWeek: 2 });
    const p = await createPlan(database, profileId, data, MONDAY);
    const planned = p.sessions[0].exercises.find((e) => findExercise(e.exerciseId).compound)!;
    const options = swapOptions(planned, data, EXERCISES);
    expect(options.length).toBeGreaterThan(0);
    expect(options.every((e) => e.muscle === SLOTS[planned.slot].muscle || SLOTS[planned.slot].candidates.includes(e.id))).toBe(true);
    const iso = findExercise('beinstrecker');
    const swapped = await swapPlannedExercise(database, p, p.sessions[0].id, planned.id, iso, data, [], MONDAY);
    expect(swapped.sessions[0].exercises.find((e) => e.id === planned.id)).toMatchObject({ exerciseId: 'beinstrecker', repMin: 10, repMax: 15 });

    const [s0, s1] = swapped.sessions;
    const moved = await moveSession(database, swapped, s0.id, s1.weekday, MONDAY);
    expect(moved.sessions.find((s) => s.id === s0.id)?.weekday).toBe(s1.weekday);
    expect(moved.sessions.find((s) => s.id === s1.id)?.weekday).toBe(s0.weekday);
  });

  it('Backup-Rundreise enthält den Plan', async () => {
    const { database, profileId } = await setup();
    const p = await createPlan(database, profileId, profile({ sessionsPerWeek: 3 }), MONDAY);
    const { bytes, manifest } = await createBackup(database, '0.4.0', 5000);
    expect(manifest.counts.plans).toBe(1);
    const target = new FitnessDB(`plan-ziel-${Math.random()}`);
    await ensureProfile(target, 2000);
    await restoreBackup(target, readBackup(bytes, target));
    const restored = await getActivePlan(target, profileId);
    expect(restored?.id).toBe(p.id);
    expect(restored?.sessions).toEqual(p.sessions);
    await Dexie.delete(target.name);
  });
});
