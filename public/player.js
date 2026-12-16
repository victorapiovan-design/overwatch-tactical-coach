"use strict";
// Página do jogador: perfil BattleTag, histórico, treino semanal,
// compartilhamento com QR, alerta de patch e modo time.
let playerMatches=[],playerMatchesServer=true,playerProfile=null,playerStrategies=[];
const pStore=(k,f)=>storedJson(k,f,v=>Array.isArray(f)?Array.isArray(v):v&&typeof v==="object");
const pSave=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const pct=(w,n)=>n?Math.round(w/n*100)+"%":"—";
const heroName=k=>heroByKey(k)?.name||k;
function groupStats(list,key){const m=new Map();
 for(const x of list){const k=x[key]||"—";if(!m.has(k))m.set(k,{name:k,n:0,w:0,d:0});
  const g=m.get(k);g.n++;if(x.result==="win")g.w++;if(x.result==="draw")g.d++;}
 return[...m.values()].sort((a,b)=>b.n-a.n);}
function statBars(rows){if(!rows.length)return`<p class="muted">Sem registros ainda.</p>`;
 return rows.slice(0,8).map(r=>`<div class="player-bar-row"><span>${esc(r.name)}</span>
 <span class="player-bar"><i style="width:${r.n?r.w/r.n*100:0}%"></i></span>
 <b>${pct(r.w,r.n)}</b><small>${r.w}/${r.n}</small></div>`).join("");}
function rankRows(summary){const comp=summary?.competitive||{};const rows=[];
 for(const[platform,roles]of Object.entries(comp))if(roles&&typeof roles==="object")
  for(const[role,r]of Object.entries(roles))if(r?.division)
   rows.push({platform,role,division:r.division,tier:r.tier,icon:r.rank_icon});
 return rows;}
function topHeroes(stats){const h=stats?.heroes||stats?.hero_stats||{};
 const arr=Array.isArray(h)?h:Object.entries(h).map(([key,v])=>({key,...v}));
 return arr.map(x=>({key:x.key||x.hero||x.name,
  time:x.time_played??x.timePlayed??x.playtime??0,
  games:x.games_played??x.gamesPlayed??x.games??0,
  winrate:x.winrate??x.win_rate??x.win_percentage}))
  .sort((a,b)=>(b.time-a.time)||(b.games-a.games)).slice(0,6);}
function profileHtml(){const tag=localStorage.getItem("otc-battletag")||"";
 let body=`<p class="muted">Conecte sua BattleTag para ver rank, heróis mais jogados e winrate do perfil público.</p>`;
 if(playerProfile){const p=playerProfile,s=p.summary||{},g=p.stats?.general||{};
  if(p.privacy==="private")body=`<div class="player-profile-head">${s.avatar?`<img src="${esc(s.avatar)}" alt="">`:""}
   <div><h3>${esc(s.username||p.battletag)}</h3><p class="tag">Perfil privado</p>
   <p class="muted">As estatísticas não são públicas. Deixe o perfil público no jogo para rank, heróis mais jogados e winrate aparecerem aqui.</p></div></div>`;
  else{const ranks=rankRows(s),tops=topHeroes(p.stats);
   body=`<div class="player-profile-head">${s.avatar?`<img src="${esc(s.avatar)}" alt="">`:""}
   <div><h3>${esc(s.username||p.battletag)}</h3><p class="muted">${esc(s.title||"")} ${s.endorsement?.level?`· Endosso ${s.endorsement.level}`:""}</p>
   <div class="player-kpis"><span><b>${g.winrate!=null?g.winrate+"%":"—"}</b><small>Winrate</small></span>
   <span><b>${g.games_played??g.gamesPlayed??"—"}</b><small>Partidas</small></span>
   <span><b>${g.kda??"—"}</b><small>KDA</small></span></div></div></div>
   <h4>Rank competitivo</h4><div class="player-ranks">${ranks.length?ranks.map(r=>
    `<span class="player-rank">${r.icon?`<img src="${esc(r.icon)}" alt="">`:""}<b>${esc(r.division)} ${r.tier??""}</b><small>${esc(r.platform)} · ${esc(r.role)}</small></span>`).join("")
    :`<p class="muted">Sem rank competitivo publicado.</p>`}</div>
   <h4>Heróis mais jogados</h4><div class="player-top-heroes">${tops.length?tops.map(h=>
    `<span>${heroByKey(h.key)?`<img src="${heroImg(heroByKey(h.key))}" alt="">`:""}<b>${esc(heroName(h.key))}</b><small>${h.winrate!=null?h.winrate+"% WR":""} ${h.games?h.games+" partidas":""}</small></span>`).join("")
    :`<p class="muted">Estatísticas por herói indisponíveis.</p>`}</div>
   ${p.statsNote?`<p class="muted">${esc(p.statsNote)}</p>`:""}`;}}
 return `<section class="panel player-panel"><div class="panel-head"><h3>Perfil conectado</h3>
 <span class="muted">OverFast + página oficial da Blizzard · só perfil público</span></div>
 <form id="profile-form" class="player-form"><input id="profile-tag" value="${esc(tag)}"
 placeholder="BattleTag, ex.: FrostPiovan6#2971" aria-label="BattleTag">
 <button class="primary" id="profile-connect" type="submit">Conectar perfil</button>
 ${tag?`<button type="button" id="profile-refresh">Atualizar</button><button type="button" id="profile-off">Desconectar</button>`:""}</form>
 <div id="profile-body">${body}</div></section>`;}
