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
/* Ferramentas respeitam o jogo selecionado: o que é só do Overwatch
   (treino por callout/high ground, meta oficial, comunidade de estratégias
   OW) some nos outros jogos; vídeo/scrims/tier/patches/streamer/comparador
   adaptam mapas, tipos e padrões ao jogo atual. */
const MEGA_GAMES={overwatch:"Overwatch",deadlock:"Deadlock",fortnite:"Fortnite",marvel:"Marvel Rivals",lol:"League of Legends",dbd:"Dead by Daylight",valorant:"Valorant",cs2:"Counter-Strike 2",r6:"Rainbow Six Siege"};
const megaGame=()=>{const g=window.OTCGames?.game||localStorage.getItem("otc-game")||"overwatch";
  return MEGA_GAMES[g]?g:"overwatch";};
const megaGameName=()=>MEGA_GAMES[megaGame()];
function megaMaps(db,g){
  if(g==="overwatch")return (typeof CATALOG!=="undefined"?CATALOG:[]).map(m=>m.name);
  const d=db?.[g]||{};
  if(g==="deadlock")return [d.mapa?.nome||"Cursed Apple"];
  if(g==="fortnite")return ["Barrier Bay / Baía da Barreira",
    ...(d.map?.named_locations||[]).map(x=>x.name_pt||x.name_en).filter(Boolean)];
  if(g==="marvel")return [...(d.mapas_core_6v6||[]),...(d.mapas_outros_arcade_evento_social||[])].map(x=>x.nome).filter(Boolean);
  return (d.mapas||[]).map(x=>x.nome).filter(Boolean);}
const MEGA_MOMENT_TYPES={
  overwatch:["morte","ult","erro","boa jogada","rotação","posicionamento","comunicação"],
  deadlock:["morte","team fight","urn","mid-boss","rotação","farm","posicionamento"],
  fortnite:["eliminação","morte","rotação","loot","build","posicionamento","endgame"],
  marvel:["morte","ult","team fight","flanco","posicionamento","comunicação"],
  lol:["morte","team fight","objetivo épico","gank","rotação","farm","posicionamento"],
  dbd:["gancho","resgate","gerador","chase","pallet","túnel","fuga"],valorant:["morte","execute","retake","ult","rotação","economia","posicionamento"],cs2:["morte","execute","retake","smoke/flash","rotação","economia","posicionamento"],r6:["morte","plant","defuse","breach","roam","retake","posicionamento"]};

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
    content+=`BT /F1 10 Tf 42 528 Td (Nexus Meridian - relatorio do Coach) Tj ET\n`;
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
  const g=megaGame(),maps=megaMaps(megaGamesDb,g);
  return `<section class="panel player-panel"><div class="panel-head">
  <h3>Análise por vídeo — ${esc(megaGameName())}</h3><span class="muted">O vídeo fica no seu aparelho; só os momentos salvam na conta</span></div>
  <div class="player-form"><input type="file" id="mv-file" accept="video/*" aria-label="Arquivo de vídeo da partida">
  <select id="mv-map" aria-label="Mapa">${maps.map(m=>`<option>${esc(m)}</option>`).join("")}</select></div>
  <video id="mv-player" controls playsinline style="width:100%;max-height:52vh;background:#000;border-radius:12px" ${megaVideo.url?`src="${megaVideo.url}"`:""}></video>
  <form id="mv-form" class="player-form">
   <select id="mv-type" aria-label="Tipo do momento">${(MEGA_MOMENT_TYPES[megaGame()]||MEGA_MOMENT_TYPES.overwatch).map(t=>`<option>${t}</option>`).join("")}</select>
   <input id="mv-note" placeholder="O que aconteceu neste momento" aria-label="Nota do momento">
   <button class="primary">Marcar momento no tempo atual</button></form>
  <div id="mv-list">${megaVideo.moments.map((mo,i)=>`<div class="player-match">
   ${mo.frame?`<img src="${mo.frame}" alt="" style="width:96px;border-radius:8px">`:""}
   <span><b>${fmtTime(mo.time)} · ${esc(mo.type)}</b><small>${esc(mo.note||"")} · ${esc(mo.map||"")}</small></span>
   <button data-mv-seek="${i}">Ir ao momento</button>
   <button data-mv-board="${i}">${megaGame()==="overwatch"?"Abrir mapa no Board":"Abrir mapas do jogo"}</button>
   <button data-mv-del="${i}">Excluir</button></div>`).join("")
   ||`<p class="muted">Nenhum momento marcado. Abra o vídeo da partida de ${esc(megaGameName())} e marque os momentos importantes.</p>`}</div>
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
    if(megaGame()==="overwatch")openBoard(CATALOG.find(m=>m.name===mo.map)||CATALOG[0]);
    else window.OTCGames?.pickGame(megaGame(),"maps");});
  $$("[data-mv-del]").forEach(b=>b.onclick=()=>{
    megaVideo.moments.splice(+b.dataset.mvDel,1);renderMega();});
  $("#mv-save").onclick=async()=>{
    try{await api("/api/videoAnalyses","POST",{name:megaVideo.name||"Análise de vídeo",
      game:megaGame(),map:$("#mv-map").value,moments:megaVideo.moments});
      $("#mv-msg").textContent="Análise salva na sua conta ✓";loadSavedVideos();}
    catch(err){$("#mv-msg").textContent=err.message;}};
  $("#mv-pdf").onclick=()=>coachPdf("Análise de vídeo — "+$("#mv-map").value,
    megaVideo.moments.map(mo=>`${fmtTime(mo.time)} · ${mo.type} · ${mo.note||""}`));
  loadSavedVideos();}
async function loadSavedVideos(){const el=$("#mv-saved");if(!el)return;
  try{const all=await api("/api/videoAnalyses");
    const list=all.filter(a=>(a.game||"overwatch")===megaGame());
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
  const sorted=megaScrims.filter(x=>(x.game||"overwatch")===megaGame())
    .sort((a,b)=>String(a.when).localeCompare(String(b.when)));
  return `<section class="panel player-panel"><div class="panel-head">
  <h3>Calendário de scrims — ${esc(megaGameName())}</h3><span class="muted">Salvo na sua conta, com lembrete na véspera</span></div>
  <form id="scrim-form" class="player-form">
   <input type="datetime-local" id="scrim-when" required aria-label="Data e hora">
   <input id="scrim-opp" placeholder="Adversário" aria-label="Adversário">
   <select id="scrim-map" aria-label="Mapa">${megaMaps(megaGamesDb,megaGame()).map(m=>`<option>${esc(m)}</option>`).join("")}</select>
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
    try{const saved=await api("/api/scrims","POST",{when:$("#scrim-when").value,game:megaGame(),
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
      "SUMMARY:Scrim "+(MEGA_GAMES[s.game||"overwatch"]||"")+" "+(s.opponent||"")+" - "+(s.map||""),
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
      esc(MEGA_GAMES[s.game||"overwatch"]||"")+" · "+esc(s.opponent||"Scrim")+" · "+esc(s.map||"")+" · "+new Date(s.when).toLocaleString()).join(" | ")}</span>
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
  const g=megaGame();
  const heroes=g==="overwatch"?DATA.herois.heroes.map(h=>({value:h.key,label:h.name}))
    :megaChars(megaGamesDb,g).map(c=>({value:c.name,label:c.name}));
  const slot=i=>`<select data-stream-slot="${i}" aria-label="Personagem ${i+1}">
    <option value="">—</option>${heroes.map(h=>`<option value="${esc(h.value)}">${esc(h.label)}</option>`).join("")}</select>`;
  return `<section class="panel player-panel"><div class="panel-head">
  <h3>Modo streamer — ${esc(megaGameName())}</h3><span class="muted">Overlay transparente para OBS (Browser Source)</span></div>
  <div class="player-form"><input id="stream-title" placeholder="Título do overlay" value="Composição" aria-label="Título">
  <select id="stream-game" aria-label="Jogo">${Object.entries(MEGA_GAMES).map(([k,v])=>`<option value="${v}" ${k===g?"selected":""}>${v}</option>`).join("")}</select><input id="stream-text" placeholder="Texto livre (comp, build, recado)" aria-label="Texto livre"><select id="stream-map" aria-label="Mapa">${megaMaps(megaGamesDb,g).map(m=>`<option>${esc(m)}</option>`).join("")}</select>
  ${[0,1,2,3,4].map(slot).join("")}
  <button id="stream-build" class="primary">Gerar URL do overlay</button></div>
  <div id="stream-result"></div>
  <p class="muted">No OBS: Fontes → + → Navegador → cole a URL, largura 900 e altura 220. O fundo é transparente e a URL é pública para quem tiver o link.</p></section>`;}
