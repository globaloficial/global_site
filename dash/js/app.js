function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);

  if (parts[0] === "perfil") return { type: "perfil" };
  if (parts[0] === "s" && ["discord", "fluxer", "stoat"].includes(parts[1]) && /^[A-Z0-9]{1,26}$/.test(parts[2] || "")) return { type: "server", plataforma: parts[1], id: parts[2], section: parts[3] || "" };
  if (parts[0] === "atualizacoes") return { type: "updates" };
  if (parts[0] === "equipe") return { type: "team", section: parts[1] || "servidores" };
  return { type: "servers" };
}

function navLink(href, iconName, label, active) {
  return el("a", { class: "dnav__i", href, "aria-current": active ? "page" : null }, icon(iconName), el("span", {}, label));
}

function closePicker(restoreFocus = false) {
  const menu = $("#srvmenu");
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  $("#srv").setAttribute("aria-expanded", "false");
  if (restoreFocus) $("#srv").focus();
}

function renderSide(route) {
  const user = Session.user;
  const server = state.server?.servidor;
  const template = $("#sections").content;
  const nav = el("nav", { class: "dnav", "aria-label": "Painel" });
  const menu = el("div", { class: "dsrv__menu", id: "srvmenu", hidden: true });
  const picker = el("button", { type: "button", class: "dsrv", id: "srv", "aria-expanded": "false", "aria-controls": "srvmenu" },
    avatar(server || user), el("span", { class: "dsrv__t" },
      el("strong", { "data-no-i18n": true }, (server || user).nome),
      el("small", { "data-no-i18n": true }, PLATFORM_LABEL[(server || user).plataforma])),
    template.lastElementChild.cloneNode(true));
  picker.onclick = async () => {
    if (!menu.hidden) return closePicker();
    menu.hidden = false;
    picker.setAttribute("aria-expanded", "true");
    const list = el("div", { class: "server-groups" }, el("p", { class: "muted" }, "Carregando…"));
    mount(menu, el("button", { type: "button", onclick: () => { location.hash = "#/"; } }, "Seus servidores"), list);
    try {
      const { servidores } = await apiRequest("/dash/servidores");
      const groups = serverGroups(servidores, s => el("button", {
        type: "button",
        "aria-current": server?.plataforma === s.plataforma && server.id === s.id ? "true" : null,
        onclick: () => { location.hash = "#/s/" + s.plataforma + "/" + s.id; }
      }, avatar(s), el("span", { class: "server__name", "data-no-i18n": true }, s.nome)));
      mount(list, groups.length ? groups : el("p", { class: "muted" }, "Nenhum servidor por aqui"));
    } catch (e) {
      mount(list, el("p", { class: "alert" }, e.message));
    }
  };
  menu.onclick = e => {
    if (e.target.closest("button")) closePicker(true);
  };
  mount($("#picker"), picker, menu);
  const grupo = nome => nav.append(el("div", { class: "dnav__titulo" }, nome));
  if (server) {
    grupo("Servidor");
    $$(".dnav__i", template).forEach((button, i) => {
      const { id } = SERVER_SECTIONS[i];
      const link = el("a", { class: "dnav__i", href: serverBase() + (id ? "/" + id : ""), "aria-current": route.section === id ? "page" : null });
      link.append(...button.cloneNode(true).childNodes);
      nav.append(link);
    });
  }
  grupo("Minha conta");
  nav.append(navLink("#/", "ri-server-line", "Seus servidores", route.type === "servers"));
  if (!server && state.last) nav.append(navLink(state.last, "ri-dashboard-line", "Voltar ao servidor", false));
  nav.append(navLink("#/perfil", "ri-user-line", "Contas e badges", route.type === "perfil"));
  if (user.equipe) {
    grupo(user.administrador ? "Administrador" : "Equipe");
    nav.append(...TEAM_SECTIONS.filter(item => !item.admin || user.administrador).map(item => navLink("#/equipe/" + item.id, item.icon, item.label, route.type === "team" && route.section === item.id)));
  }
  if (user.atualizacoes) {
    grupo("Publicações");
    nav.append(navLink("#/atualizacoes", "ri-megaphone-line", "Atualizações", route.type === "updates"));
  }
  const logout = el("button", { class: "iconbtn", "aria-label": "Sair", onclick: async () => {
    if (logout.disabled || !descartar(false)) return;
    logout.disabled = true;
    try {
      await Session.logout();
    } catch (error) {
      logout.disabled = false;
      toast("Não foi possível sair. " + error.message, "error");
      return;
    }
    showLogin();
  } }, icon("ri-logout-box-r-line"));
  const role = user.administrador ? "Administrador" : user.equipe ? "Equipe" : state.server?.permissoes.dono ? "Proprietário" : state.server?.permissoes.administrador ? "Administrador" : PLATFORM_LABEL[user.plataforma];
  const account = el("div", { class: "duser" }, avatar(user), el("span", {}, el("strong", { "data-no-i18n": true }, user.nome), el("small", {}, role)), logout);
  mount($("#side"), nav, account);
  const banner = $("#banner");
  banner.hidden = !server;
  if (server) {
    const { config, canais } = state.server;
    const canal = canais.find(c => c.id === config.canalId);
    const ativo = config.conectado && !config.pausado && !config.bloqueado;
    const status = config.bloqueado ? "Bloqueada" : ativo ? "Ativa" : config.conectado ? "Pausada" : "Desconectada";
    mount(banner, el("span", { class: ativo ? "state on" : "state" }, status),
      el("p", { "data-no-i18n": true }, canal ? "#" + canal.nome + " · " + nomeModo(config.modoEnvio) : server.nome));
  }
}

