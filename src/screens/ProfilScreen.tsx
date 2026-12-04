import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Check, ChevronRight } from 'lucide-react';
import { ACCENTS, APP_NAME, type AccentId } from '../config/app';
import { db } from '../db/db';
import { useApp } from '../hooks/useApp';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Upcoming } from '../components/Upcoming';
import { formatDate } from '../lib/dates';
import { formatBytes, getStorageStatus, requestPersistentStorage, type StorageStatus } from '../lib/storage';
import { isStandalone } from '../lib/platform';
import { setSoundEnabled, sounds, unlockAudio } from '../lib/sound';
import { profileData } from '../db/db';
import { SECTIONS } from '../profile/sections';

export function ProfilScreen() {
  const { profileId, profile, settings, reloadProfile } = useApp();
  const data = profileData(profile);
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    void getStorageStatus().then(setStorage);
  }, []);

  const chooseAccent = (accent: AccentId) => void db.settings.update(profileId, { accent });

  const chooseSound = (on: boolean) => {
    unlockAudio();
    setSoundEnabled(on);
    void db.settings.update(profileId, { soundOff: !on });
    if (on) sounds.restDone();
  };

  const askPersist = async () => {
    await requestPersistentStorage();
    setStorage(await getStorageStatus());
  };

  const resetAll = async () => {
    setResetting(true);
    try {
      await db.transaction('rw', db.tables, async () => {
        for (const table of db.tables) await table.clear();
      });
      await reloadProfile();
    } finally {
      setResetting(false);
      setConfirmReset(false);
    }
  };

  return (
    <main className="screen">
      <h1 className="screen-title">Profil</h1>

      <section aria-labelledby="about-title">
        <h2 id="about-title" className="section-title">
          Deine Angaben
        </h2>
        <div className="rows">
          {SECTIONS.map((s) => (
            <Link key={s.id} to={`/profil/${s.id}`} className="row">
              <span className="row-label">
                {s.title}
                <span className="row-sub">{s.summary(data)}</span>
              </span>
              <ChevronRight className="row-chevron" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="motivation-title">
        <h2 id="motivation-title" className="section-title">
          Motivation
        </h2>
        <div className="rows">
          <Link to="/level" className="row">
            <span className="row-label">
              Level und Punkte
              <span className="row-sub">Wie du XP sammelst und welche Level es gibt</span>
            </span>
            <ChevronRight className="row-chevron" aria-hidden="true" />
          </Link>
          <Link to="/profil/sprueche" className="row">
            <span className="row-label">
              Sprüche
              <span className="row-sub">
                {settings.customQuotes?.length ? `${settings.customQuotes.length} eigene` : 'Eigene hinzufügen'}
                {settings.hiddenQuotes?.length ? ` · ${settings.hiddenQuotes.length} ausgeblendet` : ''}
              </span>
            </span>
            <ChevronRight className="row-chevron" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="accent-title">
        <h2 id="accent-title" className="section-title">
          Akzentfarbe
        </h2>
        <p className="section-text">Such dir aus, welche Farbe dich anspringt. Du kannst sie jederzeit wechseln.</p>
        <div className="swatches" role="radiogroup" aria-labelledby="accent-title">
          {(Object.keys(ACCENTS) as AccentId[]).map((id) => {
            const selected = settings.accent === id;
            return (
              <button
                key={id}
                className="swatch"
                role="radio"
                aria-checked={selected}
                onClick={() => chooseAccent(id)}
              >
                <span className="swatch-chip" style={{ background: ACCENTS[id].color }} aria-hidden="true">
                  {selected && <Check size={24} strokeWidth={3} />}
                </span>
                <span className="swatch-name">{ACCENTS[id].label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="sound-title">
        <h2 id="sound-title" className="section-title">
          Töne im Training
        </h2>
        <p className="section-text">
          Ein Ton am Ende der Pause und bei jedem Wechsel im Intervall-Timer. Töne gibt es nur, solange die App offen ist. Ist dein
          iPhone lautlos gestellt, hörst du sie eventuell nicht.
        </p>
        <div className="segments" role="radiogroup" aria-label="Töne im Training">
          <button type="button" role="radio" className="segment" aria-checked={!settings.soundOff} onClick={() => chooseSound(true)}>
            An
          </button>
          <button type="button" role="radio" className="segment" aria-checked={!!settings.soundOff} onClick={() => chooseSound(false)}>
            Aus
          </button>
        </div>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-quiet"
            disabled={!!settings.soundOff}
            onClick={() => {
              unlockAudio();
              sounds.restDone();
            }}
          >
            Ton testen
          </button>
        </div>
      </section>

      <section className="section" aria-labelledby="data-title">
        <h2 id="data-title" className="section-title">
          Deine Daten
        </h2>
        <p className="section-text">
          Alles, was du einträgst, bleibt auf diesem Gerät. Es gibt keinen Server und kein Konto.
        </p>
        <div className="rows">
          <Link to="/profil/backup" className="row">
            <span className="row-label">
              Backup und Wiederherstellen
              <span className="row-sub">
                {settings.lastBackupAt
                  ? `Letztes Backup am ${formatDate(settings.lastBackupAt)}`
                  : 'Noch kein Backup gemacht'}
              </span>
            </span>
            <ChevronRight className="row-chevron" aria-hidden="true" />
          </Link>
          <div className="row">
            <span className="row-label">
              Dauerhafter Speicher
              <span className="row-sub">Der Browser löscht die Daten nicht von selbst.</span>
            </span>
            <span className="row-value">
              {storage === null ? '…' : storage.persisted === true ? 'Aktiv' : storage.persisted === false ? 'Nicht bestätigt' : 'Unbekannt'}
            </span>
          </div>
          <div className="row">
            <span className="row-label">Belegter Speicher</span>
            <span className="row-value num">
              {storage?.usageBytes != null ? formatBytes(storage.usageBytes) : '…'}
            </span>
          </div>
          <div className="row">
            <span className="row-label">Läuft als App vom Home-Bildschirm</span>
            <span className="row-value">{isStandalone() ? 'Ja' : 'Nein, im Browser'}</span>
          </div>
        </div>
        {storage?.persisted === false && (
          <>
            <p className="section-text" style={{ marginTop: 'var(--space-3)' }}>
              Deine Daten sind trotzdem gespeichert. „Nicht bestätigt“ heißt nur: Wird der Speicher deines iPhones
              extrem knapp, dürfte das System sie löschen. Safari entscheidet selbst, wann es zusagt. Am ehesten klappt
              es in der App vom Home-Bildschirm. Dein echter Schutz sind regelmäßige Backups.
            </p>
            <div className="btn-row">
              <button className="btn btn-secondary" onClick={() => void askPersist()}>
                Erneut anfragen
              </button>
            </div>
          </>
        )}
      </section>

      <section className="section" aria-labelledby="soon-title">
        <h2 id="soon-title" className="section-title">
          Was hier noch hinkommt
        </h2>
        <Upcoming
          items={[
            { phase: 5, text: 'Check-in-Rhythmus einstellen' },
            { phase: 6, text: 'Eigene Motivationssätze hinzufügen oder ausblenden' },
          ]}
        />
      </section>

      <section className="section" aria-labelledby="danger-title">
        <h2 id="danger-title" className="section-title">
          Neu anfangen
        </h2>
        <p className="section-text">
          Löscht alle Daten auf diesem Gerät und startet die Einrichtung neu. Das lässt sich nur mit einem Backup
          rückgängig machen.
        </p>
        <div className="btn-row">
          <button className="btn btn-danger" onClick={() => setConfirmReset(true)}>
            Alle Daten löschen
          </button>
        </div>
      </section>

      <p className="legal">
        {APP_NAME} {__APP_VERSION__}. Diese App ist keine medizinische Beratung. Bei Schmerzen, Verletzungen oder
        Vorerkrankungen sprich vor dem Training mit einem Arzt oder Physiotherapeuten.
      </p>

      <ConfirmDialog
        open={confirmReset}
        title="Alle Daten löschen?"
        confirmLabel="Endgültig löschen"
        danger
        requireText="LÖSCHEN"
        busy={resetting}
        onConfirm={() => void resetAll()}
        onCancel={() => setConfirmReset(false)}
      >
        <p className="dialog-text">
          Alle Trainings, Check-ins, Fotos und Einstellungen auf diesem Gerät werden gelöscht.
        </p>
        <p className="dialog-text">Tippe zur Bestätigung LÖSCHEN ein.</p>
      </ConfirmDialog>
    </main>
  );
}
