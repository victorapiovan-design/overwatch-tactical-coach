"use strict";
/* Pacote tático original: arquétipos, avaliação ao vivo, pool pessoal,
   quiz de decisões, glossário, checklist e plano por ponto.
   Tudo derivado dos datasets próprios (parâmetros dos heróis, pontos,
   callouts/rotas e high grounds). Textos escritos para esta ferramenta. */

// ---------- Arquétipos ----------
const ARCH={
 dive:{name:"Dive",color:"#35A7D8",diff:"Alta",pace:"Explosivo",
  summary:"Saltar junto sobre um alvo isolado, decidir em segundos e sair antes da resposta.",
  weights:{mobilidade:3,dano:1.5,utilidade:1,cura:1,sobrevivencia:.5,alcance:-1},
  plan:[["Escolha o alvo antes de pular","Marque quem está longe do time ou sem fuga. Ninguém entra sozinho: o salto só acontece com o grupo pronto."],
        ["Entre por dois ângulos","Tanque pela frente e dano pela lateral ao mesmo tempo. O alvo precisa escolher para onde olhar."],
        ["Saia no relógio","Se o alvo sobreviveu à primeira janela, recue para altura ou cobertura e espere os recursos voltarem."]],
  call:"Alvo marcado no fundo. Entro em três, dois, um — junto. Se não cair, sai pela altura.",
  strong:["Pune posicionamento isolado e suporte sem proteção.","Escolhe onde a luta acontece, ignorando a linha de frente inimiga.","Força recursos defensivos cedo com pressão simultânea."],
  weak:["Sofre contra controle de área e cura em grupo colada.","Se a entrada atrasa, vira alvo fácil no meio do time inimigo.","Exige coordenação: dive desencontrado é só morte separada."]},
 brawl:{name:"Brawl",color:"#E85D5D",diff:"Média",pace:"Constante",
  summary:"Avançar como bloco, ganhar o espaço curto e vencer pela resistência na troca longa.",
  weights:{sobrevivencia:2.5,dano:1.5,utilidade:1.5,cura:1.5,mobilidade:-.5,alcance:-1},
  plan:[["Ande colado no tanque","O grupo inteiro usa a mesma cobertura. Quem fica para trás vira o alvo grátis do inimigo."],
        ["Troque espaço por recurso","Avance de cobertura em cobertura forçando o inimigo a gastar habilidades para te parar."],
        ["Feche a luta no objetivo","Com vantagem de recursos, ocupe o ponto e obrigue o inimigo a entrar no seu alcance curto."]],
  call:"Bloco junto atrás do tanque. Avança até a próxima cobertura e segura. Ninguém passa da esquina sozinho.",
  strong:["Muito resistente em mapas fechados e pontos apertados.","Cura e utilidade em área rendem o máximo com o time junto.","Perdoa erro individual melhor que estilos de entrada."],
  weak:["Lento para atravessar áreas abertas sob fogo de longe.","Ângulos altos inimigos punem o bloco sem resposta rápida.","Se o tanque cai cedo, o grupo inteiro fica exposto."]},
 poke:{name:"Poke",color:"#A78BFA",diff:"Média",pace:"Paciente",
  summary:"Desgastar de longe, controlar ângulos e só entrar quando o inimigo já está quebrado.",
  weights:{alcance:3,dano:1.5,utilidade:1,cura:1,mobilidade:-.5,sobrevivencia:-.5},
  plan:[["Ocupe os ângulos primeiro","Altura e linhas longas antes do objetivo. Cada jogador cobre um corredor diferente."],
        ["Force gasto sem gastar","Dano constante obriga cura e escudos a trabalharem. Não entregue a luta de graça entrando cedo."],
        ["Entre só com vantagem","Eliminação, recurso importante gasto ou vida baixa do outro lado: aí sim o time avança junto."]],
  call:"Segura os ângulos e desgasta. Só entra quando cair um ou gastarem o recurso grande.",
  strong:["Controla mapas abertos e corredores longos.","Vence lutas antes do contato, com eliminação ou gasto forçado.","Pouco risco enquanto mantém distância e cobertura."],
  weak:["Entrada rápida inimiga desmonta os ângulos um a um.","Sem eliminação inicial, o objetivo fica difícil de tomar.","Jogadores isolados em ângulos separados caem sem ajuda."]},
 rush:{name:"Rush",color:"#48C78E",diff:"Média",pace:"Rápido",
  summary:"Velocidade para atravessar o mapa inteiro e lutar onde o inimigo ainda não se organizou.",
  weights:{mobilidade:2,sobrevivencia:1.5,utilidade:2,cura:1,dano:1,alcance:-1},
  plan:[["Saia do spawn já agrupado","A vantagem do rush é chegar antes. Esperar na porta entrega o plano inteiro."],
        ["Atravesse sem parar no meio","Use velocidade para cruzar a área perigosa de uma vez, não para brigar no caminho."],
        ["Lute no ponto deles","Chegue no objetivo ou na posição inimiga antes da defesa montar e force a luta ali."]],
  call:"Agrupa e vai direto, sem parar no meio. Luta no ponto deles antes de montarem.",
  strong:["Chega primeiro em objetivos e retakes.","Atravessa áreas de poke sem dar tempo de desgaste.","Rotações rápidas punem time inimigo espalhado."],
  weak:["Se a primeira entrada falha, falta plano B de longe.","Controle de área e lentidão cortam o embalo.","Velocidade sem agrupamento vira chegada um por vez."]},
 hybrid:{name:"Híbrida",color:"#F99E1A",diff:"Baixa",pace:"Adaptável",
  summary:"Um pouco de cada ferramenta: ângulo, entrada e resistência para ajustar no meio da partida.",
  weights:{mobilidade:1,dano:1,utilidade:1.5,cura:1,sobrevivencia:1,alcance:1},
  plan:[["Comece pelo ângulo seguro","Abra a luta de longe e observe o que o inimigo mostra antes de comprometer recursos."],
        ["Leia a fraqueza e escolha o modo","Alvo isolado pede entrada; bloco fechado pede desgaste. Troque o plano, não só o herói."],
        ["Guarde uma resposta para cada problema","Ultimates em camadas: uma para abrir, uma para responder, nunca tudo de uma vez."]],
  call:"Começa no ângulo, lê o que eles gastam e escolhe: entra junto ou continua desgastando.",
  strong:["Adapta o plano sem trocar metade do time.","Sem fraqueza extrema contra um único estilo.","Boa para aprender leitura de jogo e trocar de ritmo."],
  weak:["Não é a melhor em nenhum plano específico.","Pode ficar no meio-termo: nem entra, nem desgasta o bastante.","Exige decisão clara do time sobre qual modo usar."]}};
