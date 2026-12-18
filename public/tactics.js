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
 ${countersHtml()}
 ${ultTrackerHtml()}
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
 bindCounters(root);bindUltTracker(root);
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

// ---------- Pacote de melhoria: busca global, counters, ult tracker, card PNG ----------
// Busca global (Ctrl/Cmd+K): heróis, mapas, callouts e glossário agrupados.
let globalSearchItems=null,globalSearchSel=0,globalSearchFlat=[],globalSearchExtra=[];
const GS_GAMES={deadlock:"Deadlock",fortnite:"Fortnite",marvel:"Marvel Rivals",lol:"League of Legends",dbd:"Dead by Daylight",valorant:"Valorant",cs2:"Counter-Strike 2"};
/* Performance: indice leve de nomes, buscado SO ao abrir a busca pela
   primeira vez (antes: games.json inteiro de 1,5 MB a cada abertura). */
let globalSearchLoaded=false;
function loadGlobalSearchExtra(){
 if(globalSearchLoaded)return;globalSearchLoaded=true;
 fetch("/data/search-index.json?v="+(window.ASSET_V||"")).then(r=>r.ok?r.json():[]).then(items=>{
  for(const [g,name] of items)globalSearchExtra.push({group:GS_GAMES[g],kind:"game",game:g,
   key:name,title:name,sub:GS_GAMES[g],hay:slug(name+" "+GS_GAMES[g])});
  globalSearchItems=null;
  const input=document.querySelector(".gs-input");
  if(input&&input.value)input.dispatchEvent(new Event("input"));
 }).catch(()=>{globalSearchLoaded=false;});}
function buildGlobalSearchIndex(){
 const items=[];
 (DATA.herois?.heroes||[]).forEach(h=>items.push({group:"Heróis",kind:"hero",key:h.key,
  title:h.name,sub:`${ROLE_PT[h.role_official]||h.role_official}${h.sub_role?" · "+h.sub_role:""}`,
  img:heroImg(h),hay:slug([h.name,h.key,h.role_official,h.sub_role,
   h.secondary_profile?.real_name?.value||""].join(" "))}));
 CATALOG.forEach(m=>items.push({group:"Mapas",kind:"map",key:m.name,title:m.name,
  sub:m.mode,img:thumbOf(m),hay:slug(m.name+" "+m.mode)}));
 Object.entries(DATA.callouts||{}).forEach(([mapName,v])=>{
  (v?.pontos||[]).filter(p=>p.tipo==="callout").forEach(p=>items.push({
   group:"Callouts",kind:"callout",key:mapName,title:p.rotulo,
   sub:`${mapName}${p.etapa_ou_lado?" · "+p.etapa_ou_lado:""}`,
   point:p,hay:slug(p.rotulo+" "+mapName)}));});
 GLOSSARY.forEach(([term,def])=>items.push({group:"Glossário",kind:"glossary",
  key:term,title:term,sub:def,hay:slug(term+" "+def)}));
 return items.concat(globalSearchExtra);}
function globalSearchResults(q){
 const needle=slug(q||"");if(!needle)return[];
 if(!globalSearchItems||globalSearchItems.length<60)globalSearchItems=buildGlobalSearchIndex();
 const score=it=>it.hay.startsWith(needle)?0:it.hay.includes(" "+needle)?1:it.hay.includes(needle)?2:9;
 const caps={Heróis:6,Mapas:6,Callouts:8,Glossário:5,Deadlock:5,Fortnite:5,"Marvel Rivals":5,"League of Legends":5,"Dead by Daylight":5,Valorant:5,"Counter-Strike 2":5},seen={};
 return globalSearchItems.map(it=>[score(it),it]).filter(([s])=>s<9)
  .sort((a,b)=>a[0]-b[0]||a[1].title.localeCompare(b[1].title))
  .map(([,it])=>it).filter(it=>(seen[it.group]=(seen[it.group]||0)+1)<=caps[it.group]);}
