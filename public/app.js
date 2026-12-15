"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const slug = s => s.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

// Catalogo: [nome, modo, tipo] tipo: sb=classico StatBanana | ref=overhead wiki | foto=melhorado OTC
const CATALOG = [
 ["Blizzard World","Híbrido","sb"],["Busan","Controle","sb"],["Dorado","Escolta","sb"],
 ["Eichenwalde","Híbrido","sb"],["Hanamura","Assalto","sb"],["Havana","Escolta","sb"],
 ["Hollywood","Híbrido","sb"],["Horizon Lunar Colony","Assalto","sb"],["Ilios","Controle","sb"],
 ["Junkertown","Escolta","sb"],["Kings Row","Híbrido","sb"],["Lijiang Tower","Controle","sb"],
 ["Nepal","Controle","sb"],["Numbani","Híbrido","sb"],["Oasis","Controle","sb"],
 ["Paris","Assalto","sb"],["Rialto","Escolta","sb"],["Route 66","Escolta","sb"],
 ["Temple of Anubis","Assalto","sb"],["Volskaya","Assalto","sb"],["Watchpoint Gibraltar","Escolta","sb"],
 ["Suravasa","Flashpoint","ref"],["New Junk City","Flashpoint","ref"],["Hanaoka","Clash","ref"],
 ["Throne of Anubis","Clash","ref"],["Esperança","Push","ref"],["New Queen Street","Push","ref"],
 ["Colosseo","Push","ref"],["Shambali Monastery","Escolta","ref"],
 ["Circuit Royal","Escolta","foto"],["Midtown","Híbrido","foto"],["Paraíso","Híbrido","foto"],
 ["Runasapi","Push","foto"],["Aatlis","Flashpoint","foto"],["Antarctic Peninsula","Controle","foto"],
 ["Samoa","Controle","foto"],["Neon Junction","Híbrido","foto"],["Grímsvötn","Escolta","foto"],
 ["Arena Victoriae","Stadium","foto"],["Gogadoro","Stadium","foto"],["Place Lacroix","Stadium","foto"],
 ["Redwood Dam","Stadium","foto"],["Powder Keg Mine","Stadium","foto"],["Thames District","Stadium","foto"],
 ["Wuxing University","Stadium","foto"],["Serenza","Stadium","foto"],
 ["Malevento","Arcade","foto"],["Kanezaka","Arcade","foto"],["Petra","Arcade","foto"],
 ["Château Guillard","Arcade","foto"],["Ayutthaya","Arcade","foto"],["Black Forest","Arcade","foto"],
 ["Castillo","Arcade","foto"],["Necropolis","Arcade","foto"],["Ecopoint Antarctica","Arcade","foto"],
 ["Talantis","Evento","foto"],["Underworld","Evento","foto"],["Gothenburg","Evento","foto"],
 ["Estádio das Rãs","Lúcioball","foto"],["Busan Stadium","Lúcioball","foto"],["Sydney Harbour Arena","Lúcioball","foto"],
 ["Practice Range","Treino","foto"],["Workshop Expanse","Workshop","foto"],["Workshop Chamber","Workshop","foto"],
 ["Workshop Green Screen","Workshop","foto"],["Workshop Island","Workshop","foto"],
].map(([name, mode, kind]) => ({ name, mode, kind, slug: slug(name) }));

const REF_IMG = { "Suravasa":"ref-suravasa-topdown","New Junk City":"ref-new-junk-city-topdown",
 "Hanaoka":"ref-hanaoka-topdown","Throne of Anubis":"ref-throne-of-anubis-topdown",
 "Esperança":"ref-esperanca-topdown","New Queen Street":"ref-new-queen-street-topdown",
 "Colosseo":"ref-colosseo-topdown","Shambali Monastery":"ref-shambali-monastery-topdown" };
const thumbOf = m => `/maps/${m.slug}-thumb.webp`;
const viewsOf = m => m.kind === "sb"
  ? [["High", `/maps/${m.slug}-high.webp`], ["Annotated", `/maps/${m.slug}-annotated.webp`]]
  : m.kind === "ref"
  ? [["Mapa", `/maps/${REF_IMG[m.name]}.webp`], ["Capa OTC", `/maps/${m.slug}-principal.webp`]]
  : [["Principal", `/maps/${m.slug}-principal.webp`]];

