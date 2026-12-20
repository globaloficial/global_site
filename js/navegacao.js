(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lite = document.documentElement.classList.contains("lite");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tr = (text) => (window.T ? window.T(text) : text);
  const lang = () => document.documentElement.lang || "pt-BR";
  const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (text) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.172 11L10.808 5.636L12.222 4.222L20 12L12.222 19.778L10.808 18.364L16.172 13H4V11H16.172Z"/></svg>';

  $$("img[data-plat]").forEach((img) => { img.src = window.PLAT_ICONS[img.dataset.plat]; });

  const fx = new Set();
  let cur = scrollY;
  let ticking = false;
  let vh = innerHeight;

  const fade = (shift) => {
    if (reduced) return;
    const visiveis = [];
    fx.forEach(el => {
      if (!el.isConnected) { fx.delete(el); return; }
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > 2 * vh) return;
      visiveis.push([el, r]);
    });
    visiveis.forEach(([el, r]) => {
      const up = smooth(r.bottom + shift, 0, vh * 0.4);
      const down = 1 - smooth(r.top + shift, vh * 0.6, vh * 1.0);
      const o = up * down;

      if (o > 0.995) {
        if (el.dataset.fx) {
          el.style.opacity = "";
          el.style.filter = "";
          el.style.translate = "";
          delete el.dataset.fx;
        }

        return;
      }

      el.dataset.fx = "1";
      el.style.opacity = o.toFixed(3);
      if (!lite) el.style.filter = `blur(${((1 - o) * 5).toFixed(1)}px)`;
      el.style.translate = `0 ${((1 - down) * 24 - (1 - up) * 18).toFixed(1)}px`;
    });
  };

  const totop = $("#totop");

  const update = (y) => {
    fade(scrollY - y);
    if (totop) totop.classList.toggle("on", y > vh * 0.9);
  };

  const step = () => {
    ticking = false;
    cur = reduced ? scrollY : cur + (scrollY - cur) * (lite ? 0.22 : 0.085);
    if (Math.abs(scrollY - cur) < 0.4) cur = scrollY;
    update(cur);
    if (cur !== scrollY) request();
  };

  function request() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(step);
  }

  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", () => { vh = innerHeight; request(); });

  window.Fx = {
    add(list) {
      [...list].forEach((el) => fx.add(el));
      update(cur);
    }
  };

  window.Util = { $, $$, clamp, smooth, tr, lang, esc, norm, ARROW, reduced };

  window.Fx.add($$("[data-fx]"));
})();
