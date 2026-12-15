"use strict";
// ---------- Heróis (biblioteca, filtros, ficha, montador) ----------
const PARAMS=[["mobilidade","Mobilidade"],["dificuldade","Dificuldade"],["dano","Dano"],["cura","Cura (suporte)"],
["utilidade","Utilidade"],["sobrevivencia","Sobrevivência"],["alcance","Alcance"],["exigencia_mira","Mira"],["impacto_ult","Impacto de ult"]];
const dots=v=>v==null?"—":`<span class="dots" aria-label="${v} de 5">${"●".repeat(v)}<i>${"●".repeat(5-v)}</i></span>`;
const ROLE_PT={Tank:"Tanque",Damage:"Dano",Support:"Suporte"};
const ROLE_CLASS={Tank:"role-tank",Damage:"role-damage",Support:"role-support"};
const ABILITY_TYPE={weapon:["Arma","A"],movement:["Mobilidade","M"],ability:["Habilidade","H"],
passive:["Passiva","P"],"ultimate-pilot":["Ultimate da piloto","Q"],ultimate:["Ultimate","Q"]};
const initials=n=>String(n||"?").replace(/[^A-Za-zÀ-ÿ0-9 ]/g," ").split(/\s+/).filter(Boolean)
 .slice(0,2).map(w=>w[0]).join("").toUpperCase()||"?";
let heroFilter={q:"",role:"",sub:"",params:{}},openHero=null;
function pageHead(eyebrow,title,sub){return `<div class="page-head"><p class="eyebrow">${eyebrow}</p>
 <h2>${title}</h2>${sub?`<p class="page-sub">${sub}</p>`:""}</div>`;}
function renderHeroesPage(){const root=$("#heroes-root");
 const subs=[...new Set(DATA.herois.heroes.map(h=>h.sub_role).filter(Boolean))];
 root.innerHTML=`${pageHead("Elenco oficial · 2026","Heróis",
  `55 heróis com kit, perks e pool de vida dos dados oficiais da Blizzard. Parâmetros em escala de <b>5 bolinhas</b> — avaliação do Coach sobre o kit oficial.`)}
 <div class="panel comp-panel"><div class="panel-head"><h3>Formato e montador</h3>
 <span class="muted">O formato muda pool, limites e balanceamento exibidos em toda a página.</span></div>
 <div class="comp-controls">${formatSelect("fmt-heroes")}</div><div id="heroes-comp">${compBuilderHtml()}</div></div>
 <div id="pool-panel"></div>
 <div class="toolbar hero-toolbar"><input id="hp-search" type="search" placeholder="Buscar herói…" value="${esc(heroFilter.q)}" aria-label="Buscar herói">
 <div class="chips" id="hp-roles">${["","Tank","Damage","Support"].map(r=>
 `<button data-role="${r}" class="${heroFilter.role===r?"on":""}">${r?ROLE_PT[r]:"Todos"} <span class="chip-count">${r?DATA.herois.heroes.filter(h=>h.role_official===r).length:55}</span></button>`).join("")}</div>
 <select id="hp-sub" aria-label="Filtrar por sub-role"><option value="">Sub-role: todas</option>${subs.map(s=>
 `<option ${heroFilter.sub===s?"selected":""}>${esc(s)}</option>`).join("")}</select></div>
 <details class="panel param-filter"><summary>Filtrar por parâmetro <span class="muted">· mínimo em bolinhas</span></summary>
 <div class="param-filter-grid">${PARAMS.map(([k,n])=>
 `<label>${n}<select data-param="${k}"><option value="">—</option>${[1,2,3,4,5].map(v=>
 `<option value="${v}" ${heroFilter.params[k]==v?"selected":""}>${v}+</option>`).join("")}</select></label>`).join("")}</div></details>
 <div id="hp-grid" class="grid heroes"></div><div id="hero-detail"></div>`;
 $("#hp-search").oninput=e=>{heroFilter.q=e.target.value;renderHeroGrid();};
 $$("#hp-roles button").forEach(b=>b.onclick=()=>{heroFilter.role=b.dataset.role;renderHeroesPage();
  if(openHero)heroDetail(openHero,false);});
 $("#hp-sub").onchange=e=>{heroFilter.sub=e.target.value;renderHeroGrid();};
 $$("[data-param]").forEach(s=>s.onchange=()=>{heroFilter.params[s.dataset.param]=s.value?+s.value:null;renderHeroGrid();});
 const fmt=$("#fmt-heroes");fmt.onchange=()=>{format=fmt.value;syncQuick();renderHeroesPage();
  if(openHero)heroDetail(openHero,false);};
 bindCompBuilder();renderHeroGrid();if(typeof renderPoolPanel==="function")renderPoolPanel();}
function poolChip(h){const hp=healthOf(h);
 const eff=hp.total!=null?hp.total+(h.role_official==="Tank"&&isRoleQueue()?150:0):null;
 return eff!=null?`<span class="pool-chip" title="${esc(poolText(h))}"><b>${eff}</b> pool</span>`
  :`<span class="pool-chip dim" title="${esc(poolText(h))}">pool n/p</span>`;}
