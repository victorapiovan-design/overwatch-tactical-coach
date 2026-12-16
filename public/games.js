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
 deadlock:{name:"Deadlock",accent:"#C8A24A",accent2:"#7C3AED",tag:"Nova York oculta · MOBA de tiro",heroesLabel:"Heróis",kicker:"Ritual, almas e três lanes",homeTitle:"Domine a Cursed Apple",homeText:"Rotas, objetivos, lojas e heróis em um centro tático feito para planejar cada lane.",
  heroSub:"44 heróis, 4 habilidades cada, e 173 itens da loja com imagem.",heroStat:"Heróis e itens",mapSub:"Cursed Apple: 3 lanes, jungle, urn, Mid-Boss, lojas e cura."},
 fortnite:{name:"Fortnite",accent:"#38BDF8",accent2:"#A78BFA",tag:"Battle Royale · Fortnite Infinite: Season 1",heroesLabel:"Itens",kicker:"Queda, loot e rotação",homeTitle:"Conquiste Barrier Bay",homeText:"Locais, baús, cofres, armas e rotações para decidir a queda e o endgame.",
  heroSub:"Armas e itens da temporada + 64 armas dos arquivos do jogo.",mapSub:"Barrier Bay / Baía da Barreira: locais, baús, rotas e rotações."},
 marvel:{name:"Marvel Rivals",accent:"#F87171",accent2:"#38BDF8",tag:"Hero shooter 6v6 · Season 11.5",heroesLabel:"Heróis",kicker:"Heróis, flancos e objetivos",homeTitle:"Monte sua equipe de heróis",homeText:"Plantas, kits médicos, rotas e composições 6v6 com identidade própria.",
  heroSub:"56 heróis por função, com habilidades resumidas.",mapSub:"50 subáreas com planta vista de cima, foto do local, rotas e kits médicos."},
 lol:{name:"League of Legends",accent:"#0AC8B9",accent2:"#C8AA6E",tag:"MOBA 5v5 · Patch 26.24",heroesLabel:"Campeões",heroStat:"Campeões e itens",kicker:"Draft, selva e objetivos épicos",homeTitle:"Leia o Rift antes do draft",homeText:"Campeões, itens, rotas, buffs e objetivos para planejar os cinco papéis.",
  heroSub:"173 campeões, itens lendários e 109 componentes/consumíveis.",mapSub:"Summoner's Rift e ARAM: rotas, selva, objetivos e timers."}};
let game=localStorage.getItem("otc-game")||"overwatch"; if(!GAMES[game])game="overwatch";
let DB=null,ASSETS={},view="home",query="",filter="Todos",selected=null,switchSeq=0;
const root=()=>$("#games-root");
const slugify=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function assetKey(a,name){const sl=slugify(name);if(a[sl]||a[name])return a[sl]?sl:name;
 const k=Object.keys(a).filter(k=>sl.endsWith("-"+k)||sl===k||sl.includes(k)).sort((x,y)=>y.length-x.length)[0];return k||null;}
function imgFor(kind,name){const a=(ASSETS[game]||{})[kind]||{};const k=assetKey(a,name);const f=k?a[k]:null;
 return f?"/games-assets/"+game+"/"+f+"?v="+(window.ASSET_V||""):null;}
function creditFor(kind,name){const a=((ASSETS[game]||{}).creditos||{})[kind]||{};const k=assetKey(a,name);return k?a[k]:null;}

