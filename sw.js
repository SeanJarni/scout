/* Scout service worker: keeps the app itself on the phone so it opens with no signal.
   Only the blank app is cached here. Your pins, photos and notes live in the app's own
   on-phone storage and never pass through this file or any server.
   Map images are NOT stored for offline use: OpenStreetMap's rules forbid it.
   VERSION is rewritten by tools/build_sw.py; a new value makes phones pick up updates. */
const VERSION = '17495956ea64';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/pmtiles.js', 'vendor/protomaps-leaflet.js', 'vendor/archivo.woff2',
  'icons/apple-touch-icon-v2.png', 'icons/favicon-32-v2.png', 'icons/icon-192-v2.png', 'icons/icon-512-v2.png', 'icons/icon-maskable-512-v2.png'];
const CACHE = 'scout-' + VERSION;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('scout-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
const late = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), ms));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // map images go straight to the network
  if (req.mode === 'navigate') {
    // Newest app when there's signal; the saved copy when there isn't (or it's crawling).
    e.respondWith(Promise.race([fetch(req, { cache: 'no-cache' }), late(4000)])
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); return res; })
      .catch(() => caches.match('index.html').then(r => r || fetch(req))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
