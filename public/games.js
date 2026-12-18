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
 dbd:{name:"Dead by Daylight",accent:"#E11D48",accent2:"#7F1D1D",tag:"Horror assimétrico 1v4 · Patch 10.3.2",heroesLabel:"Personagens",heroStat:"Killers, survivors e perks",kicker:"Névoa, ganchos e geradores",homeTitle:"Sobreviva à névoa",homeText:"Mapas reais da web vistos de cima e callouts clock (sem recriação), killers, survivors, perks, itens e árvore de habilidades de cada personagem.",
  heroSub:"45 killers, 55 survivors, 330 perks, itens, add-ons e offerings.",mapSub:"47 mapas em 22 realms, com layout top-down/callouts e Board editável."},
 valorant:{name:"Valorant",accent:"#FF4655",accent2:"#0F1923",tag:"FPS tático 5v5 · Patch 13.11",heroesLabel:"Agentes e armas",heroStat:"Agentes e armas",kicker:"Mira, utilitários e executes",homeTitle:"Domine cada site",homeText:"Mapas vistos de cima com callouts, agentes, armas, economia, composições e Board de executes no mesmo padrão do Overwatch.",heroSub:"30 agentes, armas com preço e dano, economia e utilitários.",mapSub:"Pool competitivo e demais mapas: plantas vistas de cima, callouts, sites e Board editável."},
 cs2:{name:"Counter-Strike 2",accent:"#F59E0B",accent2:"#1E3A5F",tag:"FPS tático 5v5 · Premier Season Five",heroesLabel:"Armas e utilitários",heroStat:"Armas e economia",kicker:"Economia, smokes e retakes",homeTitle:"Leia o round antes do buy",homeText:"Mapas Active Duty vistos de cima com callouts, armas, economia, utilitários, composições CT/TR e Board de táticas.",heroSub:"Armas com preço e dano, granadas, economia e funções CT/TR.",mapSub:"Active Duty e demais mapas: radares vistos de cima, callouts, sites e Board editável."},
 r6:{name:"Rainbow Six Siege",accent:"#E8B33D",accent2:"#1B2A3A",tag:"FPS tático 5v5 · Y11S4 Operation Vital Signal",heroesLabel:"Operadores e armas",heroStat:"Operadores e armas",kicker:"Destruição, informação e site",homeTitle:"Segure o site, andar por andar",homeText:"27 mapas vistos de cima com filtro de andar 1, 2 e 3, 78 operadores com gadget, armas, meta de bans e Board de setups no mesmo padrão do Overwatch.",
  heroSub:"39 atacantes e 39 defensores com gadget, velocidade e blindagem; 79 armas catalogadas.",mapSub:"Pool ranqueado de 15 mapas + demais: plantas por andar (1, 2, 3, porão, telhado) e Board editável."},
 lol:{name:"League of Legends",accent:"#0AC8B9",accent2:"#C8AA6E",tag:"MOBA 5v5 · Patch 26.24",heroesLabel:"Campeões",heroStat:"Campeões e itens",kicker:"Draft, selva e objetivos épicos",homeTitle:"Leia o Rift antes do draft",homeText:"Campeões, itens, rotas, buffs e objetivos para planejar os cinco papéis.",
  heroSub:"173 campeões, itens lendários e 109 componentes/consumíveis.",mapSub:"Summoner's Rift e ARAM: rotas, selva, objetivos e timers."}};
let game=localStorage.getItem("otc-game")||"overwatch"; if(!GAMES[game])game="overwatch";
let DB={},ASSETS={},view="home",query="",filter="Todos",selected=null,switchSeq=0;
const root=()=>$("#games-root");
const slugify=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function assetKey(a,name){const sl=slugify(name);if(a[sl]||a[name])return a[sl]?sl:name;
 const k=Object.keys(a).filter(k=>sl.endsWith("-"+k)||sl===k||sl.includes(k)).sort((x,y)=>y.length-x.length)[0];return k||null;}
function imgFor(kind,name){const a=(ASSETS[game]||{})[kind]||{};const k=assetKey(a,name);const f=k?a[k]:null;
 return f?"/games-assets/"+game+"/"+f+"?v="+(window.ASSET_V||""):null;}
function creditFor(kind,name){const a=((ASSETS[game]||{}).creditos||{})[kind]||{};const k=assetKey(a,name);return k?a[k]:null;}
/* Correspondência EXATA no manifesto (sem fuzzy): variante só existe se o
   arquivo real estiver catalogado. O fuzzy fazia "X ortogonal" casar com "X"
   e o Board abria imagem inexistente (404) -> mapa sumia e pins agrupavam. */
function assetFileExact(kind,name){const a=(ASSETS[game]||{})[kind]||{};const sl=slugify(name);
 const alias={"wreckers-yard":"wrecker-s-yard"}[sl];return a[sl]||(alias?a[alias]:null)||null;}
function imgExact(kind,name){const f=assetFileExact(kind,name);
 return f?"/games-assets/"+game+"/"+f+"?v="+(window.ASSET_V||""):null;}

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
 timers_e_camadas_do_board:"Timers e camadas do Board",categorias:"Categorias",mapas_core:"Mapas",resumo_pt_br:"Resumo",motivo:"Motivo",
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
 }else if(game==="valorant"||game==="cs2"||game==="r6"||game==="r6"){
  gal=ms.filter(m=>m.name!==it.name&&m.img).map(m=>({name:m.name,img:m.img,target:m.name}));
 }else if(game==="dbd"){
  gal=ms.filter(m=>m.tag&&m.tag===it.tag&&m.name!==it.name&&m.img)
   .map(m=>({name:m.name,img:m.img,target:m.name}));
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
 if(game==="dbd")return dbdHeroes();
 if(game==="deadlock")return [...(DB.deadlock.herois.lista||[]).map(h=>
  item(h.nome||h.name,h.tipo_valve_pt_br||"",h,h.fontes,"","herois")),
  ...(DB.deadlock.itens_lista||[]).map(i=>item(i.nome,"Item · "+i.categoria,
   [{title:"Custo",lines:[i.custo]},{title:"Categoria",lines:[i.categoria]},
    ...(i.descricao?[{title:"Descrição",lines:[i.descricao]}]:[])],null,"","itens"))];
 if(game==="marvel")return Object.entries(DB.marvel.herois_por_funcao||{}).flatMap(([role,list])=>
  list.map(h=>item(h.nome||h.name,role,h,h.fontes,"","herois")));
 if(game==="valorant")return [...(DB.valorant.agentes||[]).map(a=>item(a.nome,a.funcao||"Agente",a,DB.valorant.fontes,"","agentes")),
  ...(DB.valorant.armas||[]).map(a=>item(a.nome,"Arma · "+(a.categoria||""),a,DB.valorant.fontes,"","armas"))];
 if(game==="r6")return [...(DB.r6.operadores||[]).map(o=>item(o.nome,o.lado,[{title:"Resumo",lines:[o.resumo]},{title:"Gadget",lines:[o.gadget]},{title:"Velocidade e blindagem",lines:["Velocidade "+o.velocidade+" · Blindagem "+o.blindagem,...(o.vel_blind_nota?[o.vel_blind_nota]:[])]}],DB.r6.fontes,o.gadget,"operadores")),
  ...(DB.r6.armas||[]).map(a=>item(a.nome,"Arma · "+(a.categoria||""),a,DB.r6.fontes,"","armas"))];
 if(game==="cs2")return [...(DB.cs2.armas||[]).map(a=>item(a.nome,"Arma · "+(a.categoria||""),a,DB.cs2.fontes,"","armas")),
  ...(DB.cs2.utilitarios||[]).map(a=>item(a.nome,"Utilitário",a,DB.cs2.fontes,"","utilitarios"))];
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
 if(game==="dbd")return dbdMaps();
 if(game==="deadlock"){const m=DB.deadlock.mapa;
  return [item(m.nome,"Mapa único · 3 lanes",m,DB.deadlock.fontes_gerais,"","mapas")];}
 if(game==="marvel")return [...(DB.marvel.mapas_core_6v6||[]),...(DB.marvel.mapas_outros_arcade_evento_social||[])]
  .map(m=>item(m.nome,m.modo||"",m,m.fontes,"","mapas"));
 if(game==="valorant"||game==="cs2"||game==="r6")return (DB[game].mapas||[]).map(m=>item(m.nome,m.tag||"",m,DB[game].fontes,"","mapas"));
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
 if(game==="valorant"||game==="cs2"||game==="r6")return [...(DB[game].academia||[]).map(a=>item(a.nome,a.tag||"Academia",[{title:"Detalhes",lines:a.linhas||[]}],DB[game].fontes)),
  ...(DB[game].comps_recomendadas||[]).map(c=>item(c.nome||c.titulo||"Composição recomendada","Composições",c,DB[game].fontes))];
 if(game==="dbd")return (DB.dbd.academia||[]).map(a=>item(a.nome,a.tag,[{title:"Detalhes",lines:a.linhas}],DB.dbd.fontes));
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
function allSources(){return (game==="valorant"||game==="cs2"||game==="r6")?DB[game].fontes:game==="dbd"?DB.dbd.fontes:game==="deadlock"?DB.deadlock.fontes_gerais:game==="marvel"?DB.marvel.fontes:game==="lol"?DB.lol.fontes:DB.fortnite.sources;}
function sentSources(){return (DB[game]&&DB[game].fontes_enviadas)||[];}
function sentSourcesHtml(){const list=sentSources();if(!list.length)return"";
 const drive=DB[game].pasta_drive_enviada;
 return `<section class="panel"><h3>Fontes enviadas — ${esc(GAMES[game].name)} (${list.length})</h3>
 <p class="muted">Links enviados em 16/12/2026, cruzados com os dados do site. Divergências e fontes desatualizadas estão marcadas; nada foi somado ou inventado.</p>
 ${drive?`<p><a href="${esc(drive.url)}" target="_blank" rel="noopener noreferrer">${esc(drive.rotulo)} ↗</a></p>`:""}
 <div class="sent-sources">${list.map(s=>`<div class="sent-source${s.nota?" has-note":""}">
  <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.rotulo)} ↗</a>
  <span class="muted">${esc(s.url)}</span>${s.nota?`<p class="source-note">⚠ ${esc(s.nota)}</p>`:""}</div>`).join("")}</div></section>`;}
function uncertainties(){return (game==="valorant"||game==="cs2"||game==="r6")?(DB[game].meta||{}).incertezas_gerais:game==="dbd"?DB.dbd.meta.incertezas_gerais:game==="deadlock"?DB.deadlock.incertezas_globais:game==="fortnite"?DB.fortnite.uncertainties_and_conflicts:game==="lol"?DB.lol.meta.incertezas_gerais:(DB.marvel.meta||{}).incertezas_gerais;}

