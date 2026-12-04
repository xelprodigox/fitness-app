import { describe, expect, it } from 'vitest';
import type { Checkin } from '../checkin/model';
import { emptyProfileData, type ProfileData } from '../profile/model';
import { findExercise } from '../training/exercises';
import type { GymWorkout, RunWorkout, Workout } from '../training/model';
import { smoothSeries } from '../progress/smooth';
import { computeFacts } from './facts';
import { CHECKIN_MIN_GAP_DAYS, LEVELS, levelFor, summarySince, totalXp, XP, xpEvents, xpThisWeek, type XpInput } from './level';
import { HISTORY_SIZE, pickQuote, placeholdersOf, pushHistory, QUOTES, render, VAR_LABELS, varsFromFacts, type QuoteVars } from './quotes';

/** Donnerstag, 03.12.2026, 18:00 Uhr */
const NOW = new Date(2026, 11, 3, 18, 0).getTime();
const at = (m: number, d: number, h = 10) => new Date(2026, m - 1, d, h, 0).getTime();
const exerciseOf = (id: string) => findExercise(id);

let n = 0;
function gym(ts: number, kg = 40, done = true, exerciseId = 'bankdruecken-lh'): GymWorkout {
  return {
    id: `g${n++}`,
    profileId: 'p',
    type: 'gym',
    status: 'fertig',
    source: 'live',
    startedAt: ts,
    durationSec: 45 * 60,
    updatedAt: ts,
    exerciseIds: [exerciseId],
    entries: [{ id: 'e', exerciseId, restSec: 90, sets: [{ id: 's', weightKg: kg, reps: 8, done }] }],
  };
}

function run(ts: number, km: number, sec: number): RunWorkout {
  return { id: `r${n++}`, profileId: 'p', type: 'lauf', status: 'fertig', source: 'live', startedAt: ts, durationSec: sec, distanceKm: km, updatedAt: ts, exerciseIds: [] };
}

function checkin(date: string, patch: Partial<Checkin> = {}): Checkin {
  return { id: `c-${date}-${n++}`, profileId: 'p', date, createdAt: NOW, updatedAt: NOW, ...patch };
}

function input(p: Partial<XpInput>): XpInput {
  return { workouts: [], checkins: [], photos: [], sessionsPerWeek: 3, fixedPerWeek: 0, exerciseOf, now: NOW, ...p };
}

const profile = (p: Partial<ProfileData> = {}): ProfileData => ({ ...emptyProfileData(), ...p });

describe('Spruch-Bibliothek', () => {
  it('hat mindestens 60 Sprüche mit eindeutigen IDs', () => {
    expect(QUOTES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(QUOTES.map((q) => q.id)).size).toBe(QUOTES.length);
  });

  it('hat beide Arten und jede Situation', () => {
    expect(QUOTES.filter((q) => q.kind === 'staunen').length).toBeGreaterThanOrEqual(20);
    expect(QUOTES.filter((q) => q.kind === 'fakt').length).toBeGreaterThanOrEqual(15);
    for (const s of ['oeffnen', 'training', 'bestleistung', 'checkin', 'comeback'] as const) {
      expect(QUOTES.filter((q) => q.situations.includes(s) && placeholdersOf(q.text).length === 0).length, s).toBeGreaterThan(0);
    }
  });

  it('kennt jeden Platzhalter', () => {
    for (const q of QUOTES) for (const p of placeholdersOf(q.text)) expect(VAR_LABELS, `${q.id}: ${p}`).toHaveProperty(p);
  });

  it('zeigt Sprüche nur, wenn alle Platzhalter Daten haben', () => {
    expect(render('Schon {sessions} Einheiten.', { sessions: '12' })).toBe('Schon 12 Einheiten.');
    expect(render('Schon {sessions} Einheiten seit {since}.', { sessions: '12' })).toBeUndefined();
  });
});

