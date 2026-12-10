/* Tarots+ service worker — versioned cache, clean update flow.
   Bump VERSION with every release; old caches are deleted on activate. */
const VERSION = "3.4.0";
const CACHE = "tarots-plus-" + VERSION;
const CORE = [
  "/games/tarots-plus.html",
  "/games/tarots-plus.webmanifest",
  "/img/tarots-plus-icon.svg",
  "/img/cards/tarots-plus.jpg",
  "/img/mushroom.svg"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)));
  /* No skipWaiting here: the page shows an update banner and the user taps. */
});
self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  /* Page + manifest: network first so updates are seen, cache fallback offline. */
  if (url.pathname === "/games/tarots-plus.html" || url.pathname === "/games/tarots-plus.webmanifest") {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
          return res;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }
  /* Everything else same-origin: cache first, then network. */
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(
      (hit) => hit || fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
    )
  );
});