let DATA = { pontos:{}, callouts:{}, hg:{ mapas:{} }, herois:{ heroes:[] } };
let cur = null, layers = {}, hgParts = new Set(), pins = [], drawings = [], undoStack = [];
let tool = "move", team = "ally", selHero = null, zoom = 1;

async function loadData() {
  const [p,c,h,he] = await Promise.all(["pontos","callouts","high-grounds","herois"]
    .map(n => fetch(`/data/${n}.json`).then(r => r.json())));
  DATA = { pontos:p, callouts:c, hg:h, herois:he };
}
function show(view) {
  ["library","board","heroes","strategies"].forEach(v => $("#view-"+v).hidden = v !== view);
  $$("nav button").forEach(b => b.classList.toggle("active", b.dataset.view === view));
}
$$("nav button").forEach(b => b.onclick = () => { show(b.dataset.view); if (b.dataset.view==="strategies") loadStrategies(); });

// ---------- Biblioteca ----------
function renderLibrary() {
  const q = slug($("#search").value), mode = $("#mode-filters .on")?.dataset.mode || "";
  $("#map-grid").innerHTML = CATALOG
    .filter(m => (!mode || m.mode === mode) && (!q || slug(m.name).includes(q)))
    .map(m => `<button class="card" data-map="${m.name}"><img loading="lazy" src="${thumbOf(m)}" alt="">
      <div class="meta"><b>${m.name}</b><small>${m.mode}</small></div></button>`).join("");
  $$("#map-grid .card").forEach(c => c.onclick = () => openBoard(CATALOG.find(m => m.name === c.dataset.map)));
}
$("#search").oninput = renderLibrary;
$("#mode-filters").innerHTML = ["", ...new Set(CATALOG.map(m => m.mode))]
  .map((m,i) => `<button data-mode="${m}" class="${i===0?"on":""}">${m || "Todos"}</button>`).join("");
$$("#mode-filters button").forEach(b => b.onclick = () => {
  $$("#mode-filters button").forEach(x => x.classList.toggle("on", x === b)); renderLibrary();
});

// ---------- Board ----------
function hgList() { return (DATA.hg.mapas[cur.name]?.high_grounds || []).filter(h => h.x != null); }
function partOf(h) {
  const s = String(h.submapa_ou_etapa || h.part || "").toLowerCase();
  if (/\b(a|1|inicial|ponto a)\b/.test(s)) return "Parte 1";
  if (/\b(b|2|meio)\b/.test(s)) return "Parte 2";
  if (/\b(c|3|final)\b/.test(s)) return "Parte 3";
  return "Geral";
}
function openBoard(m, state) {
  cur = m; layers = { hg:false, kits:false, spawns:false, objectives:false, callouts:false, routes:false, cover:false };
  hgParts = new Set(); pins = state?.pins || []; drawings = state?.drawings || []; undoStack = [];
  if (state?.layers) layers = { ...layers, ...state.layers };
  $("#board-title").textContent = m.name; $("#board-mode").textContent = m.mode;
  const views = viewsOf(m);
  $("#view-switch").innerHTML = views.map(([n],i) => `<button data-i="${i}" class="${i===0?"on":""}">${n}</button>`).join("");
  $$("#view-switch button").forEach(b => b.onclick = () => {
    $$("#view-switch button").forEach(x => x.classList.toggle("on", x === b));
    setMapImg(views[+b.dataset.i][1]);
  });
  setMapImg(views[0][1]);
  const parts = [...new Set(hgList().map(partOf))];
  $("#hg-parts").innerHTML = parts.length > 1
    ? parts.map(p => `<button data-part="${p}">${p} (${hgList().filter(h => partOf(h)===p).length})</button>`).join("") : "";
  $$("#hg-parts button").forEach(b => b.onclick = () => {
    hgParts.has(b.dataset.part) ? hgParts.delete(b.dataset.part) : hgParts.add(b.dataset.part);
    b.classList.toggle("on", hgParts.has(b.dataset.part));
    if (!layers.hg) toggleLayer("hg", true); else renderOverlay();
  });
  syncQuick(); renderPins(); show("board");
}
function setMapImg(src) {
  const img = $("#map-img"); img.src = src;
  img.onload = () => { fitZoom(); renderOverlay(); };
}
function fitZoom() {
  const w = $("#stage-scroll").clientWidth - 4;
  zoom = 1; $("#stage").style.width = w + "px";
}
$("#zoom-fit").onclick = fitZoom;
$("#zoom-in").onclick = () => { zoom = Math.min(3, zoom * 1.25); $("#stage").style.width = ($("#stage-scroll").clientWidth - 4) * zoom + "px"; };
$("#zoom-out").onclick = () => { zoom = Math.max(.4, zoom / 1.25); $("#stage").style.width = ($("#stage-scroll").clientWidth - 4) * zoom + "px"; };
$("#back").onclick = () => show("library");

