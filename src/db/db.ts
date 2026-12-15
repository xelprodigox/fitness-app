import Dexie, { type EntityTable } from 'dexie';
import { emptyProfileData, type ProfileData } from '../profile/model';
import type { IntervalTemplate, Workout } from '../training/model';
import type { CustomExercise } from '../training/exercises';
import type { Plan } from '../plan/model';
import type { Checkin, CheckinRhythm, Photo } from '../checkin/model';
import type { Weekday } from '../profile/model';
import type { CustomQuote } from '../motivation/quotes';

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

/**
 * Ein Profil = eine Person. Aktuell gibt es genau eins.
 * Die Angaben aus der Einrichtung (ProfileData) liegen direkt im Profil.
 */
export interface Profile extends Partial<ProfileData> {
  id: string;
  createdAt: number;
  name?: string;
  /** Zeitpunkt, an dem die Einrichtung abgeschlossen wurde. Fehlt = Einrichtung zeigen. */
  onboardedAt?: number;
}

/** Profil-Angaben vollständig (fehlende Felder mit Standardwerten). */
export function profileData(profile: Profile | undefined): ProfileData {
  const base = emptyProfileData();
  if (!profile) return base;
  const { id: _id, createdAt: _c, name: _n, onboardedAt: _o, ...data } = profile;
  return { ...base, ...data, start: { ...base.start, ...data.start } };
}

/** Einstellungen pro Profil. */
export interface Settings {
  profileId: string;
  /** Bis Version 2.0 die gewählte Akzentfarbe. Ab 2.1 sind die Farben fest; das Feld wird nur noch mitgesichert. */
  accent?: string;
  /** Nach wie vielen Tagen ohne Backup erinnert wird. */
  backupReminderDays: number;
  /** Zeitpunkt des letzten erfolgreich gesicherten Backups. */
  lastBackupAt?: number;
  /** Bis zu diesem Zeitpunkt wird die Backup-Erinnerung nicht gezeigt ("Später"). */
  backupSnoozedUntil?: number;
  /** Hinweis "Zum Home-Bildschirm hinzufügen" ausgeblendet. */
  installHintDismissed?: boolean;
  /** Töne im Training (Pausenende, Intervallwechsel). Fehlt = an. */
  soundOff?: boolean;
  /** Check-in-Rhythmus. Fehlt = wöchentlich am Montag. */
  checkinRhythm?: CheckinRhythm;
  checkinWeekday?: Weekday;
  /** Tag im Monat (1–28) bei monatlichem Check-in. */
  checkinMonthDay?: number;
  /** Zuletzt gezeigte Sprüche (IDs), damit derselbe nicht zu oft kommt. */
  quoteHistory?: string[];
  /** Ausgeblendete Sprüche (IDs). */
  hiddenQuotes?: string[];
  /** Eigene Sprüche. */
  customQuotes?: CustomQuote[];
  /** Zuletzt gefeiertes Level und wann (für die Level-Feier). */
  levelSeen?: number;
  levelSeenAt?: number;
  /** Weckruf nach einer Pause an diesem Tag ('JJJJ-MM-TT') weggeklickt. */
  comebackDismissedDay?: string;
}

/** Allgemeine App-Werte, die keinem Profil gehören (z. B. welches Profil aktiv ist). */
export interface MetaEntry {
  key: string;
  value: unknown;
}

export const META_ACTIVE_PROFILE = 'activeProfileId';
export const META_FIRST_START = 'firstStartAt';
/** Zwischenstand der Einrichtung, falls die App mittendrin geschlossen wird. */
export const META_ONBOARDING_DRAFT = 'onboardingDraft';

export class FitnessDB extends Dexie {
  meta!: EntityTable<MetaEntry, 'key'>;
  profiles!: EntityTable<Profile, 'id'>;
  settings!: EntityTable<Settings, 'profileId'>;
  workouts!: EntityTable<Workout, 'id'>;
  exercises!: EntityTable<CustomExercise, 'id'>;
  intervalTemplates!: EntityTable<IntervalTemplate, 'id'>;
  plans!: EntityTable<Plan, 'id'>;
  checkins!: EntityTable<Checkin, 'id'>;
  photos!: EntityTable<Photo, 'id'>;

  constructor(name = 'fitness-app') {
    super(name);
    // Version 1 (Phase 1): Grundgerüst.
    this.version(1).stores({
      meta: 'key',
      profiles: 'id',
      settings: 'profileId',
    });
    // Version 2 (Phase 3): Trainingseinheiten, eigene Übungen, eigene Intervall-Vorlagen.
    // Indizes: nach Profil + Startzeit (Verlauf), nach Profil + Status (laufende Einheit),
    // nach Übung (wann zuletzt gemacht, Bestleistungen).
    this.version(2).stores({
      workouts: 'id, [profileId+startedAt], [profileId+status], *exerciseIds',
      exercises: 'id, profileId',
      intervalTemplates: 'id, profileId',
    });
    // Version 3 (Phase 4): Trainingspläne. Index nach Profil + Status (aktiver Plan).
    this.version(3).stores({
      plans: 'id, [profileId+status]',
    });
    // Version 4 (Phase 5): Check-ins und Fortschrittsfotos (Fotos als Blob, nur auf dem Gerät).
    // Indizes: Check-ins nach Profil + Tag; Fotos nach Profil + Ansicht + Tag (Vergleich, Posen-Hilfe)
    // und nach Check-in (Fotos eines Check-ins).
    this.version(4).stores({
      checkins: 'id, [profileId+date]',
      photos: 'id, [profileId+view+date], checkinId',
    });
  }
}

/** Die eine Datenbank-Instanz der App. */
export const db = new FitnessDB();
