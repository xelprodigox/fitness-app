import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { ChevronLeft } from 'lucide-react';
import { db } from '../db/db';
import { useApp } from '../hooks/useApp';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  BackupError,
  backupFileName,
  createBackup,
  readBackup,
  restoreBackup,
  type BackupManifest,
  type ParsedBackup,
} from '../db/backup';
import { formatDate } from '../lib/dates';
import { deliverFile } from '../lib/share';
import { formatBytes } from '../lib/storage';

const REMINDER_OPTIONS = [
  { days: 7, label: '1 Woche' },
  { days: 14, label: '2 Wochen' },
  { days: 28, label: '4 Wochen' },
  { days: 56, label: '8 Wochen' },
];

const timeFmt = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });

/** Text nach "mit …": "14 Einträgen und 3 Fotos". Interne Tabellen (meta) zählen nicht mit. */
function describeContent(manifest: BackupManifest): string {
  const entries = Object.entries(manifest.counts)
    .filter(([table]) => table !== 'meta')
    .reduce((sum, [, n]) => sum + n, 0);
  const files = manifest.fileCount;
  const entryText = `${entries} ${entries === 1 ? 'Eintrag' : 'Einträgen'}`;
  if (files === 0) return `${entryText}, ohne Fotos`;
  return `${entryText} und ${files} ${files === 1 ? 'Foto' : 'Fotos'}`;
}

type ExportState =
  | { step: 'idle' }
  | { step: 'preparing' }
  | { step: 'ready'; file: File; manifest: BackupManifest; note?: string }
  | { step: 'done'; message: string };