function openGlobalSearchResult(it){
 closeGlobalSearch();if(!it)return;
 if(it.kind==="hero"){show("heroes");renderHeroesPage();heroDetail(it.key);}
 else if(it.kind==="map"){const m=CATALOG.find(x=>x.name===it.key);if(m)openBoard(m);}
 else if(it.kind==="callout"){const m=CATALOG.find(x=>x.name===it.key);if(!m)return;
  openBoard(m);layers.callouts=true;syncQuick();renderOverlay();
  coachMarkers=[{x:it.point.x,y:it.point.y,label:it.title}];renderOverlay();
  setTimeout(()=>info(it.title,[it.sub,"Callout destacado no mapa."]),60);}
 else if(it.kind==="game"){if(window.OTCGames)window.OTCGames.pickGame(it.game,"heroes");}
 else if(it.kind==="glossary"){openGlossary();
  setTimeout(()=>{document.querySelectorAll("#glossary-dialog .glossary-item").forEach(el=>{
   const hit=el.querySelector("b")?.textContent===it.key;
   el.classList.toggle("glossary-hit",hit);
   if(hit)el.scrollIntoView({block:"center"});});},60);}}
function closeGlobalSearch(){document.querySelector("#global-search")?.remove();}
function openGlobalSearch(){
 loadGlobalSearchExtra();
 closeGlobalSearch();
 const ov=document.createElement("div");ov.id="global-search";ov.className="picker-overlay gs-overlay";
 ov.innerHTML=`<div class="picker gs-picker" role="dialog" aria-modal="true" aria-label="Busca global">
  <header><h4>Busca global</h4><span class="gs-kbd"><kbd>↑</kbd><kbd>↓</kbd> navegar · <kbd>Enter</kbd> abrir · <kbd>Esc</kbd> fechar</span>
  <button type="button" class="picker-close" aria-label="Fechar">×</button></header>
  <input type="search" class="picker-search gs-input" placeholder="Buscar em todos os jogos: herói, mapa, item, killer…" aria-label="Buscar herói, mapa, callout ou termo" autocomplete="off">
  <div class="gs-results" role="listbox" aria-label="Resultados da busca"></div></div>`;
 document.body.appendChild(ov);
 const input=ov.querySelector(".gs-input"),box=ov.querySelector(".gs-results");
 const draw=()=>{
  globalSearchFlat=globalSearchResults(input.value);
  globalSearchSel=Math.min(globalSearchSel,Math.max(0,globalSearchFlat.length-1));
  if(!slug(input.value)){box.innerHTML=`<p class="muted gs-empty">Digite para buscar nos 9 jogos: heróis, mapas, itens, killers, callouts e glossário.</p>`;return;}
  if(!globalSearchFlat.length){box.innerHTML=`<p class="muted gs-empty">Nada encontrado para essa busca.</p>`;return;}
  let lastGroup="",idx=-1;
  box.innerHTML=globalSearchFlat.map(it=>{idx++;
   const head=it.group!==lastGroup?`<p class="gs-group">${it.group}</p>`:"";lastGroup=it.group;
   return `${head}<button type="button" role="option" aria-selected="${idx===globalSearchSel}"
    class="gs-item ${idx===globalSearchSel?"sel":""}" data-gs="${idx}">
    ${it.img?`<img src="${it.img}" alt="" loading="lazy">`:`<span class="gs-ico" aria-hidden="true">${esc(it.title.slice(0,1))}</span>`}
    <span class="gs-txt"><b>${esc(it.title)}</b><small>${esc(it.sub)}</small></span>
    <span class="gs-kind">${it.group}</span></button>`;}).join("");
  box.querySelectorAll("[data-gs]").forEach(b=>b.onclick=()=>
   openGlobalSearchResult(globalSearchFlat[+b.dataset.gs]));
  box.querySelector(".gs-item.sel")?.scrollIntoView({block:"nearest"});};
 input.oninput=()=>{globalSearchSel=0;draw();};
 input.onkeydown=e=>{
  if(e.key==="ArrowDown"){e.preventDefault();globalSearchSel=Math.min(globalSearchFlat.length-1,globalSearchSel+1);draw();}
  else if(e.key==="ArrowUp"){e.preventDefault();globalSearchSel=Math.max(0,globalSearchSel-1);draw();}
  else if(e.key==="Enter"){e.preventDefault();openGlobalSearchResult(globalSearchFlat[globalSearchSel]);}
  else if(e.key==="Escape"){e.preventDefault();closeGlobalSearch();}};
 ov.querySelector(".picker-close").onclick=closeGlobalSearch;
 ov.onclick=e=>{if(e.target===ov)closeGlobalSearch();};
 draw();input.focus();}
