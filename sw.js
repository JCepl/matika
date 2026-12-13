// Offline cache for the installed app. Pages open instantly from the cache and are refreshed
// in the background, so a new version shows up on the next launch.
const CACHE = 'matika-v29';
const FILES = [
  './', 'index.html', 'parent.html', 'manifest.webmanifest',
  'shared/core.js', 'shared/core.css', 'shared/number-pad.css',
  'nasobilka/', 'nasobilka/index.html', 'nasobilka/nasobilka.js', 'nasobilka/stats.js',
  'deleni/index.html',
  'geometrie/index.html', 'geometrie/cermat.html', 'geometrie/geometry.css', 'geometrie/geometry.js',
  'porovnavani/index.html', 'porovnavani/practice.js', 'porovnavani/cermat.js', 'porovnavani/report.js', 'porovnavani/visual.js', 'porovnavani/visual.css',
  'slovni-ulohy/index.html', 'slovni-ulohy/koralky.html', 'slovni-ulohy/parkoviste.html',
  'slovni-ulohy/deti-v-dome.html', 'slovni-ulohy/stejna-kniha.html',
  'slovni-ulohy/ulohy.css', 'slovni-ulohy/theme.css', 'slovni-ulohy/stejna-kniha.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req, { ignoreSearch: true });
    const fresh = fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || fresh;
  }));
});
