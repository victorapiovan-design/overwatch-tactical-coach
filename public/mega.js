"use strict";
/* Mega atualização: análise por vídeo, treino por mapa, relatório do Coach
   em PDF, tier list pessoal, meta atual com fonte, calendário de scrims,
   biblioteca da comunidade com voto e modo streamer (overlay OBS).
   Dados pessoais sempre na conta (servidor) ou neste navegador (convidado). */
let megaTab="video", megaVideo={url:null,moments:[],name:""},
    megaTrain={map:"Kings Row",kind:"callout",target:null,score:0,total:0,streak:0},
    megaMeta=null, megaScrims=[], megaCommunity=[], megaStrategies=[];
const megaStore=(k,f)=>storedJson(k,f,v=>Array.isArray(f)?Array.isArray(v):v&&typeof v==="object");
const megaSave=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const fmtTime=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`;

/* ---------- Relatório do Coach em PDF (texto, sem dependência) ---------- */
function coachPdf(title,lines){
  const enc=new TextEncoder(),objs=[];
  const clean=s=>String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[()\\]/g," ").slice(0,105);
  const wrapped=[];
  for(const ln of lines){let rest=String(ln);
    if(!rest){wrapped.push("");continue;}
    while(rest.length>105){let cut=rest.lastIndexOf(" ",105);if(cut<40)cut=105;
      wrapped.push(rest.slice(0,cut));rest=rest.slice(cut).trim();}wrapped.push(rest);}
  const pages=[];
  for(let i=0;i<wrapped.length;i+=34)pages.push(wrapped.slice(i,i+34));
  if(!pages.length)pages.push([]);
  const add=o=>objs.push(typeof o==="string"?enc.encode(o):o);
  add("<< /Type /Catalog /Pages 2 0 R >>");
  add(`<< /Type /Pages /Kids [${pages.map((_,i)=>`${3+i*2} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  pages.forEach((pg,i)=>{
    let content=`BT /F1 19 Tf 42 548 Td (${clean(title)}) Tj ET\n`;
    content+=`BT /F1 10 Tf 42 528 Td (Overwatch Tactical Coach - relatorio do Coach) Tj ET\n`;
    pg.forEach((ln,j)=>{content+=`BT /F1 12 Tf 42 ${500-j*15} Td (${clean(ln)}) Tj ET\n`;});
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /Contents ${4+i*2} 0 R >>`);
    add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);});
  const parts=[enc.encode("%PDF-1.4\n")];let len=parts[0].length;const offsets=[];
  objs.forEach((o,i)=>{offsets.push(len);const h=enc.encode(`${i+1} 0 obj\n`),t=enc.encode("\nendobj\n");
    parts.push(h,o,t);len+=h.length+o.length+t.length;});
  parts.push(enc.encode(`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`
    +offsets.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")
    +`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${len}\n%%EOF`));
  download(slug(title)+".pdf",new Blob(parts,{type:"application/pdf"}));}
window.coachPdf=coachPdf;

/* ---------- Análise por vídeo ---------- */
function videoHtml(){
  return `<section class="panel player-panel"><div class="panel-head">
  <h3>Análise por vídeo</h3><span class="muted">O vídeo fica no seu aparelho; só os momentos salvam na conta</span></div>
  <div class="player-form"><input type="file" id="mv-file" accept="video/*" aria-label="Arquivo de vídeo da partida">
  <select id="mv-map" aria-label="Mapa">${CATALOG.map(m=>`<option>${esc(m.name)}</option>`).join("")}</select></div>
  <video id="mv-player" controls playsinline style="width:100%;max-height:52vh;background:#000;border-radius:12px" ${megaVideo.url?`src="${megaVideo.url}"`:""}></video>
  <form id="mv-form" class="player-form">
   <select id="mv-type" aria-label="Tipo do momento">${["morte","ult","erro","boa jogada","rotação","posicionamento","comunicação"].map(t=>`<option>${t}</option>`).join("")}</select>
   <input id="mv-note" placeholder="O que aconteceu neste momento" aria-label="Nota do momento">
   <button class="primary">Marcar momento no tempo atual</button></form>
  <div id="mv-list">${megaVideo.moments.map((mo,i)=>`<div class="player-match">
   ${mo.frame?`<img src="${mo.frame}" alt="" style="width:96px;border-radius:8px">`:""}
   <span><b>${fmtTime(mo.time)} · ${esc(mo.type)}</b><small>${esc(mo.note||"")} · ${esc(mo.map||"")}</small></span>
   <button data-mv-seek="${i}">Ir ao momento</button>
   <button data-mv-board="${i}">Abrir mapa no Board</button>
   <button data-mv-del="${i}">Excluir</button></div>`).join("")
   ||`<p class="muted">Nenhum momento marcado. Abra o vídeo da partida e marque mortes, ults e erros.</p>`}</div>
  <div class="player-form"><button id="mv-save" class="primary">Salvar análise na conta</button>
  <button id="mv-pdf">Relatório em PDF</button><span id="mv-msg" class="muted"></span></div>
  <div id="mv-saved"></div></section>`;}
