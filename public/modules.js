"use strict";
// ---------- Heróis (biblioteca, filtros, ficha, montador) ----------
const PARAMS=[["mobilidade","Mobilidade"],["dificuldade","Dificuldade"],["dano","Dano"],["cura","Cura (suporte)"],
["utilidade","Utilidade"],["sobrevivencia","Sobrevivência"],["alcance","Alcance"],["exigencia_mira","Mira"],["impacto_ult","Impacto de ult"]];
const dots=v=>v==null?"—":`<span class="dots">${"●".repeat(v)}<i>${"●".repeat(5-v)}</i></span>`;
let heroFilter={q:"",role:"",sub:"",params:{}},openHero=null;
function renderHeroesPage(){const root=$("#heroes-root");
 const subs=[...new Set(DATA.herois.heroes.map(h=>h.sub_role).filter(Boolean))];
 root.innerHTML=`<h2>HERÓIS</h2><p class="muted">55 heróis oficiais 2026 · parâmetros em escala de <b>5 bolinhas</b> (avaliação do Coach sobre dados oficiais Blizzard).</p>
 <div class="panel"><h3>Formato e montador</h3>${formatSelect("fmt-heroes")}<div id="heroes-comp">${compBuilderHtml()}</div></div>
 <div class="toolbar"><input id="hp-search" type="search" placeholder="Buscar herói…" value="${esc(heroFilter.q)}">
 <div class="chips" id="hp-roles">${["","Tank","Damage","Support"].map(r=>
 `<button data-role="${r}" class="${heroFilter.role===r?"on":""}">${r||"Todos"} (${r?DATA.herois.heroes.filter(h=>h.role_official===r).length:55})</button>`).join("")}</div>
 <select id="hp-sub"><option value="">Sub-role: todas</option>${subs.map(s=>
 `<option ${heroFilter.sub===s?"selected":""}>${esc(s)}</option>`).join("")}</select></div>
 <div class="panel"><b>PARÂMETROS · 5 BOLINHAS</b> <span class="chips">${PARAMS.map(([k,n])=>
 `<label>${n} ≥ <select data-param="${k}"><option value="">—</option>${[1,2,3,4,5].map(v=>
 `<option value="${v}" ${heroFilter.params[k]==v?"selected":""}>${v}</option>`).join("")}</select></label>`).join("")}</span></div>
 <div id="hp-grid" class="grid heroes"></div><div id="hero-detail"></div>`;
 $("#hp-search").oninput=e=>{heroFilter.q=e.target.value;renderHeroGrid();};
 $$("#hp-roles button").forEach(b=>b.onclick=()=>{heroFilter.role=b.dataset.role;renderHeroesPage();});
 $("#hp-sub").onchange=e=>{heroFilter.sub=e.target.value;renderHeroGrid();};
 $$("[data-param]").forEach(s=>s.onchange=()=>{heroFilter.params[s.dataset.param]=s.value?+s.value:null;renderHeroGrid();});
 const fmt=$("#fmt-heroes");fmt.onchange=()=>{format=fmt.value;syncQuick();renderHeroesPage();
  if(openHero)heroDetail(openHero,false);};
 bindCompBuilder();renderHeroGrid();}
function renderHeroGrid(){const list=DATA.herois.heroes.filter(h=>
 (!heroFilter.q||slug(h.name).includes(slug(heroFilter.q)))&&
 (!heroFilter.role||h.role_official===heroFilter.role)&&
 (!heroFilter.sub||h.sub_role===heroFilter.sub)&&
 PARAMS.every(([k])=>!heroFilter.params[k]||(h.parameters?.[k]?.valor??0)>=heroFilter.params[k]));
 $("#hp-grid").innerHTML=list.map(h=>`<button class="card hero-card" data-hero-page="${h.key}">
 <img loading="lazy" src="${heroImg(h)}" alt=""><div class="meta"><b>${esc(h.name)}</b>
 <small>${h.role_official} · ${esc(h.sub_role||"")}</small>
 <div class="muted">${esc(poolText(h))}</div>
 <div class="muted">Mobilidade ${dots(h.parameters?.mobilidade?.valor)}</div>
 <div class="muted">Dificuldade ${dots(h.parameters?.dificuldade?.valor)}</div></div></button>`).join("")
 ||"<p class='muted'>Nenhum herói no filtro.</p>";
 $$("[data-hero-page]").forEach(b=>b.onclick=()=>heroDetail(b.dataset.heroPage));}
