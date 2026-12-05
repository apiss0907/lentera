// Service worker Lentera: halaman dashboard selalu ambil versi terbaru dari jaringan,
// cadangan dari cache bila offline. Panggilan ke Apps Script TIDAK pernah di-cache.
const CACHE = 'lentera-v2';
const SHELL = ['./', './lentera.html', './manifest.webmanifest', './ikon/ikon-192.png', './ikon/ikon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // API & Drive lewat jaringan langsung
  e.respondWith(fetch(e.request).then(r => {
    const salin = r.clone(); caches.open(CACHE).then(c => c.put(e.request, salin)); return r;
  }).catch(() => caches.match(e.request)));
});
