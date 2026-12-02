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

const APP_URL = process.env.APP_URL || 'http://localhost:4173/fitness-app/';
const shotDir = process.argv[2];
const results = [];

function check(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(`${ok ? 'OK  ' : 'FEHLER'}  ${name}${detail ? ' – ' + detail : ''}`);
}

async function accent(page) {
  return page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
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
  const shot = async (name) => {
    if (shotDir) await page.screenshot({ path: path.join(shotDir, name + '.png'), fullPage: false });
  };

  // 1. Start
  await page.goto(APP_URL);
  await page.waitForSelector('.hero-line');
  check('Start leitet auf #/heute', page.url().endsWith('#/heute'));
  check('Datum im Format TT.MM.JJJJ', /\d{2}\.\d{2}\.\d{4}/.test(await page.textContent('.today-date')));
  check('Installations-Hinweis im Browser-Tab sichtbar', await page.isVisible('text=Leg die App auf deinen Home-Bildschirm'));
  check('Keine Backup-Erinnerung am ersten Tag', !(await page.isVisible('text=Zeit für ein Backup')));
  await shot('01-heute-neon');

  // 2. Navigation
  for (const [label, title] of [['Training', 'Training'], ['Fortschritt', 'Fortschritt'], ['Check-in', 'Check-in'], ['Profil', 'Profil']]) {
    await page.click(`.tabbar >> text=${label}`);
    const ok = await page.waitForSelector(`h1:text-is("${title}")`, { timeout: 3000 }).then(() => true, () => false);
    check(`Tab „${label}“ öffnet`, ok);
  }
  await page.click('.tabbar >> text=Training');
  await shot('02-training');

  // 3. Akzentfarbe wechseln
  await page.click('.tabbar >> text=Profil');
  await page.click('.swatch >> text=Hantel-Rot');
  await page.waitForTimeout(150);
  check('Akzentfarbe Rot wird übernommen', (await accent(page)) === '#ff4b3e');
  await shot('03-profil-rot');
  await page.click('.swatch >> text=Signal-Orange');
  await page.waitForTimeout(150);
  await page.click('.tabbar >> text=Heute');
  await shot('01-heute-orange');
  await page.click('.tabbar >> text=Profil');
  await page.click('.swatch >> text=Hantel-Rot');
  await page.waitForTimeout(150);
  await page.click('.tabbar >> text=Heute');
  await shot('01-heute-rot');
  await page.reload();
  await page.waitForSelector('.hero-line');
  check('Farbe bleibt nach Neuladen', (await accent(page)) === '#ff4b3e');

  // 4. Backup erstellen + sichern
  await page.click('.tabbar >> text=Profil');
  await page.click('text=Backup und Wiederherstellen');
  await page.click('button:has-text("Backup erstellen")');
  await page.waitForSelector('button:has-text("Backup sichern")');
  check('Backup wird erstellt', /Fertig: .* mit \d+ Einträge/.test(await page.textContent('.status')));
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("Backup sichern")')]);
  const backupPath = path.join(shotDir || require('os').tmpdir(), download.suggestedFilename());
  await download.saveAs(backupPath);
  check('Backup-Datei heruntergeladen', /^keepgoing-backup-\d{4}-\d{2}-\d{2}\.zip$/.test(download.suggestedFilename()), download.suggestedFilename());
  await page.waitForSelector('text=Letztes Backup am');
  check('„Letztes Backup am …“ wird angezeigt', true);
  await shot('04-backup');

  // 5. Farbe ändern, dann Backup wiederherstellen -> Rot muss zurückkommen
  await page.click('.back-link');
  await page.click('.swatch >> text=Signal-Orange');
  await page.waitForTimeout(150);
  check('Vor Import: Orange', (await accent(page)) === '#ff7424');
  await page.click('text=Backup und Wiederherstellen');
  await page.setInputFiles('input[type=file]', backupPath);
  await page.waitForSelector('dialog[open] >> text=Backup wiederherstellen?');
  await shot('05-import-dialog');
  await page.click('dialog[open] >> button:has-text("Wiederherstellen")');
  await page.waitForSelector('text=Wiederhergestellt');
  await page.waitForTimeout(200);
  check('Nach Import: wieder Rot', (await accent(page)) === '#ff4b3e');

  // 6. Falsche Datei wird abgelehnt
  const bogus = path.join(require('os').tmpdir(), 'kaputt.zip');
  fs.writeFileSync(bogus, 'das ist kein zip');
  await page.setInputFiles('input[type=file]', bogus);
  await page.waitForSelector('.status--error');
  check('Kaputte Datei wird abgelehnt', (await page.textContent('.status--error')).includes('keine gültige ZIP'));

  // 7. Backup-Erinnerung: ersten Start 40 Tage zurück + letztes Backup entfernen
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
  await page.waitForSelector('.hero-line');
  check('Backup-Erinnerung erscheint nach 40 Tagen', await page.isVisible('text=Zeit für ein Backup'));
  await shot('06-backup-erinnerung');
  await page.click('button:has-text("Später")');
  await page.waitForTimeout(150);
  check('„Später“ blendet sie aus', !(await page.isVisible('text=Zeit für ein Backup')));

  // 8. Offline: Service Worker aktiv, Neuladen ohne Netz
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForSelector('.hero-line');
  const swActive = await page.evaluate(() => !!navigator.serviceWorker.controller);
  check('Service Worker kontrolliert die Seite', swActive);
  await context.setOffline(true);
  await page.reload();
  const offlineOk = await page.waitForSelector('.hero-line', { timeout: 5000 }).then(() => true, () => false);
  check('App lädt offline', offlineOk);
  await context.setOffline(false);

  // 9. Alle Daten löschen
  await page.click('.tabbar >> text=Profil');
  await page.click('button:has-text("Alle Daten löschen")');
  const confirmBtn = 'dialog[open] >> button:has-text("Endgültig löschen")';
  check('Löschen erst nach Eintippen möglich', await page.isDisabled(confirmBtn));
  await page.fill('dialog[open] input', 'löschen');
  await page.click(confirmBtn);
  await page.waitForSelector('dialog[open]', { state: 'detached' }).catch(() => {});
  await page.waitForTimeout(300);
  check('Nach Löschen: Standardfarbe Neon', (await accent(page)) === '#b8f53a');
  check('Nach Löschen: kein Backup mehr vermerkt', await page.isVisible('text=Noch kein Backup gemacht'));

  // 10. Keine Fehler / CSP-Verstöße
  check('Keine Fehler in der Konsole (inkl. Sicherheitsregel)', problems.length === 0, problems.join(' | '));

  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} Prüfungen bestanden.`);
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