function heroDetail(key,scroll=true){const h=heroByKey(key);if(!h)return;openHero=key;
 const hp=healthOf(h),patch=patchForMode(h);
 $("#hero-detail").innerHTML=`<div class="panel"><h2>${esc(h.name)}</h2>
 <p><span class="tag">${h.role_official}</span> <span class="tag dim">${esc(h.sub_role||"")}</span></p>
 <div class="panel mode-pool"><div class="chips"><b>${FORMATS[format].label}</b>
 ${Object.entries(FORMATS).map(([k,f])=>`<button data-fmt-detail="${k}" class="${format===k?"on":""}">${f.label}</button>`).join("")}</div>
 <p class="pool-line">${esc(poolText(h))}</p>
 ${hp.nota?`<p class="muted">${esc(hp.nota)}</p>`:""}
 <p class="muted">${esc(modeRulesText())}</p></div>
 <h3>Parâmetros · 5 bolinhas</h3><table>${PARAMS.map(([k,n])=>{const p=h.parameters?.[k];
  return `<tr><td>${n}</td><td>${dots(p?.valor)}</td><td class="muted">${esc(p?.justificativa||"")}</td></tr>`;}).join("")}</table>
 <h3>Habilidades</h3><ul>${(h.abilities||[]).map(a=>`<li><b>${esc(a.name)}</b> — ${esc(a.description||"")}</li>`).join("")}</ul>
 <h3>Ultimate</h3><p><b>${esc(h.ultimate?.name||"")}</b> — ${esc(h.ultimate?.description||"")}</p>
 <h3>Perks</h3><p><b>Minor:</b> ${(h.perks?.minor||[]).map(p=>esc(p.name)).join(", ")||"não publicado oficialmente"}<br>
 <b>Major:</b> ${(h.perks?.major||[]).map(p=>esc(p.name)).join(", ")||"não publicado oficialmente"}</p>
 ${h.perks?.nota?`<p class="muted">${esc(h.perks.nota)}</p>`:""}
 ${h.role_passive?`<p class="muted">Passiva de função: ${esc(h.role_passive)}</p>`:""}
 ${h.subrole_passive?`<p class="muted">Passiva de sub-role: ${esc(h.subrole_passive)}</p>`:""}
 <h3>Mudanças de patch 2026 · ${modeKey()}</h3>
 ${patch.length?`<ul>${patch.map(c=>`<li><b>${esc(c.date||"")}</b> (${esc(c.mode||"geral")}) ${esc(c.change||"")}</li>`).join("")}</ul>`
  :`<p class="muted">Sem mudança publicada para este modo.</p>`}
 <button class="primary" id="hero-to-board">Colocar pin no mapa</button></div>`;
 $$("[data-fmt-detail]").forEach(b=>b.onclick=()=>{format=b.dataset.fmtDetail;syncQuick();
  renderHeroesPage();heroDetail(key,false);});
 $("#hero-to-board").onclick=()=>{selHero=key;if(!cur)openBoard(CATALOG.find(m=>m.name==="Kings Row"));
  show("board");renderHub("herois");};
 if(scroll)$("#hero-detail")?.scrollIntoView?.({behavior:"smooth"});}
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
 $("#academy-root").innerHTML=`<h2>ACADEMIA TÁTICA</h2>
 <p class="muted">${done}/32 aulas concluídas</p><div class="progress"><i style="width:${done/32*100}%"></i></div>
 ${ACADEMY_TOPICS.map(([level],li)=>`<h3>Nível ${li+1} · ${level}</h3><div class="cols">
 ${lessons.filter(l=>l.level===level).map(l=>`<div class="panel lesson ${academyProgress.done[l.id]?"done":""}">
 <b>${esc(l.title)}</b><p class="muted">${esc(l.objective)}</p>
 <button data-lesson="${l.id}">Abrir aula</button> ${academyProgress.done[l.id]?"✓ concluída":""}</div>`).join("")}</div>`).join("")}
 <div id="lesson-detail"></div><button id="academy-reset">Recomeçar do zero</button>`;
 $$("[data-lesson]").forEach(b=>b.onclick=()=>openLesson(b.dataset.lesson));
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
 $("#replays-root").innerHTML=`<h2>REPLAY CENTER</h2>
 <div class="panel"><h3>Guia do Replay Viewer oficial</h3>
 <p class="muted">No jogo: Carreira → Replays → código do replay. Câmera livre com WASD + Q/E (descer/subir), mouse gira, roda do mouse muda a velocidade, <b>N</b> esconde controles, <b>Ctrl+P</b> pausa, clique num jogador para observar. Roteiro de revisão: mortes, ults gastas, posicionamento antes da luta, rotações e comunicação. Não existe API pública oficial de replay — o registro aqui é manual, ligado ao Board e ao Coach. Caminho avançado opcional: Workshop Parsertime (Z0ASA) / Supatimer (M3FFX), créditos dos autores.</p></div>
 <div class="panel"><h3>Registrar replay</h3>
 <input id="rp-code" placeholder="Código do replay"> <select id="rp-map">${CATALOG.map(m=>`<option>${esc(m.name)}</option>`).join("")}</select>
 <input id="rp-hero" placeholder="Herói"> <input id="rp-date" type="date"> <input id="rp-mode" placeholder="Modo (ex.: Competitivo)">
 <select id="rp-result"><option>Vitória</option><option>Derrota</option><option>Empate</option></select>
 <button id="rp-add" class="primary">Adicionar</button></div>
 <div class="toolbar"><input id="rp-search" type="search" placeholder="Buscar replay, mapa, herói…"></div>
 <div id="rp-list">${replaysCache.map(r=>replayHtml(r)).join("")||"<p class='muted'>Nenhum replay registrado.</p>"}</div>`;
 $("#rp-search").oninput=e=>{const q=slug(e.target.value);
  $("#rp-list").innerHTML=replaysCache.filter(r=>!q||slug([r.code,r.map,r.hero,r.result].join(" ")).includes(q))
  .map(r=>replayHtml(r)).join("")||"<p class='muted'>Nada encontrado.</p>";bindReplays();};
 $("#rp-add").onclick=async()=>{await api("/api/replays","POST",{code:$("#rp-code").value,map:$("#rp-map").value,
  hero:$("#rp-hero").value,date:$("#rp-date").value,mode:$("#rp-mode").value,result:$("#rp-result").value,moments:[]});renderReplays();};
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
  openBoard(CATALOG.find(m=>m.name===r.map)||CATALOG[0],{pins:mo.pins||[]});
  renderHub("coach");setTimeout(()=>$("#coach-run")?.click(),300);});}