export function BackupScreen() {
  const { profileId, settings, reloadProfile } = useApp();
  const [exportState, setExportState] = useState<ExportState>({ step: 'idle' });
  const [importError, setImportError] = useState<string | null>(null);
  const [importDone, setImportDone] = useState<string | null>(null);
  const [pending, setPending] = useState<ParsedBackup | null>(null);
  const [restoring, setRestoring] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Schritt 1: Datei erstellen. (Getrennt vom Sichern, weil das iPhone das Teilen-Menü
  // nur direkt nach einem Tipp öffnet – nicht nach längerer Vorbereitung.)
  const prepare = async () => {
    setExportState({ step: 'preparing' });
    try {
      const { bytes, manifest } = await createBackup(db, __APP_VERSION__);
      const file = new File([bytes as Uint8Array<ArrayBuffer>], backupFileName(), { type: 'application/zip' });
      setExportState({ step: 'ready', file, manifest });
    } catch (err) {
      console.error(err);
      setExportState({ step: 'done', message: 'Das Backup konnte nicht erstellt werden. Versuch es noch einmal.' });
    }
  };

  // Schritt 2: Datei sichern (Teilen-Menü bzw. Download).
  const save = async (file: File, manifest: BackupManifest) => {
    const result = await deliverFile(file);
    if (result === 'cancelled') {
      setExportState({ step: 'ready', file, manifest, note: 'Abgebrochen. Das Backup ist noch nicht gesichert.' });
      return;
    }
    await db.settings.update(profileId, { lastBackupAt: Date.now(), backupSnoozedUntil: undefined });
    setExportState({
      step: 'done',
      message:
        result === 'shared'
          ? 'Gesichert. Schau am besten kurz in der Dateien-App nach, ob die Datei angekommen ist.'
          : 'Die Datei wurde heruntergeladen.',
    });
  };

  const pickFile = async (file: File | undefined) => {
    setImportError(null);
    setImportDone(null);
    if (!file) return;
    try {
      const parsed = readBackup(new Uint8Array(await file.arrayBuffer()), db);
      setPending(parsed);
    } catch (err) {
      setImportError(err instanceof BackupError ? err.message : 'Die Datei konnte nicht gelesen werden.');
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const restore = async () => {
    if (!pending) return;
    setRestoring(true);
    try {
      await restoreBackup(db, pending);
      await reloadProfile();
      setImportDone(`Wiederhergestellt: Backup vom ${formatDate(pending.manifest.exportedAt)}.`);
    } catch (err) {
      console.error(err);
      setImportError('Wiederherstellen hat nicht geklappt. Deine bisherigen Daten sind unverändert.');
    } finally {
      setRestoring(false);
      setPending(null);
    }
  };

  return (
    <main className="screen">
      <Link to="/profil" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Profil
      </Link>
      <h1 className="screen-title">Backup</h1>
      <p className="screen-intro">
        Ein Backup ist eine Datei mit allen deinen Daten und Fotos. Damit holst du alles zurück, zum Beispiel auf einem
        neuen iPhone.
      </p>

      <section className="section" aria-labelledby="export-title">
        <h2 id="export-title" className="section-title">
          Backup erstellen
        </h2>
        <p className="section-text">
          {settings.lastBackupAt
            ? `Letztes Backup am ${formatDate(settings.lastBackupAt)}.`
            : 'Du hast noch kein Backup gemacht.'}
        </p>
        <p className="section-text">
          Speicher die Datei am besten „Auf meinem iPhone“ oder schick sie per AirDrop an deinen Mac. In iCloud Drive ist
          sie vor Verlust sicher, liegt dann aber bei Apple.
        </p>

        {exportState.step === 'ready' ? (
          <>
            <div className="status" role="status">
              Fertig: {formatBytes(exportState.file.size)} mit {describeContent(exportState.manifest)}.
              {exportState.note && <> {exportState.note}</>}
            </div>
            <div className="btn-row">
              <button className="btn btn-primary btn-block" onClick={() => void save(exportState.file, exportState.manifest)}>
                Backup sichern
              </button>
            </div>
          </>
        ) : (
          <>
            {exportState.step === 'done' && (
              <div className="status" role="status">
                {exportState.message}
              </div>
            )}
            <div className="btn-row">
              <button
                className="btn btn-primary btn-block"
                onClick={() => void prepare()}
                disabled={exportState.step === 'preparing'}
              >
                {exportState.step === 'preparing' ? 'Wird erstellt …' : 'Backup erstellen'}
              </button>
            </div>
          </>
        )}
      </section>

      <section className="section" aria-labelledby="reminder-title">
        <h2 id="reminder-title" className="section-title">
          Erinnerung
        </h2>
        <p className="section-text">Die App erinnert dich beim Öffnen, wenn dein letztes Backup so lange her ist.</p>
        <div className="segments" role="radiogroup" aria-labelledby="reminder-title">
          {REMINDER_OPTIONS.map((opt) => (
            <button
              key={opt.days}
              className="segment"
              role="radio"
              aria-checked={settings.backupReminderDays === opt.days}
              onClick={() => void db.settings.update(profileId, { backupReminderDays: opt.days })}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="import-title">
        <h2 id="import-title" className="section-title">
          Wiederherstellen
        </h2>
        <p className="section-text">
          Wähle eine Backup-Datei aus. Bevor etwas passiert, siehst du, von wann sie ist.
        </p>
        {importError && (
          <div className="status status--error" role="alert">
            {importError}
          </div>
        )}
        {importDone && (
          <div className="status" role="status">
            {importDone}
          </div>
        )}
        <div className="btn-row">
          <button className="btn btn-secondary btn-block" onClick={() => fileInput.current?.click()}>
            Backup-Datei auswählen
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".zip,application/zip"
          hidden
          onChange={(e) => void pickFile(e.target.files?.[0])}
        />
      </section>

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
              Backup vom {formatDate(pending.manifest.exportedAt)} um {timeFmt.format(pending.manifest.exportedAt)} Uhr
              mit {describeContent(pending.manifest)}.
            </p>
            <p className="dialog-text">Alle aktuellen Daten auf diesem Gerät werden dabei ersetzt.</p>
          </>
        )}
      </ConfirmDialog>
    </main>
  );
}
