"use strict";
// Versao dos assets (cache-busting): ao trocar imagens/dados/JS/CSS, suba esta
// revisao E o nome do cache em sw.js (otc-<versao>) no mesmo deploy.
const ASSET_V="2026-12-16-25";
const vUrl=u=>u+(String(u).includes("?")?"&":"?")+"v="+ASSET_V;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// localStorage pode conter valor antigo/corrompido: nunca deixe um JSON
// inválido derrubar a renderização de uma página inteira.
function storedJson(key,fallback,validate){
 try{const raw=localStorage.getItem(key);if(raw==null)return fallback;
  const value=JSON.parse(raw);
  return(!validate||validate(value))?value:fallback;
 }catch{return fallback;}}
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const slug=s=>String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const CATALOG=[
["Blizzard World","Híbrido","sb"],["Busan","Controle","sb"],["Dorado","Escolta","sb"],["Eichenwalde","Híbrido","sb"],["Hanamura","Assalto","sb"],["Havana","Escolta","sb"],["Hollywood","Híbrido","sb"],["Horizon Lunar Colony","Assalto","sb"],["Ilios","Controle","sb"],["Junkertown","Escolta","sb"],["Kings Row","Híbrido","sb"],["Lijiang Tower","Controle","sb"],["Nepal","Controle","sb"],["Numbani","Híbrido","sb"],["Oasis","Controle","sb"],["Paris","Assalto","sb"],["Rialto","Escolta","sb"],["Route 66","Escolta","sb"],["Temple of Anubis","Assalto","sb"],["Volskaya","Assalto","sb"],["Watchpoint Gibraltar","Escolta","sb"],
["Suravasa","Flashpoint","ref"],["New Junk City","Flashpoint","ref"],["Hanaoka","Clash","ref"],["Throne of Anubis","Clash","ref"],["Esperança","Push","ref"],["New Queen Street","Push","ref"],["Colosseo","Push","ref"],["Shambali Monastery","Escolta","ref"],
["Circuit Royal","Escolta","planta"],["Midtown","Híbrido","planta"],["Paraíso","Híbrido","planta"],["Runasapi","Push","planta"],["Aatlis","Flashpoint","planta"],["Antarctic Peninsula","Controle","planta"],["Samoa","Controle","planta"],["Neon Junction","Híbrido","planta"],["Grímsvötn","Escolta","planta"],
["Arena Victoriae","Stadium","foto"],["Gogadoro","Stadium","foto"],["Place Lacroix","Stadium","foto"],["Redwood Dam","Stadium","foto"],["Powder Keg Mine","Stadium","foto"],["Thames District","Stadium","foto"],["Wuxing University","Stadium","foto"],["Serenza","Stadium","foto"],
["Malevento","Arcade","foto"],["Kanezaka","Arcade","foto"],["Petra","Arcade","foto"],["Château Guillard","Arcade","foto"],["Ayutthaya","Arcade","foto"],["Black Forest","Arcade","foto"],["Castillo","Arcade","foto"],["Necropolis","Arcade","foto"],["Ecopoint Antarctica","Arcade","foto"],
["Talantis","Evento","foto"],["Underworld","Evento","foto"],["Gothenburg","Evento","foto"],["Estádio das Rãs","Lúcioball","foto"],["Busan Stadium","Lúcioball","foto"],["Sydney Harbour Arena","Lúcioball","foto"],["Practice Range","Treino","foto"],["Workshop Expanse","Workshop","foto"],["Workshop Chamber","Workshop","foto"],["Workshop Green Screen","Workshop","foto"],["Workshop Island","Workshop","foto"]
].map(([name,mode,kind])=>({name,mode,kind,slug:slug(name)}));
const REF_IMG={"Suravasa":"ref-suravasa-topdown","New Junk City":"ref-new-junk-city-topdown","Hanaoka":"ref-hanaoka-topdown","Throne of Anubis":"ref-throne-of-anubis-topdown","Esperança":"ref-esperanca-topdown","New Queen Street":"ref-new-queen-street-topdown","Colosseo":"ref-colosseo-topdown","Shambali Monastery":"ref-shambali-monastery-topdown"};
const SUBMAPS={"Busan":["Downtown","Sanctuary","MEKA Base"],"Ilios":["Lighthouse","Well","Ruins"],"Lijiang Tower":["Night Market","Garden","Control Center"],"Nepal":["Village","Shrine","Sanctum"],"Oasis":["City Center","Gardens","University"],"Antarctic Peninsula":["Drilling Rig","Icebreaker","Anomaly"],"Samoa":["Beach","Downtown","Volcano"]};
const thumbOf=m=>vUrl(`/maps/${m.slug}-thumb.webp`);
const viewsOf=m=>(m.kind==="sb"?[["High",`/maps/${m.slug}-high.webp`],["Annotated",`/maps/${m.slug}-annotated.webp`]]
:m.kind==="ref"?[["Mapa",`/maps/${REF_IMG[m.name]}.webp`],["Capa OTC",`/maps/${m.slug}-principal.webp`]]
:[["Principal",`/maps/${m.slug}-principal.webp`]]).map(([n,u])=>[n,vUrl(u)]);
let DATA={pontos:{},callouts:{},hg:{mapas:{}},herois:{heroes:[]}};
let cur=null,layers={},hgParts=new Set(),spawnFilter="todos",pins=[],drawings=[],stages=[],ultMarkers=[];
let tool="move",team="ally",selHero=null,zoom=1,submap=0,side="ataque",stageIdx=0;
let undoStack=[],redoStack=[],selected=new Set(),selPin=null,format="5v5",coachMarkers=[];
let drawStyle={color:"#f5a623",width:4,opacity:1,fill:false,routeType:"principal"};
let editorOpts={grid:false,guides:false,snap:false};
// Tamanho global do ícone dos heróis (pins): escala 0.5–2 sobre o tamanho
// base de cada pin, persistida; margin negativa mantém o pin centrado no ponto.
let pinScale=Math.min(2,Math.max(.5,parseFloat(localStorage.getItem("otc-pin-scale"))||1));
function setPinScale(v){pinScale=Math.min(2,Math.max(.5,Math.round(v*10)/10));
 localStorage.setItem("otc-pin-scale",pinScale);
 const r=$("#pin-size-range"),l=$("#pin-size-label");
 if(r)r.value=Math.round(pinScale*100);if(l)l.textContent=Math.round(pinScale*100)+"%";
 if(cur)renderPins();}

const FORMATS={"5v5":{label:"5v5 · 1-2-2",limits:{Tank:1,Damage:2,Support:2},total:5},
"6v6-aberta":{label:"6v6 fila aberta",limits:{Tank:6,Damage:6,Support:6},total:6},
"6v6-222":{label:"6v6 · 2-2-2",limits:{Tank:2,Damage:2,Support:2},total:6}};
const heroByKey=k=>DATA.herois.heroes.find(h=>h.key===k);
// Balanceamento por modo: 5v5 tem pool próprio; 6v6 fila aberta e 6v6 por
// função compartilham o balanceamento 6v6 oficial (patch 08/12/2026), e os
// modos Role Queue somam +150 de vida da passiva Tank.
const modeKey=()=>format==="5v5"?"5v5":"6v6";
const isRoleQueue=()=>format!=="6v6-aberta";
function healthOf(h){return h?.health_by_format?.[modeKey()]||h?.health||{};}
function poolText(h){const hp=healthOf(h),parts=[];
 if(hp.health!=null)parts.push(hp.health+" vida");
 if(hp.armor)parts.push(hp.armor+" armadura");
 if(hp.shields)parts.push(hp.shields+" escudo");
 let s=hp.total!=null?hp.total+" total"+(parts.length?" · "+parts.join(" · "):"")
  :parts.length?parts.join(" · ")+" (total não publicado oficialmente)"
  :"vida não publicada oficialmente";
 if(hp.pilot_health!=null)s+=" · piloto "+hp.pilot_health;
 if(h.role_official==="Tank"&&isRoleQueue()&&hp.total!=null)
  s+=` · com passiva Tank (Role Queue +150): ${hp.total+150}`;
 return s;}
function modeRulesText(){return DATA.herois?.regras_gerais_modo?.[modeKey()]||"";}
function patchForMode(h){const mk=modeKey();
 return (h.patch_changes_2026||[])
  .filter(c=>!c.mode||c.mode==="geral"||String(c.mode).includes(mk))
  .slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));}