function bindStreamer(){
  $("#stream-build").onclick=()=>{
    const heroes=$$("[data-stream-slot]").map(s=>s.value).filter(Boolean);
    const isOw=megaGame()==="overwatch";
    const text=[$("#stream-text")?.value||"",isOw?"":heroes.join(" · ")].filter(Boolean).join(" — ");
    const params=new URLSearchParams({title:$("#stream-title").value||"Composição",
      map:$("#stream-map").value,game:$("#stream-game")?.value||"",text,heroes:isOw?heroes.join(","):""});
    const url=location.origin+"/overlay.html?"+params;
    $("#stream-result").innerHTML=`<div class="share-result"><div>
     <p><b>URL do overlay</b></p><input readonly value="${esc(url)}" aria-label="URL do overlay">
     <div class="player-form"><button id="stream-copy">Copiar URL</button>
     <a href="${esc(url)}" target="_blank" rel="noopener">Pré-visualizar</a></div></div></div>`;
    $("#stream-copy").onclick=async()=>{try{await navigator.clipboard.writeText(url);}catch{}
      $("#stream-copy").textContent="URL copiada";};};}



/* ---------- Multi-jogo: tier, patches e comparador ---------- */
let megaGamesDb=null,megaTierGame="deadlock",megaCompare=["overwatch|","deadlock|"];
/* Performance: usa o carregador por jogo (games.js) — baixa so o jogo da
   aba aberta, nunca os 1,5 MB de todos. Comparador pede todos (loadAll). */
async function megaDb(g){
 try{
  if(window.NexusData)megaGamesDb=g==="all"?await window.NexusData.loadAll()
   :await window.NexusData.loadGame(g||megaGame());
  else if(!megaGamesDb){const r=await fetch("/data/games.json?v="+(window.ASSET_V||""));megaGamesDb=r.ok?await r.json():{};}
 }catch{megaGamesDb=megaGamesDb||{};}
 return megaGamesDb;}
