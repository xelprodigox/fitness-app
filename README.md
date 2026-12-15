# Keep.Going

Fitness-App als PWA fürs iPhone: Training live mitschreiben, fester Trainingsplan „Sommer 2027 – Brust & Arme“
(ab 2.0, aus dem Plan-Dokument, mit Begründungen und Quellen), Check-ins mit Fotos, Motivation und Level-System.
Kern der App: **dranbleiben**.

**Alle Daten bleiben auf dem Gerät** (IndexedDB). Kein Server, kein Konto, keine Cloud.
Sicherung über eine Backup-Datei (ZIP), die man selbst exportiert und importiert.

- App: https://xelprodigox.github.io/fitness-app/
- Anleitung für Nutzer: [ANLEITUNG.md](ANLEITUNG.md)

## Technik

- React + TypeScript + Vite, `vite-plugin-pwa` (Offline, installierbar)
- Dexie.js (IndexedDB), `fflate` (ZIP für Backups), `react-router` (Hash-Routing), `lucide-react` (Symbole)
- Schrift: Archivo (variabel, lokal eingebunden, keine externen Anfragen)
- Design (ab 1.1.0): dunkler Grund, Karten, Ringe für die Kennzahlen. Ab 2.1.0 feste Farben: Midnight Black `--bg` #080F1B,
  Azure Blue `--c-train` #329DD2 = Training, Vermillion Orange `--accent` #FF4C2B = Aktionen und Level,
  Grün/Gelb/Rot `--c-good/--c-mid/--c-low` = Befinden. Kompakte Schrift (Fließtext 15 px, Beschriftungen 11 px in
  Großbuchstaben mit 10 % Abstand); Eingabefelder bleiben bei 16 px, damit Safari nicht hineinzoomt
  (alles in `src/styles/tokens.css`). Große Uhren nutzen die schmalere Schriftbreite `--stretch-timer`.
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
  config/app.ts        App-Name, Standardwerte
  db/db.ts             Datenbank-Schema (Dexie) + Regeln für die Datenstruktur
  db/init.ts           Profil/Einstellungen beim Start sicherstellen
  db/backup.ts         Backup: Export/Import aller Tabellen inkl. Blobs (Fotos)
  profile/model.ts     Profil-Angaben (Typen, Auswahl-Optionen, Bereiche)
  profile/validate.ts  Prüfung der Eingaben
  profile/sections.tsx Abschnitte: Formular + Prüfung + Kurzfassung (Einrichtung und Profil nutzen dieselben)
  training/model.ts    Trainingseinheiten (Gym, Laufen, Intervalle, Padel, Fußball, andere) – Typen und Texte
  training/exercises.ts Übungsbibliothek (deutsch, Muskelgruppe, Gerät, Hinweise, belastete Gelenke)
  training/records.ts  Bestleistungen (Gewicht, geschätztes 1RM nach Epley, Wiederholungen, Zeit)
  training/intervals.ts Intervall-Timer: Abschnitte, Aufholen nach dem Schließen, Vorlagen
  training/repo.ts     Einheiten lesen/speichern, „Letztes Mal“, eigene Übungen und Vorlagen
  training/ui.tsx      Gemeinsame Bausteine (Skala 1–10, Min./Sek.-Feld, „Läuft gerade“, Kopfzeile)
  plan/program.ts      Der feste Plan (ab 2.0) als Daten: 5 Tage, Übungen mit Sätzen, Wdh., RIR, Pause,
                       Ausführung, Tauschliste, Supersatz; Aufwärmen, Technik- und Steigerungs-Regeln, Sätze pro Woche
  plan/progression.ts  Gewichts-Vorschläge (doppelte Progression, Sprünge laut Plan, Stillstand, Pausen, leichtere Woche)
  plan/repo.ts         Plan starten (ersetzt alte Pläne), Tauschen, Tag ändern, Beintage-Abstand, Woche,
                       nächste Einheit, aus dem Plan starten
  plan/why.ts          Texte für „Warum?“ (1–3 Sätze) mit Quellen-IDs
  plan/sources.ts      Quellenliste (wie QUELLEN.md) mit Prüf-Status
  plan/ui.tsx, hooks.ts „Warum?“-Knopf, Hinweis, Kurztexte, Plan laden, Einheit starten
  checkin/model.ts     Check-ins und Fotos (Typen, Ansichten, Skalen)
  checkin/schedule.ts  Rhythmus: wann ist ein Check-in fällig (wöchentlich/monatlich, mit Kulanz)
  checkin/repo.ts      Check-ins/Fotos speichern, Verlauf eines Werts, Veränderung seit Start
  checkin/image.ts     Fotos verkleinern (Canvas -> JPEG) und als Bild anzeigen
  motivation/level.ts  XP und Level (aus den Daten berechnet, mit Obergrenzen gegen Überlastung)
  motivation/facts.ts  Fakten aus den eigenen Daten (Kraft, Lauf, Maße, Serie, Staunen-Countdown)
  motivation/quotes.ts Spruch-Bibliothek (≥ 60 Vorlagen mit Platzhaltern) und Auswahl ohne Wiederholung
  motivation/hooks.ts  Alles für Motivation live aus der Datenbank
  progress/smooth.ts   Geglätteter Verlauf (zeitgewichteter Durchschnitt) z. B. fürs Gewicht
  progress/stats.ts    Auswertungen: Wochen, Kraft pro Übung, Läufe, Skalen, Erkenntnisse mit Mindestmengen
  progress/ticks.ts    Runde Achsen-Werte für Diagramme
  lib/                 Hilfsfunktionen (Datum, Zeit, Töne, Speicher, Teilen, Erinnerungen, Plattform)
  hooks/               App-Zustand, Uhr für Timer, Bildschirm anlassen (Wake Lock)
  components/          Leiste unten, Hinweise, Dialog, Formular-Bausteine
  screens/             Einrichtung, Heute, Training, Fortschritt, Check-in, Profil (+ Bearbeiten), Backup
  screens/training/    Gym (live + bearbeiten), Übungsauswahl, Laufen, Intervalle, Nachtragen, Übersicht
  screens/checkin/     Check-in-Formular, Kamera (Posen-Hilfe, Selbstauslöser), Detail, Fotovergleich
  screens/motivation/  Spruch, Level-Karte, Level-Feier, Staunen-Moment, Weckruf, Level-Seite, Sprüche verwalten
  screens/progress/    Eigene SVG-Diagramme (Linie, Balken, Legende, Werte-Liste) – ohne Fremd-Bibliothek
  screens/plan/        Wochenansicht + „Plan starten“, geplante Einheit (Tauschen, Tag ändern), ganzer Plan,
                       Quellen, Nächste Einheit
  styles/              Design-Grundwerte (tokens.css), Stile (app.css, training.css, plan.css, checkin.css, motivation.css, progress.css)
