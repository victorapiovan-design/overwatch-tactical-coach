"use strict";
/* Expansão multi-jogo: Deadlock, Fortnite, Marvel Rivals e League of Legends.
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
  heroSub:"56 heróis por função, com habilidades resumidas.",mapSub:"18 mapas core 6v6 com rotas, flancos e kits médicos."},
 lol:{name:"League of Legends",accent:"#0AC8B9",tag:"MOBA 5v5 · Patch 26.24",heroesLabel:"Campeões",heroStat:"Campeões e itens",
  heroSub:"173 campeões com Passiva/Q/W/E/R e os itens da loja com ouro e stats.",mapSub:"Summoner's Rift e ARAM: rotas, selva, objetivos e timers."}};
let game=localStorage.getItem("otc-game")||"overwatch"; if(!GAMES[game])game="overwatch";
let DB=null,ASSETS={},view="home",query="",filter="Todos",selected=null,switchSeq=0;
const root=()=>$("#games-root");
const slugify=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function assetKey(a,name){const sl=slugify(name);if(a[sl]||a[name])return a[sl]?sl:name;
 const k=Object.keys(a).filter(k=>sl.endsWith("-"+k)||sl===k).sort((x,y)=>y.length-x.length)[0];return k||null;}
function imgFor(kind,name){const a=(ASSETS[game]||{})[kind]||{};const k=assetKey(a,name);const f=k?a[k]:null;
 return f?"/games-assets/"+game+"/"+f+"?v="+(window.ASSET_V||""):null;}
function creditFor(kind,name){const a=((ASSETS[game]||{}).creditos||{})[kind]||{};const k=assetKey(a,name);return k?a[k]:null;}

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
 examples:"Exemplos",count:"Quantidade",uncertainty:"Incerteza",posicao:"Posição",classe:"Classe (Riot)",ouro:"Ouro",stats:"Stats",efeito:"Efeito",categoria:"Categoria",jogadores:"Jogadores",layout:"Layout",rotas_objetivos:"Rotas, áreas e objetivos",linhas:"Detalhes"};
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
function item(name,tag,obj,src,extraSearch,kind){
 const sections=Array.isArray(obj)?obj:sectionsOf(obj);
 const flatText=sections.flatMap(s=>s.lines).join(" ");
 const summary=(sections[0]?.lines[0]||"").slice(0,240);
 return{name,tag,sections,summary,src:src||null,kind:kind||null,img:kind?imgFor(kind,name):null,credit:kind?creditFor(kind,name):null,
  planta:kind==="mapas"?imgFor("plantas",name):null,plantaCredit:kind==="mapas"?creditFor("plantas",name):null,
  search:(name+" "+tag+" "+flatText+" "+(extraSearch||"")).toLowerCase()};}
function sources(list){if(!Array.isArray(list)||!list.length)return"";
 const links=list.map(s=>{const u=typeof s==="string"?s:(s.url||"");
   const t=typeof s==="string"?u:(s.titulo||s.title||s.rotulo||u);
   return isUrl(u)?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`:""})
  .filter(Boolean).slice(0,22);
 return links.length?`<div class="game-sources"><h4>Fontes</h4>${links.join("")}</div>`:"";}
function cards(items,fn){return `<div class="game-grid">${items.map(fn).join("")||'<section class="panel">Nada encontrado.</section>'}</div>`;}
function toolbar(filters){return `<div class="toolbar"><input id="game-search" type="search" placeholder="Buscar…" value="${esc(query)}" aria-label="Buscar">
 <div class="chips">${filters.map(f=>`<button class="chip ${filter===f?"on":""}" data-gfilter="${esc(f)}">${esc(f)}</button>`).join("")}</div></div>`;}
function bindToolbar(render){const i=$("#game-search");if(i)i.oninput=()=>{query=i.value;render();const n=$("#game-search");n.focus();n.setSelectionRange(n.value.length,n.value.length);};
 $$("[data-gfilter]").forEach(b=>b.onclick=()=>{filter=b.dataset.gfilter;render();});}
function head(title,sub){return `<div class="page-head"><p class="eyebrow">${esc(GAMES[game].name)}</p><h2>${esc(title)}</h2><p class="page-sub">${esc(sub)}</p></div>`;}
function detail(it){return `<section class="panel game-detail"><button class="ghost-btn" id="game-back">← Voltar</button>
 ${it.tag?`<span class="tag">${esc(it.tag)}</span>`:""}<h3>${esc(it.name)}</h3>
 ${it.img?`<figure class="game-figure"><img src="${esc(it.img)}" alt="${esc(it.name)}" loading="lazy">${it.credit?`<figcaption>Imagem: ${esc(it.credit)}</figcaption>`:""}</figure>`:""}
 ${it.kind==="mapas"&&it.img?`<p><button class="primary" id="game-open-board">Abrir no Board editável</button></p>`:""}
 ${it.sections.map(s=>`<div class="game-section"><h4>${esc(s.title)}</h4>
  ${s.lines.length>1?`<ul>${s.lines.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:`<p>${esc(s.lines[0]||"")}</p>`}</div>`).join("")}
 ${sources(it.src||allSources())}</section>`;}
function bindBack(render){const b=$("#game-back");if(b)b.onclick=()=>{selected=null;render();};}

/* ---------- normalização por jogo ---------- */
function heroesOf(){
 if(game==="deadlock")return (DB.deadlock.herois.lista||[]).map(h=>
  item(h.nome||h.name,h.tipo_valve_pt_br||"",h,h.fontes,"","herois"));
 if(game==="marvel")return Object.entries(DB.marvel.herois_por_funcao||{}).flatMap(([role,list])=>
  list.map(h=>item(h.nome||h.name,role,h,h.fontes,"","herois")));
 if(game==="lol")return [...(DB.lol.campeoes||[]).map(c=>
   item(c.nome,(c.posicao||"").split("/")[0],c,DB.lol.fontes,c.classe+" "+c.posicao,"campeoes")),
  ...(DB.lol.itens||[]).map(i=>item(i.nome,"Item · "+i.categoria,i,DB.lol.fontes,"","itens"))];
 if(game==="fortnite"){const w=DB.fortnite.weapons||{};
  const guns=(w.guns||[]).map(x=>item(x.name||x.nome,"Armas",x,null,"","itens"));
  const special=[...(w.marvel_and_special||[]),...(w.unvaulted_items||[]),...(w.new_gizmos_reported||[]),
   ...((DB.fortnite.vehicles_and_mobility||{}).mobility_items||[])]
   .map(x=>typeof x==="string"?item(x,"Itens e mobilidade",[{title:"Resumo",lines:[x]}],null,"","itens")
     :item(x.name||x.nome||"Item","Itens e mobilidade",x,null,"","itens"));
  return [...guns,...special].filter(x=>x.name);}
 return[];}
