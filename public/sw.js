// Service worker — cache versionado junto com ASSET_V em app.js.
// Performance: URL versionada (?v=) e imutavel -> cache-first, sem ir a rede
// (revisita abre na hora). HTML/navegacao: rede primeiro. Resto sem versao:
// stale-while-revalidate. Ao trocar assets, suba a revisao nos dois lugares.
const V="2026-12-18-38";
const C="otc-"+V;
const CORE=["/style.css","/site-config.js","/auth.js","/app.js","/games.js",
 "/manifest.webmanifest","/brand/logo-mark.png"]
 .map(u=>u+"?v="+V);
self.addEventListener("install",e=>e.waitUntil(
 caches.open(C)
  .then(c=>Promise.allSettled(CORE.map(u=>c.add(new Request(u,{cache:"reload"})))))
  .then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(
 caches.keys()
  .then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k))))
  .then(()=>clients.claim())));
self.addEventListener("message",e=>{if(e.data==="SKIP_WAITING")self.skipWaiting();});
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.startsWith("/api/"))return;
 const put=r=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));}return r;};
 if(u.searchParams.has("v")){ // imutavel: cache primeiro, rede so se faltar
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(put)));
  return;}
 if(e.request.mode==="navigate"||u.pathname==="/"||u.pathname.endsWith(".html")){
  e.respondWith(fetch(e.request).then(put)
   .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||caches.match("/"))));
  return;}
 // sem versao: serve do cache e atualiza em segundo plano
 e.respondWith(caches.match(e.request).then(hit=>{
  const net=fetch(e.request).then(put).catch(()=>hit);
  return hit||net;}));
});
