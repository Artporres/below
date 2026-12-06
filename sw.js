/**
 * sw.js — offline support.
 * The app shell is pre-cached on install and served cache-first, so Below
 * works with no network after the first load. All dive data lives in
 * IndexedDB, which the service worker never touches.
 */

const VERSION = 'v2.3.0';
const CACHE = `below-${VERSION}`;

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/app.js',
  './js/router.js',
  './js/db.js',
  './js/store.js',
  './js/ui.js',
  './js/exporters.js',
  './js/views/components.js',
  './js/views/dashboard.js',
  './js/views/logbook.js',
  './js/views/dive-form.js',
  './js/views/dive-detail.js',
  './js/views/sites.js',
  './js/views/site-detail.js',
  './js/views/stats.js',
  './js/views/settings.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png',
  './icons/icon-maskable-512.png',
  // Webfonts: without these the app would fall back to the system stack the
  // moment it ran offline, which is the whole reason they are self-hosted.
  './fonts/hubot-sans-latin.woff2',
  './fonts/hubot-sans-latin-ext.woff2',
  './fonts/commissioner-latin.woff2',
  './fonts/commissioner-latin-ext.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // addAll fails the whole install if one file 404s; add individually instead.
    await Promise.all(SHELL.map(url =>
      cache.add(new Request(url, { cache: 'reload' }))
        .catch(err => console.warn('[sw] could not cache', url, err))
    ));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // 'divelog-' is the pre-rename prefix: still swept so old caches go.
    const mine = k => k.startsWith('below-') || k.startsWith('divelog-');
    await Promise.all(keys.filter(k => mine(k) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigations: serve the app shell so every hash route works offline.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE);
        cache.put('./index.html', fresh.clone());
        return fresh;
      } catch (err) {
        const cached = await caches.match('./index.html', { ignoreSearch: true });
        return cached || new Response('Below is offline and has nothing cached yet.', {
          status: 503, headers: { 'Content-Type': 'text/plain' },
        });
      }
    })());
    return;
  }

  // Everything else: cache first, refresh in the background.
  event.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: false });
    if (cached) {
      event.waitUntil(refresh(req));
      return cached;
    }
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok && fresh.type === 'basic') {
        const cache = await caches.open(CACHE);
        cache.put(req, fresh.clone());
      }
      return fresh;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});

async function refresh(req) {
  try {
    const fresh = await fetch(req);
    if (fresh && fresh.ok && fresh.type === 'basic') {
      const cache = await caches.open(CACHE);
      await cache.put(req, fresh);
    }
  } catch (err) { /* offline: keep the cached copy */ }
}