// ---------- Team Center ----------
let teamsCache=[],actAs="Admin";
const PERMS={Admin:["membros","biblioteca","treinos","editar"],Coach:["biblioteca","treinos","editar"],
"Capitão":["treinos","editar"],Jogador:["visualizar"]};
async function renderTeams(){teamsCache=await api("/api/teams");
 $("#teams-root").innerHTML=`<h2>TEAM CENTER</h2>
 <p class="muted">Sem multiusuário real nesta hospedagem: membros/permissões são modelados e aplicados na interface; compartilhamento via exportar/importar JSON.</p>
 <div class="panel"><h3>Criar equipe</h3><input id="tm-name" placeholder="Nome da equipe">
 <input id="tm-tag" placeholder="Tag" maxlength="5"> <input type="color" id="tm-color" value="#f5a623">
 <button id="tm-add" class="primary">Criar</button>
 <label>Agir como <select id="act-as">${Object.keys(PERMS).map(p=>`<option ${actAs===p?"selected":""}>${p}</option>`).join("")}</select></label></div>
 <div id="tm-list">${teamsCache.map(t=>teamHtml(t)).join("")||"<p class='muted'>Nenhuma equipe.</p>"}</div>`;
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
function renderScanner(){$("#scanner-root").innerHTML=`<h2>TACTICAL MAP SCANNER</h2>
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
(async()=>{await loadData();homeStats();renderLibrary();renderHeroesPage();renderAcademy();renderReplays();renderTeams();renderScanner();})();
