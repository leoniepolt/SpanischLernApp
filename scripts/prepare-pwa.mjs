import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.env.DIST_DIR || 'dist');
const rawBasePath = (process.env.BASE_PATH || '').trim();
const basePath = rawBasePath
  ? `/${rawBasePath.replace(/^\/+|\/+$/g, '')}`
  : '';

const indexPath = path.join(distDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  throw new Error(`index.html not found in ${distDir}. Run expo export first.`);
}

// 1. Copy app icon & pre-generated Spanish MP3 audio files
const sourceIcon = path.resolve('assets', 'icon.png');
if (fs.existsSync(sourceIcon)) {
  fs.copyFileSync(sourceIcon, path.join(distDir, 'apple-touch-icon.png'));
  fs.copyFileSync(sourceIcon, path.join(distDir, 'icon-512.png'));
}

const sourceAudioDir = path.resolve('public', 'audio');
if (fs.existsSync(sourceAudioDir)) {
  fs.cpSync(sourceAudioDir, path.join(distDir, 'audio'), { recursive: true });
}

// 2. Ensure GitHub Pages serves _expo/ directory
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

// 3. Rewrite asset paths in bundled JS when hosted under a subpath (e.g. /SpanischLernApp)
if (basePath) {
  const jsDir = path.join(distDir, '_expo', 'static', 'js', 'web');
  if (fs.existsSync(jsDir)) {
    for (const fileName of fs.readdirSync(jsDir)) {
      if (!fileName.endsWith('.js')) continue;
      const filePath = path.join(jsDir, fileName);
      let js = fs.readFileSync(filePath, 'utf8');
      js = js.replaceAll('"/assets/', `"${basePath}/assets/`);
      js = js.replaceAll("'/assets/", `'${basePath}/assets/`);
      fs.writeFileSync(filePath, js, 'utf8');
    }
  }
}

// 4. Patch index.html for German iOS PWA + auto-updating Service Worker
let html = fs.readFileSync(indexPath, 'utf8');
html = html.replace('<html lang="en">', '<html lang="de">');
html = html.replace(
  /<meta name="viewport"[^>]*>/,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />'
);

if (basePath) {
  html = html.replaceAll('href="/favicon.ico"', `href="${basePath}/favicon.ico"`);
  html = html.replaceAll('src="/_expo/', `src="${basePath}/_expo/`);
}

const pwaSafeAreaCss = `    <style id="vamos-ios-safe-area">
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background-color: #FFFFFF;
        overscroll-behavior: none;
        -webkit-text-size-adjust: 100%;
      }
      #root {
        position: fixed;
        top: var(--app-top, 0px);
        left: 0;
        right: 0;
        width: var(--app-width, 100%);
        height: var(--app-height, 100%);
        max-width: 100%;
        max-height: 100%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-sizing: border-box;
        padding-top: env(safe-area-inset-top, 0px);
        padding-bottom: env(safe-area-inset-bottom, 0px);
        padding-left: env(safe-area-inset-left, 0px);
        padding-right: env(safe-area-inset-right, 0px);
        background-color: #F7F8FA;
      }
      #root > div {
        flex: 1 1 0% !important;
        min-height: 0 !important;
        min-width: 0 !important;
        max-height: 100% !important;
        max-width: 100% !important;
        overflow: hidden;
      }
    </style>`;

const pwaMeta = [
  '    <meta name="apple-mobile-web-app-capable" content="yes" />',
  '    <meta name="mobile-web-app-capable" content="yes" />',
  '    <meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '    <meta name="apple-mobile-web-app-title" content="¡Vamos!" />',
  '    <meta name="theme-color" content="#58CC02" />',
  `    <meta name="vamos-base-path" content="${basePath}" />`,
  `    <link rel="apple-touch-icon" href="${basePath}/apple-touch-icon.png" />`,
  `    <link rel="manifest" href="${basePath}/manifest.json" />`,
  pwaSafeAreaCss,
].join('\n');

html = html.replace('</head>', `${pwaMeta}\n  </head>`);

const swRegistrationScript = `    <script>
      (function () {
        if (!('serviceWorker' in navigator)) return;
        var refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', function () {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
        });
        window.addEventListener('load', function () {
          navigator.serviceWorker
            .register('${basePath}/sw.js', { scope: '${basePath}/' })
            .then(function (reg) {
              reg.update().catch(function () {});
              document.addEventListener('visibilitychange', function () {
                if (document.visibilityState === 'visible') {
                  reg.update().catch(function () {});
                }
              });
            })
            .catch(function () {});
        });
      })();
    </script>`;

const viewportSyncScript = `    <script>
      (function () {
        function syncViewport() {
          var vv = window.visualViewport;
          var h = vv ? vv.height : window.innerHeight;
          var w = vv ? vv.width : window.innerWidth;
          var top = vv ? vv.offsetTop : 0;
          var root = document.documentElement;
          root.style.setProperty('--app-height', Math.round(h) + 'px');
          root.style.setProperty('--app-width', Math.round(w) + 'px');
          root.style.setProperty('--app-top', Math.round(top) + 'px');
        }
        syncViewport();
        window.addEventListener('resize', syncViewport);
        window.addEventListener('orientationchange', function () {
          setTimeout(syncViewport, 120);
        });
        window.addEventListener('pageshow', syncViewport);
        if (window.visualViewport) {
          window.visualViewport.addEventListener('resize', syncViewport);
          window.visualViewport.addEventListener('scroll', syncViewport);
        }
      })();
    </script>`;

html = html.replace('</body>', `${viewportSyncScript}\n${swRegistrationScript}\n  </body>`);
fs.writeFileSync(indexPath, html, 'utf8');

// 5. Write SPA fallback 404.html for GitHub Pages
fs.writeFileSync(path.join(distDir, '404.html'), html, 'utf8');

// 6. Write Web App Manifest
const manifest = {
  name: '¡Vamos! – Spanisch A1',
  short_name: '¡Vamos!',
  description:
    'Spanisch A1 (Castellano) im Satzkontext lernen mit Streaks, Aussprache & Abschlussprüfungen.',
  start_url: `${basePath}/`,
  scope: `${basePath}/`,
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#F7F8FA',
  theme_color: '#58CC02',
  icons: [
    {
      src: `${basePath}/icon-512.png`,
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any maskable',
    },
  ],
};
fs.writeFileSync(
  path.join(distDir, 'manifest.json'),
  JSON.stringify(manifest, null, 2),
  'utf8'
);

// 7. Write auto-updating Service Worker
const cacheVersion = `vamos-${Date.now()}`;
const swContent = `const CACHE_VERSION = '${cacheVersion}';
const BASE_PATH = '${basePath}';
const PRECACHE_URLS = [
  BASE_PATH + '/',
  BASE_PATH + '/index.html',
  BASE_PATH + '/manifest.json',
  BASE_PATH + '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  // Let iOS Safari <audio> byte-range probes go straight to network/HTTP cache
  if (req.headers.has('range')) return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isDocumentOrManifest =
    req.mode === 'navigate' ||
    url.pathname === BASE_PATH + '/' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/manifest.json');

  if (isDocumentOrManifest) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match(BASE_PATH + '/index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
`;
fs.writeFileSync(path.join(distDir, 'sw.js'), swContent, 'utf8');

console.log(`Prepared PWA in ${distDir} (basePath="${basePath || '/'}")`);
