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