function bindVideo(){
  const player=$("#mv-player");
  $("#mv-file").onchange=e=>{const f=e.target.files[0];if(!f)return;
    if(megaVideo.url)URL.revokeObjectURL(megaVideo.url);
    megaVideo.url=URL.createObjectURL(f);megaVideo.name=f.name;
    player.src=megaVideo.url;};
  $("#mv-form").onsubmit=e=>{e.preventDefault();
    if(!megaVideo.url){$("#mv-msg").textContent="Escolha o arquivo de vídeo primeiro.";return;}
    let frame=null;
    try{const c=document.createElement("canvas");c.width=320;
      c.height=Math.max(1,Math.round(320*player.videoHeight/Math.max(1,player.videoWidth)));
      c.getContext("2d").drawImage(player,0,0,c.width,c.height);
      frame=c.toDataURL("image/jpeg",.7);}catch{}
    megaVideo.moments.push({time:player.currentTime||0,type:$("#mv-type").value,
      note:$("#mv-note").value.trim(),map:$("#mv-map").value,frame});
    megaVideo.moments.sort((a,b)=>a.time-b.time);renderMega();};
  $$("[data-mv-seek]").forEach(b=>b.onclick=()=>{
    player.currentTime=megaVideo.moments[+b.dataset.mvSeek].time;player.play();});
  $$("[data-mv-board]").forEach(b=>b.onclick=()=>{
    const mo=megaVideo.moments[+b.dataset.mvBoard];
    openBoard(CATALOG.find(m=>m.name===mo.map)||CATALOG[0]);});
  $$("[data-mv-del]").forEach(b=>b.onclick=()=>{
    megaVideo.moments.splice(+b.dataset.mvDel,1);renderMega();});
  $("#mv-save").onclick=async()=>{
    try{await api("/api/videoAnalyses","POST",{name:megaVideo.name||"Análise de vídeo",
      map:$("#mv-map").value,moments:megaVideo.moments});
      $("#mv-msg").textContent="Análise salva na sua conta ✓";loadSavedVideos();}
    catch(err){$("#mv-msg").textContent=err.message;}};
  $("#mv-pdf").onclick=()=>coachPdf("Análise de vídeo — "+$("#mv-map").value,
    megaVideo.moments.map(mo=>`${fmtTime(mo.time)} · ${mo.type} · ${mo.note||""}`));
  loadSavedVideos();}
async function loadSavedVideos(){const el=$("#mv-saved");if(!el)return;
  try{const list=await api("/api/videoAnalyses");
    el.innerHTML=list.length?`<h4>Análises salvas</h4>`+list.map(a=>`<div class="player-match">
     <span><b>${esc(a.name)}</b><small>${esc(a.map||"")} · ${(a.moments||[]).length} momentos · ${new Date(a.createdAt).toLocaleDateString()}</small></span>
     <button data-mv-load="${a.id}">Carregar momentos</button>
     <button data-mv-del-saved="${a.id}">Excluir</button></div>`).join(""):"";
    $$("[data-mv-load]").forEach(b=>b.onclick=()=>{
      const a=list.find(x=>x.id===b.dataset.mvLoad);
      megaVideo.moments=a.moments||[];renderMega();});
    $$("[data-mv-del-saved]").forEach(b=>b.onclick=async()=>{
      await api("/api/videoAnalyses/"+b.dataset.mvDelSaved,"DELETE");loadSavedVideos();});
  }catch{el.innerHTML=`<p class="muted">Entre na conta para salvar análises de vídeo.</p>`;}}