/* ---------- variantes de mapa (modelos da web, pessoa escolhe) ---------- */
const V=(label,file,credit,desc)=>({label,file,credit,desc});
const GC="Gamecoach (gamecoach.gg) — uso livre com crédito e link · arte do mapa © do estúdio";
function variantsOf(it){
 const n=it.name;
 if(game==="r6"){const m=(DB.r6.mapas||[]).find(x=>x.nome===n)||{};
  const vs=(m.andares||[]).map(a=>V(a.label+" — planta vista de cima",a.arquivo,a.credito,
   "Filtro de andar: "+a.label+" de "+n+". Sobreponha outro andar para ver escadas e hatches."));
  return vs.length?vs:[V("Planta não verificada (ausente)",null,"","Sem planta verificada nas fontes para este mapa — marcado como ausente, sem imagem inventada.")];}
 if(game==="deadlock")return [
  V("Completo interativo (ruas + todas as camadas)","mapa-api-ruas.webp","Valve via Deadlock API (arquivos do jogo)","Base alinhada às posições exatas: ligue objetivos, neutros, lojas, cura, mobilidade, túneis, buffs e caixas nas Camadas do Board."),
  V("Túneis subterrâneos (API)","mapa-api-tuneis.webp","Valve via Deadlock API","Rede subterrânea: Mid-Boss, lojas secretas e teleporters. Sobreponha sobre Ruas."),
  V("Rat tunnels / vents (API)","mapa-api-rat-tunnels.webp","Valve via Deadlock API","Atalhos de vents para heróis pequenos/formas especiais."),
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
 if(game==="dbd"){
  /* Só mapas que existem na web (sem recriação): ortogonais reais do
     u/DrBabyhead (Ormond/Blood Lodge/Yamaoka + porão), renderizados
     SamoelColt & hapygahs, Trickster da wiki, callouts clock Hens333 e
     arte IconMap da wiki. Mapa sem vista de cima na web abre no callout. */
  const vs=[];
  const ort=assetFileExact("topdown",it.name+" ortogonal");
  if(ort)vs.push(V("Vista de cima (ortogonal — Reddit)",ort,"Render top-down de u/DrBabyhead — Reddit r/deadbydaylight (post 1i2803z) · arte © Behaviour Interactive","Mapa visto de cima com as texturas do jogo, como a referência enviada. Tiles e spawns variam por partida."));
  const ortUp=assetFileExact("topdown",it.name+" andar superior ortogonal");
  if(ortUp)vs.push(V("Vista de cima — andar superior (ortogonal)",ortUp,"Render top-down de u/DrBabyhead — Reddit r/deadbydaylight (post 1i2803z) · arte © Behaviour Interactive","Andar superior do main building visto de cima."));
  const top=assetFileExact("topdown",it.name);
  if(top)vs.push(V("Vista de cima renderizada (SamoelColt)",top,"SamoelColt & hapygahs — mapas renderizados da comunidade (Steam guide 2899093390) · arte © Behaviour Interactive","Mapa renderizado visto de cima, com main building, shack e setores clock. Tiles, pallets e spawns variam por partida."));
  for(const fl of ["upper floor","lower floor"]){const f=assetFileExact("topdown",it.name+" "+fl);
   if(f)vs.push(V(fl==="upper floor"?"Vista de cima — andar superior":"Vista de cima — andar inferior",f,"SamoelColt & hapygahs — mapas renderizados da comunidade (Steam guide 2899093390) · arte © Behaviour Interactive","Andar do mapa renderizado visto de cima."));}
  const call=assetFileExact("callouts",it.name);
  if(call)vs.push(V("Callouts clock (Hens333)",call,"Layout clock de Hens333 (hens333.com/callouts), imagens de Lethiuh","Mapa dividido como relógio: 12 no topo (main building), 6 embaixo. Tiles, pallets e spawns variam por partida."));
  const porao=assetFileExact("topdown","porao ortogonal");
  if(porao)vs.push(V("Porão visto de cima (ortogonal)",porao,"Render top-down de u/DrBabyhead — Reddit r/deadbydaylight (post 1i2803z) · arte © Behaviour Interactive","Porão genérico: 4 ganchos, escada e baú. Fica no main building ou na shack."));
  if(it.img)vs.push(V("Arte do mapa (IconMap)",null,it.credit||"Dead by Daylight Wiki · © Behaviour Interactive","Arte oficial do mapa."));
  return vs.length?vs:[V("Mapa",null,it.credit||"","")];}
 if(game==="valorant"||game==="cs2"||game==="r6"){
  const vs=[];const call=assetFileExact("callouts",it.name),top=assetFileExact("mapas",it.name);
  if(call)vs.push(V("Callouts (mapa visto de cima)",call,it.credit||"Fonte da comunidade indicada na ficha · arte © do estúdio","Planta/radar com nomes das posições para comunicação."));
  if(top&&top!==call)vs.push(V("Mapa visto de cima (limpo)",top,it.credit||"Arte © do estúdio","Planta/radar limpo para desenhar rotas, smokes e executes por cima."));
  if(it.img&&!vs.length)vs.push(V("Mapa",null,it.credit||"",""));
  return vs.length?vs:[V("Mapa",null,it.credit||"","")];}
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
 const saved=storeGet("otc-map-variants-v2",{})[k]||{};
 return{vs,base:vs[Math.min(detailVariant[k]??saved.base??0,vs.length-1)]||vs[0],
  baseIdx:Math.min(detailVariant[k]??saved.base??0,vs.length-1),
  overlayIdx:detailOverlay[k]??saved.overlay??-1,op:detailOverlayOp[k]??saved.op??.55};}
function saveVariantState(it){const k=game+"|"+it.name;const all=storeGet("otc-map-variants-v2",{});
 all[k]={base:detailVariant[k]??0,overlay:detailOverlay[k]??-1,op:detailOverlayOp[k]??.55};
 storeSet("otc-map-variants-v2",all);}

/* ---------- pontos integrados (camadas ligáveis, como no Overwatch) ---------- */
/* Posições lidas do mapa oficial/relatos — aproximadas e rotuladas como tal. */
const P=(x,y,label,icon,color,note)=>({x,y,label,icon,color,note:note||""});
const DL_MAP={"camps":[[0.651,0.5878,"Chinatown Bell 1","vault",2499],[0.0699,0.5,"Dock","strong",289],[0.3457,0.5586,"Slums Garage Down","medium",256],[0.1667,0.5595,"Dock Authority","weak",264],[0.869,0.6064,"Park Chapel","medium",257],[0.9271,0.5,"Park Gate","strong",256],[0.7202,0.3266,"Theater Upstairs 02","medium",944],[0.7932,0.4552,"Park Club","weak",264],[0.1299,0.4051,"Construction","medium",262],[0.3482,0.5744,"Slums Garage Up","vault",564],[0.2714,0.5833,"Basketball","strong",264],[0.2664,0.5316,"Slums Bodega Down","medium",-128],[0.7113,0.4137,"Theater Stage 01","strong",256],[0.6935,0.3705,"Theater Balcony","vault",1008],[0.6994,0.4524,"Theater Down","medium",-128],[0.2917,0.381,"Hq 01","medium",264],[0.6027,0.5446,"Drug Store","vault",400],[0.7083,0.5893,"Nursery Downstairs","medium",264],[0.6801,0.686,"Chinatown Street","strong",376],[0.3363,0.7039,"Slums Warehouse","strong",384],[0.3968,0.4524,"Hotel 01","vault",392],[0.5893,0.6622,"Chinatown Fish","medium",406],[0.2917,0.6786,"Slums Storage","medium",384],[0.7649,0.5804,"Park Library Roof","medium",944],[0.2351,0.4226,"Hq Roof","medium",936],[0.6458,0.6808,"Chinatown Bell 02","strong",725],[0.244,0.6711,"Sw Bodega Upstairs","medium",392],[0.7708,0.3147,"Ne Theater Upstairs","medium",384],[0.7932,0.3973,"Park Mansion Roof","medium",1000],[0.2292,0.6116,"Slums Roof","medium",1088],[0.4397,0.4568,"Nw Utility South","weak",384],[0.5655,0.5461,"Se Utility","weak",384],[0.6756,0.4137,"Theater Stage 02","medium",256],[0.6112,0.6298,"Chinatown Alley","strong",376],[0.314,0.5789,"Slums Alley","medium",248],[0.7693,0.558,"Park Library Vault","vault",264],[0.2336,0.4435,"York Radio Vault","vault",256],[0.2247,0.5551,"Dock Authority Vault","vault",264],[0.7749,0.4373,"Park Club Vault","vault",264],[0.4107,0.5402,"Dept Store","medium",256],[0.5908,0.4613,"Oracle","medium",256],[0.099,0.3017,"Nw Bank","medium",648],[0.872,0.7202,"Sw Asylum","medium",376],[0.3869,0.381,"Plaza Rink 02","medium",-44],[0.3229,0.3129,"Plaza Corner","strong",384],[0.4613,0.3185,"Plaza Rink 03","strong",384],[0.3616,0.381,"Plaza Rink 01","strong",-44],[0.6771,0.3278,"Theater Lobby","medium",448],[0.6548,0.3274,"Theater Upstairs 01","medium",944],[0.3988,0.3586,"Plaza Pit Vault1","vault",-32],[0.3988,0.4033,"Plaza Pit Vault2","vault",-32]],"snacks":[[0.1012,0.6458],[0.1272,0.381],[0.1305,0.314],[0.1336,0.314],[0.1726,0.2946],[0.2098,0.6652],[0.2128,0.5781],[0.2188,0.6711],[0.2299,0.4799],[0.2381,0.6436],[0.247,0.3774],[0.2701,0.6726],[0.2723,0.5506],[0.308,0.7068],[0.3281,0.6592],[0.3839,0.2679],[0.4226,0.4405],[0.5833,0.5536],[0.5878,0.7024],[0.619,0.7381],[0.628,0.2679],[0.6458,0.6801],[0.6503,0.4449],[0.686,0.7039],[0.6949,0.2917],[0.6994,0.6458],[0.7336,0.4423],[0.744,0.3378],[0.744,0.317],[0.7619,0.7887],[0.7646,0.5166],[0.7756,0.3095],[0.8385,0.7321],[0.8542,0.3065],[0.8694,0.6376],[0.8958,0.3587]],"steam":[[0.0871,0.3596],[0.099,0.6607],[0.1131,0.3836],[0.173,0.6176],[0.1745,0.3065],[0.2292,0.5112],[0.256,0.6205],[0.2641,0.4115],[0.2649,0.3244],[0.2679,0.6146],[0.2753,0.6064],[0.2989,0.5268],[0.3177,0.6749],[0.3203,0.4855],[0.3363,0.4345],[0.3586,0.4717],[0.3795,0.381],[0.4033,0.5685],[0.4412,0.433],[0.462,0.465],[0.4643,0.5744],[0.4669,0.3508],[0.4747,0.5432],[0.4823,0.2915],[0.5143,0.7108],[0.5253,0.4568],[0.5313,0.6492],[0.5438,0.5303],[0.5744,0.6228],[0.6055,0.3795],[0.6071,0.4375],[0.6187,0.4319],[0.6202,0.3542],[0.622,0.6053],[0.6354,0.256],[0.649,0.7169],[0.6525,0.6563],[0.6637,0.5655],[0.6797,0.5145],[0.6823,0.2865],[0.6935,0.4732],[0.6994,0.3932],[0.747,0.4338],[0.7649,0.5655],[0.7723,0.4888],[0.7946,0.3423],[0.8339,0.7132]],"veils":[[0.1689,0.6101],[0.2623,0.3759],[0.2708,0.5632],[0.276,0.695],[0.2917,0.4293],[0.3114,0.5499],[0.3274,0.5871],[0.3274,0.5618],[0.3594,0.4464],[0.3653,0.4405],[0.4278,0.6004],[0.436,0.5208],[0.4368,0.5655],[0.4401,0.4821],[0.4613,0.3393],[0.4836,0.5484],[0.5164,0.4516],[0.5387,0.6607],[0.5599,0.5179],[0.5632,0.4345],[0.564,0.4792],[0.5722,0.3996],[0.6347,0.5595],[0.6406,0.5536],[0.6812,0.4416],[0.7083,0.5707],[0.7202,0.3077],[0.7398,0.6384],[0.744,0.593],[0.7701,0.3765]],"ropes":[[0.1629,0.6124],[0.2009,0.4018],[0.2835,0.6399],[0.2876,0.5495],[0.3095,0.6629],[0.3166,0.526],[0.3166,0.4617],[0.3514,0.6012],[0.4185,0.2664],[0.465,0.5513],[0.535,0.4487],[0.6436,0.5878],[0.6834,0.5383],[0.6834,0.474],[0.7046,0.3676],[0.7991,0.6071],[0.8162,0.3824]],"pads":[[0.1098,0.3243],[0.2158,0.5327],[0.3006,0.381],[0.3565,0.8285],[0.3899,0.4747],[0.4182,0.4068],[0.4185,0.3544],[0.4684,0.1626],[0.5247,0.8285],[0.5848,0.5952],[0.6112,0.5265],[0.6153,0.6812],[0.6507,0.1626],[0.6935,0.4315],[0.7068,0.6101],[0.7842,0.4732],[0.8512,0.6771]],"statues":[[0.0685,0.3633],[0.0915,0.6049],[0.1086,0.5104],[0.1086,0.4896],[0.131,0.3073],[0.1504,0.3987],[0.151,0.346],[0.1614,0.763],[0.1741,0.5],[0.1782,0.6008],[0.2076,0.4468],[0.2121,0.5885],[0.2292,0.5949],[0.2381,0.5551],[0.2431,0.7559],[0.25,0.3444],[0.25,0.5528],[0.2537,0.4308],[0.2602,0.5517],[0.261,0.6071],[0.2626,0.3899],[0.266,0.5424],[0.2723,0.5387],[0.2768,0.4464],[0.2801,0.4051],[0.2827,0.676],[0.2872,0.6652],[0.2872,0.6507],[0.2872,0.6198],[0.2928,0.3511],[0.2961,0.5919],[0.2965,0.6927],[0.2987,0.5673],[0.3021,0.6347],[0.3021,0.5744],[0.3043,0.433],[0.3047,0.381],[0.3065,0.4479],[0.3145,0.5319],[0.3216,0.5183],[0.3229,0.6116],[0.328,0.1696],[0.3289,0.4643],[0.3289,0.4613],[0.3297,0.2656],[0.3333,0.5208],[0.3393,0.381],[0.3408,0.5603],[0.3434,0.381],[0.3439,0.5947],[0.3441,0.558],[0.3445,0.2481],[0.3475,0.7143],[0.3534,0.5833],[0.3539,0.561],[0.3568,0.6142],[0.3586,0.2909],[0.3624,0.4353],[0.369,0.4092],[0.3705,0.635],[0.3862,0.2738],[0.3918,0.6016],[0.4063,0.3899],[0.4063,0.372],[0.4159,0.5696],[0.4211,0.3216],[0.4211,0.2794],[0.4263,0.3289],[0.4358,0.2751],[0.439,0.3943],[0.442,0.5],[0.4568,0.3307],[0.4621,0.6042],[0.4714,0.5562],[0.4754,0.369],[0.4814,0.5283],[0.4842,0.3112],[0.4892,0.545],[0.4913,0.4888],[0.4914,0.5114],[0.4926,0.4222],[0.4948,0.4955],[0.5,0.5295],[0.5,0.4705],[0.5053,0.5047],[0.5086,0.4886],[0.5087,0.5112],[0.5108,0.455],[0.5112,0.6942],[0.5186,0.4717],[0.5253,0.6302],[0.5357,0.3981],[0.558,0.5007],[0.5692,0.7128],[0.5722,0.5759],[0.5826,0.4304],[0.5843,0.6073],[0.6027,0.4141],[0.6065,0.6121],[0.6213,0.7321],[0.6287,0.7485],[0.6295,0.7262],[0.6339,0.5623],[0.6384,0.3817],[0.6396,0.356],[0.6429,0.7552],[0.6429,0.6057],[0.6432,0.388],[0.6436,0.6129],[0.6436,0.567],[0.6436,0.5625],[0.6443,0.6958],[0.6462,0.3828],[0.6467,0.3406],[0.6473,0.6958],[0.6481,0.6643],[0.6579,0.311],[0.6618,0.7256],[0.6656,0.4609],[0.6696,0.5372],[0.6752,0.5279],[0.6768,0.3681],[0.6771,0.3884],[0.6853,0.4643],[0.6869,0.615],[0.6935,0.3865],[0.6935,0.3612],[0.6957,0.4643],[0.6961,0.567],[0.6978,0.4232],[0.7005,0.5908],[0.7009,0.4293],[0.7039,0.4081],[0.7039,0.6093],[0.7064,0.2172],[0.7132,0.6105],[0.7133,0.2935],[0.7143,0.4658],[0.7225,0.3467],[0.7228,0.638],[0.724,0.5387],[0.7277,0.5759],[0.7336,0.638],[0.7336,0.4524],[0.7366,0.7746],[0.7378,0.3409],[0.7388,0.3408],[0.7396,0.4286],[0.7413,0.3651],[0.753,0.4003],[0.756,0.5632],[0.7723,0.3891],[0.7814,0.5538],[0.785,0.2186],[0.7913,0.4059],[0.7946,0.2411],[0.8065,0.5],[0.8067,0.41],[0.8211,0.7609],[0.8449,0.6801],[0.8594,0.5938],[0.8698,0.6879],[0.8795,0.6235],[0.8914,0.5104],[0.8914,0.4896],[0.8996,0.7083],[0.9048,0.3958],[0.9163,0.6411]],"crates":[[0.0826,0.3214],[0.086,0.3213],[0.0871,0.5655],[0.0871,0.5618],[0.0878,0.5439],[0.0878,0.5402],[0.103,0.6745],[0.1067,0.6745],[0.119,0.3467],[0.1194,0.343],[0.122,0.3917],[0.1302,0.3783],[0.1303,0.3824],[0.1389,0.4199],[0.1462,0.2976],[0.1462,0.2939],[0.1464,0.2902],[0.1488,0.731],[0.1488,0.7257],[0.1506,0.4064],[0.1507,0.6445],[0.1541,0.3889],[0.1546,0.6449],[0.1615,0.2634],[0.1648,0.2634],[0.1844,0.6026],[0.1844,0.5989],[0.1986,0.7709],[0.1987,0.7746],[0.202,0.6084],[0.202,0.5078],[0.202,0.4926],[0.2037,0.6084],[0.2053,0.4428],[0.2053,0.4394],[0.2055,0.4042],[0.2093,0.4042],[0.2158,0.5897],[0.2159,0.5878],[0.2169,0.625],[0.2169,0.6213],[0.218,0.6711],[0.2183,0.6957],[0.2254,0.5949],[0.2266,0.5685],[0.2266,0.5666],[0.2266,0.5647],[0.2266,0.2173],[0.2299,0.2173],[0.2329,0.5949],[0.2403,0.7712],[0.2404,0.7676],[0.2417,0.6265],[0.2433,0.753],[0.2439,0.7484],[0.2455,0.6265],[0.2465,0.6525],[0.2506,0.6529],[0.2533,0.3448],[0.2539,0.6529],[0.257,0.3448],[0.26,0.548],[0.26,0.5443],[0.2656,0.4157],[0.2656,0.4122],[0.266,0.4342],[0.2671,0.4301],[0.2719,0.3065],[0.2719,0.2072],[0.2727,0.5789],[0.2727,0.577],[0.2738,0.532],[0.2746,0.8125],[0.2753,0.3951],[0.2753,0.3065],[0.2753,0.2072],[0.2768,0.4051],[0.2772,0.3951],[0.2775,0.532],[0.2781,0.8164],[0.2783,0.3237],[0.279,0.3951],[0.2835,0.6853],[0.2835,0.6819],[0.2835,0.4051],[0.2841,0.3218],[0.2857,0.3512],[0.2865,0.6752],[0.2879,0.5915],[0.2887,0.2246],[0.2894,0.3512],[0.2902,0.6752],[0.2914,0.2272],[0.2928,0.5915],[0.2939,0.6287],[0.2939,0.625],[0.2958,0.5117],[0.2976,0.5117],[0.3073,0.5592],[0.3073,0.5554],[0.308,0.6287],[0.3095,0.4479],[0.3131,0.4479],[0.3149,0.558],[0.3155,0.474],[0.3167,0.3804],[0.3168,0.5584],[0.3177,0.3761],[0.3178,0.3848],[0.3186,0.5584],[0.3199,0.2428],[0.322,0.3867],[0.3223,0.3751],[0.3227,0.2453],[0.3229,0.468],[0.3237,0.6071],[0.3237,0.6038],[0.3251,0.715],[0.3253,0.1668],[0.3259,0.5158],[0.326,0.5215],[0.3266,0.468],[0.3271,0.3849],[0.3274,0.3761],[0.3278,0.3804],[0.3289,0.5208],[0.3298,0.2686],[0.3317,0.558],[0.3335,0.558],[0.3354,0.5584],[0.3374,0.4531],[0.3378,0.5208],[0.3384,0.3839],[0.3384,0.378],[0.3445,0.3531],[0.3451,0.4085],[0.3495,0.6142],[0.3497,0.6001],[0.3519,0.6213],[0.3534,0.6481],[0.3534,0.6142],[0.3534,0.6011],[0.3534,0.5871],[0.3557,0.6213],[0.362,0.25],[0.3624,0.7068],[0.3624,0.7028],[0.3659,0.2493],[0.3661,0.4085],[0.3676,0.2872],[0.3676,0.2835],[0.3676,0.2578],[0.3676,0.2541],[0.369,0.3531],[0.3708,0.2541],[0.372,0.4085],[0.3728,0.5744],[0.3729,0.5791],[0.3735,0.6354],[0.3787,0.4453],[0.3806,0.4453],[0.3869,0.5519],[0.3888,0.3531],[0.3891,0.5519],[0.3962,0.5867],[0.3996,0.5867],[0.4033,0.5227],[0.4145,0.4435],[0.4152,0.6633],[0.4153,0.6615],[0.4155,0.6596],[0.4163,0.4438],[0.4189,0.5696],[0.4206,0.3253],[0.4206,0.3179],[0.4232,0.5734],[0.4246,0.5748],[0.4278,0.2798],[0.4286,0.4803],[0.4327,0.5188],[0.4338,0.4808],[0.4356,0.4808],[0.436,0.2682],[0.4361,0.2719],[0.4382,0.3698],[0.4382,0.3664],[0.4397,0.6322],[0.4429,0.6308],[0.4431,0.4226],[0.4468,0.4226],[0.4487,0.6071],[0.4509,0.5387],[0.4524,0.6071],[0.4546,0.5387],[0.455,0.4728],[0.4561,0.6071],[0.4561,0.4263],[0.4565,0.3344],[0.4567,0.4496],[0.4585,0.4496],[0.4598,0.4263],[0.4628,0.6935],[0.4665,0.6935],[0.4725,0.5089],[0.4727,0.3118],[0.4751,0.3936],[0.4751,0.3899],[0.4754,0.3728],[0.4754,0.3653],[0.4762,0.3006],[0.4763,0.312],[0.4792,0.5491],[0.4853,0.3291],[0.4859,0.5897],[0.4878,0.3318],[0.4881,0.5893],[0.4885,0.4225],[0.4896,0.5708],[0.49,0.5897],[0.4904,0.4226],[0.4916,0.5708],[0.4916,0.3426],[0.4947,0.6638],[0.4978,0.5666],[0.4978,0.5439],[0.4978,0.4561],[0.4996,0.5669],[0.5014,0.2962],[0.5015,0.567],[0.5022,0.5439],[0.5022,0.4561],[0.5026,0.4373],[0.5045,0.4374],[0.5051,0.2962],[0.5063,0.4377],[0.5065,0.3359],[0.5071,0.6582],[0.5129,0.6673],[0.5141,0.6935],[0.5171,0.6674],[0.5179,0.6935],[0.5238,0.6994],[0.5246,0.6912],[0.5246,0.6332],[0.5246,0.6272],[0.5249,0.6101],[0.5249,0.6064],[0.5272,0.4911],[0.5294,0.6912],[0.5299,0.306],[0.5337,0.3068],[0.5439,0.5751],[0.5439,0.3936],[0.5461,0.5268],[0.5476,0.5751],[0.5476,0.3936],[0.5491,0.4628],[0.5513,0.3936],[0.5523,0.4297],[0.5528,0.4628],[0.556,0.5774],[0.558,0.5774],[0.5615,0.3677],[0.5632,0.5766],[0.5642,0.3404],[0.5644,0.519],[0.5644,0.3378],[0.5648,0.3658],[0.5662,0.519],[0.5665,0.7101],[0.567,0.5766],[0.5681,0.6645],[0.5685,0.5711],[0.5703,0.5711],[0.5718,0.7154],[0.5731,0.519],[0.5792,0.4304],[0.5818,0.426],[0.5841,0.6257],[0.5852,0.6137],[0.5878,0.7411],[0.5878,0.6243],[0.5891,0.6138],[0.6001,0.4133],[0.6038,0.4133],[0.6058,0.6165],[0.6058,0.6076],[0.6137,0.312],[0.6137,0.308],[0.6176,0.4345],[0.6198,0.4345],[0.622,0.5568],[0.6224,0.7481],[0.6239,0.557],[0.6246,0.5543],[0.6246,0.5525],[0.625,0.6473],[0.6287,0.7299],[0.6291,0.7426],[0.6321,0.4568],[0.6338,0.6157],[0.6339,0.4568],[0.6339,0.3884],[0.6376,0.3906],[0.6376,0.3865],[0.6388,0.3531],[0.6399,0.6049],[0.6406,0.5677],[0.6434,0.3406],[0.6443,0.6645],[0.6458,0.6049],[0.6458,0.2583],[0.6466,0.5677],[0.6466,0.4012],[0.6466,0.388],[0.6496,0.2584],[0.6503,0.4018],[0.654,0.4271],[0.6626,0.5469],[0.6633,0.4375],[0.6637,0.6726],[0.6652,0.4375],[0.6711,0.3151],[0.673,0.5316],[0.673,0.4498],[0.6731,0.3687],[0.6734,0.4818],[0.6745,0.5309],[0.6751,0.3151],[0.6763,0.3962],[0.6763,0.3929],[0.6767,0.5316],[0.6767,0.4498],[0.6804,0.3676],[0.6815,0.5848],[0.683,0.3407],[0.6838,0.7723],[0.6838,0.7679],[0.6864,0.3409],[0.6875,0.6399],[0.6886,0.6592],[0.6886,0.3285],[0.6901,0.3865],[0.6912,0.4654],[0.6968,0.3865],[0.7001,0.4654],[0.7009,0.474],[0.7016,0.1822],[0.7035,0.1791],[0.7046,0.7708],[0.7053,0.3157],[0.7072,0.4085],[0.7072,0.3155],[0.7094,0.5964],[0.7094,0.5945],[0.7094,0.5923],[0.7121,0.4085],[0.7125,0.2409],[0.7148,0.6091],[0.7156,0.243],[0.718,0.6615],[0.718,0.6101],[0.7213,0.3057],[0.7243,0.4386],[0.7248,0.3057],[0.7268,0.5943],[0.7269,0.5971],[0.7269,0.591],[0.7281,0.4384],[0.7303,0.6365],[0.7307,0.4628],[0.7328,0.7692],[0.7336,0.4271],[0.7344,0.5975],[0.7351,0.7917],[0.7351,0.7716],[0.7354,0.585],[0.7354,0.5811],[0.7374,0.4524],[0.7374,0.4271],[0.7384,0.3504],[0.7385,0.7917],[0.7389,0.5637],[0.7405,0.3684],[0.7437,0.2945],[0.7462,0.2827],[0.7493,0.4003],[0.7567,0.4003],[0.7603,0.587],[0.7623,0.4109],[0.7651,0.389],[0.7688,0.389],[0.7775,0.4107],[0.7835,0.3705],[0.7842,0.484],[0.7842,0.3743],[0.7842,0.3452],[0.7846,0.5219],[0.785,0.5586],[0.785,0.5547],[0.785,0.4717],[0.785,0.2217],[0.785,0.2158],[0.7887,0.4714],[0.7907,0.2374],[0.8002,0.4371],[0.8002,0.4334],[0.8103,0.3854],[0.8103,0.3817],[0.8199,0.7251],[0.8203,0.7679],[0.8203,0.764],[0.8237,0.7251],[0.8371,0.2519],[0.8374,0.2481],[0.8451,0.683],[0.846,0.6771],[0.8578,0.5851],[0.8601,0.671],[0.8601,0.6265],[0.8638,0.6714],[0.8638,0.6265],[0.8787,0.5952],[0.8882,0.699],[0.8884,0.6949],[0.9077,0.4606],[0.9077,0.4568],[0.9129,0.4382],[0.9129,0.4345],[0.914,0.6787],[0.9174,0.6791]],"tough":[[0.0528,0.4725],[0.064,0.526],[0.0684,0.3602],[0.0952,0.6042],[0.1496,0.3192],[0.1655,0.7627],[0.2194,0.6637],[0.2228,0.5409],[0.2345,0.4118],[0.25,0.5573],[0.2576,0.6066],[0.262,0.6749],[0.2664,0.3903],[0.285,0.526],[0.2961,0.6964],[0.304,0.192],[0.3185,0.4554],[0.3222,0.282],[0.3259,0.5298],[0.33,0.4334],[0.3307,0.6354],[0.3471,0.5949],[0.3497,0.5603],[0.3579,0.4085],[0.3631,0.3534],[0.3635,0.6138],[0.3746,0.3534],[0.3802,0.4085],[0.3817,0.6992],[0.383,0.4648],[0.3891,0.744],[0.41,0.2552],[0.4129,0.5286],[0.4263,0.3322],[0.4635,0.5327],[0.4698,0.6826],[0.4723,0.4857],[0.4725,0.5164],[0.4751,0.3702],[0.4762,0.4561],[0.4777,0.5439],[0.4874,0.4679],[0.5126,0.5326],[0.5201,0.4565],[0.5238,0.5439],[0.5249,0.6298],[0.5275,0.4836],[0.5276,0.5143],[0.5293,0.3198],[0.5365,0.4669],[0.5774,0.5893],[0.5945,0.4725],[0.6042,0.7351],[0.6287,0.2552],[0.6376,0.6129],[0.6376,0.5625],[0.6496,0.6129],[0.6496,0.5625],[0.6581,0.7262],[0.6618,0.4483],[0.6745,0.5703],[0.6815,0.5461],[0.6879,0.715],[0.7033,0.3159],[0.7076,0.6399],[0.717,0.3471],[0.7211,0.316],[0.7396,0.4252],[0.7494,0.2969],[0.7509,0.3606],[0.7589,0.7775],[0.7693,0.587],[0.779,0.4591],[0.793,0.3506],[0.9085,0.3958],[0.9168,0.6448],[0.9237,0.5223],[0.9271,0.4762]],"shops":[[0.0893,0.5904,"lane",0],[0.2009,0.4182,"lane",1],[0.3177,0.4479,"secret",-1],[0.4577,0.442,"lane",1],[0.465,0.9982,"base",0],[0.5476,0.558,"lane",0],[0.6823,0.5521,"secret",-1],[0.7991,0.5818,"lane",0],[0.9107,0.4096,"lane",1]],"teleporters":[[0.3185,0.4167],[0.3333,0.6295],[0.6667,0.3705],[0.6815,0.5833]],"urnSpawns":[[0.1938,0.5],[0.2887,0.381],[0.3289,0.6429],[0.6994,0.625],[0.7649,0.4256],[0.7932,0.5045]],"urnPads":[[0.1935,0.5004],[0.7932,0.5045]],"bridge":[[0.317,0.4937],[0.683,0.506]],"rifts":[[0.1443,0.5],[0.8557,0.5]],"bells":[[0.6258,0.593],[0.6607,0.5634],[0.6615,0.6116]],"sentries":[[0.4096,0.953,0],[0.4271,0.9382,0],[0.4539,0.9382,0],[0.4714,0.953,0],[0.5402,0.0506,1],[0.5409,0.0311,1],[0.5781,0.0311,1],[0.5789,0.0506,1]]};

function deadlockLayers(it){
 const file=(variantState(it).base||{}).file||"";
 const tall=/mapa-variante-(objetivos|lojas|lanes|callouts)/.test(file);
 const T=(x,y)=>tall?[.105+(x-.045)*.882,.065+(y-.01)*.786]:[x,y];
 const mk=(a,label,icon,color,note)=>{const[x,y]=T(a[0],a[1]);return P(x,y,label,icon,color,note);};
 const campMeta={weak:["Pequeno I","2:00 · respawn 1:25 após limpar tudo","#34D399","🌱"],
  medium:["Médio II","5:00 · respawn 4:40–4:50 após limpar tudo","#F59E0B","👺"],
  strong:["Grande III","8:00 · respawn 5:20–5:35 após limpar tudo","#F87171","👹"],
  vault:["Sinner's Sacrifice","8:00 · respawn 5:00 · só melee, jackpot = buffs permanentes","#A78BFA","🎰"]};
 const obj=[];
 const lanes=["York","Broadway","Greenwich"];
 // Coordenadas dos objetivos lidas da planta Gamecoach/API (centro das estruturas).
 const guardians=[[.17,.42],[.50,.44],[.84,.41],[.17,.58],[.50,.56],[.84,.58]];
 const walkers=[[.25,.30],[.53,.33],[.75,.30],[.25,.70],[.47,.67],[.75,.70]];
 const baseG=[[.39,.20],[.50,.24],[.62,.20],[.39,.80],[.50,.76],[.62,.80]];
 guardians.forEach((a,i)=>obj.push(mk(a,"Guardian — "+lanes[i%3]+(i<3?" (cima)":" (baixo)")+" · 5.500 HP · 1.375 almas","🗼",i<3?"#F87171":"#38BDF8","Resistência cai até 12:00. Loja da lane ao lado fecha quando ele cai.")));
 walkers.forEach((a,i)=>obj.push(mk(a,"Walker — "+lanes[i%3]+(i<3?" (cima)":" (baixo)")+" · 6.000 HP · 3.675 almas + Flex Slot","🤖",i<3?"#F87171":"#38BDF8","Pisa, atira e puxa. Resistência cai até 18:00.")));
 baseG.forEach((a,i)=>obj.push(mk(a,"Base Guardian — "+lanes[i%3]+(i<3?" (cima)":" (baixo)"),"🛡",i<3?"#F87171":"#38BDF8","Par por lane: derrubar o par libera Shrines e zipline express.")));
 [[.43,.11],[.57,.11],[.43,.89],[.57,.89]].forEach((a,i)=>obj.push(mk(a,"Shrine "+(i<2?"(cima)":"(baixo)")+" · 2.000 almas","⛩",i<2?"#F87171":"#38BDF8","Vulnerável após cair um par de Base Guardians; gera Super Troopers.")));
 obj.push(mk([.50,.05],"Patron (cima) — objetivo final","👑","#F87171","Invulnerável até os 2 Shrines caírem; duas fases."));
 obj.push(mk([.50,.95],"Patron (baixo) — objetivo final","👑","#38BDF8","Invulnerável até os 2 Shrines caírem; duas fases."));
 obj.push(mk([.50,.50],"Mid-Boss — esgotos sob Broadway · vivo desde 0:00","👹","#A78BFA","Respawn 7:00 → 6:00 → 5:00. Solta 3 cristais Rejuvenator (6,5s), quebráveis com melee pesado por qualquer time."));
 const callouts=[[.17,.50,"York · Stock Exchange → Seaport → Fairfax Factories","🟡"],
  [.50,.38,"Broadway · Uptown → Times Square → Downtown","🔵"],
  [.84,.50,"Greenwich · Umbria University → Central Park → Brownstones","🟢"],
  [.31,.35,"Plaza / Sunken Plaza — névoa roxa, drena stamina","🏛"],
  [.70,.35,"Theater — Stage Hands, cúpula de vidro","🎭"],
  [.31,.65,"Haunted Lot — quadra de basquete, Shrooms","🏀"],
  [.66,.65,"Chinatown / Bell Tower — sino denuncia quem coleta","🔔"],
  [.50,.50,"Mid Pit / Sewers — entradas com placa Rejuvenator","🕳"],
  [.50,.08,"Base de cima — spawn, loja, Soul Well, Patron","🏠"],
  [.50,.92,"Base de baixo — spawn, loja, Soul Well, Patron","🏠"]];
 const zip=[[.17,.15],[.17,.50],[.17,.85],[.50,.15],[.50,.50],[.50,.85],[.84,.15],[.84,.50],[.84,.85]];
 return [
  {id:"dl-objetivos",label:"Objetivos completos (Guardians/Walkers/Base/Shrines/Patron/Mid-Boss)",on:true,pts:obj},
  {id:"dl-callouts",label:"Callouts, lanes e distritos",on:true,pts:callouts.map(a=>mk(a,a[2],a[3],"#F1F4F9","Nome para comunicação em partida."))},
  {id:"dl-lojas",label:"Lojas (6 lane + 2 secretas + base)",on:true,pts:DL_MAP.shops.map(a=>mk(a,
    a[2]==="secret"?"Loja secreta subterrânea — os dois times usam":a[2]==="base"?"Loja da base (spawn)":"Loja da lane — fecha se o Guardian cair",
    a[2]==="secret"?"🕵":"🛒","#34D399","Itens 800/1.600/3.200/6.400 almas. Posição exata dos arquivos do jogo via Deadlock API."))},
  {id:"dl-urn",label:"Soul Urn (spawns, entrega, Rift e bridge buffs)",on:true,pts:[
    ...DL_MAP.urnSpawns.map(a=>mk(a,"Soul Urn — ponto de surgimento · 10:00 e a cada 5:00","🏺","#F59E0B","Primeira em York, alterna York/Greenwich. Carregador não usa zipline/teleporter.")),
    ...DL_MAP.urnPads.map(a=>mk(a,"Soul Urn — ponto de entrega (lado oposto)","🎯","#F59E0B","Entregar rende almas + 4 buffs permanentes ao carregador.")),
    ...DL_MAP.bridge.map(a=>mk(a,"Bridge buff — 5:00 e a cada 5:00 · melee pesado","✨","#A78BFA","Gun/Casting/Movement/Survival, dura 160s, escala até 40:00.")),
    ...DL_MAP.rifts.map(a=>mk(a,"Unstable Rift — ponte lateral · ~11:00, depois ~7min","🌀","#F87171","Capture a zona: almas + Rift Troopers empurrando a lane."))]},
  {id:"dl-neutros",label:"Neutros/Haunts + Sinner's Sacrifice (51)",on:true,pts:DL_MAP.camps.map(a=>{
    const m=campMeta[a[3]]||campMeta.medium;
    return mk(a,a[2]+" — "+m[0]+" · "+m[1]+(a[4]<0?" · subterrâneo":a[4]>700?" · alto/telhado":""),m[3],m[2],
     "Posição exata dos arquivos do jogo via Deadlock API. Timer só começa ao limpar o camp todo.");})},
  {id:"dl-cura",label:"Cura (36 Healing Snacks + bases)",on:false,pts:[
    ...DL_MAP.snacks.map(a=>mk(a,"Healing Snack — cura 14% em 4s · 2:30, respawn 2:00","🍏","#34D399","Maçã verde alada, geralmente em lugar alto.")),
    mk([.50,.08],"Spawn/fonte de cima — cura rápida + Soul Well (3:00)","✚","#34D399",""),
    mk([.50,.92],"Spawn/fonte de baixo — cura rápida + Soul Well (3:00)","✚","#34D399","")]},
  {id:"dl-mobilidade",label:"Mobilidade (ziplines, teleporters, jump pads, cordas)",on:false,pts:[
    ...zip.map((a,i)=>mk(a,"Zipline "+lanes[i%3]+" — base a base, avança até onde a lane empurrou","🚠",["#F1CC30","#38BDF8","#34D399"][i%3],"Boost a partir de 6:00 (+80% por 32s, cooldown 6min).")),
    ...DL_MAP.teleporters.map(a=>mk(a,"Teleporter — par ligado, canaliza 4s","🌀","#A78BFA","Ao lado das lojas secretas, aberto desde o início.")),
    ...DL_MAP.pads.map(a=>mk(a,"Jump pad / air vent — lança na horizontal","💨","#38BDF8","")),
    ...DL_MAP.ropes.map(a=>mk(a,"Corda — acesso vertical/telhado","🪢","#F59E0B",""))]},
  {id:"dl-tuneis",label:"Túneis, steam vents e cosmic veils",on:false,pts:[
    ...DL_MAP.steam.map(a=>mk(a,"Steam vent — esconde, sem alvo e regenera","♨","#A0ADBD","Quebra ao causar/receber dano.")),
    ...DL_MAP.veils.map(a=>mk(a,"Cosmic veil — cortina de névoa","🌫","#A78BFA","")),
    mk([.50,.50],"Esgotos/Mid Pit — rede subterrânea central","🕳","#38BDF8","Sobreponha o modelo Túneis/Rat tunnels para ver a rede."),
    mk([.32,.45],"Túnel loja secreta/teleporter (oeste)","🕳","#38BDF8",""),
    mk([.68,.55],"Túnel loja secreta/teleporter (leste)","🕳","#38BDF8","")]},
  {id:"dl-buffs",label:"Buff Containers / estátuas douradas (168)",on:false,pts:DL_MAP.statues.map(a=>
    mk(a,"Buff Container — 3:00, respawn ~2:45–3:00 · 50% buff permanente","🏆","#F59E0B","Buff fica mais forte aos 10:00 e 30:00."))},
  {id:"dl-caixas",label:"Caixas (431 + 78 tough)",on:false,pts:[
    ...DL_MAP.crates.map(a=>mk(a,"Caixa — pode dropar almas · 3:00","📦","#A0ADBD","")),
    ...DL_MAP.tough.map(a=>mk(a,"Tough crate — paga mais almas","🧱","#F59E0B",""))]},
  {id:"dl-timers",label:"Timers da partida (resumo no mapa)",on:false,pts:[
    mk([.50,.50],"0:00 Mid-Boss vivo · troopers a cada 30s (25s aos 20:00, 20s aos 35:00)","⏱","#F1F4F9",""),
    mk([.30,.50],"2:00 camps pequenos · 2:30 snacks · 3:00 caixas/buffs/Soul Well","⏱","#F1F4F9",""),
    mk([.70,.50],"5:00 camps médios + bridge buffs · 6:00 zipline boost · 8:00 grandes + Sinner's","⏱","#F1F4F9",""),
    mk([.50,.25],"10:00 Soul Urn · ~11:00 Unstable Rift · buffs nível 2 (30:00 nível 3)","⏱","#F1F4F9","")]}
 ];}
function integratedLayers(it){
 if(game==="valorant"||game==="cs2"||game==="r6"){
  const m=(DB[game].mapas||[]).find(x=>x.nome===it.name)||{};
  const pts=m.pontos_aproximados?.pontos||m.pontos||{};
  const arr=Object.entries(pts).map(([label,v])=>P((v.x>1?v.x/100:v.x),(v.y>1?v.y/100:v.y),label,/site|bombsite/i.test(label)?"◆":/spawn/i.test(label)?"⌂":"📍",game==="valorant"?"#FF4655":"#F59E0B","Posição aproximada lida da planta/radar com callouts (±5–10%); não é coordenada oficial."));
  const callObj=(m.callouts||[]).filter(c=>c&&typeof c==="object"&&isFinite(c.x)&&isFinite(c.y));
  const call=(m.callouts||[]).filter(c=>typeof c==="string");
  return [...(arr.length?[{id:"sites",label:"Sites, spawns e mid (aproximado)",on:true,pts:arr}]:[]),
   ...(callObj.length?[{id:"callouts",label:"Callouts ("+callObj.length+")",on:true,pts:callObj.map(c=>P(c.x,c.y,c.nome,"📍",game==="valorant"?"#FF4655":"#F59E0B",(c.super_regiao||"")+" "+(c.regiao||"")))}]:[]),
   ...(call.length?[{id:"callouts-lista",label:"Callouts do mapa ("+call.length+") — lista na ficha",on:false,pts:[]}]:[])];}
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
 if(game==="dbd")return dbdLayers(it);
 if(game==="deadlock")return deadlockLayers(it);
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
 lol:[["ward","👁 Sentinela"],["objetivo","◎ Objetivo"],["buff","🔵 Buff"],["perigo","⚠ Perigo"]],
 valorant:[["spike","◆ Spike"],["smoke","☁ Smoke"],["flash","✦ Flash"],["molly","🔥 Molly"],["info","👁 Info"],["perigo","⚠ Perigo"]],
 cs2:[["smoke","☁ Smoke"],["flash","✦ Flashbang"],["molotov","🔥 Molotov"],["he","💥 HE"],["bomba","◆ Bomba"],["perigo","⚠ Perigo"]],
 r6:[["bombsite","◆ Bombsite"],["hatch","⬇ Hatch"],["camera","👁 Câmera"],["reforco","🧱 Reforço"],["rotacao","↻ Rotação"],["perigo","⚠ Perigo"]],
 dbd:[["gerador","⚙ Gerador"],["gancho","🪝 Gancho"],["pallet","🪵 Pallet"],["janela","🪟 Janela"],["totem","🕯 Totem"],["bau","🧰 Baú"],["portao","🚪 Portão de saída"],["escotilha","🕳 Escotilha"],["porao","⬇ Porão"],["perigo","⚠ Perigo"]]};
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
function boardPalette(){return heroesOf().filter(h=>h.img&&!(h.tag||"").startsWith("Item")&&!(h.tag||"").startsWith("Perk")&&!(h.tag||"").startsWith("Add-on")&&!(h.tag||"").startsWith("Offering"));}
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
  return `<h3>${game==="fortnite"?"Itens (pins)":game==="dbd"?"Killers e survivors (pins)":"Heróis (pins)"}</h3>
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
 fit(); /* tamanho já no primeiro frame: pins nunca agrupam esperando a imagem */
 img.onload=fit;
 img.onerror=()=>{const fb=boardMap.img;if(fb&&img.src.indexOf(fb.split("?")[0])<0){img.onerror=()=>fit();img.src=fb;}else fit();};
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
  if((boardTool==="move"||boardTool==="pin")&&pinEl){const i=+pinEl.dataset.gbpinel;selPin=i;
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
 const roster=hs.filter(h=>h.img&&!(h.tag||"").startsWith("Item")&&!(h.tag||"").startsWith("Perk")&&!(h.tag||"").startsWith("Add-on")&&!(h.tag||"").startsWith("Offering")).slice(0,8);
 const toolMedia={maps:featured?.img,heroes:roster[0]?.img,comps:roster[1]?.img||featured?.img,academy:ms.find(m=>m.img&&m!==featured)?.img||featured?.img};
 const tools=[["maps","Mapas",g.mapSub,"Board editável"],["heroes",g.heroesLabel,g.heroSub,"Fichas completas"],["comps",game==="fortnite"?"Loadout":"Composições",game==="dbd"?"Melhor comp de 4 survivors + killer e builds por função.":game==="fortnite"?"Monte seu inventário de 5 slots e salve na conta.":"Monte o time com imagens e salve na conta.","Salvar na conta"],["academy","Academia","Guias, rotas e fundamentos do jogo atual.",ac.length+" guias"]];
 if(game==="dbd")tools.splice(2,0,["skills","Habilidades","Árvore de cada personagem: perks únicos, prestige, itens e add-ons.","Bloodweb"]);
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
 const roles=game==="dbd"&&isHero?["Todos","Killer","Survivor","Perk","Item","Add-on","Offering"]
  :["Todos",...new Set(items.map(x=>x.tag).filter(Boolean))].slice(0,14);
 const shown=items.filter(x=>(filter==="Todos"||x.tag===filter||String(x.tag).startsWith(filter+" ·"))&&x.search.includes(query.toLowerCase()));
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
 dbd:{title:"Composições",unit:"survivors + killer",slots:["Survivor 1 — gen rusher","Survivor 2 — looper / chase","Survivor 3 — altruísta / resgate","Survivor 4 — suporte / info","Killer (oponente ou seu)"],
  sub:"Melhor comp de survivors por função + o killer. Survivor não muda stats: a comp é de perks e funções — veja as builds recomendadas abaixo e salve na conta."},
 valorant:{title:"Composições",unit:"agentes",slots:["Duelista — entrada","Iniciador — info/flash","Controlador — smokes","Sentinela — âncora/flanco","Flex / segundo iniciador"],sub:"Time de 5 por função. Cubra entrada, informação, smokes e âncora; salve na conta."},
 cs2:{title:"Composições CT/TR",unit:"funções/armas",slots:["Entry — primeira entrada","Support — flashes e trades","AWPer — picks","Lurker — pressão/flanco","IGL / âncora — calls e site"],sub:"Cinco funções CT/TR: escolha a arma principal de cada função e veja o custo do buy."},
 r6:{title:"Composições Ataque/Defesa",unit:"operadores",slots:["Hard breach / anti-breach","Info / drone / câmeras","Entrada / roam","Suporte / negação de plant","Âncora / flanco"],sub:"Time de 5: misture atacantes para atacar ou defensores para defender. Gadget de cada operador na ficha; salve na conta."},
 fortnite:{title:"Loadout",unit:"itens",slots:["Slot 1 — arma principal","Slot 2 — arma secundária","Slot 3 — mobilidade / especial","Slot 4 — cura / utilidade","Slot 5 — livre"],
  sub:"Inventário de 5 slots: armas e itens da temporada. Armas de arquivo são sinalizadas."}};
function compPool(){
 if(game==="deadlock")return (DB.deadlock.herois.lista||[]).map(h=>({name:h.nome,role:h.tipo_valve_pt_br||"",
   meta:h.funcao_pratica_pt_br||"",img:imgFor("herois",h.nome)}));
 if(game==="marvel")return Object.entries(DB.marvel.herois_por_funcao||{}).flatMap(([role,list])=>
   list.map(h=>({name:h.nome,role,meta:h.resumo_habilidades_pt_br_original||"",img:imgFor("herois",h.nome)})));
 if(game==="lol")return (DB.lol.campeoes||[]).map(c=>({name:c.nome,role:c.posicao||"",meta:c.classe||"",
   img:imgFor("campeoes",c.nome)}));
 if(game==="valorant")return (DB.valorant.agentes||[]).map(a=>({name:a.nome,role:a.funcao||"",meta:a.resumo||"",img:imgFor("agentes",a.nome)}));
 if(game==="r6")return (DB.r6.operadores||[]).map(o=>({name:o.nome,role:o.lado,meta:o.gadget,img:imgFor("operadores",o.nome)}));
 if(game==="cs2")return (DB.cs2.armas||[]).map(a=>({name:a.nome,role:a.categoria||"",meta:(a.preco||"")+" · "+(a.resumo||""),img:imgFor("armas",a.nome),preco:a.preco}));
 if(game==="fortnite")return heroesOf().map(x=>({name:x.name,role:x.tag,meta:x.summary,img:x.img}));
 if(game==="dbd")return [...(DB.dbd.survivors||[]).map(x=>({name:x.nome,role:"Survivor",meta:x.funcao+" · "+(x.perks||[]).join(", "),img:imgFor("survivors",x.nome)})),
  ...(DB.dbd.killers||[]).map(x=>({name:x.nome,role:"Killer",meta:x.poder,img:imgFor("killers",x.nome)}))];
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
 if(game==="dbd"){
  const surv=compSlots.slice(0,4).filter(Boolean).length;
  const killer=compSlots[4];
  if(surv&&surv<4)notes.push("⚠ Faltam survivors: a trial é 4 survivors contra 1 killer.");
  if(surv===4)notes.push("Time de survivors completo: cubra gen, chase, resgate e info (veja builds recomendadas).");
  if(killer){const k=(DB.dbd.killers||[]).find(x=>x.nome===killer);
   if(k)notes.push("Contra "+killer+" ("+k.poder+"): velocidade "+k.velocidade+", terror radius "+k.terror+".");}
  else if(surv)notes.push("Escolha o killer no slot 5 para ver poder, velocidade e terror radius.");
 }
 if(game==="valorant"){const roles=new Set(picked.map(x=>x.role));
  for(const r of ["Duelista","Iniciador","Controlador","Sentinela"])if(picked.length>=4&&![...roles].some(x=>String(x).includes(r)))notes.push("⚠ Sem "+r+" na composição.");}
 if(game==="cs2"){const total=picked.reduce((a,x)=>a+(parseInt(String(x.preco||"").replace(/[^0-9]/g,""))||0),0);
  if(total)notes.push("Custo das armas principais escolhidas: $"+total.toLocaleString("pt-BR")+" (sem colete, kit e granadas).");}
 if(game==="r6"){const atk=picked.filter(x=>x.role==="Atacante").length,def=picked.filter(x=>x.role==="Defensor").length;
  if(atk&&def)notes.push("⚠ Mistura de atacantes ("+atk+") e defensores ("+def+"): no Siege o time é só de um lado por round.");
  else if(picked.length)notes.push(atk?"Time de ataque: cubra hard breach, info e plant.":"Time de defesa: cubra anti-breach, negação e âncora.");}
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
 if(game==="dbd"){const rec=document.createElement("div");rec.innerHTML=dbdRecommendedHtml();
  root().appendChild(rec);
  $$("[data-dbdcomp]").forEach(b=>b.onclick=()=>{const c=DB.dbd.comps_recomendadas[+b.dataset.dbdcomp];
   compSlots=[...c.survivors.map(x=>x.nome),c.killer||null].slice(0,5);
   while(compSlots.length<5)compSlots.push(null);compSel=0;renderComps();window.scrollTo(0,0);});}
 if((game==="valorant"||game==="cs2"||game==="r6")&&(DB[game].comps_recomendadas||[]).length){
  const rec=document.createElement("div");
  rec.innerHTML=`<div class="section-head"><h2>Composições recomendadas</h2><p>Relatadas nas fontes da pesquisa; adapte ao mapa e ao seu time.</p></div>`+
   DB[game].comps_recomendadas.map(c=>`<section class="panel"><h3>${esc(c.nome||c.titulo||"Composição")}</h3><p>${esc(c.descricao||c.resumo||"")}</p><p class="muted">${esc((c.agentes||c.funcoes||c.armas||[]).join(" · "))}</p></section>`).join("");
  root().appendChild(rec);}
 if(window.applyI18n)window.applyI18n();}


/* ---------- Dead by Daylight ---------- */
function dbdPerkImg(name){return imgFor("perks",name);}
function dbdHeroes(){
 const D=DB.dbd,out=[];
 for(const k of D.killers||[])out.push(item(k.nome,"Killer",[
  {title:"Resumo",lines:[k.nome+(k.nome_real?" ("+k.nome_real+")":"")+" — poder "+k.poder+", velocidade "+k.velocidade+", terror radius "+k.terror+"."]},
  {title:"Poder",lines:[k.poder]},
  ...(k.descricao_en?[{title:"Descrição do poder (EN)",lines:[k.descricao_en]}]:[]),
  {title:"Stats",lines:["Velocidade: "+k.velocidade,"Terror radius: "+k.terror,"Altura: "+k.altura,
   ...(k.dificuldade?["Dificuldade: "+k.dificuldade+"/5"]:[]),"Arma: "+k.arma]},
  {title:"Perks únicas",lines:[...(k.perks||[]),...(k.perks_nota?[k.perks_nota]:[])]},
  {title:"Add-ons do poder ("+(k.addons||[]).length+")",lines:k.addons||[]},
  {title:"Capítulo",lines:[k.capitulo+(k.licenciado?" (licenciado)":"")]},
  ...(k.origem?[{title:"Origem",lines:[k.origem]}]:[]),
  {title:"Árvore de habilidades",lines:["Abra a aba Habilidades e escolha "+k.nome+" para ver a árvore: perks únicos por prestige, add-ons e offerings."]}
 ].filter(sec=>sec.lines.length),D.fontes,k.nome_real+" "+k.poder,"killers"));
 for(const s of D.survivors||[])out.push(item(s.nome,"Survivor",[
  {title:"Resumo",lines:[s.nome+" — "+s.funcao+". Perks únicas: "+(s.perks||[]).join(", ")+"."]},
  {title:"Função",lines:[s.funcao]},
  {title:"Perks únicas",lines:[...(s.perks||[]),...(s.perks_nota?[s.perks_nota]:[])]},
  {title:"Capítulo",lines:[s.capitulo+(s.licenciado?" (licenciado)":"")]},
  ...(s.origem?[{title:"Origem",lines:[s.origem]}]:[]),
  {title:"Nota",lines:["Survivor não muda stats: o que muda é quais perks únicas ele ensina (Prestige 1/2/3 libera Tier I/II/III para todos)."]},
  {title:"Árvore de habilidades",lines:["Abra a aba Habilidades e escolha "+s.nome+" para ver a árvore: perks únicos por prestige, itens e add-ons."]}
 ].filter(sec=>sec.lines.length),D.fontes,s.funcao,"survivors"));
 for(const p of D.perks||[])out.push(item(p.nome,"Perk · "+p.lado,[
  {title:"Resumo",lines:["Perk de "+p.lado.toLowerCase()+" de "+p.dono+
   (p.prestige?". Prestige "+p.prestige+" do dono libera o Tier "+["I","II","III"][p.prestige-1]+" para todos.":" (geral, na Bloodweb de todos).")]},
  ...(p.valores&&p.valores.length?[{title:"Valores por tier",lines:[p.valores.join(" / ")]}]:[]),
  ...(p.tags&&p.tags.length?[{title:"Tags",lines:[p.tags.join(", ")]}]:[]),
  ...(p.descricao_en?[{title:"Descrição oficial (EN)",lines:[p.descricao_en]}]:[])
 ].filter(sec=>sec.lines.length),D.fontes,p.dono+" "+(p.tags||[]).join(" "),"perks"));
 for(const i of D.itens||[])out.push(item(i.nome,"Item · "+i.categoria,[
  {title:"Resumo",lines:[i.categoria+" · raridade "+i.raridade+"."]},
  ...(i.descricao_en?[{title:"Descrição oficial (EN)",lines:[i.descricao_en]}]:[])
 ].filter(sec=>sec.lines.length),D.fontes,i.categoria,"itens"));
 for(const a of D.addons||[])out.push(item(a.nome,"Add-on · "+a.lado,[
  {title:"Resumo",lines:["Add-on de "+a.dono+" · raridade "+a.raridade+". Até 2 add-ons equipados; consumível ao fim da trial."]},
  ...(a.descricao_en?[{title:"Descrição oficial (EN)",lines:[a.descricao_en]}]:[])
 ].filter(sec=>sec.lines.length),D.fontes,a.dono,"addons"));
 for(const o of D.offerings||[])out.push(item(o.nome,"Offering",[
  {title:"Resumo",lines:["Offering ("+o.lado+") · raridade "+o.raridade+". 1 por jogador por trial, consumível."]},
  ...(o.descricao_en?[{title:"Descrição oficial (EN)",lines:[o.descricao_en]}]:[])
 ].filter(sec=>sec.lines.length),D.fontes,o.lado,"offerings"));
 return out;}
function dbdMaps(){
 const D=DB.dbd;
 return (D.mapas||[]).map(m=>item(m.nome,m.realm,[
  {title:"Resumo",lines:[m.nome+" — realm "+m.realm+" ("+m.tipo.toLowerCase()+"), "+m.tamanho+
   (m.landmark?", landmark: "+m.landmark:"")+". "+m.status+"."]},
  {title:"Realm",lines:[m.realm+(m.local?" · "+m.local:"")]},
  {title:"Tipo e tamanho",lines:[m.tipo+" · "+m.tamanho+" · "+m.variacoes+" variação(ões) catalogada(s)"]},
  ...(m.landmark?[{title:"Main building / landmark",lines:[m.landmark]}]:[]),
  {title:"Callouts clock",lines:["Abra no Board editável: o layout top-down divide o mapa como um relógio (12 no topo/main building, 6 embaixo, centro no meio). Ex.: “gen do 9”, “pallet do 3”, “shack no 7”."]},
  {title:"O que varia por partida",lines:["Tiles, pallets, janelas, geradores, ganchos, totens, baús, porão (main building ou shack) e portões têm spawns com regras e aleatoriedade: o layout mostra a estrutura e os callouts, não uma trial garantida. Use as camadas do Board para marcar o que você viu e desenhar rotas."]},
  {title:"Status",lines:[m.status]}
 ].filter(sec=>sec.lines.length),D.fontes,m.realm+" "+m.tipo,"mapas"))
  .map(it=>{const t=imgExact("topdown",it.name+" ortogonal")||imgExact("topdown",it.name)||imgExact("topdown",it.name+" upper floor");
  if(t){it.img=t;it.credit="Vista de cima real da web (u/DrBabyhead / SamoelColt & hapygahs) · arte © Behaviour Interactive";}
  else{const c=imgExact("callouts",it.name);if(c){it.img=c;it.credit="Callouts clock de Hens333 (hens333.com/callouts)";}}
  return it;});}
function dbdLayers(it){
 const clock=[];
 const pos={12:[.5,.07],1:[.72,.12],2:[.88,.28],3:[.93,.5],4:[.88,.72],5:[.72,.88],6:[.5,.93],
  7:[.28,.88],8:[.12,.72],9:[.07,.5],10:[.12,.28],11:[.28,.12]};
 for(const[h,[x,y]]of Object.entries(pos))
  clock.push(P(x,y,"Callout "+h+"h"+(h==="12"?" (topo / main building)":h==="6"?" (embaixo)":""),
   "🕐","#F1F4F9","Sistema clock: fale a hora para o time saber a região do mapa."));
 clock.push(P(.5,.5,"Centro do mapa (mid)","◎","#E11D48","Referência central dos callouts."));
 return[
  {id:"dbd-clock",label:"Callouts clock (1–12 + centro)",on:true,pts:clock},
  {id:"dbd-objetivos",label:"Objetivos (geradores/portões/escotilha — posições variam)",on:false,pts:[
   P(.5,.18,"Gerador — região possível (spawn varia)","⚙","#F59E0B","7 geradores por trial, 5 para ligar. Spawns seguem regras por tile; marque os reais com o marcador."),
   P(.18,.5,"Gerador — região possível","⚙","#F59E0B","Evite deixar os 3 últimos juntos (3-gen)."),
   P(.82,.5,"Gerador — região possível","⚙","#F59E0B",""),
   P(.5,.82,"Gerador — região possível","⚙","#F59E0B",""),
   P(.08,.08,"Portão de saída — canto possível","🚪","#34D399","2 portões, em lados opostos na maioria dos mapas; abrem após os 5 geradores."),
   P(.92,.92,"Portão de saída — canto possível","🚪","#34D399",""),
   P(.5,.62,"Escotilha — surge p/ último survivor","🕳","#A78BFA","Posição aleatória; chave reabre a escotilha fechada.")]},
  {id:"dbd-estruturas",label:"Estruturas (main building, shack, porão)",on:false,pts:[
   P(.5,.12,"Main building (referência do 12h)","🏠","#38BDF8","Na maioria dos mapas o 12h é o main building. Porão pode ficar aqui ou na shack."),
   P(.15,.85,"Shack (cabana) — pallet forte + janela","🛖","#38BDF8","Posição varia por mapa; confirme no layout de callouts."),
   P(.5,.3,"Porão — main building ou shack","⬇","#F87171","4 ganchos no porão; resgate aqui é o mais perigoso.")]},
  {id:"dbd-recursos",label:"Recursos (ganchos, totens, baús)",on:false,pts:[
   P(.35,.35,"Ganchos — espalhados pelo mapa","🪝","#F87171","Estágios: 1º gancho, 2º (struggle) e sacrifício. Resgate com proteção anti-túnel."),
   P(.65,.65,"Totens — 5 por trial (hex/dull)","🕯","#A78BFA","Hex perks vivem num totem aceso; abençoar vira Boon."),
   P(.65,.35,"Baús — item aleatório","🧰","#F59E0B","Chave/perks de baú melhoram o loot.")]},
  {id:"dbd-rotas",label:"Rotas de chase (looping)",on:false,pts:[
   P(.3,.5,"Loop / tile forte — pallet + janela","🪵","#34D399","Encadeie tiles sem gastar pallet cedo; olhe para trás (check) nas curvas."),
   P(.7,.5,"Loop / tile forte — pallet + janela","🪵","#34D399","Use a ferramenta Rota do Board para desenhar sua rota de chase.")]}];}
/* Árvore de habilidades (Bloodweb/prestige) por personagem */
let skillChar=null,skillQuery="";
function renderSkills(){
 const D=DB.dbd;
 const chars=[...(D.killers||[]).map(k=>({nome:k.nome,lado:"Killer",img:imgFor("killers",k.nome),data:k})),
              ...(D.survivors||[]).map(s=>({nome:s.nome,lado:"Survivor",img:imgFor("survivors",s.nome),data:s}))];
 if(!skillChar||!chars.some(c=>c.nome===skillChar))skillChar="The Trapper";
 const cur=chars.find(c=>c.nome===skillChar);
 const perkByName=Object.fromEntries((D.perks||[]).map(p=>[p.nome,p]));
 const own=(cur.data.perks||[]).map(n=>perkByName[n]).filter(Boolean)
  .sort((a,b)=>(a.prestige||9)-(b.prestige||9));
 const general=(D.perks||[]).filter(p=>p.lado===cur.lado&&String(p.dono).startsWith("Geral"));
 const consumables=cur.lado==="Killer"
  ?(D.addons||[]).filter(a=>a.dono===cur.nome)
  :(D.itens||[]).slice(0,24);
 const node=(img,title,sub,tier)=>`<button class="dbd-node" data-skillperk="${esc(title)}">
   ${img?`<img src="${esc(img)}" alt="" loading="lazy">`:""}<span><b>${esc(title)}</b><small>${esc(sub)}</small></span>
   ${tier?`<span class="dbd-tier">${[1,2,3].map(i=>`<i class="${i<=tier?"on":""}"></i>`).join("")}</span>`:""}</button>`;
 const shown=chars.filter(c=>c.nome.toLowerCase().includes(skillQuery.toLowerCase()));
 root().innerHTML=head("Habilidades","Árvore de cada personagem como no jogo: Bloodweb, prestige e perks únicos. Escolha o personagem.")+
 `<section class="panel"><div class="toolbar"><input id="skill-search" type="search" placeholder="Buscar personagem…" value="${esc(skillQuery)}" aria-label="Buscar personagem"></div>
 <div class="comp-picker">${shown.map(c=>`<button class="comp-pick ${c.nome===skillChar?"used":""}" data-skillchar="${esc(c.nome)}">
  ${c.img?`<img src="${esc(c.img)}" alt="" loading="lazy">`:""}<span>${esc(c.nome)}</span><small>${esc(c.lado)}</small></button>`).join("")}</div></section>
 <section class="panel"><div class="dbd-trunk">${cur.img?`<img src="${esc(cur.img)}" alt="">`:""}
  <h3>${esc(cur.nome)}</h3><p class="muted">${cur.lado==="Killer"
   ?"Poder: "+esc(cur.data.poder)+" · "+esc(cur.data.velocidade)+" · terror "+esc(cur.data.terror)
   :esc(cur.data.funcao)+" · survivor não muda stats, só ensina perks"}</p>
  <div class="dbd-milestones"><span>Nível 1–50: Bloodweb (3 anéis)</span><span>Slots de perk: níveis 5 · 10 · 15</span>
  <span>Prestige 1/2/3: libera Tier I/II/III das perks únicas p/ todos</span><span>Prestige até 100</span>
  <span>Custos: 2.000–5.000 BP por nó</span></div></div>
 <div class="dbd-tree">
  <div class="dbd-branch"><h4>🌿 Perks únicas (ramos da árvore)</h4>
   ${own.map(p=>node(dbdPerkImg(p.nome),p.nome,"Prestige "+(p.prestige||"?")+" libera Tier "+["I","II","III"][(p.prestige||1)-1]+" · valores "+(p.valores||[]).join("/"),p.prestige)).join("")||'<p class="muted">Sem perks únicas catalogadas.</p>'}
   <p class="muted">Antes era teachable nos níveis 30/35/40; hoje é Prestige 1/2/3 do dono.</p></div>
  <div class="dbd-branch"><h4>🌐 Perks gerais de ${cur.lado.toLowerCase()} (${general.length})</h4>
   ${general.slice(0,14).map(p=>node(dbdPerkImg(p.nome),p.nome,"Geral — aparece na Bloodweb de todos",0)).join("")}
   ${general.length>14?`<p class="muted">+ ${general.length-14} na aba Personagens (filtro Perk).</p>`:""}</div>
  <div class="dbd-branch"><h4>${cur.lado==="Killer"?"🧪 Add-ons do poder ("+consumables.length+")":"🧰 Itens (consumíveis)"}</h4>
   ${consumables.slice(0,20).map(a=>node(imgFor(cur.lado==="Killer"?"addons":"itens",a.nome),a.nome,
     (a.raridade||"")+(a.categoria?" · "+a.categoria:""),0)).join("")}
   <p class="muted">${cur.lado==="Killer"?"Até 2 add-ons equipados; somem ao fim da trial.":"1 item por trial + até 2 add-ons; offering é 1 por jogador."}</p></div>
  <div class="dbd-branch"><h4>🕯 Offerings e progressão</h4>
   <p class="muted">Offerings: Bloodpoints, mapa/realm, sorte, névoa, ganchos/baús${cur.lado==="Killer"?", Mori e Ward":" e Ward (protege o item)"}. Veja todas na aba Personagens (filtro Offering).</p>
   <p class="muted">Shrine of Secrets: toda semana 2 perks de survivor + 2 de killer por Iridescent Shards, sem precisar do personagem.</p>
   <p class="muted">A Entidade come nós da Bloodweb a partir do nível 10 — pegue a perk que você quer antes que ela coma o outro ramo.</p></div>
 </div>${sources(D.fontes)}</section>`;
 const si=$("#skill-search");if(si)si.oninput=()=>{skillQuery=si.value;renderSkills();
  const n=$("#skill-search");n.focus();n.setSelectionRange(n.value.length,n.value.length);};
 $$("[data-skillchar]").forEach(b=>b.onclick=()=>{skillChar=b.dataset.skillchar;renderSkills();});
 $$("[data-skillperk]").forEach(b=>b.onclick=()=>{go("heroes");
  selected=heroesOf().find(h=>h.name===b.dataset.skillperk);render();window.scrollTo(0,0);});
 if(window.applyI18n)window.applyI18n();}
function dbdRecommendedHtml(){
 const D=DB.dbd;
 const perkImg=n=>{const i=dbdPerkImg(n);return i?`<img src="${esc(i)}" alt="" title="${esc(n)}" loading="lazy" style="width:38px;height:38px;object-fit:contain">`:"";};
 const comps=(D.comps_recomendadas||[]).map((c,i)=>`<section class="panel game-card">
  <span class="tag">${esc(c.tag)}</span><h3>${esc(c.nome)}</h3><p class="muted">${esc(c.resumo)}</p>
  ${c.survivors.map(s=>`<p><b>${esc(s.funcao)}:</b> ${esc(s.nome)}<br>${s.perks.map(perkImg).join("")}
   <span class="muted">${esc(s.perks.join(" · "))}</span><br><span class="muted">${esc(s.porque)}</span></p>`).join("")}
  <button class="primary" data-dbdcomp="${i}">Montar esta comp</button></section>`).join("");
 const builds=(D.builds_recomendadas||[]).map(b=>`<section class="panel game-card">
  <span class="tag">${esc(b.lado)}</span><h3>${esc(b.nome)}</h3>
  <p>${b.perks.map(perkImg).join("")}<br><span class="muted">${esc(b.perks.join(" · "))}</span></p>
  <p class="muted">${esc(b.porque)}</p></section>`).join("");
 return `<div class="section-head"><h2>Melhores comps de survivors (meta 10.3.2)</h2>
  <p>Survivor não muda stats: a comp é função + perks. Fontes na ficha e na Academia.</p></div>
  <div class="game-list">${comps}</div>
  <div class="section-head"><h2>Builds recomendadas</h2><p>Survivor por função e killer meta (slowdown).</p></div>
  <div class="game-list">${builds}</div>`;}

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
 if(!DB[game]){root().innerHTML='<section class="panel">Carregando dados do jogo…</section>';return;}
 ({home:renderHome,maps:()=>renderList("maps"),heroes:()=>renderList("heroes"),academy:renderAcademy,strategies:renderStrategies,board:renderBoard,comps:renderComps,skills:renderSkills}[view]||renderHome)();
 if(window.applyI18n)window.applyI18n();}
function go(v){view=v;query="";filter="Todos";selected=null;
 $$("main").forEach(m=>m.hidden=m.id!=="view-games");
 $$("#main-nav button[data-view]").forEach(b=>b.classList.toggle("active",
  b.dataset.view===({home:"home",maps:"library",board:"library",heroes:"heroes",academy:"academy",strategies:"strategies",comps:"comps",skills:"skills"}[v])));
 render();window.scrollTo(0,0);}
/* Performance: carrega SO os dados/manifest do jogo aberto (antes eram
   1,5 MB de todos os jogos + manifest inteiro). Cada jogo baixa uma vez,
   comprimido e imutavel; hover/selecao na landing ja pre-carrega. */
const loadPromises={};
function fetchTimeout(url,ms,opts){const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);
 return fetch(url,{...(opts||{}),signal:c.signal}).finally(()=>clearTimeout(t));}
async function fetchJsonRetry(urls,ms){
 let last=null;
 for(const u of urls){try{const r=await fetchTimeout(u,ms);if(!r.ok)throw new Error(u+" "+r.status);return await r.json();}
  catch(e){last=e;}}
 throw last||new Error("fetch falhou");}
async function loadGame(g){
 if(g==="overwatch"||DB[g])return DB;
 if(loadPromises[g])return loadPromises[g];
 const v=window.ASSET_V||"2026-12-18-38";
 loadPromises[g]=(async()=>{
  /* Manifesto de imagens NAO bloqueia a tela: busca em paralelo com
     timeout proprio; se travar/falhar, o jogo abre sem ele e as
     imagens entram quando chegarem. */
  if(!ASSETS[g])fetchJsonRetry(["/games-assets/manifest/"+g+".json?v="+v],6000)
   .then(m=>{ASSETS[g]=m;if(game===g&&DB[g])render();}).catch(()=>{ASSETS[g]=ASSETS[g]||{};});
  /* Dados: timeout 8s, retry sem cache e fallback pro games.json
     completo. Nunca fica preso em "Carregando dados do jogo...". */
  try{DB[g]=await fetchJsonRetry(["/data/games/"+g+".json?v="+v,"/data/games/"+g+".json"],8000);}
  catch(e){const all=await fetchJsonRetry(["/data/games.json?v="+v],15000);
   if(!all||!all[g])throw e;DB[g]=all[g];}
  return DB;})().catch(e=>{delete loadPromises[g];throw e;});
 return loadPromises[g];}
async function load(){return loadGame(game);}
window.NexusData={loadGame,
 loadAll:async()=>{await Promise.all(Object.keys(GAMES).filter(g=>g!=="overwatch").map(g=>loadGame(g).catch(()=>null)));return DB;},
 get db(){return DB;}};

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
function applyGame(targetView="home"){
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
  const owOnly=["teams"].includes(b.dataset.view);
  b.style.display=game!=="overwatch"&&owOnly?"none":"";
  b.classList.remove("active");});
 const more=$(".nav-more");if(more)more.style.display=game!=="overwatch"?"none":"";
 const skillsBtn=$("#nav-skills");if(skillsBtn)skillsBtn.hidden=game!=="dbd";
 if(game==="overwatch"){
  const gr=root();if(gr)gr.innerHTML="";
  const gv=$("#view-games");if(gv)gv.hidden=true;
  const owView={home:"home",maps:"library",board:"library",heroes:"heroes",academy:"academy",strategies:"strategies",comps:"comps",teams:"teams"}[targetView]||"home";
  if(typeof show==="function")show(owView);else $$("main").forEach(m=>m.hidden=m.id!=="view-home");
  return;
 }
 $$("main").forEach(m=>m.hidden=m.id!=="view-games");
 if(root())root().innerHTML='<section class="panel">Carregando dados do jogo…</section>';
 load().then(()=>{if(seq!==switchSeq||game==="overwatch")return;
   try{go(targetView);}catch(err){console.error("render",game,targetView,err);
    root().innerHTML='<section class="panel"><h2>Erro ao mostrar esta tela.</h2><p class="muted">Os dados carregaram, mas a tela falhou. Tente de novo — se persistir, recarregue a página.</p><button class="primary" id="game-load-retry">Tentar de novo</button></section>';
    const b=$("#game-load-retry");if(b)b.onclick=()=>applyGame(targetView);}})
  .catch(err=>{if(seq!==switchSeq||game==="overwatch")return;console.error("loadGame",game,err);
   root().innerHTML='<section class="panel"><h2>Não foi possível carregar os dados deste jogo.</h2><p class="muted">A conexão pode ter travado. Tente de novo — se persistir, recarregue a página.</p><button class="primary" id="game-load-retry">Tentar de novo</button></section>';
   const b=$("#game-load-retry");if(b)b.onclick=()=>applyGame(targetView);});}

/* ---------- homepage Arcane Magitech: Core, hologramas e Command Center ---------- */
const LANDING_GAMES={
 overwatch:{name:"Overwatch",accent:"#F59E0B",category:"Hero shooter · 5v5 e 6v6",maps:"66",mapsLabel:"mapas",chars:"55",charsLabel:"heróis",guides:32,tools:"Mapas · Heróis · Composições · Academia · Board"},
 deadlock:{name:"Deadlock",accent:"#C8A24A",category:"MOBA de tiro · 6v6",maps:"12",mapsLabel:"modelos da Cursed Apple",chars:"44",charsLabel:"heróis",guides:13,tools:"Mapas · Heróis · Itens · Composições · Board"},
 fortnite:{name:"Fortnite",accent:"#38BDF8",category:"Battle Royale · Season 1",maps:"14",mapsLabel:"locais em Barrier Bay",chars:"Itens",charsLabel:"armas e utilidades",guides:7,tools:"Mapas · Itens · Loadout · Academia · Board"},
 marvel:{name:"Marvel Rivals",accent:"#F87171",category:"Hero shooter · 6v6",maps:"55",mapsLabel:"mapas e locais",chars:"56",charsLabel:"heróis",guides:12,tools:"Mapas · Heróis · Composições · Academia · Board"},
 valorant:{name:"Valorant",accent:"#FF4655",accent2:"#0F1923",tag:"FPS tático 5v5 · Patch 13.11",heroesLabel:"Agentes e armas",heroStat:"Agentes e armas",kicker:"Mira, utilitários e executes",homeTitle:"Domine cada site",homeText:"Mapas vistos de cima com callouts, agentes, armas, economia, composições e Board de executes no mesmo padrão do Overwatch.",heroSub:"30 agentes, armas com preço e dano, economia e utilitários.",mapSub:"Pool competitivo e demais mapas: plantas vistas de cima, callouts, sites e Board editável."},
 cs2:{name:"Counter-Strike 2",accent:"#F59E0B",accent2:"#1E3A5F",tag:"FPS tático 5v5 · Premier Season Five",heroesLabel:"Armas e utilitários",heroStat:"Armas e economia",kicker:"Economia, smokes e retakes",homeTitle:"Leia o round antes do buy",homeText:"Mapas Active Duty vistos de cima com callouts, armas, economia, utilitários, composições CT/TR e Board de táticas.",heroSub:"Armas com preço e dano, granadas, economia e funções CT/TR.",mapSub:"Active Duty e demais mapas: radares vistos de cima, callouts, sites e Board editável."},
 lol:{name:"League of Legends",accent:"#0AC8B9",category:"MOBA · 5v5",maps:"10",mapsLabel:"mapas e modos",chars:"173",charsLabel:"campeões",guides:10,tools:"Mapas · Campeões · Itens · Composições · Board"},
 dbd:{name:"Dead by Daylight",accent:"#E11D48",category:"Horror assimétrico · 1v4",maps:"47",mapsLabel:"mapas",chars:"100",charsLabel:"killers e survivors",guides:10,tools:"Mapas · Personagens · Habilidades · Composições · Board"},
 valorant:{name:"Valorant",accent:"#FF4655",category:"FPS tático · 5v5",maps:"18",mapsLabel:"mapas",chars:"30",charsLabel:"agentes",guides:10,tools:"Mapas · Agentes · Armas · Composições · Board"},
 r6:{name:"Rainbow Six Siege",accent:"#E8B33D",category:"FPS tático · 5v5",maps:"27",mapsLabel:"mapas por andar",chars:"78",charsLabel:"operadores",guides:8,tools:"Mapas por andar · Operadores · Armas · Composições · Board"},
 cs2:{name:"Counter-Strike 2",accent:"#F59E0B",category:"FPS tático · 5v5",maps:"22",mapsLabel:"mapas",chars:"36",charsLabel:"armas",guides:8,tools:"Mapas · Armas · Economia · Composições · Board"}};
let landingSelected=LANDING_GAMES[game]?game:"overwatch";
const landingReduced=()=>window.matchMedia?.("(prefers-reduced-motion: reduce)").matches||document.body.classList.contains("reduce-motion");
function landingCounts(g){
 const strategies=storeGet("otc-game-strategies",{})[g]?.length||0;
 const comps=storeGet("otc-game-comps",{})[g]?.length||0;
 const boards=Object.keys(storeGet("otc-game-boards",{})).filter(k=>k.startsWith(g+"|")).length;
 const notes=storeGet("otc-game-notes-"+g,[])?.length||0;
 const activity=storeGet("otc-activity",{});
 const owStrategies=g==="overwatch"?(activity.strategies?.length||0):0;
 return{strategies:strategies+owStrategies,comps,boards,notes};}
function renderGameDetail(){
 const panel=$("#game-detail-panel");if(!panel)return;
 const g=LANDING_GAMES[landingSelected],c=landingCounts(landingSelected),last=localStorage.getItem("otc-game");
 panel.style.setProperty("--ga",g.accent);
 panel.innerHTML=`<div class="game-detail-grid">
  <div class="game-detail-main"><p class="landing-kicker"><span>SYNC</span> ${esc(g.category)}</p><h3>${esc(g.name)}</h3><p>${esc(g.tools)}</p></div>
  <div class="game-detail-stat"><b>${esc(g.maps)}</b><span>${esc(g.mapsLabel)}</span></div>
  <div class="game-detail-stat"><b>${esc(g.chars)}</b><span>${esc(g.charsLabel)}</span></div>
  <div class="game-detail-stat"><b>${c.strategies+c.comps+c.boards}</b><span>estratégias, comps e Boards neste navegador</span></div>
  <div class="game-detail-stat"><b>${last===landingSelected?"Atual":"—"}</b><span>${last===landingSelected?"último universo acessado":"sem registro de acesso neste navegador"}</span></div>
  <button type="button" class="arcane-btn arcane-btn-primary" data-enter-game="${landingSelected}">Acessar central</button></div>`;
 bindLandingEnter(panel);
 if(window.applyI18n)window.applyI18n();}
function selectLandingGame(g,focusPanel=false){
 if(!LANDING_GAMES[g])return;landingSelected=g;if(g!=="overwatch")loadGame(g).catch(()=>{});
 const core=$("#meridian-core");if(core){core.style.setProperty("--selected",LANDING_GAMES[g].accent);core.dataset.selected=g;}
 $$("[data-select-game]").forEach(b=>{const on=b.dataset.selectGame===g;b.classList.toggle("selected",on);b.setAttribute("aria-pressed",String(on));});
 $$("[data-game-card]").forEach(card=>card.classList.toggle("selected",card.dataset.gameCard===g));
 const selected=$("#command-selected");if(selected)selected.textContent=LANDING_GAMES[g].name+" sincronizado";
 renderGameDetail();
 if(focusPanel)$("#game-detail-panel")?.scrollIntoView({behavior:landingReduced()?"auto":"smooth",block:"nearest"});}
function enterLandingGame(g,targetView="home"){
 if(!LANDING_GAMES[g])return;selectLandingGame(g);
 if(landingReduced()){pickGame(g,targetView);return;}
 document.body.classList.add("landing-entering");
 setTimeout(()=>{document.body.classList.remove("landing-entering");pickGame(g,targetView);},430);}
function bindLandingEnter(scope=document){
 scope.querySelectorAll("[data-enter-game]").forEach(b=>b.onclick=()=>enterLandingGame(b.dataset.enterGame));}
function renderLandingAccount(){
 const box=$("#landing-account-box");if(!box)return;
 const user=window.OTC_ACCOUNT;
 if(user&&user.id){
  box.innerHTML=`<p class="banner-eyebrow">Sua conta</p><h3>Olá, ${esc(user.name||"")}</h3>
  <p class="muted">${esc(user.email||"")}</p>
  <p class="muted">Você já está conectado: estratégias, composições e Boards ficam salvos e isolados na sua conta. Escolha um universo para continuar.</p>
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
   document.querySelector("#escolha-jogo")?.scrollIntoView({behavior:landingReduced()?"auto":"smooth",block:"start"});
   document.querySelector("[data-select-game]")?.focus({preventScroll:true});};
 }
 renderCommandCenter();
 if(window.applyI18n)window.applyI18n();}