/* ---------- texto humano a partir do JSON (sem chaves cruas) ---------- */
const SKIP=new Set(["fontes","sources","fonte","source","url","confidence","incertezas","uncertainties",
 "uncertainties_and_conflicts","id","slot","name_en","name_pt","nome","name","funcao","mode","modo",
 "variantes","fonte_relatorio_drive","habilidades_relatorio_drive","classe_arquivos_relatorio_drive",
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
 examples:"Exemplos",count:"Quantidade",uncertainty:"Incerteza",posicao:"Posição",titulo:"Título",descricao_oficial_en:"Descrição oficial (EN)",vida_relatada:"Vida relatada",apelido_en:"Frase do herói (EN)",habilidades_detalhe:"Habilidades (detalhe)",habilidades_detalhe_en:"Habilidades (detalhe, EN)",stats_base:"Stats base",locais_42_html:"Locais nomeados (42 no mapa)",classe:"Classe (Riot)",ouro:"Ouro",stats:"Stats",efeito:"Efeito",categoria:"Categoria",jogadores:"Jogadores",layout:"Layout",rotas_objetivos:"Rotas, áreas e objetivos",linhas:"Detalhes"};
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
/* Padrão Marvel (referência Drive 16/12/2026): planta central + fotos dos
   locais ao redor, ligadas por linhas; o Board abre sobre a planta. */
function galleryOf(it){
 const ms=mapsOf();let gal=[];
 if(game==="marvel"){
  if(it.img)gal.push({name:it.name+" — foto do local",img:it.img,target:it.name});
  gal.push(...ms.filter(m=>m.tag&&m.tag===it.tag&&m.name!==it.name&&m.img)
   .map(m=>({name:m.name,img:m.img,target:m.name})));
 }else if(game==="fortnite"){
  gal=ms.filter(m=>m.name!==it.name&&m.img).map(m=>({name:m.name,img:m.img,target:m.name}));
 }else if(game==="deadlock"){
  gal=((DB.deadlock.mapa||{}).variantes||[]).map(v=>({name:v.nome,img:imgFor("mapas",v.imagem),desc:v.descricao}));
  if(it.img)gal.push({name:"Arte do mapa",img:it.img});
 }else if(game==="lol"){
  gal=ms.filter(m=>m.name!==it.name&&m.img).map(m=>({name:m.name,img:m.img,target:m.name}));
 }
 return gal.filter(g=>g.img).slice(0,8);}
function mapPattern(it){
 const st=variantState(it),base=st.vs[st.baseIdx],ov=st.overlayIdx>=0?st.vs[st.overlayIdx]:null;
 const gal=galleryOf(it),half=Math.ceil(gal.length/2),left=gal.slice(0,half),right=gal.slice(half);
 const card=(g,side)=>`<button class="map-loc ${side}" ${g.target?`data-gloc="${esc(g.target)}"`:"disabled"}
  title="${esc(g.name)}"><img src="${esc(g.img)}" alt="" loading="lazy"><span>${esc(g.name)}</span></button>`;
 return `<div class="map-variant-bar">
  <label>Modelo do mapa <select id="map-variant">${st.vs.map((v,i)=>`<option value="${i}" ${i===st.baseIdx?"selected":""}>${esc(v.label)}</option>`).join("")}</select></label>
  <label>Sobrepor outro modelo <select id="map-overlay"><option value="-1">Nenhum</option>${st.vs.map((v,i)=>`<option value="${i}" ${i===st.overlayIdx?"selected":""}>${esc(v.label)}</option>`).join("")}</select></label>
  <label>Opacidade da sobreposição <input type="range" id="map-overlay-op" min="5" max="95" value="${Math.round(st.op*100)}"></label>
 </div>
 <div class="map-pattern">
  <div class="map-locs left">${left.map(g=>card(g,"left")).join("")}</div>
  <figure class="map-planta"><figcaption class="map-planta-cap">${esc(base.label)}</figcaption>
   <span class="map-planta-wrap"><img src="${esc(variantImg(it,base))}" alt="Mapa de ${esc(it.name)}">
   ${ov?`<img class="map-planta-overlay" src="${esc(variantImg(it,ov))}" alt="" style="opacity:${st.op}">`:""}</span>
   ${base.desc?`<figcaption>${esc(base.desc)}</figcaption>`:""}
   ${base.credit?`<figcaption>Imagem: ${esc(base.credit)}</figcaption>`:""}
   <button class="primary" id="game-open-board">Abrir no Board editável</button></figure>
  <div class="map-locs right">${right.map(g=>card(g,"right")).join("")}</div></div>
  ${gal.length?`<p class="muted map-locs-note">Locais do mapa — clique numa foto para abrir o local.</p>`:""}`;}
function detail(it){
 const isMap=it.kind==="mapas"&&it.img;
 const visual=isMap?mapPattern(it):it.img?`<figure class="game-figure kind-${esc(it.kind||"geral")}"><span class="game-figure-stage"><img src="${esc(it.img)}" alt="${esc(it.name)}" loading="lazy"></span>${it.credit?`<figcaption>Imagem: ${esc(it.credit)}</figcaption>`:""}</figure>`:`<div class="game-detail-mark" aria-hidden="true">${esc(GAMES[game].name.slice(0,1))}</div>`;
 const sections=it.sections.map((sec,i)=>`<article class="game-section ${i===0?"lead":""}"><h4>${esc(sec.title)}</h4>
  ${sec.lines.length>1?`<ul>${sec.lines.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:`<p>${esc(sec.lines[0]||"")}</p>`}</article>`).join("");
 return `<section class="panel game-detail game-detail-${esc(it.kind||"geral")}">
 <div class="game-detail-top"><button class="ghost-btn" id="game-back">← Voltar</button>${it.tag?`<span class="tag">${esc(it.tag)}</span>`:""}</div>
 <div class="game-detail-head"><p class="banner-eyebrow">${esc(GAMES[game].name)}</p><h3>${esc(it.name)}</h3>
 ${it.summary?`<p class="game-detail-summary">${esc(it.summary)}${it.summary.length>=240?"…":""}</p>`:""}</div>
 ${isMap?visual+`<div class="game-sections">${sections}</div>`:`<div class="game-detail-layout"><aside class="game-detail-visual">${visual}</aside><div class="game-sections">${sections}</div></div>`}
 ${sources(it.src||allSources())}</section>`;}
function bindGallery(kind){
 const mv=$("#map-variant"),mo=$("#map-overlay"),mop=$("#map-overlay-op");
 if(selected&&mv){const k=game+"|"+selected.name;
  mv.onchange=()=>{detailVariant[k]=+mv.value;saveVariantState(selected);renderList(kind);};
  if(mo)mo.onchange=()=>{detailOverlay[k]=+mo.value;saveVariantState(selected);renderList(kind);};
  if(mop)mop.oninput=()=>{detailOverlayOp[k]=mop.value/100;saveVariantState(selected);
   const o=$(".map-planta-overlay");if(o)o.style.opacity=detailOverlayOp[k];};}
 $$("[data-gloc]").forEach(b=>b.onclick=()=>{
  const t=mapsOf().find(m=>m.name===b.dataset.gloc);if(t){selected=t;renderList(kind);window.scrollTo(0,0);}});}
function bindBack(render){const b=$("#game-back");if(b)b.onclick=()=>{selected=null;render();};}

/* ---------- normalização por jogo ---------- */
function heroesOf(){
 if(game==="deadlock")return [...(DB.deadlock.herois.lista||[]).map(h=>
  item(h.nome||h.name,h.tipo_valve_pt_br||"",h,h.fontes,"","herois")),
  ...(DB.deadlock.itens_lista||[]).map(i=>item(i.nome,"Item · "+i.categoria,
   [{title:"Custo",lines:[i.custo]},{title:"Categoria",lines:[i.categoria]},
    ...(i.descricao?[{title:"Descrição",lines:[i.descricao]}]:[])],null,"","itens"))];
 if(game==="marvel")return Object.entries(DB.marvel.herois_por_funcao||{}).flatMap(([role,list])=>
  list.map(h=>item(h.nome||h.name,role,h,h.fontes,"","herois")));
 if(game==="lol")return [...(DB.lol.campeoes||[]).map(c=>
   item(c.nome,(c.posicao||"").split("/")[0],c,DB.lol.fontes,c.classe+" "+c.posicao,"campeoes")),
  ...(DB.lol.itens||[]).map(i=>item(i.nome,"Item · "+i.categoria,i,DB.lol.fontes,"","itens")),
  ...(DB.lol.itens_componentes||[]).map(i=>item(i.nome,"Item · "+i.categoria,i,DB.lol.fontes,"","itens"))];
 if(game==="fortnite"){const w=DB.fortnite.weapons||{};
  const guns=(w.guns||[]).map(x=>item(x.name||x.nome,"Armas",x,null,"","itens"));
  const special=[...(w.marvel_and_special||[]),...(w.unvaulted_items||[]),...(w.new_gizmos_reported||[]),
   ...((DB.fortnite.vehicles_and_mobility||{}).mobility_items||[])]
   .map(x=>typeof x==="string"?item(x,"Itens e mobilidade",[{title:"Resumo",lines:[x]}],null,"","itens")
     :item(x.name||x.nome||"Item","Itens e mobilidade",x,null,"","itens"));
  const arquivo=(DB.fortnite.itens_arquivo||[]).map(x=>item(x.nome,"Arquivo do jogo · "+x.tipo,
   [{title:"Raridade",lines:[x.raridade]},{title:"Descrição",lines:[x.descricao].filter(Boolean)},
    {title:"Stats",lines:[x.stats].filter(Boolean)},
    {title:"Aviso",lines:["Arma dos arquivos do jogo (fn-api.cc) — pode não estar no loot atual da temporada."]}]
   .filter(sec=>sec.lines.length),null,"","itens"));
  return [...guns,...special,...arquivo].filter(x=>x.name);}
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
   {title:"Locais nomeados (42 no mapa)",lines:cleanLines(m.locais_42_html)},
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
   .filter(([k])=>k!=="nome"&&k!=="variantes").map(([k,v])=>item(label(k),"Guia do mapa",v)),
  item("Itens da loja — 156 + 17 lendários","Loja",DB.deadlock.itens_loja),
  item("Heróis recomendados para iniciantes","Heróis",[{title:"Relatados pelos guias",lines:cleanLines(DB.deadlock.herois.recomendados_para_iniciantes_relatados)},
   {title:"Nota",lines:["Recomendação relatada nas fontes da pesquisa — confira a ficha de cada herói antes de escolher."]} ],DB.deadlock.herois.fontes),
  item("Kit universal — movimento e defesa","Fundamentos",[{title:"Todos os heróis",lines:cleanLines(DB.deadlock.herois.kit_universal_pt_br)}],DB.deadlock.herois.fontes),
  item("Tipos de herói (sem fila de função)","Composições",[
   {title:"Contagem relatada por tipo",lines:Object.entries(DB.deadlock.herois.contagem_por_tipo_relatada||{}).map(([k,v])=>k+": "+v)},
   {title:"Como montar",lines:cleanLines(DB.deadlock.herois.nota_funcoes_pt_br)}],DB.deadlock.herois.fontes)];
 if(game==="marvel")return [...(DB.marvel.modos||[]).map(m=>item(m.nome,"Modo de jogo",m,m.fontes)),
  item("Kits médicos (health packs)","Fundamentos",DB.marvel.health_packs_geral),
  item("Funções — Vanguarda, Duelista e Estrategista","Composições",
   Object.entries(DB.marvel.herois_por_funcao||{}).map(([role,list])=>({title:role+" ("+list.length+")",
    lines:[list.map(h=>h.nome).join(", ")]}))),
  item("Mapas core 6v6 por modo","Mapas",(DB.marvel.modos||[]).filter(m=>(m.mapas_core||[]).length)
   .map(m=>({title:m.nome,lines:m.mapas_core}))),
  item("Mapas no competitivo da Season 11.5","Mapas",[{title:"Competitivo",
   lines:(DB.marvel.mapas_core_6v6||[]).filter(m=>m.competitivo_11_5).map(m=>m.nome+" — "+m.modo)}])];
 if(game==="lol"){const pos={},cls={};
  for(const c of DB.lol.campeoes||[]){for(const x of String(c.posicao||"").split("/"))pos[x]=(pos[x]||0)+1;
   cls[c.classe]=(cls[c.classe]||0)+1;}
  return [...(DB.lol.academia||[]).map(a=>
   item(a.nome,"Academia",[{title:"Detalhes",lines:a.linhas}],a.fontes)),
   item("Posições — Top, Jungle, Mid, ADC e Suporte","Composições",[
    {title:"Campeões por posição habitual (flex conta em mais de uma)",
     lines:Object.entries(pos).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+": "+v)},
    {title:"Nota",lines:["Posição habitual relatada no patch — não é classificação oficial da Riot; muitos campeões são flex."]}],DB.lol.fontes),
   item("Classes dos campeões","Campeões",[{title:"Contagem por classe",
    lines:Object.entries(cls).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+": "+v)}],DB.lol.fontes),
   item("Mapas e modos","Mapas",(DB.lol.mapas||[]).map(m=>({title:m.nome,lines:[m.jogadores+" · "+m.modo]}))),
   item("Itens lendários por categoria","Itens",Object.entries((DB.lol.itens||[]).reduce((a,i)=>{
     (a[i.categoria]=a[i.categoria]||[]).push(i.nome);return a;},{}))
    .map(([k,v])=>({title:k+" ("+v.length+")",lines:[v.join(", ")]})))];}
 if(game==="fortnite")return [item("Temporada atual","Temporada",DB.fortnite.season),
  item("Loot e baús","Loot",DB.fortnite.loot),
  item("Rotas e rotações","Rotação",DB.fortnite.rotations_and_routes),
  item("Veículos e mobilidade","Mobilidade",DB.fortnite.vehicles_and_mobility),
  item("Bosses e drops relatados","Bosses",[{title:"Bosses",lines:cleanLines(DB.fortnite.bosses)}],DB.fortnite.sources),
  item("Arsenal da temporada — resumo","Armas",[
   {title:"Resumo do arsenal",lines:cleanLines(DB.fortnite.weapons.pool_summary)},
   {title:"Hotfix de 10/12/2026",lines:cleanLines(DB.fortnite.weapons.hotfix_2026_12_10_summary)},
   {title:"Nota sobre dano e raridade",lines:cleanLines(DB.fortnite.weapons.note)}],DB.fortnite.sources),
  item("Locais nomeados da ilha","Mapas",[{title:"Locais",
   lines:(DB.fortnite.map.named_locations||[]).map(l=>l.name_pt||l.name_en)}],DB.fortnite.sources)];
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

/* ---------- variantes de mapa (modelos da web, pessoa escolhe) ---------- */
const V=(label,file,credit,desc)=>({label,file,credit,desc});
const GC="Gamecoach (gamecoach.gg) — uso livre com crédito e link · arte do mapa © do estúdio";
function variantsOf(it){
 const n=it.name;
 if(game==="deadlock")return [
  V("Objetivos (Guardians/Walkers/Patron)","mapa-variante-objetivos.webp",GC,"Planta desenhada com todas as defesas e o Mid-Boss."),
  V("Lojas","mapa-variante-lojas.webp",GC,"Onde fica cada loja do mapa."),
  V("Lanes / rotas","mapa-variante-lanes.webp",GC,"Caminhos das 3 lanes: York, Broadway e Greenwich."),
  V("Callouts","mapa-variante-callouts.webp",GC,"Nomes das lanes para comunicação."),
  V("Minimapa limpo (alta resolução)","mapa-variante-minimapa.webp","Deadlock Handbook (deadlockhandbook.com) · imagem © Valve","Minimapa do jogo sem anotações, para desenhar por cima."),
  V("Ruas — base limpa 2048px","mapa-variante-ruas.webp","Deadlock Labs (deadlocklabs.gg) · mapa © Valve","Minimapa pós-City Never Sleeps em alta resolução, sem anotações."),
  V("Túneis / underground","mapa-variante-tuneis.webp","Deadlock Labs (deadlocklabs.gg) · mapa © Valve","Camada subterrânea alinhada: lojas secretas, Mid-Boss, teleporters. Sobreponha sobre Ruas."),
  V("Distritos (oficial Valve)","mapa-variante-distritos.webp","Valve Corporation — playdeadlock.com/cityneversleeps","Mapa ilustrado oficial dos 4 distritos (referência, sem escala do minimapa)."),
  V("Lane Broadway (oficial Valve)","mapa-variante-broadway.webp","Valve Corporation — playdeadlock.com/cityneversleeps","Uptown, Times Square e Downtown."),
  V("Lane Greenwich (oficial Valve)","mapa-variante-greenwich.webp","Valve Corporation — playdeadlock.com/cityneversleeps","Umbria, Central Park e Brownstones."),
  V("Lane York (oficial Valve)","mapa-variante-york.webp","Valve Corporation — playdeadlock.com/cityneversleeps","Stock Exchange, Seaport e Fairfax."),
  V("Minimapa do jogo (colorido)",null,it.credit||"Deadlock Wiki · © Valve","Modelo anterior, com ícones do jogo.")];
 if(game==="lol"&&/Summoner/.test(n))return [
  V("Objetivos (Dragon/Baron/Herald)","mapa-rift-objetivos.webp",GC,"Pits e lados azul/vermelho."),
  V("Selva (camps)","mapa-rift-selva.webp",GC,"Todos os acampamentos da selva."),
  V("Torres e inibidores","mapa-rift-torres.webp",GC,"Estruturas dos dois times."),
  V("Callouts","mapa-rift-callouts.webp",GC,"Nomes das áreas do mapa."),
  V("Swiftplay","mapa-rift-swiftplay.webp",GC,"Objetivos no modo Swiftplay."),
  V("Clash","mapa-rift-clash.webp",GC,"Objetivos no Clash."),
  V("Oficial limpo (Data Dragon)",null,it.credit||"Riot Games · Data Dragon","Minimapa oficial sem anotações.")];
 if(game==="lol"&&/Howling/.test(n))return [
  V("ARAM (relíquias de cura)","mapa-abyss-aram.webp",GC,"Health Relics e lados."),
  V("Torres e inibidores","mapa-abyss-torres.webp",GC,"Estruturas da ponte."),
  V("Callouts","mapa-abyss-callouts.webp",GC,"Nomes das áreas."),
  V("ARAM: Mayhem","mapa-abyss-mayhem.webp",GC,"Objetivos do Mayhem."),
  V("Oficial limpo (Data Dragon)",null,it.credit||"Riot Games · Data Dragon","Minimapa oficial sem anotações.")];
 if(game==="fortnite"&&/Barreira|Barrier/.test(n))return [
  V("Ilha sem rótulos","map/barrier-bay.webp","Epic Games via fortnite-api.com","Mapa oficial limpo — baús e POIs vêm nas camadas do Board."),
  V("POIs rotulados (EN)","map/barrier-bay-pois.webp","Epic Games via fortnite-api.com","Locais nomeados escritos no mapa."),
  V("Arte aérea oficial","map/barrier-bay-aerial.webp","Epic Games","Vista aérea da ilha.")];
 if(game==="marvel"&&it.planta)return [
  V("Planta vista de cima",null,it.plantaCredit,"Planta do mapa."),
  V("Foto do local","__img__",it.credit,"Arte/foto do local.")];
 return it.img?[V("Mapa",null,it.credit||"","")]:[];}
function variantImg(it,v){if(!v)return it.planta||it.img;
 if(v.file==="__img__")return it.img;
 if(!v.file)return it.planta||it.img;
 return "/games-assets/"+game+"/"+v.file+"?v="+(window.ASSET_V||"");}
let detailVariant={},detailOverlay={},detailOverlayOp={};
function variantState(it){const vs=variantsOf(it);const k=game+"|"+it.name;
 const saved=storeGet("otc-map-variants",{})[k]||{};
 return{vs,base:vs[Math.min(detailVariant[k]??saved.base??0,vs.length-1)]||vs[0],
  baseIdx:Math.min(detailVariant[k]??saved.base??0,vs.length-1),
  overlayIdx:detailOverlay[k]??saved.overlay??-1,op:detailOverlayOp[k]??saved.op??.55};}
function saveVariantState(it){const k=game+"|"+it.name;const all=storeGet("otc-map-variants",{});
 all[k]={base:detailVariant[k]??0,overlay:detailOverlay[k]??-1,op:detailOverlayOp[k]??.55};
 storeSet("otc-map-variants",all);}

/* ---------- pontos integrados (camadas ligáveis, como no Overwatch) ---------- */
/* Posições lidas do mapa oficial/relatos — aproximadas e rotuladas como tal. */
const P=(x,y,label,icon,color,note)=>({x,y,label,icon,color,note:note||""});
function integratedLayers(it){
 if(game==="fortnite"&&/Barreira|Barrier/.test(it.name)){
  const pois=[
   ["Antenas Nevadas (Signal Summit)",0.478,0.133,48],
   ["Spa Vitaminado (Ripe Retreat)",0.333,0.191,35],
   ["Porto Predatório (Biters Bay)",0.198,0.264,38],
   ["Lágrimas Lendárias (Weeping Waters)",0.512,0.273,76],
   ["Estação Glup (Slurp Station)",0.641,0.253,55],
   ["Bananal Tropical (Peely's Point)",0.36,0.375,53],
   ["Recife das Ruínas (Ruins Reef)",0.176,0.389,30],
   ["Artefatos da Fenda (Rifted Relics)",0.565,0.462,80],
   ["Cidade do Muro (Wallside Watch)",0.723,0.456,71],
   ["Ponto Picante (Flaming Fields)",0.16,0.533,51],
   ["Comilândia (Hungry Heights)",0.337,0.577,90],
   ["Posto Piupiu (Burdies)",0.677,0.615,45],
   ["Bairro do Buraco (Pitcher's Pit)",0.543,0.64,46],
   ["Férias Floridas (Bluebell Bluffs)",0.337,0.776,63]];
  return[
   {id:"pois",label:"Locais nomeados (POIs)",on:true,pts:pois.map(([l,x,y])=>P(x,y,l,"📍","#38BDF8"))},
   {id:"baus",label:"Baús por local (contagem relatada)",on:true,pts:pois.filter(p=>p[3]).map(([l,x,y,c])=>
     P(x+.018,y+.022,c+" pontos de baú — "+l,"🧰","#F59E0B","Pontos de spawn de baú nos arquivos do jogo (v44.00) a até 250m do centro do POI; coordenadas do dump fortnite-api.com calibradas no mapa oficial."))},
   {id:"raros",label:"Baús raros (8 relatados)",on:true,pts:[
     P(.205,.245,"Baú raro — Biters Bay (tubarão mecânico) 1/2","⭐","#A78BFA"),P(.185,.275,"Baú raro — Biters Bay 2/2","⭐","#A78BFA"),
     P(.135,.295,"Baú raro — barco a sudoeste de Biters Bay","⭐","#A78BFA"),P(.145,.405,"Baú raro — oeste/sudoeste de Ruins Reef","⭐","#A78BFA"),
     P(.355,.355,"Baú raro — Peely's Point (ponta norte)","⭐","#A78BFA"),P(.50,.315,"Baú raro — ilha ao sul de Weeping Waters","⭐","#A78BFA"),
     P(.575,.445,"Baú raro — Rifted Relics (maior edifício)","⭐","#A78BFA"),P(.715,.435,"Baú raro — parede norte de Wallside Watch","⭐","#A78BFA")]},
   {id:"cofres",label:"Cofres / Vaults (6 marcadores do jogo)",on:true,pts:[
     P(0.514,0.197,"Infinity Vault — 227m SE de Signal Summit","🔐","#F87171"),
     P(0.699,0.421,"Infinity Vault — 132m NO de Wallside Watch","🔐","#F87171"),
     P(0.188,0.41,"Infinity Vault — 74m SE de Ruins Reef","🔐","#F87171"),
     P(0.22,0.531,"Infinity Vault — 185m E de Flaming Fields","🔐","#F87171"),
     P(0.567,0.666,"Infinity Vault — 106m SE de Pitcher's Pit","🔐","#F87171"),
     P(0.362,0.773,"Infinity Vault — 75m E de Bluebell Bluffs","🔐","#F87171")]},
   {id:"ruinas",label:"Infinite Ruins (8)",on:true,pts:[
     P(0.466,0.216,"Infinite Ruins — NO de Weeping Waters","🏛","#A78BFA"),
     P(0.263,0.324,"Infinite Ruins — SE de Biters Bay","🏛","#A78BFA"),
     P(0.621,0.38,"Infinite Ruins — NE de Rifted Relics","🏛","#A78BFA"),
     P(0.432,0.39,"Infinite Ruins — E de Peely's Point","🏛","#A78BFA"),
     P(0.374,0.505,"Infinite Ruins — NE de Hungry Heights","🏛","#A78BFA"),
     P(0.62,0.518,"Infinite Ruins — SE de Rifted Relics","🏛","#A78BFA"),
     P(0.4,0.658,"Infinite Ruins — SE de Hungry Heights","🏛","#A78BFA"),
     P(0.254,0.673,"Infinite Ruins — SO de Hungry Heights","🏛","#A78BFA")]},
   {id:"bosses",label:"Bosses",on:true,pts:[
     P(.37,.40,"Boss Wall Warden Peely — Peely's Point","👑","#F87171"),P(.15,.55,"Boss Joey Caliente — Flaming Fields (perambula)","👑","#F87171"),
     P(.545,.645,"Boss Wall Warden Brite Bomber — Pitcher's Pit","👑","#F87171")]},
   {id:"veiculos",label:"Veículos e mobilidade",on:false,pts:[
     P(.68,.625,"Veículos/posto relatados — Burdies","🚗","#34D399"),P(.175,.285,"Barcos — Biters Bay","⛵","#34D399"),
     P(.34,.60,"Rio p/ rotação de barco — Hungry Heights","⛵","#34D399")]}];}
 if(game==="deadlock")return[
  {id:"objetivos",label:"Objetivos (Patron/Mid-Boss/Urna)",on:true,pts:[
   P(.50,.10,"Patron — base de cima","◎","#F87171"),P(.50,.88,"Patron — base de baixo","◎","#38BDF8"),
   P(.50,.47,"Mid-Boss (esgotos, centro)","👹","#A78BFA"),P(.16,.50,"Soul Urn — lado York (primeira)","🏺","#F59E0B"),
   P(.84,.50,"Soul Urn — lado Greenwich","🏺","#F59E0B")]},
  {id:"lojas",label:"Lojas",on:true,pts:[
   P(.30,.40,"Loja da lane York (cima)","🛒","#34D399"),P(.70,.40,"Loja da lane Greenwich (cima)","🛒","#34D399"),
   P(.50,.36,"Loja da lane Broadway (cima)","🛒","#34D399"),P(.30,.58,"Loja da lane York (baixo)","🛒","#34D399"),
   P(.70,.58,"Loja da lane Greenwich (baixo)","🛒","#34D399"),P(.50,.62,"Loja da lane Broadway (baixo)","🛒","#34D399"),
   P(.38,.50,"Loja secreta (subterrâneo)","🕵","#A78BFA"),P(.62,.50,"Loja secreta (subterrâneo)","🕵","#A78BFA")]},
  {id:"cura",label:"Cura / fontes",on:false,pts:[
   P(.50,.13,"Fonte da base de cima","✚","#34D399"),P(.50,.85,"Fonte da base de baixo","✚","#34D399")]}];
 if(game==="lol"&&/Summoner/.test(it.name))return[
  {id:"objetivos",label:"Objetivos épicos",on:true,pts:[
   P(.345,.315,"Voidgrubs 8:00 · Herald 15:00 · Baron 20:00","👑","#A78BFA"),
   P(.655,.685,"Dragon 5:00 (respawn 5:00)","🐉","#F87171"),
   P(.30,.36,"Rift Scuttler — rio de cima 2:55","🦀","#38BDF8"),P(.70,.64,"Rift Scuttler — rio de baixo 2:55","🦀","#38BDF8")]},
  {id:"buffs",label:"Buffs da selva",on:true,pts:[
   P(.30,.58,"Blue Sentinel (azul) 0:55","🔵","#38BDF8"),P(.43,.68,"Red Brambleback (vermelho) 0:55","🔴","#F87171"),
   P(.57,.32,"Red Brambleback inimigo","🔴","#F87171"),P(.70,.42,"Blue Sentinel inimigo","🔵","#38BDF8")]},
  {id:"wards",label:"Wards / visão (spots clássicos)",on:false,pts:[
   P(.36,.34,"Ward — entrada do pit do Baron","👁","#F59E0B"),P(.64,.66,"Ward — entrada do pit do Dragon","👁","#F59E0B"),
   P(.42,.42,"Ward — tri-bush rio/mid (cima)","👁","#F59E0B"),P(.58,.58,"Ward — tri-bush rio/mid (baixo)","👁","#F59E0B"),
   P(.16,.30,"Ward — rio do top","👁","#F59E0B"),P(.84,.70,"Ward — rio do bot","👁","#F59E0B")]}];
 if(game==="lol"&&/Howling/.test(it.name))return[
  {id:"reliquias",label:"Relíquias de cura",on:true,pts:[
   P(.30,.62,"Health Relic","✚","#34D399"),P(.50,.50,"Health Relic (centro)","✚","#34D399"),P(.70,.38,"Health Relic","✚","#34D399")]}];
 return[];}

/* ---------- Board editável completo (mesmo sistema do Overwatch) ---------- */
let boardMap=null,board=null,boardTool="move",boardPin=null,boardMarker="kit",
 boardView={scale:1,x:0,y:0},boardLayers={},routeDraft=null,boardUndo=[],boardRedo=[],
 boardHub="editor",boardTeam="ally",boardPinScale=1,selPin=null,selDraw=new Set(),
 drawStyle={color:"#38BDF8",width:4,opacity:1,fill:false,routeType:"principal"},
 editorOpts={grid:false,guides:false,snap:false},numberSeq=1,drawingNow=null,boardAR=1,
 palQuery="",stageIdx=0,simTimer=null;
const MARKERS={deadlock:[["kit","✚ Cura"],["loja","🛒 Loja"],["objetivo","◎ Objetivo"],["perigo","⚠ Perigo"],["ward","👁 Visão"]],
 marvel:[["kit","✚ Kit médico"],["objetivo","◎ Objetivo"],["flanco","➤ Flanco"],["perigo","⚠ Perigo"]],
 fortnite:[["bau","🧰 Baú"],["raro","⭐ Baú raro"],["cofre","🔐 Cofre"],["boss","👑 Boss"],["veiculo","🚗 Veículo"],["perigo","⚠ Perigo"]],
 lol:[["ward","👁 Sentinela"],["objetivo","◎ Objetivo"],["buff","🔵 Buff"],["perigo","⚠ Perigo"]]};
const TOOLS=[["move","✋ Mover"],["select","⬚ Selecionar"],["pen","🖊 Caneta"],["pencil","✏️ Lápis"],
 ["marker","🖍 Marcador"],["eraser","🧽 Borracha"],["line","╱ Linha"],["arrow","➤ Seta"],
 ["curved","↪ Seta curva"],["rect","▭ Retângulo"],["circle","◯ Círculo"],["polygon","⬠ Polígono"],
 ["text","T Texto"],["number","① Numeração"],["route","🛣 Rota"],["pin","📌 Pin"],["mark","✚ Marcador do jogo"]];
function storeGet(k,d){try{return JSON.parse(localStorage.getItem(k)||"null")??d}catch{return d}}
function storeSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
function boardKey(){return game+"|"+(boardMap?boardMap.name:"");}
function emptyBoard(){return{pins:[],routes:[],markers:[],drawings:[],stages:[]};}
function loadBoard(){const all=storeGet("otc-game-boards",{});
 board={...emptyBoard(),...(all[boardKey()]||{})};
 boardUndo=[];boardRedo=[];routeDraft=null;drawingNow=null;selPin=null;selDraw=new Set();
 boardView={scale:1,x:0,y:0};stageIdx=0;
 boardLayers={pins:true,routes:true,markers:true,drawings:true};
 for(const l of integratedLayers(boardMap))boardLayers[l.id]=l.on;}
function saveBoard(){const all=storeGet("otc-game-boards",{});all[boardKey()]=board;storeSet("otc-game-boards",all);}
function pushUndo(){boardUndo.push(JSON.stringify(board));if(boardUndo.length>60)boardUndo.shift();boardRedo=[];}
function bindBoardBtn(){const b=$("#game-open-board");if(b)b.onclick=()=>{boardMap=selected;loadBoard();view="board";render();window.scrollTo(0,0);};}
function boardPalette(){return heroesOf().filter(h=>h.img&&!(h.tag||"").startsWith("Item"));}
function hubHtml(palette){
 if(boardHub==="camadas"){const integ=integratedLayers(boardMap);
  const rows=[["pins","Pins ("+board.pins.length+")"],["drawings","Desenhos ("+board.drawings.length+")"],
   ["routes","Rotas ("+board.routes.length+")"],["markers","Marcadores ("+board.markers.length+")"],
   ...integ.map(l=>[l.id,l.label+" ("+l.pts.length+")"])];
  return `<h3>Camadas do mapa</h3>
   <div class="chips"><button class="chip" id="gb-lay-all">Tudo</button><button class="chip" id="gb-lay-none">Nada</button></div>
   ${rows.map(([k,l])=>`<label class="gb-layer-row"><input type="checkbox" data-gblayer="${k}" ${boardLayers[k]?"checked":""}> ${esc(l)}</label>`).join("")}
   <p class="muted">Pontos integrados lidos do mapa oficial e dos relatos — posições aproximadas, clique num ponto para ver o detalhe.</p>
   <div id="gb-info" class="muted"></div>`;}
 if(boardHub==="herois"){const shown=palette.filter(h=>h.name.toLowerCase().includes(palQuery.toLowerCase()));
  return `<h3>${game==="fortnite"?"Itens (pins)":"Heróis (pins)"}</h3>
   <div class="chips"><button class="chip ${boardTeam==="ally"?"on":""}" data-gbteam="ally">Aliado</button>
   <button class="chip ${boardTeam==="enemy"?"on":""}" data-gbteam="enemy">Inimigo</button></div>
   <input id="gb-pal-search" type="search" placeholder="Buscar…" value="${esc(palQuery)}">
   <div class="gboard-palette wrap">${shown.map(h=>`<button class="gb-pal ${boardPin===h.name?"on":""}" data-gbpin="${esc(h.name)}" title="${esc(h.name)}"><img src="${esc(h.img)}" alt=""><span>${esc(h.name)}</span></button>`).join("")||'<span class="muted">Nada encontrado.</span>'}</div>
   <p class="muted">Toque no ${game==="fortnite"?"item":"herói"} e depois no mapa. Arraste pins; clique num pin para editar.</p>
   <div id="gb-pin-editor">${selPin!=null&&board.pins[selPin]?pinEditorHtml():""}</div>
   <button class="ghost-btn" id="gb-clear-pins">Limpar pins</button>`;}
 if(boardHub==="simular")return `<h3>Simulador</h3>
   <button class="primary" id="gb-stage-add">+ Etapa (captura pins/desenhos)</button>
   <div>${board.stages.map((s,i)=>`<div class="gb-stage-row ${i===stageIdx?"on":""}">
    <button data-gbstage="${i}">${i+1}. ${esc(s.name)}</button><small>${s.time||0}s</small>
    <button data-gbstage-up="${i}">↑</button><button data-gbstage-down="${i}">↓</button>
    <button data-gbstage-dup="${i}">⧉</button><button data-gbstage-del="${i}">✕</button></div>`).join("")
    ||'<p class="muted">Nenhuma etapa. Monte a formação e capture.</p>'}</div>
   <label>Nome da etapa <input id="gb-stage-name" placeholder="Ex.: Setup inicial"></label>
   <label>Tempo (s) <input id="gb-stage-time" type="number" min="0" value="${board.stages.length*10}"></label>
   <div class="chips"><button class="chip" id="gb-sim-play">▶ Animar</button><button class="chip" id="gb-sim-stop">⏹ Parar</button></div>
   <p class="muted">A animação move os pins entre as etapas (keyframes), como no Overwatch.</p>`;
 if(boardHub==="exportar")return `<h3>Exportar</h3>
   <input id="gb-title" placeholder="Nome da estratégia" style="width:100%">
   <button class="primary" id="gb-save">Salvar estratégia deste Board</button>
   <div class="chips"><button class="chip" id="gb-png">PNG</button><button class="chip" id="gb-pdf">PDF</button>
   <button class="chip" id="gb-json">JSON</button></div>
   <label class="chip">Importar JSON<input type="file" id="gb-import" accept=".json" hidden></label>
   <p class="muted">PNG/PDF incluem modelo escolhido, sobreposição, camadas ligadas, desenhos e pins.</p>`;
 return `<h3>Editor</h3><div class="tool-grid">
  ${TOOLS.map(([t,l])=>`<button class="chip gb-tool ${boardTool===t?"on":""}" data-gbtool="${t}">${l}</button>`).join("")}</div>
  <label>Cor <input type="color" id="gb-color" value="${drawStyle.color}"></label>
  <label>Espessura <input type="range" id="gb-width" min="1" max="14" value="${drawStyle.width}"></label>
  <label>Opacidade <input type="range" id="gb-opacity" min="10" max="100" value="${drawStyle.opacity*100}"></label>
  <label><input type="checkbox" id="gb-fill" ${drawStyle.fill?"checked":""}> Preenchimento</label>
  <label>Tipo de rota <select id="gb-route-type">${["principal","alternativa","flanco","retirada","rotação","avanço","defesa","recuo","retake"]
   .map(t=>`<option ${drawStyle.routeType===t?"selected":""}>${t}</option>`).join("")}</select></label>
  <label>Marcador do jogo <select id="gb-marker">${(MARKERS[game]||[]).map(([v,l])=>`<option value="${v}" ${boardMarker===v?"selected":""}>${l}</option>`).join("")}</select></label>
  <div class="chips">
   <button class="chip" id="gb-undo">↩ Desfazer</button><button class="chip" id="gb-redo">↪ Refazer</button>
   <button class="chip" id="gb-dup">⧉ Duplicar</button><button class="chip" id="gb-group">Agrupar</button>
   <button class="chip" id="gb-ungroup">Desagrupar</button><button class="chip" id="gb-lock">🔒 Bloquear</button>
   <button class="chip" id="gb-hide">👁 Ocultar</button><button class="chip" id="gb-del">🗑 Excluir</button>
   <button class="chip ${editorOpts.grid?"on":""}" id="gb-grid">Grade</button>
   <button class="chip ${editorOpts.guides?"on":""}" id="gb-guides">Guias</button>
   <button class="chip ${editorOpts.snap?"on":""}" id="gb-snap">Snap</button>
   <button class="chip" id="gb-clear">Limpar tudo</button></div>
  <p class="muted" id="gb-hint"></p>
  <p class="muted">Selecionar: arraste uma caixa. Atalhos: Ctrl+Z, Ctrl+Shift+Z, Ctrl+C/V, Delete, Esc.</p>`;}
function pinEditorHtml(){const p=board.pins[selPin];
 return `<section class="gb-pin-ed"><h4>${esc(p.name)}</h4>
  <input id="gb-pin-name" placeholder="Nome do jogador" value="${esc(p.player||"")}">
  <label><input type="checkbox" id="gb-pin-ult" ${p.ult?"checked":""}> Ultimate disponível</label>
  <input id="gb-pin-note" placeholder="Objetivo/observação" value="${esc(p.note||"")}">
  <label>Cor do pin <input type="color" id="gb-pin-color" value="${p.color||(p.team==="enemy"?"#F87171":"#38BDF8")}"></label>
  <label>Opacidade <input type="range" id="gb-pin-opacity" min="20" max="100" value="${(p.opacity??1)*100}"></label>
  <label>Tamanho <input type="range" id="gb-pin-size" min="28" max="72" value="${p.size||44}"></label>
  <button class="ghost-btn" id="gb-pin-del">Excluir pin</button></section>`;}
function renderBoard(){
 if(!boardMap){view="maps";renderList("maps");return;}
 const palette=boardPalette();const st=variantState(boardMap);
 const base=st.vs[st.baseIdx],ov=st.overlayIdx>=0?st.vs[st.overlayIdx]:null;
 root().innerHTML=head("Board — "+boardMap.name,"Mesmo sistema do Overwatch: hub de camadas/heróis/editor/simulador/exportar, zoom no cursor, arrastar para mover. Salva neste navegador e na sua conta.")+
 `<section class="panel gboard">
 <div class="gboard-bar">
  <button class="ghost-btn" id="gb-back">← Mapas</button>
  <label>Modelo do mapa <select id="gb-variant">${st.vs.map((v,i)=>`<option value="${i}" ${i===st.baseIdx?"selected":""}>${esc(v.label)}</option>`).join("")}</select></label>
  <label>Sobrepor <select id="gb-overlay"><option value="-1">Nenhum</option>${st.vs.map((v,i)=>`<option value="${i}" ${i===st.overlayIdx?"selected":""}>${esc(v.label)}</option>`).join("")}</select></label>
  <label>Opacidade <input type="range" id="gb-overlay-op" min="5" max="95" value="${Math.round(st.op*100)}"></label>
  <span class="gb-zoom"><button id="gb-zout" aria-label="Diminuir zoom">−</button><b id="gb-zlabel">100%</b><button id="gb-zin" aria-label="Aumentar zoom">+</button><button id="gb-zfit">Ajustar</button></span>
  <span class="gb-zoom">Ícones <button id="gb-pin-minus">−</button><b id="gb-pin-label">${Math.round(boardPinScale*100)}%</b><button id="gb-pin-plus">+</button></span>
  <button class="ghost-btn" id="gb-full">⛶ Tela cheia</button>
 </div>
 <p class="muted gb-variant-desc">${esc(base.desc||"")} ${base.credit?"· "+esc(base.credit):""}</p>
 <div class="gboard-layout">
  <div class="gboard-stage" id="gb-stage" tabindex="0"><div class="gboard-world" id="gb-world">
   <img id="gb-img" src="${esc(variantImg(boardMap,base))}" alt="${esc(boardMap.name)}" draggable="false">
   ${ov?`<img id="gb-img2" src="${esc(variantImg(boardMap,ov))}" alt="" draggable="false" style="opacity:${st.op}">`:""}
   <svg id="gb-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none"></svg>
   <div id="gb-pins"></div>
  </div></div>
  <aside class="gboard-hub">
   <div class="chips gb-hub-tabs">${[["camadas","Camadas"],["herois",game==="fortnite"?"Itens":"Heróis"],["editor","Editor"],["simular","Simular"],["exportar","Exportar"]]
    .map(([t,l])=>`<button class="chip ${boardHub===t?"on":""}" data-gbhub="${t}">${l}</button>`).join("")}</div>
   <div id="gb-hub-body">${hubHtml(palette)}</div>
  </aside>
 </div></section>`;
 bindBoard(palette);
 if(window.applyI18n)window.applyI18n();}
function drawingsSvg(){
 const H=1000*boardAR,X=x=>x*1000,Y=y=>y*H;let s="";
 if(editorOpts.grid){for(let i=1;i<10;i++)s+=`<line x1="${i*100}" y1="0" x2="${i*100}" y2="${H}" stroke="rgba(255,255,255,.18)"/><line x1="0" y1="${i*H/10}" x2="1000" y2="${i*H/10}" stroke="rgba(255,255,255,.18)"/>`;}
 if(editorOpts.guides)s+=`<line x1="500" y1="0" x2="500" y2="${H}" stroke="#38BDF8" stroke-dasharray="8 6"/><line x1="0" y1="${H/2}" x2="1000" y2="${H/2}" stroke="#38BDF8" stroke-dasharray="8 6"/>`;
 const arrow=(a,b,color)=>{const ang=Math.atan2(Y(b[1])-Y(a[1]),X(b[0])-X(a[0])),L=20;
  return `<polygon points="${X(b[0])},${Y(b[1])} ${X(b[0])-L*Math.cos(ang-.45)},${Y(b[1])-L*Math.sin(ang-.45)} ${X(b[0])-L*Math.cos(ang+.45)},${Y(b[1])-L*Math.sin(ang+.45)}" fill="${color}"/>`;};
 const drawOne=(d,i)=>{
  if(d.hidden)return"";const sel=selDraw.has(i),w=(d.width||4)*(sel?1.7:1)*(1000/900);
  const pts=d.pts.map(p=>X(p[0])+","+Y(p[1])).join(" ");
  const at=`stroke="${esc(d.color)}" stroke-width="${w}" opacity="${d.opacity??1}" fill="${d.fill?esc(d.color):"none"}" fill-opacity="${d.fill?.3:0}" data-gbdraw="${i}"`;
  if(["pen","pencil","marker","route"].includes(d.kind)){
   let o=`<polyline points="${pts}" ${at} fill="none" stroke-linecap="round" stroke-linejoin="round" ${d.kind==="route"?'stroke-dasharray="14 8"':""} ${d.kind==="marker"?'stroke-opacity=".55"':""}/>`;
   if(d.kind==="route"&&d.pts.length>1)o+=arrow(d.pts[d.pts.length-2],d.pts[d.pts.length-1],d.color);
   if(d.name&&d.pts[0])o+=`<text x="${X(d.pts[0][0])}" y="${Y(d.pts[0][1])-10}" font-size="17" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${esc(d.name)}</text>`;
   return o;}
  if(d.kind==="line"&&d.pts[1])return `<line x1="${X(d.pts[0][0])}" y1="${Y(d.pts[0][1])}" x2="${X(d.pts[1][0])}" y2="${Y(d.pts[1][1])}" ${at}/>`;
  if(d.kind==="arrow"&&d.pts[1])return `<line x1="${X(d.pts[0][0])}" y1="${Y(d.pts[0][1])}" x2="${X(d.pts[1][0])}" y2="${Y(d.pts[1][1])}" ${at}/>`+arrow(d.pts[0],d.pts[1],d.color);
  if(d.kind==="curved"&&d.pts[2]){const[a,c,b]=d.pts;
   return `<path d="M ${X(a[0])} ${Y(a[1])} Q ${X(c[0])} ${Y(c[1])} ${X(b[0])} ${Y(b[1])}" ${at} fill="none"/>`+arrow(c,b,d.color);}
  if(d.kind==="rect"&&d.pts[1]){const[a,b]=d.pts;
   return `<rect x="${Math.min(X(a[0]),X(b[0]))}" y="${Math.min(Y(a[1]),Y(b[1]))}" width="${Math.abs(X(b[0])-X(a[0]))}" height="${Math.abs(Y(b[1])-Y(a[1]))}" ${at}/>`;}
  if(d.kind==="circle"&&d.pts[1]){const[a,b]=d.pts;
   return `<ellipse cx="${(X(a[0])+X(b[0]))/2}" cy="${(Y(a[1])+Y(b[1]))/2}" rx="${Math.abs(X(b[0])-X(a[0]))/2}" ry="${Math.abs(Y(b[1])-Y(a[1]))/2}" ${at}/>`;}
  if(d.kind==="polygon")return `<polygon points="${pts}" ${at}/>`;
  if(d.kind==="text"&&d.pts[0])return `<text x="${X(d.pts[0][0])}" y="${Y(d.pts[0][1])}" font-size="${d.size||24}" fill="${esc(d.color)}" opacity="${d.opacity??1}" stroke="#000" stroke-width="3" paint-order="stroke">${esc(d.text||"")}</text>`;
  if(d.kind==="number"&&d.pts[0])return `<g><circle cx="${X(d.pts[0][0])}" cy="${Y(d.pts[0][1])}" r="16" fill="${esc(d.color)}"/><text x="${X(d.pts[0][0])}" y="${Y(d.pts[0][1])+6}" text-anchor="middle" font-size="17" font-weight="bold" fill="#14100a">${d.num}</text></g>`;
  return"";};
 if(boardLayers.drawings)s+=board.drawings.map(drawOne).join("");
 if(drawingNow&&drawingNow.kind!=="__box")s+=drawOne(drawingNow,-1);
 if(drawingNow&&drawingNow.kind==="__box"){const[a,b]=drawingNow.pts;
  s+=`<rect x="${Math.min(X(a[0]),X(b[0]))}" y="${Math.min(Y(a[1]),Y(b[1]))}" width="${Math.abs(X(b[0])-X(a[0]))}" height="${Math.abs(Y(b[1])-Y(a[1]))}" fill="rgba(56,189,248,.15)" stroke="#38BDF8" stroke-dasharray="6 4"/>`;}
 if(boardLayers.routes)board.routes.forEach((r,i)=>{
  s+=`<polyline data-gberase="route:${i}" points="${r.pts.map(p=>X(p[0])+","+Y(p[1])).join(" ")}" fill="none" stroke="${esc(r.color)}" stroke-width="6" stroke-dasharray="14 8" stroke-linecap="round" opacity=".95"/>`;
  if(r.pts.length>1)s+=arrow(r.pts[r.pts.length-2],r.pts[r.pts.length-1],r.color);});
 if(routeDraft&&routeDraft.length){
  s+=`<polyline points="${routeDraft.map(p=>X(p[0])+","+Y(p[1])).join(" ")}" fill="none" stroke="${drawStyle.color}" stroke-width="6" stroke-dasharray="10 7"/>`+
   routeDraft.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="8" fill="${drawStyle.color}"/>`).join("");}
 return s;}
