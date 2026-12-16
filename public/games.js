"use strict";
/* Expansão multi-jogo: Deadlock, Fortnite e Marvel Rivals.
   Overwatch continua intacto; os outros jogos usam a mesma estrutura de
   opções (Início, Mapas, Heróis/Itens, Academia, Estratégias) com tema próprio.
   Dados: /data/games.json (pesquisa 16/12/2026, fontes por seção). */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const GAMES={
 overwatch:{name:"Overwatch",accent:"#F59E0B",tag:"Central tática"},
 deadlock:{name:"Deadlock",accent:"#C8A24A",tag:"Nova York oculta · MOBA de tiro",heroesLabel:"Heróis",
  heroSub:"44 heróis, 4 habilidades cada — fichas como no Overwatch.",mapSub:"Cursed Apple: 3 lanes, jungle, urn, Mid-Boss, lojas e cura."},
 fortnite:{name:"Fortnite",accent:"#38BDF8",tag:"Battle Royale · Fortnite Infinite: Season 1",heroesLabel:"Itens",
  heroSub:"Armas, itens, mobilidade e loot da temporada atual.",mapSub:"Barrier Bay / Baía da Barreira: locais, baús, rotas e rotações."},
 marvel:{name:"Marvel Rivals",accent:"#F87171",tag:"Hero shooter 6v6 · Season 11.5",heroesLabel:"Heróis",
  heroSub:"56 heróis por função, com habilidades resumidas.",mapSub:"18 mapas core 6v6 com rotas, flancos e kits médicos."}};
let game=localStorage.getItem("otc-game")||"overwatch"; if(!GAMES[game])game="overwatch";
let DB=null,view="home",query="",filter="Todos",selected=null;
const root=()=>$("#games-root");
function flat(v,depth=0){
 if(v==null)return""; if(typeof v==="string"||typeof v==="number"||typeof v==="boolean")return String(v);
 if(Array.isArray(v))return v.map(x=>flat(x,depth+1)).filter(Boolean).join(depth? " · ":"\n");
 if(typeof v==="object")return Object.entries(v).filter(([k])=>!["fontes","sources","url","confidence","incertezas","uncertainties"].includes(k))
  .map(([k,x])=>{const t=flat(x,depth+1);return t?k.replace(/_/g," ")+": "+t:""}).filter(Boolean).join(depth? " · ":"\n");
 return"";}