function mapsOf(){
 if(game==="deadlock"){const m=DB.deadlock.mapa;
  return [item(m.nome,"Mapa único · 3 lanes",m,DB.deadlock.fontes_gerais,"","mapas")];}
 if(game==="marvel")return [...(DB.marvel.mapas_core_6v6||[]),...(DB.marvel.mapas_outros_arcade_evento_social||[])]
  .map(m=>item(m.nome,m.modo||"",m,m.fontes,"","mapas"));
 if(game==="lol")return (DB.lol.mapas||[]).map(m=>item(m.nome,m.jogadores+" · "+m.modo,m,m.fontes,"","mapas"));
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
  ].filter(s=>s.lines.length),DB.fortnite.sources,m.name_en,"mapas");
  const locs=(m.named_locations||[]).map(l=>item(l.name_pt||l.name_en||l.nome||"Local",
   "Local nomeado"+(l.chest_spawn_spots_reported!=null?" · "+l.chest_spawn_spots_reported+" pontos de baú relatados":""),
   [{title:"Notas",lines:cleanLines(l.notes)},{title:"Região",lines:cleanLines(l.region)},
    ...(l.name_en&&l.name_pt&&l.name_en!==l.name_pt?[{title:"Nome em inglês",lines:[l.name_en]}]:[]),
    ...(l.chest_spawn_spots_reported!=null?[{title:"Pontos de baú relatados",lines:[String(l.chest_spawn_spots_reported)]}]:[])
   ].filter(s=>s.lines.length),DB.fortnite.sources,l.name_en,"locais"));
  return [main,...locs];}
 return[];}
