import { describe, expect, it } from 'vitest';
import type { Checkin } from '../checkin/model';
import { computeFacts } from '../motivation/facts';
import { emptyProfileData, type ProfileData } from '../profile/model';
import { findExercise } from '../training/exercises';
import type { GymWorkout, RunWorkout, Workout } from '../training/model';
import { insights, runSeries, scaleSeries, strengthExercises, strengthSeries, weeklyBuckets, weightSeries } from './stats';
import { niceTicks } from './ticks';

/** Donnerstag, 03.12.2026, 18:00 Uhr */
const NOW = new Date(2026, 11, 3, 18, 0).getTime();
const at = (m: number, d: number, h = 10) => new Date(2026, m - 1, d, h, 0).getTime();
const exerciseOf = (id: string) => findExercise(id);
const key = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

let n = 0;
function gym(ts: number, sets: [number, number][] = [[40, 8]], exerciseId = 'bankdruecken-lh'): GymWorkout {
  return {
    id: `g${n++}`,
    profileId: 'p',
    type: 'gym',
    status: 'fertig',
    source: 'live',
    startedAt: ts,
    durationSec: 3000,
    updatedAt: ts,
    exerciseIds: [exerciseId],
    entries: [{ id: 'e', exerciseId, restSec: 90, sets: sets.map(([kg, reps], i) => ({ id: `s${i}`, weightKg: kg, reps, done: true })) }],
  };
}
const run = (ts: number, km: number, sec: number): RunWorkout => ({ id: `r${n++}`, profileId: 'p', type: 'lauf', status: 'fertig', source: 'live', startedAt: ts, durationSec: sec, distanceKm: km, updatedAt: ts, exerciseIds: [] });
const checkin = (date: string, patch: Partial<Checkin> = {}): Checkin => ({ id: `c${n++}`, profileId: 'p', date, createdAt: NOW, updatedAt: NOW, ...patch });
const profile = (p: Partial<ProfileData> = {}): ProfileData => ({ ...emptyProfileData(), sessionsPerWeek: 3, ...p });

function allInsights(workouts: Workout[], checkins: Checkin[], p = profile()) {
  const facts = computeFacts({ workouts, checkins, profile: p, exerciseOf, now: NOW });
  return insights({ workouts, checkins, profile: p, facts, now: NOW });
}

describe('Achsen', () => {
  it('runde Werte', () => {
    expect(niceTicks(83.2, 86.9)).toEqual([82, 84, 86, 88]);
    expect(niceTicks(0, 3)).toEqual([0, 1, 2, 3]);
    expect(niceTicks(0, 10, 3, true)).toEqual([0, 5, 10]);
    expect(niceTicks(0, 12500)).toEqual([0, 5000, 10000, 15000]);
  });

  it('ein einzelner Wert bekommt trotzdem eine Achse', () => {
    const t = niceTicks(85, 85);
    expect(t[0]).toBeLessThan(85);
    expect(t[t.length - 1]).toBeGreaterThan(85);
  });
});

describe('Wochen', () => {
  it('zählt Einheiten und bewegtes Gewicht pro Woche', () => {
    const w = weeklyBuckets([gym(at(11, 23), [[50, 10]]), gym(at(11, 25), [[50, 10], [50, 8]]), gym(at(12, 1))], exerciseOf, NOW);
    expect(w).toHaveLength(4); // mindestens 4 Wochen
    expect(w[w.length - 1].sessions).toBe(1);
    expect(w[w.length - 2].sessions).toBe(2);
    expect(w[w.length - 2].volumeKg).toBe(500 + 900);
  });

  it('zeigt höchstens 12 Wochen', () => {
    expect(weeklyBuckets([gym(at(3, 2))], exerciseOf, NOW)).toHaveLength(12);
  });
});

describe('Kraft und Laufen', () => {
  it('Übungen ab 2 Einheiten, schwerstes Gewicht und geschätztes Maximum', () => {
    const ws = [gym(at(11, 2), [[40, 8], [45, 5]]), gym(at(11, 9), [[50, 3]]), gym(at(11, 9, 18), [[20, 10]], 'kniebeuge')];
    expect(strengthExercises(ws, exerciseOf).map((e) => e.id)).toEqual(['bankdruecken-lh']);
    const s = strengthSeries(ws, 'bankdruecken-lh');
    expect(s.map((p) => p.heaviestKg)).toEqual([45, 50]);
    expect(s[0].e1rmKg).toBeCloseTo(52.5, 1); // 45 × (1 + 5/30)
  });

  it('Läufe mit Strecke und Tempo', () => {
    const r = runSeries([run(at(11, 1), 5, 1800), run(at(11, 8), 0.2, 60), run(at(11, 15), 6, 2100)]);
    expect(r.map((x) => x.paceSec)).toEqual([360, 350]);
  });
});