const heroImg=h=>vUrl(`/heroes/${slug(h.name)}.webp`);
async function api(path,method="GET",body){const r=await fetch(path,{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
 if(!r.ok){const e=await r.json().catch(()=>({}));
  if(e.code==="auth_required"&&window.openAccount)window.openAccount();
  throw new Error(e.error||r.status);}return r.json();}
function loginPrompt(root,title){const el=$(root);if(!el)return;
 el.innerHTML=`<section class="panel"><h3>${title}</h3>
 <p class="muted">Entre na sua conta para ver e salvar os seus dados. Cada conta é pessoal e única: nada se mistura com os dados de outra pessoa.</p>
 <button class="primary" onclick="window.openAccount&&window.openAccount()">Entrar ou criar conta</button></section>`;}
async function loadData(){const[p,c,h,he]=await Promise.all(["pontos","callouts","high-grounds","herois"].map(async n=>{
  const r=await fetch(vUrl(`/data/${n}.json`));
  if(!r.ok)throw new Error(`Falha ao carregar ${n}.json (${r.status})`);
  return r.json();}));
 if(!Array.isArray(he?.heroes)||!he.heroes.length)throw new Error("Dataset de heróis vazio ou inválido");
 DATA={pontos:p||{},callouts:c||{},hg:h||{mapas:{}},herois:he};}

// Ícones SVG pequenos e consistentes (sem emoji na interface).
const IC_PATHS={
 map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
 hero:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
 book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5Z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
 tri:'<path d="M12 4 22 20H2Z"/>',
 pin:'<path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
 scan:'<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M3 12h18"/>',
 play:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3Z"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.1M18.5 15.4c1.6.7 2.7 2.2 3 4.6"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
 eye:'<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 unlock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.8-1.3"/>',
 link:'<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.9A9.8 9.8 0 0 1 12 5.5c6.5 0 10 6.5 10 6.5a17.6 17.6 0 0 1-3.3 3.9M6.6 7.4A16.9 16.9 0 0 0 2 12s3.5 6.5 10 6.5c1.4 0 2.7-.3 3.9-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 flag:'<path d="M5 21V4"/><path d="M5 4h13l-2.5 4L18 12H5"/>',
 chat:'<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/><path d="M8.5 11h7M8.5 14.5h4"/>',
 route:'<circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="5" r="2.2"/><path d="M7 19h7a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8" stroke-dasharray="3.5 3"/>',
 shield:'<path d="M12 3 5 5.8v5.4c0 4.6 3 7.9 7 9.8 4-1.9 7-5.2 7-9.8V5.8Z"/>',
 swap:'<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
 chev:'<path d="m6 9 6 6 6-6"/>',
 up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'};
const ic=(n,cls="ic")=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC_PATHS[n]||""}</svg>`;

// Preferências locais (configurações do cabeçalho).
const PREFS=storedJson("otc-prefs",{},v=>v&&typeof v==="object"&&!Array.isArray(v));
function applyPrefs(){document.body.classList.toggle("density-compact",!!PREFS.density);
 document.body.classList.toggle("reduce-motion",!!PREFS.motion);
 const d=$("#set-density"),m=$("#set-motion"),l=$("#set-layers");
 if(d)d.checked=!!PREFS.density;if(m)m.checked=!!PREFS.motion;if(l)l.checked=!!PREFS.layersOn;}
function savePrefs(){localStorage.setItem("otc-prefs",JSON.stringify(PREFS));applyPrefs();}
function bindSettings(){const menu=$("#settings-menu"),btn=$("#settings-btn");if(!menu||!btn)return;
 const toggle=open=>{menu.hidden=open!=null?!open:!menu.hidden;
  btn.setAttribute("aria-expanded",String(!menu.hidden));};
 btn.onclick=e=>{e.stopPropagation();toggle();};
 $("#settings-close").onclick=()=>toggle(false);
 document.addEventListener("click",e=>{if(!menu.hidden&&!menu.contains(e.target))toggle(false);});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")toggle(false);});
 $("#set-density").onchange=e=>{PREFS.density=e.target.checked;savePrefs();};
 $("#set-motion").onchange=e=>{PREFS.motion=e.target.checked;savePrefs();};
 $("#set-layers").onchange=e=>{PREFS.layersOn=e.target.checked;savePrefs();};
 $("#profile-btn").onclick=()=>show("player");
 applyPrefs();}

// Atividade recente real: consultas locais + registros do servidor.
function activity(){const a=storedJson("otc-activity",{},v=>v&&typeof v==="object"&&!Array.isArray(v));
 for(const k of["maps","heroes","strategies","replays"])if(!Array.isArray(a[k]))a[k]=[];
 return a;}
function trackActivity(type,item){if(!item?.name)return;const a=activity();
 a[type]=[{...item,at:Date.now()},...(a[type]||[]).filter(x=>x.name!==item.name)].slice(0,5);
 localStorage.setItem("otc-activity",JSON.stringify(a));}
const relTime=ts=>{if(!ts)return"";const d=Date.now()-new Date(ts).getTime();
 if(d<6e4)return"agora";if(d<36e5)return"há "+Math.max(1,Math.round(d/6e4))+" min";
 if(d<864e5)return"há "+Math.round(d/36e5)+" h";
 return new Date(ts).toLocaleDateString((window.OTC_I18N?.locale||"pt-BR"));};
async function renderRecent(){const el=$("#activity-grid");if(!el)return;
 const a=activity();let strats=[],replays=[];
 try{[strats,replays]=await Promise.all([api("/api/strategies"),api("/api/replays")]);}catch{}
 const stratItems=[...(a.strategies||[]),
  ...strats.filter(x=>!(a.strategies||[]).some(y=>y.name===x.name))
   .map(x=>({name:x.name,sub:x.map,at:x.createdAt,id:x.id}))].slice(0,5);
 const replayItems=[...(a.replays||[]),
  ...replays.filter(x=>!(a.replays||[]).some(y=>y.name===(x.code||"Sem código")))
   .map(x=>({name:x.code||"Sem código",sub:[x.map,x.hero].filter(Boolean).join(" · "),at:x.createdAt}))].slice(0,5);
 const col=(title,icon,items,empty,attr,go,goLabel)=>`<section class="activity-col">
  <h3>${ic(icon)} ${title}</h3>${items.length?items.map(x=>
   `<button class="activity-item" ${attr}="${esc(x.key||x.name)}">
     ${x.img?`<img src="${vUrl(x.img)}" alt="" loading="lazy">`:""}
     <span class="activity-main"><b>${esc(x.name)}</b>${x.sub?`<small>${esc(x.sub)}</small>`:""}</span>
     <span class="activity-when">${relTime(x.at)}</span></button>`).join("")
   :`<div class="activity-empty"><span class="activity-empty-ic">${ic(icon)}</span><p>${empty}</p>${go?`<button class="ghost-btn activity-go" data-activity-go="${go}">${goLabel}</button>`:""}</div>`}</section>`;
 el.innerHTML=
  col("Mapas consultados","map",a.maps||[],"Nenhum mapa aberto ainda. Abra um mapa na biblioteca e ele aparece aqui.","data-recent-map","library","Explorar mapas")+
  col("Heróis analisados","hero",a.heroes||[],"Nenhuma ficha aberta ainda. Consulte um herói para registrar aqui.","data-recent-hero","heroes","Consultar heróis")+
  col("Estratégias acessadas","folder",stratItems,"Nenhuma estratégia acessada recentemente. Suas estratégias consultadas aparecerão aqui.","data-recent-strat","strategies","Estratégias")+
  col("Replays registrados","play",replayItems,"Nenhum replay registrado ainda.","data-recent-replay","replays","Replays");
 $$("[data-recent-map]").forEach(b=>b.onclick=()=>{const m=CATALOG.find(x=>x.name===b.dataset.recentMap);if(m)openBoard(m);});
 $$("[data-recent-hero]").forEach(b=>b.onclick=()=>{show("heroes");heroDetail(b.dataset.recentHero);});
 $$("[data-recent-strat]").forEach(b=>b.onclick=()=>show("strategies"));
 $$("[data-recent-replay]").forEach(b=>b.onclick=()=>show("replays"));
 $$("[data-activity-go]").forEach(b=>b.onclick=()=>show(b.dataset.activityGo));
 const clear=$("#activity-clear");
 if(clear)clear.onclick=()=>{localStorage.removeItem("otc-activity");renderRecent();};}

let tacticsLoadPromise=null;
function compsFallback(title,text,retry=true){
 const root=$("#comps-root");if(!root)return;
 root.innerHTML=`<section class="panel comps-state" role="status">
  <p class="eyebrow">Guia de estilos</p><h2>Composições</h2>
  <h3>${esc(title)}</h3><p class="muted">${esc(text)}</p>
  ${retry?'<button type="button" class="primary" id="comps-retry">Tentar novamente</button>':""}
 </section>`;
 const btn=$("#comps-retry");
 if(btn)btn.onclick=()=>ensureCompsRendered(0,true);}
function loadTacticsModule(){
 if(typeof renderComps==="function")return Promise.resolve();
 if(tacticsLoadPromise)return tacticsLoadPromise;
 tacticsLoadPromise=new Promise((resolve,reject)=>{
  const s=document.createElement("script");
  s.src=vUrl("/tactics.js")+"&retry="+Date.now();
  s.onload=()=>typeof renderComps==="function"?resolve():reject(new Error("Módulo tático carregou sem renderComps"));
  s.onerror=()=>reject(new Error("Não foi possível carregar o módulo tático"));
  const host=document.body?.appendChild?document.body:document.documentElement;
  if(!host?.appendChild)throw new Error("Documento sem ponto de inserção para o módulo tático");
  host.appendChild(s);})
  .catch(err=>{tacticsLoadPromise=null;throw err;});
 return tacticsLoadPromise;}
async function ensureCompsRendered(attempt=0,force=false){
 const root=$("#comps-root");if(!root)return;
 if(!DATA.herois?.heroes?.length){
  compsFallback("Carregando composições…","Buscando heróis, mapas e parâmetros para montar os arquétipos.",false);
  if(attempt<40)setTimeout(()=>ensureCompsRendered(attempt+1,force),250);
  else compsFallback("Dados ainda não carregaram","A base de heróis não respondeu. Tente novamente em instantes.");
  return;}
 try{
  if(typeof renderComps!=="function"&&document.readyState==="loading"){
   // Os scripts clássicos ainda estão sendo executados em ordem. Esperar o
   // parser evita carregar tactics.js duas vezes (const ARCH duplicada).
   compsFallback("Carregando composições…","Buscando heróis, mapas e parâmetros para montar os arquétipos.",false);
   await new Promise(resolve=>document.addEventListener("DOMContentLoaded",resolve,{once:true}));}
  if(typeof renderComps!=="function"){
   compsFallback("Carregando composições…","Recuperando o módulo de arquétipos e plano de jogo.",false);
   await loadTacticsModule();}
  renderComps();
  if(!root.innerHTML.trim())throw new Error("A página de composições renderizou vazia");
 }catch(err){
  console.error("Falha ao renderizar Composições",err);
  compsFallback("Não foi possível abrir as composições",
   "O módulo tático não carregou corretamente. Toque em tentar novamente; se persistir, recarregue a página para trocar o cache antigo.");}}
function show(view){["landing","home","library","board","heroes","comps","academy","replays","teams","strategies","scanner","player","mega","complab","games"].forEach(v=>$("#view-"+v).hidden=v!==view);
 $$("#main-nav button[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));const moreBtn=$(".nav-more-btn");if(moreBtn)moreBtn.classList.toggle("active",["scanner","player","mega","complab"].includes(view));const moreMenu=$(".nav-more-menu");if(moreMenu)moreMenu.hidden=true;if(moreBtn)moreBtn.setAttribute("aria-expanded","false");
 if(view==="strategies")loadStrategies();if(view==="comps")ensureCompsRendered();if(view==="home")renderRecent();if(view==="player"&&typeof ensurePlayerRendered==="function")ensurePlayerRendered();if(view==="mega"&&typeof ensureMegaRendered==="function")ensureMegaRendered();window.scrollTo(0,0);}
$$("#main-nav button[data-view]").forEach(b=>b.onclick=()=>show(b.dataset.view));
(function(){const btn=$(".nav-more-btn"),menu=$(".nav-more-menu");if(!btn||!menu)return;
 btn.onclick=e=>{e.stopPropagation();const open=menu.hidden;menu.hidden=!open;btn.setAttribute("aria-expanded",String(open));};
 document.addEventListener("click",e=>{if(!menu.hidden&&!e.target.closest(".nav-more")){menu.hidden=true;btn.setAttribute("aria-expanded","false");}});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!menu.hidden){menu.hidden=true;btn.setAttribute("aria-expanded","false");btn.focus();}});})();
const TOOLS_PRIMARY=[
 ["library","map","Mapas","Explore os campos de batalha, identifique rotas, coberturas e posições estratégicas.","Exploração","blue","66 mapas disponíveis","/maps/kings-row-thumb.webp"],
 ["heroes","hero","Heróis","Consulte habilidades, atributos, kits, perks e parâmetros competitivos.","Elenco","orange","55 heróis cadastrados",""],
 ["academy","book","Academia","Aprenda fundamentos, posicionamento, movimentação e tomada de decisão.","Treinamento","green","32 aulas disponíveis","/maps/hollywood-thumb.webp"]];
const TOOLS_SECONDARY=[
 ["board-hg","tri","High grounds","372 posições elevadas com área delimitada e filtro por parte do mapa.","Posições","orange","372 posições"],
 ["board-coach","target","Coach IA","Análise da formação no Board, com relatório em 9 itens.","Análise","purple","Relatório em 9 itens"],
 ["replays","play","Replays","Momentos registrados e revisão ligada ao mapa.","Revisão","blue","Momentos no mapa"],
 ["strategies","folder","Estratégias","Estratégias, composições e análises salvas.","Planejamento","purple","Salvas no servidor"],
 ["teams","users","Equipes","Roster, permissões, treinos e biblioteca.","Organização","green","Roster e treinos"],
 ["comps","users","Composições","Arquétipos, confrontos, pool pessoal e plano de jogo por estilo.","Estilos","purple","5 arquétipos"],
 ["scanner","scan","Scanner","Captura e mosaico de mapas sem vista aérea.","Captura","red","Mosaico de capturas"]];
function homeStats(){const el=$("#home-stats");if(!el)return;
 const pts=Object.values(DATA.pontos).reduce((a,v)=>a+(v.pontos?.length||0),0);
 const co=Object.values(DATA.callouts).reduce((a,v)=>a+(v.pontos?.length||0),0);
 const rotas=Object.values(DATA.callouts).reduce((a,v)=>a+(v.rotas?.length||0),0);
 const hg=Object.values(DATA.hg.mapas||{}).reduce((a,v)=>a+(v.high_grounds?.length||0),0);
 const fmt=n=>n.toLocaleString((window.OTC_I18N?.locale||"pt-BR"));
 el.innerHTML=[[CATALOG.length,"mapas cadastrados","map","blue","Núcleo, novos e Stadium"],
 [DATA.herois.heroes.length,"heróis disponíveis","hero","orange","Fichas oficiais por formato"],
 [hg,"posições elevadas","tri","green","Áreas delimitadas no Board"],
 [pts+co+rotas,"pontos e rotas","pin","purple","Kits, spawns e callouts"]]
 .map(([n,t,i,c,sub])=>`<div class="stat cat-${c}"><span class="stat-ic">${ic(i)}</span><div class="stat-main"><b>${fmt(n)}</b><span>${t}</span><small>${sub}</small></div></div>`).join("");
 const upd=$("#data-updated");
 const dates=[DATA.hg?._meta?.data,DATA.herois?._meta?.coletado_em].filter(Boolean).sort();
 if(upd&&dates.length){const d=new Date(dates[dates.length-1]+"T12:00:00");
  upd.textContent="Dados de "+d.toLocaleDateString((window.OTC_I18N?.locale||"pt-BR"));}}
const toolCard=([v,i,t,d,cat,color,meta,img],big)=>{
 const media=big?(img?`<span class="tool-media"><img src="${vUrl(img)}" alt="" loading="lazy"></span>`
  :`<span class="tool-media tool-media-heroes"><img src="/heroes/tracer.webp?v=${ASSET_V}" alt="" loading="lazy"><img src="/heroes/d-va.webp?v=${ASSET_V}" alt="" loading="lazy"><img src="/heroes/ana.webp?v=${ASSET_V}" alt="" loading="lazy"></span>`):"";
 return `<button class="tool-card${big?" big":""} cat-${color}" data-go="${v}">${media}
 <span class="tool-body"><span class="tool-cat">${cat}</span>
 <span class="tool-title-row"><span class="tool-ic-wrap">${ic(i)}</span><b>${t}</b><span class="tool-arrow" aria-hidden="true">→</span></span>
 <span class="tool-desc">${d}</span><span class="tool-meta">${meta}</span></span></button>`;};
$("#tools-primary").innerHTML=TOOLS_PRIMARY.map(x=>toolCard(x,true)).join("");
$("#tools-secondary").innerHTML=TOOLS_SECONDARY.map(x=>toolCard(x,false)).join("");
const goHome=v=>{if(v==="board-hg"){openBoard(CATALOG.find(m=>m.name==="Kings Row"));toggleLayer("hg",true);}
 else if(v==="board-coach"){openBoard(CATALOG.find(m=>m.name==="Kings Row"));renderHub("coach");}
 else show(v);};
$$("[data-go]").forEach(b=>b.onclick=()=>goHome(b.dataset.go));
$$("[data-go-home]").forEach(b=>b.onclick=()=>goHome(b.dataset.goHome));
bindSettings();

// Campo de batalha em destaque: alterna mapas do núcleo com contagem real
// de posições (pontos + callouts/rotas + high grounds dos datasets).
let featuredIdx=0,featuredTimer=null,featuredPaused=false;
function positionsOf(m){return (DATA.pontos[m.name]?.pontos?.length||0)
 +(DATA.callouts[m.name]?.pontos?.length||0)+(DATA.callouts[m.name]?.rotas?.length||0)
 +(DATA.hg.mapas?.[m.name]?.high_grounds?.length||0);}
function featuredMaps(){const names=["Kings Row","Dorado","Eichenwalde","Hollywood","Numbani","Rialto","Route 66","Havana"];
 return names.map(n=>CATALOG.find(m=>m.name===n)).filter(m=>m&&positionsOf(m)>0);}
function renderFeatured(){const el=$("#featured-map");if(!el)return;
 const list=featuredMaps();if(!list.length){el.innerHTML="";return;}
 featuredIdx=((featuredIdx%list.length)+list.length)%list.length;
 const m=list[featuredIdx],n=positionsOf(m),hg=DATA.hg.mapas?.[m.name]?.high_grounds?.length||0;
 el.innerHTML=`<div class="featured-media"><img src="${thumbOf(m)}" alt="Mapa ${esc(m.name)}" loading="lazy">
  <span class="featured-mode">${esc(m.mode)}</span></div>
  <div class="featured-copy"><p class="banner-eyebrow">Campo de batalha</p>
  <h3>${esc(m.name)}</h3>
  <p class="featured-stats"><b>${n.toLocaleString((window.OTC_I18N?.locale||"pt-BR"))}</b> posições cadastradas${hg?` · <b>${hg}</b> high grounds`:""} · ${esc(m.mode)}</p>
  <p class="featured-chips">${(()=>{const P=DATA.pontos[m.name]?.pontos||[];const k=P.filter(x=>/kit/i.test(x.tipo||"")).length,sp=P.filter(x=>/spawn|respawn/i.test(x.tipo||"")).length,ob=P.filter(x=>/objetiv|captura|payload/i.test(x.tipo||"")).length;return [k?`<span class="fchip">${k} kits</span>`:"",sp?`<span class="fchip">${sp} spawns</span>`:"",ob?`<span class="fchip">${ob} objetivos</span>`:"",`<span class="fchip">${esc(sealOf(m))}</span>`].join("");})()}</p>
  <div class="featured-actions"><button class="primary" id="featured-open">Explorar ${esc(m.name)}</button>
  <span class="featured-nav"><button id="featured-prev" aria-label="Mapa anterior">←</button>
  <span class="featured-dots">${list.map((x,i)=>`<button data-featured="${i}" class="${i===featuredIdx?"on":""}" aria-label="Destacar ${esc(x.name)}"></button>`).join("")}</span>
  <button id="featured-next" aria-label="Próximo mapa">→</button></span></div></div>`;
 $("#featured-open").onclick=()=>openBoard(m);
 $("#featured-prev").onclick=()=>{featuredIdx--;renderFeatured();restartFeatured();};
 $("#featured-next").onclick=()=>{featuredIdx++;renderFeatured();restartFeatured();};
 $$("[data-featured]").forEach(b=>b.onclick=()=>{featuredIdx=+b.dataset.featured;renderFeatured();restartFeatured();});
 el.onmouseenter=()=>featuredPaused=true;el.onmouseleave=()=>featuredPaused=false;
 el.onfocusin=()=>featuredPaused=true;el.onfocusout=()=>featuredPaused=false;}
function restartFeatured(){clearInterval(featuredTimer);
 if(PREFS.motion||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
 featuredTimer=setInterval(()=>{if(featuredPaused||document.hidden||$("#view-home")?.hidden)return;
  featuredIdx++;renderFeatured();},7000);
 featuredTimer?.unref?.();}
const SECTIONS=[["Núcleo competitivo",m=>["sb","ref"].includes(m.kind)&&!["Stadium","Arcade","Evento","Lúcioball","Treino","Workshop"].includes(m.mode)],
["Mapas novos e por seção",m=>["foto","planta"].includes(m.kind)&&["Escolta","Híbrido","Push","Flashpoint","Controle"].includes(m.mode)],
["Stadium / Arcade / Evento",m=>["Stadium","Arcade","Evento","Lúcioball","Treino","Workshop"].includes(m.mode)]];
const sealOf=m=>m.kind==="sb"?"clássico SB":m.kind==="ref"?"overhead wiki":m.kind==="planta"?"planta esquemática":"foto/composite";
function renderLibrary(){const q=slug($("#search").value),mode=$("#mode-filters .on")?.dataset.mode||"";
 const list=CATALOG.filter(m=>(!mode||m.mode===mode)&&(!q||slug(m.name).includes(q)));
 const card=m=>{const hg=(DATA.hg.mapas?.[m.name]?.high_grounds||[]).filter(x=>x.x!=null).length;
  return `<button class="card map-card" data-map="${esc(m.name)}" aria-label="Abrir ${esc(m.name)} no Board">
 <span class="map-card-media"><img loading="lazy" src="${thumbOf(m)}" alt="">
 <span class="map-mode-tag">${esc(m.mode)}</span>${hg?`<span class="map-hg-tag">▲ ${hg}</span>`:""}</span>
 <span class="meta"><b>${esc(m.name)}</b><small>${sealOf(m)}${hg?` · ${hg} high grounds`:""}</small>${typeof recommendedArch==="function"?`<small class="map-arch-tag">Estilo indicado: <b style="color:${ARCH[recommendedArch(m)].color}">${ARCH[recommendedArch(m)].name}</b></small>`:""}</span></button>`;};
 $("#map-grid").innerHTML=`<p class="muted lib-count">${list.length} mapa(s)${mode?" · "+esc(mode):""}</p>`+(list.length?(mode||q?list.map(card).join(""):
 SECTIONS.map(([t,f])=>{const s=list.filter(f);return s.length?`<h3 class="lib-section">${t} <span>${s.length} mapas</span></h3>`+s.map(card).join(""):"";}).join(""))
 :`<p class="muted empty-state">Nenhum mapa encontrado. Ajuste a busca ou o filtro de modo.</p>`);
 $$("#map-grid .card").forEach(c=>c.onclick=()=>openBoard(CATALOG.find(m=>m.name===c.dataset.map)));}
$("#search").oninput=renderLibrary;
$("#mode-filters").innerHTML=["",...new Set(CATALOG.map(m=>m.mode))].map((m,i)=>`<button data-mode="${m}" class="${i===0?"on":""}">${m||"Todos"}</button>`).join("");
$$("#mode-filters button").forEach(b=>b.onclick=()=>{$$("#mode-filters button").forEach(x=>x.classList.toggle("on",x===b));renderLibrary();});

// ---------- Board ----------
const LAYER_DEFS=[["hg","High grounds"],["kits","Kits médicos"],["spawns","Spawns"],["objectives","Objetivos/captura"],["callouts","Callouts"],["routes","Rotas"],["cover","Coberturas"],["entries","→ Entradas/saídas"]];
function hgAll(){return DATA.hg.mapas[cur?.name]?.high_grounds||[];}
function hgList(){return hgAll().filter(h=>h.x!=null);}
function partOf(h){const s=String(h.submapa_ou_etapa||h.part||"").toLowerCase();
 if(/final|\bc\b|\b3\b/.test(s))return"Parte 3";if(/\bb\b|\b2\b|meio/.test(s))return"Parte 2";
 if(/\ba\b|\b1\b|inicial/.test(s))return"Parte 1";return"Geral";}
function openBoard(m,state){cur=m;trackActivity("maps",{name:m.name,sub:m.mode,img:thumbOf(m)});submap=0;stageIdx=0;coachMarkers=[];
 layers={hg:!!PREFS.layersOn,kits:!!PREFS.layersOn,spawns:!!PREFS.layersOn,objectives:!!PREFS.layersOn,callouts:false,routes:false,cover:false,entries:false};
 hgParts=new Set();spawnFilter="todos";pins=state?.pins||[];drawings=state?.drawings||[];stages=state?.stages||[];
 ultMarkers=state?.ultMarkers||[];format=state?.format||format;undoStack=[];redoStack=[];selected.clear();selPin=null;
 if(state?.layers)layers={...layers,...state.layers};
 $("#board-title").textContent=m.name;$("#board-mode").textContent=m.mode;
 $("#board-seal").textContent=m.kind==="sb"?"era clássica · StatBanana":m.kind==="ref"?"overhead wiki":m.kind==="planta"?"Planta esquemática tática · sem escala fiel":"reconstrução vista de cima · sem escala fiel";
 const views=viewsOf(m);
 $("#view-switch").innerHTML=views.map(([n],i)=>`<button data-i="${i}" class="${i===0?"on":""}">${n}</button>`).join("");
 $$("#view-switch button").forEach(b=>b.onclick=()=>{$$("#view-switch button").forEach(x=>x.classList.toggle("on",x===b));setMapImg(views[+b.dataset.i][1]);});
 const subs=SUBMAPS[m.name];
 $("#submap-switch").innerHTML=subs?subs.map((n,i)=>`<button data-i="${i}" class="${i===0?"on":""}">Mapa ${i+1} · ${n}</button>`).join(""):"";
 $$("#submap-switch button").forEach(b=>b.onclick=()=>setSubmap(+b.dataset.i));
 setMapImg(views[0][1]);renderHgParts();syncQuick();renderHub("camadas");renderPins();renderTimeline();show("board");}
function setSubmap(i){submap=i;$$("#submap-switch button").forEach((b,j)=>b.classList.toggle("on",j===i));
 applyZoom();const stage=$("#stage");panX=-(stage.offsetWidth/3)*submap*zoom;panY=0;clampPan();applyTransform();renderOverlay();}
function setMapImg(src){const img=$("#map-img");img.src=src;img.onload=()=>{fitZoom();renderOverlay();};}
function toggleCompare(on){let o=$("#map-img2");const views=viewsOf(cur);
 if(!on){o?.remove();return;}
 if(views.length<2){alert("Este mapa só tem uma versão de imagem.");return;}
 if(!o){o=document.createElement("img");o.id="map-img2";o.alt="";$("#stage").insertBefore(o,$("#overlay"));}
 o.src=views[1][1];o.style.opacity=($("#cmp-range")?.value||50)/100;}
// Pan/zoom do Board: arrastar com o botão esquerdo (ou 1 dedo) move o mapa;
// scroll/pinça dá zoom no ponto do cursor. Transformação no #stage mantém
// pins/desenhos alinhados (coordenadas 0–1 lidas via getBoundingClientRect).
const ZOOM_MIN=.4,ZOOM_MAX=4;let panX=0,panY=0;
function applyTransform(){$("#stage").style.transform=`translate(${panX}px,${panY}px) scale(${zoom})`;}
function clampPan(){const sc=$("#stage-scroll"),stage=$("#stage");
 const vw=sc.clientWidth,vh=sc.clientHeight,w=stage.offsetWidth*zoom,h=stage.offsetHeight*zoom;
 // Margem além das bordas: dá para arrastar mesmo com o mapa ajustado à tela,
 // sem deixar o mapa sumir (limite de pan).
 const mx=Math.min(vw,vh)*.2,my=mx;
 panX=Math.min(Math.max(panX,Math.min(0,vw-w)-mx),Math.max(0,vw-w)+mx);
 panY=Math.min(Math.max(panY,Math.min(0,vh-h)-my),Math.max(0,vh-h)+my);}
function applyZoom(){const zl=$("#zoom-label");if(zl)zl.textContent=Math.round(zoom*100)+"%";
 const sc=$("#stage-scroll"),stage=$("#stage");if(!sc.clientWidth)return;
 const subs=SUBMAPS[cur?.name];
 stage.style.width=(subs?sc.clientWidth*3:sc.clientWidth)+"px";
 stage.style.setProperty("--pin-k",1/zoom);clampPan();applyTransform();}
function fitZoom(){zoom=1;applyZoom();const sc=$("#stage-scroll"),stage=$("#stage");
 const subs=SUBMAPS[cur?.name],w=stage.offsetWidth,h=stage.offsetHeight;
 panX=subs?-(w/3)*submap:Math.max(0,(sc.clientWidth-w)/2);
 panY=h<sc.clientHeight?(sc.clientHeight-h)/2:0;clampPan();applyTransform();}
function zoomAt(clientX,clientY,factor){const nz=Math.min(ZOOM_MAX,Math.max(ZOOM_MIN,zoom*factor));
 if(nz===zoom)return;const sc=$("#stage-scroll"),stage=$("#stage"),r=stage.getBoundingClientRect();
 const fx=r.width?(clientX-r.left)/r.width:.5,fy=r.height?(clientY-r.top)/r.height:.5;
 zoom=nz;applyZoom();const sr=sc.getBoundingClientRect();
 panX=clientX-sr.left-fx*stage.offsetWidth*zoom;
 panY=clientY-sr.top-fy*stage.offsetHeight*zoom;clampPan();applyTransform();}
function zoomCenter(factor){const r=$("#stage-scroll").getBoundingClientRect();
 zoomAt(r.left+r.width/2,r.top+r.height/2,factor);}
$("#zoom-fit").onclick=fitZoom;
$("#pin-size-minus").onclick=()=>setPinScale(pinScale-.1);
$("#pin-size-plus").onclick=()=>setPinScale(pinScale+.1);
$("#pin-size-range").oninput=e=>setPinScale(e.target.value/100);
setPinScale(pinScale);
$("#zoom-in").onclick=()=>zoomCenter(1.25);
$("#zoom-out").onclick=()=>zoomCenter(1/1.25);
addEventListener("resize",()=>{if(!$("#view-board").hidden)applyZoom();});
document.addEventListener("fullscreenchange",()=>requestAnimationFrame(applyZoom));
$("#back").onclick=()=>show("library");
$("#fullscreen").onclick=()=>$("#view-board").requestFullscreen?.();
function renderHgParts(){const parts=[...new Set(hgList().map(partOf))];
 $("#hg-parts").innerHTML=parts.length>1?`<span class="muted">Partes</span>`+parts.map(p=>
 `<button data-part="${p}" class="${hgParts.has(p)?"on":""}">${p} (${hgList().filter(h=>partOf(h)===p).length})</button>`).join(""):"";
 $$("#hg-parts button").forEach(b=>b.onclick=()=>{hgParts.has(b.dataset.part)?hgParts.delete(b.dataset.part):hgParts.add(b.dataset.part);
  renderHgParts();if(!layers.hg)toggleLayer("hg",true);else renderOverlay();});}
function syncQuick(){$("#q-hg").classList.toggle("on",layers.hg);
 $("#q-hg-count").textContent=hgList().length?`(${hgParts.size?hgList().filter(h=>hgParts.has(partOf(h))).length+"/":""}${hgList().length})`:"";
 $$(".quick-btn[data-layer]").forEach(b=>b.classList.toggle("on",!!layers[b.dataset.layer]));
 $("#format-chip").textContent=FORMATS[format].label;}
function toggleLayer(name,force){layers[name]=force!=null?force:!layers[name];syncQuick();renderOverlay();
 if(hubTab==="camadas")renderHubBody();}
$("#q-hg").onclick=()=>toggleLayer("hg");
$$(".quick-btn[data-layer]").forEach(b=>b.onclick=()=>toggleLayer(b.dataset.layer));
const ICON={kit_pequeno:["+","#69c77d"],kit_grande:["+","#2e9e4f"],kit_medico:["+","#69c77d"],
spawn_ataque:["A","#35b8d8"],spawn_defesa:["D","#d94a4a"],spawn:["S","#a6d8ff"],
objetivo_captura:["◎","#f5a623"],ponto_controle:["◎","#f5a623"],objetivo_controle:["◎","#f5a623"],
checkpoint:["◆","#f5a623"],checkpoint_payload:["◆","#f5a623"],fim_payload:["⬣","#f5a623"],
payload_inicio:["⬣","#35b8d8"],payload_fim:["⬣","#d94a4a"],callout:["◆","#e8eaf6"],cobertura:["▦","#9aa5bd"],
entrada_principal:["→","#69c77d"],entrada_secundaria:["↗","#a6d8ff"],saida:["←","#f5a623"]};
const layerOfTipo=t=>t.startsWith("kit")?"kits":t.startsWith("spawn")?"spawns":
(t.includes("objetivo")||t.includes("checkpoint")||t.includes("payload")||t.includes("controle"))?"objectives":
t==="callout"?"callouts":t==="cobertura"?"cover":t.startsWith("entrada")||t==="saida"?"entries":null;
function info(title,lines){const el=$("#info-box");if(el){el.classList.add("detail-card");el.innerHTML=`<h3>${esc(title)}</h3>`+lines.filter(Boolean).map(l=>`<p class="muted">${esc(l)}</p>`).join("");}}
window.__hg=i=>{const h=hgList()[i];info(h.nome||h.id,[`Parte: ${partOf(h)} · ${h.submapa_ou_etapa||""}`,
 h.nivel&&"Nível: "+h.nivel,h.acesso&&"Acesso: "+h.acesso,h.controle&&"Controle: "+h.controle,
 h.linhas_de_visao&&"Visão: "+h.linhas_de_visao,"Confiança: "+(h.confianca||"?"),h.rework_status&&"Rework: "+h.rework_status]);};
window.__pt=(src,i)=>{const p=(src==="p"?DATA.pontos[cur.name]:DATA.callouts[cur.name]).pontos[i];
 info(p.rotulo||p.tipo,[p.tipo,p.etapa_ou_lado,"Confiança: "+(p.confianca||"?")]);};
function stageAR(){const img=$("#map-img");return img.naturalHeight/img.naturalWidth||1;}
function renderOverlay(){if(!cur)return;const H=1000*stageAR();$("#overlay").setAttribute("viewBox",`0 0 1000 ${H}`);
 const X=x=>x*1000,Y=y=>y*H;let s="";
 if(layers.hg)hgList().forEach((h,i)=>{if(hgParts.size&&!hgParts.has(partOf(h)))return;
  if(h.poligono?.length>2)s+=`<polygon points="${h.poligono.map(p=>X(p.x)+","+Y(p.y)).join(" ")}" fill="rgba(245,166,35,.35)" stroke="#f5a623" stroke-width="2" class="pt" onclick="__hg(${i})"/>`;
  s+=`<g class="pt" onclick="__hg(${i})"><circle cx="${X(h.x)}" cy="${Y(h.y)}" r="13" fill="#f5a623" stroke="#14100a" stroke-width="2"/><text x="${X(h.x)}" y="${Y(h.y)+5}" text-anchor="middle" font-size="15" font-weight="bold" fill="#14100a">▲</text></g>`;});
 const drawPts=(list,src)=>(list||[]).forEach((p,i)=>{const lay=layerOfTipo(p.tipo);
  if(!lay||!layers[lay]||p.x==null)return;
  if(lay==="spawns"&&spawnFilter!=="todos"){const t=(p.tipo+" "+(p.etapa_ou_lado||"")+" "+(p.rotulo||"")).toLowerCase();
   if(spawnFilter==="ataque"&&!t.includes("ataque"))return;
   if(spawnFilter==="defesa"&&!t.includes("defesa"))return;
   if(spawnFilter==="inicial"&&!/inicial|\ba\b|1/.test(t))return;
   if(spawnFilter==="intermediario"&&!/intermedi|\bb\b|2/.test(t))return;
   if(spawnFilter==="final"&&!/final|\bc\b|3/.test(t))return;}const[ic,cor]=ICON[p.tipo]||["•","#fff"];
  s+=`<g class="pt" onclick="__pt('${src}',${i})"><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="12" fill="${cor}" stroke="#14100a" stroke-width="2"/><text x="${X(p.x)}" y="${Y(p.y)+5}" text-anchor="middle" font-size="13" font-weight="bold" fill="#14100a">${ic}</text></g>`;
  if(p.tipo==="callout")s+=`<text x="${X(p.x)+15}" y="${Y(p.y)+4}" font-size="14" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${esc(p.rotulo||"")}</text>`;});
 drawPts(DATA.pontos[cur.name]?.pontos,"p");drawPts(DATA.callouts[cur.name]?.pontos,"c");
 if(layers.routes)(DATA.callouts[cur.name]?.rotas||[]).forEach(r=>{
  const cor=r.tipo.includes("ataque")?"#35b8d8":r.tipo.includes("defesa")?"#d94a4a":"#9664d9";
  s+=`<polyline points="${r.pontos.map(p=>X(p.x)+","+Y(p.y)).join(" ")}" fill="none" stroke="${cor}" stroke-width="4" stroke-dasharray="10 6" opacity=".85"><title>${esc(r.rotulo||r.tipo)}</title></polyline>`;});
 if(editorOpts.grid){for(let i=1;i<10;i++){s+=`<line x1="${i*100}" y1="0" x2="${i*100}" y2="${H}" stroke="rgba(255,255,255,.18)"/><line x1="0" y1="${i*H/10}" x2="1000" y2="${i*H/10}" stroke="rgba(255,255,255,.18)"/>`;}}
 if(editorOpts.guides){s+=`<line x1="500" y1="0" x2="500" y2="${H}" stroke="#35b8d8" stroke-dasharray="8 6"/><line x1="0" y1="${H/2}" x2="1000" y2="${H/2}" stroke="#35b8d8" stroke-dasharray="8 6"/>`;}
 s+=drawingsSvg(X,Y);
 coachMarkers.forEach(mk=>{s+=`<g><circle cx="${X(mk.x)}" cy="${Y(mk.y)}" r="16" fill="none" stroke="${mk.color||"#d94a4a"}" stroke-width="3"/><text x="${X(mk.x)}" y="${Y(mk.y)-20}" text-anchor="middle" font-size="13" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${esc(mk.label||"")}</text></g>`;});
 $("#overlay").innerHTML=s;syncQuick();}
function drawingsSvg(X,Y){let s="";drawings.forEach((d,i)=>{if(d.hidden)return;
 const sel=selected.has(i),w=(d.width||4)*(sel?1.6:1),op=d.opacity??1;
 const pts=(d.pts||[]).map(p=>X(p.x)+","+Y(p.y)).join(" ");
 const attrs=`stroke="${d.color}" stroke-width="${w}" opacity="${op}" fill="${d.fill?d.color:"none"}" fill-opacity="${d.fill?.3:0}" data-draw="${i}"`;
 if(["pen","pencil","marker","route"].includes(d.kind)){
  s+=`<polyline points="${pts}" ${attrs} fill="none" stroke-linecap="round" ${d.kind==="route"?'stroke-dasharray="12 7"':""}/>`;
  if(d.kind==="route"&&d.pts.length>1){const a=d.pts[d.pts.length-2],b=d.pts[d.pts.length-1];
   s+=arrowHead(X,Y,a,b,d.color);}
  if(d.name&&d.pts[0])s+=`<text x="${X(d.pts[0].x)}" y="${Y(d.pts[0].y)-8}" font-size="14" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${esc(d.name)}</text>`;}
 else if(d.kind==="line"&&d.pts.length>1)s+=`<line x1="${X(d.pts[0].x)}" y1="${Y(d.pts[0].y)}" x2="${X(d.pts[1].x)}" y2="${Y(d.pts[1].y)}" ${attrs}/>`;
 else if(d.kind==="arrow"&&d.pts.length>1){s+=`<line x1="${X(d.pts[0].x)}" y1="${Y(d.pts[0].y)}" x2="${X(d.pts[1].x)}" y2="${Y(d.pts[1].y)}" ${attrs}/>`+arrowHead(X,Y,d.pts[0],d.pts[1],d.color);}
 else if(d.kind==="curved"&&d.pts.length>2){const[a,c,b]=d.pts;
  s+=`<path d="M ${X(a.x)} ${Y(a.y)} Q ${X(c.x)} ${Y(c.y)} ${X(b.x)} ${Y(b.y)}" ${attrs} fill="none"/>`+arrowHead(X,Y,c,b,d.color);}
 else if(d.kind==="rect"&&d.pts.length>1){const[a,b]=d.pts;
  s+=`<rect x="${Math.min(X(a.x),X(b.x))}" y="${Math.min(Y(a.y),Y(b.y))}" width="${Math.abs(X(b.x)-X(a.x))}" height="${Math.abs(Y(b.y)-Y(a.y))}" ${attrs}/>`;}
 else if(d.kind==="circle"&&d.pts.length>1){const[a,b]=d.pts;
  s+=`<ellipse cx="${(X(a.x)+X(b.x))/2}" cy="${(Y(a.y)+Y(b.y))/2}" rx="${Math.abs(X(b.x)-X(a.x))/2}" ry="${Math.abs(Y(b.y)-Y(a.y))/2}" ${attrs}/>`;}
 else if(d.kind==="polygon")s+=`<polygon points="${pts}" ${attrs}/>`;
 else if(d.kind==="text"&&d.pts[0])s+=`<text x="${X(d.pts[0].x)}" y="${Y(d.pts[0].y)}" font-size="${d.size||20}" fill="${d.color}" opacity="${op}" stroke="#000" stroke-width="3" paint-order="stroke">${esc(d.text||"")}</text>`;
 else if(d.kind==="number"&&d.pts[0])s+=`<g><circle cx="${X(d.pts[0].x)}" cy="${Y(d.pts[0].y)}" r="14" fill="${d.color}" opacity="${op}"/><text x="${X(d.pts[0].x)}" y="${Y(d.pts[0].y)+5}" text-anchor="middle" font-size="15" font-weight="bold" fill="#14100a">${d.num}</text></g>`;
 });return s;}
function arrowHead(X,Y,a,b,color){const ang=Math.atan2(Y(b.y)-Y(a.y),X(b.x)-X(a.x)),L=18;
 const p1=[X(b.x)-L*Math.cos(ang-.45),Y(b.y)-L*Math.sin(ang-.45)],p2=[X(b.x)-L*Math.cos(ang+.45),Y(b.y)-L*Math.sin(ang+.45)];
 return `<polygon points="${X(b.x)},${Y(b.y)} ${p1} ${p2}" fill="${color}"/>`;}

// ---------- Hub lateral ----------
let hubTab="camadas";
const HUB=[["Ver",[["camadas","Camadas"],["lado","Lado"]]],
["Montar",[["herois","Heróis"],["editor","Editor"],["simular","Simular"]]],
["Analisar",[["comparar","Comparar"],["coach","Coach"],["exportar","Exportar"]]]];
function renderHub(tab){hubTab=tab||hubTab;
 $("#hub-rail").innerHTML=HUB.map(([g,items])=>`<h4>${g}</h4>`+items.map(([id,n])=>
 `<button data-hub="${id}" class="${hubTab===id?"on":""}">${n}</button>`).join("")).join("");
 $$("#hub-rail [data-hub]").forEach(b=>b.onclick=()=>renderHub(b.dataset.hub));
 renderHubBody();}
function renderHubBody(){const el=$("#hub-body");if(!cur){el.innerHTML="";return;}
 const fn={camadas:hubCamadas,lado:hubLado,herois:hubHerois,editor:hubEditor,simular:hubSimular,
 comparar:hubComparar,coach:hubCoach,exportar:hubExportar}[hubTab];
 el.innerHTML=fn?fn():"";bindHub();updateStageCursor();}
function layerCount(name){if(name==="hg")return hgList().length;
 const all=[...(DATA.pontos[cur.name]?.pontos||[]),...(DATA.callouts[cur.name]?.pontos||[])];
 if(name==="routes")return(DATA.callouts[cur.name]?.rotas||[]).length;
 return all.filter(p=>layerOfTipo(p.tipo)===name).length;}
const LAYER_META={hg:["tri","#F99E1A"],kits:["plus","#48C78E"],spawns:["flag","#35A7D8"],
 objectives:["target","#E85D5D"],callouts:["chat","#A78BFA"],routes:["route","#35A7D8"],
 cover:["shield","#48C78E"],entries:["swap","#F99E1A"]};
function hubCamadas(){const onCount=LAYER_DEFS.filter(([id])=>layers[id]).length;
 return `<div class="layers-head"><div><h3>Camadas do mapa</h3>
 <p class="muted">Tudo já incluso, desligado por padrão. Ligue o olho do que quiser ver.</p></div>
 <span class="layers-on-count" title="Camadas ligadas">${onCount}/${LAYER_DEFS.length}</span></div>
 <div class="lay-seg" role="group" aria-label="Atalhos de camadas">
 <button id="lay-essencial">Essencial</button><button id="lay-tudo">Tudo</button><button id="lay-nada">Nada</button></div>
 <div class="layer-list">
 ${LAYER_DEFS.map(([id,n])=>{const c=layerCount(id),[icn,col]=LAYER_META[id]||["layers","#35A7D8"];
 return `<div class="layer-item ${layers[id]?"on":"off"} ${c?"":"empty"}" style="--lc:${col}">
 <span class="layer-ic">${ic(icn)}</span>
 <span class="layer-name" title="${esc(n)}">${esc(n)}</span>
 <span class="layer-count" title="${c?c+" item(ns) neste mapa":"Sem itens mapeados neste mapa"}">${c||"—"}</span>
 <button class="layer-eye" data-eye="${id}" ${c?"":"disabled"} aria-pressed="${!!layers[id]}"
  aria-label="${layers[id]?"Desligar":"Ligar"} camada ${esc(n)}" title="${c?(layers[id]?"Desligar":"Ligar")+" "+esc(n):"A mapear neste mapa"}">${ic(layers[id]?"eye":"eyeoff")}</button>
 </div>`;}).join("")}
 </div>
 <section id="info-box" class="detail-card"><h3>Detalhe</h3><p class="muted">Toque num high ground, kit ou callout.</p>
 ${hgAll().filter(h=>h.x==null).length?`<p class="muted">${hgAll().filter(h=>h.x==null).length} high ground(s) sem posição no mapa — aguarda captura (Scanner).</p>`:""}</section>`;}
function hubLado(){const pts=DATA.pontos[cur.name]?.pontos||[],co=DATA.callouts[cur.name]||{};
 const spawns=pts.filter(p=>layerOfTipo(p.tipo)==="spawns");
 return `<h3>Lado e etapa</h3>
 <div class="chips"><button data-side="ataque" class="${side==="ataque"?"on":""}">Ataque</button>
 <button data-side="defesa" class="${side==="defesa"?"on":""}">Defesa</button></div>
 <p class="muted">Etapa atual: ${stages[stageIdx]?.name||"— (crie etapas no Simular)"}</p>
 <h3>Spawns por parte</h3><div class="chips" id="spawn-filter">
 ${[["todos","Todos"],["ataque","Ataque"],["defesa","Defesa"],["inicial","Inicial/A"],["intermediario","Intermediário/B"],["final","Final/C"]]
 .map(([v,n])=>`<button data-spawn="${v}" class="${spawnFilter===v?"on":""}">${n}</button>`).join("")}</div>
 <p class="muted">${spawns.length} spawn(s) mapeado(s) neste mapa. Escolher um filtro liga a camada Spawns.</p>
 <h3>Comparar versões</h3><div class="chips"><button id="cmp-overlay">Overlay High × Annotated</button>
 <button id="cmp-off">Desligar</button></div>
 <label>Transparência da sobreposição <input type="range" id="cmp-range" min="0" max="100" value="50"></label>
 <section><h3>Ficha do mapa</h3><p class="muted">${esc(cur.name)} · ${cur.mode} · ${sealOf(cur)}<br>
 Kits/spawns/objetivos: ${pts.length} pontos · Callouts: ${(co.pontos||[]).length} · Rotas: ${(co.rotas||[]).length}<br>
 High grounds: ${hgAll().length} (${hgList().length} com posição${hgAll().length-hgList().length?", "+(hgAll().length-hgList().length)+" aguardando captura":""})</p>
 ${hgAll().filter(h=>h.x==null).map(h=>`<p class="muted">▲ ${esc(h.nome||h.id)} — sem posição, aguarda captura.</p>`).join("")}</section>
 ${typeof pointPlanHtml==="function"?pointPlanHtml(cur,side):""}`;}
function formatSelect(id){return `<label>Formato</label><select id="${id}">${Object.entries(FORMATS).map(([k,f])=>
 `<option value="${k}" ${format===k?"selected":""}>${f.label}</option>`).join("")}</select>`;}
function teamCounts(){const c={Tank:0,Damage:0,Support:0};
 pins.filter(p=>p.team==="ally").forEach(p=>{const h=heroByKey(p.hero);if(h)c[h.role_official]++;});return c;}
function canAddPin(hero,tm){if(tm==="enemy")return pins.filter(p=>p.team==="enemy").length<FORMATS[format].total;
 const c=teamCounts();return c[hero.role_official]<FORMATS[format].limits[hero.role_official]&&
 pins.filter(p=>p.team==="ally").length<FORMATS[format].total;}
function hubHerois(){const c=teamCounts(),f=FORMATS[format];
 return `<h3>Heróis</h3>${formatSelect("fmt-sel")}
 <p class="muted mode-note"><b>${FORMATS[format].label}</b> — ${esc(modeRulesText())}</p>
 <p class="muted">Aliados: Tank ${c.Tank}/${f.limits.Tank} · Dano ${c.Damage}/${f.limits.Damage} · Suporte ${c.Support}/${f.limits.Support}</p>
 <div class="chips"><button data-team="ally" class="${team==="ally"?"on":""}">Aliado</button>
 <button data-team="enemy" class="${team==="enemy"?"on":""}">Inimigo</button></div>
 <input id="pal-search" type="search" placeholder="Buscar herói…">
 <div class="chips" id="pal-roles">${["","Tank","Damage","Support"].map(r=>`<button data-palrole="${r}" class="${palFilter.role===r?"on":""}">${r||"Todos"}</button>`).join("")}</div>
 <select id="pal-sub"><option value="">Sub-role: todas</option>${[...new Set(DATA.herois.heroes.map(h=>h.sub_role).filter(Boolean))].map(s=>`<option ${palFilter.sub===s?"selected":""}>${esc(s)}</option>`).join("")}</select>
 <label>Parâmetro <select id="pal-param">${[["mobilidade","Mobilidade"],["dificuldade","Dificuldade"],["dano","Dano"],["cura","Cura"],["utilidade","Utilidade"],["sobrevivencia","Sobrevivência"],["alcance","Alcance"],["exigencia_mira","Mira"],["impacto_ult","Ult"]].map(([k,n])=>`<option value="${k}" ${palFilter.param===k?"selected":""}>${n}</option>`).join("")}</select></label>
 <label>Mínimo (bolinhas) <select id="pal-min">${[0,1,2,3,4,5].map(v=>`<option value="${v}" ${palFilter.min===v?"selected":""}>${v||"—"}</option>`).join("")}</select></label>
 <div class="palette" id="palette">${paletteHtml("")}</div>
 <p class="muted">Toque no herói e depois no mapa. Arraste pins; clique num pin para editar nome/ult.</p>
 <div id="pin-editor">${selPin!=null&&pins[selPin]?pinEditorHtml():""}</div>
 <button id="clear-pins">Limpar pins</button>`;}
let palFilter={role:"",sub:"",param:"mobilidade",min:0};
function paletteHtml(q){return DATA.herois.heroes.filter(h=>(!q||slug(h.name).includes(slug(q)))&&
 (!palFilter.role||h.role_official===palFilter.role)&&(!palFilter.sub||h.sub_role===palFilter.sub)&&
 (!palFilter.min||(h.parameters?.[palFilter.param]?.valor??0)>=palFilter.min))
 .map(h=>`<button data-hero="${h.key}" title="${esc(h.name)} · ${h.role_official} · ${esc(poolText(h))} (${FORMATS[format].label})" class="${selHero===h.key?"sel":""}"><img src="${heroImg(h)}" alt="${esc(h.name)}"></button>`).join("");}
function pinEditorHtml(){const p=pins[selPin],h=heroByKey(p.hero);
 return `<section><h3>${esc(h?.name||p.hero)}</h3>
 ${h?`<p class="muted mode-note"><b>${FORMATS[format].label}</b> — ${esc(poolText(h))}</p>`:""}
 <input id="pin-name" placeholder="Nome do jogador" value="${esc(p.name||"")}">
 <label><input type="checkbox" id="pin-ult" ${p.ult?"checked":""} style="width:auto"> Ultimate disponível</label>
 <input id="pin-note" placeholder="Objetivo/observação" value="${esc(p.note||"")}">
 <label>Cor do pin <input type="color" id="pin-color" value="${p.color||(p.team==="enemy"?"#d94a4a":"#35b8d8")}"></label>
 <label>Opacidade <input type="range" id="pin-opacity" min="20" max="100" value="${(p.opacity??1)*100}"></label>
 <label>Tamanho <input type="range" id="pin-size" min="28" max="72" value="${p.size||44}"></label>
 <button id="pin-del">Excluir pin</button></section>`;}
const TOOLS=[["move","Mover"],["select","Selecionar"],["pen","Caneta"],["pencil","Lápis"],["marker","Marcador"],
["eraser","Borracha"],["line","Linha"],["arrow","Seta"],["curved","Seta curva"],["rect","Retângulo"],
["circle","Círculo"],["polygon","Polígono"],["text","Texto"],["number","Numeração"],["route","Rota"]];
// Ícones SVG inline (traço currentColor) — cada ferramenta/ação do Editor.
const ICONS={
move:'<path d="M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3M3 12l3 3M21 12l-3-3m3 3-3 3"/>',
select:'<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="4 3"/><path d="m14 14 6 6M14 20v-6h6"/>',
pen:'<path d="m14 5 5 5L8 21H3v-5L14 5z"/><path d="m12 7 5 5"/>',
pencil:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z"/><path d="m14.5 6.5 3 3"/>',
marker:'<path d="m13 4 7 7-8 8H5v-7l8-8z"/><path d="m11 6 7 7M3 21h18"/>',
eraser:'<path d="m7 20-3.5-3.5a2 2 0 0 1 0-2.8L13 4.2a2 2 0 0 1 2.8 0l3.5 3.5a2 2 0 0 1 0 2.8L12 18"/><path d="M7 20h13M9 18l-2 2"/>',
line:'<path d="M5 19 19 5"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="5" r="1.6"/>',
arrow:'<path d="M4 20 19 5M10 5h9v9"/>',
curved:'<path d="M4 20C4 10 10 5 19 5M13 3l6 2-2 6"/>',
rect:'<rect x="4" y="6" width="16" height="12" rx="1"/>',
circle:'<circle cx="12" cy="12" r="8"/>',
polygon:'<path d="M12 3l8 6-3 10H7L4 9l8-6z"/>',
text:'<path d="M5 5h14M12 5v14M9 19h6"/>',
number:'<circle cx="12" cy="12" r="9"/><path d="M10 8.5h2.5V16M10 16h4"/>',
route:'<circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="5" r="2.2"/><path d="M7 19h7a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8" stroke-dasharray="3.5 3"/>',
undo:'<path d="M8 5 4 9l4 4"/><path d="M4 9h9a6 6 0 0 1 0 12h-3"/>',
redo:'<path d="m16 5 4 4-4 4"/><path d="M20 9h-9a6 6 0 0 0 0 12h3"/>',
dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
group:'<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><path d="M13 7h6a2 2 0 0 1 2 2v2M11 17H5a2 2 0 0 1-2-2v-2"/>',
ungroup:'<rect x="3" y="3" width="8" height="8" rx="1" stroke-dasharray="3 2"/><rect x="13" y="13" width="8" height="8" rx="1" stroke-dasharray="3 2"/><path d="m16 4 4 4M20 4l-4 4"/>',
lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.4"/>',
hide:'<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="3"/><path d="m4 4 16 16"/>',
del:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
grid:'<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/>',
guides:'<path d="M12 3v18M3 12h18" stroke-dasharray="4 3"/><circle cx="12" cy="12" r="2.4"/>',
snap:'<path d="M6 3v7a6 6 0 0 0 12 0V3"/><path d="M6 3h4v5H6zM14 3h4v5h-4z"/>'};
const icon=(id,label)=>`<svg class="tool-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id]||""}</svg><span class="sr-only">${label}</span>`;
const iconBtn=(attrs,id,label,cls="")=>`<button ${attrs} class="icon-btn ${cls}" title="${label}" aria-label="${label}">${icon(id,label)}</button>`;
function hubEditor(){const curTool=TOOLS.find(([id])=>id===tool)?.[1]||tool;
 return `<h3>Editor</h3><div class="tool-grid" id="tools" role="toolbar" aria-label="Ferramentas de desenho">
 ${TOOLS.map(([id,n])=>iconBtn(`data-tool="${id}" aria-pressed="${tool===id}"`,id,n,tool===id?"on":"")).join("")}</div>
 <p class="muted tool-current">Ferramenta: <b>${esc(curTool)}</b></p>
 <label>Cor <input type="color" id="d-color" value="${drawStyle.color}"></label>
 <label>Espessura <input type="range" id="d-width" min="1" max="14" value="${drawStyle.width}"></label>
 <label>Opacidade <input type="range" id="d-opacity" min="10" max="100" value="${drawStyle.opacity*100}"></label>
 <label><input type="checkbox" id="d-fill" ${drawStyle.fill?"checked":""} style="width:auto"> Preenchimento</label>
 <label>Tipo de rota</label><select id="d-route">${["principal","alternativa","flanco","retirada","rotação","avanço","defesa","recuo","retake"]
 .map(t=>`<option ${drawStyle.routeType===t?"selected":""}>${t}</option>`).join("")}</select>
 <div class="tool-grid actions" role="toolbar" aria-label="Ações do editor">
 ${iconBtn('id="undo"',"undo","Desfazer")}${iconBtn('id="redo"',"redo","Refazer")}
 ${iconBtn('id="d-dup"',"dup","Duplicar")}${iconBtn('id="d-group"',"group","Agrupar")}
 ${iconBtn('id="d-ungroup"',"ungroup","Desagrupar")}${iconBtn('id="d-lock"',"lock","Bloquear")}
 ${iconBtn('id="d-hide"',"hide","Ocultar")}${iconBtn('id="d-del"',"del","Excluir")}
 ${iconBtn(`id="d-grid" aria-pressed="${editorOpts.grid}"`,"grid","Grade",editorOpts.grid?"on":"")}
 ${iconBtn(`id="d-guides" aria-pressed="${editorOpts.guides}"`,"guides","Guias",editorOpts.guides?"on":"")}
 ${iconBtn(`id="d-snap" aria-pressed="${editorOpts.snap}"`,"snap","Snap (encaixar)",editorOpts.snap?"on":"")}</div>
 <p class="muted">Selecionar: arraste uma caixa. Atalhos: Ctrl+Z, Ctrl+Shift+Z, Ctrl+C/V, Delete, Esc, 1–3 submapa.</p>
 <section id="info-box"><h3>Detalhe</h3><p class="muted">${selected.size} desenho(s) selecionado(s).</p></section>`;}
function hubSimular(){return `<h3>Simulador</h3>
 <div class="chips"><button id="st-add">+ Etapa (captura pins/desenhos)</button></div>
 <div id="stage-list">${stages.map((s,i)=>`<div class="layer-row ${i===stageIdx?"":"off"}">
 <button data-stage="${i}">${i+1}. ${esc(s.name)}</button><small class="muted">${s.time||0}s</small>
 <button data-stage-up="${i}">↑</button><button data-stage-down="${i}">↓</button><button data-stage-dup="${i}">⧉</button><button data-stage-del="${i}">✕</button></div>`).join("")||'<p class="muted">Nenhuma etapa. Monte a formação e capture.</p>'}</div>
 <label>Nome da etapa <input id="st-name" placeholder="Ex.: Setup ponto A"></label>
 <label>Tempo (s) <input id="st-time" type="number" value="${stages.length*10}" min="0"></label>
 <button id="ult-add">+ Marcador de ultimate (pin selecionado)</button>
 <p class="muted">A timeline aparece sob o mapa: play anima os pins entre keyframes.</p>`;}
function hubComparar(){return `<h3>Comparar composições</h3>${formatSelect("fmt-sel2")}
 <div id="comp-builder">${compBuilderHtml()}</div>`;}
function hubCoach(){return `<h3>Coach IA</h3>
 <label>Modo</label><select id="coach-mode">${["iniciante","intermediário","avançado","competitivo","Tank","Damage","Support","mapas","composições"]
 .map(m=>`<option>${m}</option>`).join("")}</select>
 <label>Pergunta guiada</label><select id="coach-q"><option value="">Análise completa</option>
 <option value="exposto">Meu suporte está exposto?</option><option value="flanco">Estamos permitindo um flanco?</option>
 <option value="hg">Quem controla os high grounds?</option><option value="rota">Existe rota melhor?</option>
 <option value="ult">Como está a economia de ults?</option></select>
 <button id="coach-run" class="primary">Analisar formação</button>
 <div id="coach-out" class="report"><p class="muted">Monte pins aliados/inimigos e analise. Regras geométricas sobre os dados integrados — sem estatística inventada.</p></div>`;}
function hubExportar(){return `<h3>Exportar</h3>
 <input id="strat-name" placeholder="Nome da estratégia">
 <button id="save-strat" class="primary">Salvar no servidor</button>
 <div class="chips"><button id="exp-png">PNG</button><button id="exp-pdf">PDF</button>
 <button id="exp-gif">GIF da simulação</button><button id="exp-json">JSON</button><button id="exp-card">Card PNG</button></div>
 <label class="file-btn">Importar JSON<input type="file" id="imp-json" accept=".json" hidden></label>
 <p id="save-msg" class="msg"></p>`;}
function bindHub(){
 $$("[data-eye]").forEach(b=>b.onclick=()=>toggleLayer(b.dataset.eye));
 const ess=$("#lay-essencial");if(ess)ess.onclick=()=>{["hg","kits","spawns","objectives"].forEach(l=>layers[l]=true);syncQuick();renderOverlay();renderHubBody();};
 const tudo=$("#lay-tudo");if(tudo)tudo.onclick=()=>{LAYER_DEFS.forEach(([l])=>layers[l]=true);syncQuick();renderOverlay();renderHubBody();};
 const nada=$("#lay-nada");if(nada)nada.onclick=()=>{LAYER_DEFS.forEach(([l])=>layers[l]=false);syncQuick();renderOverlay();renderHubBody();};
 $$("[data-side]").forEach(b=>b.onclick=()=>{side=b.dataset.side;spawnFilter=side;layers.spawns=true;syncQuick();renderOverlay();renderHubBody();});
 $$("[data-spawn]").forEach(b=>b.onclick=()=>{spawnFilter=b.dataset.spawn;layers.spawns=true;syncQuick();renderOverlay();renderHubBody();});
 const cmp=$("#cmp-overlay");if(cmp)cmp.onclick=()=>toggleCompare(true);
 const cmpo=$("#cmp-off");if(cmpo)cmpo.onclick=()=>toggleCompare(false);
 const cmpr=$("#cmp-range");if(cmpr)cmpr.oninput=()=>{const o=$("#map-img2");if(o)o.style.opacity=cmpr.value/100;};
 $$("[data-team]").forEach(b=>b.onclick=()=>{team=b.dataset.team;renderHubBody();});
 const fmt=$("#fmt-sel")||$("#fmt-sel2");
 if(fmt)fmt.onchange=()=>{format=fmt.value;syncQuick();renderHubBody();};
 const ps=$("#pal-search");const refreshPal=()=>{const p=$("#palette");if(p){p.innerHTML=paletteHtml(ps?.value||"");bindPalette();}};
 if(ps)ps.oninput=refreshPal;
 $$("[data-palrole]").forEach(b=>b.onclick=()=>{palFilter.role=b.dataset.palrole;renderHubBody();});
 const psub=$("#pal-sub");if(psub)psub.onchange=()=>{palFilter.sub=psub.value;refreshPal();};
 const ppar=$("#pal-param");if(ppar)ppar.onchange=()=>{palFilter.param=ppar.value;refreshPal();};
 const pmin=$("#pal-min");if(pmin)pmin.onchange=()=>{palFilter.min=+pmin.value;refreshPal();};
 bindPalette();
 const cp=$("#clear-pins");if(cp)cp.onclick=()=>{pushUndo();pins=[];selPin=null;renderPins();renderHubBody();};
 const pn=$("#pin-name");if(pn)pn.oninput=()=>{pins[selPin].name=pn.value;renderPins();};
 const pu=$("#pin-ult");if(pu)pu.onchange=()=>{pins[selPin].ult=pu.checked;renderPins();};
 const pnote=$("#pin-note");if(pnote)pnote.oninput=()=>{pins[selPin].note=pnote.value;};
 const pc=$("#pin-color");if(pc)pc.oninput=()=>{pins[selPin].color=pc.value;renderPins();};
 const po=$("#pin-opacity");if(po)po.oninput=()=>{pins[selPin].opacity=po.value/100;renderPins();};
 const pz=$("#pin-size");if(pz)pz.oninput=()=>{pins[selPin].size=+pz.value;renderPins();};
 const pd=$("#pin-del");if(pd)pd.onclick=()=>{pushUndo();pins.splice(selPin,1);selPin=null;renderPins();renderHubBody();};
 $$("#tools [data-tool]").forEach(b=>b.onclick=()=>{tool=b.dataset.tool;renderHubBody();});
 const dc=$("#d-color");if(dc)dc.oninput=()=>{drawStyle.color=dc.value;applyStyleSel();};
 const dw=$("#d-width");if(dw)dw.oninput=()=>{drawStyle.width=+dw.value;applyStyleSel();};
 const dop=$("#d-opacity");if(dop)dop.oninput=()=>{drawStyle.opacity=dop.value/100;applyStyleSel();};
 const df=$("#d-fill");if(df)df.onchange=()=>{drawStyle.fill=df.checked;applyStyleSel();};
 const dr=$("#d-route");if(dr)dr.onchange=()=>drawStyle.routeType=dr.value;
 ["grid","guides","snap"].forEach(k=>{const b=$("#d-"+k);if(b)b.onclick=()=>{editorOpts[k]=!editorOpts[k];renderOverlay();renderHubBody();};});
 const ug=$("#d-ungroup");if(ug)ug.onclick=()=>{selected.forEach(i=>delete drawings[i].group);info("Desagrupado",[selected.size+" desenho(s)."]);};
 const un=$("#undo");if(un)un.onclick=undo;const re=$("#redo");if(re)re.onclick=redo;
 const dup=$("#d-dup");if(dup)dup.onclick=()=>{pushUndo();const news=[...selected].map(i=>JSON.parse(JSON.stringify(drawings[i])));
  news.forEach(d=>{d.pts=d.pts.map(p=>({x:Math.min(1,p.x+.02),y:Math.min(1,p.y+.02)}));drawings.push(d);});renderOverlay();};
 const grp=$("#d-group");if(grp)grp.onclick=()=>{const g="g"+Date.now();selected.forEach(i=>drawings[i].group=g);info("Agrupado",[selected.size+" desenhos no grupo."]);};
 const lock=$("#d-lock");if(lock)lock.onclick=()=>{selected.forEach(i=>drawings[i].locked=!drawings[i].locked);renderOverlay();};
 const hide=$("#d-hide");if(hide)hide.onclick=()=>{selected.forEach(i=>drawings[i].hidden=!drawings[i].hidden);renderOverlay();};
 const del=$("#d-del");if(del)del.onclick=()=>{pushUndo();drawings=drawings.filter((d,i)=>!selected.has(i)||d.locked);selected.clear();renderOverlay();renderHubBody();};
 const sa=$("#st-add");if(sa)sa.onclick=addStage;
 $$("[data-stage]").forEach(b=>b.onclick=()=>gotoStage(+b.dataset.stage));
 $$("[data-stage-del]").forEach(b=>b.onclick=()=>{stages.splice(+b.dataset.stageDel,1);renderHubBody();renderTimeline();});
 const moveStage=(i,d)=>{const j=i+d;if(j<0||j>=stages.length)return;[stages[i],stages[j]]=[stages[j],stages[i]];
  const t=stages[i].time;stages[i].time=stages[j].time;stages[j].time=t;stageIdx=j;renderHubBody();renderTimeline();};
 $$("[data-stage-up]").forEach(b=>b.onclick=()=>moveStage(+b.dataset.stageUp,-1));
 $$("[data-stage-down]").forEach(b=>b.onclick=()=>moveStage(+b.dataset.stageDown,1));
 $$("[data-stage-dup]").forEach(b=>b.onclick=()=>{const s=JSON.parse(JSON.stringify(stages[+b.dataset.stageDup]));
  s.name+=" (cópia)";s.time+=5;stages.push(s);stages.sort((a,b2)=>a.time-b2.time);renderHubBody();renderTimeline();});
 const ua=$("#ult-add");if(ua)ua.onclick=()=>{if(selPin==null||!pins[selPin])return alert("Selecione um pin primeiro.");
  const p=pins[selPin];ultMarkers.push({hero:p.hero,x:p.x,y:p.y,time:stages[stageIdx]?.time||0});
  renderTimeline();alert("Marcador de ultimate registrado.");};
 const cr=$("#coach-run");if(cr)cr.onclick=runCoach;
 const sv=$("#save-strat");if(sv)sv.onclick=saveStrategy;
 const ep=$("#exp-png");if(ep)ep.onclick=()=>exportPNG();
 const epdf=$("#exp-pdf");if(epdf)epdf.onclick=exportPDF;
 const eg=$("#exp-gif");if(eg)eg.onclick=exportGIF;
 const ej=$("#exp-json");if(ej)ej.onclick=exportJSON;
 const ec=$("#exp-card");if(ec)ec.onclick=()=>{if(typeof shareCompCard!=="function")return;
  shareCompCard({title:"Estratégia · "+cur.name,map:cur.name,
   ally:pins.filter(p=>p.team!=="enemy").map(p=>p.hero),
   enemy:pins.filter(p=>p.team==="enemy").map(p=>p.hero),
   notes:["Lado: "+side+" · formato "+FORMATS[format].label,
    "Pins e camadas completos ficam no Board; este card é o resumo para compartilhar."]});};
 const ij=$("#imp-json");if(ij)ij.onchange=importJSON;
 bindCompBuilder();
}
function bindPalette(){$$("#palette [data-hero]").forEach(b=>b.onclick=()=>{selHero=b.dataset.hero;bindPaletteRefresh();updateStageCursor();});}
function bindPaletteRefresh(){$$("#palette [data-hero]").forEach(b=>b.classList.toggle("sel",b.dataset.hero===selHero));}
function applyStyleSel(){if(!selected.size)return;pushUndo();
 selected.forEach(i=>{Object.assign(drawings[i],{color:drawStyle.color,width:drawStyle.width,opacity:drawStyle.opacity,fill:drawStyle.fill});});
 renderOverlay();}
function pushUndo(){undoStack.push(JSON.stringify({pins,drawings}));if(undoStack.length>60)undoStack.shift();redoStack=[];}
function undo(){if(!undoStack.length)return;redoStack.push(JSON.stringify({pins,drawings}));
 const s=JSON.parse(undoStack.pop());pins=s.pins;drawings=s.drawings;renderPins();renderOverlay();}
function redo(){if(!redoStack.length)return;undoStack.push(JSON.stringify({pins,drawings}));
 const s=JSON.parse(redoStack.pop());pins=s.pins;drawings=s.drawings;renderPins();renderOverlay();}
document.addEventListener("keydown",e=>{if($("#view-board").hidden)return;
 if(e.key==="1"||e.key==="2"||e.key==="3"){if(SUBMAPS[cur?.name])setSubmap(+e.key-1);}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();e.shiftKey?redo():undo();}
 if(e.key==="Delete"&&selected.size){pushUndo();drawings=drawings.filter((d,i)=>!selected.has(i)||d.locked);selected.clear();renderOverlay();}
 if(e.key==="Escape"){selected.clear();selHero=null;renderOverlay();updateStageCursor();}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="c"&&selected.size)
  localStorage.setItem("otc-clip",JSON.stringify([...selected].map(i=>drawings[i])));
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="v"){try{pushUndo();
  JSON.parse(localStorage.getItem("otc-clip")||"[]").forEach(d=>drawings.push(d));renderOverlay();}catch{}}});

