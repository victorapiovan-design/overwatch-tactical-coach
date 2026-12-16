"use strict";
/* Contas pessoais: cada cadastro é único e isolado. Sem conta, você está no
   modo convidado (dados só neste navegador + resgatáveis). Com conta, perfil,
   histórico, estratégias, pool, times e replays são só seus, no servidor. */
(() => {
const PERSONAL = {
  "otc-pool":"pool","otc-team-players":"teamPlayers","otc-battletag":"battletag",
  "otc-training-done":"trainingDone","otc-quiz":"quiz","otc-enemy-team":"enemyTeam",
  "otc-ult-tracker":"ultTracker","otc-custom":"customLayers","otc-activity":"activity",
  "otc-tierlist":"tierList","otc-matches":null,"otc-layers":null,"otc-prefs":null,"otc-clip":null,
  "otc-patch-dismissed":null,"otc-game-strategies":"gameStrategies","otc-game-boards":"gameBoards","otc-game-comps":"gameComps",
  "otc-game-notes-deadlock":"gameNotesDeadlock","otc-game-notes-fortnite":"gameNotesFortnite","otc-game-notes-marvel":"gameNotesMarvel","otc-game-notes-lol":"gameNotesLol","otc-game-notes-dbd":"gameNotesDbd"};
const rawGet = Storage.prototype.getItem, rawSet = Storage.prototype.setItem,
      rawRemove = Storage.prototype.removeItem;
const cached = (() => { try { return JSON.parse(rawGet.call(localStorage,"otc-account")||"null"); }
  catch { return null; } })();
window.OTC_ACCOUNT = cached;
const prefix = cached?.id ? `otc-u-${cached.id}-` : "";
let syncTimer = null, syncing = false;
function scheduleSync() {
  if (!cached?.id || syncing) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    const data = {};
    for (const [key, field] of Object.entries(PERSONAL)) {
      if (!field) continue;
      const v = rawGet.call(localStorage, prefix + key);
      if (v == null) continue;
      try { data[field] = field === "battletag" ? v : JSON.parse(v); } catch {}
    }
    try { await fetch("/api/me/data", {method:"PUT", headers:{"Content-Type":"application/json"},
      body: JSON.stringify(data)}); } catch {}
  }, 800);
}
if (prefix) {
  Storage.prototype.getItem = function(k) {
    return rawGet.call(this, k in PERSONAL ? prefix + k : k); };
  Storage.prototype.setItem = function(k, v) {
    rawSet.call(this, k in PERSONAL ? prefix + k : k, v);
    if (k in PERSONAL && PERSONAL[k]) scheduleSync(); };
  Storage.prototype.removeItem = function(k) {
    rawRemove.call(this, k in PERSONAL ? prefix + k : k);
    if (k in PERSONAL && PERSONAL[k]) scheduleSync(); };
}
const escA = s => String(s ?? "").replace(/[&<>"]/g,
  c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function authFetch(path, body) {
  const r = await fetch(path, {method:"POST", headers:{"Content-Type":"application/json"},
    body: JSON.stringify(body || {})});
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || r.status);
  return data;
}
async function pullServerData(user) {
  try {
    const r = await fetch("/api/me/data");
    if (!r.ok) return;
    const data = await r.json();
    syncing = true;
    for (const [key, field] of Object.entries(PERSONAL)) {
      if (!field || !(field in data)) continue;
      rawSet.call(localStorage, `otc-u-${user.id}-${key}`,
        field === "battletag" ? String(data[field]) : JSON.stringify(data[field]));
    }
    syncing = false;
  } catch {}
}
function copyGuestLocal(user) {
  for (const key of Object.keys(PERSONAL)) {
    const v = rawGet.call(localStorage, key);
    if (v != null && rawGet.call(localStorage, `otc-u-${user.id}-${key}`) == null)
      rawSet.call(localStorage, `otc-u-${user.id}-${key}`, v);
  }
}
let guestCounts = null;
function modalHtml(mode) {
  const user = window.OTC_ACCOUNT;
  if (user) return `<h3>Minha conta</h3>
    <p><b>${escA(user.name)}</b><br><span class="muted">${escA(user.email)}</span></p>
    <p class="muted">Seus dados são só seus: perfil, histórico, estratégias, pool, times e replays ficam isolados nesta conta.</p>
    <form id="auth-pw-form" class="player-form">
      <input type="password" id="auth-pw-current" placeholder="Senha atual" autocomplete="current-password" aria-label="Senha atual">
      <input type="password" id="auth-pw-next" placeholder="Nova senha (8+ caracteres)" autocomplete="new-password" aria-label="Nova senha">
      <button type="submit">Trocar senha</button></form>
    <p id="auth-msg" class="muted" role="status"></p>
    <div class="player-form"><button id="auth-logout" class="primary">Sair da conta</button>
    <button id="auth-close">Fechar</button></div>`;
  const guestTotal = guestCounts ? Object.values(guestCounts).reduce((a,b)=>a+b,0) : 0;
  const hasLocal = Object.keys(PERSONAL).some(k => rawGet.call(localStorage,k) != null);
  if (mode === "forgot" || mode === "reset") return `<h3>${mode === "reset" ? "Definir nova senha" : "Recuperar senha"}</h3>
    <p class="muted">${mode === "reset" ? "Use o link recebido para definir uma nova senha. Depois disso, as sessões antigas serão encerradas." : "Informe o e-mail da conta. Se a recuperação por e-mail estiver ativa, enviaremos um link temporário; por segurança, a resposta é a mesma exista ou não uma conta com esse e-mail."}</p>
    <form id="auth-recovery-form" class="player-form">
      ${mode === "reset" ? `<input id="auth-reset-password" type="password" placeholder="Nova senha (8+ caracteres)" autocomplete="new-password" required aria-label="Nova senha">` :
      `<input id="auth-recovery-email" type="email" placeholder="E-mail da conta" autocomplete="email" required aria-label="E-mail da conta">`}
      <button class="primary" type="submit">${mode === "reset" ? "Salvar nova senha" : "Enviar link de recuperação"}</button>
    </form>
    <p id="auth-msg" class="muted" role="status"></p>
    <div class="player-form"><button id="auth-back-login">Voltar para entrar</button><button id="auth-close">Fechar</button></div>`;
  return `<h3>${mode === "register" ? "Criar conta" : "Entrar"}</h3>
    <p class="muted">Cada conta é pessoal e única: seus dados não se misturam com os de ninguém. Sem conta, você usa o modo convidado, com dados só neste navegador.</p>
    <form id="auth-form" class="player-form">
      ${mode === "register" ? `<input id="auth-name" placeholder="Seu nome" autocomplete="name" aria-label="Seu nome">` : ""}
      <input id="auth-email" type="email" placeholder="E-mail" autocomplete="email" required aria-label="E-mail">
      <input id="auth-password" type="password" placeholder="Senha${mode==="register"?" (8+ caracteres)":""}"
        autocomplete="${mode==="register"?"new-password":"current-password"}" required aria-label="Senha">
      ${(guestTotal || hasLocal) ? `<label class="auth-claim"><input type="checkbox" id="auth-claim" checked>
        Trazer para minha conta os dados do modo convidado${guestTotal?` (${guestTotal} itens no servidor)`:""}</label>` : ""}
      ${mode === "login" ? `<button class="auth-forgot" id="auth-forgot" type="button">Esqueci minha senha</button>` : ""}
      <button class="primary" type="submit">${mode === "register" ? "Criar minha conta" : "Entrar"}</button>
    </form>
    <p id="auth-msg" class="muted" role="status"></p>
    <div class="player-form">
      <button id="auth-toggle">${mode === "register" ? "Já tenho conta" : "Criar conta"}</button>
      <button id="auth-close">Fechar</button></div>`;
}
function openAccount(mode = "login") {
  let box = document.querySelector("#auth-modal");
  if (!box) {
    box = document.createElement("div");
    box.id = "auth-modal"; box.className = "auth-modal";
    box.setAttribute("role","dialog"); box.setAttribute("aria-modal","true");
    document.body.appendChild(box);
    box.addEventListener("click", e => { if (e.target === box) box.remove(); });
  }
  box.innerHTML = `<div class="auth-card panel">${modalHtml(mode)}</div>`;
  const msg = t => { const m = box.querySelector("#auth-msg"); if (m) m.textContent = t; };
  box.querySelector("#auth-close").onclick = () => box.remove();
  const forgot = box.querySelector("#auth-forgot");
  if (forgot) forgot.onclick = () => openAccount("forgot");
  const backLogin = box.querySelector("#auth-back-login");
  if (backLogin) backLogin.onclick = () => openAccount("login");
  const recoveryForm = box.querySelector("#auth-recovery-form");
  if (recoveryForm) recoveryForm.onsubmit = async e => {
    e.preventDefault();
    try {
      if (mode === "reset") {
        const token = new URLSearchParams(location.search).get("reset_token") || "";
        await authFetch("/api/auth/reset-password", {token,
          password: box.querySelector("#auth-reset-password").value});
        history.replaceState(null, "", location.pathname + location.hash);
        msg("Senha redefinida. Entre com a nova senha.");
        setTimeout(() => openAccount("login"), 900);
      } else {
        const data = await authFetch("/api/auth/forgot-password",
          {email: box.querySelector("#auth-recovery-email").value});
        msg(data.message || "Se houver uma conta com esse e-mail, o link será enviado.");
      }
    } catch (err) { msg(err.message); }
  };
  const toggle = box.querySelector("#auth-toggle");
  if (toggle) toggle.onclick = () => openAccount(mode === "register" ? "login" : "register");
  const logout = box.querySelector("#auth-logout");
  if (logout) logout.onclick = async () => {
    try { await authFetch("/api/auth/logout"); } catch {}
    rawRemove.call(localStorage, "otc-account");
    location.reload();
  };
  const pwForm = box.querySelector("#auth-pw-form");
  if (pwForm) pwForm.onsubmit = async e => {
    e.preventDefault();
    try { await authFetch("/api/auth/password",
      {current: box.querySelector("#auth-pw-current").value,
       next: box.querySelector("#auth-pw-next").value});
      msg("Senha trocada."); pwForm.reset();
    } catch (err) { msg(err.message); }
  };
  const form = box.querySelector("#auth-form");
  if (form) form.onsubmit = async e => {
    e.preventDefault();
    const claim = box.querySelector("#auth-claim")?.checked;
    msg(mode === "register" ? "Criando conta…" : "Entrando…");
    try {
      const data = await authFetch(mode === "register" ? "/api/auth/register" : "/api/auth/login", {
        name: box.querySelector("#auth-name")?.value || "",
        email: box.querySelector("#auth-email").value,
        password: box.querySelector("#auth-password").value,
        claimGuest: !!claim});
      rawSet.call(localStorage, "otc-account", JSON.stringify(data.user));
      if (claim) copyGuestLocal(data.user);
      await pullServerData(data.user);
      location.reload();
    } catch (err) { msg(err.message); }
  };
  box.querySelector("input")?.focus();
}
window.openAccount = openAccount;
if (new URLSearchParams(location.search).has("reset_token")) {
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", () => openAccount("reset"));
  else openAccount("reset");
}
function mountButton() {
  const right = document.querySelector(".header-right");
  if (!right || document.querySelector("#account-btn")) return;
  const btn = document.createElement("button");
  btn.id = "account-btn"; btn.className = "account-btn";
  btn.textContent = cached?.id ? cached.name : "Entrar";
  btn.title = cached?.id ? "Minha conta" : "Entrar ou criar conta";
  btn.onclick = () => openAccount();
  right.prepend(btn);
}
if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", mountButton);
else mountButton();
// Confere a sessão e traz os dados da conta (outro aparelho, por exemplo).
fetch("/api/auth/me").then(r => r.json()).then(async data => {
  guestCounts = data.guest;
  if (data.user && cached?.id !== data.user.id) {
    rawSet.call(localStorage, "otc-account", JSON.stringify(data.user));
    await pullServerData(data.user);
    location.reload();
  } else if (!data.user && cached?.id) {
    rawRemove.call(localStorage, "otc-account");
    location.reload();
  } else if (data.user) {
    const before = Object.keys(PERSONAL).map(k =>
      rawGet.call(localStorage, prefix + k)).join("|");
    await pullServerData(data.user);
    const after = Object.keys(PERSONAL).map(k =>
      rawGet.call(localStorage, prefix + k)).join("|");
    if (before !== after && !sessionStorage.getItem("otc-auth-synced")) {
      sessionStorage.setItem("otc-auth-synced","1");
      location.reload();
    }
  }
}).catch(() => {});
})();
