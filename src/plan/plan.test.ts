import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { FitnessDB } from '../db/db';
import { ensureProfile } from '../db/init';
import { createBackup, readBackup, restoreBackup } from '../db/backup';
import { EXERCISES, findExercise, hasExercise } from '../training/exercises';
import { createWorkout, exerciseHistory, saveWorkout } from '../training/repo';
import type { GymSet, GymWorkout, Workout } from '../training/model';
import type { Plan } from './model';
import { PROGRAM_DAYS, PROGRAM_ID, PROGRAM_WEEKS, WEEKLY_SETS, programSlot } from './program';
import { isStalled, suggestNext, weightIncrement } from './progression';
import {
  buildProgramPlan,
  getActivePlan,
  hasOldPlan,
  isLighterWeek,
  legDaysTooClose,
  lighterTarget,
  mondayKey,
  moveSession,
  nextPlannedSession,
  planEnd,
  planFinished,
  startPlannedSession,
  startProgram,
  swapOptions,
  swapPlannedExercise,
  weekOfPlan,
  weekOverview,
  weeklySets,
} from './repo';
import { SOURCES } from './sources';
import { describePlanned, exerciseNumbers, exerciseWhy, formatRestRange } from './ui';
import { WHY } from './why';

const DAY = 24 * 60 * 60 * 1000;
/** Montag, 14.12.2026, 10:00 Uhr (lokale Zeit) – erster Tag des Plans laut Dokument */
const MONDAY = new Date(2026, 11, 14, 10, 0).getTime();

function plan(): Plan {
  let i = 0;
  return buildProgramPlan('p', MONDAY, () => `id${i++}`);
}

/*
 * Der Plan aus dem Dokument „Trainingsplan Sommer 2027 – Fokus Brust & Arme“, Abschnitt
 * „Trainingseinheiten im Detail“ – hier unabhängig von program.ts noch einmal abgeschrieben,
 * damit ein Tippfehler in einer der beiden Stellen auffällt.
 * Format: Platz, Übung, Sätze × Wdh., RIR, Pause in Sekunden (Spanne mit "-").
 */
const DOC: Record<string, string[]> = {
  'Oberkörper A – Brust-Fokus|0|70': [
    'oka-1 schraegbank-kh 3x6-10 1-2 120-180',
    'oka-2 bankdruecken-lh 3x6-10 1-2 120-180',
    'oka-3 kabel-fliegende 3x10-15 0-1 90',
    'oka-4 rudern-maschine 3x8-12 1-2 120',
    'oka-5 seitheben-kabel 3x12-20 0-1 90',
    'oka-6 trizeps-ueberkopf-kabel 3x10-15 0-1 90',
  ],
  'Unterkörper A – Oberschenkel vorne|1|60': [
    'uka-1 kniebeuge 3x6-10 1-2 180',
    'uka-2 rumaenisches-kreuzheben 3x8-10 2-2 120-180',
    'uka-3 beinstrecker 3x10-15 0-1 90',
    'uka-4 beinbeuger-sitzend 3x10-15 0-1 90',
    'uka-5 wadenheben 3x10-15 0-1 90',
    'uka-6 kabel-crunch 3x10-15 1-1 60',
  ],
  'Oberkörper B – Rücken & Arme|3|70': [
    'okb-1 klimmzuege 3x6-10 1-2 120-180',
    'okb-2 rudern-kabel 3x8-12 1-2 120',
    'okb-3 brustpresse 2x8-12 1-1 120',
    'okb-4 schraegbank-curls 3x8-12 0-1 90',
    'okb-5 stirndruecken 3x8-12 1-1 90',
    'okb-6 hammercurls 2x10-15 0-1 60',
    'okb-7 seitheben 2x12-20 0-1 60',
    'okb-8 reverse-butterfly 2x12-20 0-1 60',
  ],
  'Unterkörper B – Hüfte, Gesäß, Rumpf|4|60': [
    'ukb-1 bulgarische-kniebeuge 3x8-12 1-2 120',
    'ukb-2 beinpresse 3x10-15 1-1 120',
    'ukb-3 beinbeuger-liegend 3x10-12 0-1 90',
    'ukb-4 hip-thrust 3x8-12 1-1 120',
    'ukb-5 wadenheben-sitzend 3x12-20 0-1 60',
    'ukb-6 beinheben-haengend 3x8-15 1-1 60',
  ],
  'Brust & Arme – Spezialisierung|5|60': [
    'ba-1 dips 3x6-12 1-2 120',
    'ba-2 butterfly 3x10-15 0-1 90',
    'ba-3a kabelcurls-hinten 3x10-15 0-1 0',
    'ba-3b trizeps-ueberkopf-kabel-einarmig 3x10-15 0-1 90',
    'ba-4 scottcurls 2x10-15 0-0 90',
    'ba-5 seitheben-kabel 3x12-20 0-1 60',
  ],
};