// ---------- Pins e desenho no palco ----------
function renderPins(){$("#pins").innerHTML=pins.map((p,i)=>{const h=heroByKey(p.hero);if(!h)return"";
 return `<div class="pin ${p.team==="enemy"?"enemy":""} ${selPin===i?"sel":""}" data-pin="${i}"
 style="left:${p.x*100}%;top:${p.y*100}%;width:calc(${(p.size||44)*pinScale}px*var(--pin-k,1));height:calc(${(p.size||44)*pinScale}px*var(--pin-k,1));margin:calc(${-(p.size||44)*pinScale/2}px*var(--pin-k,1));border-color:${p.color||(p.team==="enemy"?"#d94a4a":"#35b8d8")};opacity:${p.opacity??1}">
 <img src="${heroImg(h)}" alt="${esc(h.name)}">${p.ult?'<span class="ult">Q</span>':""}
 ${p.name?`<span class="pname">${esc(p.name)}</span>`:""}</div>`;}).join("");
 $$("#pins .pin").forEach(el=>{el.onpointerdown=ev=>{ev.stopPropagation();const i=+el.dataset.pin;selPin=i;
  if(hubTab!=="herois")renderHub("herois");else renderHubBody();
  const stage=$("#stage").getBoundingClientRect();pushUndo();
  const mv=e2=>{pins[i].x=Math.min(1,Math.max(0,(e2.clientX-stage.left)/stage.width));
   pins[i].y=Math.min(1,Math.max(0,(e2.clientY-stage.top)/stage.height));renderPins();};
  const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);};
  addEventListener("pointermove",mv);addEventListener("pointerup",up);renderPins();};});}