function megaChars(db,g){
 if(g==="overwatch")return (DATA.herois?.heroes||[]).map(h=>({name:h.name,tag:(typeof ROLE_PT!=="undefined"?ROLE_PT[h.role_official]:null)||h.role_official||"",summary:h.summary||h.description||"",raw:h}));
 const d=db?.[g]||{};let arr=[];
 if(g==="deadlock")arr=d.herois?.lista||[];
 else if(g==="fortnite")arr=[...(d.weapons?.guns||[]),...(d.weapons?.marvel_and_special||[]),...(d.weapons?.especiais_relatorio_drive||[])];
 else if(g==="marvel")arr=Object.values(d.herois_por_funcao||{}).flat();
 else if(g==="lol")arr=d.campeoes||[];else if(g==="dbd")arr=[...(d.killers||[]),...(d.survivors||[])];else if(g==="valorant")arr=d.agentes||[];else if(g==="cs2")arr=d.armas||[];else if(g==="r6")arr=d.operadores||[];
 return arr.map(x=>({name:x.nome||x.name||x.titulo||"",
  tag:x.funcao||x.funcao_pratica_pt_br||x.role||x.classe||x.tipo||x.tipo_valve_pt_br||x.tag||x.ammo||"",
  summary:x.resumo||x.descricao||x.summary||x.description||x.detail||"",raw:x})).filter(x=>x.name);}
async function tierMultiHtml(){
 const db=await megaDb(megaTierGame),chars=megaChars(db,megaTierGame);
 const saved=megaStore("otc-tierlist-multi",{}),mine=saved[megaTierGame]||{};
 return `<section class="panel player-panel"><div class="panel-head"><h3>Tier list dos outros jogos</h3>
 <span class="muted">Monte a sua S–D; salva neste navegador</span></div>
 <form id="tier-multi-form" class="player-form">
 <select id="tier-game" aria-label="Jogo">${Object.entries(MEGA_GAMES).filter(([k])=>megaGame()==="overwatch"?k!=="overwatch":true).map(([k,v])=>`<option value="${k}" ${k===megaTierGame?"selected":""}>${v}</option>`).join("")}</select>
 <select id="tier-char" aria-label="Personagem ou item">${chars.map(c=>`<option>${esc(c.name)}</option>`).join("")}</select>
 <select id="tier-rank" aria-label="Tier">${["S","A","B","C","D"].map(t=>`<option>${t}</option>`).join("")}</select>
 <button class="primary">Adicionar</button></form>
 ${["S","A","B","C","D"].map(t=>{const names=Object.keys(mine).filter(n=>mine[n]===t);
  return names.length?`<div class="tier-row tier-${t}"><b>${t}</b><div>${names.map(n=>`<span class="tier-hero"><span><b>${esc(n)}</b></span><button data-tier-multi-del="${esc(n)}" aria-label="Remover ${esc(n)}">×</button></span>`).join("")}</div></div>`:"";}).join("")
  ||`<p class="muted">Nenhum personagem classificado em ${esc(MEGA_GAMES[megaTierGame])} ainda.</p>`}</section>`;}
function bindTierMulti(){
 const g=$("#tier-game");if(g)g.onchange=()=>{megaTierGame=g.value;renderMega();};
 const f=$("#tier-multi-form");if(f)f.onsubmit=e=>{e.preventDefault();
  const saved=megaStore("otc-tierlist-multi",{});saved[megaTierGame]??={};
  saved[megaTierGame][$("#tier-char").value]=$("#tier-rank").value;
  megaSave("otc-tierlist-multi",saved);renderMega();};
 $$("[data-tier-multi-del]").forEach(b=>b.onclick=()=>{
  const saved=megaStore("otc-tierlist-multi",{});
  if(saved[megaTierGame])delete saved[megaTierGame][b.dataset.tierMultiDel];
  megaSave("otc-tierlist-multi",saved);renderMega();});}
const PATCH_KNOWN=[
 ["overwatch","Overwatch","Patch atual nos dados","2026-12-11"],
 ["marvel","Marvel Rivals","Season 11.5","2026-12-11"],
 ["fortnite","Fortnite","Infinite Season 1 · v44.00","2026-12-05"],
 ["lol","League of Legends","Patch 26.24",""],
 ["dbd","Dead by Daylight","Patch 10.3.2 · Bone Chill",""],
 ["deadlock","Deadlock","City Never Sleeps",""],["valorant","Valorant","Patch 13.11","2026-12-01"],["cs2","Counter-Strike 2","Premier Season Five","2026-07-08"],["r6","Rainbow Six Siege","Y11S4 Operation Vital Signal · patch Y11S4.1","2026-12-15"]];
