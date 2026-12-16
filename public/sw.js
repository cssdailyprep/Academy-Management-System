/* SYB Hedayat Academy Desk — minimal app-shell service worker.
   Network-first for navigations (fresh HTML when online), cache-first for
   static assets already visited. API/Supabase calls are NEVER cached:
   academy data must always come live from the database. */
const CACHE = 'syb-shell-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(['/manifest.webmanifest', '/Hedayat-favicon.png']).catch(() => {})
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never cache API, auth or database traffic.
  if (url.pathname.startsWith('/api/') || url.hostname.includes('supabase')) return;
  // Never intercept Vite dev modules (/src/...?t=...): serving a cached copy
  // of a hot-updated module breaks every lazy page load in development.
  if (url.pathname.startsWith('/src/') || url.search.includes('t=')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('/', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((res) => {
          if (res && res.status === 200 && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return res;
        })
    )
  );
});
