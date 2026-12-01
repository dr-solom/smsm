/* SMSM service worker
   Rules: never serve stale login/exam data.
   - Cross-origin (Supabase auth/API, audio storage): never intercepted.
   - HTML pages + JSON (banks, manifests): network-first, cache only as offline fallback.
   - Static assets (css/js/fonts/images): stale-while-revalidate.
   - Audio mp3: never cached (too large, and students stream). */
const CACHE = 'smsm-v1';
const PRECACHE = [
  '/smsm/',
  '/smsm/index.html',
  '/smsm/smsm-app.css',
  '/smsm/smsm-app.js',
  '/smsm/manifest.webmanifest',
  '/smsm/icons/icon-192.png',
  '/smsm/icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isPageOrData(url, request) {
  return request.mode === 'navigate'
    || url.pathname.endsWith('.html')
    || url.pathname.endsWith('.json')
    || url.pathname.endsWith('.webmanifest')
    || url.pathname.endsWith('/');
}

self.addEventListener('fetch', (e) => {
  const request = e.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;      // Supabase auth/API, audio storage: always live
  if (url.pathname.endsWith('.mp3')) return;            // never cache audio

  if (isPageOrData(url, request)) {
    // network-first: fresh login/exam/bank data always wins; cache is only an offline fallback
    e.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('/smsm/')))
    );
    return;
  }

  // static assets: stale-while-revalidate
  e.respondWith(
    caches.match(request).then((hit) => {
      const fetched = fetch(request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || fetched;
    })
  );
});