const ARCH_KEYS=Object.keys(ARCH);
// Matriz de tendência entre arquétipos (leitura nossa, não é garantia).
const MATCHUP={dive:{dive:0,brawl:-1,poke:1,rush:0,hybrid:0},
 brawl:{dive:1,brawl:0,poke:-1,rush:0,hybrid:0},
 poke:{dive:-1,brawl:1,poke:0,rush:1,hybrid:0},
 rush:{dive:0,brawl:0,poke:-1,rush:0,hybrid:1},
 hybrid:{dive:0,brawl:0,poke:0,rush:-1,hybrid:0}};
const paramOf=(h,k)=>h?.parameters?.[k]?.valor;
function archScore(h,a){const w=ARCH[a].weights;let s=0;
 for(const[k,peso]of Object.entries(w)){const v=paramOf(h,k);s+=peso*((v==null?3:v)-3);}
 return s;}
function heroArch(h){return ARCH_KEYS.map(a=>[a,archScore(h,a)]).sort((x,y)=>y[1]-x[1])[0][0];}
// ---------- Pool pessoal ----------
const poolSet=()=>new Set(storedJson("otc-pool",[],Array.isArray)
 .filter(k=>typeof k==="string"));
function togglePool(key){const p=poolSet();p.has(key)?p.delete(key):p.add(key);
 localStorage.setItem("otc-pool",JSON.stringify([...p]));return p.has(key);}
function formationFor(arch,fmt=format,usePool=true){
 const f=FORMATS[fmt],pool=usePool?poolSet():new Set();
 const slots=fmt==="6v6-aberta"?{Tank:2,Damage:2,Support:2}:f.limits;
 const out=[];
 for(const role of["Tank","Damage","Support"]){
  const ranked=DATA.herois.heroes.filter(h=>h.role_official===role)
   .map(h=>({h,s:archScore(h,arch)+(pool.has(h.key)?2.2:0)}))
   .sort((a,b)=>b.s-a.s);
  out.push(...ranked.slice(0,slots[role]).map(x=>x.h.key));}
 return out;}
// ---------- Mapas favoráveis / recomendação ----------
const MODE_AFFINITY={dive:{Controle:2,Flashpoint:1,Clash:1,Híbrido:1,Push:1,Escolta:0},
 brawl:{Controle:2,Clash:2,Híbrido:1,Push:1,Flashpoint:0,Escolta:0},
 poke:{Escolta:2,Híbrido:2,Push:1,Controle:0,Flashpoint:0,Clash:-1},
 rush:{Flashpoint:2,Push:2,Controle:1,Clash:1,Híbrido:0,Escolta:0},
 hybrid:{Controle:1,Escolta:1,Híbrido:1,Push:1,Flashpoint:1,Clash:1}};
function mapArchScore(m,arch){
 const hg=DATA.hg.mapas?.[m.name]?.high_grounds?.length||0;
 const rotas=DATA.callouts[m.name]?.rotas?.length||0;
 const pts=DATA.pontos[m.name]?.pontos?.length||0;
 let s=(MODE_AFFINITY[arch][m.mode]||0)*3;
 if(arch==="poke"||arch==="dive")s+=Math.min(hg,14)*.35;
 if(arch==="rush"||arch==="dive")s+=Math.min(rotas,12)*.3;
 if(arch==="brawl")s+=Math.min(pts,30)*.08;
 if(arch==="hybrid")s+=Math.min(hg+rotas,20)*.15;
 return s;}
const coreMaps=()=>CATALOG.filter(m=>["Controle","Escolta","Híbrido","Push","Flashpoint","Clash"].includes(m.mode));
function favorableMaps(arch,n=6){return coreMaps().map(m=>({m,s:mapArchScore(m,arch)}))
 .sort((a,b)=>b.s-a.s).slice(0,n);}