function renderCommandCenter(){
 const greet=$("#command-greeting"),user=window.OTC_ACCOUNT;
 const hour=new Date().getHours(),period=hour<12?"Bom dia":hour<18?"Boa tarde":"Boa noite";
 if(greet)greet.textContent=`${period}, ${user?.name||"jogador"}. Sua próxima vitória começa aqui.`;
 const last=LANDING_GAMES[localStorage.getItem("otc-game")]?localStorage.getItem("otc-game"):"overwatch";
 const activity=storeGet("otc-activity",{}),recentMap=activity.maps?.[0],recentHero=activity.heroes?.[0],recentStrategy=activity.strategies?.[0];
 const cont=$("#continue-card");
 if(cont)cont.innerHTML=`<p class="about-kicker">Continue de onde parou</p><h3>${esc(LANDING_GAMES[last].name)}</h3>
  ${recentMap||recentHero||recentStrategy?`<ul class="activity-list">
   ${recentMap?`<li><span>Mapa: ${esc(recentMap.name)}</span><small>${esc(recentMap.sub||"")}</small></li>`:""}
   ${recentHero?`<li><span>Personagem: ${esc(recentHero.name)}</span><small>${esc(recentHero.sub||"")}</small></li>`:""}
   ${recentStrategy?`<li><span>Estratégia: ${esc(recentStrategy.name)}</span><small>${esc(recentStrategy.sub||"")}</small></li>`:""}</ul>`
  :`<div class="empty-state">Nenhuma atividade registrada ainda. Entre em um universo e o seu ponto de retorno aparecerá aqui.</div>`}
  <div class="workspace-actions" style="margin-top:16px"><button type="button" data-continue-game="${last}"><b>Continuar</b><span>${esc(LANDING_GAMES[last].name)} →</span></button></div>`;
 const totals=Object.keys(LANDING_GAMES).reduce((a,g)=>{const c=landingCounts(g);a.strategies+=c.strategies;a.comps+=c.comps;a.boards+=c.boards;a.notes+=c.notes;return a;},{strategies:0,comps:0,boards:0,notes:0});
 const ws=$("#workspace-card");
 if(ws)ws.innerHTML=`<p class="about-kicker">Workspace</p><h3>Seu espaço pessoal</h3>
  <div class="workspace-stats"><div><b>${totals.strategies}</b><span>estratégias</span></div><div><b>${totals.comps}</b><span>composições</span></div>
  <div><b>${totals.boards}</b><span>Boards</span></div><div><b>${totals.notes}</b><span>anotações</span></div></div>
  <div class="workspace-actions"><button type="button" data-workspace-view="strategies"><b>Minhas estratégias</b><span>Abrir →</span></button>
  <button type="button" data-workspace-view="comps"><b>Minhas composições</b><span>Abrir →</span></button>
  <button type="button" data-workspace-teams="1"><b>Equipes</b><span>Overwatch →</span></button></div>`;
 const items=[...(activity.maps||[]).map(x=>({...x,type:"Mapa"})),...(activity.heroes||[]).map(x=>({...x,type:"Personagem"})),
  ...(activity.strategies||[]).map(x=>({...x,type:"Estratégia"}))]
  .sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,6);
 const act=$("#activity-card");
 if(act)act.innerHTML=`<p class="about-kicker">Atividade e inteligência</p><h3>Registros recentes</h3>
  ${items.length?`<ul class="activity-list">${items.map(x=>`<li><span>${esc(x.type)}: ${esc(x.name)}</span><small>${x.at?new Date(x.at).toLocaleDateString(document.documentElement.lang||"pt-BR"):""}</small></li>`).join("")}</ul>`
  :`<div class="empty-state">Nenhum mapa, personagem ou estratégia registrado neste navegador ainda.</div>`}`;
 const archive=$("#archive-grid");
 if(archive)archive.innerHTML=Object.entries(LANDING_GAMES).map(([key,g])=>`<button type="button" class="archive-card" data-archive-game="${key}" style="--ga:${g.accent}">
  <span>Academia · ${esc(g.category)}</span><b>${esc(g.name)}</b><span>${esc(g.tools)}</span><strong>${g.guides}</strong><span>guias e aulas</span></button>`).join("");
 $$("[data-continue-game]").forEach(b=>b.onclick=()=>enterLandingGame(b.dataset.continueGame));
 $$("[data-workspace-view]").forEach(b=>b.onclick=()=>enterLandingGame(landingSelected,b.dataset.workspaceView));
 $$("[data-workspace-teams]").forEach(b=>b.onclick=()=>enterLandingGame("overwatch","teams"));
 $$("[data-archive-game]").forEach(b=>b.onclick=()=>enterLandingGame(b.dataset.archiveGame,"academy"));}