function boardDraw(){
 const world=$("#gb-world"),img=$("#gb-img");if(!world||!img)return;
 world.style.transform=`translate(${boardView.x}px,${boardView.y}px) scale(${boardView.scale})`;
 const zl=$("#gb-zlabel");if(zl)zl.textContent=Math.round(boardView.scale*100)+"%";
 const svg=$("#gb-svg");svg.setAttribute("viewBox",`0 0 1000 ${1000*boardAR}`);
 svg.innerHTML=drawingsSvg();
 const pins=$("#gb-pins");const icons=Object.fromEntries((MARKERS[game]||[]).map(([v,l])=>[v,l.split(" ")[0]]));
 let html="";
 for(const l of integratedLayers(boardMap))if(boardLayers[l.id])
  html+=l.pts.map((p,i)=>`<button class="gb-integrated" data-gbint="${l.id}:${i}" title="${esc(p.label)}"
   style="left:${p.x*100}%;top:${p.y*100}%;--pc:${p.color};transform:translate(-50%,-50%) scale(${boardPinScale/boardView.scale})">${p.icon}</button>`).join("");
 if(boardLayers.pins)html+=board.pins.map((p,i)=>`<button class="gb-pin ${selPin===i?"sel":""}" data-gbpinel="${i}"
  title="${esc(p.name)}${p.player?" · "+esc(p.player):""}${p.ult?" · ULT":""}"
  style="left:${p.x*100}%;top:${p.y*100}%;width:${(p.size||44)*boardPinScale/boardView.scale}px;height:${(p.size||44)*boardPinScale/boardView.scale}px;opacity:${p.opacity??1};border-color:${p.color||(p.team==="enemy"?"#F87171":"#38BDF8")}">
  ${p.img?`<img src="${esc(p.img)}" alt="">`:"📌"}${p.ult?'<span class="gb-ult">ULT</span>':""}</button>`).join("");
 if(boardLayers.markers)html+=board.markers.map((m,i)=>`<button class="gb-marker" data-gberase="marker:${i}"
  title="${esc(m.type)}" style="left:${m.x*100}%;top:${m.y*100}%;transform:translate(-50%,-50%) scale(${boardPinScale/boardView.scale})">${icons[m.type]||"✚"}</button>`).join("");
 pins.innerHTML=html;
 const hint=$("#gb-hint");
 if(hint)hint.textContent={move:"Arraste o mapa ou um pin/desenho; scroll dá zoom no cursor.",
  select:"Arraste uma caixa para selecionar desenhos.",
  route:"Clique nos pontos da rota; clique duplo ou Enter conclui, Esc cancela.",
  polygon:"Clique nos vértices; clique duplo conclui.",
  pin:boardPin?"Clique no mapa para colocar "+boardPin+".":"Escolha no hub Heróis e clique no mapa.",
  mark:"Clique no mapa para marcar. Você posiciona — nada é inventado.",
  eraser:"Clique/arraste sobre pin, marcador ou desenho para apagar.",
  text:"Clique no mapa e digite o texto.",number:"Clique para numerar em sequência."}[boardTool]||"Arraste no mapa para desenhar.";}