function syncQuick() {
  $("#q-hg").classList.toggle("on", layers.hg);
  $("#q-hg-count").textContent = hgList().length ? `(${hgList().length})` : "";
  $$(".quick-btn[data-layer]").forEach(b => b.classList.toggle("on", !!layers[b.dataset.layer]));
}
function toggleLayer(name, force) {
  layers[name] = force != null ? force : !layers[name];
  syncQuick(); renderOverlay();
}
$("#q-hg").onclick = () => toggleLayer("hg");
$$(".quick-btn[data-layer]").forEach(b => b.onclick = () => toggleLayer(b.dataset.layer));

const ICON = { kit_pequeno:["✚","#69c77d"], kit_grande:["✚","#2e9e4f"], kit_medico:["✚","#69c77d"],
  spawn_ataque:["A","#35b8d8"], spawn_defesa:["D","#d94a4a"], spawn:["⛺","#a6d8ff"],
  objetivo_captura:["◎","#f5a623"], ponto_controle:["◎","#f5a623"], objetivo_controle:["◎","#f5a623"],
  checkpoint:["◆","#f5a623"], checkpoint_payload:["◆","#f5a623"], fim_payload:["⬣","#f5a623"],
  payload_inicio:["⬣","#35b8d8"], payload_fim:["⬣","#d94a4a"], callout:["✎","#e8eaf6"],
  cobertura:["▦","#9aa5bd"], entrada_principal:["→","#69c77d"], entrada_secundaria:["↗","#a6d8ff"], saida:["←","#f5a623"] };
const layerOfTipo = t => t.startsWith("kit") ? "kits" : t.startsWith("spawn") ? "spawns"
  : (t.includes("objetivo") || t.includes("checkpoint") || t.includes("payload") || t.includes("controle")) ? "objectives"
  : t === "callout" ? "callouts" : t === "cobertura" ? "cover" : null;

function info(title, lines) {
  $("#info-box").innerHTML = `<h3>${title}</h3>` + lines.filter(Boolean)
    .map(l => `<p class="muted">${l}</p>`).join("");
}
window.__info = i => { const h = hgList()[i];
  info("▲ " + (h.nome || h.id), [`Parte: ${partOf(h)} · ${h.submapa_ou_etapa || ""}`,
    h.nivel && "Nível: " + h.nivel, h.acesso && "Acesso: " + h.acesso,
    h.controle && "Controle: " + h.controle, h.linhas_de_visao && "Visão: " + h.linhas_de_visao,
    "Confiança: " + (h.confianca || "?")]); };
window.__pt = (src, i) => { const p = src === "p" ? DATA.pontos[cur.name].pontos[i] : DATA.callouts[cur.name].pontos[i];
  info(p.rotulo || p.tipo, [p.etapa_ou_lado, "Confiança: " + (p.confianca || "?")]); };

