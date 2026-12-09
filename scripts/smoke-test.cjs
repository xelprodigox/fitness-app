/*
 * Klick-Test der fertig gebauten App im Browser (iPhone-Größe, Chromium).
 * Voraussetzung: gebaute App läuft, z. B.
 *   BASE_PATH=/fitness-app/ npm run build && BASE_PATH=/fitness-app/ npx vite preview --port 4173
 * Aufruf: APP_URL=http://localhost:4173/fitness-app/ node scripts/smoke-test.cjs [screenshot-ordner]
 * Nutzt das in der Entwicklungsumgebung vorinstallierte Playwright.
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const os = require('os');

const APP_URL = process.env.APP_URL || 'http://localhost:4173/fitness-app/';
const shotDir = process.argv[2];
const results = [];

function check(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(`${ok ? 'OK  ' : 'FEHLER'}  ${name}${detail ? ' – ' + detail : ''}`);
}

const accent = (page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
const visible = (page, selector, timeout = 3000) => page.waitForSelector(selector, { timeout }).then(() => true, () => false);
/** Wartet, bis genau `n` Elemente passen. */
const count = (page, selector, n, timeout = 3000) =>
  page.waitForFunction(([sel, want]) => document.querySelectorAll(sel).length === want, [selector, n], { timeout }).then(() => true, () => false);