/* ---------- Treino por mapa ---------- */
function trainTargets(map,kind){
  if(kind==="high_ground")
    return (DATA.hg.mapas?.[map]?.high_grounds||[]).filter(h=>h.x!=null)
      .map(h=>({label:h.nome,x:h.x,y:h.y}));
  return (DATA.callouts[map]?.pontos||[]).filter(p=>p.tipo===kind&&p.x!=null)
    .map(p=>({label:p.rotulo,x:p.x,y:p.y}));}
function nextTrainTarget(){
  const list=trainTargets(megaTrain.map,megaTrain.kind);
  megaTrain.target=list.length?list[Math.floor(Math.random()*list.length)]:null;}
function trainHtml(){
  const m=CATALOG.find(x=>x.name===megaTrain.map)||CATALOG[0];
  if(!megaTrain.target)nextTrainTarget();
  const t=megaTrain.target;
  return `<section class="panel player-panel"><div class="panel-head">
  <h3>Treino por mapa</h3><span class="muted">Clique onde fica o lugar pedido</span></div>
  <div class="player-form"><select id="mt-map" aria-label="Mapa do treino">
   ${CATALOG.map(x=>`<option ${x.name===megaTrain.map?"selected":""}>${esc(x.name)}</option>`).join("")}</select>
   <select id="mt-kind" aria-label="Tipo de treino">
   <option value="callout" ${megaTrain.kind==="callout"?"selected":""}>Callouts</option>
   <option value="high_ground" ${megaTrain.kind==="high_ground"?"selected":""}>High grounds</option></select>
   <span class="tag">Acertos ${megaTrain.score}/${megaTrain.total} · sequência ${megaTrain.streak}</span></div>
  ${t?`<p class="train-prompt">Onde fica: <b>${esc(t.label)}</b>?</p>
  <div class="train-stage" id="mt-stage"><img src="${thumbOf(m).replace("-thumb","-principal")}" alt="${esc(m.name)}" draggable="false">
   <span id="mt-marker" hidden></span></div>
  <p id="mt-feedback" class="muted">Clique no mapa. Posições aproximadas, como no Board.</p>`
  :`<p class="muted">Este mapa ainda não tem ${megaTrain.kind==="callout"?"callouts":"high grounds"} cadastrados. Escolha outro mapa.</p>`}
  </section>`;}
function bindTrain(){
  $("#mt-map").onchange=e=>{megaTrain.map=e.target.value;megaTrain.target=null;renderMega();};
  $("#mt-kind").onchange=e=>{megaTrain.kind=e.target.value;megaTrain.target=null;renderMega();};
  const stage=$("#mt-stage");if(!stage)return;
  stage.onclick=e=>{const r=stage.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    const t=megaTrain.target;if(!t)return;
    const d=Math.hypot(x-t.x,y-t.y),ok=d<0.09;
    megaTrain.total++;if(ok){megaTrain.score++;megaTrain.streak++;}
    else megaTrain.streak=0;
    const marker=$("#mt-marker");marker.hidden=false;
    marker.style.left=(t.x*100)+"%";marker.style.top=(t.y*100)+"%";
    marker.className=ok?"ok":"miss";
    $("#mt-feedback").innerHTML=ok?`✓ Acertou: ${esc(t.label)}.`
      :`✗ Era aqui: ${esc(t.label)} (marcador).`;
    setTimeout(()=>{megaTrain.target=null;renderMega();},1400);};}
 
/* ---------- Tier list pessoal ---------- */
function tierData(matches){
  const manual=megaStore("otc-tierlist",{});
  const byHero={};
  for(const x of matches){byHero[x.hero]??={n:0,w:0};byHero[x.hero].n++;
    if(x.result==="win")byHero[x.hero].w++;}
  const pool=typeof poolSet==="function"?[...poolSet()]:[];
  const keys=[...new Set([...pool,...Object.keys(byHero)])];
  const rows=keys.map(key=>{const h=heroByKey(key),st=byHero[key]||{n:0,w:0};
    const wr=st.n?st.w/st.n:null;
    const score=manual[key]!=null?manual[key]
      :(wr==null?50:Math.round(wr*100)+Math.min(15,st.n));
    return{key,name:h?.name||key,role:h?.role_official||"",n:st.n,wr,score,manual:manual[key]!=null};})
    .sort((a,b)=>b.score-a.score);
  const tierOf=s=>s>=75?"S":s>=62?"A":s>=52?"B":s>=42?"C":"D";
  return rows.map(r=>({...r,tier:tierOf(r.score)}));}