function patchesHtml(){
 const g=megaGame();
 const events=megaStore("otc-patch-events",[]).filter(e=>(e.game||"overwatch")===g)
  .slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 return `<section class="panel player-panel"><div class="panel-head"><h3>Calendário de patches e eventos</h3>
 <span class="muted">Versões atuais conhecidas + suas datas; nada de data futura inventada</span></div>
 <div class="player-list">${PATCH_KNOWN.filter(([k])=>k===g).map(([,name,ver,date])=>`<div class="player-match">
  <span><b>${esc(name)} · ${esc(ver)}</b><small>${date?new Date(date+"T12:00:00").toLocaleDateString("pt-BR"):"data não registrada na fonte"}</small></span></div>`).join("")}</div>
 <form id="patch-form" class="player-form">
 <select id="patch-game" aria-label="Jogo">${Object.entries(MEGA_GAMES).map(([k,v])=>`<option value="${k}" ${k===g?"selected":""}>${v}</option>`).join("")}</select>
 <input id="patch-title" required placeholder="Patch ou evento" aria-label="Patch ou evento">
 <input id="patch-date" type="date" required aria-label="Data">
 <button class="primary">Adicionar ao calendário</button>
 <button type="button" id="patch-ics">Exportar .ics</button></form>
 <div class="player-list">${events.map((e,i)=>`<div class="player-match"><span>
  <b>${esc(e.title)}</b><small>${esc(MEGA_GAMES[e.game]||e.game)} · ${new Date(e.date+"T12:00:00").toLocaleDateString("pt-BR")}</small></span>
  <button data-patch-del="${i}">Excluir</button></div>`).join("")||`<p class="muted">Nenhuma data sua adicionada ainda.</p>`}</div></section>`;}
function bindPatches(){
 const f=$("#patch-form");if(f)f.onsubmit=e=>{e.preventDefault();
  const events=megaStore("otc-patch-events",[]);
  events.push({game:$("#patch-game").value,title:$("#patch-title").value.trim(),date:$("#patch-date").value});
  megaSave("otc-patch-events",events);renderMega();};
 $$("[data-patch-del]").forEach(b=>b.onclick=()=>{
  const all=megaStore("otc-patch-events",[]);
  const mine=all.filter(e=>(e.game||"overwatch")===megaGame())
    .slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const target=mine[+b.dataset.patchDel];
  megaSave("otc-patch-events",all.filter(e=>e!==target));renderMega();});
 const ics=$("#patch-ics");if(ics)ics.onclick=()=>{
  const events=megaStore("otc-patch-events",[]).filter(e=>(e.game||"overwatch")===megaGame());
  const body=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Nexus Meridian//Patches//PT-BR",
   ...events.flatMap((e,i)=>["BEGIN:VEVENT",`UID:patch-${i}-${e.date}@nexus-meridian`,
    `DTSTART;VALUE=DATE:${e.date.replaceAll("-","")}`,
    `SUMMARY:${(MEGA_GAMES[e.game]||e.game)} - ${e.title}`,"END:VEVENT"]),
   "END:VCALENDAR"].join("\r\n");
  download("nexus-meridian-patches.ics",new Blob([body],{type:"text/calendar"}));};}
function compareDetails(c){
 if(!c)return `<p class="muted">Escolha um personagem.</p>`;
 const rows=Object.entries(c.raw||{}).filter(([,v])=>["string","number"].includes(typeof v)&&String(v).length<220).slice(0,14);
 return `<h3>${esc(c.name)}</h3><p class="muted">${esc(c.tag||"")}</p>
 ${c.summary?`<p>${esc(String(c.summary).slice(0,500))}</p>`:""}
 <dl>${rows.map(([k,v])=>`<dt>${esc(k.replaceAll("_"," "))}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;}
async function compareHtml(){
 const db=await megaDb("all");
 const all=Object.keys(MEGA_GAMES).flatMap(g=>megaChars(db,g).map(c=>({g,...c})));
 const opts=sel=>all.map(c=>{const v=c.g+"|"+c.name;
  return `<option value="${esc(v)}" ${v===sel?"selected":""}>${esc(MEGA_GAMES[c.g])} · ${esc(c.name)}</option>`;}).join("");
 const pick=v=>{const [g,...rest]=String(v).split("|");return all.find(c=>c.g===g&&c.name===rest.join("|"));};
 if(!String(megaCompare[0]).startsWith(megaGame()+"|")){
   const first=all.find(c=>c.g===megaGame());if(first)megaCompare[0]=first.g+"|"+first.name;}
 if(!pick(megaCompare[0])&&all[0])megaCompare[0]=all[0].g+"|"+all[0].name;
 if(!pick(megaCompare[1])&&all[1])megaCompare[1]=all[1].g+"|"+all[1].name;
 return `<section class="panel player-panel"><div class="panel-head"><h3>Comparador de personagens</h3>
 <span class="muted">Lado a lado, só com dados registrados no site</span></div>
 <div class="player-form"><select id="cmp-a" aria-label="Primeiro personagem">${opts(megaCompare[0])}</select>
 <b>×</b><select id="cmp-b" aria-label="Segundo personagem">${opts(megaCompare[1])}</select></div>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px">
 <article class="panel">${compareDetails(pick(megaCompare[0]))}</article>
 <article class="panel">${compareDetails(pick(megaCompare[1]))}</article></div></section>`;}
function bindCompare(){
 const a=$("#cmp-a"),b=$("#cmp-b");
 if(a)a.onchange=()=>{megaCompare[0]=a.value;renderMega();};
 if(b)b.onchange=()=>{megaCompare[1]=b.value;renderMega();};}

/* ---------- Calculadora de dano/build, counters e notícias ---------- */
let megaCalc={char:"",item:"",hp:200,shield:0,dps:100,armor:0,extra:0},
    megaCounter="",megaNews=null,megaNewsAt=0;
