import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { FitnessDB } from '../db/db';
import { ensureProfile } from '../db/init';
import { createBackup, readBackup, restoreBackup } from '../db/backup';
import { findExercise, EXERCISES } from './exercises';
import { estimate1RM, recordFor, recordsInWorkout, describeRecord, formatSet } from './records';
import {
  BUILTIN_TEMPLATES,
  buildPhases,
  catchUp,
  completedRounds,
  describeConfig,
  nextPhase,
  pauseState,
  phaseRemainingMs,
  resumeState,
  totalDurationSec,
  validateConfig,
} from './intervals';
import { createWorkout, exerciseHistory, finishedCopy, getActiveWorkout, listWorkouts, saveWorkout } from './repo';
import type { GymWorkout, IntervalConfig } from './model';
import { formatClock, formatDuration, formatPace, paceSecPerKm, parseClock } from '../lib/time';

const bank = findExercise('bankdruecken-lh');
const plank = findExercise('unterarmstuetz');
const pullup = findExercise('klimmzuege');

describe('Übungsbibliothek', () => {
  it('hat eindeutige IDs und Hinweise', () => {
    const ids = EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(EXERCISES.length).toBeGreaterThanOrEqual(40);
    for (const e of EXERCISES) expect(e.hint.length).toBeGreaterThan(20);
  });
  it('liefert für unbekannte IDs einen Platzhalter', () => {
    expect(findExercise('gibt-es-nicht').name).toBe('Unbekannte Übung');
  });
});

describe('Zeit', () => {
  it('formatiert und liest Zeiten', () => {
    expect(formatClock(75)).toBe('1:15');
    expect(formatClock(3725)).toBe('1:02:05');
    expect(parseClock('27:30')).toBe(1650);
    expect(parseClock('1:02:05')).toBe(3725);
    expect(parseClock('45')).toBe(2700);
    expect(parseClock('')).toBeUndefined();
    expect(parseClock('5:75')).toBeNaN();
    expect(formatDuration(3720)).toBe('1 Std. 2 Min.');
    expect(formatDuration(2700)).toBe('45 Min.');
  });
  it('berechnet das Tempo', () => {
    expect(formatPace(paceSecPerKm(1650, 5.2))).toBe('5:17 /km');
    expect(formatPace(paceSecPerKm(1650, 0))).toBe('–');
  });
});

describe('Bestleistungen', () => {
  it('schätzt das 1RM nach Epley', () => {
    expect(estimate1RM(100, 1)).toBe(100);
    expect(estimate1RM(60, 10)).toBeCloseTo(80);
    expect(estimate1RM(60, 15)).toBeUndefined();
  });

  it('erkennt schwerstes Gewicht, 1RM und Wiederholungen', () => {
    const prev = [
      { weightKg: 60, reps: 8 },
      { weightKg: 60, reps: 8 },
      { weightKg: 50, reps: 12 },
    ];
    expect(recordFor({ weightKg: 62.5, reps: 5 }, prev, bank)).toBe('gewicht');
    expect(recordFor({ weightKg: 60, reps: 10 }, prev, bank)).toBe('e1rm');
    expect(recordFor({ weightKg: 60, reps: 8 }, prev, bank)).toBeNull();
    // 55 kg × 13: mehr Wiederholungen als je mit ≥ 55 kg, aber über 12 Wdh. kein 1RM
    expect(recordFor({ weightKg: 55, reps: 13 }, prev, bank)).toBe('wdh');
    expect(recordFor({ weightKg: 40, reps: 12 }, prev, bank)).toBeNull();
  });

  it('beim ersten Mal gibt es keine Bestleistung', () => {
    expect(recordFor({ weightKg: 100, reps: 5 }, [], bank)).toBeNull();
  });

  it('Körpergewicht und Zeit', () => {
    expect(recordFor({ reps: 9 }, [{ reps: 8 }], pullup)).toBe('wdh');
    expect(recordFor({ weightKg: 5, reps: 5 }, [{ reps: 8 }], pullup)).toBe('gewicht');
    expect(recordFor({ reps: 75 }, [{ reps: 60 }], plank)).toBe('zeit');
    expect(describeRecord('zeit', { reps: 75 }, plank)).toBe('Am längsten gehalten: 1:15');
    expect(describeRecord('e1rm', { weightKg: 60, reps: 9 }, bank)).toBe('Geschätztes Maximum: 78 kg (aus 60 kg × 9)');
    expect(formatSet({ weightKg: 62.5, reps: 8 }, bank)).toBe('62,5 kg × 8');
    expect(formatSet({ reps: 8 }, pullup)).toBe('8 Wdh.');
  });

  it('zählt innerhalb einer Einheit nur einmal', () => {
    const workout = {
      entries: [
        {
          id: 'e1',
          exerciseId: 'bankdruecken-lh',
          restSec: 120,
          sets: [
            { id: 's1', weightKg: 62.5, reps: 5, done: true },
            { id: 's2', weightKg: 62.5, reps: 5, done: true },
            { id: 's3', weightKg: 62.5, reps: 6, done: true },
            { id: 's4', weightKg: 70, reps: 1, done: false },
          ],
        },
      ],
    };
    const records = recordsInWorkout(workout, new Map([['bankdruecken-lh', [{ weightKg: 60, reps: 8 }]]]), findExercise);
    expect(records.get('s1')).toBe('gewicht');
    expect(records.has('s2')).toBe(false);
    expect(records.get('s3')).toBe('wdh');
    expect(records.has('s4')).toBe(false);
  });
});

