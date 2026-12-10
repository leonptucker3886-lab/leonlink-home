/* Apexline service worker — versioned cache, clean update flow.
   VERSION must match GAME.version in js/data.js. Bump both together;
   old caches are deleted on activate. Saves are in localStorage and
   are never touched by updates. Scope: /apexline/ */
var VERSION = '1.3.0';
var CACHE = 'apexline-' + VERSION;
var FILES = [
  './play.html', './css/tailwind.css',
  './js/data.js', './js/race-core.js', './js/carart.js', './js/store.js',
  './js/engine.js', './js/ui.js', './js/app.js', './js/intro.js',
  './manifest.webmanifest', './icon.svg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }));
  /* No skipWaiting here: the page shows an update banner and the user taps. */
});

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/apexline/') < 0) return;

  /* Page + manifest: network first so updates are seen, cache fallback offline. */
  if (/\/apexline\/(play\.html|manifest\.webmanifest)?$/.test(url.pathname)) {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true })
          .then(function (hit) { return hit || caches.match('./play.html'); });
      })
    );
    return;
  }

  /* Everything else in /apexline/: cache first (the versioned precache),
     then network, caching what it finds. */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
