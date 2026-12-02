import { Link } from 'react-router';
import { db } from '../db/db';
import { useApp } from '../hooks/useApp';
import { BACKUP_SNOOZE_DAYS } from '../config/app';
import { DAY_MS, daysBetween } from '../lib/dates';
import { isBackupDue } from '../lib/reminders';

/** Unaufdringliche Erinnerung an ein Backup, wenn das letzte zu lange her ist. */
export function BackupReminder() {
  const { profileId, settings, firstStartAt } = useApp();
  const now = Date.now();
  const due = isBackupDue({
    now,
    firstStartAt,
    lastBackupAt: settings.lastBackupAt,
    snoozedUntil: settings.backupSnoozedUntil,
    reminderDays: settings.backupReminderDays,
  });
  if (!due) return null;

  const snooze = () => void db.settings.update(profileId, { backupSnoozedUntil: now + BACKUP_SNOOZE_DAYS * DAY_MS });

  return (
    <div className="notice notice--warn">
      <p className="notice-title">Zeit für ein Backup</p>
      <p className="notice-text">
        {settings.lastBackupAt
          ? `Dein letztes Backup ist ${daysBetween(settings.lastBackupAt, now)} Tage her.`
          : 'Du hast noch kein Backup gemacht.'}{' '}
        Ohne Backup sind deine Daten weg, wenn das iPhone verloren geht oder du die App löschst.
      </p>
      <div className="btn-row">
        <Link to="/profil/backup" className="btn btn-primary">
          Backup erstellen
        </Link>
        <button className="btn btn-quiet" onClick={snooze}>
          Später
        </button>
      </div>
    </div>
  );
}
