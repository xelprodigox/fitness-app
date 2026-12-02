import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import type Dexie from 'dexie';
import { BACKUP_APP_ID, BACKUP_FILE_PREFIX } from '../config/app';

/*
 * Backup = eine ZIP-Datei mit
 *   manifest.json        – Kennung, Versionen, Datum, Anzahl Einträge pro Tabelle
 *   data/<tabelle>.json  – alle Zeilen der Tabelle
 *   files/<tabelle>/...  – Dateien (z. B. Fotos), die in den Zeilen als Blob gespeichert sind
 *
 * Das Backup ist allgemein gebaut: Es nimmt automatisch ALLE Tabellen der Datenbank mit.
 * Neue Tabellen aus späteren Phasen (Trainings, Fotos …) sind also ohne Änderung dabei.
 */

/** Version des Backup-Formats. Erhöhen, wenn sich der Aufbau der ZIP-Datei ändert. */
export const BACKUP_FORMAT_VERSION = 1;

export interface BackupManifest {
  app: string;
  formatVersion: number;
  /** Datenbank-Version beim Export (Dexie `verno`). */
  dbVersion: number;
  appVersion: string;
  exportedAt: number;
  counts: Record<string, number>;
  fileCount: number;
}

/** In den JSON-Daten steht statt eines Blobs dieser Verweis auf die Datei in der ZIP. */
interface BlobRef {
  __blob: string;
  type: string;
}

const MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'audio/mpeg': 'mp3',
};

function isBlobRef(value: unknown): value is BlobRef {
  return typeof value === 'object' && value !== null && typeof (value as BlobRef).__blob === 'string';
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}

/** Ersetzt alle Blobs in einer Zeile durch Verweise und sammelt die Blobs ein. */
function extractBlobs(
  value: unknown,
  table: string,
  collect: (path: string, blob: Blob) => void,
  counter: { n: number },
): unknown {
  if (value instanceof Blob) {
    const ext = MIME_EXT[value.type] ?? 'bin';
    const path = `files/${table}/${++counter.n}.${ext}`;
    collect(path, value);
    return { __blob: path, type: value.type } satisfies BlobRef;
  }
  if (Array.isArray(value)) return value.map((v) => extractBlobs(v, table, collect, counter));
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = extractBlobs(v, table, collect, counter);
    return out;
  }
  return value;
}

/** Gegenstück zu extractBlobs: macht aus Verweisen wieder Blobs. */
function restoreBlobs(value: unknown, files: Record<string, Uint8Array>): unknown {
  if (isBlobRef(value)) {
    const bytes = files[value.__blob];
    if (!bytes) throw new BackupError(`Im Backup fehlt die Datei ${value.__blob}.`);
    return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: value.type });
  }
  if (Array.isArray(value)) return value.map((v) => restoreBlobs(v, files));
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = restoreBlobs(v, files);
    return out;
  }
  return value;
}

export class BackupError extends Error {}

/** Erstellt die Backup-ZIP aus der kompletten Datenbank. */
export async function createBackup(
  database: Dexie,
  appVersion: string,
  now = Date.now(),
): Promise<{ bytes: Uint8Array; manifest: BackupManifest }> {
  const zip: Zippable = {};
  const counts: Record<string, number> = {};
  const blobs: { path: string; blob: Blob }[] = [];

  await database.transaction('r', database.tables, async () => {
    for (const table of database.tables) {
      const rows = await table.toArray();
      counts[table.name] = rows.length;
      const counter = { n: 0 };
      const clean = rows.map((row) =>
        extractBlobs(row, table.name, (path, blob) => blobs.push({ path, blob }), counter),
      );
      zip[`data/${table.name}.json`] = strToU8(JSON.stringify(clean));
    }
  });

  // Fotos sind schon komprimiert (JPEG) -> ohne erneute Kompression speichern (level 0), das ist schneller.
  for (const { path, blob } of blobs) {
    zip[path] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }];
  }

  const manifest: BackupManifest = {
    app: BACKUP_APP_ID,
    formatVersion: BACKUP_FORMAT_VERSION,
    dbVersion: database.verno,
    appVersion,
    exportedAt: now,
    counts,
    fileCount: blobs.length,
  };
  zip['manifest.json'] = strToU8(JSON.stringify(manifest, null, 2));

  // Hinweis: zipSync läuft im Haupt-Thread. Die async-Variante von fflate nutzt Worker aus
  // blob:-URLs, die unsere Sicherheitsregel (CSP) bewusst verbietet.
  return { bytes: zipSync(zip, { level: 6 }), manifest };
}

export interface ParsedBackup {
  manifest: BackupManifest;
  tables: Record<string, unknown[]>;
}

/** Liest und prüft eine Backup-ZIP, ohne etwas an der Datenbank zu ändern. */
export function readBackup(bytes: Uint8Array, database: Dexie): ParsedBackup {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new BackupError('Die Datei ist keine gültige ZIP-Datei.');
  }

  const manifestBytes = files['manifest.json'];
  if (!manifestBytes) throw new BackupError('Das ist kein Backup dieser App (manifest.json fehlt).');

  let manifest: BackupManifest;
  try {
    manifest = JSON.parse(strFromU8(manifestBytes));
  } catch {
    throw new BackupError('Die Backup-Datei ist beschädigt (manifest.json unlesbar).');
  }
  if (manifest.app !== BACKUP_APP_ID) throw new BackupError('Das ist kein Backup dieser App.');
  if (manifest.formatVersion > BACKUP_FORMAT_VERSION || manifest.dbVersion > database.verno) {
    throw new BackupError(
      'Dieses Backup stammt aus einer neueren Version der App. Aktualisiere zuerst die App und versuch es dann noch einmal.',
    );
  }
  // Ältere Backups (kleinere dbVersion): Tabellen, die es damals noch nicht gab, bleiben einfach leer.
  // (Version 1 -> 2 hat nur neue Tabellen hinzugefügt, nichts umgebaut.)

  const tables: Record<string, unknown[]> = {};
  for (const table of database.tables) {
    const raw = files[`data/${table.name}.json`];
    if (!raw) {
      tables[table.name] = [];
      continue;
    }
    let rows: unknown;
    try {
      rows = JSON.parse(strFromU8(raw));
    } catch {
      throw new BackupError(`Die Backup-Datei ist beschädigt (Tabelle „${table.name}“ unlesbar).`);
    }
    if (!Array.isArray(rows)) throw new BackupError(`Die Backup-Datei ist beschädigt (Tabelle „${table.name}“).`);
    tables[table.name] = rows.map((row) => restoreBlobs(row, files));
  }
  return { manifest, tables };
}

/**
 * Ersetzt ALLE Daten der Datenbank durch das Backup.
 * Läuft in einer Transaktion: Geht etwas schief, bleibt der alte Stand vollständig erhalten.
 */
export async function restoreBackup(database: Dexie, backup: ParsedBackup): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    for (const table of database.tables) {
      await table.clear();
      const rows = backup.tables[table.name] ?? [];
      if (rows.length) await table.bulkAdd(rows);
    }
  });
}

/** Dateiname wie "keepgoing-backup-2026-12-02.zip". */
export function backupFileName(now = Date.now()): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${BACKUP_FILE_PREFIX}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.zip`;
}