/** Tauschliste aus dem Dokument (Original → Alternative 1, Alternative 2). */
const SWAP_LIST: [string, string, string][] = [
  ['schraegbank-kh', 'schraegbank-multipresse', 'schraeg-brustpresse'],
  ['bankdruecken-lh', 'bankdruecken-kh', 'brustpresse'],
  ['kabel-fliegende', 'butterfly', 'fliegende-kh'],
  ['dips', 'negativ-bankdruecken', 'brustpresse'],
  ['schraegbank-curls', 'kabelcurls-hinten', 'spider-curls'],
  ['scottcurls', 'konzentrationscurls', 'bizeps-kabel'],
  ['trizeps-ueberkopf-kabel', 'trizeps-ueberkopf', 'french-press-sz'],
  ['stirndruecken', 'jm-press', 'trizeps-kabel'],
  ['klimmzuege', 'latzug', 'latzug-einarmig'],
  ['kniebeuge', 'hackenschmidt', 'pendel-kniebeuge'],
  ['rumaenisches-kreuzheben', 'hyperextension-45', 'good-morning'],
];

describe('Fester Plan „Sommer 2027“: Daten wie im Dokument', () => {
  it('5 Krafttage an Mo, Di, Do, Fr, Sa mit Übungen, Sätzen, Wiederholungen, RIR und Pausen wie im Dokument', () => {
    const days = Object.entries(DOC);
    expect(PROGRAM_DAYS.map((d) => d.weekday)).toEqual([0, 1, 3, 4, 5]);
    expect(PROGRAM_DAYS).toHaveLength(days.length);
    days.forEach(([head, rows], i) => {
      const [label, weekday, minutes] = head.split('|');
      const day = PROGRAM_DAYS[i];
      expect(day.label).toBe(label);
      expect(day.weekday).toBe(Number(weekday));
      expect(day.minutes).toBe(Number(minutes));
      expect(day.slots).toHaveLength(rows.length);
      rows.forEach((row, j) => {
        const [key, exerciseId, sr, rir, rest] = row.split(' ');
        const [sets, reps] = sr.split('x');
        const [repMin, repMax] = reps.split('-').map(Number);
        const [rirMin, rirMax] = rir.split('-').map(Number);
        const [restSec, restMaxSec] = rest.split('-').map(Number);
        expect(day.slots[j], row).toMatchObject({ key, exerciseId, sets: Number(sets), repMin, repMax, rirMin, rirMax, restSec });
        expect(day.slots[j].restMaxSec, row).toBe(restMaxSec);
        expect(day.slots[j].note.length, row).toBeGreaterThan(5);
      });
    });
  });

  it('Bulgarische Split Squats je Bein, Supersatz 3a/3b am Samstag, Beintage Di und Fr', () => {
    expect(programSlot('ukb-1')?.perSide).toBe(true);
    expect(programSlot('ba-3a')?.superset).toBe('ba-3');
    expect(programSlot('ba-3b')?.superset).toBe('ba-3');
    expect(PROGRAM_DAYS.filter((d) => d.legs).map((d) => d.weekday)).toEqual([1, 4]);
    expect(PROGRAM_DAYS.find((d) => d.key === 'ba')?.tip).toContain('Schmerz ist kein Trainingsreiz');
  });

  it('alle Übungen und Alternativen gibt es in der Übungsliste, ohne Doppelte', () => {
    const ids = new Set(EXERCISES.map((e) => e.id));
    expect(ids.size).toBe(EXERCISES.length);
    for (const d of PROGRAM_DAYS)
      for (const s of d.slots) {
        expect(hasExercise(s.exerciseId), s.key).toBe(true);
        for (const a of s.alternatives) expect(hasExercise(a), `${s.key} -> ${a}`).toBe(true);
        expect(s.alternatives, s.key).not.toContain(s.exerciseId);
        expect(new Set(s.alternatives).size, s.key).toBe(s.alternatives.length);
      }
    for (const e of EXERCISES) {
      expect(e.name.length, e.id).toBeGreaterThan(2);
      expect(e.hint.length, e.id).toBeGreaterThan(20);
    }
  });

  it('enthält die Tauschliste aus dem Dokument', () => {
    for (const [original, a1, a2] of SWAP_LIST) {
      const slots = PROGRAM_DAYS.flatMap((d) => d.slots).filter((s) => s.exerciseId === original);
      expect(slots.length, original).toBeGreaterThan(0);
      for (const s of slots) expect(s.alternatives.slice(0, 2), s.key).toEqual([a1, a2]);
    }
  });

  it('Sätze pro Woche wie in der Tabelle des Dokuments (direkt voll, mithelfend halb)', () => {
    const sets = weeklySets(plan());
    for (const row of WEEKLY_SETS) {
      if (!row.muscle) continue;
      const direct = plan()
        .sessions.flatMap((s) => s.exercises)
        .filter((e) => findExercise(e.exerciseId).muscle === row.muscle)
        .reduce((n, e) => n + e.sets, 0);
      expect(direct, row.label).toBe(row.direct);
      if (row.muscle === 'trizeps' || row.muscle === 'bizeps' || row.muscle === 'po') expect(sets.get(row.muscle), row.label).toBe(row.direct + (row.indirect ?? 0));
    }
    // Seitliche Schulter: alle Varianten Seitheben; Rücken: Rücken-Übungen + Reverse Flys.
    const all = plan().sessions.flatMap((s) => s.exercises);
    expect(all.filter((e) => e.exerciseId.startsWith('seitheben')).reduce((n, e) => n + e.sets, 0)).toBe(8);
    expect(all.filter((e) => findExercise(e.exerciseId).muscle === 'ruecken' || e.exerciseId === 'reverse-butterfly').reduce((n, e) => n + e.sets, 0)).toBe(11);
  });

  it('Brust und Arme je an 3 Tagen (wie in der Tabelle, mithelfend mitgezählt), höchstens 10 direkte Sätze pro Muskel und Tag', () => {
    const p = plan();
    for (const muscle of ['brust', 'bizeps', 'trizeps'] as const) {
      const days = p.sessions.filter((s) =>
        s.exercises.some((e) => {
          const ex = findExercise(e.exerciseId);
          return ex.muscle === muscle || (ex.secondary ?? []).includes(muscle);
        }),
      );
      expect(days.length, muscle).toBe(3);
    }
    // Trizeps sogar an 3 Tagen direkt (Über-Kopf-Strecken Mo und Sa, Skull Crushers Do).
    expect(p.sessions.filter((s) => s.exercises.some((e) => findExercise(e.exerciseId).muscle === 'trizeps')).length).toBe(3);
    for (const s of p.sessions) {
      const perMuscle = new Map<string, number>();
      for (const e of s.exercises) {
        const m = findExercise(e.exerciseId).muscle;
        perMuscle.set(m, (perMuscle.get(m) ?? 0) + e.sets);
      }
      for (const [m, n] of perMuscle) expect(n, `${s.label} ${m}`).toBeLessThanOrEqual(10);
    }
  });
});

