const iconesBadge = {
  developer: ["Código", "ri-code-s-slash-line"],
  staff: ["Martelo", "ri-hammer-fill"],
  verified: ["Verificação", "ri-verified-badge-fill"],
  contributor: ["Quebra-cabeça", "ri-puzzle-fill"],
  partner: ["Coração", "ri-heart-fill"],
  active: ["Conversa", "ri-chat-1-fill"],
  otobank: ["Otobank", "ri-bank-fill"]
};

function seloBadge(b, destaque = false) {
  return el("span", { class: "selo" + (b.azul ? " azul" : ""), "data-no-i18n": true },
    destaque && icon("ri-star-fill"), icon(iconesBadge[b.icone]?.[1] || "ri-award-line"), b.nome);
}

async function pageTeamBadges(view, token) {
  const path = "/dash/equipe/badges";
  const criar = acao("Criar badge", () => editar(), "fill");
  const editor = el("div", { hidden: true });
  const pessoa = el("div", { "aria-live": "polite" });
  const lista = el("div", { class: "catalogo" });
  const plataforma = el("select", { class: "sel" },
    Object.entries(PLATFORM_LABEL).map(([value, nome]) => el("option", { value }, nome)));
  const id = el("input", { class: "inp", placeholder: "Cole o ID aqui", required: true, maxlength: 26, autocomplete: "off" });
  const campo = (nome, controle) => el("label", { class: "upd-field" }, nome, controle);
  const enviar = nome => el("button", { type: "submit", class: "btn btn--sm btn--fill" }, nome);
  const busca = el("form", { class: "badge-form" }, campo("Plataforma", plataforma), campo("ID do usuário", id), enviar("Buscar"));
  let usuario;
  let catalogo = [];
  let ocupado = false;

  async function executar(tarefa) {
    if (ocupado) return;
    ocupado = true;
    const controles = $$("input, select, button", view).filter(c => !c.disabled);
    controles.forEach(c => c.disabled = true);
    try {
      await tarefa();
    } catch (e) {
      if (isCurrent(token)) toast(e.message, "error");
    } finally {
      controles.forEach(c => c.disabled = false);
      ocupado = false;
    }
  }

  function desenhar() {
    mount(pessoa);
    if (usuario) pessoa.append(el("div", { class: "pessoa", "data-no-i18n": true }, avatar(usuario),
      el("div", {}, el("strong", {}, usuario.nome),
        el("div", { class: "muted" }, PLATFORM_LABEL[usuario.plataforma] + " · " + usuario.id))));
    mount(lista, catalogo.map(b => {
      const possui = usuario?.badges.includes(b.id);
      const herdada = possui && !usuario.diretas.includes(b.id);
      const row = el("div", { class: "badge-item" }, seloBadge(b));
      if (usuario) {
        if (herdada || b.protegida) row.append(el("small", { class: "muted" },
          herdada ? "Da conta vinculada" : possui ? "Atribuída pelo cargo" : "Exige cargo"));
        else row.append(acao(possui ? "Remover" : "Conceder", () => alterar(b, !possui), possui ? "danger" : "line"));
      }
      row.append(el("button", { type: "button", class: "btn btn--sm btn--line badge-editar", "aria-label": "Editar " + b.nome,
        title: "Editar badge", onclick: () => editar(b) }, icon("ri-pencil-line"), "Editar"));
      return row;
    }));
  }

  function alterar(b, ativa) {
    const alvo = usuario;
    executar(async () => {
      const data = await apiRequest(path + "/" + alvo.plataforma + "/" + alvo.id, { method: "PATCH", body: { badge: b.id, ativa } });
      if (!isCurrent(token)) return;
      usuario = data;
      desenhar();
      toast(ativa ? "Badge concedida" : "Badge removida");
    });
  }

  function editar(b) {
    const azul = !!b?.azul;
    const nome = el("input", { class: "inp", required: true, minlength: 2, maxlength: 24, placeholder: "Nome da badge", value: b?.nome || "" });
    const icone = el("select", { class: "sel" }, Object.entries(iconesBadge)
      .filter(([id]) => azuis.includes(id) === azul)
      .map(([id, [titulo]]) => el("option", { value: id, selected: id === b?.icone }, titulo)));
    const previa = el("div", { class: "badge-previa" });
    const atualizar = () => mount(previa, seloBadge({ nome: nome.value.trim() || "Nova badge", icone: icone.value, azul }));
    const fechar = () => { editor.hidden = true; mount(editor); };
    const form = el("form", {}, el("div", { class: "badge-form" }, campo("Nome", nome), campo("Ícone", icone), previa),
      el("div", { class: "acoes" }, enviar(b ? "Salvar alterações" : "Criar badge"), acao("Cancelar", fechar)));
    form.oninput = atualizar;
    form.onsubmit = e => {
      e.preventDefault();
      const body = { nome: nome.value, icone: icone.value };
      executar(async () => {
        const data = await apiRequest(b ? path + "/" + b.id : path, { method: b ? "PATCH" : "POST", body });
        if (!isCurrent(token)) return;
        catalogo = data.catalogo;
        fechar();
        desenhar();
        toast(b ? "Badge atualizada" : "Badge criada");
      });
    };
    mount(editor, card(b ? "Editar badge" : "Nova badge", b ? "A mudança vale para todos que têm esta badge." : "A nova badge ficará entre as brancas.", form));
    editor.hidden = false;
    atualizar();
    editor.scrollIntoView({ block: "nearest" });
    nome.focus();
  }

  busca.oninput = () => {
    if (!usuario) return;
    usuario = null;
    desenhar();
  };
  busca.onsubmit = e => {
    e.preventDefault();
    const codigo = id.value.trim().toUpperCase();
    if (!/^[A-Z0-9]+$/.test(codigo)) return toast("Confira o ID do usuário.", "error");
    executar(async () => {
      const data = await apiRequest(path + "/" + plataforma.value + "/" + codigo);
      if (!isCurrent(token)) return;
      usuario = data;
      desenhar();
    });
  };
  mount(view, pageHead("Gerenciar badges", "Busque uma conta para conceder ou remover badges.", criar), editor,
    card("Buscar usuário", null, busca, pessoa), card("Catálogo de badges", null, lista));
  await executar(async () => {
    const data = await apiRequest(path);
    if (!isCurrent(token)) return;
    catalogo = data.catalogo;
    desenhar();
  });
}