function renderOverlay() {
  if (!cur) return;
  const img = $("#map-img"), ar = img.naturalHeight / img.naturalWidth || 1;
  const H = 1000 * ar; $("#overlay").setAttribute("viewBox", `0 0 1000 ${H}`);
  const X = x => x * 1000, Y = y => y * H;
  let s = "";
  if (layers.hg) hgList().forEach((h, i) => {
    if (hgParts.size && !hgParts.has(partOf(h))) return;
    if (h.poligono?.length > 2)
      s += `<polygon points="${h.poligono.map(p => X(p.x)+","+Y(p.y)).join(" ")}" fill="rgba(245,166,35,.35)" stroke="#f5a623" stroke-width="2" class="pt" onclick="__info(${i})"/>`;
    s += `<g class="pt" onclick="__info(${i})"><circle cx="${X(h.x)}" cy="${Y(h.y)}" r="13" fill="#f5a623" stroke="#14100a" stroke-width="2"/><text x="${X(h.x)}" y="${Y(h.y)+5}" text-anchor="middle" font-size="15" font-weight="bold" fill="#14100a">▲</text></g>`;
  });
  const drawPts = (list, src) => (list || []).forEach((p, i) => {
    const lay = layerOfTipo(p.tipo); if (!lay || !layers[lay] || p.x == null) return;
    const [ic, cor] = ICON[p.tipo] || ["•", "#fff"];
    s += `<g class="pt" onclick="__pt('${src}',${i})"><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="12" fill="${cor}" stroke="#14100a" stroke-width="2"/><text x="${X(p.x)}" y="${Y(p.y)+5}" text-anchor="middle" font-size="13" font-weight="bold" fill="#14100a">${ic}</text></g>`;
    if (p.tipo === "callout")
      s += `<text x="${X(p.x)+15}" y="${Y(p.y)+4}" font-size="14" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${(p.rotulo||"").replace(/</g,"")}</text>`;
  });
  drawPts(DATA.pontos[cur.name]?.pontos, "p");
  drawPts(DATA.callouts[cur.name]?.pontos, "c");
  if (layers.routes) (DATA.callouts[cur.name]?.rotas || []).forEach(r => {
    const cor = r.tipo.includes("ataque") ? "#35b8d8" : r.tipo.includes("defesa") ? "#d94a4a" : "#9664d9";
    s += `<polyline points="${r.pontos.map(p => X(p.x)+","+Y(p.y)).join(" ")}" fill="none" stroke="${cor}" stroke-width="4" stroke-dasharray="10 6" opacity=".85"/>`;
  });
  drawings.forEach(d => {
    if (d.kind === "pen") s += `<polyline points="${d.pts.map(p => X(p.x)+","+Y(p.y)).join(" ")}" fill="none" stroke="${d.color}" stroke-width="4" stroke-linecap="round"/>`;
    if (d.kind === "arrow") { const [a,b] = d.pts, ang = Math.atan2(Y(b.y)-Y(a.y), X(b.x)-X(a.x));
      s += `<line x1="${X(a.x)}" y1="${Y(a.y)}" x2="${X(b.x)}" y2="${Y(b.y)}" stroke="${d.color}" stroke-width="4"/>
            <polygon points="${X(b.x)},${Y(b.y)} ${X(b.x)-16*Math.cos(ang-.45)},${Y(b.y)-16*Math.sin(ang-.45)} ${X(b.x)-16*Math.cos(ang+.45)},${Y(b.y)-16*Math.sin(ang+.45)}" fill="${d.color}"/>`; }
  });
  $("#overlay").innerHTML = s;
}

// ---------- Pins e desenho ----------
function renderPins() {
  $("#pins").innerHTML = pins.map((p, i) =>
    `<div class="pin ${p.team}" data-i="${i}" style="left:${p.x*100}%;top:${p.y*100}%" title="${p.hero}"><img src="/heroes/${slug(p.hero)}.webp" alt=""></div>`).join("");
  $$("#pins .pin").forEach(el => {
    el.onpointerdown = e => { e.preventDefault();
      const move = ev => { const r = $("#stage").getBoundingClientRect();
        pins[+el.dataset.i].x = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
        pins[+el.dataset.i].y = Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height));
        el.style.left = pins[+el.dataset.i].x*100+"%"; el.style.top = pins[+el.dataset.i].y*100+"%"; };
      const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
      addEventListener("pointermove", move); addEventListener("pointerup", up);
    };
    el.ondblclick = () => { pins.splice(+el.dataset.i, 1); renderPins(); };
  });
}
let drawing = null;
$("#stage").addEventListener("pointerdown", e => {
  if (e.target.closest(".pin") || e.target.closest(".pt")) return;
  const r = $("#stage").getBoundingClientRect();
  const pt = { x:(e.clientX-r.left)/r.width, y:(e.clientY-r.top)/r.height };
  if (selHero && tool === "move") { pins.push({ hero: selHero, team, ...pt }); renderPins(); return; }
  if (tool === "pen" || tool === "arrow") {
    undoStack.push(JSON.stringify(drawings));
    drawing = { kind: tool, color: $("#draw-color").value, pts: [pt] }; drawings.push(drawing);
  }
  if (tool === "eraser") { undoStack.push(JSON.stringify(drawings));
    drawings = drawings.filter(d => !d.pts.some(p => Math.hypot(p.x-pt.x, p.y-pt.y) < .03)); renderOverlay(); }
});
$("#stage").addEventListener("pointermove", e => {
  if (!drawing) return;
  const r = $("#stage").getBoundingClientRect();
  const pt = { x:(e.clientX-r.left)/r.width, y:(e.clientY-r.top)/r.height };
  if (drawing.kind === "pen") drawing.pts.push(pt); else drawing.pts[1] = pt;
  renderOverlay();
});
addEventListener("pointerup", () => drawing = null);
$$("#draw-tools button").forEach(b => b.onclick = () => {
  tool = b.dataset.tool;
  $$("#draw-tools button").forEach(x => x.classList.toggle("on", x === b));
});
$$("#team-switch button").forEach(b => b.onclick = () => {
  team = b.dataset.team;
  $$("#team-switch button").forEach(x => x.classList.toggle("on", x === b));
});
$("#undo").onclick = () => { if (undoStack.length) { drawings = JSON.parse(undoStack.pop()); renderOverlay(); } };
$("#clear-draw").onclick = () => { undoStack.push(JSON.stringify(drawings)); drawings = []; renderOverlay(); };
$("#clear-pins").onclick = () => { pins = []; renderPins(); };