async function tierHtml(){
  let matches=[];
  try{matches=await api("/api/matches");}catch{matches=megaStore("otc-matches",[]);}
  const rows=tierData(matches);
  return `<section class="panel player-panel"><div class="panel-head">
  <h3>Tier list pessoal</h3><span class="muted">Do seu histórico e pool; ajuste com ▲▼</span></div>
  ${rows.length?["S","A","B","C","D"].map(tier=>{const inTier=rows.filter(r=>r.tier===tier);
    return inTier.length?`<div class="tier-row tier-${tier}"><b>${tier}</b><div>
     ${inTier.map(r=>`<span class="tier-hero">${heroByKey(r.key)?`<img src="${heroImg(heroByKey(r.key))}" alt="">`:""}
      <span><b>${esc(r.name)}</b><small>${r.n?`${Math.round(r.wr*100)}% WR · ${r.n} partidas`:"sem partidas"}${r.manual?" · manual":""}</small></span>
      <button data-tier-up="${r.key}" aria-label="Subir ${esc(r.name)}">▲</button>
      <button data-tier-down="${r.key}" aria-label="Descer ${esc(r.name)}">▼</button></span>`).join("")}
     </div></div>`:"";}).join("")
  :`<p class="muted">Marque seu pool em Composições e registre partidas no Perfil para gerar sua tier list.</p>`}
  <div class="player-form"><button id="tier-reset">Voltar ao cálculo automático</button></div></section>`;}
function bindTier(){
  const move=(key,delta)=>{const manual=megaStore("otc-tierlist",{});
    const row=tierDataCache.find(r=>r.key===key);
    manual[key]=Math.max(0,Math.min(100,(row?.score??50)+delta));
    megaSave("otc-tierlist",manual);renderMega();};
  $$("[data-tier-up]").forEach(b=>b.onclick=()=>move(b.dataset.tierUp,8));
  $$("[data-tier-down]").forEach(b=>b.onclick=()=>move(b.dataset.tierDown,-8));
  const reset=$("#tier-reset");if(reset)reset.onclick=()=>{
    localStorage.removeItem("otc-tierlist");renderMega();};}
let tierDataCache=[];

/* ---------- Meta atual com fonte ---------- */
const metaHeroKey=k=>({"dva":"d-va","dmon":"d-mon"}[k]||k);
function metaHtml(){
  const f=megaMeta?.filters||{platform:"pc",gamemode:"competitive",region:"americas",tier:"all"};
  const sel=(id,opts,val)=>`<select id="${id}" aria-label="${id}">${opts.map(([v,l])=>
    `<option value="${v}" ${v===val?"selected":""}>${l}</option>`).join("")}</select>`;
  let body=`<p class="muted">Carregando meta atual…</p>`;
  if(megaMeta?.error)body=`<p class="muted">Meta indisponível no momento: ${esc(megaMeta.error)}</p>`;
  else if(megaMeta?.heroes){
    const byRole={Tank:[],Damage:[],Support:[]};
    for(const row of megaMeta.heroes){const h=heroByKey(metaHeroKey(row.hero));
      if(h&&byRole[h.role_official])byRole[h.role_official].push({...row,heroObj:h});}
    body=Object.entries(byRole).map(([role,rows])=>`<h4>${role}</h4>
     <div class="meta-grid">${rows.slice(0,8).map(r=>`<div class="meta-hero">
      <img src="${heroImg(r.heroObj)}" alt=""><span><b>${esc(r.heroObj.name)}</b>
      <small>Pick ${r.pickrate??"—"}% · Win ${r.winrate??"—"}%${r.banrate!=null?` · Ban ${r.banrate}%`:""}</small></span></div>`).join("")}</div>`).join("")
     +`<p class="muted">Fonte: ${esc(megaMeta.source)} · <a href="${esc(megaMeta.sourceUrl)}" target="_blank" rel="noopener">página oficial de taxas</a>
       · atualizado em ${new Date(megaMeta.fetchedAt).toLocaleString()}${megaMeta.cached?" (cache)":""}. ${esc(megaMeta.note||"")}</p>`;}
  return `<section class="panel player-panel"><div class="panel-head">
  <h3>Meta atual</h3><span class="muted">Pick, win e ban rate oficiais</span></div>
  <div class="player-form">
   ${sel("meta-platform",[["pc","PC"],["console","Console"]],f.platform)}
   ${sel("meta-gamemode",[["competitive","Competitivo"],["quickplay","Jogo rápido"]],f.gamemode)}
   ${sel("meta-region",[["americas","Américas"],["europe","Europa"],["asia","Ásia"]],f.region)}
   ${sel("meta-tier",[["all","Todos os ranks"],["bronze","Bronze"],["silver","Prata"],["gold","Ouro"],["platinum","Platina"],["diamond","Diamante"],["master","Mestre"],["grandmaster","Grão-mestre"],["champion","Campeão"]],f.tier)}
   <button id="meta-load" class="primary">Atualizar meta</button></div>${body}</section>`;}
