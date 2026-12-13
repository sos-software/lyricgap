/* Versa service worker. Network first: the app is always the newest one online (the update check in app.js keeps
   working as before); the last copy of each file is kept only as a fallback. With no connection, the app opens from
   that copy, or the offline page when it was never loaded. Videos, lyrics and translations come from other sites and
   always need the internet. The stores (Microsoft Store, Play Store) expect an app that opens offline. */
const CACHE = 'versa-1';
const PRECACHE = ['offline.html', 'icons/icon-192.png', 'icons/icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// the page sends the files it loaded before this worker took over (first visit), so the app itself opens offline
self.addEventListener('message', e => {
  const urls = (e.data && e.data.cache || []).filter(u => new URL(u, location.href).origin === location.origin);
  if (urls.length) e.waitUntil(caches.open(CACHE).then(c => Promise.all(urls.map(u => c.add(u).catch(() => { })))));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;   // YouTube, LRCLIB, fonts: straight to the network
  if (url.searchParams.has('nc') || url.searchParams.has('u')) return;  // update checks must never come from a copy
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(async () => {
      const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('offline.html');
      return Response.error();
    })
  );
});
