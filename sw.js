/* Pathology with Sketches 9 - offline shell + plates */
const CACHE = 'pws9-v1';
const SHELL = ['/', '/index.html', '/style.css?v=3', '/app.js?v=3', '/data.js?v=3',
  '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL).catch(() => {});
    // pre-cache every plate and figure image named in the book data
    try {
      const res = await fetch('/data.js');
      const txt = await res.text();
      const names = Array.from(new Set((txt.match(/[a-z0-9_-]+-p[0-9]+\.jpg/g) || [])));
      await Promise.all(names.map((n) => c.add('/img/' + n).catch(() => {})));
    } catch (err) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res && res.status === 200) {
        const c = await caches.open(CACHE);
        c.put(req, res.clone());
      }
      return res;
    } catch (err) {
      const fallback = await caches.match('/index.html');
      if (fallback && req.mode === 'navigate') return fallback;
      throw err;
    }
  })());
});
