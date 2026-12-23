// Install the interface atomically so an offline launch never mixes module versions.
// Change the cache name whenever any shell asset changes.
const CACHE = 'still-shell-v25';
const ASSETS = [
  '/', '/index.html', '/manifest.webmanifest', '/icon.png', '/icon-512.png', '/favicon.svg',
  '/styles.css', '/cover.css', '/insight-charts.css', '/carpet.css',
  '/app.js', '/store.js', '/trackers.js', '/insights.js', '/insight-charts.js',
  '/carpet.js', '/carpet-palette.js', '/i18n.js', '/tracker-language.js', '/select-ui.js',
  '/journal-art.js', '/components.js', '/motion.js', '/home.js', '/ritual.js',
  '/check-in.js', '/reflection.js', '/resolutions.js', '/today-cues.js', '/bucket-list.js', '/notes.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(path => new Request(path, {cache:'reload'})));
    // Switch only after every asset is ready. Don't reload an open journal.
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('still-shell-') && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (!ASSETS.includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(url.pathname) || fetch(request);
  })());
});
