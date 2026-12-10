const CACHE="after-dark-1.0.1";
const ASSETS=["/games/personality-test.html","/games/personality-test.webmanifest","/img/personality/wizard.svg","/img/personality/fortune.svg","/img/personality/crossroads.svg","/img/personality/mirror-door.svg","/img/personality/lantern-keeper.svg","/img/personality/watchdog.svg","/img/personality/campfire-heart.svg","/img/personality/storm-rider.svg","/img/personality/porch-philosopher.svg","/img/personality/fixer.svg","/img/personality/moonwatcher.svg","/img/personality/trailblazer.svg","/img/personality/hearthkeeper.svg","/img/personality/ridge-runner.svg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;
e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r;}).catch(()=>caches.match(e.request)));});
