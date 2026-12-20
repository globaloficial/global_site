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

  const theme = document.createElement("div");
  theme.className = "theme";
  theme.setAttribute("data-no-i18n", "");
  theme.innerHTML = `<button type="button" aria-controls="theme-options" aria-expanded="false">
    <svg viewBox="0 0 24 24" aria-hidden="true"><g><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g>
    <path d="M20.6 14.2A9 9 0 0 1 9.8 3.4a9 9 0 1 0 10.8 10.8Z"/></svg>
  </button><div id="theme-options" role="group" hidden></div>`;
  const trigger = theme.firstElementChild;
  const options = theme.lastElementChild;
  const modes = ["auto", "light", "dark"];
  const choices = modes.map(mode => {
    const item = document.createElement("button");
    item.type = "button";
    item.addEventListener("click", () => {
      document.dispatchEvent(new CustomEvent("theme:select", { detail: mode }));
      toggleTheme(false);
      trigger.focus();
    });
    options.append(item);
    return item;
  });

  function toggleTheme(open) {
    options.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  }

  function labelTheme() {
    const root = document.documentElement;
    const labels = ({
      en: ["Theme", "System", "Light", "Dark"],
      es: ["Tema", "Sistema", "Claro", "Oscuro"]
    })[root.lang] || ["Tema", "Sistema", "Claro", "Escuro"];
    trigger.title = labels[0] + " · " + labels[modes.indexOf(root.dataset.mode) + 1];
    trigger.setAttribute("aria-label", trigger.title);
    options.setAttribute("aria-label", labels[0]);
    choices.forEach((item, index) => {
      item.textContent = labels[index + 1];
      item.setAttribute("aria-pressed", String(root.dataset.mode === modes[index]));
    });
  }

  trigger.addEventListener("click", () => toggleTheme(options.hidden));
  document.addEventListener("theme:change", labelTheme);
  theme.addEventListener("keydown", e => {
    if (e.key === "Escape" && !options.hidden) {
      toggleTheme(false);
      trigger.focus();
    }
  });
  for (const event of ["click", "focusin"]) document.addEventListener(event, e => {
    if (!options.hidden && !theme.contains(e.target)) toggleTheme(false);
  }, true);

  function translate() {
    labelTheme();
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
  lang.after(theme, menu);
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
