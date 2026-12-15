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

/*
 * Farben: ab Version 2.1 fest (Midnight Black, Azure Blue, Vermillion Orange) – siehe src/styles/tokens.css.
 * Die frühere Auswahl der Akzentfarbe gibt es nicht mehr.
 */

/** Standard: alle 4 Wochen an ein Backup erinnern. */
export const DEFAULT_BACKUP_REMINDER_DAYS = 28;
/** "Später" schiebt die Backup-Erinnerung um so viele Tage. */
export const BACKUP_SNOOZE_DAYS = 7;