function academyOf(){
 if(game==="deadlock")return [...Object.entries(DB.deadlock.mapa||{})
   .filter(([k])=>k!=="nome").map(([k,v])=>item(label(k),"Guia do mapa",v)),
  item("Itens da loja — 156 + 17 lendários","Loja",DB.deadlock.itens_loja)];
 if(game==="marvel")return [...(DB.marvel.modos||[]).map(m=>item(m.nome,"Modo de jogo",m,m.fontes)),
  item("Kits médicos (health packs)","Fundamentos",DB.marvel.health_packs_geral)];
 if(game==="lol")return (DB.lol.academia||[]).map(a=>
  item(a.nome,"Academia",[{title:"Detalhes",lines:a.linhas}],a.fontes));
 if(game==="fortnite")return [item("Temporada atual","Temporada",DB.fortnite.season),
  item("Loot e baús","Loot",DB.fortnite.loot),
  item("Rotas e rotações","Rotação",DB.fortnite.rotations_and_routes),
  item("Veículos e mobilidade","Mobilidade",DB.fortnite.vehicles_and_mobility)];
 return[];}
function allSources(){return game==="deadlock"?DB.deadlock.fontes_gerais:game==="marvel"?DB.marvel.fontes:game==="lol"?DB.lol.fontes:DB.fortnite.sources;}
function sentSources(){return (DB[game]&&DB[game].fontes_enviadas)||[];}
function sentSourcesHtml(){const list=sentSources();if(!list.length)return"";
 const drive=DB[game].pasta_drive_enviada;
 return `<section class="panel"><h3>Fontes enviadas — ${esc(GAMES[game].name)} (${list.length})</h3>
 <p class="muted">Links enviados em 16/12/2026, cruzados com os dados do site. Divergências e fontes desatualizadas estão marcadas; nada foi somado ou inventado.</p>
 ${drive?`<p><a href="${esc(drive.url)}" target="_blank" rel="noopener noreferrer">${esc(drive.rotulo)} ↗</a></p>`:""}
 <div class="sent-sources">${list.map(s=>`<div class="sent-source${s.nota?" has-note":""}">
  <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.rotulo)} ↗</a>
  <span class="muted">${esc(s.url)}</span>${s.nota?`<p class="source-note">⚠ ${esc(s.nota)}</p>`:""}</div>`).join("")}</div></section>`;}
function uncertainties(){return game==="deadlock"?DB.deadlock.incertezas_globais:game==="fortnite"?DB.fortnite.uncertainties_and_conflicts:game==="lol"?DB.lol.meta.incertezas_gerais:(DB.marvel.meta||{}).incertezas_gerais;}

/* ---------- Board editável por jogo (como o do Overwatch) ---------- */
let boardMap=null,board=null,boardTool="move",boardPin=null,boardMarker="kit",boardColor="#38BDF8",
 boardView={scale:1,x:0,y:0},boardLayers={pins:true,routes:true,markers:true,grid:false},routeDraft=null,boardUndo=[];
const MARKERS={deadlock:[["kit","✚ Cura"],["loja","🛒 Loja"],["objetivo","◎ Objetivo"],["perigo","⚠ Perigo"]],
 marvel:[["kit","✚ Kit médico"],["objetivo","◎ Objetivo"],["flanco","➤ Flanco"],["perigo","⚠ Perigo"]],
 fortnite:[["bau","🧰 Baú"],["cofre","🔐 Cofre"],["veiculo","🚗 Veículo"],["perigo","⚠ Perigo"]],
 lol:[["ward","👁 Sentinela"],["objetivo","◎ Objetivo"],["buff","🔵 Buff"],["perigo","⚠ Perigo"]]};