function initLandingParticles(){
 const canvas=$("#meridian-particles");if(!canvas||canvas.dataset.ready||landingReduced())return;canvas.dataset.ready="1";
 const ctx=canvas.getContext("2d");let w=0,h=0,raf=0,visible=true,particles=[];
 const resize=()=>{const r=canvas.parentElement.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.6);
  w=r.width;h=r.height;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  const count=Math.min(76,Math.max(34,Math.round(w/22)));
  particles=Array.from({length:count},(_,i)=>({x:Math.random()*w,y:Math.random()*h,r:.7+Math.random()*1.8,
   vx:(Math.random()-.5)*.16,vy:-.08-Math.random()*.22,c:i%5===0?"214,107,239":i%7===0?"197,139,72":"81,221,243",a:.24+Math.random()*.58}));};
 const draw=()=>{if(!visible||document.hidden){raf=requestAnimationFrame(draw);return;}
  ctx.clearRect(0,0,w,h);for(const p of particles){p.x+=p.vx;p.y+=p.vy;if(p.y<-4){p.y=h+4;p.x=Math.random()*w}if(p.x<-4)p.x=w+4;if(p.x>w+4)p.x=-4;
   ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=`rgba(${p.c},${p.a})`;ctx.shadowBlur=9;ctx.shadowColor=`rgba(${p.c},.9)`;ctx.fill();}
  raf=requestAnimationFrame(draw);};
 resize();addEventListener("resize",resize,{passive:true});
 if("IntersectionObserver" in window)new IntersectionObserver(es=>visible=es[0].isIntersecting).observe(canvas);
 draw();}