describe('Spruch auswählen', () => {
  const vars: QuoteVars = {};

  it('nimmt nur passende Sprüche für die Situation', () => {
    for (let i = 0; i < 20; i++) {
      const p = pickQuote({ situation: 'checkin', vars, random: () => i / 20 })!;
      expect(QUOTES.find((q) => q.id === p.id)!.situations).toContain('checkin');
    }
  });

  it('wiederholt kürzlich gezeigte Sprüche nicht', () => {
    let history: string[] = [];
    const seen: string[] = [];
    for (let i = 0; i < 12; i++) {
      const p = pickQuote({ situation: 'oeffnen', vars, history, random: () => 0 })!;
      seen.push(p.id);
      history = pushHistory(history, p.id);
    }
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('gibt auch bei vollem Verlauf noch einen Spruch', () => {
    const all = QUOTES.filter((q) => q.situations.includes('bestleistung')).map((q) => q.id);
    expect(pickQuote({ situation: 'bestleistung', vars, history: all })).toBeDefined();
    expect(pushHistory(Array.from({ length: 40 }, (_, i) => `x${i}`), 'neu')).toHaveLength(HISTORY_SIZE);
  });

  it('lässt ausgeblendete Sprüche weg', () => {
    const comeback = QUOTES.filter((q) => q.situations.includes('comeback')).map((q) => q.id);
    const keep = comeback[0];
    for (let i = 0; i < 10; i++) {
      const p = pickQuote({ situation: 'comeback', vars, hidden: comeback.filter((id) => id !== keep), random: () => i / 10 });
      expect(p?.id).toBe(keep);
    }
    expect(pickQuote({ situation: 'comeback', vars, hidden: comeback })).toBeUndefined();
  });

  it('nimmt eigene Sprüche dazu, aber nicht beim Check-in', () => {
    const custom = [{ id: 'eigen-1', text: 'Mein Sommer, meine Regeln.', createdAt: NOW }];
    const hidden = QUOTES.map((q) => q.id);
    expect(pickQuote({ situation: 'oeffnen', vars, custom, hidden })?.text).toBe('Mein Sommer, meine Regeln.');
    expect(pickQuote({ situation: 'checkin', vars, custom, hidden })).toBeUndefined();
    expect(pickQuote({ situation: 'oeffnen', vars, custom, hidden: [...hidden, 'eigen-1'] })).toBeUndefined();
  });

  it('bevorzugt Fakten aus deinen Daten', () => {
    const rich: QuoteVars = { sessions: '24', exercise: 'Bankdrücken', gain: '10 kg', since: 'Oktober', streak: '5' };
    let fakt = 0;
    for (let i = 0; i < 100; i++) if (pickQuote({ situation: 'oeffnen', vars: rich, random: () => i / 100 })!.kind === 'fakt') fakt++;
    expect(fakt).toBeGreaterThan(15);
  });
});

describe('Erfahrungspunkte (XP)', () => {
  it('gibt Punkte für eine Einheit, zählt aber leere Einheiten nicht', () => {
    const ev = xpEvents(input({ sessionsPerWeek: 3, workouts: [gym(at(12, 1)), gym(at(12, 2), 40, false)] }));
    expect(ev.filter((e) => e.kind === 'workout')).toHaveLength(1);
  });

  it('zählt höchstens 2 Einheiten pro Tag', () => {
    const ev = xpEvents(input({ workouts: [gym(at(12, 1, 8)), gym(at(12, 1, 12)), gym(at(12, 1, 18))] }));
    expect(ev.filter((e) => e.kind === 'workout')).toHaveLength(2);
  });

  it('zählt pro Woche höchstens Wochenziel + feste Termine + 2', () => {
    // Woche 23.–29.11.2026, Wochenziel 2: höchstens 4 Einheiten zählen
    const days = [23, 24, 25, 26, 27, 28, 29];
    const ev = xpEvents(input({ sessionsPerWeek: 2, workouts: days.map((d) => gym(at(11, d))) }));
    expect(ev.filter((e) => e.kind === 'workout')).toHaveLength(4);
  });

  it('gibt das Wochenziel einmal pro Woche', () => {
    const ev = xpEvents(input({ sessionsPerWeek: 2, workouts: [gym(at(11, 23)), gym(at(11, 25)), gym(at(11, 27)), gym(at(12, 1))] }));
    expect(ev.filter((e) => e.kind === 'weekGoal')).toHaveLength(1);
  });

  it('gibt Bestleistungs-Punkte höchstens einmal pro Einheit', () => {
    const first = gym(at(11, 2), 40);
    const better: GymWorkout = gym(at(11, 9), 45);
    better.entries.push({ id: 'e2', exerciseId: 'kniebeuge', restSec: 90, sets: [{ id: 's2', weightKg: 60, reps: 8, done: true }] });
    better.exerciseIds.push('kniebeuge');
    const ev = xpEvents(input({ workouts: [first, better] }));
    expect(ev.filter((e) => e.kind === 'record' && e.at === better.startedAt)).toHaveLength(1);
  });

  it('zählt Check-ins höchstens alle 5 Tage, Fotos extra', () => {
    const a = checkin('2026-11-02');
    const b = checkin('2026-11-04');
    const c = checkin('2026-11-09');
    const quick = checkin('2026-11-20', { quick: true, weightKg: 80 });
    const ev = xpEvents(input({ checkins: [a, b, c, quick], photos: [{ checkinId: a.id }, { checkinId: b.id }] }));
    expect(ev.filter((e) => e.kind === 'checkin')).toHaveLength(2);
    expect(ev.filter((e) => e.kind === 'photos')).toHaveLength(1);
    expect(CHECKIN_MIN_GAP_DAYS).toBe(5);
  });

  it('rechnet Summe, Woche und Rückblick', () => {
    const ev = xpEvents(input({ sessionsPerWeek: 3, workouts: [gym(at(11, 25)), gym(at(12, 1)), gym(at(12, 2))] }));
    expect(totalXp(ev)).toBe(3 * XP.workout);
    expect(xpThisWeek(ev, NOW)).toBe(2 * XP.workout);
    expect(summarySince(ev, at(11, 30)).workouts).toBe(2);
  });
});

describe('Level', () => {
  it('hat 12 Level von Neustarter bis Maschine mit steigenden Schwellen', () => {
    expect(LEVELS[0].name).toBe('Neustarter');
    expect(LEVELS[LEVELS.length - 1].name).toBe('Maschine');
    for (let i = 1; i < LEVELS.length; i++) expect(LEVELS[i].xp).toBeGreaterThan(LEVELS[i - 1].xp);
  });

  it('berechnet Level und Fortschritt', () => {
    expect(levelFor(0).current.name).toBe('Neustarter');
    expect(levelFor(99).current.level).toBe(1);
    const l = levelFor(200);
    expect(l.current.level).toBe(2);
    expect(l.toNext).toBe(100);
    expect(l.progress).toBeCloseTo(0.5);
    const max = levelFor(99999);
    expect(max.current.name).toBe('Maschine');
    expect(max.next).toBeUndefined();
    expect(max.progress).toBe(1);
  });

  it('belohnt Regelmäßigkeit: 3 Einheiten pro Woche bringen das 2. Level nach etwa einer Woche', () => {
    const ev = xpEvents(input({ sessionsPerWeek: 3, workouts: [gym(at(11, 23)), gym(at(11, 25)), gym(at(11, 27))] }));
    expect(levelFor(totalXp(ev)).current.level).toBe(2);
  });
});

describe('Fakten aus deinen Daten', () => {
  it('erkennt Kraftzuwachs erst nach 3 Wochen', () => {
    const f = computeFacts({ workouts: [gym(at(10, 15), 40), gym(at(11, 20), 50)], checkins: [], profile: profile(), exerciseOf, now: NOW });
    expect(f.strength?.gainKg).toBe(10);
    expect(f.strength?.name).toBe(findExercise('bankdruecken-lh').name);
    const early = computeFacts({ workouts: [gym(at(11, 25), 40), gym(at(12, 2), 50)], checkins: [], profile: profile(), exerciseOf, now: NOW });
    expect(early.strength).toBeUndefined();
  });

  it('erkennt schnellere Läufe auf ähnlicher Strecke', () => {
    const f = computeFacts({ workouts: [run(at(10, 1), 5, 30 * 60), run(at(11, 30), 5.2, 29 * 60)], checkins: [], profile: profile(), exerciseOf, now: NOW });
    expect(f.run?.weeksAgo).toBe(9);
    expect(f.run!.fasterSec).toBeGreaterThan(60);
    const tooFar = computeFacts({ workouts: [run(at(10, 1), 5, 30 * 60), run(at(11, 30), 10, 58 * 60)], checkins: [], profile: profile(), exerciseOf, now: NOW });
    expect(tooFar.run).toBeUndefined();
  });

  it('zeigt Bauchumfang nur ab 1 cm weniger', () => {
    const p = profile({ start: { waistCm: 92, date: '2026-10-01' } });
    expect(computeFacts({ workouts: [], checkins: [checkin('2026-11-30', { waistCm: 89.5 })], profile: p, exerciseOf, now: NOW }).waistDelta).toBe(-2.5);
    expect(computeFacts({ workouts: [], checkins: [checkin('2026-11-30', { waistCm: 91.5 })], profile: p, exerciseOf, now: NOW }).waistDelta).toBeUndefined();
  });

  it('zählt Serie, Pause und Staunen-Moment', () => {
    const wow = { title: 'Urlaub', date: '2027-02-18', people: 'die Clique' };
    const f = computeFacts({
      workouts: [gym(at(11, 17)), gym(at(11, 24)), gym(at(12, 1))],
      checkins: [],
      profile: profile({ wow, sessionsPerWeek: 2 }),
      exerciseOf,
      now: NOW,
    });
    expect(f.streakWeeks).toBe(3);
    expect(f.daysSinceActivity).toBe(2);
    expect(f.wow?.weeks).toBe(11);
    expect(f.wow?.sessionsLeft).toBe(22);
    const v = varsFromFacts(f, NOW);
    expect(v.wowTime).toBe('11 Wochen');
    expect(v.streak).toBe('3');
    expect(v.pauseDays).toBeUndefined();
  });
});

describe('Geglätteter Verlauf', () => {
  it('folgt dem Trend, aber dämpft Ausreißer', () => {
    const s = smoothSeries([
      { date: '2026-11-01', value: 90 },
      { date: '2026-11-02', value: 92 },
      { date: '2026-11-03', value: 89 },
    ]);
    expect(s[0].value).toBe(90);
    expect(s[1].value).toBeGreaterThan(90);
    expect(s[1].value).toBeLessThan(91);
    expect(s[2].value).toBeLessThan(s[1].value);
  });

  it('zieht nach langer Pause stärker zum neuen Wert', () => {
    const short = smoothSeries([{ date: '2026-11-01', value: 90 }, { date: '2026-11-02', value: 86 }]);
    const long = smoothSeries([{ date: '2026-11-01', value: 90 }, { date: '2026-11-29', value: 86 }]);
    expect(long[1].value).toBeLessThan(short[1].value);
  });
});

it('Wochenziel-Typen: Padel zählt als Einheit, aber nicht fürs Wochenziel', () => {
  const padel: Workout = { id: 'pd', profileId: 'p', type: 'padel', kind: 'match', status: 'fertig', source: 'nachgetragen', startedAt: at(11, 24), durationSec: 90 * 60, updatedAt: NOW, exerciseIds: [] };
  const ev = xpEvents(input({ sessionsPerWeek: 1, workouts: [padel] }));
  expect(ev.map((e) => e.kind)).toEqual(['workout']);
});
