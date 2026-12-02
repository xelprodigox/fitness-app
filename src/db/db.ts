import Dexie, { type EntityTable } from 'dexie';
import type { AccentId } from '../config/app';

/*
 * Lokale Datenbank (IndexedDB im Browser, über Dexie.js).
 * Alle Daten bleiben auf dem Gerät. Es gibt keinen Server.
 *
 * Regeln für die Datenstruktur (damit später mehrere Nutzer oder ein Sync möglich sind):
 * - Jede Datenzeile, die einer Person gehört, hat ein Feld `profileId`.
 * - IDs sind zufällige UUIDs (crypto.randomUUID), nicht fortlaufende Zahlen.
 * - Zeitpunkte werden als Zahl gespeichert (Millisekunden seit 1970, `Date.now()`),
 *   Kalendertage als Text 'JJJJ-MM-TT'. Keine Date-Objekte – so bleibt das Backup (JSON) eindeutig.
 * - Fotos werden später als Blob gespeichert; das Backup legt sie als eigene Dateien in die ZIP.
 *
 * Neue Tabellen in späteren Phasen: neue `this.version(n).stores({...})` unten anhängen,
 * bestehende Versionen nie ändern.
 */

/** Ein Profil = eine Person. Aktuell gibt es genau eins. */
export interface Profile {
  id: string;
  createdAt: number;
  name?: string;
}

/** Einstellungen pro Profil. */
export interface Settings {
  profileId: string;
  accent: AccentId;
  /** Nach wie vielen Tagen ohne Backup erinnert wird. */
  backupReminderDays: number;
  /** Zeitpunkt des letzten erfolgreich gesicherten Backups. */
  lastBackupAt?: number;
  /** Bis zu diesem Zeitpunkt wird die Backup-Erinnerung nicht gezeigt ("Später"). */
  backupSnoozedUntil?: number;
  /** Hinweis "Zum Home-Bildschirm hinzufügen" ausgeblendet. */
  installHintDismissed?: boolean;
}

/** Allgemeine App-Werte, die keinem Profil gehören (z. B. welches Profil aktiv ist). */
export interface MetaEntry {
  key: string;
  value: unknown;
}

export const META_ACTIVE_PROFILE = 'activeProfileId';
export const META_FIRST_START = 'firstStartAt';

export class FitnessDB extends Dexie {
  meta!: EntityTable<MetaEntry, 'key'>;
  profiles!: EntityTable<Profile, 'id'>;
  settings!: EntityTable<Settings, 'profileId'>;

  constructor(name = 'fitness-app') {
    super(name);
    // Version 1 (Phase 1): Grundgerüst.
    this.version(1).stores({
      meta: 'key',
      profiles: 'id',
      settings: 'profileId',
    });
  }
}

/** Die eine Datenbank-Instanz der App. */
export const db = new FitnessDB();