function bindGlobalSearch(){
 const btn=document.querySelector("#global-search-btn");
 if(btn&&!btn.dataset.bound){btn.dataset.bound="1";btn.onclick=openGlobalSearch;}
 if(document.__otcGsBound)return;document.__otcGsBound=true;
 document.addEventListener("keydown",e=>{
  const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||"")
   ||document.activeElement?.isContentEditable;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openGlobalSearch();}
  else if(e.key==="/"&&!typing){e.preventDefault();openGlobalSearch();}});}
bindGlobalSearch();

// ---------- Counters por herói inimigo + ult tracker (time inimigo compartilhado) ----------
const enemySlots=()=>FORMATS[format].total;
function enemyTeam(){
 const saved=storedJson("otc-enemy-team",[],Array.isArray)
  .filter(k=>typeof k==="string"&&heroByKey(k));
 return Array.from({length:enemySlots()},(_,i)=>saved[i]||undefined);}
function saveEnemyTeam(team){
 localStorage.setItem("otc-enemy-team",JSON.stringify(team.filter(Boolean)));}
function setEnemySlot(idx,key){
 const team=enemyTeam();team[idx]=key||undefined;saveEnemyTeam(team);
 if(key)ultStateTouch(key);renderComps();}
const kitText=h=>slug([h.sub_role||"",...(h.abilities||[]).map(a=>
 [a.name,a.name_pt,a.name_en,a.description,a.description_pt,a.description_en].join(" ")),
 h.ultimate?.name,h.ultimate?.name_pt,h.ultimate?.description,h.ultimate?.description_pt].join(" "));
const KIT_TRAITS=[
 ["controle",/(stun|atordo|sleep|dormir|hack|silenc|slow|lentid|freeze|congel|root|enraiz|knockback|empurr|pull|puxa|gravi|armadilha|trap|concuss)/,"controle para interromper a entrada"],
 ["barreira",/(barrier|barreira|shield|escudo|matrix|matriz|deflect|reflet|immortal|imortal|invulner|damage reduction|reduz.*dano|reducao de dano)/,"defesa para absorver a janela inimiga"],
 ["anti-cura",/(anti-heal|anti cura|impede.*cura|bloqueia.*cura|grenade|granada biotica|biotic grenade)/,"pressão contra a cura inimiga"],
 ["limpeza",/(cleanse|limpa|purif|remove.*efeito|desfaz)/,"limpeza de efeitos para o time"],
 ["mobilidade-kit",/(dash|teleport|blink|voo|flight|jump|salto|grappl|gancho|wall climb|escala|fade|transloc)/,"mobilidade no kit para reposicionar"]];
function kitTraits(h){const t=kitText(h);return KIT_TRAITS.filter(([,re])=>re.test(t));}
function enemyProfile(keys){
 const hs=keys.filter(Boolean).map(heroByKey).filter(Boolean);
 const avg=k=>{const vs=hs.map(h=>paramOf(h,k)).filter(v=>v!=null);
  return vs.length?vs.reduce((a,b)=>a+b,0)/vs.length:0;};
 return{hs,n:hs.length,mobilidade:avg("mobilidade"),dano:avg("dano"),cura:avg("cura"),
  utilidade:avg("utilidade"),sobrevivencia:avg("sobrevivencia"),alcance:avg("alcance"),
  ult:avg("impacto_ult")};}
// Nota de leitura (tendência), derivada só de parâmetros 1–5 e palavras do kit.
function counterScore(h,prof){
 if(!prof.n)return{score:0,reasons:[]};
 const p=k=>paramOf(h,k)??3;let score=0;const reasons=[];
 const add=(v,why)=>{score+=v;if(v>=1.1&&why)reasons.push(why);};
 if(prof.mobilidade>=3.4){add((p("utilidade")-3)*1.1,"Utilidade alta para punir a mobilidade inimiga");
  add((p("sobrevivencia")-3)*.8,"Sobrevive à entrada rápida inimiga");}
 if(prof.alcance>=3.4){add((p("mobilidade")-3)*1.2,"Mobilidade para fechar distância contra o alcance inimigo");
  add((p("alcance")-3)*.7,"Alcance para responder nos mesmos ângulos");}
 if(prof.alcance<=2.4&&prof.dano>=3.2){add((p("alcance")-3)*1.2,"Alcance para manter distância do dano curto inimigo");
  add((p("mobilidade")-3)*.8,"Mobilidade para não ser alcançado no corpo a corpo");}
 if(prof.cura>=3.4){add((p("dano")-3)*1.1,"Dano alto para furar a cura inimiga");}
 if(prof.ult>=3.8){add((p("utilidade")-3)*.9,"Utilidade para responder às ultimates inimigas");
  add((p("sobrevivencia")-3)*.6,"Sobrevivência para atravessar a janela de ultimates");}
 if(prof.dano>=3.6)add((p("sobrevivencia")-3)*.7,"Aguenta o dano alto do time inimigo");
 kitTraits(h).forEach(([id,,why])=>{
  if(id==="controle"&&prof.mobilidade>=3.2)add(1.2,"Kit com "+why);
  if(id==="barreira"&&(prof.dano>=3.4||prof.ult>=3.8))add(1.1,"Kit com "+why);
  if(id==="anti-cura"&&prof.cura>=3.2)add(1.4,"Kit com "+why);
  if(id==="limpeza"&&prof.utilidade>=3.4)add(1,"Kit com "+why);
  if(id==="mobilidade-kit"&&prof.alcance>=3.4)add(.9,"Kit com "+why);});
 score+=archScore(h,heroArch(h))*.08;
 return{score,reasons:[...new Set(reasons)].slice(0,3)};}