let drawingNow=null,numberSeq=1;
function stagePos(e){const r=$("#stage").getBoundingClientRect();
 let x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));
 if(editorOpts.snap){x=Math.round(x*50)/50;y=Math.round(y*50)/50;}return{x,y};}
let pendingPlace=null;
$("#stage").addEventListener("pointerdown",e=>{
 if(e.target.closest(".pin"))return;
 const pos=stagePos(e);
 if(selHero&&hubTab==="herois"&&!e.target.closest(".pt")){
  // Colocar herói é clique sem arrastar; arrastar continua sendo pan do mapa.
  pendingPlace={x:e.clientX,y:e.clientY};return;}
 if(e.target.closest(".pt"))return;
 if(hubTab!=="editor"||tool==="move")return; // fora do desenho: pan (abaixo)
 pushUndo();
 if(tool==="select"){drawingNow={kind:"__box",pts:[pos,pos]};return;}
 if(tool==="text"){const t=prompt("Texto:");if(t){drawings.push({kind:"text",pts:[pos],text:t,size:22,...drawStyle});renderOverlay();}return;}
 if(tool==="number"){drawings.push({kind:"number",pts:[pos],num:numberSeq++,...drawStyle});renderOverlay();return;}
 if(tool==="eraser"){drawingNow={kind:"__erase",pts:[pos]};eraseAt(pos);return;}
 const kind=tool==="route"?"route":tool;
 drawingNow={kind,pts:[pos],...drawStyle,name:tool==="route"?drawStyle.routeType:""};
 drawings.push(drawingNow);renderOverlay();});
