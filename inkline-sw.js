const C="inkline-v6.3.0";
const ASSETS=["/inkline.html","/css/inkline.css","/js/inkline-app.js","/js/inkline-io.js","/js/inkline-sync.js","/js/inkline-sync-config.js","/inkline.webmanifest","/inkline-icon.svg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("inkline-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:"no-store"}).then(r=>{
    if(r&&r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c)).catch(()=>{});}
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