function counterRanking(prof,{role="",exclude=new Set()}={}){
 const pool=poolSet();
 return DATA.herois.heroes.filter(h=>(!role||h.role_official===role)&&!exclude.has(h.key))
  .map(h=>{const c=counterScore(h,prof);
   return{h,score:c.score+(pool.has(h.key)?2.4:0),base:c.score,reasons:c.reasons,pool:pool.has(h.key)};})
  .sort((a,b)=>b.score-a.score);}
function suggestedCounterComp(prof){
 const slots=format==="6v6-aberta"?{Tank:2,Damage:2,Support:2}:FORMATS[format].limits;
 const out=[],used=new Set();
 for(const role of["Tank","Damage","Support"]){
  counterRanking(prof,{role,exclude:used}).slice(0,slots[role])
   .forEach(x=>{out.push(x);used.add(x.h.key);});}
 return out;}
function openEnemyPicker(idx){
 closeHeroPicker();
 const team=enemyTeam(),ov=document.createElement("div");
 ov.id="hero-picker";ov.className="picker-overlay";
 ov.innerHTML=`<div class="picker" role="dialog" aria-modal="true" aria-label="Escolher herói inimigo">
  <header><h4>Herói inimigo ${idx+1}</h4><button type="button" class="picker-close" aria-label="Fechar">×</button></header>
  <input type="search" class="picker-search" placeholder="Buscar herói…" aria-label="Buscar herói">
  <div class="chips picker-roles">${["","Tank","Damage","Support"].map(r=>
   `<button type="button" data-prole="${r}" class="${r===""?"on":""}">${r?ROLE_PT[r]:"Todos"}</button>`).join("")}</div>
  <div class="picker-grid"></div>
  <button type="button" class="picker-clear">Limpar slot</button></div>`;
 document.body.appendChild(ov);
 let role="",q="";
 const draw=()=>{const list=DATA.herois.heroes.filter(h=>(!role||h.role_official===role)
   &&slug(h.name).includes(slug(q)));
  ov.querySelector(".picker-grid").innerHTML=list.map(h=>
   `<button type="button" class="picker-hero ${team.includes(h.key)?"in-comp":""} ${team[idx]===h.key?"sel":""}" data-pick="${h.key}">
    <img src="${heroImg(h)}" alt="" loading="lazy"><b>${esc(h.name)}</b>
    <small>${ROLE_PT[h.role_official]||h.role_official}</small></button>`).join("")
   ||`<p class="muted">Nenhum herói encontrado.</p>`;
  ov.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{
   setEnemySlot(idx,b.dataset.pick);closeHeroPicker();});};
 ov.querySelector(".picker-search").oninput=e=>{q=e.target.value;draw();};
 ov.querySelectorAll("[data-prole]").forEach(b=>b.onclick=()=>{role=b.dataset.prole;
  ov.querySelectorAll("[data-prole]").forEach(x=>x.classList.toggle("on",x===b));draw();});
 ov.querySelector(".picker-close").onclick=closeHeroPicker;
 ov.querySelector(".picker-clear").onclick=()=>{setEnemySlot(idx,undefined);closeHeroPicker();};
 ov.onclick=e=>{if(e.target===ov)closeHeroPicker();};
 draw();ov.querySelector(".picker-search").focus();}