describe('Intervall-Timer', () => {
  const fourByFour = BUILTIN_TEMPLATES[0].config;

  it('baut die Abschnitte (ohne Pause nach der letzten Runde)', () => {
    const phases = buildPhases(fourByFour);
    expect(phases.map((p) => p.kind)).toEqual([
      'aufwaermen',
      'belastung', 'pause', 'belastung', 'pause', 'belastung', 'pause', 'belastung',
      'abwaermen',
    ]);
    expect(totalDurationSec(fourByFour)).toBe(600 + 4 * 240 + 3 * 180 + 300);
    expect(describeConfig(fourByFour)).toBe('4 × 4:00 Min., Pause 3:00 Min.');
    expect(describeConfig(BUILTIN_TEMPLATES[2].config)).toBe('8 × 20 Sek., Pause 10 Sek.');
  });

  it('holt nach dem Schließen der App auf', () => {
    const phases = buildPhases(fourByFour);
    const start = { phaseIndex: 0, phaseStartedAt: 0 };
    // 10 Min. Aufwärmen + 4 Min. Belastung + 1 Min. Pause
    const { state, changes } = catchUp(phases, start, (600 + 240 + 60) * 1000);
    expect(changes).toBe(2);
    expect(phases[state.phaseIndex].kind).toBe('pause');
    expect(phaseRemainingMs(phases[state.phaseIndex], state, (600 + 240 + 60) * 1000)).toBe(120_000);
    expect(completedRounds(phases, state.phaseIndex)).toBe(1);
  });

  it('pausiert und setzt fort', () => {
    const phases = buildPhases(fourByFour);
    const paused = pauseState({ phaseIndex: 0, phaseStartedAt: 0 }, 100_000);
    // Während der Pause passiert nichts
    expect(catchUp(phases, paused, 10_000_000).changes).toBe(0);
    const resumed = resumeState(paused, 400_000);
    expect(resumed.phaseStartedAt).toBe(300_000);
    expect(phaseRemainingMs(phases[0], resumed, 400_000)).toBe(500_000);
  });

  it('Strecken-Intervalle warten auf Tippen', () => {
    const config: IntervalConfig = { ...BUILTIN_TEMPLATES[1].config, warmupSec: 0 };
    const phases = buildPhases(config);
    expect(phases[0].distanceM).toBe(200);
    expect(catchUp(phases, { phaseIndex: 0, phaseStartedAt: 0 }, 999_999).changes).toBe(0);
    const next = nextPhase({ phaseIndex: 0, phaseStartedAt: 0 }, 45_000);
    expect(phases[next.phaseIndex].kind).toBe('pause');
    expect(describeConfig(config)).toBe('10 × 200 m, Pause 1:30 Min.');
  });

  it('prüft die Einstellungen', () => {
    expect(validateConfig(fourByFour)).toEqual({});
    expect(validateConfig({ ...fourByFour, rounds: 0, workSec: 2 })).toHaveProperty('rounds');
    expect(validateConfig({ ...fourByFour, workSec: 2 })).toHaveProperty('workSec');
  });
});

let n = 0;
const freshName = () => `training-${++n}-${Math.random()}`;

