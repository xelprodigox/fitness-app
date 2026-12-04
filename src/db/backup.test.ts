import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { FitnessDB } from './db';
import { ensureProfile } from './init';
import { BackupError, backupFileName, createBackup, readBackup, restoreBackup } from './backup';

/** Test-Datenbank mit zusätzlicher Foto-Tabelle, um Blobs (Fotos) im Backup zu prüfen. */
class PhotoTestDB extends Dexie {
  photos!: Dexie.Table<{ id: string; profileId: string; image: Blob; meta: { view: string } }, string>;
  constructor(name: string) {
    super(name);
    this.version(1).stores({ photos: 'id, profileId' });
  }
}

let n = 0;
const freshName = () => `test-${++n}-${Math.random()}`;

describe('Backup', () => {
  it('exportiert und importiert alle Daten (Rundreise)', async () => {
    const source = new FitnessDB(freshName());
    const profileId = await ensureProfile(source, 1000);
    await source.settings.update(profileId, { accent: 'rot', lastBackupAt: 5000 });

    const { bytes, manifest } = await createBackup(source, '0.1.0', 9999);
    expect(manifest.counts).toEqual({ meta: 2, profiles: 1, settings: 1, workouts: 0, exercises: 0, intervalTemplates: 0, plans: 0, checkins: 0, photos: 0 });
    expect(manifest.exportedAt).toBe(9999);

    // In eine andere Datenbank mit anderem Inhalt importieren -> wird komplett ersetzt.
    const target = new FitnessDB(freshName());
    await ensureProfile(target, 2000);
    const parsed = readBackup(bytes, target);
    await restoreBackup(target, parsed);

    expect(await target.profiles.toArray()).toEqual(await source.profiles.toArray());
    expect(await target.settings.toArray()).toEqual(await source.settings.toArray());
    expect(await target.meta.toArray()).toEqual(await source.meta.toArray());
    expect((await target.settings.get(profileId))?.accent).toBe('rot');
  });

  it('nimmt Fotos (Blobs) als Dateien mit und stellt sie wieder her', async () => {
    const source = new PhotoTestDB(freshName());
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3, 4, 0xff, 0xd9]);
    await source.photos.add({ id: 'p1', profileId: 'x', image: new Blob([jpeg], { type: 'image/jpeg' }), meta: { view: 'vorne' } });

    const { bytes, manifest } = await createBackup(source, '0.1.0');
    expect(manifest.fileCount).toBe(1);

    const target = new PhotoTestDB(freshName());
    await restoreBackup(target, readBackup(bytes, target));
    const restored = await target.photos.get('p1');
    expect(restored?.meta.view).toBe('vorne');
    expect(restored?.image.type).toBe('image/jpeg');
    expect(new Uint8Array(await restored!.image.arrayBuffer())).toEqual(jpeg);
  });

  it('lehnt fremde oder kaputte Dateien ab und ändert dann nichts', async () => {
    const database = new FitnessDB(freshName());
    await ensureProfile(database);

    expect(() => readBackup(strToU8('kein zip'), database)).toThrow(BackupError);
    expect(() => readBackup(zipSync({ 'foo.txt': strToU8('x') }), database)).toThrow(/kein Backup/);

    const foreign = zipSync({ 'manifest.json': strToU8(JSON.stringify({ app: 'andere-app', formatVersion: 1, dbVersion: 1 })) });
    expect(() => readBackup(foreign, database)).toThrow(/kein Backup dieser App/);

    const newer = zipSync({ 'manifest.json': strToU8(JSON.stringify({ app: 'fitness-app', formatVersion: 1, dbVersion: 99 })) });
    expect(() => readBackup(newer, database)).toThrow(/neueren Version/);

    expect(await database.profiles.count()).toBe(1);
  });

  it('spielt alte Backups (Version 1, ohne Trainingsdaten) ein', async () => {
    const profile = { id: 'p1', createdAt: 1, onboardedAt: 2 };
    const old = zipSync({
      'manifest.json': strToU8(JSON.stringify({ app: 'fitness-app', formatVersion: 1, dbVersion: 1, exportedAt: 3 })),
      'data/meta.json': strToU8(JSON.stringify([{ key: 'activeProfileId', value: 'p1' }])),
      'data/profiles.json': strToU8(JSON.stringify([profile])),
      'data/settings.json': strToU8(JSON.stringify([{ profileId: 'p1', accent: 'orange', backupReminderDays: 28 }])),
    });
    const database = new FitnessDB(freshName());
    await ensureProfile(database);
    await database.workouts.add({ id: 'w', profileId: 'x', type: 'lauf', status: 'fertig', source: 'live', startedAt: 1, updatedAt: 1, exerciseIds: [] });
    await restoreBackup(database, readBackup(old, database));
    expect(await database.profiles.toArray()).toEqual([profile]);
    expect(await database.workouts.count()).toBe(0);
  });

  it('erzeugt Dateinamen mit Datum', () => {
    expect(backupFileName(new Date(2026, 11, 2).getTime())).toBe('keepgoing-backup-2026-12-02.zip');
  });
});