describe('Warum? und Quellen', () => {
  it('jeder Tag und jede Übung hat Begründungen, und jede Begründung existiert', () => {
    const p = plan();
    for (const id of [...p.why, ...p.sessions.flatMap((s) => s.why)]) expect(WHY[id]).toBeDefined();
    for (const s of p.sessions) {
      expect(s.why.length).toBeGreaterThan(0);
      for (const e of s.exercises) for (const id of exerciseWhy(findExercise(e.exerciseId), e)) expect(WHY[id], id).toBeDefined();
    }
    for (const d of PROGRAM_DAYS) for (const s of d.slots) for (const id of s.why ?? []) expect(WHY[id], id).toBeDefined();
  });
  it('besondere Gründe stehen bei den passenden Übungen', () => {
    const p = plan();
    const whyOf = (slot: string) => {
      const e = p.sessions.flatMap((s) => s.exercises).find((x) => x.slot === slot)!;
      return exerciseWhy(findExercise(e.exerciseId), e);
    };
    expect(whyOf('oka-1')).toContain('upperChest');
    expect(whyOf('oka-6')).toContain('tricepsOverhead');
    expect(whyOf('uka-4')).toContain('legCurlSeated');
    expect(whyOf('ba-4')).toContain('bicepsRegions');
    expect(whyOf('ba-4')).toContain('rirIsolation');
    expect(whyOf('oka-1')).toContain('rir');
  });
  it('Begründungen sind kurz (höchstens 3 Sätze) und verweisen auf Quellen oder sind als Regel markiert', () => {
    for (const [id, why] of Object.entries(WHY)) {
      const sentences = why.text.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ])/).length;
      expect(sentences, id).toBeLessThanOrEqual(3);
      expect(why.sources.length > 0 || ('rule' in why && why.rule), id).toBeTruthy();
      for (const s of why.sources) expect(SOURCES[s], `${id} -> ${s}`).toBeDefined();
    }
  });
  it('Trizeps über Kopf: 1,4-mal (nicht 1,5)', () => {
    expect(WHY.tricepsOverhead.text).toContain('1,4-mal');
  });
  it('jede Quelle steht auch in QUELLEN.md', () => {
    const md = readFileSync(new URL('../../QUELLEN.md', import.meta.url), 'utf8');
    for (const [id, s] of Object.entries(SOURCES)) {
      expect(md, id).toContain(s.title);
      if ('link' in s && s.link) expect(md, id).toContain(s.link);
    }
  });
});