function storeGet(k,d){try{return JSON.parse(localStorage.getItem(k)||"null")??d}catch{return d}}
function storeSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
function boardKey(){return game+"|"+(boardMap?boardMap.name:"");}
function loadBoard(){const all=storeGet("otc-game-boards",{});
 board=all[boardKey()]||{pins:[],routes:[],markers:[]};boardUndo=[];routeDraft=null;boardView={scale:1,x:0,y:0};}
function saveBoard(){const all=storeGet("otc-game-boards",{});all[boardKey()]=board;storeSet("otc-game-boards",all);}
function pushUndo(){boardUndo.push(JSON.stringify(board));if(boardUndo.length>40)boardUndo.shift();}
function bindBoardBtn(){const b=$("#game-open-board");if(b)b.onclick=()=>{boardMap=selected;loadBoard();view="board";render();window.scrollTo(0,0);};}
function renderBoard(){
 if(!boardMap){view="maps";renderList("maps");return;}
 const palette=heroesOf().filter(h=>h.img&&!(h.tag||"").startsWith("Item"));
 const markers=MARKERS[game]||MARKERS.marvel;
 root().innerHTML=head("Board — "+boardMap.name,"Arraste para mover · scroll/pinça para zoom · desenhe rotas, coloque pins e marcadores. Salva neste navegador e na sua conta.")+
 `<section class="panel gboard">
 <div class="gboard-bar">
  <button class="ghost-btn" id="gb-back">← Mapas</button>
  ${[["move","✋ Mover"],["route","➤ Rota"],["pin","📌 Pin"],["marker","✚ Marcador"],["erase","🧽 Apagar"]]
   .map(([t,l])=>`<button class="chip ${boardTool===t?"on":""}" data-gbtool="${t}">${l}</button>`).join("")}
  <label class="gb-color">Cor <input type="color" id="gb-color" value="${boardColor}"></label>
  <select id="gb-marker" aria-label="Tipo de marcador">${markers.map(([v,l])=>`<option value="${v}" ${boardMarker===v?"selected":""}>${l}</option>`).join("")}</select>
  <span class="gb-zoom"><button id="gb-zout" aria-label="Diminuir zoom">−</button><b id="gb-zlabel">100%</b><button id="gb-zin" aria-label="Aumentar zoom">+</button><button id="gb-zfit">Ajustar</button></span>
  <button class="ghost-btn" id="gb-undo">↩ Desfazer</button>
  <button class="ghost-btn" id="gb-clear">Limpar</button>
  <button class="ghost-btn" id="gb-png">Exportar PNG</button>
 </div>
 <div class="gboard-layers">Camadas:
  ${[["pins","Pins"],["routes","Rotas"],["markers","Kits/Baús e marcadores"],["grid","Grade"]]
   .map(([k,l])=>`<label><input type="checkbox" data-gblayer="${k}" ${boardLayers[k]?"checked":""}> ${l}</label>`).join("")}
  <span class="muted" id="gb-hint"></span></div>
 <div class="gboard-palette" id="gb-palette" ${boardTool==="pin"?"":"hidden"}>
  ${palette.map(h=>`<button class="gb-pal ${boardPin===h.name?"on":""}" data-gbpin="${esc(h.name)}" title="${esc(h.name)}"><img src="${esc(h.img)}" alt=""><span>${esc(h.name)}</span></button>`).join("")||'<span class="muted">Sem imagens de pins neste jogo.</span>'}
 </div>
 <div class="gboard-stage" id="gb-stage"><div class="gboard-world" id="gb-world">
  <img id="gb-img" src="${esc(boardMap.planta||boardMap.img)}" alt="${esc(boardMap.name)}" draggable="false">
  <svg id="gb-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none"></svg>
  <div id="gb-pins"></div>
 </div></div>
 ${(boardMap.plantaCredit||boardMap.credit)?`<p class="muted">Imagem do mapa: ${esc(boardMap.plantaCredit||boardMap.credit)}</p>`:""}
 <div class="gboard-save"><input id="gb-title" placeholder="Nome da estratégia (ex.: rota inicial, defesa do ponto)">
 <button class="primary" id="gb-save">Salvar estratégia deste Board</button></div>
 </section>`;
 bindBoard(palette);
 if(window.applyI18n)window.applyI18n();}
