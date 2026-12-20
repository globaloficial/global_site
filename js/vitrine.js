window.initPartnerStage = function (scene, partners, join) {
  const tr = (text) => (window.T ? window.T(text) : text);
  const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.172 11L10.808 5.636L12.222 4.222L20 12L12.222 19.778L10.808 18.364L16.172 13H4V11H16.172Z"/></svg>';
  const track = scene.querySelector(".pstage__track");
  const nav = scene.parentElement.querySelector(".pstage__nav");
  const items = [...partners, join];
  const tilt = items.map((_, i) => ({ z: (i % 2 ? 1 : -1) * (2.5 + ((i * 7) % 4) * 0.9), y: ((i * 13) % 5 - 2) * 7 }));
  let pos = 0;
  let target = 0;
  let frame = 0;
  let drag = null;

  const lite = document.documentElement.classList.contains("lite");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const icon = (partner) => {
    if (/\.(mp4|webm|gif)$/.test(partner.icon || "") && (lite || motion.matches)) return `<span class="pcard__icon">${esc(partner.name[0])}</span>`;
    if (/\.(mp4|webm)$/.test(partner.icon || "")) return `<video class="pcard__icon" src="${esc(partner.icon)}" preload="none" muted loop playsinline></video>`;
    if (partner.icon) return `<img class="pcard__icon" loading="lazy" decoding="async" src="${esc(partner.icon)}" alt="" width="68" height="68" draggable="false">`;

    return `<span class="pcard__icon">${esc(partner.name[0])}</span>`;
  };

  const cards = items.map((partner, index) => {
    const last = index === items.length - 1;
    const el = document.createElement("article");

    el.className = last ? "pcard pcard--join pcard3d" : "pcard pcard3d";
    el.innerHTML = `${last ? "" : `<div class="pcard__banner"${partner.banner ? ` data-banner="${esc(partner.banner)}"` : ""}></div>`}<div class="pcard__body">${last ? "" : icon(partner)}<h3>${esc(partner.name)}</h3><p>${esc(partner.description)}</p><a class="btn ${last ? "btn--white" : "btn--ghost"} btn--sm" style="margin:0" href="${esc(partner.invite)}" target="_blank" rel="noopener noreferrer">${esc(tr(partner.label || "Entrar no servidor"))}${arrow}</a></div>`;
    track.append(el);

    return el;
  });

  const links = cards.map(card => card.querySelector("a"));
  const media = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (target.dataset.banner) {
        if (!isIntersecting) continue;
        target.style.backgroundImage = 'url("' + target.dataset.banner + '")';
        media.unobserve(target);
      } else if (isIntersecting && !document.hidden && !motion.matches && !lite) {
        target.play().catch(() => {});
      } else {
        target.pause();
      }
    }
  });
  scene.querySelectorAll("[data-banner],video").forEach(el => media.observe(el));
  const refresh = () => scene.querySelectorAll("video").forEach(el => {
    media.unobserve(el);
    media.observe(el);
  });
  document.addEventListener("visibilitychange", refresh);
  motion.addEventListener("change", refresh);

  const gap = () => (scene.clientWidth < 640 ? scene.clientWidth * 0.62 : 300);

  const paint = () => {
    const step = gap();

    cards.forEach((el, i) => {
      const d = i - pos;
      const a = Math.abs(d);
      const near = Math.max(0, 1 - a);
      const x = d * step;
      const z = -Math.min(a, 4) * 150;
      const rotY = Math.max(-1, Math.min(1, d)) * -34 * Math.min(1, a);
      const rotZ = tilt[i].z * (1 - near);
      const y = tilt[i].y * (1 - near) + a * 6;
      const opacity = Math.max(0, Math.min(1, 1.5 - a * 0.42));

      el.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${(1 + near * 0.06).toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(100 - Math.round(a * 10));
      el.style.pointerEvents = a < 0.5 ? "auto" : "none";
      const index = a < 0.5 ? 0 : -1;
      if (links[i].tabIndex !== index) links[i].tabIndex = index;
      el.classList.toggle("on", a < 0.5);
    });
  };

  const loop = () => {
    frame = 0;
    pos = motion.matches ? target : pos + (target - pos) * (lite ? 0.35 : 0.2);

    if (Math.abs(target - pos) < 0.0008) pos = target;

    paint();
    if (pos !== target) request();
  };

  function request() {
    if (!frame) frame = requestAnimationFrame(loop);
  }

  const go = (index) => {
    target = Math.max(0, Math.min(items.length - 1, Math.round(index)));
    request();
  };

  nav.querySelector("[data-prev]").addEventListener("click", () => go(target - 1));
  nav.querySelector("[data-next]").addEventListener("click", () => go(target + 1));

  scene.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") { event.preventDefault(); go(target + 1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); go(target - 1); }
  });

  scene.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    drag = { x: event.clientX, last: event.clientX, t: performance.now(), start: pos, moved: false, v: 0 };
    scene.classList.add("grab");
  });

  addEventListener("pointermove", (event) => {
    if (!drag) return;

    const dx = event.clientX - drag.x;
    const now = performance.now();

    if (Math.abs(dx) > 6) drag.moved = true;

    drag.v = (event.clientX - drag.last) / Math.max(1, now - drag.t);
    drag.last = event.clientX;
    drag.t = now;

    if (drag.moved) {
      pos = Math.max(-0.4, Math.min(items.length - 0.6, drag.start - dx / gap()));
      target = pos;
      paint();
    }
  });

  addEventListener("pointerup", () => {
    if (!drag) return;

    const moved = drag.moved;
    const push = -drag.v * 260 / gap();

    drag = null;
    scene.classList.remove("grab");

    if (moved) go(pos + push);
  });

  scene.addEventListener("click", (event) => {
    const card = event.target.closest(".pcard3d");
    const index = cards.indexOf(card);

    if (card && index !== Math.round(pos) && !card.classList.contains("on")) {
      event.preventDefault();
      go(index);
    }
  });

  scene.addEventListener("dragstart", (event) => event.preventDefault());
  addEventListener("resize", paint);
  go(Math.min(1, items.length - 1));
  pos = target;
  paint();

  return cards;
};
