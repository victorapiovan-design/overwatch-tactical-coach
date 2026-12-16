"use strict";
/* Expansão multi-jogo: Deadlock, Fortnite e Marvel Rivals.
   Overwatch continua intacto; os outros jogos usam a mesma estrutura de
   opções (Início, Mapas, Heróis/Itens, Academia, Estratégias) com tema próprio.
   Dados: /data/games.json (pesquisa 16/12/2026, fontes por seção).
   Renderização limpa: nunca despeja chaves cruas do JSON (descricao:, name en:)
   nos cards/detalhes — cada campo vira seção com rótulo humano em pt-BR. */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const GAMES={
 overwatch:{name:"Overwatch",accent:"#F59E0B",tag:"Central tática"},
 deadlock:{name:"Deadlock",accent:"#C8A24A",tag:"Nova York oculta · MOBA de tiro",heroesLabel:"Heróis",
  heroSub:"44 heróis, 4 habilidades cada, e 156 itens da loja na Academia.",mapSub:"Cursed Apple: 3 lanes, jungle, urn, Mid-Boss, lojas e cura."},
 fortnite:{name:"Fortnite",accent:"#38BDF8",tag:"Battle Royale · Fortnite Infinite: Season 1",heroesLabel:"Itens",
  heroSub:"Armas, itens, mobilidade e loot da temporada atual.",mapSub:"Barrier Bay / Baía da Barreira: locais, baús, rotas e rotações."},
 marvel:{name:"Marvel Rivals",accent:"#F87171",tag:"Hero shooter 6v6 · Season 11.5",heroesLabel:"Heróis",
  heroSub:"56 heróis por função, com habilidades resumidas.",mapSub:"18 mapas core 6v6 com rotas, flancos e kits médicos."}};
let game=localStorage.getItem("otc-game")||"overwatch"; if(!GAMES[game])game="overwatch";
let DB=null,view="home",query="",filter="Todos",selected=null,switchSeq=0;
const root=()=>$("#games-root");

/* ---------- texto humano a partir do JSON (sem chaves cruas) ---------- */
const SKIP=new Set(["fontes","sources","fonte","source","url","confidence","incertezas","uncertainties",
 "uncertainties_and_conflicts","id","slot","name_en","name_pt","nome","name","funcao","mode","modo",
 "fonte_relatorio_drive","habilidades_relatorio_drive","classe_arquivos_relatorio_drive",
 "perk_relatorio_drive","dano_relatorio_drive","raridade_relatorio_drive","tipo","type","status"]);