async function loadMeta(){
  const filters={platform:$("#meta-platform")?.value||"pc",
    gamemode:$("#meta-gamemode")?.value||"competitive",
    region:$("#meta-region")?.value||"americas",tier:$("#meta-tier")?.value||"all"};
  try{const data=await api("/api/v1/meta?"+new URLSearchParams(filters));
    megaMeta={...data,filters};}
  catch(err){megaMeta={error:err.message,filters};}
  if(megaTab==="meta")renderMega();}
function bindMeta(){$("#meta-load").onclick=loadMeta;
  if(!megaMeta)loadMeta();}

/* ---------- Calendário de scrims ---------- */
function scrimsHtml(){
  const now=Date.now();
  const sorted=[...megaScrims].sort((a,b)=>String(a.when).localeCompare(String(b.when)));
  return `<section class="panel player-panel"><div class="panel-head">
  <h3>Calendário de scrims</h3><span class="muted">Salvo na sua conta, com lembrete na véspera</span></div>
  <form id="scrim-form" class="player-form">
   <input type="datetime-local" id="scrim-when" required aria-label="Data e hora">
   <input id="scrim-opp" placeholder="Adversário" aria-label="Adversário">
   <select id="scrim-map" aria-label="Mapa">${CATALOG.map(m=>`<option>${esc(m.name)}</option>`).join("")}</select>
   <input id="scrim-comp" placeholder="Comp planejada" aria-label="Comp planejada">
   <button class="primary">Agendar scrim</button></form>
  <div>${sorted.map(s=>{const soon=new Date(s.when)-now<864e5&&new Date(s.when)>now;
    return `<div class="player-match"><span><b>${esc(s.opponent||"Scrim")} · ${esc(s.map||"")}</b>
    <small>${new Date(s.when).toLocaleString()}${s.comp?" · "+esc(s.comp):""}${soon?" · ⏰ nas próximas 24h":""}</small></span>
    <button data-scrim-ics="${s.id}">Baixar lembrete (.ics)</button>
    <button data-scrim-del="${s.id}">Excluir</button></div>`;}).join("")
   ||`<p class="muted">Nenhuma scrim agendada.</p>`}</div>
  <p id="scrim-msg" class="muted"></p></section>`;}
function bindScrims(){
  $("#scrim-form").onsubmit=async e=>{e.preventDefault();
    try{const saved=await api("/api/scrims","POST",{when:$("#scrim-when").value,
      opponent:$("#scrim-opp").value.trim(),map:$("#scrim-map").value,
      comp:$("#scrim-comp").value.trim()});
      megaScrims.push(saved);renderMega();}
    catch(err){$("#scrim-msg").textContent=err.message;}};
  $$("[data-scrim-del]").forEach(b=>b.onclick=async()=>{
    await api("/api/scrims/"+b.dataset.scrimDel,"DELETE");
    megaScrims=megaScrims.filter(x=>x.id!==b.dataset.scrimDel);renderMega();});
  $$("[data-scrim-ics]").forEach(b=>b.onclick=()=>{
    const s=megaScrims.find(x=>x.id===b.dataset.scrimIcs);if(!s)return;
    const dt=new Date(s.when).toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
    const ics=["BEGIN:VCALENDAR","VERSION:2.0","BEGIN:VEVENT",
      "UID:"+s.id+"@overwatch-tactical-coach","DTSTART:"+dt,
      "SUMMARY:Scrim "+(s.opponent||"")+" - "+(s.map||""),
      "DESCRIPTION:Comp planejada: "+(s.comp||"-"),
      "BEGIN:VALARM","TRIGGER:-PT60M","ACTION:DISPLAY","END:VALARM",
      "END:VEVENT","END:VCALENDAR"].join("\r\n");
    download("scrim.ics",new Blob([ics],{type:"text/calendar"}));});}
