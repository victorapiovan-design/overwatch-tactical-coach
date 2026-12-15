const C="otc-v1";const CORE=["/","/style.css","/app.js","/modules.js","/parity.js","/manifest.webmanifest"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(clients.claim()));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);
 if(u.pathname.startsWith("/api/"))return; // dados sempre da rede
 e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();
  caches.open(C).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request)));});