function historyHtml(){const wins=playerMatches.filter(x=>x.result==="win").length;
 const draws=playerMatches.filter(x=>x.result==="draw").length;
 return `<section class="panel player-panel"><div class="panel-head"><h3>Histórico de partidas</h3>
 <span class="muted">${playerMatchesServer?"Salvo no servidor":"Salvo neste navegador"}</span></div>
 <div class="player-kpis"><span><b>${playerMatches.length}</b><small>Partidas</small></span>
 <span><b>${pct(wins,playerMatches.length)}</b><small>Winrate</small></span>
 <span><b>${wins}V · ${playerMatches.length-wins-draws}D · ${draws}E</b><small>Resultados</small></span></div>
 <form id="match-form" class="player-form player-match-form">
 <input type="date" id="match-date" value="${new Date().toISOString().slice(0,10)}" aria-label="Data">
 <select id="match-map" aria-label="Mapa">${CATALOG.map(m=>`<option>${esc(m.name)}</option>`).join("")}</select>
 <select id="match-hero" aria-label="Herói">${DATA.herois.heroes.map(h=>`<option value="${h.key}">${esc(h.name)}</option>`).join("")}</select>
 <select id="match-result" aria-label="Resultado"><option value="win">Vitória</option>
 <option value="loss">Derrota</option><option value="draw">Empate</option></select>
 <select id="match-side" aria-label="Lado"><option>Ataque</option><option>Defesa</option><option>Controle</option></select>
 <input id="match-note" placeholder="Observação (opcional)" aria-label="Observação">
 <button class="primary">Registrar partida</button></form>
 <div class="player-grid-2"><div><h4>Onde você ganha e perde · mapas</h4>${statBars(groupStats(playerMatches,"map"))}</div>
 <div><h4>Onde você ganha e perde · heróis</h4>${statBars(groupStats(playerMatches.map(x=>({...x,hero:heroName(x.hero)})),"hero"))}</div></div>
 <div class="player-match-list">${playerMatches.slice(0,20).map(x=>`<div class="player-match">
 <span class="result ${x.result}">${x.result==="win"?"V":x.result==="draw"?"E":"D"}</span>
 <span><b>${esc(x.map)}</b><small>${esc(heroName(x.hero))} · ${esc(x.side||"")} · ${esc(x.date||"")}${x.note?" · "+esc(x.note):""}</small></span>
 <button data-del-match="${esc(x.id)}" aria-label="Excluir partida">Excluir</button></div>`).join("")
 ||`<p class="muted">Nenhuma partida registrada. Registre a primeira acima.</p>`}</div></section>`;}
function trainingPlan(){const pool=[...poolSet()].map(heroByKey).filter(Boolean);
 const quiz=typeof quizStats==="function"?quizStats():{review:[]};
 const weakMaps=groupStats(playerMatches,"map").filter(r=>r.n>=2&&r.w/r.n<.5).slice(0,2);
 const themes=quiz.review?.length?quiz.review:["posicionamento","recursos"];
 const hero=i=>pool.length?pool[i%pool.length].name:"seu herói principal";
 const map=i=>weakMaps.length?weakMaps[i%weakMaps.length].name:CATALOG[i%8].name;
 const days=[["Segunda",`Quiz de decisões: tema ${themes[0]} · 2 sessões de 5`],
 ["Terça",`Board em ${map(0)}: high grounds e rota de recuo com ${hero(0)}`],
 ["Quarta",`Mira e cooldowns de ${hero(1)} no Practice Range · 20 min`],
 ["Quinta",`Quiz de decisões: tema ${themes[1%themes.length]} · revisar erros`],
 ["Sexta",`Partidas focadas em ${hero(2)} · registrar todas no histórico`],
 ["Sábado",`Revisar 1 replay: mortes, ults gastas e posicionamento`],
 ["Domingo",`Mapa fraco da semana: ${map(1)} · plano por ponto no Board`]];
 const week=new Date().toISOString().slice(0,10).replace(/-/g,"").slice(0,6);
 const done=pStore("otc-training-done",{});
 return{days,pool,weakMaps,themes,week,done};}