async function checkScrimReminder(){
  try{const list=await api("/api/scrims");const now=Date.now();
    const soon=list.filter(s=>{const d=new Date(s.when)-now;return d>0&&d<864e5;});
    if(!soon.length||document.querySelector(".scrim-alert"))return;
    const bar=document.createElement("div");bar.className="patch-alert scrim-alert";
    bar.innerHTML=`<span><b>Scrim nas próximas 24h:</b> ${soon.map(s=>
      esc(s.opponent||"Scrim")+" · "+esc(s.map||"")+" · "+new Date(s.when).toLocaleString()).join(" | ")}</span>
      <button type="button">Fechar</button>`;
    bar.querySelector("button").onclick=()=>bar.remove();
    document.body.prepend(bar);}catch{}}

/* ---------- Biblioteca da comunidade com voto ---------- */
function communityHtml(){
  return `<section class="panel player-panel"><div class="panel-head">
  <h3>Biblioteca da comunidade</h3><span class="muted">Publicar é escolha do dono; votar e copiar exigem conta</span></div>
  <form id="comm-form" class="player-form"><select id="comm-strat" aria-label="Estratégia para publicar">
   ${megaStrategies.length?megaStrategies.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.map||"")}</option>`).join("")
    :`<option value="">Nenhuma estratégia na sua conta</option>`}</select>
   <button class="primary" ${megaStrategies.length?"":"disabled"}>Publicar na comunidade</button></form>
  <p id="comm-msg" class="muted"></p>
  <div>${megaCommunity.map(it=>`<div class="player-match">
   <span><b>${esc(it.name)}</b><small>${esc(it.map||"")} · por ${esc(it.author)} · ${it.votes} voto(s)</small></span>
   <button data-comm-vote="${it.id}" class="${it.votedByMe?"primary":""}">${it.votedByMe?"Votado ✓":"Votar"}</button>
   <button data-comm-fork="${it.id}">Copiar para minha conta</button>
   ${it.mine?`<button data-comm-del="${it.id}">Despublicar</button>`:""}</div>`).join("")
   ||`<p class="muted">Nenhuma estratégia publicada ainda. Seja o primeiro.</p>`}</div></section>`;}
function bindCommunity(){
  $("#comm-form").onsubmit=async e=>{e.preventDefault();
    try{await api("/api/community","POST",{strategyId:$("#comm-strat").value});
      $("#comm-msg").textContent="Publicada ✓";await loadMegaData();renderMega();}
    catch(err){$("#comm-msg").textContent=err.message;}};
  $$("[data-comm-vote]").forEach(b=>b.onclick=async()=>{
    try{await api("/api/community/"+b.dataset.commVote+"/vote","POST",{});
      await loadMegaData();renderMega();}
    catch(err){$("#comm-msg").textContent=err.message;}});
  $$("[data-comm-fork]").forEach(b=>b.onclick=async()=>{
    try{await api("/api/community/"+b.dataset.commFork+"/fork","POST",{});
      $("#comm-msg").textContent="Copiada para suas estratégias ✓";}
    catch(err){$("#comm-msg").textContent=err.message;}});
  $$("[data-comm-del]").forEach(b=>b.onclick=async()=>{
    await api("/api/community/"+b.dataset.commDel,"DELETE");
    await loadMegaData();renderMega();});}

/* ---------- Modo streamer (overlay OBS) ---------- */
function streamerHtml(){
  const heroes=DATA.herois.heroes;
  const slot=i=>`<select data-stream-slot="${i}" aria-label="Herói ${i+1}">
    <option value="">—</option>${heroes.map(h=>`<option value="${h.key}">${esc(h.name)}</option>`).join("")}</select>`;
  return `<section class="panel player-panel"><div class="panel-head">
  <h3>Modo streamer</h3><span class="muted">Overlay transparente para OBS (Browser Source)</span></div>
  <div class="player-form"><input id="stream-title" placeholder="Título do overlay" value="Composição" aria-label="Título">
  <select id="stream-map" aria-label="Mapa">${CATALOG.map(m=>`<option>${esc(m.name)}</option>`).join("")}</select>
  ${[0,1,2,3,4].map(slot).join("")}
  <button id="stream-build" class="primary">Gerar URL do overlay</button></div>
  <div id="stream-result"></div>
  <p class="muted">No OBS: Fontes → + → Navegador → cole a URL, largura 900 e altura 220. O fundo é transparente e a URL é pública para quem tiver o link.</p></section>`;}
function bindStreamer(){
  $("#stream-build").onclick=()=>{
    const heroes=$$("[data-stream-slot]").map(s=>s.value).filter(Boolean);
    const params=new URLSearchParams({title:$("#stream-title").value||"Composição",
      map:$("#stream-map").value,heroes:heroes.join(",")});
    const url=location.origin+"/overlay.html?"+params;
    $("#stream-result").innerHTML=`<div class="share-result"><div>
     <p><b>URL do overlay</b></p><input readonly value="${esc(url)}" aria-label="URL do overlay">
     <div class="player-form"><button id="stream-copy">Copiar URL</button>
     <a href="${esc(url)}" target="_blank" rel="noopener">Pré-visualizar</a></div></div></div>`;
    $("#stream-copy").onclick=async()=>{try{await navigator.clipboard.writeText(url);}catch{}
      $("#stream-copy").textContent="URL copiada";};};}

/* ---------- Hub ---------- */
const MEGA_TABS=[["video","Análise por vídeo"],["train","Treino por mapa"],
 ["tier","Tier list pessoal"],["meta","Meta atual"],["scrims","Scrims"],
 ["community","Comunidade"],["streamer","Modo streamer"]];
async function loadMegaData(){
  try{megaScrims=await api("/api/scrims");}catch{megaScrims=[];}
  try{megaCommunity=await api("/api/community");}catch{megaCommunity=[];}
  try{megaStrategies=await api("/api/strategies");}catch{megaStrategies=[];}}
async function renderMega(){const root=$("#mega-root");if(!root)return;
  const tabs=`<div class="chips mega-tabs">${MEGA_TABS.map(([k,l])=>
    `<button data-mega-tab="${k}" class="${megaTab===k?"on":""}">${l}</button>`).join("")}</div>`;
  let body="";
  if(megaTab==="video")body=videoHtml();
  else if(megaTab==="train")body=trainHtml();
  else if(megaTab==="tier"){body=await tierHtml();
    let matches=[];try{matches=await api("/api/matches");}catch{matches=megaStore("otc-matches",[]);}
    tierDataCache=tierData(matches);}
  else if(megaTab==="meta")body=metaHtml();
  else if(megaTab==="scrims")body=scrimsHtml();
  else if(megaTab==="community")body=communityHtml();
  else if(megaTab==="streamer")body=streamerHtml();
  root.innerHTML=`<div class="page-head"><p class="eyebrow">Ferramentas</p>
   <h2>Vídeo, treino, meta e comunidade</h2>
   <p class="page-sub">Análise por vídeo, treino por mapa, tier list pessoal, meta com fonte, scrims, comunidade com voto e overlay para stream.</p></div>
   ${tabs}${body}`;
  $$("[data-mega-tab]").forEach(b=>b.onclick=()=>{megaTab=b.dataset.megaTab;renderMega();});
  ({video:bindVideo,train:bindTrain,tier:bindTier,meta:bindMeta,
    scrims:bindScrims,community:bindCommunity,streamer:bindStreamer})[megaTab]?.();}
async function ensureMegaRendered(){
  if(!DATA.herois?.heroes?.length){setTimeout(ensureMegaRendered,250);return;}
  await loadMegaData();renderMega();}
setTimeout(checkScrimReminder,2500);