function boardDraw(){
 const world=$("#gb-world"),img=$("#gb-img");if(!world||!img)return;
 world.style.transform=`translate(${boardView.x}px,${boardView.y}px) scale(${boardView.scale})`;
 const zl=$("#gb-zlabel");if(zl)zl.textContent=Math.round(boardView.scale*100)+"%";
 const svg=$("#gb-svg");
 const routes=boardLayers.routes?board.routes.map((r,i)=>
  `<polyline data-gberase="route:${i}" points="${r.pts.map(p=>p[0]*1000+","+p[1]*1000).join(" ")}" fill="none" stroke="${esc(r.color)}" stroke-width="${5/boardView.scale}" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>`).join(""):"";
 const draft=routeDraft&&routeDraft.length?`<polyline points="${routeDraft.map(p=>p[0]*1000+","+p[1]*1000).join(" ")}" fill="none" stroke="${boardColor}" stroke-width="${5/boardView.scale}" stroke-dasharray="10 7" stroke-linecap="round"/>`+
  routeDraft.map(p=>`<circle cx="${p[0]*1000}" cy="${p[1]*1000}" r="${7/boardView.scale}" fill="${boardColor}"/>`).join(""):"";
 const grid=boardLayers.grid?Array.from({length:9},(_,i)=>`<line x1="${(i+1)*100}" y1="0" x2="${(i+1)*100}" y2="1000" stroke="#ffffff" stroke-opacity=".14"/><line x1="0" y1="${(i+1)*100}" x2="1000" y2="${(i+1)*100}" stroke="#ffffff" stroke-opacity=".14"/>`).join(""):"";
 svg.innerHTML=grid+routes+draft;
 const pins=$("#gb-pins");const icons=Object.fromEntries((MARKERS[game]||[]).map(([v,l])=>[v,l.split(" ")[0]]));
 pins.innerHTML=(boardLayers.pins?board.pins.map((p,i)=>`<button class="gb-pin" data-gberase="pin:${i}" title="${esc(p.name)}" style="left:${p.x*100}%;top:${p.y*100}%">${p.img?`<img src="${esc(p.img)}" alt="">`:"📌"}</button>`).join(""):"")+
  (boardLayers.markers?board.markers.map((m,i)=>`<button class="gb-marker" data-gberase="marker:${i}" title="${esc(m.type)}" style="left:${m.x*100}%;top:${m.y*100}%">${icons[m.type]||"✚"}</button>`).join(""):"");
 const hint=$("#gb-hint");
 if(hint)hint.textContent={move:"Arraste o mapa; scroll dá zoom no cursor.",
  route:"Clique nos pontos da rota; clique duplo ou Enter conclui, Esc cancela.",
  pin:boardPin?"Clique no mapa para colocar "+boardPin+".":"Escolha um pin na paleta e clique no mapa.",
  marker:"Clique no mapa para marcar. Você posiciona — nada é inventado.",
  erase:"Clique num pin, marcador ou rota para apagar."}[boardTool]||"";}
