(function () {
  const lang = document.getElementById("lang");
  if (!lang) return;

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
