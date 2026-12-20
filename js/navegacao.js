(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tr = (text) => (window.T ? window.T(text) : text);
  const lang = () => document.documentElement.lang || "pt-BR";
  const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (text) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.172 11L10.808 5.636L12.222 4.222L20 12L12.222 19.778L10.808 18.364L16.172 13H4V11H16.172Z"/></svg>';

  $$("img[data-plat]").forEach((img) => { img.src = window.PLAT_ICONS[img.dataset.plat]; });

  const totop = $("#totop");
  if (totop) {
    const update = () => totop.classList.toggle("on", scrollY > innerHeight * 0.9);
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  }

  const observer = !reduced && !document.documentElement.classList.contains("lite") && window.IntersectionObserver
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          entry.target.classList.add("fx-enter");
        }
      })
    : null;

  window.Fx = {
    add(list) {
      if (observer) for (const el of list) observer.observe(el);
    }
  };

  window.Util = { $, $$, clamp, smooth, tr, lang, esc, norm, ARROW, reduced };

  window.Fx.add($$("[data-fx]"));
})();