/** Datum in N Tagen als 'JJJJ-MM-TT'. */
function dayInFuture(days) {
  const d = new Date(Date.now() + days * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

(async () => {
  // Künstliche Kamera (Testbild), damit der Klick-Test die Foto-Aufnahme prüfen kann.
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const context = await browser.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: shotDir ? 2 : 1,
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
    locale: 'de-DE',
    permissions: ['camera'],
  });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push('console: ' + m.text());
  });
  const shot = async (name, fullPage = false) => {
    if (shotDir) await page.screenshot({ path: path.join(shotDir, name + '.png'), fullPage });
  };
  const weiter = () => page.click('button:has-text("Weiter")');
  const question = (text) => visible(page, `h1:has-text("${text}")`);
  /** Heute öffnen. Erscheint die Level-Feier, wird sie festgehalten und mit „Weiter“ geschlossen. */
  let levelUps = 0;
  const heute = async () => {
    await page.click('.tabbar >> text=Heute');
    await visible(page, '.cockpit');
    if (await visible(page, 'dialog.level-up[open]', 800)) {
      levelUps++;
      await shot(`50-level-up-${levelUps}`);
      await page.click('dialog.level-up[open] >> button:has-text("Weiter")');
      await page.waitForSelector('dialog.level-up[open]', { state: 'detached', timeout: 3000 }).catch(() => {});
    }
  };

  /* ---------- 1. Einrichtung ---------- */
  await page.goto(APP_URL);
  check('Erster Start zeigt die Begrüßung', await question('Schön, dass du da bist.'));
  check('Begrüßung: Hinweis Home-Bildschirm und Backup-Wiederherstellen', (await page.isVisible('text=Leg die App auf deinen Home-Bildschirm')) && (await page.isVisible('text=Neues iPhone?')));
  await shot('10-willkommen');
  await page.click('button:has-text("Los geht")');

  // Über dich
  check('Schritt 1: Über dich', await question('Erzähl kurz von dir.'));
  await weiter();
  check('Ohne Angaben: Fehlermeldungen', (await page.locator('.field-error').count()) === 4);
  await shot('11-ueber-dich-fehler', true);
  await page.fill('input >> nth=0', '34');
  await page.getByLabel('Größe').fill('182');
  await page.getByLabel('Gewicht').fill('86,5');
  await page.click('.choice:has-text("Wiedereinsteiger")');
  await weiter();

  // Ziele
  check('Schritt 2: Ziele', await question('Was willst du erreichen?'));
  await page.click('.choice:has-text("Muskelaufbau")');
  await page.click('.choice:has-text("Abnehmen")');
  check('Bei zwei Zielen: Auswahl des Hauptziels, das erste ist vorgewählt', await visible(page, '.chip[aria-checked=true]:has-text("Muskelaufbau")'));
  // Drittes Ziel dazu, dann das Hauptziel abwählen -> zwei Ziele ohne Hauptziel
  await page.click('.choice:has-text("Ausdauer")');
  await page.click('.choice:has-text("Muskelaufbau")');
  await weiter();
  check('Ohne Hauptziel geht es nicht weiter', await page.isVisible('text=Bitte wähle dein Hauptziel.'));
  await page.click('.choice:has-text("Ausdauer")');
  await page.click('.choice:has-text("Muskelaufbau")');
  await page.click('.chip:has-text("Muskelaufbau")');
  await shot('12-ziele', true);
  await weiter();

  // Zwischenstand: Neu laden mitten in der Einrichtung
  check('Schritt 3: Training', await question('Wie viel Zeit nimmst du dir?'));
  await page.reload();
  check('Nach Neuladen geht es an derselben Stelle weiter', await question('Wie viel Zeit nimmst du dir?'));

  // Training
  await page.click('button[aria-label="Einheiten pro Woche: mehr"]');
  await page.click('.chip:has-text("75 Min.")');
  await weiter();
  check('Ohne Trainingsort: Fehlermeldung', await page.isVisible('text=Bitte wähle mindestens einen Ort.'));
  await page.click('.chip:has-text("Fitnessstudio")');
  await page.click('.chip:has-text("Draußen")');
  for (const d of ['Mo', 'Mi', 'Fr']) await page.click(`.chip:text-is("${d}")`);
  await shot('13-training', true);
  await weiter();

  // Feste Termine
  check('Schritt 4: Feste Termine', await question('Hast du feste Termine?'));
  await page.click('text=Termin hinzufügen');
  await page.click('.panel .chip:text-is("Padel")');
  await page.click('.panel .chip:text-is("Di")');
  await page.click('text=Termin speichern');
  await page.click('text=Termin hinzufügen');
  await page.click('.panel .chip:text-is("Fußball")');
  await page.click('text=Termin speichern');
  check('Termin ohne Wochentag wird abgelehnt', await page.isVisible('text=Bitte wähle den Wochentag.'));
  await page.click('.panel .chip:text-is("Sa")');
  await page.click('text=Termin speichern');
  check('Zwei Termine in der Liste', (await page.locator('.fixed-item').count()) === 2);
  await shot('14-termine', true);
  await weiter();

  // Einschränkungen
  check('Schritt 5: Einschränkungen', await question('Gibt es etwas, worauf wir achten müssen?'));
  await page.click('.chip:has-text("Knie")');
  check('Hinweis auf Arzt/Physio erscheint', await page.isVisible('text=Lass das abklären'));
  await weiter();

  // Warum
  check('Schritt 6: Warum', await question('Warum machst du das?'));
  await page.fill('textarea', 'Ich will mich im Spiegel wieder gut finden.');
  await weiter();

  // Staunen-Moment
  check('Schritt 7: Staunen-Moment', await question('Wer soll staunen?'));
  await page.click('.chip:has-text("Sommerurlaub")');
  await page.fill('input[type=date]', dayInFuture(100));
  await page.getByLabel('Wer wird dich sehen?').fill('die ganze Familie');
  check('Countdown-Vorschau', (await page.textContent('.countdown-preview')).startsWith('Sommerurlaub: noch 14 Wochen'));
  await shot('15-staunen', true);
  await weiter();

  // Startmaße
  check('Schritt 8: Startmaße', await question('Wo stehst du heute?'));
  await page.getByLabel('Bauch').fill('92');
  await weiter();

  // Fertig
  check('Zusammenfassung „Startklar.“', await question('Startklar.'));
  check('Zusammenfassung zeigt Hauptziel und Warum', (await page.isVisible('dd:has-text("Muskelaufbau")')) && (await page.isVisible('.why-quote')));
  await shot('16-startklar', true);
  await page.click('button:has-text("Los geht")');
  check('Danach: Heute mit Leiste unten', await visible(page, '.hero-line') && (await page.isVisible('.tabbar')));

  /* ---------- 2. Navigation ---------- */
  for (const [label, title] of [['Training', 'Training'], ['Fortschritt', 'Fortschritt'], ['Check-in', 'Check-in'], ['Profil', 'Profil']]) {
    await page.click(`.tabbar >> text=${label}`);
    check(`Tab „${label}“ öffnet`, await visible(page, `h1:text-is("${title}")`));
  }

  /* ---------- 3. Profil: Angaben ansehen und ändern ---------- */
  check('Profil zeigt die Angaben', await page.isVisible('text=Hauptziel Muskelaufbau, dazu Abnehmen'));
  check('Profil zeigt die Termine', await page.isVisible('text=Padel (Di), Fußball (Sa)'));
  check('Profil zeigt den Staunen-Moment mit Countdown', await page.isVisible('text=/Sommerurlaub am .*noch 14 Wochen/'));
  await shot('17-profil', true);
  await page.click('.row:has-text("Training")');
  check('Bearbeiten öffnet das Formular', await visible(page, 'h1:text-is("Training")'));
  await page.click('button[aria-label="Einheiten pro Woche: weniger"]');
  await page.click('button:has-text("Speichern")');
  check('Änderung wird gespeichert', await visible(page, 'text=3 Einheiten à 75 Minuten, Fitnessstudio und draußen'));
  await page.click('.row:has-text("Über dich")');
  await page.getByLabel('Gewicht').fill('abc');
  await page.click('button:has-text("Speichern")');
  check('Ungültige Eingabe wird nicht gespeichert', await page.isVisible('text=Bitte nur eine Zahl eingeben'));
  await page.click('.back-link');
  check('Alter Wert bleibt erhalten', await visible(page, 'text=/Start 86,5 kg/'));

  /* ---------- 4. Akzentfarbe ---------- */
  await page.click('.swatch >> text=Hantel-Rot');
  await page.waitForTimeout(150);
  check('Akzentfarbe Rot wird übernommen', (await accent(page)) === '#ff4b3e');
  await page.reload();
  await visible(page, 'h1:text-is("Profil")');
  check('Farbe bleibt nach Neuladen', (await accent(page)) === '#ff4b3e');

  /* ---------- 4b. Training (Phase 3) ---------- */
  const entry = (name) => `.entry:has(h2:text-is("${name}"))`;
  const BANK = 'Bankdrücken (Langhantel)';
  await page.click('.tabbar >> text=Training');
  check('Training: Start-Kacheln und leerer Verlauf', (await visible(page, 'text=Noch keine Einheit')) && (await page.locator('.tile').count()) === 6);
  await shot('20-training-leer', true);

  // Gym-Einheit von gestern nachtragen (für "Letztes Mal" und Bestleistungen)
  await page.click('text=Vergessen mitzuschreiben? Nachtragen');
  check('Nachtragen: Formular mit Sportart Gym', await visible(page, 'h1:text-is("Nachtragen")') && (await page.isVisible('.chip[aria-checked=true]:text-is("Gym")')));
  await page.fill('#log-date', dayInFuture(-1));
  await page.click('button:has-text("Weiter zu den Sätzen")');
  check('Danach: Sätze eintragen', await visible(page, 'h1:text-is("Sätze bearbeiten")'));
  await page.click('button:has-text("Übung hinzufügen")');
  await page.fill('.picker input[type=search]', 'bankdr');
  check('Suche findet Bankdrücken (Umlaut egal)', (await page.locator('.picker-item').count()) >= 2);
  await page.click(`.picker-item:has-text("${BANK}")`);
  await page.fill(`${entry(BANK)} input[aria-label="Satz 1: Gewicht in kg"]`, '60');
  check('Gewicht wird in die folgenden Sätze übernommen', (await page.inputValue(`${entry(BANK)} input[aria-label="Satz 3: Gewicht in kg"]`)) === '60');
  for (const [i, r] of [[1, '8'], [2, '8'], [3, '7']]) await page.fill(`${entry(BANK)} input[aria-label="Satz ${i}: Wiederholungen"]`, r);
  await page.click('button:has-text("Fertig")');
  check('Nachgetragene Einheit: Übersicht mit 3 Sätzen', await visible(page, '.stats >> text=Sätze') && (await page.textContent('.stats')).includes('3'));

  // Gym live
  await page.click('.back-link');
  await page.click('.tile:has-text("Gym")');
  check('Gym live: ohne Leiste unten', await visible(page, 'h1:text-is("Gym")') && !(await page.isVisible('.tabbar')));
  await page.click('button:has-text("Übung hinzufügen")');
  check('Übungsauswahl zeigt „Zuletzt gemacht“', await visible(page, '.picker-group:text-is("Zuletzt gemacht")'));
  await shot('20b-uebungsauswahl');
  await page.click(`.picker-item:has-text("${BANK}") >> nth=0`);
  check('Werte vom letzten Mal werden angezeigt', await visible(page, `${entry(BANK)} .entry-last:has-text("60 kg × 8, 8, 7")`));
  check('… und vorgeschlagen', (await page.inputValue(`${entry(BANK)} input[aria-label="Satz 3: Wiederholungen"]`)) === '7');
  await page.click(`${entry(BANK)} button[aria-label="Satz 1 abhaken"]`);
  check('Pausentimer startet nach dem Satz', await visible(page, '.restbar .restbar-time'));
  const restBefore = await page.textContent('.restbar-time');
  await page.click('.restbar button:has-text("+15")');
  await page.waitForTimeout(300);
  const restAfter = await page.textContent('.restbar-time');
  check('Pause verlängern (+15)', restAfter > restBefore, `${restBefore} -> ${restAfter}`);
  await shot('21-gym-live');
  await page.click('.restbar button:has-text("Weiter")');
  check('Pause überspringen', !(await page.isVisible('.restbar .restbar-time')));
  await page.fill(`${entry(BANK)} input[aria-label="Satz 2: Gewicht in kg"]`, '62,5');
  await page.click(`${entry(BANK)} button[aria-label="Satz 2 abhaken"]`);
  check('Bestleistung wird gefeiert', await visible(page, '.celebrate:has-text("Schwerstes Gewicht: 62,5 kg")'));
  await shot('22-bestleistung');
  // App "schließen" (neu laden): Einheit und Pausentimer bleiben
  await page.reload();
  check('Nach Neuladen: Einheit ist noch da', await visible(page, `${entry(BANK)}`, 5000));
  check('… mit abgehakten Sätzen und laufender Pause', (await page.locator('.set-check[aria-pressed=true]').count()) === 2 && (await page.isVisible('.restbar .restbar-time')));
  // Übung mit Einschränkung (Knie) und eigene Übung
  await page.click('button:has-text("Übung hinzufügen")');
  await page.click('.chip:text-is("Beine und Po")');
  check('Hinweis bei Einschränkung in der Auswahl', await page.isVisible('.picker-item:has-text("Kniebeuge (Langhantel)") >> .picker-warn'));
  await page.click('.picker-item:has-text("Kniebeuge (Langhantel)")');
  check('Hinweis bei Einschränkung in der Übung', await visible(page, `${entry('Kniebeuge (Langhantel)')} .entry-warn:has-text("Knie")`));
  await page.click(`${entry('Kniebeuge (Langhantel)')} button[aria-label="So geht’s"]`);
  check('Ausführungshinweis aufklappbar', await page.isVisible(`${entry('Kniebeuge (Langhantel)')} .entry-hint`));
  await page.click('button:has-text("Übung hinzufügen")');
  await page.click('text=Eigene Übung anlegen');
  await page.click('button:has-text("Übung speichern")');
  check('Eigene Übung: Pflichtfelder werden geprüft', await page.isVisible('text=Bitte gib der Übung einen Namen.'));
  await page.getByLabel('Name').fill('Wadenpresse Sitzend');
  await page.click('.picker .chip:text-is("Waden")');
  await page.click('.picker .chip:text-is("Maschine")');
  await page.click('button:has-text("Übung speichern")');
  check('Eigene Übung wird hinzugefügt', await visible(page, entry('Wadenpresse Sitzend')));
  await page.fill(`${entry('Wadenpresse Sitzend')} input[aria-label="Satz 1: Gewicht in kg"]`, '40');
  await page.fill(`${entry('Wadenpresse Sitzend')} input[aria-label="Satz 1: Wiederholungen"]`, '15');
  await page.click(`${entry('Wadenpresse Sitzend')} button[aria-label="Satz 1 abhaken"]`);
  await shot('23-gym-uebungen', true);
  await page.click('.live-finish');
  check('Beenden: Zusammenfassung mit Bestleistung', await visible(page, 'dialog[open] >> text=/2 Übungen · 3 Sätze .* 1 Bestleistung/'));
  check('Beenden: Hinweis auf nicht abgehakten Satz', await page.isVisible('dialog[open] >> text=1 Satz ist nicht abgehakt'));
  await page.click('dialog[open] .scale-btn:text-is("7")');
  await shot('24-gym-beenden');
  await page.click('dialog[open] >> button:has-text("Speichern")');
  check('Gespeichert mit Bestleistung', await visible(page, '.notice:has-text("1 neue Bestleistung")'));
  check('Nach dem Training: Spruch und Punkte', (await visible(page, '.notice .notice-quote[data-quote]')) && (await visible(page, '.notice-xp:has-text("+30 XP")')), await page.textContent('.notice'));
  check('Übersicht zeigt Bestleistung am Satz', await page.isVisible('.detail-record:has-text("Schwerstes Gewicht")'));
  await shot('25-gym-uebersicht', true);

  // Laufen mit Stoppuhr, App mittendrin neu öffnen
  await page.click('.back-link');
  await page.click('.tile:has-text("Laufen")');
  check('Laufen: Stoppuhr läuft', await visible(page, '.stopwatch:not(.is-paused)'));
  await page.goto(APP_URL + '#/heute');
  await page.reload();
  check('App öffnet sich wieder direkt in der laufenden Einheit', await visible(page, 'h1:text-is("Laufen")', 5000));
  await page.click('button:has-text("Anhalten")');
  check('Stoppuhr anhalten', await visible(page, '.stopwatch.is-paused'));
  await page.click('.live-finish');
  await page.getByLabel('Strecke').fill('5,2');
  await page.fill('input[aria-label="Zeit: Minuten"]', '27');
  await page.fill('input[aria-label="Zeit: Sekunden"]', '30');
  check('Tempo wird berechnet', (await page.textContent('.pace')).includes('5:17 /km'));
  await page.click('.scale-btn:text-is("8") >> nth=0');
  await shot('26-lauf-eintragen', true);
  await page.click('button:has-text("Speichern")');
  check('Lauf gespeichert', await visible(page, '.stats >> text=5,2 km') && (await page.isVisible('text=5:17 /km')));

  // Intervalle: kurze eigene Einstellung, als Vorlage speichern, durchlaufen lassen
  await page.click('.back-link');
  await page.click('.tile:has-text("Intervalle")');
  check('Intervalle: Vorlagen 4×4, 10×200 m, Tabata', (await visible(page, 'text=4×4 Minuten')) && (await page.isVisible('text=10×200 Meter')) && (await page.isVisible('.choice-label:text-is("Tabata")')));
  await page.click('.choice:has-text("Tabata")');
  await page.getByLabel('Aufwärmen').fill('0');
  await page.fill('input[aria-label="Belastung: Minuten"]', '0');
  await page.fill('input[aria-label="Belastung: Sekunden"]', '04');
  check('Zu kurze Belastung wird nicht angenommen', !(await page.isVisible('.interval-total')));
  await page.fill('input[aria-label="Belastung: Sekunden"]', '05');
  await page.fill('input[aria-label="Pause: Sekunden"]', '03');
  for (let i = 0; i < 6; i++) await page.click('button[aria-label="Runden: weniger"]');
  await page.getByLabel('Abwärmen').fill('0');
  check('Gesamtdauer wird angezeigt', (await page.textContent('.interval-total')).includes('2 × 5 Sek., Pause 3 Sek.'));
  await page.click('text=Als eigene Vorlage speichern');
  await page.getByLabel('Name der Vorlage').fill('Kurztest');
  await page.click('button:has-text("Vorlage speichern")');
  check('Eigene Vorlage gespeichert', await visible(page, '.choice-label:text-is("Kurztest")'));
  await shot('27-intervalle-einstellen', true);
  await page.click('button:has-text("Starten")');
  check('Intervall-Timer: Belastung 1 von 2', await visible(page, '.stage--belastung:has-text("Belastung 1 von 2")'));
  await shot('28-intervall-live');
  check('Wechsel in die Pause', await visible(page, '.stage--pause', 6000));
  check('Automatisch fertig nach der letzten Runde', await visible(page, 'dialog[open] >> text=Geschafft!', 12000));
  await page.click('dialog[open] >> button:has-text("Speichern")');
  check('Intervalle gespeichert: 2 von 2 Runden', await visible(page, '.stats >> text=2 von 2'));

  // Padel eintragen (Dauer aus festem Termin)
  await page.click('.back-link');
  await page.click('.tile:has-text("Padel")');
  check('Padel: Dauer aus festem Termin vorgeschlagen', (await page.inputValue('input[aria-label="Dauer: Minuten"]')) === '90');
  await page.click('.segment:text-is("Match")');
  await page.click('.scale-btn:text-is("6")');
  await page.click('button:has-text("Speichern")');
  check('Padel gespeichert', await visible(page, 'h1:text-is("Padel · Match")'));

  // Verlauf, Filter, Bearbeiten, Löschen
  await page.click('.back-link');
  check('Verlauf zeigt 5 Einheiten', await count(page, '.history-row', 5));
  await page.click('.filter-chips .chip:text-is("Laufen")');
  check('Filter nach Sportart', await count(page, '.history-row', 1));
  await shot('29-verlauf', true);
  await page.click('.history-row');
  await page.click('text=Bearbeiten');
  await page.getByLabel('Strecke').fill('5,4');
  await page.click('button:has-text("Speichern")');
  check('Bearbeiten speichert neue Werte', await visible(page, '.stats >> text=5,4 km'));
  await page.click('.back-link');
  await page.click('.filter-chips .chip:text-is("Padel")');
  await page.click('.history-row');
  await page.click('button:has-text("Einheit löschen")');
  await page.click('dialog[open] >> button:has-text("Löschen")');
  await visible(page, 'h1:text-is("Training")');
  await page.click('.filter-chips .chip:text-is("Alle")');
  check('Löschen entfernt die Einheit', await count(page, '.history-row', 4));

  // Töne ausschalten
  await page.click('.tabbar >> text=Profil');
  await page.click('.segments[aria-label="Töne im Training"] .segment:text-is("Aus")');
  await page.waitForTimeout(150);
  await page.reload();
  check('Einstellung „Töne aus“ bleibt gespeichert', await visible(page, '.segments[aria-label="Töne im Training"] .segment[aria-checked=true]:text-is("Aus")'));

  /* ---------- 4c. Trainingsplan (Phase 4) ---------- */
  await page.click('.tabbar >> text=Training');
  check('Plan: ohne Plan erscheint „Plan erstellen“ mit Hinweis', (await visible(page, '.plan-intro a:has-text("Plan erstellen")')) && (await page.isVisible('.plan-intro .disclaimer')));
  await shot('30-plan-erstellen', true);
  await page.click('.plan-intro a:has-text("Plan erstellen")');

  // Schritt 1: Schwerpunkt
  check('Plan erstellen: Schritt 1 mit 6 Muskelgruppen und Vorschlägen', (await visible(page, 'h1:text-is("Neuer Plan")')) && (await count(page, '.focus-group', 6)) && (await page.locator('.chips .chip').count()) === 4);
  await page.click('.chip:text-is("Brust & Arme")');
  check('Vorschlag „Brust & Arme“: Brust und Arme auf Schwerpunkt, Beine erhalten',
    (await visible(page, '.segments[aria-label="Brust"] .segment[aria-checked=true]:text-is("Schwerpunkt")')) &&
    (await page.isVisible('.segments[aria-label="Arme"] .segment[aria-checked=true]:text-is("Schwerpunkt")')) &&
    (await page.isVisible('.segments[aria-label="Beine und Po"] .segment[aria-checked=true]:text-is("Erhalten")')));
  const armText = await page.textContent('.focus-group:has(.segments[aria-label="Arme"]) .focus-sets');
  check('Arme: Sätze pro Woche für Bizeps und Trizeps', /Sätze pro Woche: Bizeps \d+ · Trizeps \d+/.test(armText), armText);
  await page.click('.segments[aria-label="Bauch und Rumpf"] .segment:text-is("Normal")');
  check('Eigene Änderung: „Eigene Auswahl“', await visible(page, '.builder-own'));
  await page.click('.segments[aria-label="Bauch und Rumpf"] .segment:text-is("Erhalten")');
  check('Zurück zum Vorschlag erkannt', await visible(page, '.chip[aria-checked=true]:text-is("Brust & Arme")'));
  await shot('30a-plan-schwerpunkt', true);

  // Schritt 2: Übungen
  await page.click('button:has-text("Weiter: Übungen wählen")');
  const upper = '.region:has(.region-title:text-is("Obere Brust (schräg drücken)"))';
  check('Übungen: obere Brust mit mehreren Übungen und Empfehlung', (await visible(page, upper)) && (await page.locator(`${upper} .ex-choice`).count()) >= 3 && (await page.isVisible(`${upper} .ex-choice >> nth=0 >> .tag:text-is("Empfehlung")`)));
  check('Übungen: Bizeps gedehnt und Scottcurls bei Schwerpunkt Arme', (await page.isVisible('.region-title:has-text("Bizeps")')) && (await page.locator('.region-title:has-text("Bizeps")').count()) >= 2);
  await page.click(`${upper} .ex-choice[data-exercise="schraegbank-lh"]`);
  check('Übungen: eigene Wahl wird markiert', await visible(page, `${upper} .ex-choice[data-exercise="schraegbank-lh"][aria-checked=true]`));
  check('Übungen: Hinweis bei Knie-Beschwerden', await page.isVisible('.ex-choice .tag--warn:has-text("Knie")'));
  await shot('30b-plan-uebungen', true);

  // Schritt 3: Vorschau
  await page.click('button:has-text("Weiter: Vorschau")');
  const rx = await page.textContent('.rx[data-slot="brust_oben"]');
  check('Vorschau: obere Brust mit Sätzen, Tagen, Wiederholungen und Reserve', rx.includes('Schrägbankdrücken (Langhantel)') && /\d+ Sätze · an \d+ Tagen \(\d+ \+ \d+\) · \d+–\d+ Wdh\. · RIR \d–\d/.test(rx), rx);
  const curl = await page.textContent('.rx[data-slot="bizeps_gedehnt"]');
  check('Vorschau: kleine Übungen näher an die Grenze als große', /RIR [0-1]–[1-2]/.test(curl), curl);
  check('Vorschau: Name vorgeschlagen', (await page.inputValue('input')) === 'Brust & Arme');
  await shot('30c-plan-vorschau', true);
  await page.click('button:has-text("Plan speichern und starten")');
  check('Gespeichert: Plan heißt „Brust & Arme“ mit Schwerpunkt', (await visible(page, 'h1:text-is("Brust & Arme")')) && (await page.isVisible('.focus-summary dd[data-level="schwerpunkt"]')));
  check('Deine Pläne: ein aktiver Plan', (await page.locator('.plan-card').count()) === 1 && (await page.isVisible('.plan-card.is-active')));
  await page.click('.back-link');
  check('Plan: Wochenansicht mit 7 Tagen', await count(page, '.week-day', 7));
  check('Plan: Woche 1 von 6', (await page.textContent('.week-meta')).includes('Woche 1 von 6'));
  check('Plan: feste Termine Padel und Fußball in der Woche', (await page.isVisible('.week-item--fixed:has-text("Padel")')) && (await page.isVisible('.week-item--fixed:has-text("Fußball")')));
  const plannedCount = await page.locator('.week a.week-item[href*="/training/plan/"]').count();
  check('Plan: 3 Ganzkörper-Einheiten geplant (Muskelaufbau + Abnehmen, Ausdauer kommt von Padel und Fußball)', plannedCount === 3 && (await page.isVisible('.week-item:has-text("Ganzkörper C")')), String(plannedCount));
  await shot('31-plan-woche', true);

  // Ganzer Plan
  await page.click('text=Ganzer Plan mit „Warum?“');
  check('Plan-Übersicht: Aufteilung Ganzkörper', (await visible(page, 'h1:text-is("Brust & Arme")')) && (await page.isVisible('.stats >> text=Ganzkörper')));
  await page.click('.why-list .why-btn >> nth=0');
  check('„Warum?“ zeigt Begründung mit Quelle', await visible(page, '.why-panel .why-source'));
  check('Sätze pro Woche werden gezählt', (await page.locator('.muscle-sets > div').count()) >= 6);
  await shot('32-plan-uebersicht', true);
  await page.click('text=Alle Quellen');
  check('Quellen-Liste mit geprüften Links', (await visible(page, 'h1:text-is("Quellen")')) && (await page.locator('.source').count()) >= 20 && (await page.isVisible('a[href="https://doi.org/10.1136/bjsports-2020-102955"]')));
  await shot('33-quellen');
  await page.click('.back-link');
  await page.click('.plan-row:has-text("Ganzkörper A")');

  // Geplante Einheit
  check('Einheit: Ganzkörper A mit Übungen', (await visible(page, 'h1:text-is("Ganzkörper A")')) && (await page.locator('.plan-ex').count()) >= 4);
  check('Einheit: Ziele mit Sätzen, Wiederholungen, Reserve und Pause', /\d × \d+–\d+ Wdh\. · RIR \d–\d · Pause 2:00 Min\./.test(await page.textContent('.plan-target >> nth=0')));
  check('Einheit: Gewichts-Vorschlag aus dem Verlauf (Bankdrücken)', await visible(page, '.plan-ex:has-text("Bankdrücken (Langhantel)") .plan-suggest:has-text("kg")'));
  check('Einheit: Warnhinweis bei Knie-Beschwerden', await page.isVisible('.plan-ex .entry-warn:has-text("Knie")'));
  await page.click('.plan-ex >> nth=0 >> .why-btn:has-text("Warum?")');
  check('Übung: „Warum?“ erklärt Wiederholungen und Pausen', (await visible(page, '.plan-ex >> nth=0 >> .why-panel')) && (await page.textContent('.plan-ex >> nth=0 >> .why-panel')).includes('Pause'));
  await shot('34-plan-einheit', true);
  // Eine Übung tauschen (nicht Bankdrücken – das wird unten im Live-Modus gebraucht).
  const names = (await page.locator('.plan-ex .entry-name').allTextContents()).map((t) => t.trim());
  const swapAt = names.findIndex((n) => n !== 'Bankdrücken (Langhantel)');
  const firstName = names[swapAt];
  await page.click(`.plan-ex >> nth=${swapAt} >> button:has-text("Tauschen")`);
  check('Tauschen: Alternativen für dieselbe Bewegung', (await visible(page, '#swap-title')) && (await page.locator('.picker-item').count()) >= 2);
  await shot('35-plan-tauschen');
  const newName = (await page.textContent('.picker-item >> nth=0 >> .picker-name')).trim();
  await page.click('.picker-item >> nth=0');
  check('Tauschen: Übung ersetzt', (await visible(page, `.plan-ex >> nth=${swapAt} >> h2:text-is("${newName}")`)) && newName !== firstName, `${firstName} -> ${newName}`);
  await page.click('button:has-text("Anderer Tag?")');
  await page.click('.day-option:has-text("Donnerstag")');
  check('Tag ändern', (await visible(page, '.toast:has-text("liegt jetzt am Donnerstag")')) && (await page.textContent('.detail-when')).startsWith('Donnerstag'));

  // Aus dem Plan starten
  const exCount = await page.locator('.plan-ex').count();
  await page.click('button:has-text("Einheit starten")');
  check('Start aus dem Plan: Live-Modus mit allen Übungen', (await visible(page, 'h1:text-is("Ganzkörper A")')) && (await count(page, '.entry', exCount)));
  check('Live: Ziel aus dem Plan wird angezeigt', await page.isVisible('.entry >> nth=0 >> .entry-target:has-text("Ziel:")'));
  const benchWeight = await page.inputValue(`${entry(BANK)} input[aria-label="Satz 1: Gewicht in kg"]`);
  check('Live: Gewicht ist vorgeschlagen', benchWeight !== '', benchWeight);
  await shot('36-plan-live');
  await page.click(`${entry(BANK)} button[aria-label="Satz 1 abhaken"]`);
  await page.click('.live-finish');
  await page.click('dialog[open] >> button:has-text("Speichern")');
  check('Gespeichert mit Plan-Namen', await visible(page, 'h1:text-is("Gym · Ganzkörper A")'));
  await page.click('.back-link');
  check('Woche: Einheit als erledigt markiert', await visible(page, '.week-item.is-done:has-text("Ganzkörper A")'));

  // Heute: nächste Einheit
  await heute();
  check('Heute: nächste Einheit mit Start-Knopf', (await visible(page, '.next-label')) && (await page.isVisible('.next-session button:has-text("tarten")')));
  await shot('37-heute-naechste');

  // Leichtere Woche
  await page.click('.tabbar >> text=Training');
  await page.click('text=Ganzer Plan mit „Warum?“');
  await page.click('button:has-text("Diese Woche leichter trainieren")');
  check('Leichtere Woche einstellbar', await visible(page, 'button:has-text("Leichtere Woche beenden")'));
  await page.click('button:has-text("Leichtere Woche beenden")');

  // Profil geändert -> Hinweis
  await page.click('.tabbar >> text=Profil');
  await page.click('.row:has-text("Training")');
  await page.click('button[aria-label="Einheiten pro Woche: mehr"]');
  await page.click('button:has-text("Speichern")');
  await page.click('.tabbar >> text=Training');
  check('Profil geändert: Hinweis „Plan neu erstellen?“', await visible(page, '.notice:has-text("Dein Profil hat sich geändert")'));
  await page.click('button:has-text("Plan behalten")');
  check('„Plan behalten“ blendet den Hinweis aus', await page.waitForSelector('.notice:has-text("Dein Profil hat sich geändert")', { state: 'detached', timeout: 3000 }).then(() => true, () => false));

  // Nach 6 Wochen: Anpassung
  await page.evaluate(async () => {
    const open = indexedDB.open('fitness-app');
    const dbi = await new Promise((res, rej) => ((open.onsuccess = () => res(open.result)), (open.onerror = rej)));
    const tx = dbi.transaction(['plans'], 'readwrite');
    const store = tx.objectStore('plans');
    const all = await new Promise((res) => (store.getAll().onsuccess = (e) => res(e.target.result)));
    const d = new Date(Date.now() - 49 * 864e5);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    for (const p of all) if (p.status === 'aktiv') store.put({ ...p, startDate: key });
    await new Promise((res) => (tx.oncomplete = res));
    dbi.close();
  });
  await page.reload();
  check('Nach 6 Wochen: Rückblick mit Regelmäßigkeit', await visible(page, '.notice:has-text("Zeit für ein Update")') && (await page.isVisible('.notice >> text=/von \\d+ geplanten Einheiten/')));
  await shot('38-plan-anpassen', true);
  await page.click('button:has-text("Plan anpassen")');
  check('Plan angepasst: neuer Block, Woche 1', await page.waitForFunction(() => document.querySelector('.week-meta')?.textContent?.includes('Woche 1 von 6'), null, { timeout: 3000 }).then(() => true, () => false));
  await page.click('text=Ganzer Plan mit „Warum?“');
  check('Plan-Übersicht zeigt Block 2', await visible(page, '.detail-when:has-text("Block 2")'));
  check('Block 2 behält Name und Schwerpunkt', (await page.isVisible('h1:text-is("Brust & Arme")')) && (await page.isVisible('.focus-summary dd[data-level="schwerpunkt"]')));

  // Schwerpunkt ändern (abbrechen)
  await page.click('a:has-text("Schwerpunkt & Übungen ändern")');
  check('Plan ändern: Schwerpunkt ist vorausgewählt', (await visible(page, 'h1:text-is("Plan ändern")')) && (await page.isVisible('.chip[aria-checked=true]:text-is("Brust & Arme")')));
  await page.click('button:has-text("Abbrechen")');

  // Zweiter Plan, wechseln, löschen
  await page.click('a:has-text("Neuen Plan erstellen")');
  await page.click('.chip:text-is("Ausgewogen")');
  await page.click('button:has-text("Weiter: Übungen wählen")');
  await page.click('button:has-text("Weiter: Vorschau")');
  check('Zweiter Plan: Hinweis, dass der bisherige gespeichert bleibt', await visible(page, '.builder-keep:has-text("Brust & Arme")'));
  await page.click('button:has-text("Plan speichern und starten")');
  check('Zweiter Plan ist aktiv, der erste gespeichert', (await visible(page, 'h1:text-is("Ausgewogen")')) && (await page.locator('.plan-card').count()) === 2);
  await shot('32b-plan-liste', true);
  await page.click('.plan-card:has-text("Brust & Arme") >> button:has-text("Zu diesem Plan wechseln")');
  await page.click('dialog[open] >> button:has-text("Wechseln")');
  check('Wechseln: „Brust & Arme“ ist wieder aktiv', await visible(page, '.week-meta:has-text("Brust & Arme")'));
  await page.click('text=Ganzer Plan mit „Warum?“');
  await page.click('.plan-card:has-text("Ausgewogen") >> button:has-text("Löschen")');
  await page.click('dialog[open] >> button:has-text("Löschen")');
  check('Löschen: nur noch ein Plan', await page.waitForFunction(() => document.querySelectorAll('.plan-card').length === 1, null, { timeout: 3000 }).then(() => true, () => false));
  await page.click('.back-link');
  await page.click('.tabbar >> text=Profil');

  /* ---------- 4d. Check-ins und Fotos (Phase 5) ---------- */
  await heute();
  check('Heute: Start-Check-in ist fällig', await visible(page, '.checkin-due:has-text("Start-Check-in")'));
  await page.click('.tabbar >> text=Check-in');
  check('Check-in-Tab: Start-Check-in, Rhythmus wöchentlich am Montag', (await visible(page, 'text=Jeden Montag')) && (await page.isVisible('.checkin-due')));
  await page.click('a:has-text("Start-Check-in machen")');
  check('Formular: Start-Check-in', await visible(page, 'h1:text-is("Start-Check-in")'));
  await page.click('button:has-text("Speichern")');
  check('Leerer Check-in wird nicht gespeichert', await visible(page, '.form-error:has-text("mindestens einen Wert")'));
  await page.getByLabel('Gewicht', { exact: true }).fill('86,1');
  await page.getByLabel('Bauch').fill('94');
  await page.getByLabel('Oberarm').fill('3');
  await page.click('.scale >> nth=0 >> button:text-is("7")');
  await page.click('.scale >> nth=2 >> button:text-is("8")');
  await page.fill('textarea', 'Guter Start.');
  await page.click('button:has-text("Speichern")');
  check('Unsinniger Wert wird abgelehnt', await visible(page, '.field-error:has-text("zwischen 15 und 70 cm")'));
  await page.getByLabel('Oberarm').fill('36,5');

  // Foto vorne mit der Kamera (Testbild)
  await page.click('button[aria-label="Foto Vorne aufnehmen"]');
  check('Kamera öffnet sich mit Selbstauslöser', (await visible(page, '.cam')) && (await page.isVisible('.cam-timer')));
  check('Kamerabild läuft', await page.waitForSelector('.cam-shutter:not([disabled])', { timeout: 8000 }).then(() => true, () => false));
  await shot('40-kamera');
  await page.click('.cam-chip:has-text("Sofort")');
  await page.click('.cam-shutter');
  check('Vorschau: „Passt das Foto?“', await visible(page, 'text=Passt das Foto?', 5000));
  await page.click('button:has-text("Foto nehmen")');
  check('Foto vorne im Formular', await visible(page, '.photo-slot img[alt="Foto Vorne"]'));
  // Foto Seite aus der "Galerie" (Datei)
  const jpg = path.join(os.tmpdir(), 'seite.jpg');
  await page.screenshot({ path: jpg, type: 'jpeg' });
  await page.click('button[aria-label="Foto Seite aufnehmen"]');
  await page.setInputFiles('.cam input[type=file]', jpg);
  await page.click('button:has-text("Foto nehmen")');
  check('Foto Seite aus der Galerie', await visible(page, '.photo-slot img[alt="Foto Seite"]'));
  await shot('41-checkin-formular', true);
  await page.click('button:has-text("Speichern")');
  check('Start-Check-in gespeichert', (await visible(page, '.notice:has-text("Dein Start ist festgehalten.")')) && (await page.isVisible('.ci-values >> text=86,1')));
  check('Veränderung zum Startgewicht aus der Einrichtung', await page.isVisible('.ci-sub:has-text("−0,4 seit")'));
  check('Gefühl und Schlaf angezeigt', (await page.isVisible('.stats >> text=Gefühl')) && (await page.isVisible('.stats >> text=Schlaf')));
  check('Zwei Fotos gespeichert', await count(page, '.photo-grid-item', 2));
  await shot('42-checkin-detail', true);
  await page.click('.photo-grid-item >> nth=0');
  check('Großansicht mit „Teilen / Sichern“', await visible(page, '.photo-viewer button:has-text("Teilen / Sichern")'));
  await page.click('.photo-viewer button[aria-label="Schließen"]');

  // Zweiter Check-in mit Posen-Hilfe und Selbstauslöser
  await page.click('.back-link');
  check('Nächster Check-in wird angezeigt', await visible(page, '.checkin-next:has-text("Nächster Check-in")'));
  await page.click('a:has-text("Jetzt eintragen")');
  check('Formular zeigt das letzte Gewicht', await visible(page, 'text=Letztes Mal: 86,1 kg'));
  await page.getByLabel('Gewicht', { exact: true }).fill('85,4');
  await page.click('button[aria-label="Foto Vorne aufnehmen"]');
  check('Posen-Hilfe: letztes Foto liegt über dem Kamerabild', await visible(page, '.cam-ghost'));
  await page.waitForSelector('.cam-shutter:not([disabled])', { timeout: 8000 });
  await page.click('.cam-chip:has-text("3 s")');
  await page.click('.cam-shutter');
  check('Selbstauslöser zählt herunter', await visible(page, '.cam-countdown'));
  await shot('43-kamera-posenhilfe');
  check('Nach dem Countdown: Foto da', await visible(page, 'text=Passt das Foto?', 8000));
  await page.click('button:has-text("Foto nehmen")');
  await page.click('button:has-text("Speichern")');
  check('Zweiter Check-in: −0,7 kg seit dem letzten Mal', await visible(page, '.ci-sub:has-text("−0,7 seit")'));

  // Fotos vergleichen
  await page.click('a:has-text("Fotos vergleichen")');
  check('Vergleich: Schieberegler mit Start und heute', (await visible(page, '.compare-slider')) && (await page.locator('.compare-slider img').count()) === 2);
  await page.locator('.compare-slider input[type=range]').fill('30');
  check('Schieberegler bewegt die Trennlinie', (await page.getAttribute('.compare-after', 'style')).includes('30%'));
  await shot('44-vergleich-regler');
  await page.click('button:has-text("Nebeneinander")');
  check('Vergleich nebeneinander', await count(page, '.compare-side figure', 2));
  await page.click('.segment:has-text("Rücken")');
  check('Ansicht ohne Fotos: Hinweis', await visible(page, 'text=Noch kein Foto von dieser Seite'));
  await page.click('.back-link');

  // Ändern, schnelles Gewicht, Rhythmus
  await page.click('.tabbar >> text=Check-in');
  check('Liste: zwei Check-ins', await count(page, '.checkin-row', 2));
  await page.click('.checkin-row >> nth=0');
  await page.click('a:has-text("Bearbeiten")');
  check('Bearbeiten: Werte und Foto sind drin', (await visible(page, 'h1:text-is("Check-in ändern")')) && (await page.isVisible('.photo-slot img[alt="Foto Vorne"]')));
  await page.getByLabel('Gewicht', { exact: true }).fill('85,2');
  await page.click('button:has-text("Speichern")');
  check('Änderung gespeichert', await visible(page, '.ci-values >> text=85,2'));
  await page.click('.back-link');
  await page.click('button:has-text("Nur Gewicht eintragen")');
  await page.fill('dialog[open] input', '85');
  await page.click('dialog[open] >> button:has-text("Speichern")');
  check('Nur Gewicht: eigener Eintrag, zählt nicht als Check-in', (await visible(page, '.checkin-row:has-text("Nur Gewicht")')) && (await page.isVisible('.checkin-next')));
  await page.click('.segment:has-text("Monatlich")');
  check('Rhythmus monatlich mit Tag im Monat', await visible(page, 'text=Jeden Monat am 1.'));
  await page.click('.segment:has-text("Wöchentlich")');
  await page.click('.chips--week .chip:has-text("So")');
  check('Rhythmus wöchentlich am Sonntag', await visible(page, 'text=Jeden Sonntag'));
  await shot('45-checkin-tab', true);
  await heute();
  check('Heute: nächster Check-in', await visible(page, 'text=Nächster Check-in'));

  /* ---------- 4e. Motivation und Level (Phase 6) ---------- */
  check('Heute: Spruch beim Öffnen', await visible(page, '.hero-quote[data-quote]'));
  check('Heute: Staunen-Moment mit Countdown', await page.isVisible('.wow-card:has-text("Sommerurlaub")'));
  check('Heute: Cockpit mit drei Ringen und Woche', (await count(page, '.cockpit .ring-stat', 3)) && (await count(page, '.week-strip .ws-day', 7)));
  check('Heute: Woche zeigt erledigte Einheit', await page.isVisible('.ws-day.is-done'));
  await shot('51-heute-motivation', true);
  const levelText = await page.textContent('.ring-stat--level .ring-label');
  check('Level ist aufgestiegen (über Level 1)', levelText !== 'Level 1', levelText);
  check('Level-Feier ist erschienen', levelUps >= 1, `${levelUps}×`);
  // Level-Feier gezielt noch einmal: gesehenes Level zurücksetzen
  await page.evaluate(async () => {
    const open = indexedDB.open('fitness-app');
    const dbi = await new Promise((res, rej) => ((open.onsuccess = () => res(open.result)), (open.onerror = rej)));
    const tx = dbi.transaction(['settings'], 'readwrite');
    const store = tx.objectStore('settings');
    const all = await new Promise((res) => (store.getAll().onsuccess = (e) => res(e.target.result)));
    for (const x of all) store.put({ ...x, levelSeen: 1, levelSeenAt: 0 });
    await new Promise((res) => (tx.oncomplete = res));
    dbi.close();
  });
  await page.reload();
  check('Level-Feier mit Rückblick', (await visible(page, 'dialog.level-up[open]')) && (await page.isVisible('dialog.level-up >> text=/Bisher: .*Einheiten/')));
  await page.waitForTimeout(1200);
  await shot('52-level-up');
  await page.click('dialog.level-up[open] >> button:has-text("Weiter")');
  check('„Weiter“ schließt die Feier', await page.waitForSelector('dialog.level-up[open]', { state: 'detached', timeout: 3000 }).then(() => true, () => false));
  await page.waitForTimeout(400); // Speichern abwarten
  await page.reload();
  check('Feier kommt nicht noch einmal', !(await visible(page, 'dialog.level-up[open]', 1000)));
  await page.click('.ring-stat--level');
  check('Level-Seite: großer Ring mit Fortschritt', await visible(page, '.level-hero [role=progressbar]'));
  check('Level-Seite: XP-Regeln und alle 12 Level', (await visible(page, 'h2:text-is("So sammelst du XP")')) && (await count(page, '.level-list li', 12)) && (await page.isVisible('text=/Fair:/')));
  await shot('53-level-seite', true);
  await page.click('.tabbar >> text=Profil');
  await page.click('.row:has-text("Sprüche")');
  check('Sprüche: Bibliothek mit mindestens 60 Sprüchen', (await visible(page, 'h1:text-is("Sprüche")')) && (await page.locator('.quote-list li').count()) >= 60);
  check('Sprüche: Platzhalter lesbar', await page.isVisible('section:has(#q-fakt) .quote-text:has-text("[Übung]")'));
  await page.click('button:has-text("Hinzufügen")');
  check('Leerer Spruch wird nicht gespeichert', await visible(page, 'text=Schreib mindestens ein paar Wörter.'));
  await page.getByLabel('Neuer Spruch').fill('Im Sommer will ich mich im Spiegel feiern.');
  await page.click('button:has-text("Hinzufügen")');
  check('Eigener Spruch hinzugefügt', await visible(page, 'section:has(#own-title) .quote-text:has-text("im Spiegel feiern")'));
  await page.locator('section:has(#q-staunen) .quote-toggle').first().click();
  check('Spruch ausgeblendet', (await visible(page, 'text=/, 1 ausgeblendet/')) && (await page.isVisible('section:has(#q-staunen) li.is-hidden')));
  await shot('54-sprueche');
  await page.click('.back-link');
  check('Profil zeigt eigene und ausgeblendete Sprüche', await visible(page, '.row:has-text("1 eigene · 1 ausgeblendet")'));

  /* ---------- 4f. Fortschritt und Auswertungen (Phase 7) ---------- */
  // Bisher liegt alles auf einem Tag. Startwerte (86,5 kg, Bauch 92 cm) auf vor 3 Wochen legen, damit es Kurven gibt.
  await page.evaluate(async (startKey) => {
    const open = indexedDB.open('fitness-app');
    const dbi = await new Promise((res, rej) => ((open.onsuccess = () => res(open.result)), (open.onerror = rej)));
    const tx = dbi.transaction(['profiles'], 'readwrite');
    const store = tx.objectStore('profiles');
    const all = await new Promise((res) => (store.getAll().onsuccess = (e) => res(e.target.result)));
    for (const p of all) store.put({ ...p, start: { ...p.start, date: startKey } });
    await new Promise((res) => (tx.oncomplete = res));
    dbi.close();
  }, dayInFuture(-21));
  await page.goto(APP_URL + '#/fortschritt');
  await page.reload();
  check('Fortschritt: Erkenntnisse-Bereich', await visible(page, 'h2:text-is("Erkenntnisse")'));
  check('Fortschritt: Gewichtskurve mit Durchschnitt', (await visible(page, 'section:has(#weight-title) svg.chart-svg')) && (await page.isVisible('section:has(#weight-title) .chart-line')) && (await page.isVisible('section:has(#weight-title) .chart-legend:has-text("Durchschnitt (geglättet)")')));
  const weightSvg = page.locator('section:has(#weight-title) svg.chart-svg');
  const box = await weightSvg.boundingBox();
  await page.mouse.click(box.x + 45, box.y + 100);
  check('Antippen zeigt einen einzelnen Wert', /86,5 kg/.test(await page.textContent('section:has(#weight-title) .chart-readout')), await page.textContent('section:has(#weight-title) .chart-readout'));
  await page.click('section:has(#weight-title) summary');
  check('Werte als Liste', (await page.locator('section:has(#weight-title) tbody tr').count()) >= 2);
  check('Maße: Kurve Bauch', await page.isVisible('section:has(#measure-title) svg.chart-svg'));
  check('Training pro Woche: Balken mit Plan-Linie', (await page.locator('section:has(#training-title) .chart-bar').count()) >= 1 && (await page.locator('section:has(#training-title) .chart-goal').count()) === 1);
  await page.click('section:has(#training-title) .chip:has-text("Bewegtes Gewicht")');
  check('Bewegtes Gewicht pro Woche', /kg/.test(await page.textContent('section:has(#training-title) .chart-readout')));
  check('Kraft pro Übung: Auswahl und Kurve', (await page.isVisible('#strength-exercise')) && (await page.isVisible('section:has(#strength-title) svg.chart-svg')));
  await page.click('section:has(#strength-title) .chip:has-text("Geschätztes Maximum")');
  check('Geschätztes Maximum mit Erklärung', await visible(page, 'section:has(#strength-title) .chart-explain:has-text("Epley")'));
  check('Gefühl, Energie, Schlaf: Auswahl', await page.isVisible('section:has(#scale-title) .chip:has-text("Schlaf")'));
  check('Keine Platzhalter mehr („Phase …“)', (await page.locator('text=/Phase \\d/').count()) === 0);
  await shot('57-fortschritt', true);
  await page.click('.tabbar >> text=Profil');

  /* ---------- 5. Backup erstellen ---------- */
  await page.click('text=Backup und Wiederherstellen');
  await page.click('button:has-text("Backup erstellen")');
  await page.waitForSelector('button:has-text("Backup sichern")');
  check('Backup wird erstellt (mit 3 Fotos)', /Fertig: .* mit \d+ Einträgen und 3 Fotos/.test(await page.textContent('.status')), await page.textContent('.status'));
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("Backup sichern")')]);
  const backupPath = path.join(shotDir || os.tmpdir(), download.suggestedFilename());
  await download.saveAs(backupPath);
  check('Backup-Datei heruntergeladen', /^keepgoing-backup-\d{4}-\d{2}-\d{2}\.zip$/.test(download.suggestedFilename()), download.suggestedFilename());

  /* ---------- 6. Kaputte Datei ---------- */
  const bogus = path.join(os.tmpdir(), 'kaputt.zip');
  fs.writeFileSync(bogus, 'das ist kein zip');
  await page.setInputFiles('input[type=file]', bogus);
  check('Kaputte Datei wird abgelehnt', await visible(page, '.status--error:has-text("keine gültige ZIP")'));

  /* ---------- 7. Backup-Erinnerung ---------- */
  await page.evaluate(async () => {
    const open = indexedDB.open('fitness-app');
    const dbi = await new Promise((res, rej) => ((open.onsuccess = () => res(open.result)), (open.onerror = rej)));
    const tx = dbi.transaction(['meta', 'settings'], 'readwrite');
    tx.objectStore('meta').put({ key: 'firstStartAt', value: Date.now() - 40 * 864e5 });
    const store = tx.objectStore('settings');
    const all = await new Promise((res) => (store.getAll().onsuccess = (e) => res(e.target.result)));
    for (const s of all) {
      delete s.lastBackupAt;
      store.put(s);
    }
    await new Promise((res) => (tx.oncomplete = res));
    dbi.close();
  });
  await page.goto(APP_URL + '#/heute');
  await page.reload();
  await visible(page, '.hero-line');
  check('Backup-Erinnerung erscheint nach 40 Tagen', await page.isVisible('text=Zeit für ein Backup'));
  await page.click('button:has-text("Später")');
  await page.waitForTimeout(150);
  check('„Später“ blendet sie aus', !(await page.isVisible('text=Zeit für ein Backup')));

  /* ---------- 8. Offline ---------- */
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await visible(page, '.hero-line');
  check('Service Worker kontrolliert die Seite', await page.evaluate(() => !!navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  check('App lädt offline', await visible(page, '.hero-line', 5000));
  await context.setOffline(false);

  /* ---------- 9. Alles löschen -> Einrichtung -> Backup bei der Begrüßung wiederherstellen ---------- */
  await page.click('.tabbar >> text=Profil');
  await page.click('button:has-text("Alle Daten löschen")');
  const confirmBtn = 'dialog[open] >> button:has-text("Endgültig löschen")';
  check('Löschen erst nach Eintippen möglich', await page.isDisabled(confirmBtn));
  await page.fill('dialog[open] input', 'löschen');
  await page.click(confirmBtn);
  check('Nach Löschen: Begrüßung der Einrichtung', await question('Schön, dass du da bist.'));
  check('Nach Löschen: Standardfarbe Neon', (await accent(page)) === '#b8f53a');
  await page.setInputFiles('input[type=file]', backupPath);
  await page.waitForSelector('dialog[open] >> text=Backup wiederherstellen?');
  await page.click('dialog[open] >> button:has-text("Wiederherstellen")');
  check('Nach Wiederherstellen: direkt in der App', await visible(page, '.tabbar', 5000));
  await page.click('.tabbar >> text=Profil');
  check('Angaben sind zurück', await visible(page, 'text=Hauptziel Muskelaufbau, dazu Abnehmen'));
  check('Eigene und ausgeblendete Sprüche sind zurück', await page.isVisible('.row:has-text("1 eigene · 1 ausgeblendet")'));
  check('Farbe ist zurück (Rot)', (await accent(page)) === '#ff4b3e');
  await page.click('.tabbar >> text=Training');
  check('Trainingsverlauf ist zurück (5 Einheiten)', await count(page, '.history-row', 5));
  check('Trainingsplan ist zurück', await visible(page, '.week-meta:has-text("Woche 1 von 6")'));
  await page.click('.tabbar >> text=Check-in');
  check('Check-ins sind zurück (2 + Gewicht)', await count(page, '.checkin-row', 3));
  await page.goto(APP_URL + '#/fortschritt/fotos');
  check('Fotos sind zurück', await page.waitForFunction(() => [...document.querySelectorAll('.compare-slider img')].filter((i) => i.complete && i.naturalWidth > 0).length === 2, null, { timeout: 5000 }).then(() => true, () => false));
  await page.goto(APP_URL + '#/fortschritt');
  check('Fortschritt nach dem Wiederherstellen: Gewichtskurve', await visible(page, 'section:has(#weight-title) svg.chart-svg'));

  /* ---------- 9b. Weckruf nach einer Pause (Phase 6) ---------- */
  await page.evaluate(async () => {
    const shift = 20 * 864e5;
    const key = (t) => {
      const d = new Date(t);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const open = indexedDB.open('fitness-app');
    const dbi = await new Promise((res, rej) => ((open.onsuccess = () => res(open.result)), (open.onerror = rej)));
    const tx = dbi.transaction(['workouts', 'checkins'], 'readwrite');
    const ws = tx.objectStore('workouts');
    const cs = tx.objectStore('checkins');
    const workouts = await new Promise((res) => (ws.getAll().onsuccess = (e) => res(e.target.result)));
    const checkins = await new Promise((res) => (cs.getAll().onsuccess = (e) => res(e.target.result)));
    for (const w of workouts) ws.put({ ...w, startedAt: w.startedAt - shift });
    for (const c of checkins) cs.put({ ...c, date: key(new Date(`${c.date}T12:00:00`).getTime() - shift) });
    await new Promise((res) => (tx.oncomplete = res));
    dbi.close();
  });
  await page.goto(APP_URL + '#/heute');
  await page.reload();
  check('Weckruf nach 20 Tagen Pause', (await visible(page, '.comeback')) && (await page.isVisible('.comeback-kicker:has-text("2 Wochen ohne Eintrag")')));
  check('Weckruf: Startfoto, Warum, Erreichtes', (await page.waitForFunction(() => { const i = document.querySelector('.comeback-photo img'); return !!i && i.complete && i.naturalWidth > 0; }, null, { timeout: 3000 }).then(() => true, () => false)) && (await page.isVisible('.comeback-why')) && (await page.isVisible('.comeback-list li:has-text("Einheiten seit")')));
  check('Weckruf: großer Knopf für die nächste Einheit', await page.isVisible('.comeback .btn-big'));
  await shot('55-weckruf');
  await page.evaluate(() => document.querySelector('.comeback').scrollTo(0, 99999));
  await shot('56-weckruf-unten');
  await page.click('.comeback button:has-text("Später")');
  check('„Später“ schließt den Weckruf', await page.waitForSelector('.comeback', { state: 'detached', timeout: 3000 }).then(() => true, () => false));
  await page.reload();
  check('Heute kein zweiter Weckruf', !(await visible(page, '.comeback', 1000)));

  /* ---------- 10. Keine Fehler ---------- */
  check('Keine Fehler in der Konsole (inkl. Sicherheitsregel)', problems.length === 0, problems.join(' | '));

  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} Prüfungen bestanden.`);
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