function initLandingMotion(){
 const hero=$(".landing-hero");if(!hero)return;
 if(!hero.dataset.awakened){hero.dataset.awakened="1";
  if(!landingReduced()&&!sessionStorage.getItem("nm-meridian-awakened")){
   hero.classList.add("awakening");sessionStorage.setItem("nm-meridian-awakened","1");
   setTimeout(()=>hero.classList.remove("awakening"),3000);}}
 initLandingParticles();
 if(hero.dataset.motion||landingReduced())return;hero.dataset.motion="1";
 let raf=0;
 hero.addEventListener("pointermove",e=>{
  if(e.pointerType==="touch")return;
  const r=hero.getBoundingClientRect();
  const x=((e.clientX-r.left)/r.width-.5)*18,y=((e.clientY-r.top)/r.height-.5)*13;
  cancelAnimationFrame(raf);
  raf=requestAnimationFrame(()=>{hero.style.setProperty("--mx",x.toFixed(1)+"px");hero.style.setProperty("--my",y.toFixed(1)+"px");});
 });
 hero.addEventListener("pointerleave",()=>{hero.style.setProperty("--mx","0px");hero.style.setProperty("--my","0px");});
}
function initLanding(){
 $$("[data-select-game]").forEach(b=>{b.onclick=()=>selectLandingGame(b.dataset.selectGame);b.onpointerenter=()=>{const g=b.dataset.selectGame;if(g!=="overwatch")loadGame(g).catch(()=>{});};});
 bindLandingEnter();
 $$("[data-enter-selected]").forEach(b=>b.onclick=()=>enterLandingGame(landingSelected));
 $$("[data-command-view]").forEach(b=>b.onclick=()=>enterLandingGame(landingSelected,b.dataset.commandView));
 selectLandingGame(landingSelected);renderCommandCenter();}
