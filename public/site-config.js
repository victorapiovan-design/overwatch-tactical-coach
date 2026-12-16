"use strict";
/* ============================================================
   NOME DO SITE — Nexus Meridian (escolhido pelo Victor em 16/12/2026).
   É a fonte principal: título da aba, logo, página inicial e rodapés
   leem daqui. (Exceção: manifest.webmanifest, <title> de api.html/overlay.html e
   canonical/OG/robots/sitemap são estáticos — atualizar junto.)
   ============================================================ */
window.SITE_CONFIG = {
  name: "Nexus Meridian",
  url: "https://nexus-meridian.up.railway.app",
  tagline: "Mapas, heróis, composições e estratégias dos seus jogos em um só lugar.",
  contactUrl: "https://github.com/victorapiovan-design/overwatch-tactical-coach/issues",
  logo: "/brand/logo.png",
  logoMark: "/brand/logo-mark.png"
};
(function () {
  const cfg = window.SITE_CONFIG;
  const esc = s => String(s ?? "").replace(/[&<>"]/g,
    c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  // Logo: última palavra na cor de destaque (ex.: NEXUS <span>MERIDIAN</span>)
  window.siteLogoHtml = function () {
    const words = cfg.name.toUpperCase().split(/\s+/).filter(Boolean);
    if (words.length < 2) return esc(words[0] || cfg.name.toUpperCase());
    return esc(words.slice(0, -1).join(" ")) + " <span>" + esc(words[words.length - 1]) + "</span>";
  };
  function applySiteName() {
    document.querySelectorAll("[data-site-name]").forEach(el => { el.textContent = cfg.name; });
    document.querySelectorAll("[data-site-tagline]").forEach(el => { el.textContent = cfg.tagline; });
    const logo = document.querySelector(".logo-text");
    if (logo && !document.body.dataset.gameLogo) logo.innerHTML = window.siteLogoHtml();
    if (document.body.classList.contains("landing-mode")) document.title = cfg.name.toUpperCase();
  }
  window.applySiteName = applySiteName;
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", applySiteName);
  else applySiteName();
})();
