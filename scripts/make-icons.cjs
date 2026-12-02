/*
 * Erzeugt die PNG-App-Symbole aus public/icons/icon.svg.
 * Nutzt Playwright (Chromium), das in der Entwicklungsumgebung vorinstalliert ist.
 * Aufruf: npm run icons
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'public', 'icons');
const svg = fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8');

// "maskable": Android schneidet Symbole rund/eckig zu -> Inhalt etwas kleiner (sichere Zone 80 %).
const maskable = svg.replace('<rect x="112"', '<g transform="translate(51.2 51.2) scale(0.8)"><rect x="112"').replace('</svg>', '</g></svg>');

const targets = [
  { file: 'icon-180.png', size: 180, svg },
  { file: 'icon-192.png', size: 192, svg },
  { file: 'icon-512.png', size: 512, svg },
  { file: 'icon-maskable-512.png', size: 512, svg: maskable },
];

(async () => {
  const browser = await chromium.launch();
  for (const t of targets) {
    const page = await browser.newPage({ viewport: { width: t.size, height: t.size }, deviceScaleFactor: 1 });
    const dataUrl = 'data:image/svg+xml;base64,' + Buffer.from(t.svg).toString('base64');
    await page.setContent(`<html><body style="margin:0"><img src="${dataUrl}" width="${t.size}" height="${t.size}" style="display:block"></body></html>`);
    await page.screenshot({ path: path.join(dir, t.file), omitBackground: false });
    await page.close();
    console.log('erstellt', t.file);
  }
  await browser.close();
})();