$("#stage").addEventListener("pointermove",e=>{if(!drawingNow)return;const pos=stagePos(e);
 if(drawingNow.kind==="__erase"){eraseAt(pos);return;}
 if(["pen","pencil","marker","route"].includes(drawingNow.kind))drawingNow.pts.push(pos);
 else if(drawingNow.kind==="curved"){if(drawingNow.pts.length<3)drawingNow.pts.push(pos);else drawingNow.pts[2]=pos;}
 else if(drawingNow.kind==="polygon"){drawingNow.pts[drawingNow.pts.length-1]=pos;}
 else drawingNow.pts[1]=pos;
 renderOverlay();});
addEventListener("pointerup",()=>{if(!drawingNow)return;
 if(drawingNow.kind==="__box"){const[a,b]=drawingNow.pts;selected.clear();
  drawings.forEach((d,i)=>{if(d.pts?.some(p=>p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y)))selected.add(i);});
  renderOverlay();renderHubBody();}
 if(drawingNow.kind==="polygon"&&drawingNow.pts.length<3)drawings.pop();
 drawingNow=null;});
$("#stage").addEventListener("dblclick",e=>{if(tool==="polygon"&&drawingNow){drawingNow=null;renderOverlay();}});
// ---------- Pan (arrastar) e zoom (scroll/pinça) ----------
const panPointers=new Map();let panMoved=false,suppressClickAt=0,panStart=null;
function canPan(e){if(e.target.closest(".pin"))return false;
 if(e.pointerType==="mouse"&&e.button!==0&&e.button!==1)return false;
 if(hubTab==="editor"&&tool!=="move")return false; // desenho/seleção têm prioridade
 return true;}