const num=v=>{const n=parseFloat(String(v??"").replace(",","."));return isFinite(n)?n:0;};
const firstNum=s=>{const m=String(s??"").replace(/\./g,"").match(/-?\d+(?:,\d+)?/);return m?num(m[0]):0;};
function calcItems(db,g){const d=db?.[g]||{};
 if(g==="lol")return [...(Array.isArray(d.itens)?d.itens:[]),...(d.itens_componentes||[])];
 if(g==="deadlock")return d.itens_lista||[];
 if(g==="dbd")return [...(d.perks||[]),...(d.itens||[])];if(g==="valorant"||g==="cs2"||g==="r6")return d.armas||[];
 if(g==="fortnite")return megaChars(db,g).map(c=>c.raw);
 return [];}
async function calcHtml(){
 const db=await megaDb(),g=megaGame(),chars=megaChars(db,g),items=calcItems(db,g);
 if(!chars.some(c=>c.name===megaCalc.char))megaCalc.char=chars[0]?.name||"";
 const c=chars.find(x=>x.name===megaCalc.char),raw=c?.raw||{};
 const item=items.find(x=>(x.nome||x.name)===megaCalc.item);
 let lines=[];
 if(g==="fortnite"&&raw){
   const dmg=num(raw.damage_legendary)||firstNum(raw.damage_body_range);
   const rate=num(raw.fire_rate_per_s),hs=num(raw.headshot_multiplier)||1;
   const total=megaCalc.hp+megaCalc.shield;
   if(dmg&&rate)lines=[`Dano por tiro (corpo): ${dmg} · headshot: ${(dmg*hs).toFixed(0)} (×${hs})`,
     `DPS corpo: ${(dmg*rate).toFixed(0)} · DPS headshot: ${(dmg*hs*rate).toFixed(0)}`,
     `Alvo ${total} HP+escudo: ${Math.ceil(total/dmg)} tiros no corpo (${(Math.ceil(total/dmg)/rate).toFixed(2)}s) ou ${Math.ceil(total/(dmg*hs))} na cabeça`,
     `Carregador registrado: ${raw.magazine||"—"} · dano registrado: ${raw.damage_body_range||dmg}`];
   else lines=["Esta arma não tem dano/cadência registrados no site — sem número inventado."];
 }else if(g==="lol"&&raw){
   const vida=firstNum(String(raw.stats_base||"").split("Vida")[1]);
   const dano=firstNum(String(raw.stats_base||"").split("Dano")[1]);
   const red=100/(100+Math.max(0,megaCalc.armor));
   const eff=(dano+megaCalc.extra)*red;
   lines=[`Base registrada: ${raw.stats_base||"—"}`,
     `Dano físico por ataque com +${megaCalc.extra} de AD contra ${megaCalc.armor} de armadura: ${eff.toFixed(1)} (redução ${(100-red*100).toFixed(0)}%)`,
     `Ataques para derrubar ${megaCalc.hp} HP só no básico: ${eff?Math.ceil(megaCalc.hp/eff):"—"}`,
     item?`Item: ${item.nome} · ${item.ouro||""} de ouro · ${item.stats||""} · ${item.efeito||""}`:"Escolha um item para somar na build.",
     vida?`Vida base ${vida}: com ${megaCalc.armor} de armadura, HP efetivo físico ≈ ${(vida*(1+megaCalc.armor/100)).toFixed(0)}`:""];
 }else if(g==="deadlock"){
   const souls=items.filter(x=>megaCalc.item&&String(x.custo||"").includes(megaCalc.item));
   lines=[`Personagem: ${c?.name||"—"} · ${c?.tag||""}`,
     item?`Item: ${item.nome} · ${item.categoria||""} · ${item.custo||""}`:"Escolha um item da loja para ver custo/categoria.",
     `Almas para farmar (meta sua): ${megaCalc.extra} · a ${megaCalc.dps} almas/min ≈ ${megaCalc.dps?(megaCalc.extra/megaCalc.dps).toFixed(1):"—"} min`,
     `Tempo para derrubar ${megaCalc.hp} HP a ${megaCalc.dps} de DPS: ${megaCalc.dps?(megaCalc.hp/megaCalc.dps).toFixed(2):"—"}s (sem resistências)`];
 }else if(g==="valorant"||g==="cs2"||g==="r6"){
   const w=item||raw;const dmg=firstNum(w.dano_corpo||w.dano||w.damage);
   const hs=firstNum(w.dano_cabeca||w.headshot);
   const price=w.preco||"—";
   lines=[`${w.nome||w.name||c?.name||"—"} · ${w.categoria||""} · preço ${price}`,
     dmg?`Dano registrado: ${w.dano||dmg}${hs?(" · cabeça "+hs):""}`:"Dano não registrado para esta arma no site — sem número inventado.",
     dmg?`Tiros no corpo para ${megaCalc.hp} HP: ${Math.ceil(megaCalc.hp/dmg)}${hs?(" · na cabeça: "+Math.ceil(megaCalc.hp/hs)):""} (antes de colete/escudo e queda de dano)`:"",
     g==="valorant"?"Economia: full buy típico com rifle + escudo pesado + utilitários; guarde créditos para o próximo round se o time estiver quebrado.":g==="r6"?"Sem economia de compra: o recurso é o gadget — conte utilitários antes de executar o plant/defuse.":"Economia: some arma + colete/capacete + kit (CT) + granadas antes de forçar; eco guarda para o full buy."];
 }else if(g==="dbd"){
   const speed=firstNum(raw.velocidade);
   lines=[`${c?.name||"—"} · ${raw.poder?("poder "+raw.poder+" · "):""}${raw.velocidade||""}${raw.terror?(" · terror "+raw.terror):""}`,
     item?`Perk/item: ${item.nome}${item.lado?(" · "+item.lado):""}${item.descricao_en?(" — "+String(item.descricao_en).slice(0,180)):""}`:"Escolha uma perk/item.",
     `Gerador (90 cargas): ${Math.max(1,megaCalc.extra||1)} sobrevivente(s) ≈ ${(90/Math.max(1,megaCalc.extra||1)).toFixed(0)}s sem bônus de perk/item`,
     speed?`Atravessar 32 m (raio de terror comum) a ${speed} m/s ≈ ${(32/speed).toFixed(1)}s`:""];
 }else{ // overwatch / marvel
   const pool=raw.health?.total||firstNum(raw.vida||raw.health);
   const p=raw.parameters||{};
   lines=[`${c?.name||"—"} · ${c?.tag||""}${pool?(" · pool "+pool):""}`,
     Object.keys(p).length?`Parâmetros do Coach: ${Object.entries(p).map(([k,v])=>k+" "+v).join(" · ")}`:"",
     `Tempo para derrubar ${megaCalc.hp} HP a ${megaCalc.dps} de DPS: ${megaCalc.dps?(megaCalc.hp/megaCalc.dps).toFixed(2):"—"}s`,
     pool?`Sobrevive a ${megaCalc.dps} de DPS por ≈ ${megaCalc.dps?(pool/megaCalc.dps).toFixed(2):"—"}s (sem cura/armadura detalhada)`:"Pool não registrado para este personagem no site."];
 }
 return `<section class="panel player-panel"><div class="panel-head"><h3>Calculadora de dano e build — ${esc(megaGameName())}</h3>
 <span class="muted">Só números registrados no site + suas entradas; fórmula mostrada, nada inventado</span></div>
 <form id="calc-form" class="player-form">
 <select id="calc-char" aria-label="Personagem ou arma">${chars.map(x=>`<option ${x.name===megaCalc.char?"selected":""}>${esc(x.name)}</option>`).join("")}</select>
 ${items.length?`<select id="calc-item" aria-label="Item ou perk"><option value="">Item/perk (opcional)</option>${items.map(x=>{const n=x.nome||x.name;return `<option ${n===megaCalc.item?"selected":""}>${esc(n)}</option>`;}).join("")}</select>`:""}
 <label>HP alvo <input id="calc-hp" type="number" min="1" value="${megaCalc.hp}"></label>
 <label>Escudo <input id="calc-shield" type="number" min="0" value="${megaCalc.shield}"></label>
 <label>DPS / almas-min <input id="calc-dps" type="number" min="0" value="${megaCalc.dps}"></label>
 <label>Armadura alvo <input id="calc-armor" type="number" min="0" value="${megaCalc.armor}"></label>
 <label>Extra (AD/almas/sobreviventes) <input id="calc-extra" type="number" min="0" value="${megaCalc.extra}"></label>
 <button class="primary">Calcular</button></form>
 <div class="player-list">${lines.filter(Boolean).map(l=>`<div class="player-match"><span>${esc(l)}</span></div>`).join("")}</div></section>`;}