function enemySlotsHtml(team){
 return `<div class="enemy-slots">${team.map((key,i)=>{const h=heroByKey(key);
  return h?`<button type="button" class="comp-slot filled enemy-slot" data-enemy-slot="${i}" title="Trocar ${esc(h.name)}">
    <img src="${heroImg(h)}" alt=""><span class="comp-slot-txt"><b>${esc(h.name)}</b>
    <small>${ROLE_PT[h.role_official]||h.role_official} · ${ARCH[heroArch(h)].name}</small></span>
    <span class="comp-slot-swap" aria-hidden="true">⇄</span></button>`
   :`<button type="button" class="comp-slot empty enemy-slot" data-enemy-slot="${i}">
    <span class="comp-slot-plus" aria-hidden="true">+</span>
    <span class="comp-slot-txt"><b>Inimigo ${i+1}</b><small>Toque para escolher</small></span></button>`;}).join("")}</div>`;}
function counterCard(x,extra=""){
 return `<article class="counter-card">${heroChip(x.h.key)}
  <span class="counter-score" title="Nota de leitura por parâmetros e kit">nota ${x.score.toFixed(1)}</span>
  ${x.pool?'<span class="tag pool-tag">seu pool</span>':""}
  <p>${esc(x.reasons.join(" · ")||"Equilíbrio geral de parâmetros contra esse time.")}${extra}</p></article>`;}
function countersHtml(){
 const team=enemyTeam(),prof=enemyProfile(team),pool=poolSet();
 if(!prof.n)return `<section class="panel" id="counters-panel">
  <div class="panel-head"><h3>Counters por herói inimigo</h3>
  <span class="muted">Monte o time inimigo e receba trocas priorizando seu pool</span></div>
  ${enemySlotsHtml(team)}
  <p class="muted">Escolha pelo menos um herói inimigo para gerar counters, composição sugerida e trocas.</p></section>`;
 const suggested=suggestedCounterComp(prof);
 const poolPicks=counterRanking(prof).filter(x=>x.pool).slice(0,5);
 const swaps=[];
 (compA||[]).forEach((key,i)=>{const cur=heroByKey(key);if(!cur)return;
  const best=counterRanking(prof,{role:cur.role_official,
   exclude:new Set((compA||[]).filter(Boolean))})[0];
  const curScore=counterScore(cur,prof).score+(pool.has(key)?2.4:0);
  if(best&&best.score>curScore+.8)swaps.push({from:cur,to:best,gain:best.score-curScore});});
 return `<section class="panel" id="counters-panel">
  <div class="panel-head"><h3>Counters por herói inimigo</h3>
  <span class="muted">Leitura por parâmetros e kit · tendência, não garantia</span></div>
  ${enemySlotsHtml(team)}
  <div class="enemy-reading">
   <span>Mobilidade <b>${prof.mobilidade.toFixed(1)}</b></span>
   <span>Dano <b>${prof.dano.toFixed(1)}</b></span>
   <span>Cura <b>${prof.cura.toFixed(1)}</b></span>
   <span>Alcance <b>${prof.alcance.toFixed(1)}</b></span>
   <span>Ultimates <b>${prof.ult.toFixed(1)}</b></span></div>
  <h4>Composição sugerida contra esse time</h4>
  <div class="counter-grid">${suggested.map(x=>counterCard(x)).join("")}</div>
  <div class="arch-actions">
   <button class="primary" id="counter-use">Usar sugerida no montador</button>
   <button id="counter-card-png">Compartilhar card PNG</button>
   <button id="counter-clear">Limpar time inimigo</button></div>
  ${pool.size?`<h4>Melhores trocas do seu pool</h4>
   ${poolPicks.length?`<div class="counter-grid">${poolPicks.map(x=>counterCard(x)).join("")}</div>`
    :`<p class="muted">Nenhum herói do pool pontuou contra esse time.</p>`}`
   :`<p class="muted">Marque heróis em “Meu pool” abaixo para priorizar trocas que você sabe jogar.</p>`}
  ${swaps.length?`<h4>Trocas na sua Composição A atual</h4>
   <ul class="note-good">${swaps.map(s=>`<li>Trocar <b>${esc(s.from.name)}</b> por
    <b>${esc(s.to.h.name)}</b>${s.to.pool?" (seu pool)":""} · ganho de leitura +${s.gain.toFixed(1)}
    ${s.to.reasons.length?"· "+esc(s.to.reasons[0]):""}</li>`).join("")}</ul>`
   :(compA||[]).some(Boolean)?`<p class="muted">Sua Composição A atual já está bem encaixada contra esse time.</p>`:""}
  <h4>Counter por inimigo</h4>
  <div class="counter-by-enemy">${prof.hs.map(e=>{
   const single=enemyProfile([e.key]);
   const top=counterRanking(single).slice(0,3);
   return `<article class="counter-enemy"><div class="counter-enemy-head">${heroChip(e.key)}
    <small>${esc(e.ultimate?.name_pt||e.ultimate?.name||"")}</small></div>
    ${top.map(x=>`<p class="counter-line"><b>${esc(x.h.name)}</b>${x.pool?' <span class="tag pool-tag">pool</span>':""}
     <span>${esc(x.reasons[0]||"Parâmetros equilibrados para esse duelo.")}</span></p>`).join("")}</article>`;}).join("")}
  </div></section>`;}