const stageScroll=$("#stage-scroll");
stageScroll.addEventListener("pointerdown",e=>{if(!canPan(e))return;
 panPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(panPointers.size===1){panMoved=false;panStart={x:e.clientX,y:e.clientY};}
 stageScroll.setPointerCapture?.(e.pointerId);
 stageScroll.classList.add("panning");if(e.pointerType==="mouse")e.preventDefault();});
stageScroll.addEventListener("pointermove",e=>{const prev=panPointers.get(e.pointerId);if(!prev)return;
 const pts=[...panPointers.values()];
 if(panPointers.size===2){ // pinça: zoom no meio + pan pelo deslocamento do meio
  const other=pts.find(p=>p!==prev);
  const d0=Math.hypot(prev.x-other.x,prev.y-other.y),mx0=(prev.x+other.x)/2,my0=(prev.y+other.y)/2;
  panPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const d1=Math.hypot(e.clientX-other.x,e.clientY-other.y),mx1=(e.clientX+other.x)/2,my1=(e.clientY+other.y)/2;
  panX+=mx1-mx0;panY+=my1-my0;panMoved=true;clampPan();applyTransform();
  if(d0>0)zoomAt(mx1,my1,d1/d0);return;}
 const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
 panPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(panStart&&Math.hypot(e.clientX-panStart.x,e.clientY-panStart.y)>5)panMoved=true;
 if(!pendingPlace||panMoved){panX+=dx;panY+=dy;clampPan();applyTransform();}});
function endPan(e){if(!panPointers.has(e.pointerId))return;
 panPointers.delete(e.pointerId);
 if(!panPointers.size){stageScroll.classList.remove("panning");
  if(panMoved)suppressClickAt=Date.now();
  if(pendingPlace&&!panMoved&&selHero&&hubTab==="herois"){const h=heroByKey(selHero),pos=stagePos(e);
   if(!canAddPin(h,team))alert(`Limite do formato ${FORMATS[format].label} atingido para ${h.role_official}.`);
   else{pushUndo();pins.push({hero:selHero,team,x:pos.x,y:pos.y,ult:false});selPin=pins.length-1;
    renderPins();renderHubBody();}}
  pendingPlace=null;panMoved=false;}}
stageScroll.addEventListener("pointerup",endPan);
stageScroll.addEventListener("pointercancel",endPan);
stageScroll.addEventListener("click",e=>{ // clique logo após arrastar não abre marcador
 if(Date.now()-suppressClickAt<350){suppressClickAt=0;e.preventDefault();e.stopPropagation();}},true);
stageScroll.addEventListener("wheel",e=>{e.preventDefault();
 const unit=e.deltaMode===1?33:e.deltaMode===2?stageScroll.clientHeight:1;
 zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*unit*.0015));},{passive:false});
function updateStageCursor(){$("#stage").style.cursor=
 hubTab==="editor"&&tool!=="move"?"crosshair":
 selHero&&hubTab==="herois"?"copy":"grab";}
function eraseAt(pos){const before=drawings.length;
 drawings=drawings.filter(d=>d.locked||!d.pts?.some(p=>Math.hypot(p.x-pos.x,p.y-pos.y)<.03));
 if(drawings.length!==before)renderOverlay();}
// ---------- Simulador ----------
function addStage(){const name=$("#st-name")?.value||`Etapa ${stages.length+1}`;
 const time=+($("#st-time")?.value||stages.length*10);
 stages.push({name,time,pins:JSON.parse(JSON.stringify(pins)),drawings:JSON.parse(JSON.stringify(drawings))});
 stages.sort((a,b)=>a.time-b.time);stageIdx=stages.findIndex(s=>s.name===name);
 renderHubBody();renderTimeline();}
function gotoStage(i){if(!stages[i])return;stageIdx=i;
 pins=JSON.parse(JSON.stringify(stages[i].pins));drawings=JSON.parse(JSON.stringify(stages[i].drawings));
 renderPins();renderOverlay();renderHubBody();renderTimeline();}
let simTimer=null,simT=0,simSpeed=1;
function renderTimeline(){const el=$("#timeline");if(!stages.length){el.hidden=true;return;}el.hidden=false;
 const max=Math.max(...stages.map(s=>s.time),1);
 el.innerHTML=`<div class="chips"><button id="sim-play">Reproduzir</button><button id="sim-pause">Pausar</button>
 <button id="sim-restart">Reiniciar</button>${[.25,.5,1,2,4].map(s=>`<button data-speed="${s}" class="${simSpeed===s?"on":""}">${s}x</button>`).join("")}
 <span class="muted" id="sim-clock">${simT.toFixed(1)}s / ${max}s</span>
 ${ultMarkers.map(u=>`<span class="tag">Ult · ${esc(heroByKey(u.hero)?.name||u.hero)} · ${u.time}s</span>`).join("")}</div>
 <input type="range" id="sim-scrub" min="0" max="${max}" step="0.1" value="${simT}">
 <div class="chips">${stages.map((s,i)=>`<button data-tstage="${i}" class="${i===stageIdx?"on":""}">◆ ${esc(s.name)} ${s.time}s</button>`).join("")}</div>`;
 $("#sim-scrub").oninput=e=>{simT=+e.target.value;applySimTime();};
 $$("#timeline [data-speed]").forEach(b=>b.onclick=()=>{simSpeed=+b.dataset.speed;renderTimeline();});
 $$("#timeline [data-tstage]").forEach(b=>b.onclick=()=>gotoStage(+b.dataset.tstage));
 $("#sim-play").onclick=()=>{clearInterval(simTimer);let last=performance.now();
  simTimer=setInterval(()=>{const now=performance.now();simT+=(now-last)/1000*simSpeed;last=now;
   if(simT>=max){simT=max;clearInterval(simTimer);}applySimTime();},50);};
 $("#sim-pause").onclick=()=>clearInterval(simTimer);
 $("#sim-restart").onclick=()=>{simT=0;applySimTime();};}
function applySimTime(){if(!stages.length)return;const clock=$("#sim-clock");
 const max=Math.max(...stages.map(s=>s.time),1);if(clock)clock.textContent=`${simT.toFixed(1)}s / ${max}s`;
 const scrub=$("#sim-scrub");if(scrub)scrub.value=simT;
 let a=stages[0],b=stages[stages.length-1];
 for(let i=0;i<stages.length-1;i++)if(simT>=stages[i].time&&simT<=stages[i+1].time){a=stages[i];b=stages[i+1];break;}
 if(simT<=stages[0].time){a=b=stages[0];}if(simT>=b.time)a=b;
 const f=a===b?0:(simT-a.time)/Math.max(1,b.time-a.time);
 pins=a.pins.map((p,i)=>{const q=b.pins[i]||p;return{...p,x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f};});
 drawings=JSON.parse(JSON.stringify((f<.5?a:b).drawings));renderPins();renderOverlay();}