describe('Anzeige', () => {
  it('Pausen wie im Dokument', () => {
    expect(formatRestRange(120, 180)).toBe('2–3 Min.');
    expect(formatRestRange(90)).toBe('1,5 Min.');
    expect(formatRestRange(60)).toBe('1 Min.');
    expect(formatRestRange(180)).toBe('3 Min.');
    expect(formatRestRange(0)).toBe('ohne Pause');
    expect(formatRestRange(45)).toBe('45 Sek.');
  });
  it('Ziel-Text mit „je Bein“ und Supersatz', () => {
    const p = plan();
    const split = p.sessions[3].exercises[0];
    expect(describePlanned(split, findExercise(split.exerciseId))).toBe('3 × 8–12 Wdh. je Bein · RIR 1–2 · Pause 2 Min.');
    const a = p.sessions[4].exercises[2];
    expect(describePlanned(a, findExercise(a.exerciseId))).toBe('3 × 10–15 Wdh. · RIR 0–1 · Supersatz');
  });
  it('Nummern wie im Dokument: 1, 2, 3a, 3b, 4, 5', () => {
    const sa = plan().sessions[4].exercises;
    const n = exerciseNumbers(sa);
    expect(sa.map((e) => n.get(e.id))).toEqual(['1', '2', '3a', '3b', '4', '5']);
  });
});