async function loadServer(route, token) {
  const current = state.server && state.server.servidor;

  if (current && current.plataforma === route.plataforma && current.id === route.id) return true;

  state.server = null;
  mount($("#view"), el("p", { class: "muted" }, "Carregando…"));

  try {
    const data = await apiRequest(`/dash/servidores/${route.plataforma}/${route.id}`);
    if (!isCurrent(token)) return false;
    state.server = data;
    return true;
  } catch (error) {
    if (isCurrent(token)) {
      renderSide({ type: "servers" });
      mount($("#view"), emptyState("ri-lock-line", "Não foi possível abrir este servidor", error.message), el("a", { class: "btn btn--line", href: "#/" }, "Voltar aos servidores"));
    }
    return false;
  }
}

async function renderRoute() {
  if (!Session.user) return;

  const token = state.token + 1;
  const route = parseRoute();
  const view = $("#view");



  if (state.hash !== location.hash && !descartar()) {
    history.replaceState(null, "", location.pathname + state.hash);
    return;
  }
  $("#panel-menu").close();
  state.hash = location.hash;
  state.token = token;
  if (route.type !== "server") state.server = null;
  mount(view);
  window.scrollTo(0, 0);

  if (route.type === "server") {
    if (!(await loadServer(route, token))) return;
    state.last = serverBase();
    renderSide(route);
    document.title = `${state.server.servidor.nome} — Painel do Global`;
    const page = Object.hasOwn(SERVER_PAGES, route.section) ? SERVER_PAGES[route.section] : pageOverview;
    page(view, token);
    return;
  }

  renderSide(route);

  if (route.type === "perfil") return pagePerfil(view, token);

  if (route.type === "updates") {
    if (!Session.user.atualizacoes) {
      mount(view, emptyState("ri-lock-line", "Área restrita", "Você não tem permissão para publicar atualizações."));
      return;
    }
    document.title = "Atualizações — Painel do Global";
    return pageUpdates(view, token);
  }

  if (route.type === "team") {
    if (!Session.user.equipe) {
      mount(view, emptyState("ri-lock-line", "Área restrita", "Esta área é só para a equipe do Global."));
      return;
    }
    document.title = Session.user.administrador ? "Administrador — Painel do Global" : "Equipe — Painel do Global";
    if (route.section === "cores") {
      if (!Session.user.administrador) return mount(view, emptyState("ri-lock-line", "Área restrita", "Apenas administradores podem alterar cores."));
      return pageCores(view, token);
    }
    if (route.section === "anuncios") {
      if (!Session.user.administrador) return mount(view, emptyState("ri-lock-line", "Área restrita", "Apenas administradores podem enviar anúncios."));
      return pageAnuncios(view, token);
    }
    if (route.section === "badges") return pageTeamBadges(view, token);
    if (route.section === "chat") return pageChat(view, token);
    if (route.section === "filtro") return pageTeamFilter(view, token);
    if (route.section === "bloqueios") return pageTeamBlocks(view, token);
    return pageServers(view, token, true);
  }

  document.title = "Painel — Global";
  pageServers(view, token, false);
}

function showLogin() {
  ++state.token;
  state.server = state.last = null;
  state.pending = {};
  barra();
  mount($("#view"));
  $("#panel-menu").close();
  mount($("#picker"));
  mount($("#side"));
  $("#shell").hidden = true;
  $("#login").hidden = false;
  $$("[data-login]").forEach((link) => {
    link.href = Session.loginUrl(link.dataset.login);
  });
}

async function start() {
  if (!Session.user) await Session.load();

  if (!Session.user) {
    showLogin();
    return;
  }

  $("#login").hidden = true;
  $("#shell").hidden = false;
  if (!location.hash) {
    try {
      const { servidores } = await apiRequest("/dash/servidores");
      const first = servidores.find(s => s.conectado) || servidores[0];
      if (first && !location.hash) history.replaceState(null, "", "#/s/" + first.plataforma + "/" + first.id);
    } catch {}
  }
  renderRoute();
}

function init() {
  const params = new URLSearchParams(location.search);
  const status = params.get("login");

  if (status) history.replaceState(null, "", location.pathname + location.hash);
  if (status === "erro") toast("Não foi possível confirmar a conta.", "error");
  if (status === "erro") $("#login-error").textContent = "Não foi possível concluir o login. Tente novamente.";
  if (status === "indisponivel") $("#login-error").textContent = "O login está indisponível no momento.";

  $("#saveb").onclick = () => saveServer({ ...state.pending });
  window.addEventListener("beforeunload", e => {
    if (Object.keys(state.pending).length) { e.preventDefault(); e.returnValue = ""; }
  });
  const panel = $("#panel-menu");
  const open = $("#panel-open");
  open.onclick = () => {
    panel.showModal();
    open.setAttribute("aria-expanded", "true");
    $("[aria-current]", panel)?.scrollIntoView({ block: "nearest" });
  };
  $("#panel-close").onclick = () => panel.close();
  panel.onclose = () => open.setAttribute("aria-expanded", "false");
  panel.onclick = e => {
    if (e.target.closest("a") || (e.target === panel && e.clientX >= panel.getBoundingClientRect().right)) panel.close();
  };
  document.addEventListener("click", e => {
    if (!e.target.closest("#picker")) closePicker();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closePicker(true);
  });
  window.addEventListener("hashchange", renderRoute);

  start();
}

init();
