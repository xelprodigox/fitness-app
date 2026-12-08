/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { APP_NAME, APP_SHORT_NAME, APP_DESCRIPTION } from './src/config/app.ts';
import pkg from './package.json' with { type: 'json' };

/**
 * Unterordner, unter dem die App online liegt.
 * GitHub Pages veröffentlicht unter https://<name>.github.io/<repo>/,
 * deshalb setzt der Build-Workflow BASE_PATH=/<repo>/. Lokal ist es "/".
 */
const base = process.env.BASE_PATH ?? '/';

/**
 * Sicherheitsregel (Content-Security-Policy) für den fertigen Build.
 * Wichtigster Teil: connect-src 'self' – der Browser verbietet der App,
 * Daten an fremde Server zu schicken. Im Entwicklungsmodus ist sie aus,
 * weil Vite dort eigene Hilfs-Skripte einschleust.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "media-src 'self' blob: mediastream:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

/** Setzt den App-Namen aus src/config/app.ts in index.html ein. */
function appName(): Plugin {
  return {
    name: 'inject-app-name',
    transformIndexHtml: (html) =>
      html.replaceAll('%APP_SHORT_NAME%', APP_SHORT_NAME).replaceAll('%APP_NAME%', APP_NAME),
  };
}

function contentSecurityPolicy(): Plugin {
  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml: (html) =>
      html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      ),
  };
}

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    appName(),
    contentSecurityPolicy(),
    VitePWA({
      // "prompt": Eine neue Version wird erst nach Tipp auf "Aktualisieren" aktiv,
      // damit nie mitten im Training neu geladen wird.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      manifest: {
        id: base,
        name: APP_NAME,
        short_name: APP_SHORT_NAME,
        description: APP_DESCRIPTION,
        lang: 'de',
        dir: 'ltr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#090d11',
        theme_color: '#090d11',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Alles, was die App zum Laufen braucht, wird vorab gespeichert -> funktioniert offline.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