function renderPalette() {
  const q = slug($("#hero-search").value);
  $("#hero-palette").innerHTML = DATA.herois.heroes
    .filter(h => !q || slug(h.name).includes(q))
    .map(h => `<button data-hero="${h.name}" title="${h.name} (${h.role_official})" class="${selHero===h.name?"sel":""}"><img loading="lazy" src="/heroes/${slug(h.name)}.webp" alt="${h.name}"></button>`).join("");
  $$("#hero-palette button").forEach(b => b.onclick = () => {
    selHero = selHero === b.dataset.hero ? null : b.dataset.hero; renderPalette();
  });
}
$("#hero-search").oninput = renderPalette;

// ---------- Estrategias / export ----------
const stateOf = () => ({ pins, drawings, layers });
$("#save-strat").onclick = async () => {
  const name = $("#strat-name").value.trim() || `${cur.name} — ${new Date().toLocaleString("pt-BR")}`;
  const r = await fetch("/api/strategies", { method:"POST", headers:{ "Content-Type":"application/json" },
    body: JSON.stringify({ name, map: cur.name, state: stateOf() }) });
  $("#save-msg").textContent = r.ok ? "Salva no servidor ✓" : "Erro ao salvar";
};
$("#export-json").onclick = () => download(new Blob([JSON.stringify(
  { app:"overwatch-tactical-coach", name: $("#strat-name").value || cur.name, map: cur.name, state: stateOf() }, null, 1)],
  { type:"application/json" }), slug(cur.name) + "-estrategia.json");
$("#import-json").onchange = async e => {
  const j = JSON.parse(await e.target.files[0].text());
  const m = CATALOG.find(x => x.name === j.map) || cur;
  openBoard(m, j.state);
};
$("#export-png").onclick = async () => {
  const img = $("#map-img"), c = document.createElement("canvas");
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0);
  const svg = new XMLSerializer().serializeToString($("#overlay"));
  const url = URL.createObjectURL(new Blob([svg], { type:"image/svg+xml" }));
  const si = new Image(); await new Promise(r => { si.onload = r; si.src = url; });
  ctx.drawImage(si, 0, 0, c.width, c.height);
  for (const p of pins) { const hi = new Image();
    await new Promise(r => { hi.onload = r; hi.onerror = r; hi.src = `/heroes/${slug(p.hero)}.webp`; });
    const s = c.width * .045, x = p.x * c.width, y = p.y * c.height;
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, s/2, 0, 7); ctx.clip();
    ctx.drawImage(hi, x-s/2, y-s/2, s, s); ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, s/2, 0, 7);
    ctx.strokeStyle = p.team === "enemy" ? "#d94a4a" : "#35b8d8"; ctx.lineWidth = 4; ctx.stroke(); }
  c.toBlob(b => download(b, slug(cur.name) + "-board.png"));
};
function download(blob, name) { const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click(); }