scripts/               Symbole erzeugen, Klick-Test
QUELLEN.md             Alle Plan-Regeln mit Quellen und Prüf-Status
```

## Regeln für Daten

- Jede Zeile, die einer Person gehört, hat `profileId` (später mehrere Nutzer / Sync möglich).
- IDs: `crypto.randomUUID()`. Zeitpunkte: Millisekunden (`Date.now()`), Kalendertage: `'JJJJ-MM-TT'`.
- Schema-Änderungen nur über neue `db.version(n)`; bestehende Versionen nie ändern.
- Das Backup nimmt automatisch alle Tabellen mit; Blobs werden als eigene Dateien in die ZIP gelegt.
- Laufende Einheiten werden bei jeder Änderung gespeichert. Timer rechnen nur mit Zeitpunkten
  (`endsAt`, `runningSince`, `phaseStartedAt`), damit sie das Schließen der App überstehen.

Datenbank-Versionen: 1 = `meta`, `profiles`, `settings` · 2 = `workouts`, `exercises` (eigene), `intervalTemplates` (eigene) · 3 = `plans` (Status `aktiv` / `gespeichert` / `alt`; ab 1.2 optional `name`, `focus`, `choices`, `trimmed`; ab 2.0 `program: 'sommer-2027'` – nur dieser Plan wird geladen,
ältere Pläne werden beim Start auf `alt` gesetzt; alles ohne neue Datenbank-Version, da nur Felder; Einheiten verweisen per `plan` auf die geplante Einheit) · 4 = `checkins`, `photos` (Fotos als Blob: groß + Vorschaubild).

## Phasen

| Phase | Inhalt | Stand |
|---|---|---|
| 0 | Vorbereitung | fertig |
| 1 | Grundgerüst, Design, Datenbank, Backup, Hosting | fertig |
| 2 | Onboarding & Profil | fertig |
| 3 | Live-Tracking (Gym, Laufen, Intervalle, Padel, Fußball) | fertig |
| 4 | Trainingsplan + `QUELLEN.md` | fertig |
| 5 | Check-ins & Fotos | fertig |
| 6 | Motivation & Level | fertig |
| 7 | Fortschritt & Analyse | fertig |
| 8 | Feinschliff, Abschlusstest | fertig (Version 1.0.0) |
| – | Neues Design im Stil von Fitness-Trackern | fertig (Version 1.1.0) |
| – | Trainingspläne mit Schwerpunkt, Übungswahl, mehrere Pläne | fertig (Version 1.2.0) |
| – | Fester Plan „Sommer 2027 – Brust & Arme“ aus dem Plan-Dokument (ersetzt Baukasten und Schwerpunkt-Pläne) | fertig (Version 2.0.0) |
| – | Feste Farben (Midnight Black, Azure Blue, Vermillion Orange) und kompaktere Schrift | fertig (Version 2.1.0), wartet auf Freigabe |
