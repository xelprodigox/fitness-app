/**
 * Zentrale App-Einstellungen. Der App-Name wird von hier aus überall eingesetzt
 * (auch in index.html über %APP_NAME% / %APP_SHORT_NAME%).
 */
export const APP_NAME = 'Keep.Going';
export const APP_SHORT_NAME = 'Keep.Going';
export const APP_DESCRIPTION =
  'Training live mitschreiben, Plan, Check-ins und Fortschritt. Alle Daten bleiben auf deinem Gerät.';

/**
 * Kennung in Backup-Dateien, damit nur passende Dateien importiert werden.
 * Bleibt bewusst 'fitness-app' (alter Arbeitstitel), damit ältere Backups weiter funktionieren.
 */
export const BACKUP_APP_ID = 'fitness-app';
/** Anfang des Dateinamens von Backups. */
export const BACKUP_FILE_PREFIX = 'keepgoing-backup';

/** Die drei Akzentfarben zur Auswahl. `ink` ist die Textfarbe auf der Akzentfläche. */
export const ACCENTS = {
  neon: { label: 'Neon-Grün', color: '#b8f53a', ink: '#0f1011' },
  orange: { label: 'Signal-Orange', color: '#ff7424', ink: '#0f1011' },
  rot: { label: 'Hantel-Rot', color: '#ff4b3e', ink: '#0f1011' },
} as const;

export type AccentId = keyof typeof ACCENTS;
export const DEFAULT_ACCENT: AccentId = 'neon';

/** Standard: alle 4 Wochen an ein Backup erinnern. */
export const DEFAULT_BACKUP_REMINDER_DAYS = 28;
/** "Später" schiebt die Backup-Erinnerung um so viele Tage. */
export const BACKUP_SNOOZE_DAYS = 7;
