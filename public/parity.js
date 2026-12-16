// ===== PARIDADE COMPLETA com o mostruário (carregado depois de app.js/modules.js) =====
(function(){
"use strict";
let GAL={}; fetch(vUrl("/data/galerias.json")).then(r=>r.json()).then(g=>GAL=g).catch(()=>{});
const SB_CONTROL=["Busan","Ilios","Lijiang Tower","Nepal","Oasis"];
let cropMode=false;
// --- Versões Low + galeria por seção + recorte real de submapa ---
const _openBoard=openBoard;
openBoard=function(m,state){cropMode=false;_openBoard(m,state);
 const views=viewsOf(m).slice();
 if(m.kind==="sb")views.push(["Low",vUrl(`/maps/${m.slug}-low.webp`)]);
 (GAL[m.name]||[]).forEach((src,i)=>views.push([`Seção ${i+1}`,vUrl(src)]));
 if(views.length>viewsOf(m).length){
  $("#view-switch").innerHTML=views.map(([n],i)=>`<button data-i="${i}" class="${i===0?"on":""}">${n}</button>`).join("");
  $$("#view-switch button").forEach(b=>b.onclick=()=>{$$("#view-switch button").forEach(x=>x.classList.toggle("on",x===b));
   cropMode=false;setMapImg(views[+b.dataset.i][1]);renderOverlay();});}
 if(SB_CONTROL.includes(m.name)){ // recorte real Mapa 1/2/3
  $$("#submap-switch button").forEach(b=>b.onclick=()=>setSubmapCrop(+b.dataset.i));
  const all=document.createElement("button");all.textContent="Mapa completo";
  all.onclick=()=>{cropMode=false;$$("#submap-switch button").forEach(x=>x.classList.remove("on"));all.classList.add("on");
   setMapImg(viewsOf(m)[0][1]);renderOverlay();};
  $("#submap-switch").appendChild(all); setSubmapCrop(0);}
};
function setSubmapCrop(i){submap=i;cropMode=true;
 $$("#submap-switch button").forEach((b,j)=>b.classList.toggle("on",j===i));
 const img=$("#map-img");img.src=vUrl(`/maps/${cur.slug}-sub${i+1}.webp`);
 img.onload=()=>{zoom=1;applyZoom();panX=0;panY=0;clampPan();applyTransform();renderOverlay();renderPins();};}
const _applyZoom=applyZoom;
applyZoom=function(){_applyZoom();if(cropMode){const sc=$("#stage-scroll");
 $("#stage").style.width=sc.clientWidth+"px";clampPan();applyTransform();}};
const _renderOverlay=renderOverlay;
renderOverlay=function(){_renderOverlay();applyLayerStyles();
 if(cropMode&&cur){const H=1000*stageAR();$("#overlay").setAttribute("viewBox",`${submap*1000/3} 0 ${1000/3} ${H}`);}};
const _renderPins=renderPins;
renderPins=function(){_renderPins();if(!cropMode)return;
 $$("#pins > *").forEach((el,i)=>{const p=pins[i];if(!p)return;
  const inside=p.x>=submap/3&&p.x<(submap+1)/3;el.style.display=inside?"":"none";
  if(inside)el.style.left=((p.x*3-submap)*100)+"%";});};
// --- 25 camadas: opacidade, ordem, bloqueio, customizadas ---
const L25=[["hg","High grounds"],["kits","Kits médicos"],["kits_grandes","Kits grandes"],["spawns","Spawns"],
["spawns_ataque","Spawn ataque"],["spawns_defesa","Spawn defesa"],["objectives","Objetivos"],
["checkpoints","Checkpoints"],["callouts","Callouts"],["callout_nomes","Nomes dos callouts"],
["routes","Rotas"],["cover","Coberturas"],["entries","→ Entradas"],["saidas","← Saídas"],
["pins_ally","Pins aliados"],["pins_enemy","Pins inimigos"],["drawings","Desenhos"],
["coach","Marcadores do Coach"],["grid","Grade"],["guides","Guias"],["rulers","Réguas"],
["hg_areas","Áreas de high ground"],["ult","Marcadores de ult"],["custom","Camadas personalizadas"],
["labels","Rótulos"]];
let layerCfg=storedJson("otc-layers",{},v=>v&&typeof v==="object"&&!Array.isArray(v));
L25.forEach(([id],i)=>{const saved=layerCfg[id]&&typeof layerCfg[id]==="object"?layerCfg[id]:{};
 layerCfg[id]=Object.assign({on:null,op:1,ord:i,lock:false},saved);
 if(!Number.isFinite(layerCfg[id].op))layerCfg[id].op=1;
 if(!Number.isFinite(layerCfg[id].ord))layerCfg[id].ord=i;});
const saveCfg=()=>localStorage.setItem("otc-layers",JSON.stringify(layerCfg));
let customLayers=storedJson("otc-custom",[],Array.isArray)
 .filter(c=>c&&typeof c==="object"&&Array.isArray(c.points));
function applyLayerStyles(){const ov=$("#overlay");if(!ov)return;
 const set=(sel,id)=>$$(sel).forEach(el=>{el.style.opacity=layerCfg[id].op;
  el.style.pointerEvents=layerCfg[id].lock?"none":"";el.style.zIndex=layerCfg[id].ord;});
 set("#overlay polygon","hg_areas");set("#overlay polyline","routes");
 $$("#pins > *").forEach((el,i)=>{const id=pins[i]?.team==="enemy"?"pins_enemy":"pins_ally";
  el.style.opacity=layerCfg[id].op;el.style.pointerEvents=layerCfg[id].lock?"none":"";});
 // custom points
 $$(".custom-pt").forEach(e=>e.remove());
 if(layerCfg.custom.on!==false)customLayers.filter(c=>c.map===cur?.name).forEach(c=>c.points.forEach(p=>{
  const d=document.createElement("div");d.className="custom-pt";d.innerHTML=ic("pin");
  d.title=c.name;d.style.cssText=`position:absolute;left:${p.x*100}%;top:${p.y*100}%;color:${c.color};transform:translate(-50%,-50%);opacity:${layerCfg.custom.op};pointer-events:none;font-size:18px;text-shadow:0 0 4px #000`;
  $("#pins").appendChild(d);}));}
let l25Open=false;
function layersPanel(){if($("#l25"))return;const host=$("#hub-body");if(!host||!$("#lay-tudo"))return;
 const div=document.createElement("div");div.id="l25";
 const custom=customLayers.filter(c=>c.map===cur?.name);
 div.innerHTML=`<details class="l25-details" ${l25Open?"open":""}>
  <summary><span class="l25-sum-ic">${ic("layers")}</span>
   <span class="l25-sum-tx"><b>Camadas avançadas</b><small>25 camadas · opacidade, ordem e bloqueio</small></span>
   <span class="l25-chev">${ic("chev")}</span></summary>
  <div class="l25-body">
  ${[...L25].sort((a,b)=>layerCfg[a[0]].ord-layerCfg[b[0]].ord).map(([id,n])=>`<div class="l25-row ${layerCfg[id].lock?"locked":""}">
   <div class="l25-top"><span class="l25-name" title="${esc(n)}">${esc(n)}</span>
    <span class="l25-val" data-opval="${id}">${Math.round(layerCfg[id].op*100)}%</span>
    <button class="l25-btn" data-up="${id}" title="Subir ordem de ${esc(n)}" aria-label="Subir ordem de ${esc(n)}">${ic("up")}</button>
    <button class="l25-btn ${layerCfg[id].lock?"on":""}" data-lock="${id}" aria-pressed="${!!layerCfg[id].lock}"
     title="${layerCfg[id].lock?"Desbloquear":"Bloquear"} ${esc(n)}" aria-label="${layerCfg[id].lock?"Desbloquear":"Bloquear"} ${esc(n)}">${ic(layerCfg[id].lock?"lock":"unlock")}</button>
   </div>
   <label class="l25-slider"><span class="sr-only">Opacidade de ${esc(n)}</span>
    <input type="range" min="10" max="100" step="5" value="${layerCfg[id].op*100}" data-op="${id}"
     aria-label="Opacidade de ${esc(n)}"></label>
  </div>`).join("")}
  <div class="cl-card">
   <h4>Camada personalizada</h4>
   <label class="cl-field"><span>Nome da camada</span>
    <input id="cl-name" placeholder="Ex.: meus ângulos" autocomplete="off"></label>
   <div class="cl-actions">
    <label class="cl-color"><span>Cor</span><input type="color" id="cl-color" value="#f5a623" aria-label="Cor da camada personalizada"></label>
    <button id="cl-add" class="primary">Criar e marcar no mapa</button>
   </div>
   <p class="muted cl-hint">Criar ativa o modo marcar: clique no mapa para adicionar pontos. Esc sai.</p>
   ${custom.length?`<div class="cl-list">${custom.map(c=>`<div class="cl-row">
     <span class="cl-dot" style="background:${c.color}"></span>
     <span class="cl-name" title="${esc(c.name)}">${esc(c.name)}</span>
     <span class="layer-count">${c.points.length}</span>
     <button class="l25-btn danger" data-cldel="${c.id}" title="Excluir camada ${esc(c.name)}"
      aria-label="Excluir camada ${esc(c.name)}">${ic("trash")}</button></div>`).join("")}</div>`
    :`<p class="muted cl-empty">Nenhuma camada personalizada neste mapa ainda.</p>`}
  </div>
  </div></details>`;
 host.appendChild(div);
 const det=div.querySelector(".l25-details");
 det.addEventListener("toggle",()=>{l25Open=det.open;});
 $$("[data-op]").forEach(r=>r.oninput=()=>{layerCfg[r.dataset.op].op=r.value/100;saveCfg();applyLayerStyles();
  const v=$(`[data-opval="${r.dataset.op}"]`);if(v)v.textContent=r.value+"%";});
 $$("[data-lock]").forEach(b=>b.onclick=()=>{const id=b.dataset.lock;layerCfg[id].lock=!layerCfg[id].lock;saveCfg();applyLayerStyles();
  b.innerHTML=ic(layerCfg[id].lock?"lock":"unlock");b.classList.toggle("on",layerCfg[id].lock);
  b.setAttribute("aria-pressed",String(layerCfg[id].lock));
  b.closest(".l25-row")?.classList.toggle("locked",layerCfg[id].lock);});
 $$("[data-up]").forEach(b=>b.onclick=()=>{layerCfg[b.dataset.up].ord-=1.5;saveCfg();l25Open=true;$("#l25").remove();layersPanel();applyLayerStyles();});
 $$("[data-cldel]").forEach(b=>b.onclick=()=>{customLayers=customLayers.filter(c=>c.id!==b.dataset.cldel);
  localStorage.setItem("otc-custom",JSON.stringify(customLayers));l25Open=true;$("#l25").remove();layersPanel();applyLayerStyles();});
 $("#cl-add").onclick=()=>{const c={id:Date.now()+"",name:$("#cl-name").value||"Minha camada",
  color:$("#cl-color").value,map:cur.name,points:[]};customLayers.push(c);
  localStorage.setItem("otc-custom",JSON.stringify(customLayers));
  window.__markCustom=c;alert("Clique no mapa para marcar pontos (Esc para sair).");};}
new MutationObserver(()=>layersPanel()).observe(document.body,{childList:true,subtree:true});
document.addEventListener("keydown",e=>{if(e.key==="Escape")window.__markCustom=null;});
document.addEventListener("click",e=>{const c=window.__markCustom;if(!c)return;
 const st=$("#stage");if(!st.contains(e.target))return;const r=st.getBoundingClientRect();
 let x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 if(cropMode)x=(submap+x)/3;
 c.points.push({x,y});localStorage.setItem("otc-custom",JSON.stringify(customLayers));applyLayerStyles();},true);
// --- Academia: conteúdo real por aula + exercício no mapa com correção ---
const _openLesson=openLesson;
openLesson=function(id){const l=academyLessons().find(x=>x.id===id);if(!l)return _openLesson(id);
 const hg=(DATA.hg.mapas[l.map]?.high_grounds||[]).filter(h=>h.x!=null);
 const co=(DATA.callouts[l.map]?.pontos||[]).filter(p=>p.tipo==="callout");
 const kits=(DATA.pontos[l.map]?.pontos||[]).filter(p=>p.tipo.startsWith("kit"));
 const target=hg[0]||kits[0];
 $("#lesson-detail").innerHTML=`<div class="panel"><h2>${esc(l.title)}</h2>
 <p class="muted">${l.level} · mapa da aula: ${l.map} · ${hg.length} high grounds, ${co.length} callouts, ${kits.length} kits mapeados</p>
 <h3>Objetivo</h3><p>${esc(l.objective)}</p><h3>Explicação</h3><p>${esc(l.explanation)}</p>
 <h3>Como aplicar em ${l.map}</h3><ul>
 <li>High grounds reais: ${hg.slice(0,5).map(h=>esc(h.nome)).join(", ")||"a mapear (Scanner)"}.</li>
 <li>Callouts para comunicar: ${co.slice(0,6).map(c=>esc(c.rotulo)).join(", ")||"—"}.</li>
 <li>Kits de recuo: ${kits.length} mapeado(s) — saiba o mais próximo antes de avançar.</li>
 <li>Regra da aula: ${esc(l.quiz.why)}</li></ul>
 <h3>Exemplo guiado</h3><p>${esc(l.example)}</p>
 <button id="lesson-map" class="primary">Abrir ${l.map} no Board (camadas da aula ligadas)</button>
 <h3>Exercício no mapa</h3><p>${target?`Clique no Board onde fica <b>${esc(target.nome||target.rotulo||"o ponto forte")}</b> (${target.nome?"high ground":"kit"}). Correção por distância, com tolerância.`:"Sem ponto mapeado neste mapa — faça o quiz abaixo."}</p>
 ${target?'<button id="lesson-ex" class="primary">Fazer exercício no mapa</button>':""}
 <h3>Quiz</h3><p>${esc(l.quiz.q)}</p>
 ${l.quiz.options.map((o,i)=>`<button class="quiz-opt" data-opt="${i}">${esc(o)}</button>`).join("")}
 <p id="quiz-feedback"></p></div>`;
 $("#lesson-map").onclick=()=>{openBoard(CATALOG.find(m=>m.name===l.map));toggleLayer("hg",true);toggleLayer("callouts",true);toggleLayer("kits",true);};
 const ex=$("#lesson-ex");if(ex)ex.onclick=()=>{openBoard(CATALOG.find(m=>m.name===l.map));
  toggleLayer("hg",true);window.__lessonTarget={l,target};
  alert(`Clique onde fica: ${target.nome||target.rotulo}`);};
 $$("[data-opt]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.opt,right=i===l.quiz.right;
  b.classList.add(right?"right":"wrong");academyProgress.attempts[l.id]=(academyProgress.attempts[l.id]||0)+1;
  if(right)academyProgress.done[l.id]=true;await api("/api/academy","PUT",academyProgress);
  $("#quiz-feedback").innerHTML=(right?"✓ Correto. ":"✗ Não foi dessa vez. ")+esc(l.quiz.why);});
 $("#lesson-detail")?.scrollIntoView?.({behavior:"smooth"});};
document.addEventListener("click",async e=>{const lt=window.__lessonTarget;if(!lt)return;
 const st=$("#stage");if(!st.contains(e.target))return;const r=st.getBoundingClientRect();
 let x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(cropMode)x=(submap+x)/3;
 const d=Math.hypot(x-lt.target.x,y-lt.target.y);window.__lessonTarget=null;
 const ok=d<.08;if(ok){academyProgress.done[lt.l.id]=true;await api("/api/academy","PUT",academyProgress);}
 alert(ok?`✓ Acertou! Distância ${(d*100).toFixed(1)}% do mapa. Aula concluída.`
  :`✗ Errou por ${(d*100).toFixed(1)}% do mapa. Ligue ▲ High grounds e tente de novo na aula.`);},true);
// --- Coach: 8 perguntas, modos com profundidade, análise de composição ---
const _renderHubBody=renderHubBody;
renderHubBody=function(){_renderHubBody();const q=$("#coach-q");
 if(q&&!q.dataset.p8){q.dataset.p8=1;
  q.insertAdjacentHTML("beforeend",`<option value="comp">Minha composição funciona neste mapa?</option>
  <option value="retake">Como fazer o retake?</option>
  <option value="primeira">Quem morre primeiro na nossa formação?</option>`);}};
const _runCoach=runCoach;
runCoach=function(){const mode=$("#coach-mode")?.value||"",q=$("#coach-q")?.value||"";
 _runCoach();const out=$("#coach-out");if(!out)return;
 const allies=pins.filter(p=>p.team==="ally").map(p=>p.hero);
 if(q==="comp"||mode==="composições"){const s=compScore(allies);
  out.insertAdjacentHTML("beforeend",s?`<h4>Análise de composição (parâmetros oficiais 1–5)</h4>
  <ul>${Object.entries(s).map(([k,v])=>`<li>${k}: ${v.toFixed(1)}/5</li>`).join("")}</ul>
  <p>${s.mobilidade>=3.5?"Comp móvel: jogue flanco e high ground.":s.sobrevivencia>=3.5?"Comp resistente: avance junto e segure o objetivo.":"Comp equilibrada: vença pelo posicionamento e economia de ults."}</p>`
  :"<p>Coloque pins aliados para analisar a composição.</p>");}
 if(q==="retake")out.insertAdjacentHTML("beforeend",`<h4>Retake</h4><p>Agrupe no spawn, entre por duas rotas ao mesmo tempo (principal + flanco), gaste no máximo 2 ults e foque primeiro quem está no high ground.</p>`);
 if(q==="primeira"){const sup=pins.find(p=>p.team==="ally"&&heroByKey(p.hero)?.role_official==="Support");
  out.insertAdjacentHTML("beforeend",`<h4>Primeira morte provável</h4><p>${sup?esc(heroByKey(sup.hero).name)+" (suporte) se ficar sem cobertura/roota de recuo — confira os marcadores.":"Sem suporte nos pins: o herói mais avançado."}</p>`);}
 if(mode==="iniciante"){[...out.querySelectorAll("h4")].forEach(h=>{
   if(/Alternativas|Justificativa|Não verificado/.test(h.textContent)){h.nextElementSibling?.remove();h.remove();}});
  out.insertAdjacentHTML("beforeend","<p class='muted'>Modo iniciante: só o essencial. Suba o modo para o relatório completo.</p>");}
 if(mode==="competitivo")out.insertAdjacentHTML("beforeend",
  `<h4>Competitivo</h4><p>Plano: controle ▲ high grounds antes do objetivo, chame callouts, ults em camadas (nunca 3+ juntas) e retake só agrupado.</p>`);};
// --- Replay: momento com clique de posição + timeline visual ---
const _renderReplays=renderReplays;
renderReplays=async function(){await _renderReplays();
 $$("[data-moment-add]").forEach(b=>{if(b.dataset.pick)return;b.dataset.pick=1;
  const btn=document.createElement("button");btn.textContent="Marcar posição no mapa";
  btn.onclick=()=>{const r=replaysCache.find(x=>x.id===b.dataset.momentAdd);
   window.__replayPick={r};openBoard(CATALOG.find(m=>m.name===r.map)||CATALOG[0]);
   alert("Clique no mapa onde o momento aconteceu.");};
  b.after(btn);});
 $$("#rp-list .panel").forEach((panel,i)=>{const r=replaysCache[i];if(!r?.moments?.length)return;
  const tl=document.createElement("div");tl.style.cssText="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0";
  tl.innerHTML=r.moments.map((mo,j)=>`<button data-tl="${r.id}:${j}" title="${esc(mo.desc||"")}">${esc(mo.time)} ${esc(mo.type)}</button>`).join("→");
  panel.appendChild(tl);});
 $$("[data-tl]").forEach(b=>b.onclick=()=>{const[id,j]=b.dataset.tl.split(":");
  const r=replaysCache.find(x=>x.id===id),mo=r.moments[+j];
  openBoard(CATALOG.find(m=>m.name===r.map)||CATALOG[0],{pins:mo.pins||[]});
  coachMarkers=mo.x!=null?[{x:mo.x,y:mo.y,label:mo.time+" "+mo.type}]:[];renderOverlay();});};
document.addEventListener("click",async e=>{const rp=window.__replayPick;if(!rp)return;
 const st=$("#stage");if(!st.contains(e.target))return;const r=st.getBoundingClientRect();
 let x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(cropMode)x=(submap+x)/3;
 window.__replayPick=null;const time=prompt("Tempo do momento (ex.: 4:00)","4:00")||"";
 const type=prompt("Tipo: morte, ult, erro, boa jogada, rotação, comunicação, posicionamento","posicionamento")||"posicionamento";
 const desc=prompt("Descrição/aprendizado","")||"";
 rp.r.moments=rp.r.moments||[];rp.r.moments.push({time,type,desc,x,y,pins:JSON.parse(JSON.stringify(pins))});
 await api("/api/replays/"+rp.r.id,"PUT",rp.r);show("replays");renderReplays();
 alert("Momento salvo com posição no mapa ✓");},true);
// --- PDF completo: capa de texto + Board + etapas + composição ---
exportPDF=async function(){const pages=[];
 const txt=(title,lines)=>pages.push({title:window.OTC_I18N?.t(title)||title,lines:lines.map(x=>window.OTC_I18N?.t(x)||x)});
 txt(`OVERWATCH TACTICAL COACH — ${cur.name}`,[`Modo: ${cur.mode} · Formato: ${FORMATS[format].label}`,
  `Lado: ${side} · Etapa: ${stages[stageIdx]?.name||"—"}`,
  `Pins aliados: ${pins.filter(p=>p.team==="ally").map(p=>heroByKey(p.hero)?.name||p.hero).join(", ")||"—"}`,
  `Pins inimigos: ${pins.filter(p=>p.team==="enemy").map(p=>heroByKey(p.hero)?.name||p.hero).join(", ")||"—"}`,
  `Camadas ligadas: ${Object.entries(layers).filter(([,v])=>v).map(([k])=>k).join(", ")||"nenhuma"}`,
  `High grounds no mapa: ${hgList().length} · Callouts: ${(DATA.callouts[cur.name]?.pontos||[]).filter(p=>p.tipo==="callout").length}`,
  `Gerado em ${new Date().toLocaleString((window.OTC_I18N?.locale||"pt-BR"))}. Posições aproximadas.`]);
 pages.push({img:await boardCanvas(.6),title:cur.name+" — Board"});
 for(let i=0;i<stages.length;i++){gotoStage(i);await new Promise(r=>setTimeout(r,60));
  pages.push({img:await boardCanvas(.6),title:window.OTC_I18N?.t(`Etapa ${i+1}: ${stages[i].name||""} (${stages[i].time||0}s)`)||`Etapa ${i+1}: ${stages[i].name||""} (${stages[i].time||0}s)`});}
 if(ultMarkers.length)txt("Ultimates",ultMarkers.map(u=>`${u.time||0}s — ${heroByKey(u.hero)?.name||u.hero||"ult"}`));
 const enc=new TextEncoder(),objs=[];const add=o=>objs.push(typeof o==="string"?enc.encode(o):o);
 add("<< /Type /Catalog /Pages 2 0 R >>"); //1
 const kids=pages.map((_,i)=>`${3+i*2} 0 R`).join(" ");
 add(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`); //2
 const escPdf=s=>String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[()\\]/g," ");
 pages.forEach((pg,i)=>{const pageId=3+i*2,contentId=pageId+1;
  let resources="<< /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >>";
  let content=`BT /F1 20 Tf 40 545 Td (${escPdf(pg.title)}) Tj ET\n`;
  if(pg.img){const jpg=pg.img.toDataURL("image/jpeg",.85).split(",")[1];const bin=atob(jpg);
   const bytes=new Uint8Array(bin.length);for(let j=0;j<bin.length;j++)bytes[j]=bin.charCodeAt(j);
   const imgId=3+pages.length*2+i;resources+=` /XObject << /Im ${imgId} 0 R >>`;
   content+=`q 762 0 0 470 40 40 cm /Im Do Q`;
   pg._img={id:imgId,bytes,w:pg.img.width,h:pg.img.height};}
  else (pg.lines||[]).forEach((ln,j)=>{content+=`BT /F1 13 Tf 40 ${505-j*24} Td (${escPdf(ln).slice(0,110)}) Tj ET\n`;});
  resources+=" >>";
  add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources ${resources} /Contents ${contentId} 0 R >>`);
  add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);});
 pages.filter(p=>p._img).forEach(pg=>{const head=enc.encode(
  `<< /Type /XObject /Subtype /Image /Width ${pg._img.w} /Height ${pg._img.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg._img.bytes.length} >>\nstream\n`);
  const tail=enc.encode("\nendstream");const o=new Uint8Array(head.length+pg._img.bytes.length+tail.length);
  o.set(head);o.set(pg._img.bytes,head.length);o.set(tail,head.length+pg._img.bytes.length);add(o);});
 const parts=[enc.encode("%PDF-1.4\n")];let len=parts[0].length;const offsets=[];
 objs.forEach((o,i)=>{offsets.push(len);const h=enc.encode(`${i+1} 0 obj\n`),t=enc.encode("\nendobj\n");
  parts.push(h,o,t);len+=h.length+o.length+t.length;});
 parts.push(enc.encode(`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+
  offsets.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+
  `trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${len}\n%%EOF`));
 download(slug(cur.name)+"-estrategia-completa.pdf",new Blob(parts,{type:"application/pdf"}));};
// --- Scanner: upload + stitch por grade + qualidade no site ---
const _renderScanner=renderScanner;
renderScanner=function(){_renderScanner();const root=$("#scanner-root .panel");if(!root||$("#sc-upload"))return;
 const div=document.createElement("div");div.innerHTML=`<h3>Montar mosaico (stitch) aqui no site</h3>
 <p class="muted">Envie as capturas da grade em ordem serpentina (ou nomeadas _LxC). Sobreposição padrão 30%.
 O stitch recusa grade incompleta e mede a diferença nas emendas (qualidade).</p>
 <label>Linhas <input id="st-rows" type="number" value="4" min="1" max="12"></label>
 <label>Colunas <input id="st-cols" type="number" value="6" min="1" max="12"></label>
 <label>Sobreposição % <input id="st-ov" type="number" value="30" min="0" max="60"></label>
 <input type="file" id="sc-upload" accept="image/*" multiple>
 <button id="st-run" class="primary">Montar mosaico</button>
 <p id="st-msg" class="msg"></p><canvas id="st-canvas" style="max-width:100%"></canvas>
 <div class="chips"><button id="st-download" hidden>Baixar mosaico PNG</button>
 <button id="st-board" hidden>Usar como imagem do mapa atual</button></div>`;
 root.appendChild(div);
 $("#st-run").onclick=async()=>{const files=[...$("#sc-upload").files];
  const R=+$("#st-rows").value,C=+$("#st-cols").value,ov=+$("#st-ov").value/100;
  const msg=$("#st-msg");
  if(files.length!==R*C){msg.textContent=`Grade incompleta: ${files.length} arquivo(s) para ${R}x${C}=${R*C}. Stitch recusado.`;return;}
  files.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
  const imgs=await Promise.all(files.map(f=>createImageBitmap(f)));
  const w=imgs[0].width,h=imgs[0].height;
  if(imgs.some(im=>Math.abs(im.width-w)>2||Math.abs(im.height-h)>2)){
   msg.textContent="Capturas com tamanhos diferentes — padronize altura/resolução. Stitch recusado.";return;}
  const stepX=Math.round(w*(1-ov)),stepY=Math.round(h*(1-ov));
  const cv=$("#st-canvas");cv.width=stepX*(C-1)+w;cv.height=stepY*(R-1)+h;
  const ctx=cv.getContext("2d");let seam=0,seams=0;
  const grid=[];
  for(let i=0;i<R;i++){const row=imgs.slice(i*C,(i+1)*C);if(i%2)row.reverse();grid.push(row);}
  grid.forEach((row,i)=>row.forEach((im,j)=>ctx.drawImage(im,j*stepX,i*stepY)));
  // qualidade: diferença média nas faixas de emenda vertical
  const sample=ctx.getImageData(0,0,cv.width,cv.height).data;
  for(let j=1;j<C;j++){const x=j*stepX;let s=0,n=0;
   for(let y=0;y<cv.height;y+=8){const a=(y*cv.width+x-2)*4,b=(y*cv.width+x+2)*4;
    s+=Math.abs(sample[a]-sample[b]);n++;}seam+=s/n;seams++;}
  const mae=seams?(seam/seams).toFixed(1):"0";
  msg.textContent=`Mosaico ${cv.width}x${cv.height} montado ✓ Diferença média nas emendas: ${mae} (menor = melhor alinhamento).`;
  $("#st-download").hidden=false;$("#st-board").hidden=false;
  $("#st-download").onclick=()=>cv.toBlob(b=>download("mosaico-scanner.png",b));
  $("#st-board").onclick=()=>{if(!cur){alert("Abra um mapa no Board primeiro.");return;}
   setMapImg(cv.toDataURL("image/png"));show("board");
   alert("Mosaico aplicado como imagem do mapa atual (sessão). Baixe o PNG para guardar.");};};};
// --- Link público somente leitura + fork ---
const _loadStrategies=loadStrategies;
loadStrategies=async function(){await _loadStrategies();
 $$("[data-open-strat]").forEach(b=>{if(b.dataset.share)return;b.dataset.share=1;
  const s=document.createElement("button");s.innerHTML=ic("link")+" Link público";
  s.onclick=async()=>{const r=await api(`/api/strategies/${b.dataset.openStrat}/share`,"POST",{});
   const url=location.origin+"/s/"+r.token;
   try{await navigator.clipboard.writeText(url);}catch{}
   prompt("Link público somente leitura (copiado):",url);};
  b.after(s);});};
async function openShared(){const m=location.pathname.match(/^\/s\/([\w-]+)$/);if(!m)return;
 try{const s=await api("/api/shared/"+m[1]);
  const wait=setInterval(()=>{if(DATA.herois.heroes.length){clearInterval(wait);
   openBoard(CATALOG.find(x=>x.name===s.map)||CATALOG[0],s.state);
   const bar=document.createElement("div");
   bar.style.cssText="position:fixed;bottom:0;left:0;right:0;background:#141a2e;color:#fff;padding:10px;z-index:99;display:flex;gap:10px;align-items:center";
   bar.innerHTML=`<b>Estratégia compartilhada: ${esc(s.name)}</b><span class="muted">somente leitura</span>
    <button id="fork-btn" class="primary">Fork — copiar para minhas estratégias</button>`;
   document.body.appendChild(bar);
   $("#fork-btn").onclick=async()=>{await api("/api/shared/"+m[1]+"/fork","POST",{});
    bar.innerHTML="<b>Fork salvo nas suas estratégias ✓</b>";};}},200);
 }catch(e){alert("Link compartilhado não encontrado.");}}
openShared();
// --- PWA instalável + limite multiusuário declarado ---
if("serviceWorker" in navigator){
 const tinhaController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"})
  .then(reg=>reg.update()).catch(()=>{});
 // SW novo assumiu (deploy novo): recarrega uma vez para a pagina ja aberta
 // trocar JS/imagens antigos pelos novos, sem o usuario limpar cache.
 let recarregou=false;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{
  if(!tinhaController||recarregou)return;recarregou=true;location.reload();});
}
let deferredInstall=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;
 if(document.querySelector("#install-app-btn"))return;
 const b=document.createElement("button");b.id="install-app-btn";b.textContent="Instalar app";
 b.onclick=async()=>{if(!deferredInstall)return;deferredInstall.prompt();
  const r=await deferredInstall.userChoice.catch(()=>null);
  if(r?.outcome==="accepted"){b.remove();deferredInstall=null;}};
 $("#main-nav")?.appendChild(b);});
window.addEventListener("appinstalled",()=>{document.querySelector("#install-app-btn")?.remove();deferredInstall=null;});
const _renderTeams=renderTeams;
renderTeams=async function(){await _renderTeams();
 const root=$("#teams-root");if(root&&!$("#multi-note")){
  const p=document.createElement("p");p.id="multi-note";p.className="muted";
  p.textContent="Multiusuário em tempo real: não disponível nesta hospedagem (sem contas/sessões). Permissões são modeladas na interface; colaboração real via link público de estratégia + fork e exportar/importar JSON da equipe.";
  root.prepend(p);}};
})();
