/* Lord Marshal service worker — v1.0.0 */
const CACHE = "lord-marshal-v1.0.0";
const PAGE = "/games/lord-marshal.html";
const IMG = [
  "/img/cards/lord-marshal.jpg",
  "/img/cards/lm-banner.jpg",
  "/img/cards/lm-lady.jpg",
  "/img/cards/lm-mary.jpg",
  "/img/cards/lm-eleanor.jpg",
  "/img/cards/lm-lalaing.jpg",
  "/img/cards/lm-talbot.jpg",
  "/img/cards/lm-bastard.jpg",
  "/img/cards/lm-turk.jpg",
  "/img/cards/lm-charolais.jpg",
  "/img/cards/lm-hunyadi.jpg"
];
const ASSETS = [PAGE].concat(IMG);

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {}));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("lord-marshal-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname === PAGE) {
    /* network-first so a new version lands on the next visit, cache fallback offline */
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