function renderHeroGrid(){const list=DATA.herois.heroes.filter(h=>
 (!heroFilter.q||slug(h.name).includes(slug(heroFilter.q)))&&
 (!heroFilter.role||h.role_official===heroFilter.role)&&
 (!heroFilter.sub||h.sub_role===heroFilter.sub)&&
 PARAMS.every(([k])=>!heroFilter.params[k]||(h.parameters?.[k]?.valor??0)>=heroFilter.params[k]));
 $("#hp-grid").innerHTML=(list.length?`<p class="muted lib-count">${list.length} herói(s) · ${FORMATS[format].label}</p>`:"")
 +list.map(h=>`<button class="card hero-card ${ROLE_CLASS[h.role_official]||""} ${openHero===h.key?"selected":""}" data-hero-page="${h.key}" aria-label="Abrir ficha de ${esc(h.name)}">
 <span class="hero-card-media"><img loading="lazy" src="${heroImg(h)}" alt="">${poolChip(h)}</span>
 <span class="meta"><b>${esc(h.name)}</b>
 <small>${ROLE_PT[h.role_official]||h.role_official}${h.sub_role?" · "+esc(h.sub_role):""}</small>
 <span class="hero-pool-row"><span class="pool-state" data-pool-state="${h.key}"></span></span>
 <span class="hero-card-params"><span>Mobilidade ${dots(h.parameters?.mobilidade?.valor)}</span>
 <span>Dificuldade ${dots(h.parameters?.dificuldade?.valor)}</span></span></span></button>`).join("")
 ||"<p class='muted empty-state'>Nenhum herói no filtro. Limpe a busca ou reduza os parâmetros mínimos.</p>";
 $$("[data-hero-page]").forEach(b=>b.onclick=()=>heroDetail(b.dataset.heroPage));
 if(typeof syncPoolBadges==="function")syncPoolBadges();}
function poolBarHtml(h){const hp=healthOf(h);
 const bonus=h.role_official==="Tank"&&isRoleQueue()&&hp.total!=null?150:0;
 const segs=[["health","Vida","seg-health"],["armor","Armadura","seg-armor"],["shields","Escudo","seg-shield"]]
  .map(([k,n,c])=>[n,hp[k],c]).filter(([,v])=>v!=null&&v>0);
 if(bonus)segs.push(["Passiva Tank +150",bonus,"seg-bonus"]);
 const denom=hp.total!=null?hp.total+bonus:segs.reduce((a,[,v])=>a+v,0);
 if(!denom)return `<div class="pool-empty"><b>Pool não publicado oficialmente</b>
  <span>A Blizzard não divulgou os valores deste herói neste modo — nada foi inventado.</span></div>`;
 const bar=segs.map(([n,v,c])=>`<span class="pool-seg ${c}" style="flex:${v}" title="${n}: ${v}"></span>`).join("");
 const legend=segs.map(([n,v,c])=>`<span class="pool-legend-item"><i class="pool-swatch ${c}"></i>${n} <b>${v}</b></span>`).join("");
 const pilot=hp.pilot_health!=null?`<div class="pilot-pool"><span>Fora do mech · piloto</span>
  <span class="pilot-bar"><i style="width:${Math.min(100,hp.pilot_health/denom*100)}%"></i></span><b>${hp.pilot_health}</b></div>`:"";
 return `<div class="pool-total"><span>Pool total${bonus?" em Role Queue":""}</span><strong>${denom}</strong>
  ${bonus?`<small>${hp.total} base + 150 da passiva Tank</small>`:`<small>base do modo ${modeKey()}</small>`}</div>
 <div class="pool-bar" role="img" aria-label="${esc(poolText(h))}">${bar}</div>
 <div class="pool-legend">${legend}</div>${pilot}`;}
function sectionHead(num,title,sub){return `<div class="detail-section-head"><span class="section-num">${num}</span>
 <div><h3>${title}</h3>${sub?`<p>${sub}</p>`:""}</div></div>`;}
function abilityCard(a){const[type,icon]=ABILITY_TYPE[a.type]||["Habilidade","◆"];
 const chips=[a.key_pc?`<span class="type-tag">Tecla ${esc(a.key_pc)}</span>`:"",a.cooldown_seconds!=null?`<span class="type-tag">Recarga ${esc(a.cooldown_seconds)}s</span>`:"",a.key_cooldown_source_type?`<span class="type-tag dim">tecla/recarga: fonte secundária</span>`:""].join("");
 return `<article class="ability-card type-${esc(a.type||"ability")}">
 <span class="ability-icon" aria-hidden="true">${icon}<small>${esc(initials(a.name_pt||a.name))}</small></span>
 <div class="ability-body"><div class="ability-top"><h4>${esc(a.name_pt||a.name)}</h4><span class="type-tag">${type}</span>${chips}</div>
 ${a.name_pt&&a.name_en?`<p class="muted">${esc(a.name_en)}</p>`:""}
 <p>${esc(a.description_pt||a.description||"Descrição não publicada oficialmente.")}</p></div></article>`;}