function bindBoard(palette){
 const stage=$("#gb-stage"),world=$("#gb-world"),img=$("#gb-img");
 const fit=()=>{const r=stage.getBoundingClientRect(),iw=img.naturalWidth||16,ih=img.naturalHeight||9;
  boardAR=ih/iw;const w=Math.min(r.width,980),h=w*boardAR;
  world.style.width=w+"px";world.style.height=h+"px";
  stage.style.height=Math.min(h+8,Math.max(340,innerHeight*.78))+"px";
  boardView={scale:1,x:(r.width-w)/2,y:4};boardDraw();};
 if(img.complete&&img.naturalWidth)fit();else img.onload=fit;
 $("#gb-back").onclick=()=>{saveBoard();view="maps";selected=boardMap;render();};
 const k=game+"|"+boardMap.name;
 $("#gb-variant").onchange=e=>{detailVariant[k]=+e.target.value;saveVariantState(boardMap);renderBoard();};
 $("#gb-overlay").onchange=e=>{detailOverlay[k]=+e.target.value;saveVariantState(boardMap);renderBoard();};
 $("#gb-overlay-op").oninput=e=>{detailOverlayOp[k]=e.target.value/100;saveVariantState(boardMap);
  const o=$("#gb-img2");if(o)o.style.opacity=detailOverlayOp[k];};
 $$("[data-gbhub]").forEach(b=>b.onclick=()=>{boardHub=b.dataset.gbhub;renderBoard();});
 const zoomAt=(cx,cy,f)=>{const ns=Math.min(6,Math.max(.35,boardView.scale*f)),kk=ns/boardView.scale;
  boardView.x=cx-(cx-boardView.x)*kk;boardView.y=cy-(cy-boardView.y)*kk;boardView.scale=ns;boardDraw();};
 $("#gb-zin").onclick=()=>{const r=stage.getBoundingClientRect();zoomAt(r.width/2,r.height/2,1.25);};
 $("#gb-zout").onclick=()=>{const r=stage.getBoundingClientRect();zoomAt(r.width/2,r.height/2,.8);};
 $("#gb-zfit").onclick=fit;
 $("#gb-full").onclick=()=>stage.requestFullscreen?.();
 const setPinScale=v=>{boardPinScale=Math.min(2,Math.max(.5,v));
  $("#gb-pin-label").textContent=Math.round(boardPinScale*100)+"%";boardDraw();};
 $("#gb-pin-minus").onclick=()=>setPinScale(boardPinScale-.1);
 $("#gb-pin-plus").onclick=()=>setPinScale(boardPinScale+.1);
 /* hub: camadas */
 $$("[data-gblayer]").forEach(c=>c.onchange=()=>{boardLayers[c.dataset.gblayer]=c.checked;boardDraw();});
 const la=$("#gb-lay-all");if(la)la.onclick=()=>{Object.keys(boardLayers).forEach(x=>boardLayers[x]=true);renderBoard();};
 const ln=$("#gb-lay-none");if(ln)ln.onclick=()=>{Object.keys(boardLayers).forEach(x=>boardLayers[x]=false);renderBoard();};
 /* hub: heróis */
 $$("[data-gbteam]").forEach(b=>b.onclick=()=>{boardTeam=b.dataset.gbteam;renderBoard();});
 const ps=$("#gb-pal-search");if(ps)ps.oninput=()=>{palQuery=ps.value;renderBoard();
  const n=$("#gb-pal-search");n.focus();n.setSelectionRange(n.value.length,n.value.length);};
 $$("[data-gbpin]").forEach(b=>b.onclick=()=>{boardPin=b.dataset.gbpin;boardTool="pin";renderBoard();});
 const cp=$("#gb-clear-pins");if(cp)cp.onclick=()=>{pushUndo();board.pins=[];selPin=null;saveBoard();renderBoard();};
 const pn=$("#gb-pin-name");if(pn)pn.oninput=()=>{board.pins[selPin].player=pn.value;saveBoard();boardDraw();};
 const pu=$("#gb-pin-ult");if(pu)pu.onchange=()=>{board.pins[selPin].ult=pu.checked;saveBoard();boardDraw();};
 const pnote=$("#gb-pin-note");if(pnote)pnote.oninput=()=>{board.pins[selPin].note=pnote.value;saveBoard();};
 const pcol=$("#gb-pin-color");if(pcol)pcol.oninput=()=>{board.pins[selPin].color=pcol.value;saveBoard();boardDraw();};
 const pop=$("#gb-pin-opacity");if(pop)pop.oninput=()=>{board.pins[selPin].opacity=pop.value/100;saveBoard();boardDraw();};
 const psz=$("#gb-pin-size");if(psz)psz.oninput=()=>{board.pins[selPin].size=+psz.value;saveBoard();boardDraw();};
 const pdel=$("#gb-pin-del");if(pdel)pdel.onclick=()=>{pushUndo();board.pins.splice(selPin,1);selPin=null;saveBoard();renderBoard();};
 /* hub: editor */
 $$("[data-gbtool]").forEach(b=>b.onclick=()=>{boardTool=b.dataset.gbtool;renderBoard();});
 const applyStyleSel=()=>{selDraw.forEach(i=>{const d=board.drawings[i];if(d&&!d.locked)Object.assign(d,{color:drawStyle.color,width:drawStyle.width,opacity:drawStyle.opacity,fill:drawStyle.fill});});saveBoard();boardDraw();};
 const dc=$("#gb-color");if(dc)dc.oninput=()=>{drawStyle.color=dc.value;applyStyleSel();};
 const dw=$("#gb-width");if(dw)dw.oninput=()=>{drawStyle.width=+dw.value;applyStyleSel();};
 const dop=$("#gb-opacity");if(dop)dop.oninput=()=>{drawStyle.opacity=dop.value/100;applyStyleSel();};
 const df=$("#gb-fill");if(df)df.onchange=()=>{drawStyle.fill=df.checked;applyStyleSel();};
 const drt=$("#gb-route-type");if(drt)drt.onchange=()=>drawStyle.routeType=drt.value;
 const dm=$("#gb-marker");if(dm)dm.onchange=()=>boardMarker=dm.value;
 const undo=()=>{const u=boardUndo.pop();if(u){boardRedo.push(JSON.stringify(board));board=JSON.parse(u);saveBoard();renderBoard();}};
 const redo=()=>{const u=boardRedo.pop();if(u){boardUndo.push(JSON.stringify(board));board=JSON.parse(u);saveBoard();renderBoard();}};
 const bu=$("#gb-undo");if(bu)bu.onclick=undo;
 const br=$("#gb-redo");if(br)br.onclick=redo;
 const bdup=$("#gb-dup");if(bdup)bdup.onclick=()=>{if(!selDraw.size)return;pushUndo();
  [...selDraw].forEach(i=>{const d=JSON.parse(JSON.stringify(board.drawings[i]));
   d.pts=d.pts.map(p=>[Math.min(1,p[0]+.02),Math.min(1,p[1]+.02)]);board.drawings.push(d);});
  saveBoard();boardDraw();};
 const bgrp=$("#gb-group");if(bgrp)bgrp.onclick=()=>{const g="g"+Date.now();selDraw.forEach(i=>board.drawings[i].group=g);saveBoard();};
 const bug=$("#gb-ungroup");if(bug)bug.onclick=()=>{selDraw.forEach(i=>delete board.drawings[i].group);saveBoard();};
 const block=$("#gb-lock");if(block)block.onclick=()=>{selDraw.forEach(i=>board.drawings[i].locked=!board.drawings[i].locked);saveBoard();};
 const bhide=$("#gb-hide");if(bhide)bhide.onclick=()=>{selDraw.forEach(i=>board.drawings[i].hidden=!board.drawings[i].hidden);saveBoard();boardDraw();};
 const bdel=$("#gb-del");if(bdel)bdel.onclick=()=>{if(!selDraw.size)return;pushUndo();
  board.drawings=board.drawings.filter((d,i)=>!selDraw.has(i)||d.locked);selDraw.clear();saveBoard();boardDraw();};
 for(const key of["grid","guides","snap"]){const b=$("#gb-"+key);
  if(b)b.onclick=()=>{editorOpts[key]=!editorOpts[key];renderBoard();};}
 const bclear=$("#gb-clear");if(bclear)bclear.onclick=()=>{
  if(confirm("Limpar pins, rotas, marcadores e desenhos deste mapa?")){
   pushUndo();board={...emptyBoard(),stages:board.stages};selPin=null;selDraw.clear();saveBoard();renderBoard();}};
 /* hub: simular */
 const sadd=$("#gb-stage-add");if(sadd)sadd.onclick=()=>{
  board.stages.push({name:$("#gb-stage-name").value.trim()||("Etapa "+(board.stages.length+1)),
   time:+$("#gb-stage-time").value||board.stages.length*10,
   pins:JSON.parse(JSON.stringify(board.pins)),drawings:JSON.parse(JSON.stringify(board.drawings)),
   routes:JSON.parse(JSON.stringify(board.routes)),markers:JSON.parse(JSON.stringify(board.markers))});
  board.stages.sort((a,b)=>a.time-b.time);saveBoard();renderBoard();};
 const gotoStage=i=>{const s=board.stages[i];if(!s)return;stageIdx=i;
  board.pins=JSON.parse(JSON.stringify(s.pins||[]));board.drawings=JSON.parse(JSON.stringify(s.drawings||[]));
  board.routes=JSON.parse(JSON.stringify(s.routes||[]));board.markers=JSON.parse(JSON.stringify(s.markers||[]));
  selPin=null;saveBoard();renderBoard();};
 $$("[data-gbstage]").forEach(b=>b.onclick=()=>gotoStage(+b.dataset.gbstage));
 $$("[data-gbstage-del]").forEach(b=>b.onclick=()=>{board.stages.splice(+b.dataset.gbstageDel,1);saveBoard();renderBoard();});
 const moveStage=(i,d)=>{const j=i+d;if(j<0||j>=board.stages.length)return;
  [board.stages[i],board.stages[j]]=[board.stages[j],board.stages[i]];
  const t=board.stages[i].time;board.stages[i].time=board.stages[j].time;board.stages[j].time=t;
  stageIdx=j;saveBoard();renderBoard();};
 $$("[data-gbstage-up]").forEach(b=>b.onclick=()=>moveStage(+b.dataset.gbstageUp,-1));
 $$("[data-gbstage-down]").forEach(b=>b.onclick=()=>moveStage(+b.dataset.gbstageDown,1));
 $$("[data-gbstage-dup]").forEach(b=>b.onclick=()=>{const s=JSON.parse(JSON.stringify(board.stages[+b.dataset.gbstageDup]));
  s.name+=" (cópia)";s.time+=5;board.stages.push(s);board.stages.sort((a,b2)=>a.time-b2.time);saveBoard();renderBoard();});
 const play=$("#gb-sim-play");if(play)play.onclick=()=>{
  if(board.stages.length<2)return alert("Crie pelo menos 2 etapas para animar.");
  clearInterval(simTimer);let step=0;const steps=40;
  const a=board.stages[0],b=board.stages[board.stages.length-1];
  simTimer=setInterval(()=>{step++;const t=step/steps;
   board.pins=(a.pins||[]).map(p=>{const q=(b.pins||[]).find(x=>x.name===p.name&&x.team===p.team)||p;
    return{...p,x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t};});
   boardDraw();if(step>=steps)clearInterval(simTimer);},50);};
 const stop=$("#gb-sim-stop");if(stop)stop.onclick=()=>clearInterval(simTimer);
 /* hub: exportar */
 const bsave=$("#gb-save");if(bsave)bsave.onclick=()=>{
  const t=$("#gb-title").value.trim()||("Estratégia — "+boardMap.name);
  const all=storeGet("otc-game-strategies",{});all[game]=all[game]||[];
  all[game].unshift({id:Date.now()+"",title:t,map:boardMap.name,board:JSON.parse(JSON.stringify(board)),createdAt:new Date().toISOString()});
  storeSet("otc-game-strategies",all);saveBoard();alert("Estratégia salva em Estratégias ("+GAMES[game].name+").");};
 const bpng=$("#gb-png");if(bpng)bpng.onclick=()=>exportBoardPng(img);
 const bpdf=$("#gb-pdf");if(bpdf)bpdf.onclick=()=>exportBoardPdf(img);
 const bjson=$("#gb-json");if(bjson)bjson.onclick=()=>{
  const a=document.createElement("a");a.download=slugify(game+"-"+boardMap.name)+"-estrategia.json";
  a.href=URL.createObjectURL(new Blob([JSON.stringify({kind:"otc-game-strategy",version:2,game,map:boardMap.name,board},null,1)],{type:"application/json"}));a.click();};
 const bimp=$("#gb-import");if(bimp)bimp.onchange=async e=>{const f=e.target.files[0];if(!f)return;
  try{const d=JSON.parse(await f.text());if(d.kind!=="otc-game-strategy")throw new Error("arquivo inválido");
   pushUndo();board={...emptyBoard(),...d.board};saveBoard();renderBoard();alert("Estratégia importada ✓");}
  catch(err){alert("Importação recusada: "+err.message);}};
 /* stage: pan/zoom/desenho */
 const toNorm=e=>{const r=world.getBoundingClientRect();
  let x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));
  if(editorOpts.snap){x=Math.round(x*50)/50;y=Math.round(y*50)/50;}return[x,y];};
 const finishRoute=()=>{if(routeDraft&&routeDraft.length>1){pushUndo();
   board.routes.push({color:drawStyle.color,type:drawStyle.routeType,pts:routeDraft});saveBoard();}
  routeDraft=null;boardDraw();};
 const finishDrawing=()=>{if(!drawingNow)return;const d=drawingNow;drawingNow=null;
  if(d.kind==="__box"){const[a,b]=d.pts;selDraw=new Set(board.drawings.map((x,i)=>[x,i])
   .filter(([x])=>x.pts.some(p=>p[0]>=Math.min(a[0],b[0])&&p[0]<=Math.max(a[0],b[0])&&p[1]>=Math.min(a[1],b[1])&&p[1]<=Math.max(a[1],b[1])))
   .map(([,i])=>i));boardDraw();return;}
  if(d.pts.length>1||d.kind==="text"||d.kind==="number"){pushUndo();board.drawings.push(d);saveBoard();}
  boardDraw();};
 stage.onwheel=e=>{e.preventDefault();const r=stage.getBoundingClientRect();
  zoomAt(e.clientX-r.left,e.clientY-r.top,e.deltaY<0?1.12:1/1.12);};
 stage.ondblclick=e=>{if(boardTool==="route"){e.preventDefault();finishRoute();}
  if(boardTool==="polygon"){e.preventDefault();finishDrawing();}};
 stage.onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();e.shiftKey?redo():undo();}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="c"&&selDraw.size){
   window.__gbClip=[...selDraw].map(i=>JSON.parse(JSON.stringify(board.drawings[i])));}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="v"&&window.__gbClip){
   pushUndo();window.__gbClip.forEach(d=>{const c=JSON.parse(JSON.stringify(d));
    c.pts=c.pts.map(p=>[Math.min(1,p[0]+.02),Math.min(1,p[1]+.02)]);board.drawings.push(c);});
   saveBoard();boardDraw();}
  else if(e.key==="Delete"&&selDraw.size){pushUndo();
   board.drawings=board.drawings.filter((d,i)=>!selDraw.has(i)||d.locked);selDraw.clear();saveBoard();boardDraw();}
  else if(e.key==="Enter")finishRoute();
  else if(e.key==="Escape"){routeDraft=null;drawingNow=null;selDraw.clear();boardDraw();}};
 const pointers=new Map();let drag=null,pinch=null,dragItem=null;
 const eraseAt=(x,y)=>{
  const near=(p,r)=>Math.hypot(p[0]-x,(p[1]-y)*boardAR)<r;
  let i=board.pins.findIndex(p=>near([p.x,p.y],.035));
  if(i>=0){board.pins.splice(i,1);selPin=null;return true;}
  i=board.markers.findIndex(m=>near([m.x,m.y],.03));
  if(i>=0){board.markers.splice(i,1);return true;}
  i=board.drawings.findIndex(d=>!d.locked&&d.pts.some(p=>near(p,.025)));
  if(i>=0){board.drawings.splice(i,1);return true;}
  i=board.routes.findIndex(r=>r.pts.some(p=>near(p,.025)));
  if(i>=0){board.routes.splice(i,1);return true;}
  return false;};
 stage.onpointerdown=e=>{stage.focus();stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===2){const p=[...pointers.values()];
   pinch={d:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),s:boardView.scale};drag=null;return;}
  const[x,y]=toNorm(e);
  const pinEl=e.target.closest&&e.target.closest("[data-gbpinel]");
  const intEl=e.target.closest&&e.target.closest("[data-gbint]");
  if(intEl&&boardTool==="move"){const[lid,idx]=intEl.dataset.gbint.split(":");
   const layer=integratedLayers(boardMap).find(l=>l.id===lid);const p=layer&&layer.pts[+idx];
   if(p){boardHub="camadas";renderBoard();
    const info=$("#gb-info");if(info)info.innerHTML="<b>"+esc(p.label)+"</b>"+(p.note?"<br>"+esc(p.note):"")+"<br>Posição aproximada sobre o mapa.";}
   return;}
  if(boardTool==="move"&&pinEl){const i=+pinEl.dataset.gbpinel;selPin=i;
   dragItem={kind:"pin",i,dx:board.pins[i].x-x,dy:board.pins[i].y-y,moved:false};return;}
  if(boardTool==="move"){const drawEl=e.target.closest&&e.target.closest("[data-gbdraw]");
   if(drawEl){const i=+drawEl.dataset.gbdraw;const d=board.drawings[i];
    if(d&&!d.locked){selDraw=new Set(d.group?board.drawings.map((z,j)=>z.group===d.group?j:-1).filter(j=>j>=0):[i]);
     dragItem={kind:"draw",lx:x,ly:y,moved:false};boardDraw();return;}}}
  if(boardTool==="select"){drawingNow={kind:"__box",pts:[[x,y],[x,y]]};return;}
  if(boardTool==="text"){const t=prompt("Texto:");if(t){pushUndo();
   board.drawings.push({kind:"text",pts:[[x,y]],text:t,size:26,...drawStyle});saveBoard();boardDraw();}return;}
  if(boardTool==="number"){pushUndo();
   board.drawings.push({kind:"number",pts:[[x,y]],num:numberSeq++,...drawStyle});saveBoard();boardDraw();return;}
  if(boardTool==="eraser"){pushUndo();if(eraseAt(x,y)){saveBoard();boardDraw();}dragItem={kind:"erase"};return;}
  if(["pen","pencil","marker","line","arrow","rect","circle"].includes(boardTool)){
   drawingNow={kind:boardTool,pts:[[x,y]],...drawStyle};return;}
  if(boardTool==="curved"){drawingNow={kind:"curved",pts:[[x,y],[x,y],[x,y]],...drawStyle};return;}
  if(boardTool==="polygon"){if(!drawingNow)drawingNow={kind:"polygon",pts:[[x,y]],...drawStyle};
   else drawingNow.pts.push([x,y]);boardDraw();return;}
  drag={x:e.clientX,y:e.clientY,vx:boardView.x,vy:boardView.y,moved:false};};
 stage.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&pointers.size===2){const p=[...pointers.values()],r=stage.getBoundingClientRect();
   const d=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);
   zoomAt((p[0][0]+p[1][0])/2-r.left,(p[0][1]+p[1][1])/2-r.top,(pinch.s*(d/pinch.d))/boardView.scale);return;}
  const[x,y]=toNorm(e);
  if(dragItem&&dragItem.kind==="pin"){const p=board.pins[dragItem.i];
   p.x=Math.min(1,Math.max(0,x+dragItem.dx));p.y=Math.min(1,Math.max(0,y+dragItem.dy));
   dragItem.moved=true;boardDraw();return;}
  if(dragItem&&dragItem.kind==="draw"){const dx=x-dragItem.lx,dy=y-dragItem.ly;
   selDraw.forEach(i=>{const d=board.drawings[i];if(d&&!d.locked)
    d.pts=d.pts.map(p=>[Math.min(1,Math.max(0,p[0]+dx)),Math.min(1,Math.max(0,p[1]+dy))]);});
   dragItem.lx=x;dragItem.ly=y;dragItem.moved=true;boardDraw();return;}
  if(dragItem&&dragItem.kind==="erase"){if(eraseAt(x,y)){saveBoard();boardDraw();}return;}
  if(drawingNow){const d=drawingNow;
   if(["pen","pencil","marker"].includes(d.kind))d.pts.push([x,y]);
   else if(d.kind==="curved"){d.pts[1]=[(d.pts[0][0]+x)/2,Math.min(d.pts[0][1],y)-.06];d.pts[2]=[x,y];}
   else if(d.kind!=="polygon")d.pts[1]=[x,y];
   boardDraw();return;}
  if(drag&&boardTool==="move"){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(Math.abs(dx)+Math.abs(dy)>3)drag.moved=true;
   boardView.x=drag.vx+dx;boardView.y=drag.vy+dy;boardDraw();}};
 stage.onpointerup=e=>{pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;
  if(dragItem){const was=dragItem;dragItem=null;
   if(was.kind==="pin"){saveBoard();if(!was.moved){boardHub="herois";renderBoard();}else boardDraw();}
   if(was.kind==="draw"){saveBoard();boardDraw();}
   return;}
  if(drawingNow&&boardTool!=="polygon"){finishDrawing();return;}
  const wasDrag=drag&&drag.moved;drag=null;if(wasDrag)return;
  if(boardTool==="move"||boardTool==="polygon")return;
  const[x,y]=toNorm(e);
  if(boardTool==="route"){routeDraft=routeDraft||[];routeDraft.push([x,y]);boardDraw();}
  else if(boardTool==="pin"){if(!boardPin){boardHub="herois";renderBoard();return;}
   const h=palette.find(p=>p.name===boardPin);pushUndo();
   board.pins.push({name:boardPin,img:h?h.img:null,x,y,team:boardTeam});saveBoard();boardDraw();}
  else if(boardTool==="mark"){pushUndo();board.markers.push({type:boardMarker,x,y});saveBoard();boardDraw();}};
 stage.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null;pinch=null;dragItem=null;};
 boardDraw();}