const LABELS={
 visao_geral:"Visão geral",resumo_pt_br:"Resumo",resumo:"Resumo",equipes:"Equipes",lanes:"Lanes",
 quantidade:"Quantidade",lista:"Detalhes",troopers_pt_br:"Tropas (Troopers)",ziplines_pt_br:"Tirolesas (ziplines)",
 distritos_e_jungle:"Distritos e jungle",distritos:"Distritos",jungle_pt_br:"Jungle",acampamentos:"Acampamentos",
 recompensas_pt_br:"Recompensas",objetivos_em_ordem:"Objetivos, em ordem",cadeia:"Cadeia de defesas",
 flex_slots_pt_br:"Slots flexíveis de item",soul_urn:"Soul Urn (Urna de Almas)",timing_relatado:"Quando aparece",
 regras_relatadas:"Regras relatadas",mid_boss:"Mid-Boss",local_pt_br:"Local",respawn_relatado:"Respawn relatado",
 rejuvenator_pt_br:"Rejuvenator",lojas:"Lojas",quantidade_total_relatada:"Quantidade relatada",
 itens_pt_br:"Itens",broker_pt_br:"The Broker",fontes_e_cura:"Fontes e cura",mobilidade_e_eventos:"Mobilidade e eventos",
 mobilidade_pt_br:"Mobilidade",eventos_pt_br:"Eventos",tipo_valve_pt_br:"Tipo",funcao_pratica_pt_br:"Função prática",
 complexidade:"Complexidade",habilidades:"Habilidades",nome_original:"Habilidade",ultimate:"Ultimate",
 ataque_principal:"Ataque principal",resumo_habilidades_pt_br_original:"Resumo das habilidades",
 habilidades_chave_pt_br:"Habilidades-chave",adicionado:"Adicionado",competitivo_11_5:"No competitivo da Season 11.5",
 areas_ou_checkpoints:"Áreas e checkpoints",rotas:"Rotas",principal:"Rota principal",
 flancos_e_high_ground:"Flancos e high ground",chokes_e_holds:"Chokes e defesas",
 health_packs_kits_medicos:"Kits médicos (health packs)",notas_rotas_health:"Rotas e kits médicos",
 descricao:"Descrição",description_official:"Descrição oficial",caracteristicas:"Características",
 features:"Características",feature:"Característica",detail:"Detalhe",loot_e_baus:"Loot e baús",
 rotas_e_rotacoes:"Rotas e rotações",veiculos_e_mobilidade:"Veículos e mobilidade",bosses:"Bosses",
 boss:"Boss",drops_reported:"Drops relatados",location_en:"Local",notes:"Notas",region:"Região",
 chest_spawn_spots_reported:"Pontos de baú relatados",best_landing_editorial:"Melhores pontos de queda (editorial)",
 spot:"Local",why:"Por quê",healing_changes_reported:"Mudanças de cura relatadas",layers:"Camadas de loot",
 layer:"Camada",tipos_baus_relatorio_drive:"Tipos de baú e onde encontrar",onde_encontrar:"Onde encontrar",
 example_routes_editorial:"Rotas de exemplo (editorial)",path:"Trajeto",route:"Rota",note:"Nota",
 principles:"Princípios de rotação",vehicles:"Veículos",mobility_items:"Itens de mobilidade",
 ammo:"Munição",damage_body_range:"Dano no corpo",damage_legendary:"Dano (Legendary)",
 fire_rate_per_s:"Cadência (tiros/s)",headshot_multiplier:"Multiplicador de headshot",
 infinite_version:"Versão Infinite",damage_body:"Dano no corpo",magazine:"Carregador",
 rarities_reported:"Raridades relatadas",trait:"Característica",perk:"Perk",obtain:"Como obter",
 damage_reported:"Dano relatado",official_name_pt:"Nome oficial",official_name:"Nome oficial (EN)",
 core_mechanic:"Mecânica central",description:"Descrição",launched:"Lançamento",
 reported_end:"Fim relatado",previous:"Temporada anterior",other_modes:"Outros modos",
 battle_pass_reported:"Passe de Batalha",next_update_reported:"Próxima atualização relatada",
 chapter_note:"Nota sobre capítulos",update:"Atualização",pool_summary:"Resumo do arsenal",
 hotfix_2026_12_10_summary:"Hotfix de 10/12/2026",termos:"Termos",como_usar_pt_br:"Como usar",
 valores_e_respawn:"Valores e respawn",alegacao_fonte_fa:"Relato de fonte de fãs",
 categorias:"Categorias",mapas_core:"Mapas",resumo_pt_br:"Resumo",motivo:"Motivo",
 named_locations_count:"Locais nomeados",chest_counts_note:"Nota sobre contagens de baús",
 vaults_and_ruins:"Cofres e ruínas",how_they_open:"Como abrem",infinity_vaults_reported:"Infinity Vaults relatados",
 infinite_ruins_towers_reported:"Infinite Ruins relatadas",smaller_landmarks_reported:"Marcos menores relatados",
 examples:"Exemplos",count:"Quantidade",uncertainty:"Incerteza"};
const label=k=>LABELS[k]||k.replace(/_(pt_br|relatado|relatada|relatados|relatadas|reported|en)$/,"")
 .replace(/_/g," ").replace(/^./,c=>c.toUpperCase());