function heroProfileHtml(h){const o=h.official_profile||{},sp=h.secondary_profile||{};
 const v=x=>x&&typeof x==="object"?x.value:x;
 const rows=[["Nome real",v(sp.real_name),"fonte secundária"],["Afiliação",v(sp.affiliation),"fonte secundária"],["Local oficial",o.location_pt,"Blizzard"],["Aniversário / idade",o.birthday_age_pt,"Blizzard"],["Dificuldade legada",v(sp.difficulty_legacy)!=null?v(sp.difficulty_legacy)+"★":"Não publicada","fonte secundária"]];
 return `<section class="detail-section">${sectionHead("00","Perfil e história","Resumo e história da página oficial da Blizzard; nome real/afiliação de fonte secundária citada")}
 <div class="profile-grid">${rows.map(([n,val,src])=>`<article class="param-card"><div class="param-top"><h4>${n}</h4><span class="type-tag dim">${src}</span></div><p><b>${esc(val??"Não publicado")}</b></p></article>`).join("")}</div>
 ${o.intro_pt?`<article class="passive-card" style="margin-top:12px"><div><h4>Resumo oficial</h4><p>${esc(o.intro_pt)}</p><p>${esc(o.story_summary_pt||"")}</p></div></article>`:""}
 ${(o.story_chapters_pt||[]).map(c=>`<details class="pool-note" style="margin-top:10px"><summary>${esc(c.title)}</summary><p>${esc(c.body)}</p></details>`).join("")}
 <p class="detail-note">Fonte oficial: <a href="${esc(o.source_url_pt||"#")}" target="_blank" rel="noopener">página do herói na Blizzard</a></p></section>`;}
function perkColumn(title,level,perks){return `<div class="perk-col"><div class="perk-col-head">
 <h4>${title}</h4><span>${level}</span></div>
 ${(perks||[]).length?perks.map(p=>`<article class="perk-card"><span class="perk-icon" aria-hidden="true">${esc(initials(p.name))}</span>
 <div><h5>${esc(p.name_pt||p.name)}</h5>${p.name_pt&&p.name_en?`<p class="muted">${esc(p.name_en)}</p>`:""}<p>${esc(p.description_pt||p.description||"Descrição não publicada oficialmente.")}</p></div></article>`).join("")
 :`<article class="perk-card missing"><div><h5>Não publicado oficialmente</h5>
 <p>A fonte oficial consultada não lista perk neste nível para este herói.</p></div></article>`}</div>`;}