async function loadStrategies() {
  const list = await fetch("/api/strategies").then(r => r.json());
  $("#strat-list").innerHTML = list.length ? list.map(s =>
    `<div class="strat"><b>${s.name}</b><span class="tag">${s.map}</span>
     <small>${new Date(s.createdAt).toLocaleString("pt-BR")}</small><div class="spacer"></div>
     <button data-open="${s.id}">Abrir</button><button data-del="${s.id}">Apagar</button></div>`).join("")
    : "<p class='muted'>Nenhuma estratégia salva ainda. Monte no Board e salve.</p>";
  $$("[data-open]").forEach(b => b.onclick = async () => {
    const s = await fetch("/api/strategies/" + b.dataset.open).then(r => r.json());
    openBoard(CATALOG.find(m => m.name === s.map) || CATALOG[0], s.state);
    $("#strat-name").value = s.name;
  });
  $$("[data-del]").forEach(b => b.onclick = async () => {
    await fetch("/api/strategies/" + b.dataset.del, { method:"DELETE" }); loadStrategies();
  });
}

// ---------- Herois ----------
const PARAMS = [["mobilidade","Mobilidade"],["dificuldade","Dificuldade"],["dano","Dano"],["cura","Cura"],
  ["utilidade","Utilidade"],["sobrevivencia","Sobrevivência"],["alcance","Alcance"],
  ["exigencia_de_mira","Mira"],["impacto_de_ult","Ult"]];
const dots = v => v == null ? "—" : `<span class="dots">${"●".repeat(v)}<i>${"●".repeat(5-v)}</i></span>`;
function renderHeroes() {
  const q = slug($("#hero-page-search").value), role = $("#role-filters .on")?.dataset.role || "";
  $("#hero-grid").innerHTML = DATA.herois.heroes
    .filter(h => (!role || h.role_official === role) && (!q || slug(h.name).includes(q)))
    .map(h => `<button class="card hero-card" data-hero="${h.name}"><img loading="lazy" src="/heroes/${slug(h.name)}.webp" alt="">
      <div class="meta"><b>${h.name}</b><small>${h.role_official} · ${h.sub_role || ""}</small></div></button>`).join("");
  $$("#hero-grid .card").forEach(c => c.onclick = () => heroDetail(c.dataset.hero));
}
function heroDetail(name) {
  const h = DATA.herois.heroes.find(x => x.name === name); if (!h) return;
  const p = h.parameters || {};
  const val = k => (p[k] && typeof p[k] === "object") ? p[k].valor : p[k];
  $("#hero-detail").innerHTML = `<h2>${h.name}</h2><p class="muted">${h.role_official} · ${h.sub_role || ""}
    ${h.health?.total ? "· Vida total " + h.health.total : ""}</p>
    ${PARAMS.map(([k,label]) => val(k) != null ? `<p title="${(p[k]?.justificativa||"").replace(/"/g,"")}">${label}: ${dots(val(k))}</p>` : "").join("")}
    <p class="muted">Parâmetros 1–5: avaliação do Coach derivada dos dados oficiais da Blizzard.</p>
    <h3>Habilidades</h3>${(h.abilities||[]).map(a => `<p><b>${a.name}</b> — ${a.description||""}</p>`).join("")}
    ${h.ultimate ? `<p><b>Ultimate — ${h.ultimate.name}</b>: ${h.ultimate.description||""}</p>` : ""}
    ${h.perks ? `<h3>Perks</h3>
      <p><b>Minor:</b> ${(h.perks.minor||[]).map(x => x.name).join(" · ")}</p>
      <p><b>Major:</b> ${(h.perks.major||[]).map(x => x.name).join(" · ")}</p>` : ""}`;
  $("#hero-detail").scrollIntoView({ behavior:"smooth" });
}
$("#hero-page-search").oninput = renderHeroes;
$("#role-filters").innerHTML = ["","Tank","Damage","Support"]
  .map((r,i) => `<button data-role="${r}" class="${i===0?"on":""}">${r || "Todos"}</button>`).join("");
$$("#role-filters button").forEach(b => b.onclick = () => {
  $$("#role-filters button").forEach(x => x.classList.toggle("on", x === b)); renderHeroes();
});

loadData().then(() => { renderLibrary(); renderPalette(); renderHeroes(); });