function bindBoard(palette){
 const stage=$("#gb-stage"),world=$("#gb-world"),img=$("#gb-img");
 const fit=()=>{const r=stage.getBoundingClientRect(),iw=img.naturalWidth||16,ih=img.naturalHeight||9;
  const w=Math.min(r.width,900),h=w*ih/iw;world.style.width=w+"px";world.style.height=h+"px";
  stage.style.height=Math.min(h+8,Math.max(320,innerHeight*.72))+"px";
  boardView={scale:1,x:(r.width-w)/2,y:4};boardDraw();};
 if(img.complete&&img.naturalWidth)fit();else img.onload=fit;
 addEventListener("resize",()=>{if($("#gb-stage"))fit();},{once:true});
 $("#gb-back").onclick=()=>{saveBoard();view="maps";selected=boardMap;render();};
 $$("[data-gbtool]").forEach(b=>b.onclick=()=>{boardTool=b.dataset.gbtool;renderBoard();});
 $$("[data-gblayer]").forEach(c=>c.onchange=()=>{boardLayers[c.dataset.gblayer]=c.checked;boardDraw();});
 $$("[data-gbpin]").forEach(b=>b.onclick=()=>{boardPin=b.dataset.gbpin;renderBoard();});
 $("#gb-color").oninput=e=>{boardColor=e.target.value;boardDraw();};
 $("#gb-marker").onchange=e=>boardMarker=e.target.value;
 const zoomAt=(cx,cy,f)=>{const ns=Math.min(6,Math.max(.4,boardView.scale*f)),k=ns/boardView.scale;
  boardView.x=cx-(cx-boardView.x)*k;boardView.y=cy-(cy-boardView.y)*k;boardView.scale=ns;boardDraw();};
 $("#gb-zin").onclick=()=>{const r=stage.getBoundingClientRect();zoomAt(r.width/2,r.height/2,1.25);};
 $("#gb-zout").onclick=()=>{const r=stage.getBoundingClientRect();zoomAt(r.width/2,r.height/2,.8);};
 $("#gb-zfit").onclick=fit;
 $("#gb-undo").onclick=()=>{const u=boardUndo.pop();if(u){board=JSON.parse(u);saveBoard();boardDraw();}};
 $("#gb-clear").onclick=()=>{if(confirm("Limpar pins, rotas e marcadores deste mapa?")){pushUndo();board={pins:[],routes:[],markers:[]};saveBoard();boardDraw();}};
 $("#gb-save").onclick=()=>{const t=$("#gb-title").value.trim()||("Estratégia — "+boardMap.name);
  const all=storeGet("otc-game-strategies",{});all[game]=all[game]||[];
  all[game].unshift({id:Date.now()+"",title:t,map:boardMap.name,board:JSON.parse(JSON.stringify(board)),createdAt:new Date().toISOString()});
  storeSet("otc-game-strategies",all);saveBoard();alert("Estratégia salva em Estratégias ("+GAMES[game].name+").");};
 $("#gb-png").onclick=()=>exportBoardPng(img);
 const toNorm=e=>{const r=world.getBoundingClientRect();
  return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))];};
 const finishRoute=()=>{if(routeDraft&&routeDraft.length>1){pushUndo();board.routes.push({color:boardColor,pts:routeDraft});saveBoard();}
  routeDraft=null;boardDraw();};
 stage.onwheel=e=>{e.preventDefault();const r=stage.getBoundingClientRect();
  zoomAt(e.clientX-r.left,e.clientY-r.top,e.deltaY<0?1.12:1/1.12);};
 stage.ondblclick=e=>{if(boardTool==="route"){e.preventDefault();finishRoute();}};
 stage.onkeydown=e=>{if(e.key==="Enter")finishRoute();if(e.key==="Escape"){routeDraft=null;boardDraw();}};
 stage.tabIndex=0;
 const pointers=new Map();let drag=null,pinch=null;
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===2){const p=[...pointers.values()];pinch={d:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),s:boardView.scale};drag=null;return;}
  drag={x:e.clientX,y:e.clientY,vx:boardView.x,vy:boardView.y,moved:false};};
 stage.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&pointers.size===2){const p=[...pointers.values()],r=stage.getBoundingClientRect();
   const d=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);
   zoomAt((p[0][0]+p[1][0])/2-r.left,(p[0][1]+p[1][1])/2-r.top,(pinch.s*(d/pinch.d))/boardView.scale);return;}
  if(drag&&(boardTool==="move"||e.pointerType==="touch"&&boardTool==="move")){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>3)drag.moved=true;
   boardView.x=drag.vx+dx;boardView.y=drag.vy+dy;boardDraw();}};
 stage.onpointerup=e=>{pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;
  const wasDrag=drag&&drag.moved;drag=null;if(wasDrag)return;
  if(boardTool==="move")return;
  const eraseEl=e.target.closest&&e.target.closest("[data-gberase]");
  if(boardTool==="erase"){if(!eraseEl)return;const [kind,i]=eraseEl.dataset.gberase.split(":");
   pushUndo();board[{pin:"pins",route:"routes",marker:"markers"}[kind]].splice(+i,1);saveBoard();boardDraw();return;}
  const [x,y]=toNorm(e);
  if(boardTool==="route"){routeDraft=routeDraft||[];routeDraft.push([x,y]);boardDraw();}
  else if(boardTool==="pin"){if(!boardPin){alert("Escolha um pin na paleta primeiro.");return;}
   const h=palette.find(p=>p.name===boardPin);pushUndo();
   board.pins.push({name:boardPin,img:h?h.img:null,x,y});saveBoard();boardDraw();}
  else if(boardTool==="marker"){pushUndo();board.markers.push({type:boardMarker,x,y});saveBoard();boardDraw();}};
 stage.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null;pinch=null;};
 boardDraw();}