function bindCalc(){const f=$("#calc-form");if(!f)return;
 f.onsubmit=e=>{e.preventDefault();
  megaCalc={char:$("#calc-char").value,item:$("#calc-item")?.value||"",
   hp:num($("#calc-hp").value)||200,shield:num($("#calc-shield").value),
   dps:num($("#calc-dps").value),armor:num($("#calc-armor").value),extra:num($("#calc-extra").value)};
  renderMega();};}
const COUNTER_RULES=[
 [/v(oa|oo|oador|oando)|fly|aéreo|aereo/i,"voo/mobilidade aérea","hitscan, alcance e controle de altura"],
 [/escudo|shield|barreira/i,"escudo/barreira","dano sustentado, flanco e quebra de escudo"],
 [/cura|heal|suporte|strategist|estrategista/i,"cura/suporte","foco no suporte, anti-cura e burst"],
 [/sniper|alcance|longo|poke/i,"longo alcance","mergulho, mobilidade e cobertura"],
 [/corpo a corpo|melee|brawler|lutador|tank|vanguarda/i,"linha de frente","kite, controle de grupo e dano percentual"],
 [/invis|stealth|flanco|assass/i,"flanco/furtivo","visão, agrupamento e controle"],
 [/torre|turret|armadilha|trap/i,"torre/armadilha","destruir de longe e rotas alternativas"]];