const isUrl=s=>typeof s==="string"&&/^https?:\/\//.test(s.trim());
function cleanLines(v){
 if(v==null||v==="")return[];
 if(typeof v==="boolean")return[v?"Sim":"Não"];
 if(typeof v==="number")return[String(v)];
 if(typeof v==="string")return isUrl(v)?[]:[v.trim()].filter(Boolean);
 if(Array.isArray(v))return v.flatMap(cleanLines);
 if(typeof v==="object"){
  const title=v.nome_original||v.nome||v.name||v.spot||v.layer||v.feature||v.boss||v.tipo||v.route;
  const parts=Object.entries(v).filter(([k])=>!SKIP.has(k))
   .flatMap(([k,x])=>cleanLines(x).map(t=>({k,t})));
  if(!parts.length)return title?[String(title)]:[];
  if(parts.length===1&&!title)return[parts[0].t];
  const head=title?String(title)+(v.ultimate?" (ultimate)":""):"";
  return[(head?head+" — ":"")+parts.map(p=>p.t).join(" · ")];
 }
 return[];}
function sectionsOf(obj,order){
 if(!obj||typeof obj!=="object")return[{title:"Resumo",lines:cleanLines(obj)}].filter(s=>s.lines.length);
 const keys=order||Object.keys(obj);
 const out=[];
 for(const k of keys){
  if(!(k in obj)||SKIP.has(k))continue;
  const v=obj[k];
  if(v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).some(x=>!SKIP.has(x))&&
     !["infinite_version","core_mechanic","vaults_and_ruins","smaller_landmarks_reported","valores_e_respawn"].includes(k)){
   const sub=sectionsOf(v);
   if(sub.length){out.push({title:label(k),lines:sub.flatMap(s=>s.title==="Resumo"?s.lines:s.lines.map(t=>s.title+": "+t))});continue;}
  }
  const lines=cleanLines(v);
  if(lines.length)out.push({title:label(k),lines});
 }
 return out;}
function item(name,tag,obj,src,extraSearch){
 const sections=Array.isArray(obj)?obj:sectionsOf(obj);
 const flatText=sections.flatMap(s=>s.lines).join(" ");
 const summary=(sections[0]?.lines[0]||"").slice(0,240);
 return{name,tag,sections,summary,src:src||null,
  search:(name+" "+tag+" "+flatText+" "+(extraSearch||"")).toLowerCase()};}