describe('Gewichts-Vorschläge (doppelte Progression, Gewichtssprünge laut Plan)', () => {
  const target = { sets: 3, repMin: 6, repMax: 10, rirMin: 1, rirMax: 2 };
  const sets = (weight: number | undefined, reps: number[]): GymSet[] => reps.map((r, i) => ({ id: `s${i}`, weightKg: weight, reps: r, done: true }));
  const last = (weight: number | undefined, reps: number[], daysAgo = 3) => ({ startedAt: MONDAY - daysAgo * DAY, sets: sets(weight, reps) });
  const bench = findExercise('bankdruecken-lh');
  const incline = findExercise('schraegbank-kh');
  const squat = findExercise('kniebeuge');
  const legPress = findExercise('beinpresse');
  const extension = findExercise('beinstrecker');
  const cable = findExercise('seitheben-kabel');

  it('erstes Mal: Gewicht für das untere Ende mit Ziel-Reserve', () => {
    const s = suggestNext(bench, target, undefined, MONDAY);
    expect(s.kind).toBe('erstes');
    expect(s.weightKg).toBeUndefined();
    expect(s.text).toContain('6 saubere Wiederholungen');
    expect(s.text).toContain('1–2');
  });
  it('Oberkörper und kleine Übungen: +1–2,5 kg bzw. nächste Kurzhantel', () => {
    expect(weightIncrement(bench, 80)).toBe(2.5);
    expect(weightIncrement(incline, 30)).toBe(2);
    expect(weightIncrement(cable, 10)).toBe(2.5);
    expect(weightIncrement(extension, 60)).toBe(2.5);
    const s = suggestNext(bench, target, last(80, [10, 10, 10]), MONDAY);
    expect(s).toMatchObject({ kind: 'mehr', weightKg: 82.5, reps: 6 });
    expect(s.text).toContain('+2,5 kg');
    expect(suggestNext(incline, target, last(30, [10, 10, 10]), MONDAY).weightKg).toBe(32);
  });
  it('Beine und Grundübungen: +2,5–5 kg', () => {
    expect(weightIncrement(squat, 40)).toBe(2.5);
    expect(weightIncrement(squat, 80)).toBe(5);
    expect(weightIncrement(squat, 100)).toBe(5);
    expect(weightIncrement(legPress, 200)).toBe(5);
    expect(suggestNext(squat, target, last(100, [10, 10, 10]), MONDAY).weightKg).toBe(105);
  });
  it('noch nicht alle Sätze oben: gleiches Gewicht, eine Wiederholung mehr', () => {
    expect(suggestNext(bench, target, last(60, [10, 9, 8]), MONDAY)).toMatchObject({ kind: 'gleich', weightKg: 60, reps: 10 });
    expect(suggestNext(bench, target, last(60, [10, 10]), MONDAY).kind).toBe('gleich');
  });
  it('überall unter dem Bereich: einen Schritt leichter; nach Pause weniger; leichtere Woche ohne Steigern', () => {
    expect(suggestNext(bench, target, last(60, [5, 4, 4]), MONDAY)).toMatchObject({ kind: 'weniger', weightKg: 57.5 });
    expect(suggestNext(bench, target, last(60, [8, 8, 8], 20), MONDAY)).toMatchObject({ kind: 'pause', weightKg: 52.5 });
    expect(suggestNext(bench, target, last(60, [10, 10, 10]), MONDAY, true)).toMatchObject({ kind: 'leicht', weightKg: 60 });
  });
  it('Körpergewicht (Dips, Klimmzüge): erst Wiederholungen, dann Zusatzgewicht', () => {
    const dips = findExercise('dips');
    expect(suggestNext(dips, { ...target, repMax: 12 }, last(undefined, [9, 8, 8]), MONDAY)).toMatchObject({ kind: 'koerper', reps: 10 });
    expect(suggestNext(dips, { ...target, repMax: 12 }, last(undefined, [12, 12, 12]), MONDAY).text).toContain('Zusatzgewicht');
  });
  it('kein Fortschritt seit 3 Einheiten: Hinweis zum Tauschen', () => {
    const at = (d: number, w: number, reps: number[]) => ({ startedAt: MONDAY + d * DAY, sets: sets(w, reps) });
    expect(isStalled(bench, [at(0, 60, [8, 8, 8]), at(7, 60, [8, 8, 7]), at(14, 60, [8, 8, 8]), at(21, 57.5, [9, 9, 9])])).toBe(true);
    expect(isStalled(bench, [at(0, 60, [8, 8, 8]), at(7, 60, [8, 8, 7]), at(14, 60, [9, 8, 8]), at(21, 60, [8, 8, 8])])).toBe(false);
    expect(isStalled(bench, [at(0, 60, [8, 8, 8]), at(7, 60, [8, 8, 8]), at(14, 62.5, [6, 6, 6])])).toBe(false);
    expect(isStalled(bench, [at(7, 60, [8, 8, 8]), at(14, 60, [8, 8, 8]), at(21, 60, [8, 8, 8])])).toBe(false);
    expect(isStalled(findExercise('unterarmstuetz'), [at(0, 0, [30]), at(7, 0, [30]), at(14, 0, [30]), at(21, 0, [30])])).toBe(false);
  });
});

