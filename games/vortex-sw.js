/* Wrong Sim: Vortex Escape service worker — v1.0.3 */
const CACHE = "vortex-escape-v1.0.3";
const ASSETS = [
  "/games/vortex-escape.html",
  "/games/vortex-escape.webmanifest",
  "/games/vortex-icon.svg",
  "/games/vortex-mushroom.svg",
  "/img/cards/vortex-escape.svg"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {}));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("vortex-escape-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const isPage = url.pathname === "/games/vortex-escape.html" || url.pathname.endsWith(".webmanifest");
  if (isPage) {
    /* network-first so updates land, cache fallback offline */
    e.respondWith(
      fetch(e.request)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(e.request))
    );
  } else if (ASSETS.includes(url.pathname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
  }
});