async function boardCanvas(img){const c=document.createElement("canvas");
 c.width=img.naturalWidth||1600;c.height=img.naturalHeight||900;const x=c.getContext("2d");
 x.fillStyle="#0B0E14";x.fillRect(0,0,c.width,c.height);
 x.drawImage(img,0,0,c.width,c.height);
 const ov=$("#gb-img2");
 if(ov&&ov.complete){x.globalAlpha=parseFloat(ov.style.opacity||.55);
  x.drawImage(ov,0,0,c.width,c.height);x.globalAlpha=1;}
 const X=v=>v*c.width,Y=v=>v*c.height;
 for(const l of integratedLayers(boardMap))if(boardLayers[l.id])for(const p of l.pts){
  x.beginPath();x.arc(X(p.x),Y(p.y),Math.max(13,c.width/90),0,7);x.fillStyle=p.color;x.fill();
  x.strokeStyle="#0B0E14";x.lineWidth=3;x.stroke();
  x.font="bold "+Math.max(15,c.width/70)+"px sans-serif";x.textAlign="center";
  x.fillText(p.icon,X(p.x),Y(p.y)+6);}
 const strokePts=(pts,color,width,dash)=>{x.strokeStyle=color;x.lineWidth=width;
  x.setLineDash(dash||[]);x.lineJoin=x.lineCap="round";x.beginPath();
  pts.forEach((p,i)=>i?x.lineTo(X(p[0]),Y(p[1])):x.moveTo(X(p[0]),Y(p[1])));x.stroke();x.setLineDash([]);};
 if(boardLayers.drawings)for(const d of board.drawings){if(d.hidden||!d.pts.length)continue;
  x.globalAlpha=d.opacity??1;
  if(d.kind==="text"){x.fillStyle=d.color;x.font="bold "+(d.size||26)*c.width/900+"px sans-serif";
   x.textAlign="left";x.fillText(d.text||"",X(d.pts[0][0]),Y(d.pts[0][1]));}
  else if(d.kind==="number"){x.beginPath();x.arc(X(d.pts[0][0]),Y(d.pts[0][1]),18*c.width/900,0,7);
   x.fillStyle=d.color;x.fill();x.fillStyle="#14100a";x.textAlign="center";
   x.font="bold "+20*c.width/900+"px sans-serif";x.fillText(d.num,X(d.pts[0][0]),Y(d.pts[0][1])+7);}
  else if(d.kind==="rect"&&d.pts[1]){x.strokeStyle=d.color;x.lineWidth=(d.width||4)*c.width/450;
   if(d.fill){x.fillStyle=d.color;x.globalAlpha*=.3;
    x.fillRect(X(d.pts[0][0]),Y(d.pts[0][1]),X(d.pts[1][0])-X(d.pts[0][0]),Y(d.pts[1][1])-Y(d.pts[0][1]));
    x.globalAlpha=d.opacity??1;}
   x.strokeRect(X(d.pts[0][0]),Y(d.pts[0][1]),X(d.pts[1][0])-X(d.pts[0][0]),Y(d.pts[1][1])-Y(d.pts[0][1]));}
  else if(d.kind==="circle"&&d.pts[1]){x.beginPath();
   x.ellipse((X(d.pts[0][0])+X(d.pts[1][0]))/2,(Y(d.pts[0][1])+Y(d.pts[1][1]))/2,
    Math.abs(X(d.pts[1][0])-X(d.pts[0][0]))/2,Math.abs(Y(d.pts[1][1])-Y(d.pts[0][1]))/2,0,0,7);
   x.strokeStyle=d.color;x.lineWidth=(d.width||4)*c.width/450;x.stroke();}
  else strokePts(d.pts,d.color,(d.width||4)*c.width/450,d.kind==="route"?[16,10]:null);
  x.globalAlpha=1;}
 if(boardLayers.routes)for(const r of board.routes)strokePts(r.pts,r.color,c.width/220,[16,10]);
 if(boardLayers.markers){const icons=Object.fromEntries((MARKERS[game]||[]).map(([v,l])=>[v,l.split(" ")[0]]));
  x.font=Math.max(20,c.width/55)+"px sans-serif";x.textAlign="center";
  for(const m of board.markers)x.fillText(icons[m.type]||"✚",X(m.x),Y(m.y));}
 if(boardLayers.pins)for(const p of board.pins){if(!p.img)continue;
  const im=new Image();im.src=p.img;await im.decode().catch(()=>{});
  const r=(p.size||44)*boardPinScale*c.width/1800;x.save();x.globalAlpha=p.opacity??1;
  x.beginPath();x.arc(X(p.x),Y(p.y),r,0,7);x.clip();
  x.drawImage(im,X(p.x)-r,Y(p.y)-r,r*2,r*2);x.restore();
  x.beginPath();x.arc(X(p.x),Y(p.y),r,0,7);
  x.strokeStyle=p.color||(p.team==="enemy"?"#F87171":"#38BDF8");x.lineWidth=Math.max(3,c.width/400);x.stroke();}
 return c;}