function sources(list){if(!Array.isArray(list)||!list.length)return"";
 const links=list.map(s=>{const u=typeof s==="string"?s:(s.url||"");
   const t=typeof s==="string"?u:(s.titulo||s.title||s.rotulo||u);
   return isUrl(u)?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`:""})
  .filter(Boolean).slice(0,14);
 return links.length?`<div class="game-sources"><h4>Fontes</h4>${links.join("")}</div>`:"";}
function cards(items,fn){return `<div class="game-grid">${items.map(fn).join("")||'<section class="panel">Nada encontrado.</section>'}</div>`;}
function toolbar(filters){return `<div class="toolbar"><input id="game-search" type="search" placeholder="Buscar…" value="${esc(query)}" aria-label="Buscar">
 <div class="chips">${filters.map(f=>`<button class="chip ${filter===f?"on":""}" data-gfilter="${esc(f)}">${esc(f)}</button>`).join("")}</div></div>`;}
function bindToolbar(render){const i=$("#game-search");if(i)i.oninput=()=>{query=i.value;render();const n=$("#game-search");n.focus();n.setSelectionRange(n.value.length,n.value.length);};
 $$("[data-gfilter]").forEach(b=>b.onclick=()=>{filter=b.dataset.gfilter;render();});}
function head(title,sub){return `<div class="page-head"><p class="eyebrow">${esc(GAMES[game].name)}</p><h2>${esc(title)}</h2><p class="page-sub">${esc(sub)}</p></div>`;}
function detail(it){return `<section class="panel game-detail"><button class="ghost-btn" id="game-back">← Voltar</button>
 ${it.tag?`<span class="tag">${esc(it.tag)}</span>`:""}<h3>${esc(it.name)}</h3>
 ${it.sections.map(s=>`<div class="game-section"><h4>${esc(s.title)}</h4>
  ${s.lines.length>1?`<ul>${s.lines.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:`<p>${esc(s.lines[0]||"")}</p>`}</div>`).join("")}
 ${sources(it.src||allSources())}</section>`;}
function bindBack(render){const b=$("#game-back");if(b)b.onclick=()=>{selected=null;render();};}

/* ---------- normalização por jogo ---------- */
function heroesOf(){
 if(game==="deadlock")return (DB.deadlock.herois.lista||[]).map(h=>
  item(h.nome||h.name,h.tipo_valve_pt_br||"",h,h.fontes));
 if(game==="marvel")return Object.entries(DB.marvel.herois_por_funcao||{}).flatMap(([role,list])=>
  list.map(h=>item(h.nome||h.name,role,h,h.fontes)));
 if(game==="fortnite"){const w=DB.fortnite.weapons||{};
  const guns=(w.guns||[]).map(x=>item(x.name||x.nome,"Armas",x));
  const special=[...(w.marvel_and_special||[]),...(w.unvaulted_items||[]),...(w.new_gizmos_reported||[]),
   ...((DB.fortnite.vehicles_and_mobility||{}).mobility_items||[])]
   .map(x=>typeof x==="string"?item(x,"Itens e mobilidade",[{title:"Resumo",lines:[x]}])
     :item(x.name||x.nome||"Item","Itens e mobilidade",x));
  return [...guns,...special].filter(x=>x.name);}
 return[];}
function mapsOf(){
 if(game==="deadlock"){const m=DB.deadlock.mapa;
  return [item(m.nome,"Mapa único · 3 lanes",m,DB.deadlock.fontes_gerais)];}
 if(game==="marvel")return [...(DB.marvel.mapas_core_6v6||[]),...(DB.marvel.mapas_outros_arcade_evento_social||[])]
  .map(m=>item(m.nome,m.modo||"",m,m.fontes));
 if(game==="fortnite"){const m=DB.fortnite.map;
  const main=item(m.name_pt||m.name_en,"Battle Royale · mapa da temporada",[
   {title:"Descrição oficial",lines:cleanLines(m.description_official)},
   {title:"Características",lines:cleanLines(m.features)},
   {title:"Cofres e ruínas",lines:sectionsOf(m.vaults_and_ruins).flatMap(s=>s.lines)},
   {title:"Loot e baús",lines:sectionsOf(DB.fortnite.loot).flatMap(s=>s.lines)},
   {title:"Rotas e rotações",lines:sectionsOf(DB.fortnite.rotations_and_routes).flatMap(s=>s.lines)},
   {title:"Veículos e mobilidade",lines:sectionsOf(DB.fortnite.vehicles_and_mobility).flatMap(s=>s.lines)},
   {title:"Bosses",lines:cleanLines(DB.fortnite.bosses)},
   {title:"Nota sobre contagens de baús",lines:cleanLines(m.chest_counts_note)}
  ].filter(s=>s.lines.length),DB.fortnite.sources,m.name_en);
  const locs=(m.named_locations||[]).map(l=>item(l.name_pt||l.name_en||l.nome||"Local",
   "Local nomeado"+(l.chest_spawn_spots_reported!=null?" · "+l.chest_spawn_spots_reported+" pontos de baú relatados":""),
   [{title:"Notas",lines:cleanLines(l.notes)},{title:"Região",lines:cleanLines(l.region)},
    ...(l.name_en&&l.name_pt&&l.name_en!==l.name_pt?[{title:"Nome em inglês",lines:[l.name_en]}]:[]),
    ...(l.chest_spawn_spots_reported!=null?[{title:"Pontos de baú relatados",lines:[String(l.chest_spawn_spots_reported)]}]:[])
   ].filter(s=>s.lines.length),DB.fortnite.sources,l.name_en));
  return [main,...locs];}
 return[];}
function academyOf(){
 if(game==="deadlock")return [...Object.entries(DB.deadlock.mapa||{})
   .filter(([k])=>k!=="nome").map(([k,v])=>item(label(k),"Guia do mapa",v)),
  item("Itens da loja — 156 + 17 lendários","Loja",DB.deadlock.itens_loja)];
 if(game==="marvel")return [...(DB.marvel.modos||[]).map(m=>item(m.nome,"Modo de jogo",m,m.fontes)),
  item("Kits médicos (health packs)","Fundamentos",DB.marvel.health_packs_geral)];
 if(game==="fortnite")return [item("Temporada atual","Temporada",DB.fortnite.season),
  item("Loot e baús","Loot",DB.fortnite.loot),
  item("Rotas e rotações","Rotação",DB.fortnite.rotations_and_routes),
  item("Veículos e mobilidade","Mobilidade",DB.fortnite.vehicles_and_mobility)];
 return[];}
function allSources(){return game==="deadlock"?DB.deadlock.fontes_gerais:game==="marvel"?DB.marvel.fontes:DB.fortnite.sources;}
function sentSources(){return (DB[game]&&DB[game].fontes_enviadas)||[];}
function sentSourcesHtml(){const list=sentSources();if(!list.length)return"";
 const drive=DB[game].pasta_drive_enviada;
 return `<section class="panel"><h3>Fontes enviadas — ${esc(GAMES[game].name)} (${list.length})</h3>
 <p class="muted">Links enviados em 16/12/2026, cruzados com os dados do site. Divergências e fontes desatualizadas estão marcadas; nada foi somado ou inventado.</p>
 ${drive?`<p><a href="${esc(drive.url)}" target="_blank" rel="noopener noreferrer">${esc(drive.rotulo)} ↗</a></p>`:""}
 <div class="sent-sources">${list.map(s=>`<div class="sent-source${s.nota?" has-note":""}">
  <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.rotulo)} ↗</a>
  <span class="muted">${esc(s.url)}</span>${s.nota?`<p class="source-note">⚠ ${esc(s.nota)}</p>`:""}</div>`).join("")}</div></section>`;}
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
  <div class="stat-card"><b>${(allSources()||[]).length+sentSources().length}</b><span>Fontes consultadas</span></div></div>
 <div class="section-head"><h2>Ferramentas principais</h2><p>Mesmas opções do Overwatch, personalizadas para ${esc(g.name)}.</p></div>
 <div class="tools-primary">${[["maps","Mapas",g.mapSub],["heroes",g.heroesLabel,g.heroSub],["academy","Academia","Guias, rotas e fundamentos do jogo atual."]]
  .map(([v,t,d])=>`<button class="tool-card" data-ggo="${v}"><h3>${esc(t)}</h3><p>${esc(d)}</p></button>`).join("")}</div>
 <section class="panel"><h3>Fontes e limites</h3><p class="muted">Pesquisa de 16/12/2026 em fontes oficiais e de fãs das Américas, Europa e Ásia. Divergências são marcadas, nada é inventado.</p>
 ${(uncertainties()||[]).slice(-6).flatMap(u=>cleanLines(u)).map(u=>`<p class="muted">• ${esc(u)}</p>`).join("")}${sources(allSources())}</section>
 ${sentSourcesHtml()}`;
 $$("[data-ggo]").forEach(b=>b.onclick=()=>go(b.dataset.ggo));}
function cardHtml(x){return `<button class="panel game-card" data-gname="${esc(x.name)}">
 ${x.tag?`<span class="tag">${esc(x.tag)}</span>`:""}<h3>${esc(x.name)}</h3>
 <p class="muted">${esc(x.summary)}${x.summary.length>=240?"…":""}</p></button>`;}
function renderList(kind){
 const isHero=kind==="heroes",items=isHero?heroesOf():mapsOf();
 if(selected){root().innerHTML=head(isHero?GAMES[game].heroesLabel:"Mapas","")+detail(selected);
  bindBack(()=>renderList(kind));return;}
 const roles=["Todos",...new Set(items.map(x=>x.tag).filter(Boolean))].slice(0,14);
 const shown=items.filter(x=>(filter==="Todos"||x.tag===filter)&&x.search.includes(query.toLowerCase()));
 root().innerHTML=head(isHero?GAMES[game].heroesLabel:"Mapas",isHero?GAMES[game].heroSub:GAMES[game].mapSub)+toolbar(roles)+
  cards(shown,cardHtml)+(isHero?"":sentSourcesHtml());
 bindToolbar(()=>renderList(kind));
 $$("[data-gname]").forEach(b=>b.onclick=()=>{selected=items.find(x=>x.name===b.dataset.gname);renderList(kind);window.scrollTo(0,0);});}
function renderAcademy(){const items=academyOf();
 if(selected){root().innerHTML=head("Academia","")+detail(selected);bindBack(renderAcademy);return;}
 root().innerHTML=head("Academia","Guias do "+GAMES[game].name+" atual, com rotas e fundamentos.")+
  cards(items,cardHtml);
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
async function load(){if(DB)return DB;const r=await fetch("/data/games.json?v="+(window.ASSET_V||"2026-12-16-12"));
 if(!r.ok)throw new Error("games.json "+r.status);DB=await r.json();return DB;}

/* ---------- troca de jogo: limpa estado, tema e overlays ---------- */
function closeOverlays(){
 document.querySelector("#auth-modal")?.remove();
 const settings=$("#settings-menu");if(settings)settings.hidden=true;
 const settingsBtn=$("#settings-btn");if(settingsBtn)settingsBtn.setAttribute("aria-expanded","false");
 const moreMenu=$(".nav-more-menu");if(moreMenu)moreMenu.hidden=true;
 const moreBtn=$(".nav-more-btn");if(moreBtn){moreBtn.setAttribute("aria-expanded","false");
  moreBtn.classList.remove("active");}
 document.querySelectorAll(".picker-overlay,.gs-overlay,.global-search-overlay,#global-search-modal")
  .forEach(el=>el.remove());
}
function resetGameState(){view="home";query="";filter="Todos";selected=null;closeOverlays();}
function applyGame(){
 const seq=++switchSeq;
 resetGameState();
 document.body.dataset.game=game;
 if(game==="overwatch")document.documentElement.style.removeProperty("--game-accent");
 else document.documentElement.style.setProperty("--game-accent",GAMES[game].accent);
 document.title=game==="overwatch"?"OVERWATCH TACTICAL COACH":GAMES[game].name.toUpperCase()+" · TACTICAL COACH";
 const sel=$("#game-switch");if(sel)sel.value=game;
 const heroBtn=$('#main-nav button[data-view="heroes"]');
 if(heroBtn)heroBtn.textContent=game==="overwatch"?"Heróis":GAMES[game].heroesLabel;
 const logo=$(".logo-text");if(logo)logo.innerHTML=game==="overwatch"?'OVERWATCH <span>TACTICAL COACH</span>':esc(GAMES[game].name.toUpperCase())+' <span>TACTICAL COACH</span>';
 $$("#main-nav button[data-view]").forEach(b=>{
  const owOnly=["comps","replays","teams"].includes(b.dataset.view);
  b.style.display=game!=="overwatch"&&owOnly?"none":"";
  b.classList.remove("active");});
 const more=$(".nav-more");if(more)more.style.display=game!=="overwatch"?"none":"";
 if(game==="overwatch"){
  const gr=root();if(gr)gr.innerHTML="";
  const gv=$("#view-games");if(gv)gv.hidden=true;
  const h=$('#main-nav button[data-view="home"]');
  if(h)h.click();else $$("main").forEach(m=>m.hidden=m.id!=="view-home");
  return;
 }
 load().then(()=>{if(seq===switchSeq&&game!=="overwatch")go("home");})
  .catch(()=>{if(seq!==switchSeq||game==="overwatch")return;
   go("home");root().innerHTML='<section class="panel">Não foi possível carregar os dados deste jogo.</section>';});}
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