function showLanding(){
 closeOverlays();
 document.body.classList.add("landing-mode");
 $$("main").forEach(m=>m.hidden=m.id!=="view-landing");
 document.title=(window.SITE_CONFIG?.name||"Nexus Meridian").toUpperCase();
 if(location.hash!=="#jogos")history.replaceState(null,"","#jogos");
 initLanding();renderLandingAccount();initLandingMotion();window.scrollTo(0,0);}
function pickGame(g,targetView="home"){
 if(!GAMES[g])return;
 game=g;localStorage.setItem("otc-game",game);
 document.body.classList.remove("landing-mode");
 const landing=$("#view-landing");if(landing)landing.hidden=true;
 if(location.hash==="#jogos")history.replaceState(null,"",location.pathname+location.search);
 applyGame(targetView);}
/* intercepta a navegação quando outro jogo está ativo */
document.addEventListener("click",e=>{
 if(game==="overwatch")return;
 const b=e.target.closest("#main-nav button[data-view]");if(!b)return;
 const map={home:"home",library:"maps",heroes:"heroes",academy:"academy",strategies:"strategies",comps:"comps",skills:"skills"};
 if(map[b.dataset.view]){e.preventDefault();e.stopPropagation();go(map[b.dataset.view]);}
},true);
document.addEventListener("DOMContentLoaded",()=>{
 const sel=$("#game-switch");if(sel){sel.value=game;sel.onchange=()=>pickGame(sel.value);}
 document.body.dataset.game=game;
 initLanding();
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