function patchDate(d){const m=String(d||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
 return m?new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00`).toLocaleDateString(window.OTC_I18N?.locale||"pt-BR"):esc(d||"sem data");}
function stadiumSectionHtml(h){const st=h.stadium||{};
 if(!st.in_stadium)return `<section class="detail-section">${sectionHead("04","Poderes do Estádio","Elenco do modo Estádio")}
  <p class="muted empty-state">Fora do Estádio — este herói não está no elenco jogável do modo e não tem Poderes do Estádio publicados.</p></section>`;
 return `<section class="detail-section">${sectionHead("04","Poderes do Estádio","12 poderes únicos obtidos no Arsenal · página oficial da Blizzard")}
  <div class="stadium-grid">${(st.powers||[]).map((p,i)=>`<article class="perk-card stadium-card">
   <span class="perk-icon" aria-hidden="true">${i+1}</span>
   <div><h5>${esc(p.name_pt)}</h5><p>${esc(p.description_pt)}</p></div></article>`).join("")}</div>
  <p class="detail-note">Fonte oficial: <a href="${esc(st.source_url||"#")}" target="_blank" rel="noopener">Poderes Estádio na página do herói na Blizzard</a></p></section>`;}
function heroDetail(key,scroll=true){const h=heroByKey(key);if(!h)return;openHero=key;
 if(scroll)trackActivity("heroes",{name:h.name,key:h.key,sub:(ROLE_PT[h.role_official]||h.role_official)+(h.sub_role?" · "+h.sub_role:""),img:heroImg(h)});
 const hp=healthOf(h),patch=patchForMode(h),role=ROLE_PT[h.role_official]||h.role_official;
 $("#hero-detail").innerHTML=`<article class="hero-detail ${ROLE_CLASS[h.role_official]||""}">
 <header class="hero-detail-head">
  <div class="hero-portrait"><img src="${heroImg(h)}" alt="Retrato de ${esc(h.name)}">
   <span class="hero-role-badge">${role}</span></div>
  <div class="hero-head-main">
   <p class="eyebrow">Ficha do herói · dados oficiais Blizzard</p>
   <div class="hero-title-row"><h2>${esc(h.name)}</h2>
    <button class="icon-close" id="hero-detail-close" aria-label="Fechar ficha" title="Fechar ficha">×</button></div>
   <div class="hero-tags"><span class="tag role-tag">${role}</span>
    ${h.sub_role?`<span class="tag dim">Sub-role · ${esc(h.sub_role)}</span>`:""}
    <span class="tag dim">${(h.abilities||[]).length} habilidades · ${(h.perks?.minor||[]).length+(h.perks?.major||[]).length} perks</span>
    <span class="tag dim">${h.stadium?.in_stadium?"12 poderes do Estádio":"Fora do Estádio"}</span></div>
   <div class="format-switch" role="group" aria-label="Formato de balanceamento">
    ${Object.entries(FORMATS).map(([k,f])=>`<button data-fmt-detail="${k}" class="${format===k?"on":""}" aria-pressed="${format===k}">${f.label}</button>`).join("")}
   </div>
   <p class="mode-rule"><b>${FORMATS[format].label}.</b> ${esc(modeRulesText())}</p>
  </div>
  <aside class="hero-pool-card" aria-label="Pool de vida">
   <div class="pool-card-head"><span>Pool de vida</span><span>${modeKey()}</span></div>
   ${poolBarHtml(h)}
   ${hp.nota?`<details class="pool-note"><summary>Fonte e observação do pool</summary><p>${esc(hp.nota)}</p></details>`:""}
  </aside>
 </header>
 ${heroProfileHtml(h)}
 <section class="detail-section">${sectionHead("01","Parâmetros","Escala de 5 bolinhas · avaliação do Coach sobre o kit oficial")}
  <div class="param-grid">${PARAMS.map(([k,n])=>{const p=h.parameters?.[k];
   return `<article class="param-card ${p?.valor==null?"na":""}"><div class="param-top"><h4>${n}</h4>
    <span class="param-value">${p?.valor??"—"}<small>/5</small></span></div>${dots(p?.valor)}
    <p>${esc(p?.justificativa||"Sem justificativa registrada.")}</p></article>`;}).join("")}</div></section>
 <section class="detail-section">${sectionHead("02","Kit de habilidades","Arma, mobilidade, habilidades e passivas do kit oficial")}
  <div class="ability-grid">${(h.abilities||[]).map(abilityCard).join("")||`<p class="muted empty-state">Habilidades não publicadas oficialmente.</p>`}</div>
  <article class="ultimate-card"><span class="ult-key" aria-hidden="true">Q</span>
   <div><p class="eyebrow">Ultimate</p><h4>${esc(h.ultimate?.name_pt||h.ultimate?.name||"Não publicado oficialmente")}</h4>
   <p>${esc(h.ultimate?.description_pt||h.ultimate?.description||"Descrição não publicada oficialmente.")}</p></div>
   <span class="ult-impact">Impacto ${dots(h.parameters?.impacto_ult?.valor)}</span></article></section>
 <section class="detail-section">${sectionHead("03","Perks","Escolhas durante a partida · minor no nível 2, major no nível 3")}
  <div class="perk-grid">${perkColumn("Minor","Nível 2",h.perks?.minor)}${perkColumn("Major","Nível 3",h.perks?.major)}</div>
  ${h.perks?.nota?`<p class="detail-note">${esc(h.perks.nota)}</p>`:""}</section>
 ${stadiumSectionHtml(h)}
 ${(h.role_passive||h.subrole_passive)?`<section class="detail-section">${sectionHead("05","Passivas","Regras permanentes da função e da sub-role")}
  <div class="passive-grid">
  ${h.role_passive?`<article class="passive-card"><span class="passive-icon" aria-hidden="true">P</span>
   <div><h4>Passiva de função · ${role}</h4><p>${esc(h.role_passive)}</p></div></article>`:""}
  ${h.subrole_passive?`<article class="passive-card"><span class="passive-icon" aria-hidden="true">S</span>
   <div><h4>Passiva de sub-role${h.sub_role?" · "+esc(h.sub_role):""}</h4><p>${esc(h.subrole_passive)}</p></div></article>`:""}
  </div></section>`:""}
 <section class="detail-section">${sectionHead("06",`Mudanças de patch 2026 · ${modeKey()}`,"Somente mudanças publicadas para este modo (e as gerais)")}
  ${patch.length?`<ol class="patch-timeline">${patch.map(c=>`<li>
   <span class="patch-dot" aria-hidden="true"></span>
   <div class="patch-meta"><time>${patchDate(c.date)}</time><span class="tag dim">${esc(c.mode||"geral")}</span></div>
   <p>${esc(c.change||"")}</p></li>`).join("")}</ol>`
  :`<p class="muted empty-state">Sem mudança publicada para este modo em 2026.</p>`}</section>
 <footer class="hero-detail-foot"><div><b>Levar para o Board</b>
  <span>Coloque o pin de ${esc(h.name)} no mapa e monte a formação no formato ${FORMATS[format].label}.</span></div>
  <button class="primary" id="hero-to-board">Colocar pin no mapa →</button></footer>
 </article>`;
 $$("[data-fmt-detail]").forEach(b=>b.onclick=()=>{format=b.dataset.fmtDetail;syncQuick();
  renderHeroesPage();heroDetail(key,false);});
 $("#hero-detail-close").onclick=()=>{openHero=null;$("#hero-detail").innerHTML="";renderHeroGrid();};
 $("#hero-to-board").onclick=()=>{selHero=key;if(!cur)openBoard(CATALOG.find(m=>m.name==="Kings Row"));
  show("board");renderHub("herois");};
 renderHeroGrid();
 if(scroll)$("#hero-detail")?.scrollIntoView?.({behavior:"smooth",block:"start"});}
// ---------- Academia ----------
const ACADEMY_TOPICS=[
["Fundamentos",["Ler o mapa e os callouts","Posicionamento básico e cobertura","High ground: por que altura vence","Controle de espaço e chokes","Rotas: principal, flanco e recuo","Objetivos e tempo de captura","Health packs e sobrevivência","Spawn e tempo de retorno"]],
["Intermediário",["Rotações sem perder o objetivo","Flancos e timing","Linhas de visão perigosas","Posicionamento por função","Composição e sinergias","Economia de ultimates","Retake coordenado","Jogar em desvantagem numérica"]],
["Avançado",["Controle de ângulos","Gestão de recursos e cooldowns","Execução de dive","Adaptação no meio da luta","Pressão multidirecional","Coordenação de ults","Troca de composição","Leitura do plano inimigo"]],
["Competitivo",["Preparação de campeonato","Estratégias por mapa","Anti-composições","Adaptação na partida","Ritmo e tempo de luta","Execuções coordenadas","Defesa em camadas","Retakes competitivos"]]];
const ACADEMY_MAPS=["Kings Row","Dorado","Busan","Ilios","Hanaoka","Esperança","Hollywood","Numbani"];
let academyProgress={done:{},attempts:{}};
function academyLessons(){const out=[];ACADEMY_TOPICS.forEach(([level,topics],li)=>topics.forEach((t,i)=>{
 const map=ACADEMY_MAPS[(li*8+i)%ACADEMY_MAPS.length];
 out.push({id:`a${li}-${i}`,level,title:t,map,
  objective:`Dominar: ${t.toLowerCase()} em situação real de partida.`,
  explanation:`${t} decide lutas antes do primeiro tiro. Observe o mapa, os callouts e os high grounds integrados; posicione-se onde você vê o inimigo antes de ser visto, com cobertura e rota de recuo a um passo.`,
  example:`Em ${map}, abra a camada ▲ High grounds e os callouts: identifique o ponto forte, a rota de flanco e o kit médico mais próximo antes de avançar.`,
  quiz:{q:`Qual é a melhor prática em "${t}"?`,options:[
   "Avançar pelo meio aberto sem cobertura",
   "Usar cobertura/high ground com rota de recuo e visão do objetivo",
   "Ignorar kits médicos e spawns",
   "Gastar ultimate assim que carregar"],right:1,
   why:"Cobertura + altura + recuo mantêm você vivo e com informação; as outras opções expõem sem ganho."}});}));return out;}
async function renderAcademy(){try{academyProgress=await api("/api/academy");}catch{}
 const lessons=academyLessons();const done=Object.keys(academyProgress.done||{}).length;
 $("#academy-root").innerHTML=`${pageHead("Treinamento","Academia",
  "32 aulas em 4 níveis, com exercício no mapa e correção imediata.")}
 <div class="panel progress-panel"><div class="panel-head"><h3>Progresso</h3>
 <span class="muted">${done} de 32 aulas concluídas</span></div><div class="progress"><i style="width:${done/32*100}%"></i></div></div>
 ${ACADEMY_TOPICS.map(([level],li)=>`<h3>Nível ${li+1} · ${level}</h3><div class="cols">
 ${lessons.filter(l=>l.level===level).map(l=>`<div class="panel lesson ${academyProgress.done[l.id]?"done":""}">
 <b>${esc(l.title)}</b><p class="muted">${esc(l.objective)}</p>
 <button data-lesson="${l.id}">Abrir aula</button> ${academyProgress.done[l.id]?"✓ concluída":""}</div>`).join("")}</div>`).join("")}
 ${typeof quizPanelHtml==="function"?quizPanelHtml():""}
 <div id="lesson-detail"></div><button id="academy-reset">Recomeçar do zero</button>`;
 $$("[data-lesson]").forEach(b=>b.onclick=()=>openLesson(b.dataset.lesson));
 if(typeof bindQuiz==="function")bindQuiz();
 $("#academy-reset").onclick=async()=>{academyProgress={done:{},attempts:{}};
  await api("/api/academy","PUT",academyProgress);renderAcademy();};}
function openLesson(id){const l=academyLessons().find(x=>x.id===id);
 $("#lesson-detail").innerHTML=`<div class="panel"><h2>${esc(l.title)}</h2>
 <p class="muted">${l.level} · mapa da aula: ${l.map}</p><h3>Objetivo</h3><p>${esc(l.objective)}</p>
 <h3>Explicação</h3><p>${esc(l.explanation)}</p><h3>Exemplo</h3><p>${esc(l.example)}</p>
 <button id="lesson-map" class="primary">Abrir ${l.map} no Board</button>
 <h3>Exercício</h3><p>${esc(l.quiz.q)}</p>
 ${l.quiz.options.map((o,i)=>`<button class="quiz-opt" data-opt="${i}">${esc(o)}</button>`).join("")}
 <p id="quiz-feedback"></p></div>`;
 $("#lesson-map").onclick=()=>{openBoard(CATALOG.find(m=>m.name===l.map));toggleLayer("hg",true);toggleLayer("callouts",true);};
 $$("[data-opt]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.opt;const right=i===l.quiz.right;
  b.classList.add(right?"right":"wrong");
  academyProgress.attempts[l.id]=(academyProgress.attempts[l.id]||0)+1;
  if(right)academyProgress.done[l.id]=true;
  await api("/api/academy","PUT",academyProgress);
  $("#quiz-feedback").innerHTML=(right?"✓ Correto. ":"✗ Não foi dessa vez. ")+esc(l.quiz.why)+
   (right?' <button onclick="renderAcademy()">Voltar às aulas</button>':"");});
 $("#lesson-detail")?.scrollIntoView?.({behavior:"smooth"});}
// ---------- Replay Center ----------
let replaysCache=[];
async function renderReplays(){replaysCache=await api("/api/replays");
 $("#replays-root").innerHTML=`${pageHead("Revisão de partida","Replays",
  "Registre códigos e momentos, e revise cada um no Board com o Coach.")}
 <div class="panel"><h3>Guia do Replay Viewer oficial</h3>
 <p class="muted">No jogo: Carreira → Replays → código do replay. Câmera livre com WASD + Q/E (descer/subir), mouse gira, roda do mouse muda a velocidade, <b>N</b> esconde controles, <b>Ctrl+P</b> pausa, clique num jogador para observar. Roteiro de revisão: mortes, ults gastas, posicionamento antes da luta, rotações e comunicação. Não existe API pública oficial de replay — o registro aqui é manual, ligado ao Board e ao Coach. Caminho avançado opcional: Workshop Parsertime (Z0ASA) / Supatimer (M3FFX), créditos dos autores.</p></div>
 <div class="panel"><h3>Registrar replay</h3>
 <input id="rp-code" placeholder="Código do replay"> <select id="rp-map">${CATALOG.map(m=>`<option>${esc(m.name)}</option>`).join("")}</select>
 <input id="rp-hero" placeholder="Herói"> <input id="rp-date" type="date"> <input id="rp-mode" placeholder="Modo (ex.: Competitivo)">
 <select id="rp-result"><option>Vitória</option><option>Derrota</option><option>Empate</option></select>
 <button id="rp-add" class="primary">Adicionar</button></div>
 <div class="toolbar"><input id="rp-search" type="search" placeholder="Buscar replay, mapa, herói…"></div>
 <div id="rp-list">${replaysCache.map(r=>replayHtml(r)).join("")||"<p class='muted empty-state'>Nenhum replay registrado. Adicione o código do replay acima para começar a revisão.</p>"}</div>`;
 $("#rp-search").oninput=e=>{const q=slug(e.target.value);
  $("#rp-list").innerHTML=replaysCache.filter(r=>!q||slug([r.code,r.map,r.hero,r.result].join(" ")).includes(q))
  .map(r=>replayHtml(r)).join("")||"<p class='muted empty-state'>Nada encontrado para essa busca.</p>";bindReplays();};
 $("#rp-add").onclick=async()=>{await api("/api/replays","POST",{code:$("#rp-code").value,map:$("#rp-map").value,
  hero:$("#rp-hero").value,date:$("#rp-date").value,mode:$("#rp-mode").value,result:$("#rp-result").value,moments:[]});
  trackActivity("replays",{name:$("#rp-code").value||"Sem código",sub:$("#rp-map").value});renderReplays();};
 bindReplays();}
function replayHtml(r){return `<div class="panel"><b>${esc(r.code||"sem código")}</b> <span class="tag">${esc(r.map)}</span>
 <span class="muted">${esc(r.hero||"")} · ${esc(r.result||"")}</span>
 <div>${(r.moments||[]).map((mo,i)=>`<div class="layer-row"><span>${esc(mo.time)} · ${esc(mo.type)} — ${esc(mo.desc)}</span>
 <button data-moment-board="${r.id}:${i}">Abrir no Board + Coach</button></div>`).join("")}</div>
 <div class="chips"><input placeholder="Tempo (ex.: 4:00)" id="mo-time-${r.id}">
 <select id="mo-type-${r.id}">${["morte","ult","erro","boa jogada","rotação","comunicação","posicionamento"].map(t=>`<option>${t}</option>`).join("")}</select>
 <input placeholder="Descrição/aprendizado" id="mo-desc-${r.id}">
 <button data-moment-add="${r.id}">+ Momento</button><button data-replay-del="${r.id}">Excluir replay</button></div></div>`;}
function bindReplays(){$$("[data-moment-add]").forEach(b=>b.onclick=async()=>{const r=replaysCache.find(x=>x.id===b.dataset.momentAdd);
  r.moments=r.moments||[];r.moments.push({time:$("#mo-time-"+r.id).value,type:$("#mo-type-"+r.id).value,
   desc:$("#mo-desc-"+r.id).value,x:pins[0]?.x??.5,y:pins[0]?.y??.5,pins:JSON.parse(JSON.stringify(pins))});
  await api("/api/replays/"+r.id,"PUT",r);renderReplays();});
 $$("[data-replay-del]").forEach(b=>b.onclick=async()=>{await api("/api/replays/"+b.dataset.replayDel,"DELETE");renderReplays();});
 $$("[data-moment-board]").forEach(b=>b.onclick=()=>{const[id,i]=b.dataset.momentBoard.split(":");
  const r=replaysCache.find(x=>x.id===id),mo=r.moments[+i];
  trackActivity("replays",{name:r.code||"Sem código",sub:r.map});
  openBoard(CATALOG.find(m=>m.name===r.map)||CATALOG[0],{pins:mo.pins||[]});
  renderHub("coach");setTimeout(()=>$("#coach-run")?.click(),300);});}
// ---------- Team Center ----------
let teamsCache=[],actAs="Admin";
const PERMS={Admin:["membros","biblioteca","treinos","editar"],Coach:["biblioteca","treinos","editar"],
"Capitão":["treinos","editar"],Jogador:["visualizar"]};
async function renderTeams(){teamsCache=await api("/api/teams");
 $("#teams-root").innerHTML=`${pageHead("Organização","Equipes",
  "Roster, permissões, treinos e biblioteca. Sem multiusuário real nesta hospedagem: membros e permissões são modelados na interface; o compartilhamento é por exportar/importar JSON.")}
 <div class="panel"><h3>Criar equipe</h3><input id="tm-name" placeholder="Nome da equipe">
 <input id="tm-tag" placeholder="Tag" maxlength="5"> <input type="color" id="tm-color" value="#f5a623">
 <button id="tm-add" class="primary">Criar</button>
 <label>Agir como <select id="act-as">${Object.keys(PERMS).map(p=>`<option ${actAs===p?"selected":""}>${p}</option>`).join("")}</select></label></div>
 <div id="tm-list">${teamsCache.map(t=>teamHtml(t)).join("")||"<p class='muted empty-state'>Nenhuma equipe criada. Crie a primeira acima para montar roster e treinos.</p>"}</div>`;
 $("#tm-add").onclick=async()=>{await api("/api/teams","POST",{name:$("#tm-name").value,tag:$("#tm-tag").value,
  color:$("#tm-color").value,members:[],sessions:[],items:[]});renderTeams();};
 $("#act-as").onchange=e=>{actAs=e.target.value;renderTeams();};
 bindTeams();}
function teamHtml(t){const can=p=>PERMS[actAs].includes(p);
 return `<div class="panel" style="border-top:4px solid ${esc(t.color||"#f5a623")}">
 <h3>[${esc(t.tag||"")}] ${esc(t.name)}</h3>
 <h4>Membros</h4>${(t.members||[]).map((m,i)=>`<div class="layer-row"><span><b>${esc(m.nick)}</b>
 <small class="muted">${esc(m.battletag||"")} · ${esc(m.role)} · ${esc(m.heroes||"")} · ${esc(m.perm)}</small></span>
 ${can("membros")?`<button data-member-del="${t.id}:${i}">✕</button>`:""}</div>`).join("")||"<p class='muted'>Sem membros.</p>"}
 ${can("membros")?`<div class="chips"><input placeholder="Nickname" id="mb-nick-${t.id}">
 <input placeholder="BattleTag" id="mb-tag-${t.id}">
 <select id="mb-role-${t.id}"><option>Tank</option><option>Damage</option><option>Support</option></select>
 <input placeholder="Heróis principais" id="mb-heroes-${t.id}">
 <select id="mb-perm-${t.id}">${Object.keys(PERMS).map(p=>`<option>${p}</option>`).join("")}</select>
 <button data-member-add="${t.id}">+ Membro</button></div>`:`<p class="muted">${actAs} não gerencia membros.</p>`}
 <h4>Treinos / scrims</h4>${(t.sessions||[]).map(s=>`<div class="layer-row"><span>${esc(s.when)} — ${esc(s.objective)}
 ${s.worked?`<br><small class="muted">Funcionou: ${esc(s.worked)} · Ajustar: ${esc(s.adjust||"")} · Replay: ${esc(s.replay||"")}</small>`:""}</span></div>`).join("")||"<p class='muted'>Sem treinos.</p>"}
 ${can("treinos")?`<div class="chips"><input placeholder="Quando" id="ss-when-${t.id}">
 <input placeholder="Objetivo da sessão" id="ss-obj-${t.id}">
 <input placeholder="Pós-treino: funcionou" id="ss-worked-${t.id}">
 <input placeholder="Ajustar" id="ss-adjust-${t.id}"><input placeholder="Replay" id="ss-replay-${t.id}">
 <button data-session-add="${t.id}">+ Treino</button></div>`:""}
 <h4>Biblioteca da equipe</h4><p class="muted">${(t.items||[]).length} item(ns) ligado(s)</p>
 ${can("biblioteca")?`<button data-team-link="${t.id}">Ligar estratégias atuais</button>`:""}
 <button data-team-export="${t.id}">Exportar JSON</button>
 <label class="file-btn">Importar JSON<input type="file" data-team-import="${t.id}" accept=".json" hidden></label>
 <button data-team-del="${t.id}">Excluir equipe</button></div>`;}
function bindTeams(){const save=async t=>{await api("/api/teams/"+t.id,"PUT",t);renderTeams();};
 $$("[data-member-add]").forEach(b=>b.onclick=()=>{const t=teamsCache.find(x=>x.id===b.dataset.memberAdd);
  t.members=t.members||[];t.members.push({nick:$("#mb-nick-"+t.id).value,battletag:$("#mb-tag-"+t.id).value,
   role:$("#mb-role-"+t.id).value,heroes:$("#mb-heroes-"+t.id).value,perm:$("#mb-perm-"+t.id).value});save(t);});
 $$("[data-member-del]").forEach(b=>b.onclick=()=>{const[id,i]=b.dataset.memberDel.split(":");
  const t=teamsCache.find(x=>x.id===id);t.members.splice(+i,1);save(t);});
 $$("[data-session-add]").forEach(b=>b.onclick=()=>{const t=teamsCache.find(x=>x.id===b.dataset.sessionAdd);
  t.sessions=t.sessions||[];t.sessions.push({when:$("#ss-when-"+t.id).value,objective:$("#ss-obj-"+t.id).value,
   worked:$("#ss-worked-"+t.id).value,adjust:$("#ss-adjust-"+t.id).value,replay:$("#ss-replay-"+t.id).value});save(t);});
 $$("[data-team-link]").forEach(b=>b.onclick=async()=>{const t=teamsCache.find(x=>x.id===b.dataset.teamLink);
  const strats=await api("/api/strategies");t.items=strats.map(s=>s.id);save(t);});
 $$("[data-team-export]").forEach(b=>b.onclick=()=>{const t=teamsCache.find(x=>x.id===b.dataset.teamExport);
  download(slug(t.name)+"-equipe.json",new Blob([JSON.stringify({kind:"otc-team",team:t},null,1)],{type:"application/json"}));});
 $$("[data-team-import]").forEach(inp=>inp.onchange=async()=>{try{const d=JSON.parse(await inp.files[0].text());
   if(d.kind!=="otc-team")throw new Error("arquivo inválido");
   const{team}=d;delete team.id;await api("/api/teams","POST",team);renderTeams();}
  catch(e){alert("Importação recusada: "+e.message);}});
 $$("[data-team-del]").forEach(b=>b.onclick=async()=>{await api("/api/teams/"+b.dataset.teamDel,"DELETE");renderTeams();});}
// ---------- Scanner ----------
function renderScanner(){$("#scanner-root").innerHTML=`${pageHead("Captura de mapas","Scanner",
  "Planeje a grade de capturas e monte a vista aérea dos mapas que não têm uma publicada.")}
 <div class="panel"><h3>Produza a vista aérea que não existe na web</h3>
 <p>Prioridade de captura: Península Antártica pós-rework, Runasapi, Samoa, Aatlis, Neon Junction, Grímsvötn e pós-reworks.</p>
 <ol><li>Partida personalizada ou Replay Viewer, câmera livre (WASD move, Q/E desce/sobe).</li>
 <li><b>N</b> esconde a HUD. Altura padronizada, câmera vertical de cima, mesma configuração em todas as capturas.</li>
 <li>Grade de capturas com ~30% de sobreposição, em ordem serpentina, por camada: chão, andar superior, interior, subterrâneo, objetivo.</li>
 <li>Nomeie <code>mapa_secao_camada_LxC.png</code> e monte o mosaico com o scanner (stitch por grade, recusa união desalinhada).</li></ol>
 <h3>Planejar grade</h3><label>Linhas <input id="sc-rows" type="number" value="4" min="1" max="12"></label>
 <label>Colunas <input id="sc-cols" type="number" value="6" min="1" max="12"></label>
 <label>Mapa <input id="sc-map" placeholder="runasapi"></label>
 <button id="sc-plan" class="primary">Gerar checklist</button><pre id="sc-out"></pre>
 <p class="muted">Nunca use ferramentas que modifiquem arquivos/processo do jogo ou arrisquem a conta.</p></div>`;
 $("#sc-plan").onclick=()=>{const r=+$("#sc-rows").value,c=+$("#sc-cols").value,m=slug($("#sc-map").value||"mapa");
  let out=`Checklist ${m}: ${r*c} capturas, sobreposição 30%, serpentina\n`;
  for(let i=0;i<r;i++){const cols=[...Array(c).keys()];if(i%2)cols.reverse();
   cols.forEach(j=>out+=`${m}_chao_${i+1}x${j+1}.png\n`);}
  $("#sc-out").textContent=out;};}
// ---------- Init ----------
(async()=>{
 try{await loadData();}
 catch(err){console.error("Falha ao carregar dados",err);
  const comps=$("#comps-root"),heroes=$("#heroes-root");
  if(comps)comps.innerHTML=`<section class="panel comps-state" role="alert">
   <p class="eyebrow">Guia de estilos</p><h2>Composições</h2>
   <h3>Dados não carregaram</h3><p class="muted">Não foi possível buscar a base de heróis e mapas.</p>
   <button type="button" class="primary" onclick="location.reload()">Recarregar</button></section>`;
  if(heroes)heroes.innerHTML=`<section class="panel comps-state" role="alert">
   <h2>Heróis</h2><p class="muted">Dados não carregaram. Recarregue a página para tentar novamente.</p>
   <button type="button" class="primary" onclick="location.reload()">Recarregar</button></section>`;
  return;}
 homeStats();renderFeatured();restartFeatured();renderRecent();renderLibrary();renderHeroesPage();
 renderAcademy();renderReplays();renderTeams();renderScanner();
 if(typeof ensureCompsRendered==="function")ensureCompsRendered();
})();
