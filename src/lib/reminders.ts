import { DAY_MS } from './dates';

/**
 * Ist eine Backup-Erinnerung fällig?
 * Fällig, wenn seit dem letzten Backup (oder, falls es noch keins gibt, seit dem ersten Start)
 * mindestens `reminderDays` Tage vergangen sind und die Erinnerung nicht auf "Später" steht.
 */
export function isBackupDue(opts: {
  now: number;
  firstStartAt: number;
  lastBackupAt?: number;
  snoozedUntil?: number;
  reminderDays: number;
}): boolean {
  const { now, firstStartAt, lastBackupAt, snoozedUntil, reminderDays } = opts;
  if (snoozedUntil && now < snoozedUntil) return false;
  const since = lastBackupAt ?? firstStartAt;
  return now - since >= reminderDays * DAY_MS;
}
