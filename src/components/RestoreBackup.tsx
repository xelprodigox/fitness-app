import { useRef, useState } from 'react';
import { db } from '../db/db';
import { useApp } from '../hooks/useApp';
import { BackupError, readBackup, restoreBackup, type BackupManifest, type ParsedBackup } from '../db/backup';
import { formatDate } from '../lib/dates';
import { ConfirmDialog } from './ConfirmDialog';

const timeFmt = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });

/** Text nach "mit …": "14 Einträgen und 3 Fotos". Interne Tabellen (meta) zählen nicht mit. */
export function describeContent(manifest: BackupManifest): string {
  const entries = Object.entries(manifest.counts)
    .filter(([table]) => table !== 'meta')
    .reduce((sum, [, n]) => sum + n, 0);
  // Jedes Foto liegt zweimal in der ZIP (groß + Vorschaubild) -> Fotos nach Zeilen der Foto-Tabelle zählen.
  const files = manifest.counts.photos ?? manifest.fileCount;
  const entryText = `${entries} ${entries === 1 ? 'Eintrag' : 'Einträgen'}`;
  if (files === 0) return `${entryText}, ohne Fotos`;
  return `${entryText} und ${files} ${files === 1 ? 'Foto' : 'Fotos'}`;
}

/**
 * Knopf "Backup-Datei auswählen" mit Prüfung, Vorschau und Bestätigung.
 * Wird auf der Backup-Seite und beim ersten Start (neues iPhone) benutzt.
 */
export function RestoreBackup({ buttonClass = 'btn btn-secondary btn-block', buttonLabel = 'Backup-Datei auswählen' }: { buttonClass?: string; buttonLabel?: string }) {
  const { reloadProfile } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState<ParsedBackup | null>(null);
  const [restoring, setRestoring] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const pickFile = async (file: File | undefined) => {
    setError(null);
    setDone(null);
    if (!file) return;
    try {
      setPending(readBackup(new Uint8Array(await file.arrayBuffer()), db));
    } catch (err) {
      setError(err instanceof BackupError ? err.message : 'Die Datei konnte nicht gelesen werden.');
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const restore = async () => {
    if (!pending) return;
    setRestoring(true);
    try {
      await restoreBackup(db, pending);
      setDone(`Wiederhergestellt: Backup vom ${formatDate(pending.manifest.exportedAt)}.`);
      await reloadProfile();
    } catch (err) {
      console.error(err);
      setError('Wiederherstellen hat nicht geklappt. Deine bisherigen Daten sind unverändert.');
    } finally {
      setRestoring(false);
      setPending(null);
    }
  };

  return (
    <>
      {error && (
        <div className="status status--error" role="alert">
          {error}
        </div>
      )}
      {done && (
        <div className="status" role="status">
          {done}
        </div>
      )}
      <div className="btn-row">
        <button type="button" className={buttonClass} onClick={() => fileInput.current?.click()}>
          {buttonLabel}
        </button>
      </div>
      <input
        ref={fileInput}
        type="file"
        accept=".zip,application/zip"
        hidden
        onChange={(e) => void pickFile(e.target.files?.[0])}
      />
      <ConfirmDialog
        open={pending !== null}
        title="Backup wiederherstellen?"
        confirmLabel="Wiederherstellen"
        busy={restoring}
        onConfirm={() => void restore()}
        onCancel={() => setPending(null)}
      >
        {pending && (
          <>
            <p className="dialog-text">
              Backup vom {formatDate(pending.manifest.exportedAt)} um {timeFmt.format(pending.manifest.exportedAt)} Uhr mit{' '}
              {describeContent(pending.manifest)}.
            </p>
            <p className="dialog-text">Alle aktuellen Daten auf diesem Gerät werden dabei ersetzt.</p>
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