describe('Check-in-Werte', () => {
  it('Skalen ohne schnelle Gewichtseinträge', () => {
    const s = scaleSeries('sleep', [checkin('2026-11-02', { sleep: 6 }), checkin('2026-11-09', { quick: true, weightKg: 80 }), checkin('2026-11-16', { sleep: 8 })]);
    expect(s.map((p) => p.value)).toEqual([6, 8]);
  });

  it('Gewicht mit Startwert und Trend', () => {
    const { raw, trend } = weightSeries([checkin('2026-11-09', { weightKg: 85 })], { date: '2026-11-02', weightKg: 86 });
    expect(raw.map((p) => p.value)).toEqual([86, 85]);
    expect(trend[1].value).toBeGreaterThan(85);
  });
});

describe('Erkenntnisse', () => {
  it('ohne Daten keine Sätze', () => {
    expect(allInsights([], [])).toEqual([]);
  });

  it('Regelmäßigkeit der letzten 4 Wochen', () => {
    // Wochen ab 02.11., 09.11., 16.11., 23.11. – je 2 Einheiten bei 3 geplanten
    const ws = [2, 4, 9, 11, 16, 18, 23, 25].map((d) => gym(at(11, d)));
    const i = allInsights(ws, []).find((x) => x.id === 'regularity');
    expect(i?.text).toBe('In den letzten 4 Wochen: 8 von 12 geplanten Gym-, Lauf- und Intervall-Einheiten (67 %).');
  });

  it('Regelmäßigkeit erst nach 4 Wochen', () => {
    expect(allInsights([gym(at(11, 23)), gym(at(11, 25))], []).find((x) => x.id === 'regularity')).toBeUndefined();
  });

  it('Schlaf und Training: nur mit genug Check-ins und deutlichem Unterschied', () => {
    const days = [5, 12, 19, 26, 33, 40].map((d) => at(10, 1) + d * 864e5);
    const checkins = days.map((t, i) => checkin(key(t), { sleep: i % 2 ? 8 : 5 }));
    // vor gut bewerteten Check-ins 3 Einheiten, sonst 1
    const ws = days.flatMap((t, i) => (i % 2 ? [1, 2, 3] : [2]).map((back) => gym(t - back * 864e5)));
    const i = allInsights(ws, checkins).find((x) => x.id === 'sleep');
    expect(i?.text).toContain('im Schnitt 3 Einheiten gemacht – sonst 1');
    expect(i?.note).toContain('kein Beweis');

    const few = allInsights(ws, checkins.slice(0, 4)).find((x) => x.id === 'sleep');
    expect(few).toBeUndefined();
  });

  it('Gewichts-Trend: stabil oder pro Woche', () => {
    const down = [1, 8, 15, 22, 29].map((d, i) => checkin(key(at(11, d)), { weightKg: 88 - i * 0.6 }));
    const t = allInsights([], down).find((x) => x.id === 'weight');
    expect(t?.text).toMatch(/^Dein Gewicht der letzten \d Wochen: −0,\d kg pro Woche\.$/);
    const flat = [1, 8, 15, 22, 29].map((d) => checkin(key(at(11, d)), { weightKg: 80 }));
    expect(allInsights([], flat).find((x) => x.id === 'weight')?.text).toMatch(/stabil/);
    const old = [1, 8, 15].map((d) => checkin(key(at(9, d)), { weightKg: 80 }));
    expect(allInsights([], old).find((x) => x.id === 'weight')).toBeUndefined();
  });

  it('häufigster Trainingstag nur mit klarem Muster', () => {
    const tuesdays = [3, 10, 17, 24].map((d) => gym(at(11, d)));
    const others = [5, 13, 20, 27].map((d) => gym(at(11, d)));
    const i = allInsights([...tuesdays, ...others, gym(at(12, 1))], []).find((x) => x.id === 'weekday');
    expect(i?.text).toBe('Dein häufigster Trainingstag ist der Dienstag: 5 von 9 Einheiten in den letzten 12 Wochen.');
  });
});
