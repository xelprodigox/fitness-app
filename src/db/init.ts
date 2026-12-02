import { DEFAULT_ACCENT, DEFAULT_BACKUP_REMINDER_DAYS } from '../config/app';
import { META_ACTIVE_PROFILE, META_FIRST_START, type FitnessDB, type Settings } from './db';

export function defaultSettings(profileId: string): Settings {
  return {
    profileId,
    accent: DEFAULT_ACCENT,
    backupReminderDays: DEFAULT_BACKUP_REMINDER_DAYS,
  };
}

/**
 * Sorgt beim Start dafür, dass es ein aktives Profil mit Einstellungen gibt.
 * Läuft auch nach einem Import oder nach "Alle Daten löschen" und ergänzt nur, was fehlt.
 * Gibt die ID des aktiven Profils zurück.
 */
export async function ensureProfile(database: FitnessDB, now = Date.now()): Promise<string> {
  return database.transaction('rw', database.meta, database.profiles, database.settings, async () => {
    if (!(await database.meta.get(META_FIRST_START))) {
      await database.meta.put({ key: META_FIRST_START, value: now });
    }

    let profileId = (await database.meta.get(META_ACTIVE_PROFILE))?.value as string | undefined;
    if (!profileId || !(await database.profiles.get(profileId))) {
      const existing = await database.profiles.toCollection().first();
      profileId = existing?.id ?? crypto.randomUUID();
      if (!existing) await database.profiles.add({ id: profileId, createdAt: now });
      await database.meta.put({ key: META_ACTIVE_PROFILE, value: profileId });
    }

    if (!(await database.settings.get(profileId))) {
      await database.settings.add(defaultSettings(profileId));
    }
    return profileId;
  });
}

export async function getFirstStart(database: FitnessDB): Promise<number> {
  return ((await database.meta.get(META_FIRST_START))?.value as number | undefined) ?? Date.now();
}