function trainingHtml(){const t=trainingPlan();
 return `<section class="panel player-panel"><div class="panel-head"><h3>Plano de treino semanal</h3>
 <span class="muted">Pool pessoal + erros do quiz + mapas fracos</span></div>
 <p class="muted">Pool: ${t.pool.length?t.pool.map(h=>esc(h.name)).join(", "):"nenhum herói marcado — marque seu pool em Composições"} ·
 Temas para revisar: ${esc(t.themes.join(", "))}</p>
 <div class="training-days">${t.days.map(([d,task],i)=>{const id=t.week+"-"+i;
  return `<label class="training-day"><input type="checkbox" data-training="${id}" ${t.done[id]?"checked":""}>
  <span><b>${d}</b><small>${esc(task)}</small></span></label>`;}).join("")}</div></section>`;}
function shareHtml(){return `<section class="panel player-panel"><div class="panel-head">
 <h3>Compartilhar estratégia</h3><span class="muted">Link somente leitura + QR no cliente</span></div>
 <form id="share-form" class="player-form"><select id="share-strat" aria-label="Estratégia">
 ${playerStrategies.length?playerStrategies.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.map||"")}</option>`).join("")
 :`<option value="">Nenhuma estratégia salva</option>`}</select>
 <button class="primary" ${playerStrategies.length?"":"disabled"}>Gerar link e QR</button></form>
 <div id="share-result"></div></section>`;}
function teamPlayers(){return pStore("otc-team-players",[]);}
function buildTeamComp(){const players=teamPlayers().filter(p=>p.online);
 const formatKey=$("#team-format")?.value||"5v5";
 const limits=FORMATS[formatKey].limits,used=new Set(),slots=[];
 for(const role of["Tank","Damage","Support"])for(let i=0;i<limits[role];i++){
  const candidates=players.filter(p=>!used.has(p.id)&&(p.role===role||p.role==="Flex"));
  let best=null;
  for(const p of candidates)for(const key of p.pool||[]){const h=heroByKey(key);
   if(!h||h.role_official!==role||slots.some(s=>s.hero===key))continue;
   const score=Object.values(h.parameters||{}).reduce((a,v)=>a+(Number(v)||0),0)
    +(p.role===role?5:0);
   if(!best||score>best.score)best={player:p,hero:key,role,score};}
  if(best){used.add(best.player.id);slots.push(best);}
  else slots.push({role,player:null,hero:null});}
 return slots;}
function teamHtml(){const players=teamPlayers();
 return `<section class="panel player-panel"><div class="panel-head"><h3>Modo time</h3>
 <span class="muted">${players.filter(p=>p.online).length} online de ${players.length}</span></div>
 <form id="team-form" class="player-form"><input id="team-name" placeholder="Nome do jogador" aria-label="Nome do jogador">
 <select id="team-role" aria-label="Função"><option>Tank</option><option>Damage</option>
 <option>Support</option><option>Flex</option></select>
 <select id="team-pool" multiple size="4" aria-label="Pool do jogador">
 ${DATA.herois.heroes.map(h=>`<option value="${h.key}">${esc(h.name)} · ${esc(h.role_official)}</option>`).join("")}</select>
 <button class="primary">Adicionar jogador</button></form>
 <p class="muted">Segure Ctrl/Cmd para escolher vários heróis do pool.</p>
 <div class="team-players">${players.map(p=>`<div class="team-player ${p.online?"online":""}">
 <label><input type="checkbox" data-online="${p.id}" ${p.online?"checked":""}> Online</label>
 <span><b>${esc(p.name)}</b><small>${esc(p.role)} · ${(p.pool||[]).map(heroName).join(", ")||"sem pool"}</small></span>
 <button data-del-player="${p.id}">Excluir</button></div>`).join("")
 ||`<p class="muted">Nenhum jogador ainda. Adicione o time e marque quem está online.</p>`}</div>
 <div class="player-form"><select id="team-format" aria-label="Formato">
 ${Object.entries(FORMATS).map(([k,v])=>`<option value="${k}">${esc(v.label)}</option>`).join("")}</select>
 <button class="primary" id="team-build">Montar comp só com online</button></div>
 <div id="team-result"></div></section>`;}
function partialProfile(tag){const clean=String(tag).replace("#","-");
 return {battletag:clean,privacy:"unknown",partial:true,
  summary:{username:clean.replace(/-\d{3,7}$/,""),avatar:null,title:null,competitive:null,last_updated_at:null},
  stats:null,statsNote:"BattleTag conectada. As fontes públicas não responderam agora, então rank e estatísticas ficam pendentes — use Atualizar em alguns minutos.",
  source:"BattleTag declarada; aguardando publicação do perfil público na Blizzard/OverFast"};}
async function loadPlayerData(){
 try{playerMatches=await api("/api/matches");playerMatchesServer=true;}
 catch{playerMatches=pStore("otc-matches",[]);playerMatchesServer=false;}
 try{playerStrategies=await api("/api/strategies");}catch{playerStrategies=[];}
 const tag=localStorage.getItem("otc-battletag");
 if(tag&&!playerProfile){try{playerProfile=await api("/api/v1/profile/"+encodeURIComponent(tag));}catch{playerProfile=partialProfile(tag);}}}
function renderPlayer(){const root=$("#player-root");if(!root)return;
 root.innerHTML=`<div class="page-head"><p class="eyebrow">Jogador</p><h2>Perfil, histórico e treino</h2>
 <p class="page-sub">BattleTag, partidas registradas, plano semanal, compartilhamento e modo time.</p></div>
 ${profileHtml()}${historyHtml()}${trainingHtml()}${shareHtml()}${teamHtml()}`;
 bindPlayer();}
function bindPlayer(){
 $("#profile-form").onsubmit=async e=>{e.preventDefault();
  const tag=$("#profile-tag").value.replace(/\s+/g,"").trim();
  const btn=$("#profile-connect");
  if(!tag){$("#profile-body").innerHTML=`<p class="muted">Digite sua BattleTag, ex.: FrostPiovan6#2971, e toque em Conectar perfil.</p>`;
   $("#profile-tag").focus();return;}
  if(btn){btn.disabled=true;btn.textContent="Conectando…";}
  $("#profile-body").innerHTML=`<p class="muted">Conectando perfil…</p>`;
  try{playerProfile=await api("/api/v1/profile/"+encodeURIComponent(tag));
   localStorage.setItem("otc-battletag",playerProfile.battletag||tag);renderPlayer();}
  catch(err){ // Nunca erro: conecta parcial local pela BattleTag declarada.
   playerProfile=partialProfile(tag);localStorage.setItem("otc-battletag",tag);renderPlayer();}};
 const refresh=$("#profile-refresh");if(refresh)refresh.onclick=async()=>{
  const tag=localStorage.getItem("otc-battletag");if(!tag)return;
  refresh.disabled=true;refresh.textContent="Atualizando…";
  try{playerProfile=await api("/api/v1/profile/"+encodeURIComponent(tag)+"?refresh=1");}
  catch(err){playerProfile=partialProfile(tag);}
  renderPlayer();};
 const off=$("#profile-off");if(off)off.onclick=()=>{localStorage.removeItem("otc-battletag");playerProfile=null;renderPlayer();};
 $("#match-form").onsubmit=async e=>{e.preventDefault();
  const item={date:$("#match-date").value,map:$("#match-map").value,
   hero:$("#match-hero").value,result:$("#match-result").value,
   side:$("#match-side").value,note:$("#match-note").value.trim()};
  try{const saved=await api("/api/matches","POST",item);
   playerMatches.unshift(saved);playerMatchesServer=true;}
  catch{playerMatches.unshift({...item,id:Date.now().toString(36)});
   pSave("otc-matches",playerMatches);playerMatchesServer=false;}
  renderPlayer();};
 $$("[data-del-match]").forEach(b=>b.onclick=async()=>{
  try{await api("/api/matches/"+b.dataset.delMatch,"DELETE");}catch{}
  playerMatches=playerMatches.filter(x=>String(x.id)!==b.dataset.delMatch);
  if(!playerMatchesServer)pSave("otc-matches",playerMatches);renderPlayer();});
 $$("[data-training]").forEach(c=>c.onchange=()=>{const done=pStore("otc-training-done",{});
  done[c.dataset.training]=c.checked;pSave("otc-training-done",done);});
 $("#share-form").onsubmit=async e=>{e.preventDefault();const id=$("#share-strat").value;
  const out=$("#share-result");out.innerHTML=`<p class="muted">Gerando link…</p>`;
  try{const r=await api(`/api/strategies/${id}/share`,"POST",{});
   const url=location.origin+"/s/"+r.token;
   out.innerHTML=`<div class="share-result"><div class="share-qr">${typeof qrSvg==="function"?qrSvg(url,220):""}</div>
   <div><p><b>Link somente leitura</b></p><input readonly value="${esc(url)}" aria-label="Link da estratégia">
   <div class="player-form"><button type="button" id="share-copy">Copiar link</button>
   <button type="button" id="share-download">Baixar QR</button></div>
   <p class="muted">Quem abrir vê a estratégia no Board e pode fazer fork.</p></div></div>`;
   $("#share-copy").onclick=async()=>{try{await navigator.clipboard.writeText(url);}catch{}
    $("#share-copy").textContent="Link copiado";};
   $("#share-download").onclick=()=>{const svg=out.querySelector("svg");if(!svg)return;
    const blob=new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);
    a.download="estrategia-qr.svg";a.click();URL.revokeObjectURL(a.href);};
  }catch(err){out.innerHTML=`<p class="muted">Não foi possível gerar o link: ${esc(err.message)}</p>`;}};
 $("#team-form").onsubmit=e=>{e.preventDefault();const name=$("#team-name").value.trim();
  if(!name)return;const players=teamPlayers();
  players.push({id:Date.now().toString(36),name,role:$("#team-role").value,
   pool:[...$("#team-pool").selectedOptions].map(o=>o.value),online:true});
  pSave("otc-team-players",players);renderPlayer();};
 $$("[data-online]").forEach(c=>c.onchange=()=>{const players=teamPlayers();
  const p=players.find(x=>x.id===c.dataset.online);if(p)p.online=c.checked;
  pSave("otc-team-players",players);renderPlayer();});
 $$("[data-del-player]").forEach(b=>b.onclick=()=>{
  pSave("otc-team-players",teamPlayers().filter(x=>x.id!==b.dataset.delPlayer));renderPlayer();});
 $("#team-build").onclick=()=>{const slots=buildTeamComp();
  $("#team-result").innerHTML=`<div class="team-comp">${slots.map(s=>`<div class="team-slot">
  ${s.hero&&heroByKey(s.hero)?`<img src="${heroImg(heroByKey(s.hero))}" alt="">`:""}
  <span><b>${s.hero?esc(heroName(s.hero)):"Vaga aberta"}</b>
  <small>${esc(s.role)}${s.player?" · "+esc(s.player.name):" · sem jogador online com pool"}</small></span></div>`).join("")}</div>
  <p class="muted">Comp montada só com jogadores online, respeitando função e pool de cada um.</p>`;};}
