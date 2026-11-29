// VERSION is a hash of the cached files. `node --test` fails if it is out of date.
const VERSION = 'e915e760e3';
const PREFIX = 'leanprep-';
const CACHE = PREFIX + VERSION;
const ASSETS = [
  'index.html', 'styles.css', 'app.js', 'program.js', 'https.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  // The query avoids stale copies from a CDN cache, so one version never mixes with another.
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((a) => new Request(`${a}?v=${VERSION}`, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  // Other sites share this origin, so only remove our own old caches.
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const url = new URL(request.url);
    const isPage = request.mode === 'navigate' && (url.href.split(/[?#]/)[0] === self.registration.scope || url.pathname.endsWith('/index.html'));
    const hit = await cache.match(isPage ? 'index.html' : request, { ignoreSearch: true });
    return hit ?? fetch(request);
  })());
});
