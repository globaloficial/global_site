(function () {
  const root = document.documentElement;
  const lang = document.getElementById("lang");
  const reduz = matchMedia("(prefers-reduced-motion: reduce)");

  function ripple(event) {
    const alvo = event.target.closest && event.target.closest(".btn, .tool, .pill, .hint, .pstage__btn, .filters button, .seg button, .lang-menu button, .tema");
    if (!alvo || alvo.matches(":disabled") || event.button !== 0 || reduz.matches) return;
    const caixa = alvo.getBoundingClientRect();
    const tamanho = Math.max(caixa.width, caixa.height) * 2;
    const onda = document.createElement("span");
    onda.className = "onda";
    onda.style.cssText = `width:${tamanho}px;height:${tamanho}px;left:${event.clientX - caixa.left - tamanho / 2}px;top:${event.clientY - caixa.top - tamanho / 2}px`;
    alvo.classList.add("tem-onda");
    alvo.append(onda);
    function limpar() {
      onda.remove();
      if (!alvo.querySelector(".onda")) alvo.classList.remove("tem-onda");
    }
    onda.addEventListener("animationend", limpar, { once: true });
    onda.addEventListener("animationcancel", limpar, { once: true });
  }
  document.addEventListener("pointerdown", ripple, { passive: true });

  document.addEventListener("visibilitychange", () => root.classList.toggle("aba-oculta", document.hidden));

  document.querySelectorAll("img").forEach((img, i) => {
    if (i > 3 && !img.hasAttribute("loading") && !img.closest("#veil, header")) img.loading = "lazy";
    if (!img.hasAttribute("decoding")) img.decoding = "async";
  });

  if (!lang) return;

  const nomes = {
    pt: ["Ativar modo escuro", "Ativar modo claro"],
    en: ["Turn on dark mode", "Turn on light mode"],
    es: ["Activar modo oscuro", "Activar modo claro"]
  };
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "tool tema";
  botao.setAttribute("data-no-i18n", "");
  botao.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><g class="tema__sol"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/></g><path class="tema__lua" d="M20 14.5A8 8 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/></svg>';
  lang.before(botao);

  function rotulo() {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = root.dataset.tema === "escuro" ? "#0f0f0f" : "#ffffff";
    const idioma = root.lang === "en" ? "en" : root.lang === "es" ? "es" : "pt";
    const texto = nomes[idioma][root.dataset.tema === "escuro" ? 1 : 0];
    botao.setAttribute("aria-label", texto);
    botao.title = texto;
    botao.setAttribute("aria-pressed", String(root.dataset.tema === "escuro"));
  }

  function aplicar(tema, salvar = true) {
    root.dataset.tema = tema;
    if (salvar) { try { sessionStorage.setItem("tema", tema); } catch {} }
    rotulo();
    document.dispatchEvent(new CustomEvent("tema:change", { detail: tema }));
  }

  botao.addEventListener("click", event => {
    const proximo = root.dataset.tema === "escuro" ? "claro" : "escuro";
    if (reduz.matches) return aplicar(proximo);
    if (!document.startViewTransition || root.classList.contains("lite")) {
      root.classList.add("tema-troca");
      aplicar(proximo);
      setTimeout(() => root.classList.remove("tema-troca"), 650);
      return;
    }
    const x = event.clientX || innerWidth - 40;
    const y = event.clientY || 40;
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transicao = document.startViewTransition(() => aplicar(proximo));
    transicao.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {});
  });

  rotulo();
  document.addEventListener("i18n:change", rotulo);
  const sistema = matchMedia("(prefers-color-scheme: dark)");
  function sincronizar() {
    let tema;
    try { tema = sessionStorage.getItem("tema"); } catch { return; }
    if (tema !== "claro" && tema !== "escuro") tema = sistema.matches ? "escuro" : "claro";
    if (tema !== root.dataset.tema) aplicar(tema, false);
  }
  sistema.addEventListener("change", () => {
    try { sessionStorage.removeItem("tema"); } catch {}
    aplicar(sistema.matches ? "escuro" : "claro", false);
  });
  addEventListener("pageshow", e => { if (e.persisted) sincronizar(); });

  const pages = [
    ["/", "Início", "Home", "Inicio", "M3 10 12 3l9 7v11h-6v-7H9v7H3Z"],
    ["/dashboard", "Dashboard", "Dashboard", "Panel", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
    ["/comandos", "Comandos", "Commands", "Comandos", "m4 5 7 7-7 7m9 0h7"],
    ["/estatisticas", "Estatísticas", "Statistics", "Estadísticas", "M5 20v-7m7 7V4m7 16V9"],
    ["/parceiros", "Parceiros", "Partners", "Socios", "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm4-3a3.5 3.5 0 0 1 0 7m1 3a5 5 0 0 1 5 5v2"],
    ["/atualizacoes", "Atualizações", "Updates", "Novedades", "M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3Zm5 10q2 2 4 0"],
    ["/docs", "Documentação", "Documentation", "Documentación", "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"],
    ["/docs/wiki/linguagem", "Wiki da linguagem", "Language wiki", "Wiki del lenguaje", "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"],
    ["/suporte", "Suporte", "Support", "Soporte", "M3 13v-2a9 9 0 0 1 18 0v6a4 4 0 0 1-4 4h-4M3 12h4v6H5a2 2 0 0 1-2-2Zm18 0h-4v6h4"],
    ["/privacidade", "Privacidade", "Privacy", "Privacidad", "M12 2 3 6v5q0 7 9 11 9-4 9-11V6Zm-4 9 3 3 5-5"]
  ];
  const menu = document.createElement("div");
  menu.className = "site-menu";
  menu.setAttribute("data-no-i18n", "");
  menu.innerHTML = '<button type="button" aria-controls="site-pages" aria-expanded="false"><span></span><span></span></button><nav id="site-pages" hidden></nav>';
  const button = menu.querySelector("button");
  const nav = menu.querySelector("nav");
  const path = location.pathname.replace(/(?:\/index)?(?:\.html)?\/?$/, "") || "/";
  const links = pages.map(([href, , , , icon]) => {
    const link = document.createElement("a");
    link.href = href;
    if (href === path || (href === "/atualizacoes" && path.startsWith("/blog/"))) link.setAttribute("aria-current", "page");
    link.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg><span></span>`;
    nav.append(link);
    return link.lastElementChild;
  });

  function translate() {
    const language = document.documentElement.lang;
    const i = language === "en" ? 2 : language === "es" ? 3 : 1;
    const label = ["", "Menu de páginas", "Page menu", "Menú de páginas"][i];
    nav.setAttribute("aria-label", label);
    button.setAttribute("aria-label", label);
    links.forEach((link, n) => { link.textContent = pages[n][i]; });
  }

  function toggle(open) {
    nav.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  }

  translate();
  lang.after(menu);
  document.addEventListener("i18n:change", translate);
  button.addEventListener("click", () => toggle(nav.hidden));
  document.addEventListener("click", e => {
    if (!nav.hidden && !button.contains(e.target)) toggle(false);
  }, true);
  document.addEventListener("focusin", e => {
    if (!nav.hidden && !menu.contains(e.target)) toggle(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !nav.hidden) {
      toggle(false);
      button.focus();
    }
  });
})();