async function ensurePlayerRendered(){if(!DATA.herois?.heroes?.length){
  setTimeout(ensurePlayerRendered,250);return;}
 await loadPlayerData();renderPlayer();}
// Alerta de patch oficial.
async function checkPatchAlert(){try{
  const r=await api("/api/v1/patch-status");
  if(!r?.alert||localStorage.getItem("otc-patch-dismissed")===r.latest?.date)return;
  const bar=document.createElement("div");bar.className="patch-alert";bar.setAttribute("role","alert");
  bar.innerHTML=`<span><b>Patch novo desde os dados (${esc(r.dataDate||"")}):</b>
   ${esc(r.latest.title||"Patch notes")} · ${esc(r.latest.date||"")}
   ${r.latest.heroes?.length?"· Heróis: "+esc(r.latest.heroes.slice(0,8).join(", ")):""}
   ${r.latest.maps?.length?"· Mapas: "+esc(r.latest.maps.slice(0,5).join(", ")):""}</span>
   <a href="${esc(r.latest.url)}" target="_blank" rel="noopener">Ver patch notes oficiais</a>
   <button type="button" aria-label="Fechar alerta de patch">Fechar</button>`;
  bar.querySelector("button").onclick=()=>{
   localStorage.setItem("otc-patch-dismissed",r.latest.date);bar.remove();};
  document.body.prepend(bar);
 }catch{}}
setTimeout(checkPatchAlert,1200);