function bindCounters(root){
 root.querySelectorAll("[data-enemy-slot]").forEach(b=>b.onclick=()=>
  openEnemyPicker(+b.dataset.enemySlot));
 const use=root.querySelector("#counter-use");
 if(use)use.onclick=()=>{compA=suggestedCounterComp(enemyProfile(enemyTeam())).map(x=>x.h.key);
  lastCompDiff="";show("heroes");renderHeroesPage();};
 const clear=root.querySelector("#counter-clear");
 if(clear)clear.onclick=()=>{saveEnemyTeam([]);renderComps();};
 const card=root.querySelector("#counter-card-png");
 if(card)card.onclick=()=>shareCompCard({
  title:"Counters · composição sugerida",ally:suggestedCounterComp(enemyProfile(enemyTeam())).map(x=>x.h.key),
  enemy:enemyTeam(),notes:["Sugerida contra o time inimigo montado, priorizando o pool pessoal.",
   "Leitura por parâmetros e kit: tendência, não garantia."]});}

// ---------- Ult tracker ----------
function ultState(){
 const s=storedJson("otc-ult-tracker",{},v=>v&&typeof v==="object"&&!Array.isArray(v));
 return{usedAt:s.usedAt&&typeof s.usedAt==="object"?s.usedAt:{},
  offset:s.offset&&typeof s.offset==="object"?s.offset:{},
  fightStart:Number.isFinite(s.fightStart)?s.fightStart:null,
  fightBase:Number.isFinite(s.fightBase)?s.fightBase:0};}
function saveUltState(s){localStorage.setItem("otc-ult-tracker",JSON.stringify(s));}
function ultStateTouch(key){const s=ultState();if(!(key in s.usedAt))s.usedAt[key]=null;saveUltState(s);}
// Estimativa transparente: custo não publicado no dataset; ciclo base pelo
// impacto da ultimate (avaliação do Coach). Ajustável por herói em ±15s.
function ultCycleSeconds(h){
 const impact=paramOf(h,"impacto_ult")??3;
 return{1:55,2:70,3:85,4:100,5:115}[impact]||85;}