function exportBoardPng(img){const c=document.createElement("canvas");
 c.width=img.naturalWidth||1600;c.height=img.naturalHeight||900;const x=c.getContext("2d");
 x.drawImage(img,0,0,c.width,c.height);
 if(boardLayers.routes)for(const r of board.routes){x.strokeStyle=r.color;x.lineWidth=Math.max(3,c.width/320);
  x.lineJoin=x.lineCap="round";x.beginPath();r.pts.forEach((p,i)=>i?x.lineTo(p[0]*c.width,p[1]*c.height):x.moveTo(p[0]*c.width,p[1]*c.height));x.stroke();}
 const done=()=>{const a=document.createElement("a");a.download=slugify(game+"-"+boardMap.name)+"-board.png";
  a.href=c.toDataURL("image/png");a.click();};
 const pins=boardLayers.pins?board.pins:[];
 if(!pins.length)return done();
 let left=pins.length;
 pins.forEach(p=>{if(!p.img){if(--left===0)done();return;}
  const im=new Image();im.onload=()=>{const s=c.width/18;x.save();x.beginPath();
   x.arc(p.x*c.width,p.y*c.height,s/2,0,7);x.clip();x.drawImage(im,p.x*c.width-s/2,p.y*c.height-s/2,s,s);x.restore();
   if(--left===0)done();};im.onerror=()=>{if(--left===0)done();};im.src=p.img;});}


/* ---------- telas ---------- */
function renderHome(){const g=GAMES[game],hs=heroesOf(),ms=mapsOf();
 root().innerHTML=`<section class="home-banner game-banner"><div class="banner-copy">
 <p class="banner-eyebrow">${esc(g.tag)}</p><h1>${esc(g.name)}</h1>
 <p>${esc(g.mapSub)} ${esc(g.heroSub)}</p>
 <div class="hero-actions"><button class="primary" data-ggo="maps">Explorar mapas</button>
 <button class="banner-secondary" data-ggo="heroes">Consultar ${esc(g.heroesLabel.toLowerCase())}</button></div></div>
 ${ms[0]&&ms[0].img?`<div class="banner-art" aria-hidden="true"><img src="${esc(ms[0].img)}" alt="">
 <div class="banner-heroes">${hs.filter(h=>h.img).slice(0,3).map(h=>`<img src="${esc(h.img)}" alt="">`).join("")}</div></div>`:""}</section>
 <div class="home-stats">
  <div class="stat-card"><b>${ms.length}</b><span>Mapas e locais</span></div>
  <div class="stat-card"><b>${hs.length}</b><span>${esc(g.heroStat||g.heroesLabel)}</span></div>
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
 ${x.img?`<img class="game-card-img" src="${esc(x.img)}" alt="" loading="lazy">`:""}
 ${x.tag?`<span class="tag">${esc(x.tag)}</span>`:""}<h3>${esc(x.name)}</h3>
 <p class="muted">${esc(x.summary)}${x.summary.length>=240?"…":""}</p></button>`;}