describe('Einheiten in der Datenbank', () => {
  it('Update von Datenbank-Version 1 behält alle bisherigen Daten', async () => {
    const name = freshName();
    // So sah die Datenbank in Phase 1/2 aus
    const old = new Dexie(name);
    old.version(1).stores({ meta: 'key', profiles: 'id', settings: 'profileId' });
    await old.table('profiles').add({ id: 'p1', createdAt: 1, onboardedAt: 2, why: 'Weil ich es will' });
    await old.table('settings').add({ profileId: 'p1', accent: 'orange', backupReminderDays: 28 });
    old.close();

    const database = new FitnessDB(name);
    expect(await database.profiles.get('p1')).toMatchObject({ why: 'Weil ich es will' });
    expect((await database.settings.get('p1'))?.accent).toBe('orange');
    expect(database.verno).toBe(3);
    expect(await database.workouts.count()).toBe(0);
  });

  it('speichert eine laufende Einheit, findet sie wieder und schließt sie ab', async () => {
    const database = new FitnessDB(freshName());
    const profileId = await ensureProfile(database);
    const w = createWorkout(profileId, { type: 'gym' }, { live: true, now: 1000 }) as GymWorkout;
    w.entries.push({
      id: 'e1',
      exerciseId: 'bankdruecken-lh',
      restSec: 120,
      sets: [
        { id: 's1', weightKg: 60, reps: 8, done: true },
        { id: 's2', weightKg: 60, reps: 8, done: false },
      ],
    });
    await saveWorkout(database, w, 2000);
    const active = await getActiveWorkout(database, profileId);
    expect(active?.id).toBe(w.id);
    expect(active?.exerciseIds).toEqual(['bankdruecken-lh']);

    const done = finishedCopy(active!, 1000 + 45 * 60_000) as GymWorkout;
    expect(done.status).toBe('fertig');
    expect(done.durationSec).toBe(45 * 60);
    expect(done.entries[0].sets.map((s) => s.id)).toEqual(['s1']);
    await saveWorkout(database, done);
    expect(await getActiveWorkout(database, profileId)).toBeUndefined();
    expect((await listWorkouts(database, profileId, 10)).length).toBe(1);
    expect((await listWorkouts(database, profileId, 10, 'lauf')).length).toBe(0);

    // "Letztes Mal" und Bestleistungs-Historie für eine spätere Einheit
    const history = await exerciseHistory(database, profileId, ['bankdruecken-lh'], 999_999_999);
    expect(history.last.get('bankdruecken-lh')?.sets.length).toBe(1);
    expect(history.sets.get('bankdruecken-lh')).toEqual([{ weightKg: 60, reps: 8 }]);
    // Einheiten, die später begonnen haben, zählen nicht
    expect((await exerciseHistory(database, profileId, ['bankdruecken-lh'], 500)).sets.size).toBe(0);
  });

  it('Backup nimmt Einheiten, eigene Übungen und Vorlagen mit (Rundreise)', async () => {
    const source = new FitnessDB(freshName());
    const profileId = await ensureProfile(source, 1000);
    const run = createWorkout(profileId, { type: 'lauf' }, { live: false, startedAt: 5000 });
    await saveWorkout(source, { ...run, durationSec: 1650, distanceKm: 5.2, feeling: 7 } as typeof run);
    await source.exercises.add({
      id: 'eigene-1', profileId, custom: true, createdAt: 1, name: 'Nackendrücken', muscle: 'schultern',
      equipment: 'maschine', unit: 'wdh', compound: false, stresses: [], hint: '',
    });
    await source.intervalTemplates.add({ id: 't1', profileId, name: '6×3', config: BUILTIN_TEMPLATES[0].config, createdAt: 2 });

    const { bytes, manifest } = await createBackup(source, '0.3.0');
    expect(manifest.dbVersion).toBe(3);
    expect(manifest.counts).toMatchObject({ workouts: 1, exercises: 1, intervalTemplates: 1 });

    const target = new FitnessDB(freshName());
    await ensureProfile(target);
    await restoreBackup(target, readBackup(bytes, target));
    expect(await target.workouts.toArray()).toEqual(await source.workouts.toArray());
    expect(await target.exercises.toArray()).toEqual(await source.exercises.toArray());
    expect(await target.intervalTemplates.toArray()).toEqual(await source.intervalTemplates.toArray());
  });
});