// ---------- Coach IA (regras geométricas) ----------
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function nearest(p,list){let best=null,bd=9;list.forEach(q=>{const d=dist(p,q);if(d<bd){bd=d;best=q;}});return{best,d:bd};}
function coachAnalyze(mode,question){
 const allies=pins.filter(p=>p.team==="ally"),enemies=pins.filter(p=>p.team==="enemy");
 const kits=(DATA.pontos[cur.name]?.pontos||[]).filter(p=>p.tipo.startsWith("kit")&&p.x!=null);
 const covers=(DATA.callouts[cur.name]?.pontos||[]).filter(p=>p.tipo==="cobertura");
 const objs=(DATA.pontos[cur.name]?.pontos||[]).filter(p=>layerOfTipo(p.tipo)==="objectives"&&p.x!=null);
 const routes=DATA.callouts[cur.name]?.rotas||[];
 const pos=[],prob=[],vuln=[],rec=[],alt=[];coachMarkers=[];
 const name=p=>heroByKey(p.hero)?.name||p.hero;
 const tanks=allies.filter(p=>heroByKey(p.hero)?.role_official==="Tank");
 const sups=allies.filter(p=>heroByKey(p.hero)?.role_official==="Support");
 allies.forEach(p=>{const h=heroByKey(p.hero);if(!h)return;
  const nk=nearest(p,kits),nc=nearest(p,covers),nh=nearest(p,hgList());
  if(nk.d<.12)pos.push(`${name(p)} perto de kit médico (${nk.best.rotulo||"kit"}).`);
  else if(h.role_official!=="Support"){prob.push(`${name(p)} longe de kit médico (distância ${(nk.d*100).toFixed(0)}% do mapa).`);
   coachMarkers.push({x:p.x,y:p.y,label:name(p)+" sem kit"});}
  if(nc.d<.08)pos.push(`${name(p)} com cobertura próxima.`);
  if(nh.d<.06)pos.push(`${name(p)} controlando high ground: ${nh.best.nome}.`);
  if(h.role_official==="Support"&&tanks.length){const nt=nearest(p,tanks);
   if(nt.d>.28){vuln.push(`${name(p)} isolado do tank (${(nt.d*100).toFixed(0)}% do mapa) — risco de dive.`);
    rec.push(`Aproxime ${name(p)} do tank ou garanta rota de recuo com cobertura.`);
    coachMarkers.push({x:p.x,y:p.y,label:name(p)+" exposto"});}
   else pos.push(`${name(p)} em distância segura do tank.`);}});
 enemies.forEach(e=>{const nh=nearest(e,hgList());
  if(nh.d<.06){vuln.push(`Inimigo ${name(e)} no high ground ${nh.best.nome}.`);
   rec.push(`Conteste ${nh.best.nome} ou jogue fora da linha de visão dele.`);
   coachMarkers.push({x:e.x,y:e.y,label:"HG inimigo"});}
  sups.forEach(s=>{if(dist(e,s)<.15&&["Tracer","Genji","Sombra","Winston","Doomfist","Reaper"].includes(name(e))){
   vuln.push(`Dive provável de ${name(e)} sobre ${name(s)}.`);
   rec.push(`Guarde peel/cooldown defensivo para ${name(s)}.`);}});});
 routes.filter(r=>r.tipo.includes("flanco")).forEach(r=>{
  const nearAlly=r.pontos.some(pt=>allies.some(a=>dist(a,pt)<.1));
  if(!nearAlly&&enemies.length){vuln.push(`Rota de flanco sem vigilância: ${r.rotulo||"flanco"}.`);
   const mid=r.pontos[Math.floor(r.pontos.length/2)];
   coachMarkers.push({x:mid.x,y:mid.y,label:"flanco livre",color:"#9664d9"});
   rec.push("Posicione um DPS/suporte com visão da rota de flanco ou chame o timing dela.");}});
 if(allies.length>2){const cx=allies.reduce((s,p)=>s+p.x,0)/allies.length,cy=allies.reduce((s,p)=>s+p.y,0)/allies.length;
  const spread=allies.reduce((s,p)=>s+dist(p,{x:cx,y:cy}),0)/allies.length;
  if(spread<.05){prob.push("Time muito agrupado — vulnerável a ults em área.");rec.push("Espalhe em dois ângulos mantendo linha de visão do suporte.");}
  else if(spread>.3)prob.push("Time muito espalhado — difícil de sustentar e focar alvo.");
  else pos.push("Espaçamento do time saudável.");}
 if(objs.length&&allies.length){const no=nearest({x:allies[0].x,y:allies[0].y},objs);
  if(allies.every(p=>nearest(p,objs).d>.35))prob.push("Ninguém perto do objetivo/captura.");}
 const ultsA=allies.filter(p=>p.ult).length,ultsE=enemies.filter(p=>p.ult).length;
 if(ultsA>=3)pos.push(`${ultsA} ults aliadas disponíveis — vantagem de economia.`);
 if(ultsE>ultsA)vuln.push(`Inimigo com mais ults marcadas (${ultsE} × ${ultsA}).`);
 alt.push("Alternativa: troque o ângulo principal pela rota secundária e force o inimigo a reposicionar.");
 alt.push("Alternativa: jogue recuado no próximo choke e guarde ults para o retake.");
 let focus="";
 if(question==="exposto")focus=sups.length?vuln.filter(v=>v.includes("isolado")||v.includes("Dive")).join(" ")||"Suportes em distância segura do tank, sem dive óbvio.":"Sem suporte aliado no Board.";
 if(question==="flanco")focus=vuln.filter(v=>v.includes("flanco")).join(" ")||"Rotas de flanco vigiadas ou sem inimigo posicionado.";
 if(question==="hg")focus=[...pos,...vuln].filter(v=>v.includes("high ground")).join(" ")||"Nenhum pin sobre high ground mapeado.";
 if(question==="rota")focus=alt[0];
 if(question==="ult")focus=`Ults marcadas: aliados ${ultsA}, inimigos ${ultsE}.`;
 const conf=allies.length?Math.min(95,55+allies.length*6+(enemies.length?10:0)):30;
 return{mode,question,focus,pos,prob,vuln,rec,alt,conf,
  situation:`${cur.name} (${cur.mode}), lado ${side}, formato ${FORMATS[format].label}: ${allies.length} aliados e ${enemies.length} inimigos posicionados.`,
  justification:"Distâncias medidas sobre as coordenadas integradas de kits, coberturas, high grounds, rotas e objetivo.",
  unverified:"Posições de kits/callouts são aproximadas; cooldowns reais e comunicação não são observáveis no Board."};}
async function runCoach(){const mode=$("#coach-mode").value,q=$("#coach-q").value;
 const r=coachAnalyze(mode,q);renderOverlay();
 const li=a=>a.length?`<ul>${a.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"<p class='muted'>Nada a apontar.</p>";
 $("#coach-out").innerHTML=`<h4>1. Situação</h4><p>${esc(r.situation)}</p>
 ${r.focus?`<h4>Resposta</h4><p>${esc(r.focus)}</p>`:""}
 <h4>2. Pontos positivos</h4>${li(r.pos)}<h4>3. Problemas</h4>${li(r.prob)}
 <h4>4. Vulnerabilidades</h4>${li(r.vuln)}<h4>5. Recomendações</h4>${li(r.rec)}
 <h4>6. Alternativas</h4>${li(r.alt)}<h4>7. Justificativa</h4><p>${esc(r.justification)}</p>
 <h4>8. Confiança</h4><p>${r.conf}%</p><h4>9. Não verificado</h4><p>${esc(r.unverified)}</p>
 <button id="coach-save" class="primary">Salvar análise</button>
 <button id="coach-pdf">Relatório em PDF</button>`;
 $("#coach-save").onclick=async()=>{await api("/api/analyses","POST",{map:cur.name,mode,report:r,markers:coachMarkers});
  $("#coach-save").textContent="Análise salva ✓";};
 const pdfBtn=$("#coach-pdf");if(pdfBtn)pdfBtn.onclick=()=>window.coachPdf&&coachPdf(
  "Relatório do Coach — "+cur.name,
  ["Situação: "+r.situation,r.focus?"Resposta: "+r.focus:"","Pontos positivos:",
   ...r.pos.map(x=>"- "+x),"Problemas:",...r.prob.map(x=>"- "+x),
   "Vulnerabilidades:",...r.vuln.map(x=>"- "+x),"Recomendações:",
   ...r.rec.map(x=>"- "+x),"Alternativas:",...r.alt.map(x=>"- "+x),
   "Justificativa: "+r.justification,"Confiança: "+r.conf+"%",
   "Não verificado: "+r.unverified]);}
// ---------- Composições ----------
let compA=[],compB=[];
function compScore(comp){if(!comp.length)return null;const hs=comp.map(heroByKey).filter(Boolean);
 const avg=k=>{const vs=hs.map(h=>h.parameters?.[k]?.valor).filter(v=>v!=null);return vs.length?vs.reduce((a,b)=>a+b,0)/vs.length:0;};
 return{mobilidade:avg("mobilidade"),dano:avg("dano"),cura:avg("cura"),utilidade:avg("utilidade"),
 sobrevivencia:avg("sobrevivencia"),alcance:avg("alcance"),ult:avg("impacto_ult")};}
const COMP_CRITERIA=[["mobilidade","Mobilidade"],["dano","Dano"],["cura","Cura"],["utilidade","Utilidade"],["sobrevivencia","Sobrevivência"],["alcance","Alcance"],["ult","Impacto de ult"]];
function compPoolAgg(comp){const agg={vida:0,armadura:0,escudo:0,passiva:0,total:0,n:0};
 comp.filter(Boolean).forEach(k=>{const h=heroByKey(k),hp=h&&healthOf(h);if(!h||hp?.total==null)return;
  agg.vida+=hp.health||0;agg.armadura+=hp.armor||0;agg.escudo+=hp.shields||0;
  if(h.role_official==="Tank"&&isRoleQueue())agg.passiva+=150;agg.n++;});
 agg.total=agg.vida+agg.armadura+agg.escudo+agg.passiva;return agg;}
function compCardHtml(comp,sideId){
 const lim=FORMATS[format].limits,c={Tank:0,Damage:0,Support:0};
 comp.forEach(k=>{const h=heroByKey(k);if(h)c[h.role_official]++;});
 const over=Object.entries(c).some(([r,n])=>n>lim[r]);
 const agg=compPoolAgg(comp),seg=(v,cls,label)=>agg.total&&v?`<span class="pool-seg ${cls}" style="width:${(v/agg.total*100).toFixed(1)}%" title="${label}: ${v}"></span>`:"";
 const slots=Array.from({length:FORMATS[format].total},(_,i)=>{const h=heroByKey(comp[i]);
  return h?`<button type="button" class="comp-slot filled ${ROLE_CLASS[h.role_official]||""}" data-slot="${sideId}" data-i="${i}" title="Trocar ${esc(h.name)}">
   <img src="${heroImg(h)}" alt=""><span class="comp-slot-txt"><b>${esc(h.name)}</b>
   <small>${ROLE_PT[h.role_official]||h.role_official}${healthOf(h).total!=null?" · "+(healthOf(h).total+(h.role_official==="Tank"&&isRoleQueue()?150:0))+" pool":""}</small></span>
   <span class="comp-slot-swap" aria-hidden="true">⇄</span></button>`
  :`<button type="button" class="comp-slot empty" data-slot="${sideId}" data-i="${i}">
   <span class="comp-slot-plus" aria-hidden="true">+</span><span class="comp-slot-txt"><b>Slot vazio</b><small>Toque para escolher</small></span></button>`;}).join("");
 return `<section class="comp-card comp-${sideId.toLowerCase()}" aria-label="Composição ${sideId}">
  <header><span class="comp-badge">${sideId}</span><h4>Composição ${sideId}</h4>
  <span class="comp-count ${over?"over":"ok"}">${over?"Acima do limite":"Dentro do limite"}</span></header>
  <div class="comp-roles">${Object.entries(c).map(([r,n])=>
   `<span class="role-chip ${ROLE_CLASS[r]} ${n>lim[r]?"over":""}">${ROLE_PT[r]} <b>${n}/${lim[r]}</b></span>`).join("")}</div>
  <div class="comp-slots">${slots}</div>
  <div class="comp-pool"><div class="comp-pool-top"><span>Pool total</span><b>${agg.total||"—"}</b></div>
   <div class="pool-bar">${seg(agg.vida,"seg-vida","Vida")}${seg(agg.armadura,"seg-armadura","Armadura")}${seg(agg.escudo,"seg-escudo","Escudo")}${seg(agg.passiva,"seg-passiva","Passiva Tank")}</div>
   <div class="pool-legend"><span><i class="seg-vida"></i>Vida ${agg.vida}</span><span><i class="seg-armadura"></i>Armadura ${agg.armadura}</span><span><i class="seg-escudo"></i>Escudo ${agg.escudo}</span>${agg.passiva?`<span><i class="seg-passiva"></i>Passiva Tank ${agg.passiva}</span>`:""}</div></div>
  <button type="button" class="primary comp-save-btn" data-save-comp="${sideId}">Salvar composição ${sideId}</button></section>`;}
function compBuilderHtml(){
 const sa=compScore(compA),sb=compScore(compB);
 let winsA=0,winsB=0;
 const rows=(sa&&sb)?COMP_CRITERIA.map(([k,label])=>{const a=sa[k],b=sb[k];
  if(a>b+.05)winsA++;else if(b>a+.05)winsB++;
  return `<div class="crit-row"><span class="crit-val ${a>b+.05?"win":""}">${a.toFixed(1)}</span>
   <span class="crit-bar left"><i style="width:${a/5*100}%"></i></span>
   <span class="crit-label">${label}</span>
   <span class="crit-bar right"><i style="width:${b/5*100}%"></i></span>
   <span class="crit-val ${b>a+.05?"win":""}">${b.toFixed(1)}</span></div>`;}).join(""):"";
 const verdict=(sa&&sb)?(winsA===winsB?`Equilíbrio: ${winsA} × ${winsB} nos critérios`
  :`Composição ${winsA>winsB?"A":"B"} leva ${Math.max(winsA,winsB)} de ${COMP_CRITERIA.length} critérios`):"";
 return `<p class="muted comp-format-note"><b>${FORMATS[format].label}</b> — ${esc(modeRulesText())}</p>
 <div class="comp-versus">${compCardHtml(compA,"A")}<div class="comp-vs" aria-hidden="true">VS</div>${compCardHtml(compB,"B")}</div>
 ${rows?`<section class="comp-criteria"><header><span class="comp-badge">A</span><h4>Critérios comparados</h4><span class="comp-badge b">B</span></header>
  ${rows}<p class="comp-verdict">${verdict}</p>
  <p class="muted">Metodologia: média dos parâmetros 1–5 dos heróis (avaliação do Coach sobre dados oficiais). Não é win-rate.</p></section>`:""}
 ${typeof analysisHtml==="function"?analysisHtml(compA,"Avaliação ao vivo · Composição A"):""}
 ${typeof lastCompDiff!=="undefined"?lastCompDiff:""}
 <div class="arch-actions comp-share-actions">
  <button type="button" data-share-comp="A">Compartilhar card PNG · A</button>
  <button type="button" data-share-comp="B">Compartilhar card PNG · B</button></div>
 <span id="comp-msg" class="msg" role="status"></span>`;}
function openHeroPicker(sideId,idx){
 closeHeroPicker();
 const comp=sideId==="A"?compA:compB;
 const ov=document.createElement("div");ov.id="hero-picker";ov.className="picker-overlay";
 ov.innerHTML=`<div class="picker" role="dialog" aria-modal="true" aria-label="Escolher herói">
  <header><h4>Escolher herói · Composição ${sideId}</h4><button type="button" class="picker-close" aria-label="Fechar">×</button></header>
  <input type="search" class="picker-search" placeholder="Buscar herói…" aria-label="Buscar herói">
  <div class="chips picker-roles">${["","Tank","Damage","Support"].map(r=>
   `<button type="button" data-prole="${r}" class="${r===""?"on":""}">${r?ROLE_PT[r]:"Todos"}</button>`).join("")}</div>
  <div class="picker-grid"></div>
  <button type="button" class="picker-clear">Limpar slot</button></div>`;
 document.body.appendChild(ov);
 let role="",q="";
 const draw=()=>{const list=DATA.herois.heroes.filter(h=>(!role||h.role_official===role)&&h.name.toLowerCase().includes(q));
  ov.querySelector(".picker-grid").innerHTML=list.map(h=>`<button type="button" class="picker-hero ${comp.includes(h.key)?"in-comp":""} ${comp[idx]===h.key?"sel":""}" data-pick="${h.key}">
   <img src="${heroImg(h)}" alt="" loading="lazy"><b>${esc(h.name)}</b><small>${ROLE_PT[h.role_official]||h.role_official}</small></button>`).join("")
   ||`<p class="muted">Nenhum herói encontrado.</p>`;
  ov.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{setCompSlot(sideId,idx,b.dataset.pick);closeHeroPicker();});};
 ov.querySelector(".picker-search").oninput=e=>{q=e.target.value.trim().toLowerCase();draw();};
 ov.querySelectorAll("[data-prole]").forEach(b=>b.onclick=()=>{role=b.dataset.prole;
  ov.querySelectorAll("[data-prole]").forEach(x=>x.classList.toggle("on",x===b));draw();});
 ov.querySelector(".picker-close").onclick=closeHeroPicker;
 ov.querySelector(".picker-clear").onclick=()=>{setCompSlot(sideId,idx,undefined);closeHeroPicker();};
 ov.onclick=e=>{if(e.target===ov)closeHeroPicker();};
 draw();ov.querySelector(".picker-search").focus();}
function closeHeroPicker(){$("#hero-picker")?.remove();}
function setCompSlot(sideId,idx,key){
 const comp=sideId==="A"?compA:compB;const before=[...compA];
 comp[idx]=key||undefined;
 if(sideId==="A"&&typeof compDiffHtml==="function")lastCompDiff=compDiffHtml(before,compA);
 if(hubTab==="comparar")renderHubBody();const hr=$("#heroes-comp");if(hr)renderHeroesPage();}
function bindCompBuilder(){
 $$("[data-slot]").forEach(b=>b.onclick=()=>openHeroPicker(b.dataset.slot,+b.dataset.i));
 $$("[data-save-comp]").forEach(sv=>sv.onclick=async()=>{const comp=sv.dataset.saveComp==="A"?compA:compB;
  await api("/api/compositions","POST",{name:"Composição "+sv.dataset.saveComp+" "+FORMATS[format].label,format,heroes:comp.filter(Boolean),map:cur?.name||""});
  const m=$("#comp-msg");if(m)m.textContent="Salva ✓";});
 $$("[data-share-comp]").forEach(b=>b.onclick=()=>{if(typeof shareCompCard!=="function")return;
  const sideId=b.dataset.shareComp,ally=sideId==="A"?compA:compB,enemy=sideId==="A"?compB:compA;
  const an=typeof compAnalysis==="function"?compAnalysis(ally):null;
  shareCompCard({title:"Composição "+sideId,map:cur?.name||"",ally,enemy,
   notes:an?["Estilo predominante: "+ARCH[an.style].name,...(an.notes||[]).slice(0,2)]:[]});});}
// ---------- Estratégias e exportações ----------
function boardState(){return{pins,drawings,stages,ultMarkers,layers,format,side};}
async function saveStrategy(){const name=$("#strat-name").value||`Estratégia em ${cur.name}`;
 try{await api("/api/strategies","POST",{name,map:cur.name,state:boardState()});
  $("#save-msg").textContent="Estratégia salva na sua conta ✓";}
 catch(err){$("#save-msg").textContent=err.message;}}
async function loadStrategies(){let list,comps,an;
 try{[list,comps,an]=await Promise.all([api("/api/strategies"),api("/api/compositions"),api("/api/analyses")]);}
 catch{loginPrompt("#strat-list","Suas estratégias");
  $("#comp-list").innerHTML="";$("#analysis-list").innerHTML="";return;}
 $("#strat-list").innerHTML=list.map(s=>`<div class="strat"><b>${esc(s.name)}</b><span class="tag">${esc(s.map)}</span>
 <small class="muted">${new Date(s.createdAt).toLocaleString((window.OTC_I18N?.locale||"pt-BR"))}</small><span class="spacer"></span>
 <button data-open-strat="${s.id}">Abrir no Board</button><button data-card-strat="${s.id}">Card PNG</button><button data-del-strat="${s.id}">Excluir</button></div>`).join("")
 ||"<p class='muted'>Nenhuma estratégia salva.</p>";
 $$("[data-open-strat]").forEach(b=>b.onclick=async()=>{const s=await api("/api/strategies/"+b.dataset.openStrat);
  trackActivity("strategies",{name:s.name,sub:s.map});openBoard(CATALOG.find(m=>m.name===s.map)||CATALOG[0],s.state);});
 $$("[data-del-strat]").forEach(b=>b.onclick=async()=>{await api("/api/strategies/"+b.dataset.delStrat,"DELETE");loadStrategies();});
 $$("[data-del-comp]").forEach(b=>b.onclick=async()=>{await api("/api/compositions/"+b.dataset.delComp,"DELETE");loadStrategies();});
 $$("[data-open-analysis]").forEach(b=>b.onclick=()=>{const a=an.find(x=>x.id===b.dataset.openAnalysis);if(!a)return;
  openBoard(CATALOG.find(m=>m.name===a.map)||CATALOG[0]);coachMarkers=a.markers||[];renderHub("coach");renderOverlay();
  setTimeout(()=>{const out=$("#coach-out");if(out)out.innerHTML=`<h4>Análise salva · ${esc(a.mode)}</h4><p>${esc(a.report?.situation||"")}</p>
  <p>Confiança: ${a.report?.conf}%</p><ul>${[...(a.report?.prob||[]),...(a.report?.vuln||[])].map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;},200);});
 $("#comp-list").innerHTML=comps.map(c=>`<div class="strat"><b>${esc(c.name)}</b><span class="tag">${esc(c.format)}</span>
 <span>${(c.heroes||[]).map(k=>esc(heroByKey(k)?.name||k)).join(", ")}</span>
 <span class="spacer"></span><button data-card-comp="${c.id}">Card PNG</button><button data-del-comp="${c.id}">Excluir</button></div>`).join("")||"<p class='muted'>Nenhuma composição salva.</p>";
 $("#analysis-list").innerHTML=an.map(a=>`<div class="strat"><b>${esc(a.map)}</b><span class="tag">${esc(a.mode)}</span>
 <small class="muted">confiança ${a.report?.conf}% · ${new Date(a.createdAt).toLocaleString((window.OTC_I18N?.locale||"pt-BR"))}</small>
 <span class="spacer"></span><button data-open-analysis="${a.id}">Reabrir no Board</button></div>`).join("")
 ||"<p class='muted'>Nenhuma análise salva.</p>";
 $$("[data-card-strat]").forEach(b=>b.onclick=async()=>{if(typeof shareCompCard!=="function")return;
  const s=await api("/api/strategies/"+b.dataset.cardStrat),st=s.state||{};
  shareCompCard({title:s.name,map:s.map,
   ally:(st.pins||[]).filter(p=>p.team!=="enemy").map(p=>p.hero),
   enemy:(st.pins||[]).filter(p=>p.team==="enemy").map(p=>p.hero),
   notes:["Estratégia salva no servidor."]});});
 $$("[data-card-comp]").forEach(b=>b.onclick=()=>{if(typeof shareCompCard!=="function")return;
  const c=comps.find(x=>x.id===b.dataset.cardComp);if(!c)return;
  shareCompCard({title:c.name,map:c.map||"",ally:c.heroes||[],enemy:[],
   notes:["Composição salva · "+c.format]});});
 $$("[data-del-comp]").forEach(b=>b.onclick=async()=>{await api("/api/compositions/"+b.dataset.delComp,"DELETE");loadStrategies();});}
