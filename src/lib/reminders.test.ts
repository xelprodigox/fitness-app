import { describe, expect, it } from 'vitest';
import { DAY_MS } from './dates';
import { isBackupDue } from './reminders';

describe('Backup-Erinnerung', () => {
  const base = { firstStartAt: 0, reminderDays: 28 };
  it('erinnert erst nach 28 Tagen ohne Backup', () => {
    expect(isBackupDue({ ...base, now: 27 * DAY_MS })).toBe(false);
    expect(isBackupDue({ ...base, now: 28 * DAY_MS })).toBe(true);
  });
  it('zählt ab dem letzten Backup', () => {
    expect(isBackupDue({ ...base, lastBackupAt: 20 * DAY_MS, now: 40 * DAY_MS })).toBe(false);
    expect(isBackupDue({ ...base, lastBackupAt: 20 * DAY_MS, now: 48 * DAY_MS })).toBe(true);
  });
  it('"Später" blendet die Erinnerung aus', () => {
    expect(isBackupDue({ ...base, now: 30 * DAY_MS, snoozedUntil: 35 * DAY_MS })).toBe(false);
    expect(isBackupDue({ ...base, now: 36 * DAY_MS, snoozedUntil: 35 * DAY_MS })).toBe(true);
  });
});