function recommendedArch(m){return ARCH_KEYS.map(a=>[a,mapArchScore(m,a)])
 .sort((x,y)=>y[1]-x[1])[0][0];}
// ---------- Avaliação ao vivo ----------
function compAnalysis(keys){
 const hs=(keys||[]).filter(Boolean).map(heroByKey).filter(Boolean);
 if(!hs.length)return null;
 const avg=k=>{const vs=hs.map(h=>paramOf(h,k)).filter(v=>v!=null);
  return vs.length?vs.reduce((a,b)=>a+b,0)/vs.length:0;};
 const raw=ARCH_KEYS.map(a=>[a,hs.reduce((s,h)=>s+archScore(h,a),0)/hs.length]);
 const min=Math.min(...raw.map(x=>x[1]));
 const dist=raw.map(([a,v])=>[a,Math.exp((v-min)*.55)]);
 const tot=dist.reduce((s,x)=>s+x[1],0);
 const shares=dist.map(([a,v])=>[a,v/tot]).sort((x,y)=>y[1]-x[1]);
 const m={mobilidade:avg("mobilidade"),dano:avg("dano"),cura:avg("cura"),
  utilidade:avg("utilidade"),sobrevivencia:avg("sobrevivencia"),alcance:avg("alcance"),
  ult:avg("impacto_ult"),dificuldade:avg("dificuldade")};
 const notes=[],warn=[];
 if(m.mobilidade>=3.6)notes.push("Mobilidade alta: o time inteiro consegue entrar e sair junto.");
 if(m.mobilidade<2.4)warn.push("Mobilidade baixa: rotações e retakes vão demorar; evite lutar longe do objetivo.");
 if(m.cura>=3.4)notes.push("Cura consistente para sustentar troca longa.");
 if(m.cura<2.6)warn.push("Cura limitada: lutas longas desgastam seu time primeiro.");
 if(m.alcance>=3.4)notes.push("Alcance forte para desgastar antes do contato.");
 if(m.alcance<2.2)warn.push("Pouco alcance: ângulos altos inimigos ficam sem resposta.");
 if(m.sobrevivencia>=3.8)notes.push("Sobrevivência alta para segurar o ponto sob pressão.");
 if(m.utilidade>=3.8)notes.push("Utilidade alta: muitas respostas para ultimates e entradas inimigas.");
 if(m.ult>=4)notes.push("Ultimates de alto impacto: planeje a ordem para não gastar tudo junto.");
 const roles={Tank:0,Damage:0,Support:0};hs.forEach(h=>roles[h.role_official]++);
 if(!roles.Support)warn.push("Sem suporte: qualquer dano vira problema permanente.");
 if(!roles.Tank)warn.push("Sem tanque: ninguém cria o espaço inicial da luta.");
 const style=shares[0][0];
 const fav=ARCH_KEYS.filter(a=>MATCHUP[style][a]>0);
 const unfav=ARCH_KEYS.filter(a=>MATCHUP[style][a]<0);
 return{hs,m,shares,style,notes,warn,fav,unfav,
  maps:favorableMaps(style,4)};}