function download(name,blob){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
async function boardCanvas(scale=1){const img=$("#map-img");const c=document.createElement("canvas");
 c.width=img.naturalWidth*scale;c.height=img.naturalHeight*scale;const ctx=c.getContext("2d");
 ctx.drawImage(img,0,0,c.width,c.height);const X=x=>x*c.width,Y=y=>y*c.height;
 if(layers.hg)hgList().forEach(h=>{if(hgParts.size&&!hgParts.has(partOf(h)))return;
  if(h.poligono?.length>2){ctx.beginPath();h.poligono.forEach((p,i)=>i?ctx.lineTo(X(p.x),Y(p.y)):ctx.moveTo(X(p.x),Y(p.y)));
   ctx.closePath();ctx.fillStyle="rgba(245,166,35,.35)";ctx.fill();ctx.strokeStyle="#f5a623";ctx.stroke();}
  ctx.beginPath();ctx.arc(X(h.x),Y(h.y),14*scale,0,7);ctx.fillStyle="#f5a623";ctx.fill();});
 const drawLayerPts=(list)=>{(list||[]).forEach(p=>{const lay=layerOfTipo(p.tipo);
  if(!lay||!layers[lay]||p.x==null)return;const[ic,cor]=ICON[p.tipo]||["•","#fff"];
  ctx.beginPath();ctx.arc(X(p.x),Y(p.y),13*scale,0,7);ctx.fillStyle=cor;ctx.fill();
  ctx.fillStyle="#14100a";ctx.font=`bold ${15*scale}px sans-serif`;ctx.textAlign="center";
  ctx.fillText(ic,X(p.x),Y(p.y)+5*scale);
  if(p.tipo==="callout"){ctx.fillStyle="#fff";ctx.textAlign="left";ctx.font=`${15*scale}px sans-serif`;
   ctx.fillText(window.OTC_I18N?.t(p.rotulo||"")||p.rotulo||"",X(p.x)+16*scale,Y(p.y));}});};
 drawLayerPts(DATA.pontos[cur.name]?.pontos);drawLayerPts(DATA.callouts[cur.name]?.pontos);
 if(layers.routes)(DATA.callouts[cur.name]?.rotas||[]).forEach(r=>{ctx.beginPath();
  r.pontos.forEach((p,i)=>i?ctx.lineTo(X(p.x),Y(p.y)):ctx.moveTo(X(p.x),Y(p.y)));
  ctx.strokeStyle=r.tipo.includes("ataque")?"#35b8d8":r.tipo.includes("defesa")?"#d94a4a":"#9664d9";
  ctx.lineWidth=4*scale;ctx.setLineDash([10*scale,6*scale]);ctx.stroke();ctx.setLineDash([]);});
 drawings.forEach(d=>{if(d.hidden||!d.pts?.length)return;ctx.strokeStyle=d.color;ctx.lineWidth=(d.width||4)*scale*2;
  ctx.globalAlpha=d.opacity??1;ctx.beginPath();d.pts.forEach((p,i)=>i?ctx.lineTo(X(p.x),Y(p.y)):ctx.moveTo(X(p.x),Y(p.y)));
  if(d.kind==="rect"&&d.pts[1])ctx.rect(X(d.pts[0].x),Y(d.pts[0].y),X(d.pts[1].x)-X(d.pts[0].x),Y(d.pts[1].y)-Y(d.pts[0].y));
  ctx.stroke();ctx.globalAlpha=1;
  if(d.kind==="text"){ctx.fillStyle=d.color;ctx.font=`bold ${28*scale}px sans-serif`;ctx.fillText(d.text||"",X(d.pts[0].x),Y(d.pts[0].y));}});
 for(const p of pins){const h=heroByKey(p.hero);if(!h)continue;const im=new Image();im.src=heroImg(h);
  await im.decode().catch(()=>{});const r=((p.size||44)*pinScale/2+4)*scale;ctx.save();ctx.beginPath();ctx.arc(X(p.x),Y(p.y),r,0,7);ctx.clip();
  ctx.drawImage(im,X(p.x)-r,Y(p.y)-r,r*2,r*2);ctx.restore();
  ctx.beginPath();ctx.arc(X(p.x),Y(p.y),r,0,7);ctx.strokeStyle=p.team==="enemy"?"#d94a4a":"#35b8d8";ctx.lineWidth=5*scale;ctx.stroke();}
 return c;}
async function exportPNG(){const c=await boardCanvas(.7);c.toBlob(b=>download(slug(cur.name)+"-tatico.png",b),"image/png");}
async function exportPDF(){const c=await boardCanvas(.5);const jpg=c.toDataURL("image/jpeg",.85).split(",")[1];
 const bin=atob(jpg);const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
 const objs=[];const add=s=>objs.push(typeof s==="string"?new TextEncoder().encode(s):s);
 add("<< /Type /Catalog /Pages 2 0 R >>");add("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
 add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>`);
 const imgHead=new TextEncoder().encode(`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
 const imgTail=new TextEncoder().encode("\nendstream");
 const imgObj=new Uint8Array(imgHead.length+bytes.length+imgTail.length);
 imgObj.set(imgHead);imgObj.set(bytes,imgHead.length);imgObj.set(imgTail,imgHead.length+bytes.length);objs.push(imgObj);
 const content=`q 842 0 0 595 0 0 cm /Im Do Q`;
 add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
 let pdf="%PDF-1.4\n";const offsets=[];const parts=[new TextEncoder().encode(pdf)];let len=pdf.length;
 objs.forEach((o,i)=>{offsets.push(len);const head=new TextEncoder().encode(`${i+1} 0 obj\n`);
  const tail=new TextEncoder().encode("\nendobj\n");parts.push(head,o,tail);len+=head.length+o.length+tail.length;});
 const xref=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offsets.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")
  +`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${len}\n%%EOF`;
 parts.push(new TextEncoder().encode(xref));
 download(slug(cur.name)+"-estrategia.pdf",new Blob(parts,{type:"application/pdf"}));}
function exportJSON(){download(slug(cur.name)+"-estrategia.json",
 new Blob([JSON.stringify({kind:"otc-strategy",version:2,map:cur.name,state:boardState()},null,1)],{type:"application/json"}));}
async function importJSON(e){const f=e.target.files[0];if(!f)return;
 try{const d=JSON.parse(await f.text());if(d.kind!=="otc-strategy")throw new Error("arquivo inválido");
  openBoard(CATALOG.find(m=>m.name===d.map)||cur,d.state);alert("Estratégia importada ✓");}
 catch(err){alert("Importação recusada: "+err.message);}}
async function exportGIF(){if(!stages.length)return alert("Crie etapas no Simular primeiro.");
 const frames=[];const total=Math.max(...stages.map(s=>s.time),1);
 for(let t=0;t<=total;t+=total/12){simT=t;applySimTime();
  const c=await boardCanvas(.25);frames.push(c);}
 download(slug(cur.name)+"-simulacao.gif",encodeGIF(frames,400));}
function encodeGIF(frames,delay){ // GIF89a mínimo com paleta 256 cores (quantização simples)
 const w=frames[0].width,h=frames[0].height;const out=[];
 const push=(...b)=>b.forEach(x=>out.push(x&255));
 const str=s=>{for(const ch of s)push(ch.charCodeAt(0));};
 str("GIF89a");push(w,w>>8,h,h>>8,0xF7,0,0);
 for(let i=0;i<256;i++)push((i>>5)*36,((i>>2)&7)*36,(i&3)*85);
 str("!");push(0xFF,11);str("NETSCAPE2.0");push(3,1,0,0,0);
 frames.forEach(c=>{const ctx=c.getContext("2d");const data=ctx.getImageData(0,0,w,h).data;
  const idx=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++){const r=data[i*4],g=data[i*4+1],b=data[i*4+2];
   idx[i]=((r>>5)<<5)|((g>>5)<<2)|(b>>6);}
  push(0x21,0xF9,4,0,delay/10,delay/1000,0,0);
  push(0x2C,0,0,0,0,w,w>>8,h,h>>8,0);push(8);
  // LZW
  let dict=new Map(),code=9,next=258;const codes=[];let buf=0,bits=0;const bytes=[];
  const emit=cd=>{buf|=cd<<bits;bits+=code;while(bits>=8){bytes.push(buf&255);buf>>=8;bits-=8;}};
  const reset=()=>{dict=new Map();for(let i=0;i<256;i++)dict.set(String(i),i);next=258;code=9;};
  reset();emit(256);let curS=String(idx[0]);
  for(let i=1;i<idx.length;i++){const k=String(idx[i]),joined=curS+","+k;
   if(dict.has(joined))curS=joined;else{emit(dict.get(curS));
    if(next<4096){dict.set(joined,next++);if(next>(1<<code)&&code<12)code++;}
    else{emit(256);reset();}curS=k;}}
  emit(dict.get(curS));emit(257);if(bits>0)bytes.push(buf&255);
  for(let i=0;i<bytes.length;i+=255){const chunk=bytes.slice(i,i+255);push(chunk.length,...chunk);}
  push(0);});
 push(0x3B);return new Blob([new Uint8Array(out)],{type:"image/gif"});}