function sources(list){if(!Array.isArray(list)||!list.length)return"";
 return `<div class="game-sources"><h4>Fontes</h4>${list.slice(0,14).map(s=>{
  const u=typeof s==="string"?s:(s.url||"");const t=typeof s==="string"?s:(s.titulo||s.title||s.rotulo||u);
  return u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`:""}).join("")}</div>`;}
function cards(items,fn){return `<div class="game-grid">${items.map(fn).join("")||'<section class="panel">Nada encontrado.</section>'}</div>`;}
function toolbar(filters){return `<div class="toolbar"><input id="game-search" type="search" placeholder="Buscar…" value="${esc(query)}" aria-label="Buscar">
 <div class="chips">${filters.map(f=>`<button class="chip ${filter===f?"on":""}" data-gfilter="${esc(f)}">${esc(f)}</button>`).join("")}</div></div>`;}
function bindToolbar(render){const i=$("#game-search");if(i)i.oninput=()=>{query=i.value;render();const n=$("#game-search");n.focus();n.setSelectionRange(n.value.length,n.value.length);};
 $$("[data-gfilter]").forEach(b=>b.onclick=()=>{filter=b.dataset.gfilter;render();});}
function head(title,sub){return `<div class="page-head"><p class="eyebrow">${esc(GAMES[game].name)}</p><h2>${esc(title)}</h2><p class="page-sub">${esc(sub)}</p></div>`;}
function detail(title,body,src){return `<section class="panel game-detail"><button class="ghost-btn" id="game-back">← Voltar</button><h3>${esc(title)}</h3>
 ${String(body).split("\n").filter(Boolean).map(p=>`<p>${esc(p)}</p>`).join("")}${sources(src)}</section>`;}
function bindBack(render){const b=$("#game-back");if(b)b.onclick=()=>{selected=null;render();};}

/* ---------- normalização por jogo ---------- */
function heroesOf(){
 if(game==="deadlock")return (DB.deadlock.herois.lista||[]).map(h=>({name:h.nome||h.name,role:h.tipo_valve_pt_br||h.tipo||"",desc:flat(h)}));
 if(game==="marvel")return Object.entries(DB.marvel.herois_por_funcao||{}).flatMap(([role,list])=>list.map(h=>({name:h.nome||h.name,role,desc:flat(h)})));
 if(game==="fortnite"){const w=DB.fortnite.weapons||{};
  const guns=(w.guns||[]).map(x=>({name:x.name||x.nome,role:"Armas",desc:flat(x)}));
  const special=[...(w.marvel_and_special||[]),...(w.unvaulted_items||[]),...(w.new_gizmos_reported||[]),
   ...((DB.fortnite.vehicles_and_mobility||{}).mobility_items||[])].map(x=>({name:typeof x==="string"?x:(x.name||x.nome||flat(x).slice(0,60)),role:"Itens e mobilidade",desc:flat(x)}));
  return [...guns,...special].filter(x=>x.name);}
 return[];}
function mapsOf(){
 if(game==="deadlock"){const m=DB.deadlock.mapa;return [{name:m.nome,mode:"Mapa único · 3 lanes",desc:flat(m),src:DB.deadlock.fontes_gerais}];}
 if(game==="marvel")return [...(DB.marvel.mapas_core_6v6||[]),...(DB.marvel.mapas_outros_arcade_evento_social||[])]
  .map(m=>({name:m.nome,mode:m.modo||"",desc:flat(m),src:m.fontes}));
 if(game==="fortnite"){const m=DB.fortnite.map;
  return [{name:(m.name_pt||m.name_en)+" ("+m.name_en+")",mode:"Battle Royale · mapa da temporada",desc:flat({descricao:m.description_official,caracteristicas:m.features,loot_e_baus:DB.fortnite.loot,rotas_e_rotacoes:DB.fortnite.rotations_and_routes,veiculos_e_mobilidade:DB.fortnite.vehicles_and_mobility,bosses:DB.fortnite.bosses}),src:DB.fortnite.sources},
   ...(m.named_locations||[]).map(l=>({name:(l.name_pt||l.name_en||l.nome||"Local")+(l.name_en?" ("+l.name_en+")":""),mode:"Local nomeado"+(l.chest_spawn_spots_reported!=null?" · "+l.chest_spawn_spots_reported+" pontos de baú relatados":""),desc:flat(l),src:DB.fortnite.sources}))];}
 return[];}
function academyOf(){
 if(game==="deadlock")return Object.entries(DB.deadlock.mapa||{}).map(([k,v])=>({name:k.replace(/_/g," "),desc:flat(v)}));
 if(game==="marvel")return [...(DB.marvel.modos||[]).map(m=>({name:m.nome,desc:flat(m)})),
  {name:"Kits médicos (health packs)",desc:flat(DB.marvel.health_packs_geral)}];
 if(game==="fortnite")return [{name:"Temporada atual",desc:flat(DB.fortnite.season)},
  {name:"Loot e baús",desc:flat(DB.fortnite.loot)},{name:"Rotas e rotações",desc:flat(DB.fortnite.rotations_and_routes)},
  {name:"Veículos e mobilidade",desc:flat(DB.fortnite.vehicles_and_mobility)}];
 return[];}
function allSources(){return game==="deadlock"?DB.deadlock.fontes_gerais:game==="marvel"?DB.marvel.fontes:DB.fortnite.sources;}
function uncertainties(){return game==="deadlock"?DB.deadlock.incertezas_globais:game==="fortnite"?DB.fortnite.uncertainties_and_conflicts:(DB.marvel.meta||{}).incertezas_gerais;}

/* ---------- telas ---------- */
function renderHome(){const g=GAMES[game],hs=heroesOf(),ms=mapsOf();
 root().innerHTML=`<section class="home-banner game-banner"><div class="banner-copy">
 <p class="banner-eyebrow">${esc(g.tag)}</p><h1>${esc(g.name)}</h1>
 <p>${esc(g.mapSub)} ${esc(g.heroSub)}</p>
 <div class="hero-actions"><button class="primary" data-ggo="maps">Explorar mapas</button>
 <button class="banner-secondary" data-ggo="heroes">Consultar ${esc(g.heroesLabel.toLowerCase())}</button></div></div></section>
 <div class="home-stats">
  <div class="stat-card"><b>${ms.length}</b><span>Mapas e locais</span></div>
  <div class="stat-card"><b>${hs.length}</b><span>${esc(g.heroesLabel)}</span></div>
  <div class="stat-card"><b>${academyOf().length}</b><span>Guias na Academia</span></div>
  <div class="stat-card"><b>${(allSources()||[]).length}</b><span>Fontes consultadas</span></div></div>
 <div class="section-head"><h2>Ferramentas principais</h2><p>Mesmas opções do Overwatch, personalizadas para ${esc(g.name)}.</p></div>
 <div class="tools-primary">${[["maps","Mapas",g.mapSub],["heroes",g.heroesLabel,g.heroSub],["academy","Academia","Guias, rotas e fundamentos do jogo atual."]]
  .map(([v,t,d])=>`<button class="tool-card" data-ggo="${v}"><h3>${esc(t)}</h3><p>${esc(d)}</p></button>`).join("")}</div>
 <section class="panel"><h3>Fontes e limites</h3><p class="muted">Pesquisa de 16/12/2026 em fontes oficiais e de fãs das Américas, Europa e Ásia. Divergências são marcadas, nada é inventado.</p>
 ${(uncertainties()||[]).slice(0,6).map(u=>`<p class="muted">• ${esc(flat(u))}</p>`).join("")}${sources(allSources())}</section>`;
 $$("[data-ggo]").forEach(b=>b.onclick=()=>go(b.dataset.ggo));}
function renderList(kind){
 const isHero=kind==="heroes",items=isHero?heroesOf():mapsOf();
 if(selected){root().innerHTML=head(isHero?GAMES[game].heroesLabel:"Mapas","")+detail(selected.name,selected.desc,selected.src||allSources());
  bindBack(()=>renderList(kind));return;}
 const roles=["Todos",...new Set(items.map(x=>isHero?x.role:x.mode).filter(Boolean))].slice(0,14);
 const shown=items.filter(x=>(filter==="Todos"||(isHero?x.role:x.mode)===filter)&&
  (x.name+" "+x.desc).toLowerCase().includes(query.toLowerCase()));
 root().innerHTML=head(isHero?GAMES[game].heroesLabel:"Mapas",isHero?GAMES[game].heroSub:GAMES[game].mapSub)+toolbar(roles)+
  cards(shown,x=>`<button class="panel game-card" data-gname="${esc(x.name)}"><span class="tag">${esc(isHero?x.role:x.mode)}</span>
   <h3>${esc(x.name)}</h3><p class="muted">${esc(x.desc.slice(0,220))}…</p></button>`);
 bindToolbar(()=>renderList(kind));
 $$("[data-gname]").forEach(b=>b.onclick=()=>{selected=items.find(x=>x.name===b.dataset.gname);renderList(kind);window.scrollTo(0,0);});}
function renderAcademy(){const items=academyOf();
 if(selected){root().innerHTML=head("Academia","")+detail(selected.name,selected.desc,allSources());bindBack(renderAcademy);return;}
 root().innerHTML=head("Academia","Guias do "+GAMES[game].name+" atual, com rotas e fundamentos.")+
  cards(items,x=>`<button class="panel game-card" data-gname="${esc(x.name)}"><h3>${esc(x.name)}</h3><p class="muted">${esc(x.desc.slice(0,220))}…</p></button>`);
 $$("[data-gname]").forEach(b=>b.onclick=()=>{selected=items.find(x=>x.name===b.dataset.gname);renderAcademy();window.scrollTo(0,0);});}
function renderStrategies(){const key="otc-game-notes-"+game;
 let notes=[];try{notes=JSON.parse(localStorage.getItem(key)||"[]")}catch{}
 root().innerHTML=head("Estratégias","Anotações de estratégia de "+GAMES[game].name+" neste navegador.")+
 `<section class="panel"><h3>Nova estratégia</h3><input id="gn-title" placeholder="Título" style="width:100%">
 <textarea id="gn-body" rows="4" placeholder="Plano, rota, composição, itens…" style="width:100%"></textarea>
 <button class="primary" id="gn-save">Salvar estratégia</button></section>`+
 cards(notes,(n,i)=>`<section class="panel game-card"><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>
 <button class="ghost-btn" data-gdel="${i}">Excluir</button></section>`);
 $("#gn-save").onclick=()=>{const t=$("#gn-title").value.trim(),b=$("#gn-body").value.trim();if(!t&&!b)return;
  notes.unshift({title:t||"Sem título",body:b});localStorage.setItem(key,JSON.stringify(notes));renderStrategies();};
 $$("[data-gdel]").forEach(b=>b.onclick=()=>{notes.splice(+b.dataset.gdel,1);localStorage.setItem(key,JSON.stringify(notes));renderStrategies();});}
function render(){if(game==="overwatch")return;
 if(!DB){root().innerHTML='<section class="panel">Carregando dados do jogo…</section>';return;}
 ({home:renderHome,maps:()=>renderList("maps"),heroes:()=>renderList("heroes"),academy:renderAcademy,strategies:renderStrategies}[view]||renderHome)();
 if(window.applyI18n)window.applyI18n();}
function go(v){view=v;query="";filter="Todos";selected=null;
 $$("main").forEach(m=>m.hidden=m.id!=="view-games");
 $$("#main-nav button[data-view]").forEach(b=>b.classList.toggle("active",
  b.dataset.view===({home:"home",maps:"library",heroes:"heroes",academy:"academy",strategies:"strategies"}[v])));
 render();window.scrollTo(0,0);}
async function load(){if(DB)return;const r=await fetch("/data/games.json?v="+(window.ASSET_V||"2026-12-16-9"));
 DB=await r.json();}
function applyGame(){
 document.body.dataset.game=game;
 document.documentElement.style.setProperty("--game-accent",GAMES[game].accent);
 const sel=$("#game-switch");if(sel)sel.value=game;
 const heroBtn=$('#main-nav button[data-view="heroes"]');
 if(heroBtn)heroBtn.textContent=game==="overwatch"?"Heróis":GAMES[game].heroesLabel;
 const logo=$(".logo-text");if(logo)logo.innerHTML=game==="overwatch"?'OVERWATCH <span>TACTICAL COACH</span>':esc(GAMES[game].name.toUpperCase())+' <span>TACTICAL COACH</span>';
 $$("#main-nav button[data-view]").forEach(b=>{
  const owOnly=["comps","replays","teams"].includes(b.dataset.view);
  b.style.display=game!=="overwatch"&&owOnly?"none":"";});
 const more=$(".nav-more");if(more)more.style.display=game!=="overwatch"?"none":"";
 if(game==="overwatch"){const h=$('#main-nav button[data-view="home"]');if(h)h.click();}
 else load().then(()=>go("home")).catch(()=>{root().innerHTML='<section class="panel">Não foi possível carregar os dados deste jogo.</section>';go("home");});}
/* intercepta a navegação quando outro jogo está ativo */
document.addEventListener("click",e=>{
 if(game==="overwatch")return;
 const b=e.target.closest("#main-nav button[data-view]");if(!b)return;
 const map={home:"home",library:"maps",heroes:"heroes",academy:"academy",strategies:"strategies"};
 if(map[b.dataset.view]){e.preventDefault();e.stopPropagation();go(map[b.dataset.view]);}
},true);
document.addEventListener("DOMContentLoaded",()=>{
 const sel=$("#game-switch");if(sel){sel.value=game;sel.onchange=()=>{game=sel.value;localStorage.setItem("otc-game",game);applyGame();};}
 if(game!=="overwatch")applyGame();else{document.body.dataset.game="overwatch";}
});
window.OTCGames={go,applyGame,get game(){return game}};
})();