function renderList(kind){
 const isHero=kind==="heroes",items=isHero?heroesOf():mapsOf();
 if(selected){root().innerHTML=head(isHero?GAMES[game].heroesLabel:"Mapas","")+detail(selected);
  bindBack(()=>renderList(kind));bindBoardBtn();return;}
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
function renderStrategies(){
 const all=storeGet("otc-game-strategies",{});const saved=all[game]||[];
 const oldKey="otc-game-notes-"+game;let notes=storeGet(oldKey,[]);
 root().innerHTML=head("Estratégias","Boards e anotações de "+GAMES[game].name+" — salvos neste navegador e na sua conta quando logado.")+
 `<section class="panel"><h3>Nova anotação</h3><input id="gn-title" placeholder="Título" style="width:100%">
 <textarea id="gn-body" rows="4" placeholder="Plano, rota, composição, itens…" style="width:100%"></textarea>
 <button class="primary" id="gn-save">Salvar anotação</button></section>
 <div class="section-head"><h2>Boards salvos</h2><p>Abra para continuar editando no mapa.</p></div>`+
 cards(saved,(n,i)=>`<section class="panel game-card"><span class="tag">${esc(n.map||"")}</span><h3>${esc(n.title)}</h3>
 <p class="muted">${(n.board?.pins||[]).length} pins · ${(n.board?.routes||[]).length} rotas · ${(n.board?.markers||[]).length} marcadores</p>
 <button class="primary" data-gbopen="${i}">Abrir no Board</button>
 <button class="ghost-btn" data-gbdel="${i}">Excluir</button></section>`)+
 `<div class="section-head"><h2>Anotações</h2></div>`+
 cards(notes,(n,i)=>`<section class="panel game-card"><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>
 <button class="ghost-btn" data-gdel="${i}">Excluir</button></section>`);
 $("#gn-save").onclick=()=>{const t=$("#gn-title").value.trim(),b=$("#gn-body").value.trim();if(!t&&!b)return;
  notes.unshift({title:t||"Sem título",body:b});storeSet(oldKey,notes);renderStrategies();};
 $$("[data-gdel]").forEach(b=>b.onclick=()=>{notes.splice(+b.dataset.gdel,1);storeSet(oldKey,notes);renderStrategies();});
 $$("[data-gbdel]").forEach(b=>b.onclick=()=>{saved.splice(+b.dataset.gbdel,1);all[game]=saved;storeSet("otc-game-strategies",all);renderStrategies();});
 $$("[data-gbopen]").forEach(b=>b.onclick=()=>{const n=saved[+b.dataset.gbopen];
  boardMap=mapsOf().find(m=>m.name===n.map)||mapsOf()[0];board=JSON.parse(JSON.stringify(n.board||{pins:[],routes:[],markers:[]}));
  boardUndo=[];routeDraft=null;boardView={scale:1,x:0,y:0};saveBoard();view="board";render();window.scrollTo(0,0);});}
function render(){if(game==="overwatch")return;
 if(!DB){root().innerHTML='<section class="panel">Carregando dados do jogo…</section>';return;}
 ({home:renderHome,maps:()=>renderList("maps"),heroes:()=>renderList("heroes"),academy:renderAcademy,strategies:renderStrategies,board:renderBoard}[view]||renderHome)();
 if(window.applyI18n)window.applyI18n();}
function go(v){view=v;query="";filter="Todos";selected=null;
 $$("main").forEach(m=>m.hidden=m.id!=="view-games");
 $$("#main-nav button[data-view]").forEach(b=>b.classList.toggle("active",
  b.dataset.view===({home:"home",maps:"library",board:"library",heroes:"heroes",academy:"academy",strategies:"strategies"}[v])));
 render();window.scrollTo(0,0);}
async function load(){if(DB)return DB;const v=window.ASSET_V||"2026-12-16-14";
 const [r,ra]=await Promise.all([fetch("/data/games.json?v="+v),fetch("/games-assets/manifest.json?v="+v).catch(()=>null)]);
 if(!r.ok)throw new Error("games.json "+r.status);DB=await r.json();
 if(ra&&ra.ok)ASSETS=await ra.json().catch(()=>({}));return DB;}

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
