# Hinweise für die Arbeit an diesem Projekt

- **Sprache:** Kommunikation, Code-Kommentare und die App komplett auf Deutsch (Du-Form).
  Erklärungen an den Projektinhaber einfach und ohne Fachjargon, jeden nötigen Schritt einzeln.
- **Zielgerät:** nur iPhone (Safari / Home-Bildschirm-App, iOS 27). Mobile-first, Safe Areas beachten.
- **Arbeitsweise in Phasen** (siehe README „Phasen“). Nach jeder Phase: selbst testen, zeigen wie man es
  ausprobiert, offene Punkte ehrlich nennen, `ANLEITUNG.md` aktualisieren und **auf ausdrückliche Freigabe warten**.
- **Nichts erfinden:** keine erfundenen Studien, Zahlen oder Funktionen. Unsichere Quellen in `QUELLEN.md` markieren.
- **Datenschutz:** Daten und Fotos verlassen das Gerät nie (nur per bewusstem Backup-Export).
  Keine externen Anfragen, keine CDNs, keine Analytics. Die CSP in `vite.config.ts` (`connect-src 'self'`) beibehalten.
- **Keine Push-Benachrichtigungen.** Hinweise erscheinen nur beim Öffnen der App.
- **Einheiten:** kg, cm, km, min:sek. Datum TT.MM.JJJJ. Woche beginnt Montag.
- **Speichern:** direkt auf `main`; GitHub Actions baut, testet und veröffentlicht auf GitHub Pages.
- **Vor dem Speichern prüfen:** `npm test`, `npm run build`, Klick-Test `scripts/smoke-test.cjs` (siehe README).
- Neue Datenbank-Tabellen: neue `version(n)` in `src/db/db.ts`, Feld `profileId`, Backup-Rundreise-Test ergänzen.