function analysisHtml(keys,title="Avaliação ao vivo"){
 const a=compAnalysis(keys);if(!a)return"";
 const bar=a.shares.map(([k,v])=>`<span class="arch-share" style="flex:${Math.max(v,.02)};background:${ARCH[k].color}" title="${ARCH[k].name}"></span>`).join("");
 const legend=a.shares.map(([k,v])=>`<span><i style="background:${ARCH[k].color}"></i>${ARCH[k].name} ${Math.round(v*100)}%</span>`).join("");
 const li=(arr,cls)=>arr.length?`<ul class="${cls}">${arr.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"";
 return `<section class="live-analysis"><h4>${title}</h4>
 <p>Estilo predominante: <b style="color:${ARCH[a.style].color}">${ARCH[a.style].name}</b>
 · Mobilidade ${a.m.mobilidade.toFixed(1)} · Cura ${a.m.cura.toFixed(1)} · Alcance ${a.m.alcance.toFixed(1)} · Sobrevivência ${a.m.sobrevivencia.toFixed(1)}</p>
 <div class="arch-bar" role="img" aria-label="Distribuição de estilos">${bar}</div>
 <div class="arch-legend">${legend}</div>
 ${li(a.notes,"note-good")}${li(a.warn,"note-warn")}
 <p class="muted">${a.fav.length?`Tende a ir bem contra: <b>${a.fav.map(k=>ARCH[k].name).join(", ")}</b>. `:""}${a.unfav.length?`Cuidado contra: <b>${a.unfav.map(k=>ARCH[k].name).join(", ")}</b>.`:""}</p>
 <p class="muted">Mapas indicados: ${a.maps.map(({m})=>`<button class="link-btn" data-open-map="${esc(m.name)}">${esc(m.name)}</button>`).join(" · ")}</p>
 </section>`;}
let lastCompDiff="";
function compDiffHtml(before,after){
 const A=compAnalysis(before),B=compAnalysis(after);
 if(!A||!B)return"";
 const rows=[["mobilidade","Mobilidade"],["cura","Cura"],["alcance","Alcance"],
  ["sobrevivencia","Sobrevivência"],["dano","Dano"],["utilidade","Utilidade"],["ult","Impacto de ult"]]
  .map(([k,n])=>{const d=B.m[k]-A.m[k];if(Math.abs(d)<.05)return"";
   return `<li>${n}: ${A.m[k].toFixed(1)} → ${B.m[k].toFixed(1)} (${d>0?"+":""}${d.toFixed(1)})</li>`;})
  .filter(Boolean).join("");
 const style=A.style!==B.style?`<p>Estilo predominante mudou: <b>${ARCH[A.style].name}</b> → <b>${ARCH[B.style].name}</b>.</p>`:"";
 const newWarn=B.warn.filter(w=>!A.warn.includes(w));
 return `<section class="comp-diff"><h4>Um trocou, e agora?</h4>${style}
 ${rows?`<ul>${rows}</ul>`:"<p class='muted'>Médias praticamente iguais; a troca muda mais o kit do que os números.</p>"}
 ${newWarn.length?`<ul class="note-warn">${newWarn.map(w=>`<li>${esc(w)}</li>`).join("")}</ul>`:""}</section>`;}
// ---------- Checklist pré-luta ----------
function checklistItems(arch,mapName,sideName){
 const m=CATALOG.find(x=>x.name===mapName);
 const hg=m?(DATA.hg.mapas?.[m.name]?.high_grounds?.length||0):0;
 const base={
  dive:["Alvo inicial marcado e rota de saída combinada.","Recursos de entrada guardados para o salto junto, não para o caminho.","Quem chama o alvo e quem chama a saída definidos."],
  brawl:["Bloco agrupado atrás do tanque desde o spawn.","Primeira cobertura de avanço escolhida.","Cura posicionada onde vê o bloco inteiro sem se expor."],
  poke:["Ângulos ocupados antes de o objetivo abrir.","Alvo de desgaste prioritário combinado.","Gatilho de entrada claro: eliminação ou recurso grande gasto."],
  rush:["Time agrupado na porta, sem esperar no spawn.","Rota direta até o ponto combinada.","Primeira luta forçada antes de a defesa se organizar."],
  hybrid:["Modo inicial escolhido: ângulo ou entrada.","Uma resposta guardada para a ultimate principal inimiga.","Ultimates em ordem combinada, sem gastar tudo junto."]}[arch]||[];
 const items=[...base];
 if(m&&hg)items[2]=`${sideName==="defesa"?"Defesa":"Ataque"} em ${m.name}: ${hg} high grounds mapeados — quem ocupa a altura principal?`;
 return items.slice(0,3);}
function checklistHtml(arch,mapName,sideName){
 const items=checklistItems(arch,mapName,sideName);
 return `<section class="checklist"><h4>Checklist pré-luta</h4>
 ${items.map((t,i)=>`<label class="check-item"><input type="checkbox" data-check="${i}"> <span>${esc(t)}</span></label>`).join("")}
 <p class="muted">Gerado do estilo ${ARCH[arch].name}${mapName?` para ${esc(mapName)}`:""} (${sideName}).</p></section>`;}
// ---------- Plano por ponto ----------
function pointPlanHtml(m,sideName){
 if(!m)return"";
 const pts=DATA.pontos[m.name]?.pontos||[];
 const objs=pts.filter(p=>/objetivo|captura|checkpoint|payload/i.test(p.tipo+" "+p.rotulo));
 const callouts=(DATA.callouts[m.name]?.pontos||[]).filter(p=>p.tipo==="callout");
 const hgs=DATA.hg.mapas?.[m.name]?.high_grounds||[];
 const arch=recommendedArch(m);
 const stages=m.mode==="Controle"?["Ponto único"]:m.mode==="Flashpoint"?["Ponto 1","Ponto 2","Ponto 3"]
  :m.mode==="Push"?["Avanço inicial","Meio do mapa","Pressão final"]:["Ponto A","Trecho B","Final C"];
 const partNames=["Parte 1","Parte 2","Parte 3"];
 const rows=stages.map((st,i)=>{
  const part=partNames[i]||"Geral";
  const hg=hgs.filter(h=>partOf(h)===part||(stages.length===1));
  const co=callouts.filter(c=>String(c.etapa_ou_lado||"").toLowerCase().includes(["a","b","c"][i]||""));
  const obj=objs[i];
  const focus=sideName==="defesa"
   ?`Segure ${hg[0]?esc(hg[0].nome||"a altura principal"):"a altura principal"} e force o ataque a gastar recursos antes do objetivo.`
   :`Limpe ${hg[0]?esc(hg[0].nome||"a altura principal"):"a altura principal"} antes de pisar no objetivo; entre agrupado.`;
  return `<div class="point-plan-row"><b>${st}</b>
   <span>${focus}</span>
   <small>${obj?esc(obj.rotulo)+" · ":""}${hg.length} high ground(s)${co.length?` · callouts: ${co.slice(0,3).map(c=>esc(c.rotulo)).join(", ")}`:""}</small></div>`;}).join("");
 return `<section class="point-plan"><h4>Plano por ponto · ${sideName}</h4>
 <p class="muted">Estilo recomendado aqui: <b style="color:${ARCH[arch].color}">${ARCH[arch].name}</b> (calculado de modo, high grounds, rotas e pontos cadastrados).</p>
 ${rows}${checklistHtml(arch,m.name,sideName)}</section>`;}
// ---------- Glossário ----------
const GLOSSARY=[
 ["High ground","Posição elevada. Quem está em cima vê antes, acerta mais fácil e pode recuar para trás da borda."],
 ["Callout","Nome curto de um lugar do mapa, usado para avisar o time rápido: “hotel”, “ponte”, “varanda”."],
 ["Choke","Passagem estreita por onde o ataque é obrigado a passar. É onde a defesa concentra dano."],
 ["Flanco","Rota lateral que chega pelas costas ou pelo lado, fora da linha principal de tiro."],
 ["Dive","Entrada rápida e conjunta sobre um alvo isolado, geralmente no fundo do time inimigo."],
 ["Peel","Proteger um aliado que está sendo atacado, tirando o agressor de cima dele."],
 ["Retake","Tentativa de retomar um ponto já perdido. Funciona agrupado e com ultimates planejadas."],
 ["Stagger","Morrer um por vez, fora de sincronia, atrasando o reagrupamento do time inteiro."],
 ["Ult em camadas","Gastar ultimates uma de cada vez, guardando resposta para a próxima luta."],
 ["Ângulo","Linha de visão vantajosa sobre um corredor ou objetivo, sem precisar estar no ponto."],
 ["Recurso","Habilidade importante com tempo de recarga. Luta se ganha forçando o inimigo a gastar os dele primeiro."],
 ["Espaço","Área do mapa que seu time controla e onde pode se mover sem tomar dano grátis."]];
function glossaryHtml(){
 return `<div class="glossary-grid">${GLOSSARY.map(([t,d])=>
  `<article class="glossary-item"><b>${t}</b><p>${d}</p></article>`).join("")}</div>`;}
function openGlossary(){
 let dlg=document.querySelector("#glossary-dialog");
 if(!dlg){dlg=document.createElement("dialog");dlg.id="glossary-dialog";
  dlg.innerHTML=`<form method="dialog"><button class="dialog-close" aria-label="Fechar glossário">×</button></form>
  <h3>Glossário tático</h3><p class="muted">Termos da ferramenta em linguagem simples.</p>${glossaryHtml()}`;
  document.body.appendChild(dlg);}
 if(typeof dlg.showModal==="function")dlg.showModal();else dlg.setAttribute("open","");}
// ---------- Página de composições ----------
let compArch="dive",compEnemy="poke";
function heroChip(key){
 const h=heroByKey(key);if(!h)return"";
 const pool=poolSet().has(key);
 return `<span class="formation-hero" title="${esc(h.name)} · ${esc(h.role_official)}">
 <img src="${heroImg(h)}" alt="" loading="lazy"><span>${esc(h.name)}</span>
 ${pool?'<b class="pool-badge" title="Está no seu pool">pool</b>':""}</span>`;}
function verdictText(a,b){
 const v=MATCHUP[a][b];
 if(a===b)return["Espelho","Os dois lados querem a mesma luta. Ganha quem executa primeiro e gasta melhor os recursos."];
 if(v>0)return["Vantagem de tendência",`${ARCH[a].name} tende a impor o ritmo contra ${ARCH[b].name} quando joga no próprio plano.`];
 if(v<0)return["Desvantagem de tendência",`${ARCH[b].name} tende a punir o plano padrão de ${ARCH[a].name}; ajuste ângulo e timing.`];
 return["Situacional","O mapa e a execução decidem mais que o estilo. Jogue pelo primeiro recurso gasto."];}
function renderComps(){
 const root=document.querySelector("#comps-root");if(!root)return;
 if(!DATA.herois?.heroes?.length){
  root.innerHTML=`<section class="panel comps-state" role="status">
   <p class="eyebrow">Guia de estilos</p><h2>Composições</h2>
   <h3>Carregando composições…</h3>
   <p class="muted">Buscando heróis, mapas e parâmetros para montar os arquétipos.</p></section>`;
  return;}
 const a=ARCH[compArch],formation=formationFor(compArch);
 const analysis=compAnalysis(formation);
 const [verdict,why]=verdictText(compArch,compEnemy);
 const pool=poolSet();
 root.innerHTML=`<div class="page-head"><p class="eyebrow">Guia de estilos</p><h2>Composições</h2>
 <p class="page-sub">Arquétipos calculados dos parâmetros dos 55 heróis. Tendência de leitura, não garantia de vitória.</p></div>
 <div class="arch-tabs" role="tablist" aria-label="Arquétipos de composição">
 ${ARCH_KEYS.map(k=>`<button data-arch="${k}" class="${k===compArch?"on":""}" style="--ac:${ARCH[k].color}">${ARCH[k].name}</button>`).join("")}
 </div>
 <section class="panel arch-panel" style="--ac:${a.color}">
  <div class="arch-head"><div><p class="eyebrow" style="color:${a.color}">Arquétipo</p><h3>${a.name}</h3>
  <p>${a.summary}</p></div>
  <div class="arch-meta"><span>Dificuldade <b>${a.diff}</b></span><span>Ritmo <b>${a.pace}</b></span>
  <span>Formato <b>${FORMATS[format].label}</b></span></div></div>
  <div class="comp-controls">${formatSelect("fmt-comps")}
  <label class="pool-toggle"><input type="checkbox" id="arch-pool" ${pool.size?"checked":""}> Priorizar meu pool (${pool.size} herói(s))</label>
  <button id="arch-glossary">Glossário</button></div>
  <h4>Formação sugerida</h4>
  <div class="formation">${formation.map(heroChip).join("")}</div>
  <div class="arch-actions"><button class="primary" id="arch-use">Usar no montador</button>
  <button id="arch-checklist-btn">Gerar checklist</button></div>
  <div id="arch-checklist"></div>
  ${analysisHtml(formation,"Leitura da formação")}
  <div class="arch-cols">
   <section><h4>Plano de jogo</h4><ol class="game-plan">
   ${a.plan.map(([t,d])=>`<li><b>${t}</b><p>${d}</p></li>`).join("")}</ol>
   <div class="call-box"><span>Call sugerida</span><p>“${a.call}”</p></div></section>
   <section><h4>Pontos fortes</h4><ul class="note-good">${a.strong.map(x=>`<li>${x}</li>`).join("")}</ul>
   <h4>Pontos fracos</h4><ul class="note-warn">${a.weak.map(x=>`<li>${x}</li>`).join("")}</ul></section>
  </div>
  <section><h4>Confrontos</h4>
  <div class="matchup-controls"><label>Contra <select id="arch-enemy">
  ${ARCH_KEYS.map(k=>`<option value="${k}" ${k===compEnemy?"selected":""}>${ARCH[k].name}</option>`).join("")}</select></label>
  <p><b>${verdict}.</b> ${why}</p></div>
  <div class="matchup-matrix" role="table" aria-label="Matriz de confrontos entre arquétipos">
   <span class="mm-head"></span>${ARCH_KEYS.map(k=>`<span class="mm-head">${ARCH[k].name}</span>`).join("")}
   ${ARCH_KEYS.map(r=>`<span class="mm-head">${ARCH[r].name}</span>`+ARCH_KEYS.map(c=>{
     const v=MATCHUP[r][c];
     return `<button data-mm="${r}:${c}" class="mm-cell ${v>0?"good":v<0?"bad":"even"} ${r===compArch&&c===compEnemy?"on":""}"
      aria-label="${ARCH[r].name} contra ${ARCH[c].name}: ${v>0?"vantagem":v<0?"desvantagem":"situacional"}">${r===c?"=":v>0?"+":v<0?"−":"0"}</button>`;}).join("")).join("")}
  </div><p class="muted">+ vantagem de tendência · − desvantagem · 0 situacional · = espelho. Toque numa célula para ver o confronto.</p></section>
  <section><h4>Mapas favoráveis</h4><div class="fav-maps">
  ${favorableMaps(compArch,6).map(({m})=>`<button class="fav-map" data-open-map="${esc(m.name)}">
   <img src="${thumbOf(m)}" alt="" loading="lazy"><span><b>${esc(m.name)}</b><small>${esc(m.mode)} · ${DATA.hg.mapas?.[m.name]?.high_grounds?.length||0} high grounds</small></span></button>`).join("")}
  </div></section>
 </section>
 <section class="panel"><h3>Meu pool</h3>
 <p class="muted">Marque os heróis que você sabe jogar. Formações sugeridas e recomendações priorizam esse pool.</p>
 <div class="pool-grid">${DATA.herois.heroes.map(h=>`<button data-pool-hero="${h.key}" class="${pool.has(h.key)?"on":""}"
  aria-pressed="${pool.has(h.key)}" title="${esc(h.name)}"><img src="${heroImg(h)}" alt="" loading="lazy"><span>${esc(h.name)}</span></button>`).join("")}</div></section>`;
 root.querySelectorAll("[data-arch]").forEach(b=>b.onclick=()=>{compArch=b.dataset.arch;renderComps();});
 const fmt=root.querySelector("#fmt-comps");
 if(fmt)fmt.onchange=()=>{format=fmt.value;syncQuick();renderComps();};
 const poolBox=root.querySelector("#arch-pool");
 if(poolBox)poolBox.onchange=()=>renderComps();
 const enemy=root.querySelector("#arch-enemy");
 if(enemy)enemy.onchange=()=>{compEnemy=enemy.value;renderComps();};
 root.querySelectorAll("[data-mm]").forEach(b=>b.onclick=()=>{
  [compArch,compEnemy]=b.dataset.mm.split(":");renderComps();});
 root.querySelectorAll("[data-pool-hero]").forEach(b=>b.onclick=()=>{
  togglePool(b.dataset.poolHero);renderComps();});
 root.querySelectorAll("[data-open-map]").forEach(b=>b.onclick=()=>{
  const m=CATALOG.find(x=>x.name===b.dataset.openMap);if(m)openBoard(m);});
 const use=root.querySelector("#arch-use");
 if(use)use.onclick=()=>{compA=formationFor(compArch);lastCompDiff="";show("heroes");renderHeroesPage();};
 const chk=root.querySelector("#arch-checklist-btn");
 if(chk)chk.onclick=()=>{root.querySelector("#arch-checklist").innerHTML=
  checklistHtml(compArch,favorableMaps(compArch,1)[0]?.m.name,"ataque");};
 const gl=root.querySelector("#arch-glossary");
 if(gl)gl.onclick=openGlossary;
}
// ---------- Quiz de decisões ----------
const QUIZ_BANK=[
 {theme:"dive",q:"Seu time de Dive marcou um suporte isolado, mas só você está pronto para pular. O que fazer?",
  options:["Pular sozinho antes que ele fuja","Esperar o grupo e entrar junto no mesmo alvo","Gastar a ultimate para abrir caminho","Trocar para o tanque inimigo"],
  right:1,why:"Dive vence por concentração de dano no mesmo alvo e ao mesmo tempo. Entrada solo só entrega eliminação."},
 {theme:"poke",q:"Contra Poke bem posicionado em altura, qual é a travessia mais segura?",
  options:["Correr pelo meio aberto","Usar cobertura e rota lateral, forçando gasto antes de entrar","Parar no choke trocando dano","Entrar um por vez para distrair"],
  right:1,why:"Cobertura e flanco reduzem o tempo exposto e obrigam o Poke a reposicionar."},
 {theme:"brawl",q:"Seu Brawl perdeu o tanque no início da luta. Melhor decisão?",
  options:["Continuar avançando sem ele","Recuar agrupado e esperar o retorno","Cada um procurar um duelo","Gastar todas as ultimates"],
  right:1,why:"Sem o tanque, o bloco perde espaço e proteção. Recuar junto preserva recursos para a próxima luta."},
 {theme:"rush",q:"Qual é o maior desperdício de um Rush?",
  options:["Chegar agrupado","Parar no meio do caminho para brigar longe do objetivo","Usar velocidade para atravessar área aberta","Forçar luta antes de a defesa montar"],
  right:1,why:"A vantagem do Rush é tempo e posição. Brigar no caminho devolve os dois ao inimigo."},
 {theme:"hybrid",q:"Sua Híbrida não conseguiu eliminação no desgaste e o inimigo gastou a defesa principal. E agora?",
  options:["Continuar desgastando para sempre","Entrar junto aproveitando a janela sem defesa","Recuar para o spawn","Gastar três ultimates de uma vez"],
  right:1,why:"Híbrida troca de modo conforme a janela: defesa gasta é o sinal para entrar."},
 {theme:"posicionamento",q:"Você está em high ground e o inimigo avança por baixo. Qual posição mantém vantagem?",
  options:["Na borda, totalmente exposto","Um passo atrás da borda, vendo o objetivo e com recuo","Descer para o meio do ponto","De costas para o objetivo"],
  right:1,why:"Perto da borda você usa a altura; um passo atrás, some da linha de tiro quando precisa."},
 {theme:"recursos",q:"Seu time já venceu a luta com duas eliminações. O que fazer com as ultimates restantes?",
  options:["Gastar todas para garantir","Guardar para a próxima luta","Usar só por comemoração","Gastar a mais forte no spawn inimigo"],
  right:1,why:"Ultimate guardada é vantagem na luta seguinte. Luta vencida não precisa de gasto extra."},
 {theme:"retake",q:"Ponto perdido, time espalhado e duas ultimates prontas. Retake correto?",
  options:["Entrar conforme cada um chega","Agrupar, combinar a ordem das ultimates e entrar junto","Esperar o próximo mapa","Entrar só o tanque"],
  right:1,why:"Retake é execução coordenada: agrupamento e ordem de ultimates decidem."},
 {theme:"alvo",q:"Na luta, quem costuma ser o alvo de maior valor?",
  options:["O tanque com todos os recursos","Quem está isolado ou sem habilidade de fuga","Quem está mais longe","Quem tem mais vida"],
  right:1,why:"Alvo isolado ou sem fuga morre rápido e abre a luta sem gastar o time inteiro."},
 {theme:"mapa",q:"Antes de pisar no objetivo, qual limpeza vem primeiro?",
  options:["O spawn inimigo","A altura que enxerga o objetivo","O kit médico mais distante","Nenhuma, objetivo primeiro sempre"],
  right:1,why:"Quem controla a altura controla quem pode ficar no objetivo."}];
let quizState=null;
const quizStats=()=>{const s=storedJson("otc-quiz",{},
  v=>v&&typeof v==="object"&&!Array.isArray(v));
 return{best:Number.isFinite(s.best)?s.best:0,
  answered:Number.isFinite(s.answered)?s.answered:0,
  correct:Number.isFinite(s.correct)?s.correct:0,
  review:Array.isArray(s.review)?s.review.filter(x=>typeof x==="string"):[]};};
function saveQuizStats(s){localStorage.setItem("otc-quiz",JSON.stringify(s));}
function quizPanelHtml(){
 const s=quizStats();
 return `<section class="panel quiz-panel" id="quiz-panel"><div class="panel-head">
 <h3>Quiz de decisões táticas</h3><span class="muted">Melhor sequência: ${s.best} · ${s.correct}/${s.answered} acertos</span></div>
 <p class="muted">Sessões curtas de 5 decisões. Tema errado volta para revisão na próxima sessão.</p>
 <div id="quiz-body"><button class="primary" id="quiz-start">Começar sessão de 5</button>
 ${s.review?.length?`<span class="tag">Revisão pendente: ${esc(s.review.join(", "))}</span>`:""}</div></section>`;}
function startQuiz(){
 const s=quizStats();
 const review=QUIZ_BANK.filter(q=>(s.review||[]).includes(q.theme));
 const rest=QUIZ_BANK.filter(q=>!review.includes(q)).sort(()=>Math.random()-.5);
 quizState={items:[...review,...rest].slice(0,5),i:0,streak:0,correct:0,answered:false};
 renderQuizQuestion();}
function renderQuizQuestion(){
 const body=document.querySelector("#quiz-body");if(!body||!quizState)return;
 const q=quizState.items[quizState.i];
 if(!q){const s=quizStats();
  body.innerHTML=`<p><b>Sessão concluída:</b> ${quizState.correct} de ${quizState.items.length} acertos · sequência final ${quizState.streak} · melhor sequência ${s.best}.</p>
  <button class="primary" id="quiz-again">Nova sessão</button>`;
  body.querySelector("#quiz-again").onclick=startQuiz;return;}
 body.innerHTML=`<p class="muted">Pergunta ${quizState.i+1} de ${quizState.items.length} · tema: ${esc(q.theme)} · sequência: ${quizState.streak}</p>
 <p><b>${esc(q.q)}</b></p>
 ${q.options.map((o,i)=>`<button class="quiz-opt" data-quiz-opt="${i}">${esc(o)}</button>`).join("")}
 <p id="quiz-why"></p>`;
 body.querySelectorAll("[data-quiz-opt]").forEach(b=>b.onclick=()=>{
  if(quizState.answered)return;quizState.answered=true;
  const right=+b.dataset.quizOpt===q.right;
  b.classList.add(right?"right":"wrong");
  if(!right)body.querySelector(`[data-quiz-opt="${q.right}"]`)?.classList.add("right");
  quizState.streak=right?quizState.streak+1:0;
  if(right)quizState.correct++;
  const s=quizStats();s.answered++;if(right)s.correct++;
  s.best=Math.max(s.best,quizState.streak);
  s.review=right?(s.review||[]).filter(t=>t!==q.theme)
   :[...new Set([...(s.review||[]),q.theme])];
  saveQuizStats(s);
  body.querySelector("#quiz-why").innerHTML=
   `${right?"Correto.":"Não foi dessa vez."} ${esc(q.why)}
    <button class="primary" id="quiz-next">${quizState.i+1>=quizState.items.length?"Ver resultado":"Próxima"}</button>`;
  body.querySelector("#quiz-next").onclick=()=>{
   quizState.i++;quizState.answered=false;renderQuizQuestion();};});}
function bindQuiz(){
 const start=document.querySelector("#quiz-start");
 if(start)start.onclick=startQuiz;}
// Integração tardia: renderiza quando os dados chegam.
let tacticsBooted=false,tacticsBootAttempts=0;
function bootTactics(){
 if(tacticsBooted||!DATA.herois?.heroes?.length)return;
 try{renderComps();
  if(!document.querySelector("#comps-root")?.innerHTML.trim())
   throw new Error("Composições renderizou vazia");
  tacticsBooted=true;
 }catch(err){tacticsBootAttempts++;console.error("Falha ao iniciar Composições",err);
  if(tacticsBootAttempts>=20&&typeof compsFallback==="function")
   compsFallback("Não foi possível abrir as composições",
    "O módulo tático encontrou um erro ao montar os arquétipos. Toque em tentar novamente.");}}
const tacticsTimer=setInterval(()=>{bootTactics();
 if(tacticsBooted||tacticsBootAttempts>=20)clearInterval(tacticsTimer);},250);
tacticsTimer?.unref?.();
document.addEventListener("click",e=>{
 const mapBtn=e.target.closest?.("[data-open-map]");
 if(mapBtn&&!e.target.closest("#comps-root")){
  const m=CATALOG.find(x=>x.name===mapBtn.dataset.openMap);
  if(m)openBoard(m);}
 const gl=e.target.closest?.("[data-glossary]");
 if(gl)openGlossary();});
// Pool na página de heróis: painel + selo nos cards.
function renderPoolPanel(){
 const el=document.querySelector("#pool-panel");if(!el)return;
 const pool=poolSet();
 el.innerHTML=`<section class="panel pool-panel"><div class="panel-head"><h3>Meu pool</h3>
 <span class="muted">${pool.size} herói(s) marcados · formações priorizam o pool</span></div>
 <div class="pool-grid compact">${DATA.herois.heroes.map(h=>
  `<button data-pool-hero="${h.key}" class="${pool.has(h.key)?"on":""}" aria-pressed="${pool.has(h.key)}"
   title="${esc(h.name)}"><img src="${heroImg(h)}" alt="" loading="lazy"><span>${esc(h.name)}</span></button>`).join("")}</div></section>`;
 el.querySelectorAll("[data-pool-hero]").forEach(b=>b.onclick=()=>{
  togglePool(b.dataset.poolHero);renderPoolPanel();syncPoolBadges();renderComps();});}
function syncPoolBadges(){
 const pool=poolSet();
 document.querySelectorAll("[data-pool-state]").forEach(el=>{
  el.textContent=pool.has(el.dataset.poolState)?"No meu pool":"";
  el.classList.toggle("on",pool.has(el.dataset.poolState));});}
