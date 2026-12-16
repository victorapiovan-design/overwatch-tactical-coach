// Service worker — cache versionado junto com ASSET_V em app.js.
// Ao trocar assets, suba a revisao nos dois lugares no mesmo deploy:
// o SW novo instala, apaga os caches antigos, assume as paginas abertas
// (skipWaiting + clients.claim) e a pagina recarrega uma vez (parity.js).
const V="2026-12-16-26";
const C="otc-"+V;
const CORE=["/","/style.css","/site-config.js","/i18n.js","/auth.js","/app.js","/modules.js","/parity.js","/tactics.js","/player.js","/mega.js","/games.js","/manifest.webmanifest","/brand/logo.png","/brand/logo-mark.png","/termos.html","/privacidade.html","/contato.html","/404.html"]
 .map(u=>u==="/"?u:u+"?v="+V);
self.addEventListener("install",e=>e.waitUntil(
 caches.open(C)
  // cache:"reload" ignora o cache HTTP antigo ao precachear
  .then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:"reload"}))))
  .then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(
 caches.keys()
  .then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k))))
  .then(()=>clients.claim())));
self.addEventListener("message",e=>{if(e.data==="SKIP_WAITING")self.skipWaiting();});
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.startsWith("/api/"))return;
 // Rede primeiro (conteudo sempre novo); cache so como reserva offline.
 // URLs versionadas (?v=) nunca colidem com as copias antigas sem versao.
 e.respondWith(fetch(e.request).then(r=>{
   if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));}
   return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true})
   .then(hit=>hit||caches.match("/"))));
});
