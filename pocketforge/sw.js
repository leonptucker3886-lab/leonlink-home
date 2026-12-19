var C = "pocketforge-v2";
self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(C).then(function (c) {
      return c.addAll(["./", "./index.html", "./manifest.webmanifest", "./icon.svg"]);
    }).then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== C; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (e) {
  e.respondWith(
    caches.match(e.request).then(function (r) { return r || fetch(e.request); })
  );
});