async function countersHtml(){
 const db=await megaDb(),g=megaGame(),chars=megaChars(db,g);
 if(!chars.some(c=>c.name===megaCounter))megaCounter=chars[0]?.name||"";
 const enemy=chars.find(c=>c.name===megaCounter);
 const text=(enemy?.tag+" "+enemy?.summary+" "+JSON.stringify(enemy?.raw||{}).slice(0,800)).toLowerCase();
 const traits=COUNTER_RULES.filter(([re])=>re.test(text));
 const scored=chars.filter(c=>c.name!==megaCounter).map(c=>{
   const t=(c.tag+" "+c.summary).toLowerCase();let score=0;const why=[];
   const p=c.raw?.parameters||{},ep=enemy?.raw?.parameters||{};
   if(p.damage&&ep.survivability&&p.damage>=ep.survivability){score+=2;why.push("dano alto contra a sobrevivência dele");}
   if(p.mobility&&ep.range&&p.mobility>=4){score+=2;why.push("mobilidade para fechar distância");}
   if(p.range&&ep.mobility&&p.range>=4){score+=1;why.push("alcance para punir aproximação");}
   if(p.utility>=4){score+=1;why.push("utilidade/controle");}
   for(const[,trait,answer] of traits)
     if(answer.split(/,| e /).some(w=>w.trim().length>4&&t.includes(w.trim().split(" ")[0]))){score+=2;why.push("responde a "+trait);}
   if(/tank|vanguarda/i.test(enemy?.tag||"")&&/damage|dano|duelist|duelista/i.test(c.tag)){score+=1;why.push("função de dano contra linha de frente");}
   return {c,score,why};}).sort((a,b)=>b.score-a.score).slice(0,8);
 return `<section class="panel player-panel"><div class="panel-head"><h3>Counters — ${esc(megaGameName())}</h3>
 <span class="muted">Estimativa do Coach a partir dos dados registrados (função, parâmetros e traços); tendência, não garantia</span></div>
 <form id="counter-form" class="player-form">
 <select id="counter-enemy" aria-label="Personagem inimigo">${chars.map(x=>`<option ${x.name===megaCounter?"selected":""}>${esc(x.name)}</option>`).join("")}</select>
 <button class="primary">Ver counters</button></form>
 <p><b>${esc(enemy?.name||"")}</b> · ${esc(enemy?.tag||"")}${traits.length?` — traços detectados: ${traits.map(t=>t[1]).join(", ")}. Resposta geral: ${traits.map(t=>t[2]).join("; ")}.`:""}</p>
 <div class="player-list">${scored.map(({c,score,why})=>`<div class="player-match"><span><b>${esc(c.name)}</b> · ${esc(c.tag||"")}<small>${why.length?esc(why.join(" · ")):"opção sólida pelo perfil registrado"}</small></span><b>${score}</b></div>`).join("")||`<p class="muted">Sem personagens suficientes registrados.</p>`}</div></section>`;}
function bindCounters(){const f=$("#counter-form");if(f)f.onsubmit=e=>{e.preventDefault();
 megaCounter=$("#counter-enemy").value;renderMega();};}
async function loadNews(force){
 if(megaNews&&!force&&Date.now()-megaNewsAt<10*60*1000)return megaNews;
 try{const r=await fetch("/api/v1/updates");megaNews=r.ok?await r.json():null;}
 catch{megaNews=null;}
 megaNewsAt=Date.now();return megaNews;}
async function newsHtml(){
 const data=await loadNews(false),g=megaGame();
 if(!data)return `<section class="panel player-panel"><h3>Notícias e patches</h3>
  <p class="muted">Não consegui consultar as fontes agora. Tente de novo em instantes.</p>
  <button id="news-reload" class="primary">Tentar de novo</button></section>`;
 const order=[g,...Object.keys(MEGA_GAMES).filter(k=>k!==g)];
 return `<section class="panel player-panel"><div class="panel-head"><h3>Notícias e patches oficiais</h3>
 <span class="muted">Verificação automática nas fontes oficiais · última checagem ${new Date(data.checkedAt).toLocaleString("pt-BR")}</span></div>
 ${data.alert?`<p class="patch-alert"><b>⚠ Saiu atualização nova</b> depois dos dados do site (${data.alerts.map(a=>esc(MEGA_GAMES[a.game])+" ×"+a.count).join(", ")}). Ela entra nos dados na próxima atualização do Nexus Meridian.</p>`:`<p class="muted">Nenhuma novidade posterior aos dados do site até a última checagem. Quando um jogo lançar atualização, o alerta aparece aqui e no topo do site.</p>`}
 ${order.map(k=>{const info=data.games?.[k];if(!info)return "";
  return `<h4>${esc(MEGA_GAMES[k])} <small class="muted">dados do site: ${esc(info.baseline.label)} · ${info.baseline.date}</small></h4>
  ${info.error?`<p class="muted">Fonte indisponível agora (${esc(info.error)}).</p>`:""}
  <div class="player-list">${info.items.map(i=>`<div class="player-match"><span><a href="${esc(i.url)}" target="_blank" rel="noopener"><b>${esc(i.title)}</b></a><small>${i.date} · ${esc(i.source)}${i.date>info.baseline.date?" · NOVO":""}</small></span></div>`).join("")||`<p class="muted">Sem itens retornados pela fonte.</p>`}</div>`;}).join("")}
 <button id="news-reload">Recarregar</button></section>`;}