const fmtClock=sec=>{sec=Math.max(0,Math.round(sec));
 return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");};
function ultStatus(h,state=ultState(),now=Date.now()){
 const usedAt=state.usedAt[h.key];
 if(!usedAt)return{kind:"unknown",label:"Sem registro · pode estar pronta"};
 const cycle=ultCycleSeconds(h)+(state.offset[h.key]||0);
 const elapsed=(now-usedAt)/1000,left=cycle-elapsed;
 if(left<=0)return{kind:"ready",label:"Provável pronta",elapsed};
 return{kind:left<=20?"soon":"charging",label:"Estimativa em "+fmtClock(left),elapsed,left,cycle};}
function fightElapsed(state=ultState(),now=Date.now()){
 return state.fightBase+(state.fightStart?(now-state.fightStart)/1000:0);}
function ultTrackerHtml(){
 const team=enemyTeam().filter(Boolean),state=ultState();
 const running=!!state.fightStart;
 return `<section class="panel" id="ult-tracker">
  <div class="panel-head"><h3>Ult tracker inimigo</h3>
  <span class="muted">Estimativa por ciclo médio · ajuste conforme a partida</span></div>
  <div class="ult-controls">
   <span class="fight-clock">Luta <b data-fight-clock>${fmtClock(fightElapsed(state))}</b></span>
   <button id="ult-fight-toggle">${running?"Pausar relógio":"Iniciar relógio"}</button>
   <button id="ult-fight-reset">Reset por luta</button>
   <button id="ult-all-used" ${team.length?"":"disabled"}>Marcar todas como usadas</button>
   <button id="ult-clear">Limpar registros</button></div>
  ${team.length?`<div class="ult-grid">${team.map(key=>{const h=heroByKey(key);
   const st=ultStatus(h,state),cycle=ultCycleSeconds(h)+(state.offset[key]||0);
   const pct=st.kind==="unknown"?0:st.kind==="ready"?100:
    Math.min(100,Math.max(0,st.elapsed/cycle*100));
   return `<article class="ult-card ${st.kind}">
    <div class="ult-head"><img src="${heroImg(h)}" alt="">
     <div><b>${esc(h.name)}</b><small>${esc(h.ultimate?.name_pt||h.ultimate?.name||"Ultimate")}</small></div>
     <span class="ult-state" data-ult-label="${key}">${st.label}</span></div>
    <div class="ult-bar" aria-hidden="true"><i data-ult-bar="${key}" style="width:${pct}%"></i></div>
    <div class="ult-actions">
     <button data-ult-used="${key}">Usou agora</button>
     <button data-ult-adjust="${key}:-15" title="Ultimate volta 15s antes">−15s</button>
     <button data-ult-adjust="${key}:15" title="Ultimate volta 15s depois">+15s</button>
     <span class="muted">ciclo estimado ${fmtClock(cycle)}</span></div></article>`;}).join("")}</div>
   <p class="muted">“Reset por luta” limpa os registros e zera o relógio, mantendo o time inimigo. Sem registro não significa ultimate gasta.</p>`
  :`<p class="muted">Monte o time inimigo em “Counters por herói inimigo” acima; os mesmos heróis aparecem aqui para acompanhar as ultimates.</p>`}
 </section>`;}
function bindUltTracker(root){
 const rerender=()=>renderComps();
 const toggle=root.querySelector("#ult-fight-toggle");
 if(toggle)toggle.onclick=()=>{const s=ultState();
  if(s.fightStart){s.fightBase=fightElapsed(s);s.fightStart=null;}
  else s.fightStart=Date.now();saveUltState(s);rerender();};
 const reset=root.querySelector("#ult-fight-reset");
 if(reset)reset.onclick=()=>{const s=ultState();
  Object.keys(s.usedAt).forEach(k=>s.usedAt[k]=null);
  s.fightBase=0;s.fightStart=Date.now();saveUltState(s);rerender();};
 const all=root.querySelector("#ult-all-used");
 if(all)all.onclick=()=>{const s=ultState(),now=Date.now();
  enemyTeam().filter(Boolean).forEach(k=>s.usedAt[k]=now);saveUltState(s);rerender();};
 const clear=root.querySelector("#ult-clear");
 if(clear)clear.onclick=()=>{localStorage.removeItem("otc-ult-tracker");rerender();};
 root.querySelectorAll("[data-ult-used]").forEach(b=>b.onclick=()=>{
  const s=ultState();s.usedAt[b.dataset.ultUsed]=Date.now();saveUltState(s);rerender();});
 root.querySelectorAll("[data-ult-adjust]").forEach(b=>b.onclick=()=>{
  const[key,delta]=b.dataset.ultAdjust.split(":");const s=ultState();
  s.offset[key]=Math.max(-45,Math.min(60,(s.offset[key]||0)+(+delta)));
  saveUltState(s);rerender();});}
function tickUltTracker(){
 const panel=document.querySelector("#ult-tracker");if(!panel)return;
 const state=ultState(),now=Date.now();
 const clock=panel.querySelector("[data-fight-clock]");
 if(clock)clock.textContent=fmtClock(fightElapsed(state,now));
 panel.querySelectorAll("[data-ult-label]").forEach(el=>{
  const h=heroByKey(el.dataset.ultLabel);if(!h)return;
  const st=ultStatus(h,state,now);el.textContent=st.label;
  const card=el.closest(".ult-card");
  if(card)card.className="ult-card "+st.kind;
  const bar=panel.querySelector(`[data-ult-bar="${h.key}"]`);
  if(bar){const cycle=ultCycleSeconds(h)+(state.offset[h.key]||0);
   bar.style.width=(st.kind==="unknown"?0:st.kind==="ready"?100:
    Math.min(100,Math.max(0,st.elapsed/cycle*100)))+"%";}});}
const ultTimer=setInterval(tickUltTracker,1000);ultTimer?.unref?.();
// ---------- Card PNG compartilhável (Discord/WhatsApp) ----------
function loadCardImage(src){return new Promise(resolve=>{
 const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src;});}
function wrapCardText(ctx,text,x,y,maxWidth,lineHeight,maxLines=3){
 const words=String(text||"").split(/\s+/).filter(Boolean);let line="",lines=0;
 for(const w of words){const test=line?line+" "+w:w;
  if(ctx.measureText(test).width>maxWidth&&line){
   ctx.fillText(line,x,y);y+=lineHeight;lines++;line=w;
   if(lines>=maxLines)return y;}
  else line=test;}
 if(line&&lines<maxLines){ctx.fillText(line,x,y);y+=lineHeight;}
 return y;}
async function shareCompCard({title="Estratégia",map="",ally=[],enemy=[],notes=[]}={}){
 const t=s=>window.OTC_I18N?.t?window.OTC_I18N.t(s):s;
 const W=1200,H=630,c=document.createElement("canvas");c.width=W;c.height=H;
 const ctx=c.getContext("2d");
 ctx.fillStyle="#11151D";ctx.fillRect(0,0,W,H);
 ctx.fillStyle="#F99E1A";ctx.fillRect(0,0,W,10);
 if(map){const m=CATALOG.find(x=>x.name===map);
  if(m){const bg=await loadCardImage(thumbOf(m));
   if(bg){ctx.globalAlpha=.32;ctx.drawImage(bg,620,0,580,H);ctx.globalAlpha=1;
    const grad=ctx.createLinearGradient(560,0,1200,0);
    grad.addColorStop(0,"rgba(17,21,29,1)");grad.addColorStop(1,"rgba(17,21,29,.25)");
    ctx.fillStyle=grad;ctx.fillRect(560,0,640,H);}}}
 ctx.fillStyle="#F99E1A";ctx.font="700 24px system-ui,sans-serif";
 ctx.fillText("NEXUS MERIDIAN",56,64);
 ctx.fillStyle="#E8EDF5";ctx.font="800 46px system-ui,sans-serif";
 let y=wrapCardText(ctx,t(title),56,122,760,52,2);
 ctx.fillStyle="#9AA5BD";ctx.font="500 24px system-ui,sans-serif";
 ctx.fillText([map,FORMATS[format].label].filter(Boolean).join(" · "),56,y+6);y+=52;
 const drawTeam=async(keys,label,color,y0)=>{
  const hs=keys.filter(Boolean).map(heroByKey).filter(Boolean);
  if(!hs.length)return y0;
  ctx.fillStyle=color;ctx.font="700 22px system-ui,sans-serif";ctx.fillText(t(label),56,y0);
  let x=56;const yy=y0+16;
  for(const h of hs.slice(0,6)){
   ctx.fillStyle="#1C2430";ctx.beginPath();ctx.roundRect(x,yy,104,128,14);ctx.fill();
   ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
   const img=await loadCardImage(heroImg(h));
   if(img){ctx.save();ctx.beginPath();ctx.roundRect(x+12,yy+10,80,80,40);ctx.clip();
    ctx.drawImage(img,x+12,yy+10,80,80);ctx.restore();}
   ctx.fillStyle="#E8EDF5";ctx.font="700 17px system-ui,sans-serif";ctx.textAlign="center";
   ctx.fillText(h.name,x+52,yy+112,96);ctx.textAlign="left";x+=118;}
  return yy+150;};
 y=await drawTeam(ally,"Nosso time","#35A7D8",y);
 y=await drawTeam(enemy,"Time inimigo","#E85D5D",y);
 ctx.fillStyle="#C8D3E2";ctx.font="500 22px system-ui,sans-serif";
 for(const note of notes.slice(0,3)){if(y>H-70)break;y=wrapCardText(ctx,"• "+t(note),56,y+8,1040,28,2);}
 ctx.fillStyle="#7E8AA3";ctx.font="500 19px system-ui,sans-serif";
 ctx.fillText(t("Projeto de fã, sem afiliação com a Blizzard."),56,H-34);
 const blob=await new Promise(r=>c.toBlob(r,"image/png"));
 if(!blob)return;
 const fileName=slug(title)+"-card.png";
 try{
  const file=new File([blob],fileName,{type:"image/png"});
  if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:t(title)});return;}
 }catch(err){if(err?.name==="AbortError")return;}
 download(fileName,blob);}