async function exportBoardPng(img){const c=await boardCanvas(img);
 const a=document.createElement("a");a.download=slugify(game+"-"+boardMap.name)+"-board.png";
 a.href=c.toDataURL("image/png");a.click();}
async function exportBoardPdf(img){const c=await boardCanvas(img);
 const jpg=c.toDataURL("image/jpeg",.85).split(",")[1];
 const bin=atob(jpg);const bytes=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
 const objs=[];const add=s=>objs.push(typeof s==="string"?new TextEncoder().encode(s):s);
 add("<< /Type /Catalog /Pages 2 0 R >>");add("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
 add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>");
 const imgHead=new TextEncoder().encode(`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
 const imgTail=new TextEncoder().encode("\nendstream");
 const imgObj=new Uint8Array(imgHead.length+bytes.length+imgTail.length);
 imgObj.set(imgHead);imgObj.set(bytes,imgHead.length);imgObj.set(imgTail,imgHead.length+bytes.length);
 objs.push(imgObj);
 const content="q 842 0 0 595 0 0 cm /Im Do Q";
 add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
 const parts=[new TextEncoder().encode("%PDF-1.4\n")];let len=9;const offsets=[];
 objs.forEach((o,i)=>{offsets.push(len);
  const head=new TextEncoder().encode(`${i+1} 0 obj\n`),tail=new TextEncoder().encode("\nendobj\n");
  parts.push(head,o,tail);len+=head.length+o.length+tail.length;});
 const xref=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+
  offsets.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+
  `trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${len}\n%%EOF`;
 parts.push(new TextEncoder().encode(xref));
 const a=document.createElement("a");a.download=slugify(game+"-"+boardMap.name)+"-estrategia.pdf";
 a.href=URL.createObjectURL(new Blob(parts,{type:"application/pdf"}));a.click();}


/* ---------- telas ---------- */
function renderHome(){const g=GAMES[game],hs=heroesOf(),ms=mapsOf(),ac=academyOf();
 const featured=ms.find(m=>m.img)||ms[0];
 const roster=hs.filter(h=>h.img&&!(h.tag||"").startsWith("Item")).slice(0,8);
 const toolMedia={maps:featured?.img,heroes:roster[0]?.img,comps:roster[1]?.img||featured?.img,academy:ms.find(m=>m.img&&m!==featured)?.img||featured?.img};
 const tools=[["maps","Mapas",g.mapSub,"Board editável"],["heroes",g.heroesLabel,g.heroSub,"Fichas completas"],["comps",game==="fortnite"?"Loadout":"Composições",game==="fortnite"?"Monte seu inventário de 5 slots e salve na conta.":"Monte o time com imagens e salve na conta.","Salvar na conta"],["academy","Academia","Guias, rotas e fundamentos do jogo atual.",ac.length+" guias"]];
 root().innerHTML=`<section class="home-banner game-banner game-home-hero">
 <div class="banner-copy"><p class="banner-eyebrow">${esc(g.kicker||g.tag)}</p><h1>${esc(g.homeTitle||g.name)}</h1>
 <p class="game-home-lead">${esc(g.homeText||"")}</p><p>${esc(g.mapSub)} ${esc(g.heroSub)}</p>
 <div class="hero-actions"><button class="primary" data-ggo="maps">Explorar mapas</button>
 <button class="banner-secondary" data-ggo="heroes">Consultar ${esc(g.heroesLabel.toLowerCase())}</button></div>
 <div class="game-home-chips"><span>${esc(g.tag)}</span><span>Board editável</span><span>Dados com fontes</span></div></div>
 ${featured?.img?`<div class="banner-art game-home-art" aria-hidden="true"><img src="${esc(featured.img)}" alt="">
 <div class="game-home-feature"><small>Mapa em destaque</small><b>${esc(featured.name)}</b><span>${esc(featured.tag||"")}</span></div>
 <div class="banner-heroes game-home-roster">${roster.slice(0,5).map(h=>`<img src="${esc(h.img)}" alt="" title="${esc(h.name)}">`).join("")}</div></div>`:""}</section>
 <div class="home-stats game-home-stats">
  ${[[ms.length,"Mapas e locais","Plantas e Board"],[hs.length,g.heroStat||g.heroesLabel,"Fichas e imagens"],[ac.length,"Guias na Academia","Rotas e fundamentos"],[(allSources()||[]).length+sentSources().length,"Fontes consultadas","Oficiais e fãs"]].map(([n,t,d])=>`<div class="stat-card"><b>${n}</b><span>${esc(t)}</span><small>${esc(d)}</small></div>`).join("")}</div>
 <div class="section-head game-section-head"><div><p class="banner-eyebrow">Central tática</p><h2>Ferramentas principais</h2></div><p>Mesmas opções do Overwatch, personalizadas para ${esc(g.name)}.</p></div>
 <div class="tools-primary game-tools">${tools.map(([v,t,d,badge])=>`<button class="tool-card game-tool-card" data-ggo="${v}">
  ${toolMedia[v]?`<span class="game-tool-media kind-${v}"><img src="${esc(toolMedia[v])}" alt="" loading="lazy"></span>`:""}
  <span class="game-tool-body"><span class="tag">${esc(badge)}</span><h3>${esc(t)}</h3><p>${esc(d)}</p><b>Abrir →</b></span></button>`).join("")}</div>
 ${roster.length?`<section class="panel game-home-strip"><div class="section-head"><div><p class="banner-eyebrow">Em destaque</p><h2>${esc(g.heroesLabel)}</h2></div><button class="ghost-btn" data-ggo="heroes">Ver todos</button></div>
 <div class="game-roster-strip">${roster.map(h=>`<button data-ghero="${esc(h.name)}"><span><img src="${esc(h.img)}" alt="" loading="lazy"></span><b>${esc(h.name)}</b><small>${esc(h.tag||"")}</small></button>`).join("")}</div></section>`:""}
 <section class="panel game-home-sources"><h3>Fontes e limites</h3><p class="muted">Pesquisa de 16/12/2026 em fontes oficiais e de fãs das Américas, Europa e Ásia. Divergências são marcadas, nada é inventado.</p>
 ${(uncertainties()||[]).slice(-4).flatMap(u=>cleanLines(u)).map(u=>`<p class="muted">• ${esc(u)}</p>`).join("")}${sources(allSources())}</section>
 ${sentSourcesHtml()}`;
 $$("[data-ggo]").forEach(b=>b.onclick=()=>go(b.dataset.ggo));
 $$("[data-ghero]").forEach(b=>b.onclick=()=>{go("heroes");selected=heroesOf().find(h=>h.name===b.dataset.ghero);render();window.scrollTo(0,0);});}
function cardHtml(x,i=0){const kind=x.kind||"geral";
 return `<button class="panel game-card kind-${esc(kind)}" data-gname="${esc(x.name)}">
 <span class="game-card-media">${x.img?`<img class="game-card-img" src="${esc(x.img)}" alt="" loading="lazy">`:`<span class="game-card-placeholder">${esc(String(i+1).padStart(2,"0"))}</span>`}
 ${x.tag?`<span class="tag game-card-tag">${esc(x.tag)}</span>`:""}</span>
 <span class="game-card-body"><h3>${esc(x.name)}</h3>
 <p class="muted">${esc(x.summary.slice(0,150))}${x.summary.length>150?"…":""}</p>
 <b class="game-card-open">Abrir ficha →</b></span></button>`;}
function renderList(kind){
 const isHero=kind==="heroes",items=isHero?heroesOf():mapsOf();
 if(selected){root().innerHTML=head(isHero?GAMES[game].heroesLabel:"Mapas","")+detail(selected);
  bindBack(()=>renderList(kind));bindBoardBtn();bindGallery(kind);return;}
 const roles=["Todos",...new Set(items.map(x=>x.tag).filter(Boolean))].slice(0,14);
 const shown=items.filter(x=>(filter==="Todos"||x.tag===filter)&&x.search.includes(query.toLowerCase()));
 root().innerHTML=head(isHero?GAMES[game].heroesLabel:"Mapas",isHero?GAMES[game].heroSub:GAMES[game].mapSub)+`<p class="game-result-count">${shown.length} resultado(s)</p>`+toolbar(roles)+
  `<div class="game-list game-list-${isHero?"heroes":"maps"}">`+cards(shown,cardHtml)+`</div>`+(isHero?"":sentSourcesHtml());
 bindToolbar(()=>renderList(kind));
 $$("[data-gname]").forEach(b=>b.onclick=()=>{selected=items.find(x=>x.name===b.dataset.gname);renderList(kind);window.scrollTo(0,0);});}
function renderAcademy(){const items=academyOf();
 if(selected){root().innerHTML=head("Academia","")+detail(selected);bindBack(renderAcademy);return;}
 root().innerHTML=head("Academia","Guias do "+GAMES[game].name+" atual, com rotas e fundamentos.")+
  `<section class="panel game-academy-intro"><b>${items.length} guias</b><span>Fundamentos, rotas, modos e decisões — toque em um guia para estudar.</span></section><div class="game-list game-list-academy">`+cards(items,cardHtml)+`</div>`;
 $$("[data-gname]").forEach(b=>b.onclick=()=>{selected=items.find(x=>x.name===b.dataset.gname);renderAcademy();window.scrollTo(0,0);});}

/* ---------- Composições (Deadlock/Marvel/LoL) e Loadout (Fortnite) ---------- */
let compSlots=[],compSel=0,compQuery="",compFilter="Todos";
const COMP_CONF={
 deadlock:{title:"Composições",unit:"heróis",slots:["York — jogador 1","York — jogador 2","Broadway — jogador 1","Broadway — jogador 2","Greenwich — jogador 1","Greenwich — jogador 2"],
  sub:"Time de 6, dupla por lane (2-2-2 no início). Sem fila de função: itens mudam o trabalho do herói."},
 marvel:{title:"Composições",unit:"heróis",slots:["Vanguarda","Vanguarda / flex","Duelista","Duelista / flex","Estrategista","Estrategista / flex"],
  sub:"Time de 6. Monte com Vanguarda, Duelistas e Estrategistas e salve na sua conta."},
 lol:{title:"Composições",unit:"campeões",slots:["Top","Jungle","Mid","ADC","Suporte"],
  sub:"Time de 5 por posição. A posição habitual é relatada no patch; flex é permitido e sinalizado."},
 fortnite:{title:"Loadout",unit:"itens",slots:["Slot 1 — arma principal","Slot 2 — arma secundária","Slot 3 — mobilidade / especial","Slot 4 — cura / utilidade","Slot 5 — livre"],
  sub:"Inventário de 5 slots: armas e itens da temporada. Armas de arquivo são sinalizadas."}};
function compPool(){
 if(game==="deadlock")return (DB.deadlock.herois.lista||[]).map(h=>({name:h.nome,role:h.tipo_valve_pt_br||"",
   meta:h.funcao_pratica_pt_br||"",img:imgFor("herois",h.nome)}));
 if(game==="marvel")return Object.entries(DB.marvel.herois_por_funcao||{}).flatMap(([role,list])=>
   list.map(h=>({name:h.nome,role,meta:h.resumo_habilidades_pt_br_original||"",img:imgFor("herois",h.nome)})));
 if(game==="lol")return (DB.lol.campeoes||[]).map(c=>({name:c.nome,role:c.posicao||"",meta:c.classe||"",
   img:imgFor("campeoes",c.nome)}));
 if(game==="fortnite")return heroesOf().map(x=>({name:x.name,role:x.tag,meta:x.summary,img:x.img}));
 return[];}
function compEnsure(){const n=COMP_CONF[game].slots.length;
 if(compSlots.length!==n)compSlots=Array(n).fill(null);
 if(compSel>=n)compSel=0;}
function compEval(pool){
 const byName=Object.fromEntries(pool.map(x=>[x.name,x]));
 const picked=compSlots.map(n=>n?byName[n]:null).filter(Boolean);
 const counts={};for(const x of picked)counts[x.role]=(counts[x.role]||0)+1;
 const notes=[];
 if(game==="marvel"){
  const v=picked.filter(x=>x.role==="Vanguarda"||x.role==="Multi-funcao").length;
  const e=picked.filter(x=>x.role==="Estrategista"||x.role==="Multi-funcao").length;
  if(picked.length&&!v)notes.push("⚠ Sem Vanguarda: ninguém segura a linha de frente.");
  if(picked.length&&!e)notes.push("⚠ Sem Estrategista: o time fica sem cura dedicada.");
 }
 if(game==="deadlock"){
  const front=picked.filter(x=>/Lutador|Curandeiro/.test(x.role)).length;
  if(picked.length>=4&&!front)notes.push("⚠ Sem Lutador/Curandeiro: pouca linha de frente e sustentação.");
  if(picked.length===6)notes.push("Time completo: dupla por lane (York, Broadway, Greenwich).");
 }
 if(game==="lol")compSlots.forEach((n,i)=>{if(!n)return;const x=byName[n];
  if(x&&!String(x.role).split("/").includes(COMP_CONF.lol.slots[i]))
   notes.push("⚠ "+n+" fora da posição habitual ("+x.role+") em "+COMP_CONF.lol.slots[i]+" — flex sinalizado.");});
 if(game==="fortnite"){
  const guns=picked.filter(x=>x.role==="Armas").length;
  const arquivo=picked.filter(x=>String(x.role).startsWith("Arquivo")).length;
  if(picked.length&&!guns)notes.push("⚠ Nenhuma arma da temporada no loadout.");
  if(arquivo)notes.push("⚠ "+arquivo+" arma(s) de arquivo do jogo — podem não estar no loot atual.");
 }
 if(picked.length&&picked.length<COMP_CONF[game].slots.length)
  notes.push("Faltam "+(COMP_CONF[game].slots.length-picked.length)+" slot(s) para completar.");
 if(picked.length===COMP_CONF[game].slots.length&&game!=="deadlock")notes.push("Completo ✓");
 return {picked,counts,notes};}
function renderComps(){
 const conf=COMP_CONF[game];compEnsure();const pool=compPool();
 const byName=Object.fromEntries(pool.map(x=>[x.name,x]));
 const filters=["Todos",...new Set(pool.flatMap(x=>game==="lol"?String(x.role).split("/"):x.role?[x.role]:[]))].slice(0,12);
 const shown=pool.filter(x=>(compFilter==="Todos"||(game==="lol"?String(x.role).split("/").includes(compFilter):x.role===compFilter))
  &&(x.name+" "+x.role+" "+x.meta).toLowerCase().includes(compQuery.toLowerCase()));
 const ev=compEval(pool);
 const saved=(storeGet("otc-game-comps",{})[game])||[];
 root().innerHTML=head(conf.title,conf.sub)+
 `<section class="panel game-comp-builder"><div class="game-comp-progress"><span style="width:${Math.round(ev.picked.length/conf.slots.length*100)}%"></span></div><div class="comp-slots">${conf.slots.map((label,i)=>{
   const x=compSlots[i]?byName[compSlots[i]]:null;
   return `<button class="comp-slot ${compSel===i?"on":""} ${x?"filled":""}" data-compslot="${i}">
    <span class="comp-slot-index">${i+1}</span><span class="comp-slot-label">${esc(label)}</span>
    ${x?`${x.img?`<img src="${esc(x.img)}" alt="">`:""}<b>${esc(x.name)}</b><span class="muted">${esc(x.role)}</span>`
       :`<span class="comp-empty">+ Escolher</span>`}</button>`;}).join("")}</div>
  <div class="comp-actions"><button class="ghost-btn" id="comp-clear-slot">Limpar slot</button>
  <button class="ghost-btn" id="comp-clear">Limpar tudo</button>
  <input id="comp-name" placeholder="Nome da ${game==="fortnite"?"loadout":"composição"}">
  <button class="primary" id="comp-save">Salvar na conta</button></div>
  <div class="comp-eval"><b>${ev.picked.length}/${conf.slots.length} ${conf.unit}</b>
  ${Object.entries(ev.counts).map(([k,v])=>`<span class="tag">${esc(k)}: ${v}</span>`).join("")}
  ${ev.notes.map(n=>`<p class="muted">${esc(n)}</p>`).join("")}</div></section>
 <section class="panel game-comp-picker-panel"><h3>Escolher para: ${esc(conf.slots[compSel])}</h3>
  <div class="toolbar"><input id="comp-search" type="search" placeholder="Buscar…" value="${esc(compQuery)}" aria-label="Buscar">
  <div class="chips">${filters.map(f=>`<button class="chip ${compFilter===f?"on":""}" data-compfilter="${esc(f)}">${esc(f)}</button>`).join("")}</div></div>
  <div class="comp-picker">${shown.map(x=>{const used=compSlots.includes(x.name);
   return `<button class="comp-pick ${used?"used":""}" data-comppick="${esc(x.name)}" ${used?"disabled":""} title="${esc(x.meta)}">
    ${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:""}<span>${esc(x.name)}</span><small>${esc(x.role)}</small></button>`;}).join("")
   ||'<p class="muted">Nada encontrado.</p>'}</div></section>
 <div class="section-head"><h2>${game==="fortnite"?"Loadouts salvas":"Composições salvas"}</h2><p>Salvas neste navegador e na sua conta quando logado.</p></div>`+
 cards(saved,(c,i)=>`<section class="panel game-card game-saved-comp"><h3>${esc(c.title)}</h3>
  <div class="comp-saved-imgs">${(c.slots||[]).map(n=>{const x=n?byName[n]:null;
   return x&&x.img?`<img src="${esc(x.img)}" alt="${esc(n)}" title="${esc(n)}">`:"";}).join("")}</div>
  <p class="muted">${(c.slots||[]).filter(Boolean).join(" · ")||"Vazia"}</p>
  <button class="primary" data-compopen="${i}">Abrir</button>
  <button class="ghost-btn" data-compdel="${i}">Excluir</button></section>`);
 $$("[data-compslot]").forEach(b=>b.onclick=()=>{compSel=+b.dataset.compslot;renderComps();});
 $$("[data-compfilter]").forEach(b=>b.onclick=()=>{compFilter=b.dataset.compfilter;renderComps();});
 const si=$("#comp-search");if(si)si.oninput=()=>{compQuery=si.value;renderComps();
  const n=$("#comp-search");n.focus();n.setSelectionRange(n.value.length,n.value.length);};
 $$("[data-comppick]").forEach(b=>b.onclick=()=>{compSlots[compSel]=b.dataset.comppick;
  const next=compSlots.findIndex(x=>!x);if(next>=0)compSel=next;renderComps();});
 $("#comp-clear-slot").onclick=()=>{compSlots[compSel]=null;renderComps();};
 $("#comp-clear").onclick=()=>{compSlots=Array(conf.slots.length).fill(null);compSel=0;renderComps();};
 $("#comp-save").onclick=()=>{if(!compSlots.some(Boolean)){alert("Escolha pelo menos um item do time.");return;}
  const all=storeGet("otc-game-comps",{});all[game]=all[game]||[];
  all[game].unshift({id:Date.now()+"",title:$("#comp-name").value.trim()||(conf.title+" — "+GAMES[game].name),
   slots:[...compSlots],createdAt:new Date().toISOString()});
  storeSet("otc-game-comps",all);renderComps();};
 $$("[data-compdel]").forEach(b=>b.onclick=()=>{const all=storeGet("otc-game-comps",{});
  all[game].splice(+b.dataset.compdel,1);storeSet("otc-game-comps",all);renderComps();});
 $$("[data-compopen]").forEach(b=>b.onclick=()=>{const c=saved[+b.dataset.compopen];
  compSlots=conf.slots.map((_,i)=>(c.slots||[])[i]||null);compSel=0;renderComps();window.scrollTo(0,0);});
 if(window.applyI18n)window.applyI18n();}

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
  boardMap=mapsOf().find(m=>m.name===n.map)||mapsOf()[0];board={...emptyBoard(),...JSON.parse(JSON.stringify(n.board||{}))};
  boardUndo=[];boardRedo=[];routeDraft=null;selPin=null;selDraw=new Set();boardView={scale:1,x:0,y:0};boardLayers={pins:true,routes:true,markers:true,drawings:true};for(const l of integratedLayers(boardMap))boardLayers[l.id]=l.on;saveBoard();view="board";render();window.scrollTo(0,0);});}
function render(){if(game==="overwatch")return;root().dataset.game=game;root().dataset.view=view;
 if(!DB){root().innerHTML='<section class="panel">Carregando dados do jogo…</section>';return;}
 ({home:renderHome,maps:()=>renderList("maps"),heroes:()=>renderList("heroes"),academy:renderAcademy,strategies:renderStrategies,board:renderBoard,comps:renderComps}[view]||renderHome)();
 if(window.applyI18n)window.applyI18n();}
function go(v){view=v;query="";filter="Todos";selected=null;
 $$("main").forEach(m=>m.hidden=m.id!=="view-games");
 $$("#main-nav button[data-view]").forEach(b=>b.classList.toggle("active",
  b.dataset.view===({home:"home",maps:"library",board:"library",heroes:"heroes",academy:"academy",strategies:"strategies",comps:"comps"}[v])));
 render();window.scrollTo(0,0);}
async function load(){if(DB)return DB;const v=window.ASSET_V||"2026-12-16-25";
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
 const siteName=(window.SITE_CONFIG?.name||"Nexus Meridian").toUpperCase();
 document.title=game==="overwatch"?siteName:GAMES[game].name.toUpperCase()+" · "+siteName;
 const sel=$("#game-switch");if(sel)sel.value=game;
 const compBtn=$('#main-nav button[data-view="comps"]');
 if(compBtn)compBtn.textContent=game==="fortnite"?"Loadout":"Composições";
 compSlots=[];compSel=0;compQuery="";compFilter="Todos";
 const heroBtn=$('#main-nav button[data-view="heroes"]');
 if(heroBtn)heroBtn.textContent=game==="overwatch"?"Heróis":GAMES[game].heroesLabel;
 const logo=$(".logo-text");if(logo&&window.siteLogoHtml)logo.innerHTML=window.siteLogoHtml();
 $$("#main-nav button[data-view]").forEach(b=>{
  const owOnly=["replays","teams"].includes(b.dataset.view);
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
 $$("main").forEach(m=>m.hidden=m.id!=="view-games");
 if(root())root().innerHTML='<section class="panel">Carregando dados do jogo…</section>';
 load().then(()=>{if(seq===switchSeq&&game!=="overwatch")go("home");})
  .catch(()=>{if(seq!==switchSeq||game==="overwatch")return;
   go("home");root().innerHTML='<section class="panel">Não foi possível carregar os dados deste jogo.</section>';});}

/* ---------- página inicial: login + escolha do jogo ---------- */
function renderLandingAccount(){
 const box=$("#landing-account-box");if(!box)return;
 const user=window.OTC_ACCOUNT;
 if(user&&user.id){
  box.innerHTML=`<p class="banner-eyebrow">Sua conta</p><h3>Olá, ${esc(user.name||"")}</h3>
  <p class="muted">${esc(user.email||"")}</p>
  <p class="muted">Você já está conectado: estratégias, composições e Boards ficam salvos e isolados na sua conta. Escolha um jogo abaixo para continuar.</p>
  <div class="landing-account-actions"><button class="primary" id="landing-my-account">Minha conta</button></div>`;
  const b=$("#landing-my-account");if(b)b.onclick=()=>window.openAccount&&window.openAccount();
 }else{
  box.innerHTML=`<p class="banner-eyebrow">Sua conta</p><h3>Entre para salvar seu progresso</h3>
  <p class="muted">Com conta, suas estratégias, composições e Boards ficam salvos e só seus, em qualquer aparelho.</p>
  <div class="landing-account-actions">
  <button class="primary" id="landing-login">Entrar</button>
  <button class="banner-secondary" id="landing-register">Criar conta</button>
  <button class="ghost-btn" id="landing-guest">Continuar como convidado</button></div>
  <p class="muted landing-guest-note">Como convidado, os dados ficam só neste navegador.</p>`;
  const li=$("#landing-login");if(li)li.onclick=()=>window.openAccount&&window.openAccount("login");
  const rg=$("#landing-register");if(rg)rg.onclick=()=>window.openAccount&&window.openAccount("register");
  const gu=$("#landing-guest");if(gu)gu.onclick=()=>{
   document.querySelector("#escolha-jogo")?.scrollIntoView({behavior:"smooth",block:"start"});
   document.querySelector("[data-pick-game]")?.focus({preventScroll:true});};
 }
 if(window.applyI18n)window.applyI18n();}

function initLandingMotion(){
 const hero=$(".landing-hero");if(!hero||hero.dataset.motion)return;hero.dataset.motion="1";
 const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
 if(reduced||document.body.classList.contains("reduce-motion"))return;
 let raf=0;
 hero.addEventListener("pointermove",e=>{
  if(e.pointerType==="touch")return;
  const r=hero.getBoundingClientRect();
  const x=((e.clientX-r.left)/r.width-.5)*14,y=((e.clientY-r.top)/r.height-.5)*10;
  cancelAnimationFrame(raf);
  raf=requestAnimationFrame(()=>{hero.style.setProperty("--mx",x.toFixed(1)+"px");hero.style.setProperty("--my",y.toFixed(1)+"px");});
 });
 hero.addEventListener("pointerleave",()=>{hero.style.setProperty("--mx","0px");hero.style.setProperty("--my","0px");});
}
function showLanding(){
 closeOverlays();
 document.body.classList.add("landing-mode");
 $$("main").forEach(m=>m.hidden=m.id!=="view-landing");
 document.title=(window.SITE_CONFIG?.name||"Nexus Meridian").toUpperCase();
 if(location.hash!=="#jogos")history.replaceState(null,"","#jogos");
 renderLandingAccount();initLandingMotion();window.scrollTo(0,0);}
function pickGame(g){
 if(!GAMES[g])return;
 game=g;localStorage.setItem("otc-game",game);
 document.body.classList.remove("landing-mode");
 const landing=$("#view-landing");if(landing)landing.hidden=true;
 if(location.hash==="#jogos")history.replaceState(null,"",location.pathname+location.search);
 applyGame();}
/* intercepta a navegação quando outro jogo está ativo */
document.addEventListener("click",e=>{
 if(game==="overwatch")return;
 const b=e.target.closest("#main-nav button[data-view]");if(!b)return;
 const map={home:"home",library:"maps",heroes:"heroes",academy:"academy",strategies:"strategies",comps:"comps"};
 if(map[b.dataset.view]){e.preventDefault();e.stopPropagation();go(map[b.dataset.view]);}
},true);
document.addEventListener("DOMContentLoaded",()=>{
 const sel=$("#game-switch");if(sel){sel.value=game;sel.onchange=()=>pickGame(sel.value);}
 document.body.dataset.game=game;
 $$("[data-pick-game]").forEach(b=>b.onclick=()=>pickGame(b.dataset.pickGame));
 $$("[data-about-link]").forEach(a=>a.onclick=e=>{e.preventDefault();showLanding();history.replaceState(null,"","#sobre-nos");document.querySelector("#sobre-nos")?.scrollIntoView({behavior:"smooth",block:"start"});});
 const logoEl=$(".logo");if(logoEl){logoEl.title="Trocar de jogo";logoEl.onclick=showLanding;}
 // Link publico de estrategia (/s/token) abre direto no Board, sem landing.
 if(/^\/s\/[\w-]+$/.test(location.pathname)){
  document.body.classList.remove("landing-mode");
  const landing=$("#view-landing");if(landing)landing.hidden=true;
  document.body.dataset.game="overwatch";
 }else showLanding();
});
window.OTCGames={go,applyGame,pickGame,showLanding,get game(){return game}};
})();