function bindNews(){const b=$("#news-reload");if(b)b.onclick=async()=>{await loadNews(true);renderMega();};}
async function checkUpdateBanner(){
 const data=await loadNews(false);if(!data?.alert)return;
 const key="otc-updates-seen",stamp=data.alerts.map(a=>a.game+":"+(a.latest?.date||"")+(a.latest?.title||"")).join("|");
 if(localStorage.getItem(key)===stamp)return;
 const bar=document.createElement("aside");bar.className="nexus-update-banner";bar.setAttribute("role","status");bar.setAttribute("aria-live","polite");
 bar.innerHTML=`<div class="nub-rune" aria-hidden="true"><span>◆</span></div>
  <div class="nub-body"><p class="nub-eyebrow">SINAL DO MERIDIANO · ATUALIZAÇÃO DETECTADA</p>
  <h3 class="nub-title">Um universo se moveu, Senhor</h3>
  <ul class="nub-list">${data.alerts.map(a=>`<li><b>${esc(MEGA_GAMES[a.game])}</b><span>${esc(a.latest?.title||"Nova atualização")}</span>${a.latest?.url?`<a href="${esc(a.latest.url)}" target="_blank" rel="noopener">fonte oficial ↗</a>`:""}</li>`).join("")}</ul>
  <p class="nub-note">Os dados novos entram no Nexus na próxima atualização do site.</p>
  <div class="nub-actions"><button type="button" id="upd-open" class="nub-primary">Ver notícias</button>
  <button type="button" id="upd-later" class="nub-ghost">Depois</button></div></div>
  <button type="button" id="upd-close" class="nub-close" aria-label="Fechar aviso">×</button>`;
 document.body.prepend(bar);
 const dismiss=()=>{localStorage.setItem(key,stamp);bar.classList.add("nub-out");setTimeout(()=>bar.remove(),320);};
 bar.querySelector("#upd-close").onclick=dismiss;
 bar.querySelector("#upd-later").onclick=dismiss;
 bar.querySelector("#upd-open").onclick=()=>{dismiss();
  megaTab="news";document.querySelector('[data-view="mega"]')?.click();};}
setTimeout(checkUpdateBanner,3500);

/* ---------- Hub ---------- */
const MEGA_TABS=[["video","Análise por vídeo"],["train","Treino por mapa"],
 ["tier","Tier list"],["meta","Meta atual"],["calc","Calculadora"],["counters","Counters"],
 ["news","Notícias"],["scrims","Scrims"],
 ["patches","Patches"],["community","Comunidade"],["streamer","Modo streamer"],["compare","Comparador"]];
const MEGA_OW_ONLY=new Set(["train","meta","community"]);
let megaTierGameFor=null;
async function loadMegaData(){
  try{megaScrims=await api("/api/scrims");}catch{megaScrims=[];}
  try{megaCommunity=await api("/api/community");}catch{megaCommunity=[];}
  try{megaStrategies=await api("/api/strategies");}catch{megaStrategies=[];}}
async function renderMega(){const root=$("#mega-root");if(!root)return;
  const g=megaGame(),isOw=g==="overwatch";
  if(!isOw&&MEGA_OW_ONLY.has(megaTab))megaTab="video";
  if(megaTierGameFor!==g){megaTierGameFor=g;if(!isOw)megaTierGame=g;}
  const visibleTabs=MEGA_TABS.filter(([k])=>isOw||!MEGA_OW_ONLY.has(k));
  const tabs=`<div class="chips mega-tabs">${visibleTabs.map(([k,l])=>
    `<button data-mega-tab="${k}" class="${megaTab===k?"on":""}">${l}</button>`).join("")}</div>`;
  let body="";
  if(megaTab==="video")body=videoHtml();
  else if(megaTab==="train")body=trainHtml();
  else if(megaTab==="tier"){
    if(isOw){body=await tierHtml()+await tierMultiHtml();
      let matches=[];try{matches=await api("/api/matches");}catch{matches=megaStore("otc-matches",[]);}
      tierDataCache=tierData(matches);}
    else body=await tierMultiHtml();}
  else if(megaTab==="meta")body=metaHtml();
  else if(megaTab==="scrims")body=scrimsHtml();
  else if(megaTab==="calc")body=await calcHtml();
  else if(megaTab==="counters")body=await countersHtml();
  else if(megaTab==="news")body=await newsHtml();
  else if(megaTab==="patches")body=patchesHtml();
  else if(megaTab==="compare")body=await compareHtml();
  else if(megaTab==="community")body=communityHtml();
  else if(megaTab==="streamer")body=streamerHtml();
  root.innerHTML=`<div class="page-head"><p class="eyebrow">Ferramentas · ${esc(megaGameName())}</p>
   <h2>Ferramentas de ${esc(megaGameName())}</h2>
   <p class="page-sub">Busca global no topo (Ctrl K), análise de vídeo, tier list, scrims, patches, overlay para stream e comparador — adaptados a ${esc(megaGameName())}.${isOw?"":" Treino por callout/high ground, meta oficial e comunidade de estratégias são exclusivos do Overwatch e ficam ocultos aqui."}</p></div>
   ${tabs}${body}`;
  $$("[data-mega-tab]").forEach(b=>b.onclick=()=>{megaTab=b.dataset.megaTab;renderMega();});
  ({video:bindVideo,train:bindTrain,tier:()=>{bindTier();bindTierMulti();},meta:bindMeta,
    scrims:bindScrims,community:bindCommunity,streamer:bindStreamer,patches:bindPatches,compare:bindCompare,
    calc:bindCalc,counters:bindCounters,news:bindNews})[megaTab]?.();}
async function ensureMegaRendered(){
  if(!DATA.herois?.heroes?.length){setTimeout(ensureMegaRendered,250);return;}
  await loadMegaData();renderMega();}
setTimeout(checkScrimReminder,2500);
