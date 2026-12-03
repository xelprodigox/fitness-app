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
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: shotDir ? 2 : 1,
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
    locale: 'de-DE',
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
  check('Plan: ohne Plan erscheint „Plan erstellen“ mit Hinweis', (await visible(page, 'button:has-text("Plan erstellen")')) && (await page.isVisible('.plan-intro .disclaimer')));
  await shot('30-plan-erstellen', true);
  await page.click('button:has-text("Plan erstellen")');
  check('Plan: Wochenansicht mit 7 Tagen', await count(page, '.week-day', 7));
  check('Plan: Woche 1 von 6', (await page.textContent('.week-meta')).includes('Woche 1 von 6'));
  check('Plan: feste Termine Padel und Fußball in der Woche', (await page.isVisible('.week-item--fixed:has-text("Padel")')) && (await page.isVisible('.week-item--fixed:has-text("Fußball")')));
  const plannedCount = await page.locator('.week a.week-item[href*="/training/plan/"]').count();
  check('Plan: 3 Ganzkörper-Einheiten geplant (Muskelaufbau + Abnehmen, Ausdauer kommt von Padel und Fußball)', plannedCount === 3 && (await page.isVisible('.week-item:has-text("Ganzkörper C")')), String(plannedCount));
  await shot('31-plan-woche', true);

  // Ganzer Plan
  await page.click('text=Ganzer Plan mit „Warum?“');
  check('Plan-Übersicht: Aufteilung Ganzkörper', (await visible(page, 'h1:text-is("Dein Plan")')) && (await page.isVisible('.stats >> text=Ganzkörper')));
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
  const firstName = await page.textContent('.plan-ex >> nth=0 >> .entry-name');
  await page.click('.plan-ex >> nth=0 >> button:has-text("Tauschen")');
  check('Tauschen: Alternativen für dieselbe Bewegung', (await visible(page, '#swap-title')) && (await page.locator('.picker-item').count()) >= 2);
  await shot('35-plan-tauschen');
  const newName = (await page.textContent('.picker-item >> nth=0 >> .picker-name')).trim();
  await page.click('.picker-item >> nth=0');
  check('Tauschen: Übung ersetzt', (await visible(page, `.plan-ex >> nth=0 >> h2:text-is("${newName}")`)) && newName !== firstName, `${firstName} -> ${newName}`);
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
  await page.click('.tabbar >> text=Heute');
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
  await page.click('.back-link');
  await page.click('.tabbar >> text=Profil');

  /* ---------- 5. Backup erstellen ---------- */
  await page.click('text=Backup und Wiederherstellen');
  await page.click('button:has-text("Backup erstellen")');
  await page.waitForSelector('button:has-text("Backup sichern")');
  check('Backup wird erstellt', /Fertig: .* mit \d+ Einträgen/.test(await page.textContent('.status')));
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
  check('Farbe ist zurück (Rot)', (await accent(page)) === '#ff4b3e');
  await page.click('.tabbar >> text=Training');
  check('Trainingsverlauf ist zurück (5 Einheiten)', await count(page, '.history-row', 5));
  check('Trainingsplan ist zurück', await visible(page, '.week-meta:has-text("Woche 1 von 6")'));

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