describe('Plan in der Datenbank', () => {
  async function setup() {
    const database = new FitnessDB(`plan-${Math.random()}`);
    const profileId = await ensureProfile(database, 1000);
    return { database, profileId };
  }

  it('startet den Plan in der aktuellen Woche und ersetzt ältere Pläne aus dem Baukasten', async () => {
    const { database, profileId } = await setup();
    // Älterer Plan (bis Version 1.2): kein Feld `program`.
    const old = { ...plan(), id: 'alt-aktiv', profileId, program: undefined, name: 'Brust & Arme' };
    const saved = { ...old, id: 'alt-gespeichert', status: 'gespeichert' as const };
    await database.plans.bulkAdd([old, saved]);
    expect(await getActivePlan(database, profileId)).toBeUndefined();
    expect(await hasOldPlan(database, profileId)).toBe(true);

    const p = await startProgram(database, profileId, MONDAY + 2 * DAY);
    expect(p.startDate).toBe('2026-12-14');
    expect(p.program).toBe(PROGRAM_ID);
    expect(p.sessions).toHaveLength(5);
    expect((await getActivePlan(database, profileId))?.id).toBe(p.id);
    expect((await database.plans.get('alt-aktiv'))?.status).toBe('alt');
    expect((await database.plans.get('alt-gespeichert'))?.status).toBe('alt');
    expect(await hasOldPlan(database, profileId)).toBe(false);

    // Neu starten: wieder Woche 1, der vorige Plan wird archiviert.
    const again = await startProgram(database, profileId, MONDAY + 30 * DAY);
    expect(again.startDate).toBe(mondayKey(MONDAY + 30 * DAY));
    expect((await database.plans.get(p.id))?.status).toBe('alt');
  });

  it('28 Wochen: 14.12.2026 bis 27.06.2027', () => {
    const p = plan();
    expect(weekOfPlan(p, MONDAY)).toBe(1);
    expect(weekOfPlan(p, MONDAY + 6 * DAY)).toBe(1);
    expect(weekOfPlan(p, MONDAY + 7 * DAY)).toBe(2);
    const end = new Date(planEnd(p));
    expect([end.getFullYear(), end.getMonth() + 1, end.getDate()]).toEqual([2027, 6, 27]);
    expect(planFinished(p, end.getTime() + 12 * 60 * 60 * 1000)).toBe(false);
    expect(planFinished(p, end.getTime() + 36 * 60 * 60 * 1000)).toBe(true);
    expect(weekOfPlan(p, end.getTime())).toBe(PROGRAM_WEEKS);
  });

  it('startet eine Einheit mit Zielen, Ausführung, Supersatz und Gewichts-Vorschlag', async () => {
    const { database, profileId } = await setup();
    const p = await startProgram(database, profileId, MONDAY);
    const monday = p.sessions[0];
    const first = monday.exercises[0];
    const old = createWorkout(profileId, { type: 'gym' }, { live: false, startedAt: MONDAY - 3 * DAY }) as GymWorkout;
    old.entries = [{ id: 'e', exerciseId: first.exerciseId, restSec: 120, sets: [0, 1, 2].map((i) => ({ id: `s${i}`, weightKg: 30, reps: first.repMax, done: true })) }];
    await saveWorkout(database, old);

    const w = (await startPlannedSession(database, profileId, p, monday, [], MONDAY)) as GymWorkout;
    expect(w.plan).toEqual({ planId: p.id, sessionId: monday.id, label: 'Oberkörper A – Brust-Fokus' });
    expect(w.entries).toHaveLength(6);
    expect(w.entries[0].target).toMatchObject({ sets: 3, repMin: 6, repMax: 10, rirMin: 1, rirMax: 2 });
    expect(w.entries[0].target?.note).toContain('Dehnung');
    expect(w.entries[0].restSec).toBe(120);
    expect(w.entries[0].sets[0]).toMatchObject({ weightKg: 32, reps: 6 });
    // Läuft schon eine Einheit, wird keine zweite gestartet.
    expect((await startPlannedSession(database, profileId, p, p.sessions[1], [], MONDAY)).id).toBe(w.id);
    await saveWorkout(database, { ...w, status: 'fertig' });

    const sat = (await startPlannedSession(database, profileId, p, p.sessions[4], [], MONDAY + 5 * DAY)) as GymWorkout;
    expect(sat.entries[2].restSec).toBe(0);
    expect(sat.entries[2].target?.superset).toContain('ohne Pause');
    expect(sat.entries[3].target?.superset).toContain('Pause erst nach dieser Übung');
    const fri = p.sessions[3];
    await saveWorkout(database, { ...sat, status: 'fertig' });
    const fw = (await startPlannedSession(database, profileId, p, fri, [], MONDAY + 4 * DAY)) as GymWorkout;
    expect(fw.entries[0].target?.perSide).toBe(true);
  });

  it('leichtere Woche: ein Satz weniger, mehr Reserve', async () => {
    const { database, profileId } = await setup();
    const p = await startProgram(database, profileId, MONDAY);
    const lighter = { ...p, lighterWeek: mondayKey(MONDAY) };
    expect(isLighterWeek(lighter, MONDAY + 2 * DAY)).toBe(true);
    expect(isLighterWeek(lighter, MONDAY + 8 * DAY)).toBe(false);
    const w = (await startPlannedSession(database, profileId, lighter, p.sessions[0], [], MONDAY)) as GymWorkout;
    expect(w.entries[0].sets).toHaveLength(2);
    expect(lighterTarget(p.sessions[0].exercises[0]).rirMin).toBe(2);
  });

  it('Tauschen: Tauschliste zuerst, Ziele bleiben, Ausführung nur bei der Original-Übung', async () => {
    const { database, profileId } = await setup();
    const p = await startProgram(database, profileId, MONDAY);
    const session = p.sessions[0];
    const flys = session.exercises[2];
    const options = swapOptions(flys, EXERCISES);
    expect(options.plan.map((e) => e.id)).toEqual(['butterfly', 'fliegende-kh']);
    expect(options.more.every((e) => e.muscle === 'brust' && !e.compound)).toBe(true);
    expect(options.more.map((e) => e.id)).not.toContain('kabel-fliegende');

    const swapped = await swapPlannedExercise(database, p, session.id, flys.id, findExercise('butterfly'), MONDAY);
    const after = swapped.sessions[0].exercises[2];
    expect(after).toMatchObject({ exerciseId: 'butterfly', sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 90 });
    expect(after.note).toBeUndefined();
    // Original steht jetzt oben in der Liste und bringt die Ausführung zurück.
    expect(swapOptions(after, EXERCISES).plan.map((e) => e.id)).toEqual(['kabel-fliegende', 'fliegende-kh']);
    const back = await swapPlannedExercise(database, swapped, session.id, flys.id, findExercise('kabel-fliegende'), MONDAY);
    expect(back.sessions[0].exercises[2].note).toBe(programSlot('oka-3')?.note);
    expect((await getActivePlan(database, profileId))?.sessions[0].exercises[2].exerciseId).toBe('kabel-fliegende');
  });

  it('Tag ändern und Hinweis bei Beintagen direkt hintereinander', async () => {
    const { database, profileId } = await setup();
    const p = await startProgram(database, profileId, MONDAY);
    expect(legDaysTooClose(p)).toBe(false);
    const fri = p.sessions.find((s) => s.day === 'ukb')!;
    // Fr -> Mi: Di und Mi wären Beintage hintereinander.
    const moved = await moveSession(database, p, fri.id, 2, MONDAY);
    expect(moved.sessions.find((s) => s.id === fri.id)?.weekday).toBe(2);
    expect(legDaysTooClose(moved)).toBe(true);
    // Mi -> So: So und Di haben den Montag dazwischen.
    const sunday = await moveSession(database, moved, fri.id, 6, MONDAY);
    expect(legDaysTooClose(sunday)).toBe(false);
    // Auf einen Tag mit Einheit: beide tauschen.
    const sat = sunday.sessions.find((s) => s.day === 'ba')!;
    const swapped = await moveSession(database, sunday, sat.id, 0, MONDAY);
    expect(swapped.sessions.find((s) => s.day === 'oka')?.weekday).toBe(5);
    expect(swapped.sessions.find((s) => s.day === 'ba')?.weekday).toBe(0);
  });

  it('Wochenübersicht und nächste Einheit', () => {
    const p = plan();
    const [mo, di] = p.sessions;
    const fromPlan = { ...createWorkout('p', { type: 'gym' }, { live: false, startedAt: MONDAY + 2 * DAY }), plan: { planId: p.id, sessionId: mo.id, label: mo.label } } as Workout;
    const sameDay = createWorkout('p', { type: 'gym' }, { live: false, startedAt: MONDAY + DAY });
    const padel = createWorkout('p', { type: 'padel', kind: 'match' }, { live: false, startedAt: MONDAY + 2 * DAY });
    const week = weekOverview(p, [{ id: 'f', sport: 'padel', weekday: 2, durationMin: 90 }], [fromPlan, sameDay, padel], MONDAY);
    expect(week[0].planned[0].workoutId).toBe(fromPlan.id);
    expect(week[1].planned[0].workoutId).toBe(sameDay.id);
    expect(week[2].fixed[0].workoutId).toBe(padel.id);
    expect(week[6].planned).toHaveLength(0);
    expect(nextPlannedSession(p, week, MONDAY + 2 * DAY)).toMatchObject({ inDays: 1, session: { day: 'okb' } });
    expect(nextPlannedSession(p, weekOverview(p, [], [], MONDAY), MONDAY)).toMatchObject({ inDays: 0, session: { id: mo.id } });
    expect(nextPlannedSession(p, weekOverview(p, [], [], MONDAY), MONDAY + 6 * DAY)).toMatchObject({ inDays: 1, session: { id: mo.id } });
    expect(di.label).toBe('Unterkörper A – Oberschenkel vorne');
  });

  it('merkt sich frühere Einheiten je Übung (für „kein Fortschritt“)', async () => {
    const { database, profileId } = await setup();
    for (const d of [0, 7, 14]) {
      const w = createWorkout(profileId, { type: 'gym' }, { live: false, startedAt: MONDAY + d * DAY }) as GymWorkout;
      w.entries = [{ id: `e${d}`, exerciseId: 'dips', restSec: 120, sets: [{ id: 's', reps: 8, done: true }] }];
      await saveWorkout(database, w);
    }
    const h = await exerciseHistory(database, profileId, ['dips'], MONDAY + 30 * DAY);
    expect(h.sessions.get('dips')?.map((s) => s.startedAt)).toEqual([MONDAY, MONDAY + 7 * DAY, MONDAY + 14 * DAY]);
  });

  it('Backup-Rundreise enthält den Plan mit getauschter Übung', async () => {
    const { database, profileId } = await setup();
    const started = await startProgram(database, profileId, MONDAY);
    const p = await swapPlannedExercise(database, started, started.sessions[0].id, started.sessions[0].exercises[0].id, findExercise('schraegbank-multipresse'), MONDAY);
    const { bytes, manifest } = await createBackup(database, '2.0.0', 5000);
    expect(manifest.counts.plans).toBe(1);
    const target = new FitnessDB(`plan-ziel-${Math.random()}`);
    await ensureProfile(target, 2000);
    await restoreBackup(target, readBackup(bytes, target));
    const restored = await getActivePlan(target, profileId);
    expect(restored?.id).toBe(p.id);
    expect(restored?.sessions).toEqual(p.sessions);
    expect(restored?.sessions[0].exercises[0].exerciseId).toBe('schraegbank-multipresse');
    await Dexie.delete(target.name);
  });
});
