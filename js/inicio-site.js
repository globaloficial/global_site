(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const tr = (text) => (window.T ? window.T(text) : text);
  const lang = () => document.documentElement.lang || "pt-BR";

  $$("img[data-plat]").forEach((img) => { img.src = window.PLAT_ICONS[img.dataset.plat]; });

  function initScene() {
    const host = $("#scene");
    const back = $("#sceneb");
    const hero = $("#hero");
    const C = { ink: "#17181b", dk: "#2b2d33", md: "#4b4e57", lt: "#b9bac1", xl: "#e6e6ea", w: "#ffffff", b: "#0330ef" };
    const f = (n) => n.toFixed(1);

    const screen = (x, y, w, h, rot, tilt, channel, lines, k = 1) => {
      const hw = w / 2;
      const hh = h / 2;
      const rows = lines.map(([who, text], i) => {
        const ry = -hh + 40 + i * 31;

        return `<rect x="${f(-hw + 12)}" y="${f(ry)}" width="22" height="22" rx="7" fill="${C.b}"/><text x="${f(-hw + 23)}" y="${f(ry + 15)}" text-anchor="middle" font-size="11" font-weight="700" fill="${C.w}">${who[0].toUpperCase()}</text><rect x="${f(-hw + 42)}" y="${f(ry - 1)}" width="${who.length * 6 + 12}" height="11" rx="5.5" fill="${C.b}"/><text x="${f(-hw + 48)}" y="${f(ry + 7.6)}" font-size="8" font-weight="700" fill="${C.w}">${who}</text><text x="${f(-hw + 42)}" y="${f(ry + 21)}" font-size="10.5" font-weight="500" fill="${C.xl}">${text}</text>`;
      }).join("");

      return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k}) matrix(1 ${tilt} 0 1 0 0)"><rect x="${f(-hw + 9)}" y="${f(-hh + 9)}" width="${w}" height="${h}" rx="16" fill="${C.ink}" stroke="${C.ink}" stroke-width="1.4"/><rect x="${f(-hw)}" y="${f(-hh)}" width="${w}" height="${h}" rx="16" fill="${C.dk}" stroke="${C.ink}" stroke-width="1.4"/><rect x="${f(-hw)}" y="${f(-hh)}" width="${w}" height="26" rx="16" fill="${C.ink}"/><rect x="${f(-hw)}" y="${f(-hh + 14)}" width="${w}" height="12" fill="${C.ink}"/><circle cx="${f(-hw + 15)}" cy="${f(-hh + 13)}" r="4" fill="${C.b}"/><text x="${f(-hw + 26)}" y="${f(-hh + 17)}" font-size="10.5" font-weight="600" fill="${C.xl}">${channel}</text>${rows}<rect x="${f(-hw + 12)}" y="${f(hh - 24)}" width="${w - 24}" height="14" rx="7" fill="${C.ink}"/><circle cx="${f(hw - 19)}" cy="${f(hh - 17)}" r="5" fill="${C.b}"/></g>`;
    };

    const iso = (x, y, z) => [(x - y) * 0.866, (x + y) * 0.5 - z];

    const face = (pts, fill) => `<polygon points="${pts.map((q) => `${f(q[0])},${f(q[1])}`).join(" ")}" fill="${fill}" stroke="${C.ink}" stroke-width="1.3" stroke-linejoin="round"/>`;

    const box = (x, y, z, w, d, h, tone) => {
      const q = (a, b, c) => iso(x + a, y + b, z + c);

      return face([q(0, d, 0), q(w, d, 0), q(w, d, h), q(0, d, h)], tone[1]) + face([q(w, 0, 0), q(w, d, 0), q(w, d, h), q(w, 0, h)], tone[2]) + face([q(0, 0, h), q(w, 0, h), q(w, d, h), q(0, d, h)], tone[0]);
    };

    const WHITE = [C.w, C.xl, C.lt];
    const GREY = [C.md, C.dk, C.ink];
    const BLU = ["#3a59ff", C.b, "#0220b0"];
    const lane = (i) => -75 + i * 75;

    const sceneA = () => {
      const msgs = [0, 1, 2].map((i) => {
        return `<g class="msg" style="animation-delay:${i * 0.9}s">${box(-95, lane(i) - 8, 24, 60, 16, 9, WHITE)}</g>`;
      }).join("");
      const targets = [0, 1, 2].map((i) => box(110, lane(i) - 24, 24, 48, 48, 44, GREY)).join("");

      return `${box(-210, -125, 0, 420, 250, 24, WHITE)}${box(-190, -45, 24, 90, 90, 92, BLU)}${targets}${msgs}`;
    };

    const sceneB = () => {
      const tiles = [["fluxer", -205, 35], ["discord", 120, -165], ["stoat", -40, 85]];
      const lines = tiles.map(([, tx, ty]) => {
        const a = iso(0, 0, 20);
        const b = iso(tx + 40, ty + 40, 20);

        return `<line class="cable" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${C.b}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 11"/>`;
      }).join("");
      const slabs = tiles.map(([plat, tx, ty]) => {
        const c = iso(tx + 40, ty + 40, 34);

        return `${box(tx, ty, 20, 80, 80, 14, WHITE)}<image href="${window.PLAT_ICONS[plat]}" x="-23" y="-23" width="46" height="46" transform="matrix(.866 .5 -.866 .5 ${f(c[0])} ${f(c[1])})"/>`;
      }).join("");

      return `${box(-215, -170, 0, 430, 340, 20, WHITE)}${lines}${slabs}${box(-40, -40, 20, 80, 80, 90, BLU)}`;
    };

    const sceneEls = `<g id="sa" opacity="0" visibility="hidden">${sceneA()}</g><g id="sb" opacity="0" visibility="hidden">${sceneB()}</g>`;

    const stage = (inner, cls, delay) => `<g class="pos" data-slot="${cls}"><g class="nr" data-x="${cls === "l" ? -760 : 760}" data-y="260"><g class="e-pop" style="--d:${delay}s">${inner}</g></g></g>`;

    const CHATS = {
      pt: {
        l: ["bate-papo", [["jota", "bom dia, galera"], ["mari", "bora conectar"], ["jota", "já entrei"], ["leo", "veio lá do Discord"], ["mari", "e do Stoat também"], ["jota", "que massa!"], ["leo", "bem-vindos"]]],
        r: ["comunidade", [["lia", "oi pessoal!"], ["max", "bem-vinda"], ["lia", "vim pelo Global"], ["max", "aqui todo mundo fala"], ["lia", "que legal!"], ["bia", "chega mais"], ["max", "bora conversar"]]]
      },
      en: {
        l: ["chat", [["jota", "good morning, all"], ["mari", "let's connect"], ["jota", "I'm in"], ["leo", "came from Discord"], ["mari", "and from Stoat too"], ["jota", "so cool!"], ["leo", "welcome all"]]],
        r: ["community", [["lia", "hi everyone!"], ["max", "welcome!"], ["lia", "found you via Global"], ["max", "everyone talks here"], ["lia", "so cool!"], ["bia", "come on in"], ["max", "let's chat"]]]
      },
      es: {
        l: ["charla", [["jota", "buenos días, a todos"], ["mari", "conectemos"], ["jota", "ya entré"], ["leo", "vino desde Discord"], ["mari", "y de Stoat también"], ["jota", "¡qué genial!"], ["leo", "bienvenidos"]]],
        r: ["comunidad", [["lia", "¡hola a todos!"], ["max", "¡bienvenida!"], ["lia", "llegué por Global"], ["max", "aquí todos hablan"], ["lia", "¡qué genial!"], ["bia", "pasen, pasen"], ["max", "a conversar"]]]
      }
    };

    const chatLang = () => {
      const code = lang().toLowerCase().slice(0, 2);

      return CHATS[code] ? code : "pt";
    };

    const drawChats = () => {
      const set = CHATS[chatLang()];

      document.querySelectorAll('[data-chat="l"]').forEach((el) => { el.innerHTML = screen(0, 0, 200, 420, -7, -0.1, set.l[0], set.l[1], 1.5); });
      document.querySelectorAll('[data-chat="r"]').forEach((el) => { el.innerHTML = screen(0, 0, 200, 420, 14, 0.12, set.r[0], set.r[1], 1.7); });
    };

    host.innerHTML = `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><clipPath id="tipclip"><rect id="tiprect" x="-2000" y="-2000" width="5440" height="2400"/></clipPath></defs><g id="zm">${sceneEls}${stage('<g data-chat="l"></g>', "l", 0.5)}<g clip-path="url(#tipclip)">${stage('<g data-chat="r"></g>', "rf", 0.9)}</g></g></svg>`;
    back.innerHTML = `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g id="zmb">${stage('<g data-chat="r"></g>', "rb", 0.9)}</g></svg>`;

    drawChats();
    document.addEventListener("i18n:change", drawChats);

    const zms = [host.querySelector("#zm"), back.querySelector("#zmb")];
    const sa = host.querySelector("#sa");
    const sb = host.querySelector("#sb");
    const tip = host.querySelector("#tiprect");
    const slots = {
      l: [...document.querySelectorAll('.pos[data-slot="l"]')],
      r: [...document.querySelectorAll('.pos[data-slot="rf"], .pos[data-slot="rb"]')]
    };
    const nears = [...document.querySelectorAll("#scene .nr, #sceneb .nr")];
    const words = [...document.querySelectorAll("#intro .iw")].map((el) => ({ el, r: el.dataset.r.split(",").map(Number), o: el.dataset.o.split(",").map(Number) }));
    const view = { vw: 1440, vh: 900, narrow: false };
    const mix = (a, b, t) => a + (b - a) * t;
    let progress = 0;

    const measureView = () => {
      const w = host.clientWidth || innerWidth;
      const h = host.clientHeight || innerHeight;
      const s = Math.max(w / 1440, h / 900);

      view.vw = w / s;
      view.vh = h / s;
      view.narrow = w < 800;

      const grow = view.narrow ? 0.55 : Math.min(1, view.vw / 1440 + 0.15);
      const wide = Math.min(1, view.vw / 1440);
      const left = view.narrow ? [720 - view.vw * 0.2, 450 + view.vh * 0.1 + 300] : [720 - 530 * wide, 755];
      const right = view.narrow ? [720 + view.vw * 0.2, 450 + view.vh * 0.1 + 330] : [720 + 344 * wide, 743];

      slots.l.forEach((el) => el.setAttribute("transform", `translate(${f(left[0])} ${f(left[1])}) scale(${grow.toFixed(3)})`));
      slots.r.forEach((el) => el.setAttribute("transform", `translate(${f(right[0])} ${f(right[1])}) scale(${grow.toFixed(3)})`));
      tip.setAttribute("height", String(2000 + (view.narrow ? 448 : 408)));
    };

    const place = (p) => {
      const inA = smooth(p, 0.2, 0.3);
      const outA = smooth(p, 0.5, 0.56);
      const inB = smooth(p, 0.58, 0.66);
      const outB = smooth(p, 0.79, 0.85);
      const k = view.narrow ? 0.5 : 0.88;
      const kb = view.narrow ? 0.56 : 0.76;
      const bx = view.narrow ? 720 : 720 + view.vw * 0.25;
      const by = view.narrow ? 450 - view.vh * 0.16 : 450;
      const oa = inA * (1 - outA);
      const ob = inB * (1 - outB);

      sa.setAttribute("opacity", oa.toFixed(3));
      sa.setAttribute("visibility", oa > 0.002 ? "visible" : "hidden");
      sa.setAttribute("transform", `translate(720 ${f(450 + (1 - inA) * 50 - outA * 40)}) scale(${(k * (0.86 + inA * 0.14) * (1 + outA * 0.08)).toFixed(3)})`);
      sb.setAttribute("opacity", ob.toFixed(3));
      sb.setAttribute("visibility", ob > 0.002 ? "visible" : "hidden");
      sb.setAttribute("transform", `translate(${f(bx)} ${f(by + (1 - inB) * 50 - outB * 40)}) scale(${(kb * (0.86 + inB * 0.14) * (1 + outB * 0.08)).toFixed(3)})`);

      const zoom = 1 + smooth(p, 0.04, 0.22) * 0.1;

      zms.forEach((el) => el.setAttribute("transform", `translate(720 450) scale(${zoom.toFixed(4)}) translate(-720 -450)`));

      const away = smooth(p, 0.06, 0.24);

      nears.forEach((el) => {
        el.style.transform = `translate(${(Number(el.dataset.x) * away).toFixed(1)}px,${(Number(el.dataset.y) * away).toFixed(1)}px)`;
      });

      words.forEach(({ el, r, o }) => {
        const inn = smooth(p, r[0], r[1]);
        const out = smooth(p, o[0], o[1]);

        el.style.setProperty("--m", `${(inn * 118 - 18).toFixed(1)}%`);
        el.style.opacity = inn > 0.001 ? (1 - out).toFixed(3) : "0";
        el.style.transform = `translate3d(0,${((1 - inn) * 14 - out * 22).toFixed(1)}px,0)`;
        el.style.filter = out > 0.02 ? `blur(${(out * 6).toFixed(1)}px)` : "none";
      });
    };

    window.__scene = {
      setScroll(p) {
        const fade = (1 - smooth(p, 0.83, 0.91)).toFixed(3);

        progress = p;
        host.style.opacity = fade;
        back.style.opacity = fade;
        place(p);
      }
    };

    measureView();
    place(0);
    addEventListener("resize", () => { measureView(); place(progress); });

    const go = () => {
      hero.classList.add("go");
      introHero();
    };

    if (document.documentElement.classList.contains("veil")) {
      document.addEventListener("veil:done", go, { once: true });
      setTimeout(go, 4500);
    } else {
      go();
    }
  }

  function introHero() {
    const hint = $("#hint");
    const hero = $("#hero");

    if (!hint) return;

    let running = false;

    const stop = () => { running = false; };

    ["wheel", "touchstart", "keydown", "mousedown"].forEach((name) => addEventListener(name, stop, { passive: true }));

    setTimeout(() => hint.classList.add("on"), 1500);

    const marks = [[0, 0], [0.2, 3], [0.34, 6.5], [0.5, 10], [0.58, 11.5], [0.7, 16], [0.79, 21.5], [0.92, 24.5], [0.965, 26.5]];

    const pAt = (sec) => {
      for (let i = 1; i < marks.length; i += 1) {
        if (sec <= marks[i][1]) {
          const [p0, t0] = marks[i - 1];
          const [p1, t1] = marks[i];

          return p0 + ((p1 - p0) * (sec - t0)) / (t1 - t0);
        }
      }

      return marks[marks.length - 1][0];
    };

    hint.addEventListener("click", () => {
      const top = hero.offsetTop;
      const span = hero.offsetHeight - innerHeight;
      const began = performance.now();
      const total = marks[marks.length - 1][1];

      running = true;

      const tick = (now) => {
        if (!running) return;

        const sec = Math.min(total, (now - began) / 1000);

        scrollTo(0, top + span * pAt(sec));
        if (sec < total) requestAnimationFrame(tick);
        else running = false;
      };

      requestAnimationFrame(tick);
    });

    const nudge = $("#nudge");

    if (!nudge) return;

    let timer = 0;

    const arm = () => {
      clearTimeout(timer);
      nudge.classList.remove("on");
      timer = setTimeout(() => {
        const span = hero.offsetHeight - innerHeight;
        const p = (scrollY - hero.offsetTop) / span;

        if (p > 0.93 && p < 1.12 && !running) nudge.classList.add("on");
      }, 8000);
    };

    addEventListener("scroll", arm, { passive: true });
    nudge.addEventListener("click", () => {
      nudge.classList.remove("on");
      scrollBy({ top: innerHeight * 1.1, behavior: "smooth" });
    });
    arm();
  }

  function cube(parent, o) {
    const el = document.createElement("div");
    const { w, d, h, x = 0, y = 0, z = 0, cls = "" } = o;

    el.className = `cube ${cls}`.trim();
    el.style.cssText = `--w:${w}px;--d:${d}px;--h:${h}px;--x:${x - w / 2}px;--y:${y - d / 2}px;--z:${z}px`;
    el.innerHTML = "<i class='t'></i><i class='f'></i><i class='l'></i>";
    parent.append(el);

    return el;
  }

  function group(parent, cls, style) {
    const el = document.createElement("div");

    el.className = cls;
    if (style) el.style.cssText = style;
    parent.append(el);

    return el;
  }

  const ARTS = {
    send(iso) {
      cube(iso, { w: 150, d: 100, h: 10 });
      cube(iso, { w: 70, d: 8, h: 4, x: 28, y: -18, z: 10, cls: "w" });
      cube(iso, { w: 50, d: 8, h: 4, x: 18, y: -2, z: 10, cls: "w" });
      cube(iso, { w: 60, d: 8, h: 4, x: 23, y: 14, z: 10, cls: "w" });
      cube(group(iso, "float"), { w: 30, d: 30, h: 30, x: -46, y: 0, z: 10, cls: "b" });
    },
    fan(iso) {
      cube(iso, { w: 34, d: 34, h: 34, cls: "b" });
      const orbit = group(iso, "spin");

      [90, 210, 330].forEach((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const g = group(orbit, "float", `animation-delay:${-i * 0.9}s`);

        cube(g, { w: 58, d: 58, h: 10, x: Math.cos(a) * 112, y: Math.sin(a) * 112 });
        cube(g, { w: 16, d: 16, h: 16, x: Math.cos(a) * 112, y: Math.sin(a) * 112, z: 10, cls: "b" });
      });
    },
    chat(iso) {
      cube(iso, { w: 60, d: 60, h: 60, cls: "b" });
      const orbit = group(iso, "spin");

      [0, 120, 240].forEach((deg) => {
        const a = (deg * Math.PI) / 180;

        cube(orbit, { w: 24, d: 24, h: 24, x: Math.cos(a) * 95, y: Math.sin(a) * 95 });
      });
    },
    bridge(iso) {
      cube(iso, { w: 76, d: 76, h: 14, x: -98 });
      cube(iso, { w: 76, d: 76, h: 14, x: 98 });
      cube(iso, { w: 150, d: 14, h: 3, z: 0 });
      cube(group(iso, "slide"), { w: 28, d: 28, h: 28, z: 3, cls: "b" });
    },
    mod(iso) {
      [0, 20, 40].forEach((z, i) => {
        const g = group(iso, "float", `animation-delay:${-i * 0.7}s`);

        const size = [140, 116, 92][i];

        cube(g, { w: size, d: size, h: 9, z, cls: i === 2 ? "b" : "" });
      });
    },
    panel(iso) {
      cube(iso, { w: 150, d: 100, h: 10 });
      cube(iso, { w: 96, d: 10, h: 4, x: -22, y: 22, z: 10, cls: "w" });
      cube(iso, { w: 64, d: 10, h: 4, x: -38, y: 38, z: 10, cls: "w" });
      cube(iso, { w: 52, d: 24, h: 5, x: 30, y: -22, z: 10, cls: "w" });
      cube(group(iso, "knob"), { w: 18, d: 18, h: 8, x: 16, y: -22, z: 10, cls: "b" });
    },
    cmd(iso) {
      cube(iso, { w: 150, d: 100, h: 10 });
      cube(iso, { w: 46, d: 9, h: 4, x: -42, y: -26, z: 10, cls: "b" });
      cube(iso, { w: 96, d: 9, h: 4, x: -18, y: -6, z: 10, cls: "w" });
      cube(iso, { w: 64, d: 9, h: 4, x: -34, y: 14, z: 10, cls: "w" });
      cube(group(iso, "blink"), { w: 9, d: 9, h: 6, x: 8, y: 32, z: 10, cls: "b" });
    }
  };

  function initDeck() {
    $$(".card").forEach((card) => {
      const art = ARTS[card.dataset.art];
      const iso = $("[data-iso]", card);

      if (art && iso) art(iso);
    });
  }

  function initTiles() {
    $$(".tile").forEach((tile) => {
      const art = ARTS[tile.dataset.art];
      const iso = $("[data-iso]", tile);

      if (art && iso) art(iso);
      if (!fine) return;

      const target = iso || $("[data-tilt]", tile);

      tile.addEventListener("pointermove", (event) => {
        const r = tile.getBoundingClientRect();
        const nx = (event.clientX - r.left) / r.width - 0.5;
        const ny = (event.clientY - r.top) / r.height - 0.5;

        if (iso) {
          target.style.setProperty("--rz", `${-45 + nx * 24}deg`);
          target.style.setProperty("--rx", `${58 - ny * 14}deg`);
        } else {
          target.style.setProperty("--ty", `${nx * 16}deg`);
          target.style.setProperty("--tx", `${-ny * 12}deg`);
        }
      }, { passive: true });

      tile.addEventListener("pointerleave", () => {
        ["--rz", "--rx", "--tx", "--ty"].forEach((name) => target.style.removeProperty(name));
      });
    });
  }

  function initStats() {
    const targets = $$("[data-stat]");
    const format = (n) => Number(n).toLocaleString(lang());

    const run = (el, to) => {
      if (reduced) { el.textContent = format(to); return; }
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / 1400, 1);

        el.textContent = format(Math.round(to * (1 - (1 - p) ** 3)));
        if (p < 1) requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    };

    fetch("/api/stats", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            run(entry.target, Number(data[entry.target.dataset.stat]) || 0);
            io.unobserve(entry.target);
          });
        }, { threshold: 0.4 });

        targets.forEach((el) => io.observe(el));
      })
      .catch(() => {});
  }

  function initPartners() {
    const join = { name: "Quer ser parceiro?", description: "Entre no servidor de suporte e fale com a gente para colocar a sua comunidade aqui.", invite: "https://fluxer.gg/hDYAW1OU", label: "Falar com a gente" };

    window.initPartnerStage($("#pscene"), PARTNERS, join);
  }

  function initScroll() {
    const hero = $("#hero");
    const copy = $("#hero-copy");
    const strip = $("#strip");
    const flow = $("#flow");
    const flowHead = $("#flow-head");
    const cards = $$(".card");
    const totop = $("#totop");
    const fx = $$(".sec-head,.rows li,.tile,.mini,.faq__tabs,.faq__panel,.nums>div,.stats .wrap>.btn,.partners .sec-head,.pstage__scene,.pstage__nav,.partners__more,.final .hero__cta,.foot__grid>*").filter((el) => !el.closest(".pin"));
    let vh = innerHeight;
    let heroTop = 0;
    let heroSpan = 1;
    let flowTop = 0;
    let flowSpan = 1;
    let ticking = false;

    const measure = () => {
      vh = innerHeight;
      heroTop = hero.offsetTop;
      heroSpan = hero.offsetHeight - vh;
      flowTop = flow.offsetTop;
      flowSpan = flow.offsetHeight - vh;
    };

    const fade = (shift) => {
      fx.forEach((el) => {
        const r = el.getBoundingClientRect();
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
        el.style.filter = `blur(${((1 - o) * 5).toFixed(1)}px)`;
        el.style.translate = `0 ${((1 - down) * 24 - (1 - up) * 18).toFixed(1)}px`;
      });
    };

    let cur = scrollY;

    const update = (y) => {
      const p = clamp((y - heroTop) / heroSpan);
      const out = smooth(p, 0.03, 0.15);

      if (window.__scene) window.__scene.setScroll(p);
      copy.style.opacity = (1 - out).toFixed(3);
      copy.style.transform = `scale(${(1 + out * 0.42).toFixed(3)})`;
      copy.style.filter = out > 0.02 ? `blur(${(out * 10).toFixed(1)}px)` : "none";
      copy.style.pointerEvents = out > 0.5 ? "none" : "";

      const so = smooth(p, 0.9, 0.96) * (1 - smooth(p, 0.985, 1));

      strip.style.opacity = so;
      strip.style.transform = `translate3d(0,${(1 - smooth(p, 0.9, 0.96)) * 44}px,0)`;
      strip.style.pointerEvents = so < 0.3 ? "none" : "";

      const fp = clamp((y - flowTop) / flowSpan);
      const intro = smooth((y - flowTop + vh) / vh, 0.2, 0.95);
      flowHead.style.opacity = intro;

      const enters = cards.map((_, n) => smooth(fp, 0.04 + n * 0.22, 0.04 + n * 0.22 + 0.21));

      cards.forEach((card, n) => {
        const behind = enters.slice(n + 1).reduce((sum, value) => sum + value, 0);

        card.style.visibility = enters[n] < 0.01 ? "hidden" : "visible";
        card.style.opacity = "1";
        card.style.transform = `translate3d(0,${((1 - enters[n]) * vh * 0.95 - behind * 30).toFixed(1)}px,0) scale(${(1 - behind * 0.045).toFixed(3)})`;
      });

      fade(scrollY - y);
      totop.classList.toggle("on", y > vh * 1.4);
    };

    const step = () => {
      ticking = false;
      cur = reduced ? scrollY : cur + (scrollY - cur) * 0.085;
      if (Math.abs(scrollY - cur) < 0.4) cur = scrollY;
      update(cur);
      if (cur !== scrollY) request();
    };

    const request = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(step);
    };

    measure();
    update(cur);
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", () => { measure(); request(); });
    addEventListener("load", () => { measure(); request(); });
  }

  function initFaq() {
    const tabs = $("#faq-tabs");
    const panel = $("#faq-panel");
    const items = FAQ_GROUPS.flatMap((group) => group.items).slice(0, 8);
    let current = -1;

    const show = (index, animate) => {
      if (index === current) return;
      current = index;

      $$("button", tabs).forEach((button, i) => button.setAttribute("aria-selected", String(i === index)));

      const fill = () => {
        $("#faq-idx").textContent = String(index + 1).padStart(2, "0");
        $("#faq-q").innerHTML = items[index].question;
        $("#faq-a").innerHTML = items[index].answer;
        panel.classList.remove("swap");
      };

      if (!animate) return fill();

      panel.classList.add("swap");
      setTimeout(fill, 200);
    };

    items.forEach((item, index) => {
      const li = document.createElement("li");

      li.innerHTML = `<button type="button" role="tab" aria-selected="false"><i>${String(index + 1).padStart(2, "0")}</i><span>${item.question}</span></button>`;
      li.firstChild.addEventListener("click", () => show(index, true));
      tabs.append(li);
    });

    show(0, false);
  }

    initFaq();
  initScene();
    initDeck();
  initTiles();
  initPartners();
  initStats();
  initScroll();
})();
