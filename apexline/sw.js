/* Apexline offline cache. Scope: /apexline/ */
var CACHE = 'apexline-v2';
var FILES = [
  './play.html', './css/tailwind.css',
  './js/data.js', './js/race-core.js', './js/store.js', './js/engine.js',
  './js/ui.js', './js/app.js', './js/intro.js',
  './manifest.webmanifest'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.url.indexOf(location.origin) !== 0) return;
  if (req.url.indexOf('/apexline/') < 0) return;
  // Stale-while-revalidate: play now from cache, pick up updates on the next load.
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit || caches.match('./play.html'); });
      return hit || net;
    })
  );
});
