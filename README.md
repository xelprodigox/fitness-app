# Keep.Going

Fitness-App als PWA fürs iPhone: Training live mitschreiben, individueller Trainingsplan aus einem
belegten Regelwerk, Check-ins mit Fotos, Motivation und Level-System. Kern der App: **dranbleiben**.

**Alle Daten bleiben auf dem Gerät** (IndexedDB). Kein Server, kein Konto, keine Cloud.
Sicherung über eine Backup-Datei (ZIP), die man selbst exportiert und importiert.

- App: https://xelprodigox.github.io/fitness-app/
- Anleitung für Nutzer: [ANLEITUNG.md](ANLEITUNG.md)

## Technik

- React + TypeScript + Vite, `vite-plugin-pwa` (Offline, installierbar)
- Dexie.js (IndexedDB), `fflate` (ZIP für Backups), `react-router` (Hash-Routing), `lucide-react` (Symbole)
- Schrift: Archivo (variabel, lokal eingebunden, keine externen Anfragen)
- Sicherheitsregel (CSP) im Build: `connect-src 'self'` – die App kann keine Daten an fremde Server senden
- Hosting: GitHub Pages über GitHub Actions (`.github/workflows/deploy.yml`)

## Befehle

```bash
npm install          # Abhängigkeiten installieren
npm run dev          # Entwicklungsserver
npm test             # Unit-Tests (Vitest)
npm run build        # Typprüfung + Build nach dist/
npm run icons        # App-Symbole aus public/icons/icon.svg erzeugen (braucht Playwright)

# Klick-Test im Browser (braucht Playwright + Chromium):
BASE_PATH=/fitness-app/ npm run build
BASE_PATH=/fitness-app/ npx vite preview --port 4173 &
APP_URL=http://localhost:4173/fitness-app/ node scripts/smoke-test.cjs
```

## Aufbau

```
src/
  config/app.ts        App-Name, Akzentfarben, Standardwerte
  db/db.ts             Datenbank-Schema (Dexie) + Regeln für die Datenstruktur
  db/init.ts           Profil/Einstellungen beim Start sicherstellen
  db/backup.ts         Backup: Export/Import aller Tabellen inkl. Blobs (Fotos)
  profile/model.ts     Profil-Angaben (Typen, Auswahl-Optionen, Bereiche)
  profile/validate.ts  Prüfung der Eingaben
  profile/sections.tsx Abschnitte: Formular + Prüfung + Kurzfassung (Einrichtung und Profil nutzen dieselben)
  lib/                 Hilfsfunktionen (Datum, Speicher, Teilen, Erinnerungen, Plattform)
  components/          Leiste unten, Hinweise, Dialog
  screens/             Einrichtung, Heute, Training, Fortschritt, Check-in, Profil (+ Bearbeiten), Backup
  styles/              Design-Grundwerte (tokens.css) und Stile (app.css)
scripts/               Symbole erzeugen, Klick-Test
```

## Regeln für Daten

- Jede Zeile, die einer Person gehört, hat `profileId` (später mehrere Nutzer / Sync möglich).
- IDs: `crypto.randomUUID()`. Zeitpunkte: Millisekunden (`Date.now()`), Kalendertage: `'JJJJ-MM-TT'`.
- Schema-Änderungen nur über neue `db.version(n)`; bestehende Versionen nie ändern.
- Das Backup nimmt automatisch alle Tabellen mit; Blobs werden als eigene Dateien in die ZIP gelegt.

## Phasen

| Phase | Inhalt | Stand |
|---|---|---|
| 0 | Vorbereitung | fertig |
| 1 | Grundgerüst, Design, Datenbank, Backup, Hosting | fertig |
| 2 | Onboarding & Profil | fertig |
| 3 | Live-Tracking (Gym, Laufen, Intervalle, Padel, Fußball) | offen |
| 4 | Trainingsplan + `QUELLEN.md` | offen |
| 5 | Check-ins & Fotos | offen |
| 6 | Motivation & Level | offen |
| 7 | Fortschritt & Analyse | offen |
| 8 | Feinschliff, Abschlusstest | offen |
