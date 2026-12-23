/* BE. service worker — makes BE open fast and work as an installed app.
   When you update index.html or db.js, change the version below (v1 → v2). */
const CACHE = 'be-v59';
const SHELL = ['./', 'index.html', 'db.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'bg-night.jpg', 'vision-pics.js', 'card-pics.js', 'bg-subuh.jpeg', 'bg-zohor.jpeg', 'bg-asar.jpeg', 'bg-magrib.jpeg', 'bg-isyak.jpeg', 'card-journal.jpg', 'card-fitness.jpg', 'card-menu.jpg', 'card-finance.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // Never cache your data (Apps Script) — always live
  if (req.method !== 'GET' || url.hostname.endsWith('google.com') || url.hostname.endsWith('googleusercontent.com')) return;

  // App files: try the internet first (so updates show), fall back to the saved copy when offline
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
    );
    return;
  }

  // Fonts: saved copy first
  if (url.hostname.includes('fonts.')) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res;
    })));
  }
});
