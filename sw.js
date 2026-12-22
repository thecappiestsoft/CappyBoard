/* Praca offline: najpierw sieć (zawsze ze sprawdzeniem, czy plik się zmienił), a bez niej kopia z pamięci. © 2026 CappySoft.pl, licencja MIT */
const CACHE = 'kapiboard-1', CORE = ['./', 'icon.svg', 'manifest.webmanifest', 'css/board.css', 'js/core.js', 'js/render.js', 'js/store.js', 'js/ui.js', 'js/app.js', 'js/kapi-room.js', 'js/pokoj.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kapiboard-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
