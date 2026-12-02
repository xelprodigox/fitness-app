import { describe, expect, it } from 'vitest';
import { emptyProfileData, parseDecimal, type ProfileData } from './model';
import { validateAbout, validateGoals, validateStart, validateTraining, validateWow } from './validate';
import { cleanProfileData, sectionById } from './sections';
import { profileData } from '../db/db';

const now = new Date(2026, 11, 2, 12);
const data = (patch: Partial<ProfileData>): ProfileData => ({ ...emptyProfileData(), ...patch });

describe('Zahlen-Eingabe', () => {
  it('liest deutsches Komma und Punkt', () => {
    expect(parseDecimal('82,5')).toBe(82.5);
    expect(parseDecimal(' 82.5 ')).toBe(82.5);
    expect(parseDecimal('')).toBeUndefined();
    expect(parseDecimal('82,')).toBeNaN();
    expect(parseDecimal('abc')).toBeNaN();
  });
});

describe('Prüfung der Angaben', () => {
  it('Über dich: Pflichtfelder und Bereiche', () => {
    const e = validateAbout(data({}), now);
    expect(Object.keys(e).sort()).toEqual(['age', 'experience', 'heightCm', 'weightKg']);
    const ok = validateAbout(data({ birthYear: 1990, heightCm: 182, experience: 'wiedereinsteiger', start: { weightKg: 86.5 } }), now);
    expect(ok).toEqual({});
    const tooTall = validateAbout(data({ birthYear: 1990, heightCm: 320, experience: 'anfaenger', start: { weightKg: 80 } }), now);
    expect(tooTall.heightCm).toMatch(/zwischen 120 und 230/);
  });

  it('Ziele: mindestens eins und ein Hauptziel', () => {
    expect(validateGoals(data({})).goals).toBeDefined();
    expect(validateGoals(data({ goals: ['abnehmen', 'ausdauer'] })).primaryGoal).toBeDefined();
    expect(validateGoals(data({ goals: ['abnehmen', 'ausdauer'], primaryGoal: 'abnehmen' }))).toEqual({});
  });

  it('Training: mindestens ein Ort', () => {
    expect(validateTraining(data({})).locations).toBeDefined();
    expect(validateTraining(data({ locations: ['studio'] }))).toEqual({});
  });

  it('Staunen-Moment: optional, aber wenn, dann mit Datum in der Zukunft', () => {
    expect(validateWow(data({}), now)).toEqual({});
    expect(validateWow(data({ wow: { title: 'Urlaub', date: '' } }), now).wowDate).toBeDefined();
    expect(validateWow(data({ wow: { title: 'Urlaub', date: '2026-11-30' } }), now).wowDate).toMatch(/Vergangenheit/);
    expect(validateWow(data({ wow: { title: '', date: '2027-07-15' } }), now).wowTitle).toBeDefined();
    expect(validateWow(data({ wow: { title: 'Urlaub', date: '2027-07-15' } }), now)).toEqual({});
  });

  it('Startmaße: optional, aber plausibel', () => {
    expect(validateStart(data({}))).toEqual({});
    expect(validateStart(data({ start: { waistCm: 9 } })).waistCm).toBeDefined();
    expect(validateStart(data({ start: { waistCm: Number.NaN } })).waistCm).toMatch(/Zahl/);
  });
});

describe('Speichern und Anzeigen', () => {
  it('entfernt einen leeren Staunen-Moment und setzt das Startdatum', () => {
    const clean = cleanProfileData(data({ wow: { title: '  ', date: '' }, why: '  Weil.  ' }), now.getTime());
    expect(clean.wow).toBeUndefined();
    expect(clean.why).toBe('Weil.');
    expect(clean.start.date).toBe('2026-12-02');
  });

  it('ergänzt fehlende Felder alter Profile mit Standardwerten', () => {
    const d = profileData({ id: 'x', createdAt: 1, goals: ['fitness'] });
    expect(d.goals).toEqual(['fitness']);
    expect(d.sessionsPerWeek).toBe(3);
    expect(d.fixedSessions).toEqual([]);
  });

  it('Kurzfassungen fürs Profil', () => {
    const d = data({
      goals: ['muskelaufbau', 'abnehmen'],
      primaryGoal: 'muskelaufbau',
      locations: ['studio', 'draussen'],
      fixedSessions: [
        { id: '2', sport: 'fussball', weekday: 5, durationMin: 90 },
        { id: '1', sport: 'padel', weekday: 1, durationMin: 90 },
      ],
    });
    expect(sectionById('ziele')!.summary(d)).toBe('Hauptziel Muskelaufbau, dazu Abnehmen');
    expect(sectionById('training')!.summary(d)).toBe('3 Einheiten à 60 Minuten, Fitnessstudio und draußen');
    expect(sectionById('termine')!.summary(d)).toBe('Padel (Di), Fußball (Sa)');
  });
});
