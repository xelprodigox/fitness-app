import { describe, expect, it } from 'vitest';
import { formatDate, isoWeek, startOfWeek } from './dates';

describe('Datum', () => {
  it('formatiert als TT.MM.JJJJ', () => {
    expect(formatDate(new Date(2026, 0, 5))).toBe('05.01.2026');
  });
  it('Woche beginnt am Montag', () => {
    // 06.12.2026 ist ein Sonntag -> Wochenstart Montag 30.11.2026
    expect(formatDate(startOfWeek(new Date(2026, 11, 6, 15)))).toBe('30.11.2026');
    // Montag bleibt Montag
    expect(formatDate(startOfWeek(new Date(2026, 10, 30, 8)))).toBe('30.11.2026');
  });
  it('berechnet die ISO-Kalenderwoche', () => {
    expect(isoWeek(new Date(2026, 11, 2))).toBe(49);
    expect(isoWeek(new Date(2027, 0, 1))).toBe(53); // 01.01.2027 gehört noch zu KW 53/2026
    expect(isoWeek(new Date(2026, 0, 1))).toBe(1);
  });
});

import { daysUntil, describeCountdown, formatDayKey, parseDayKey, toDayKey } from './dates';

describe('Kalendertage', () => {
  it('wandelt zwischen Datum und Text um', () => {
    expect(toDayKey(new Date(2026, 11, 2, 23, 59))).toBe('2026-12-02');
    expect(formatDayKey('2027-07-15')).toBe('15.07.2027');
    expect(parseDayKey('2027-02-30')).toBeNull();
    expect(parseDayKey('quatsch')).toBeNull();
  });
  it('zählt Tage bis zu einem Datum, auch über die Zeitumstellung', () => {
    const now = new Date(2026, 11, 2, 18, 0);
    expect(daysUntil('2026-12-02', now)).toBe(0);
    expect(daysUntil('2026-12-03', now)).toBe(1);
    expect(daysUntil('2026-12-01', now)).toBe(-1);
    expect(daysUntil('2027-07-15', now)).toBe(225);
  });
  it('beschreibt den Countdown', () => {
    expect(describeCountdown(0)).toBe('heute');
    expect(describeCountdown(5)).toBe('noch 5 Tage');
    expect(describeCountdown(14)).toBe('noch 2 Wochen');
    expect(describeCountdown(225)).toBe('noch 32 Wochen und 1 Tag');
    expect(describeCountdown(-3)).toBe('vorbei');
  });
});
