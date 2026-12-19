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
    destaque && icon("ri-star-fill"), b.imagem ? el("img", { src: b.imagem, alt: "", width: 22, height: 22 }) : icon(iconesBadge[b.icone]?.[1] || "ri-award-line"), b.nome);
}

async function pageTeamBadges(view, token) {
  const path = "/dash/equipe/badges";
  const admin = Session.user.administrador;
  const criar = admin && acao("Criar badge", () => editar(), "fill");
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
      if (b.azul && !admin) return null;
      const possui = usuario?.badges.includes(b.id);
      const herdada = possui && !usuario.diretas.includes(b.id);
      const row = el("div", { class: "badge-item" }, seloBadge(b));
      if (usuario) {
        if (herdada || usuario.automaticas?.includes(b.id)) row.append(el("small", { class: "muted" },
          herdada ? "Da conta vinculada" : "Atribuída pelo cargo"));
        else row.append(acao(possui ? "Remover" : "Conceder", () => alterar(b, !possui), possui ? "danger" : "line"));
      }
      row.append(el("button", { type: "button", class: "btn btn--sm btn--line badge-editar", "aria-label": "Editar " + b.nome,
        title: "Editar badge", onclick: () => editar(b) }, icon("ri-pencil-line"), "Editar"));
      return row;
    }));
  }

  function alterar(b, ativa) {
    const alvo = usuario;
    if (b.azul && !confirmDialog((ativa ? "Conceder " : "Remover ") + b.nome + " para " + alvo.nome + " (" + PLATFORM_LABEL[alvo.plataforma] + ")?")) return;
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
    icone.append(el("option", { value: "personalizado", selected: !!b?.imagem }, "Imagem personalizada"));
    const arquivo = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", class: "badge-arquivo" });
    const tela = el("canvas", { width: 128, height: 128 });
    let imagem = null;
    let versao = 0;
    const previa = el("div", { class: "badge-previa" });
    const atualizar = () => {
      const personalizada = icone.value === "personalizado";
      const selo = seloBadge({ nome: nome.value.trim() || "Nova badge", icone: icone.value, azul, imagem: personalizada && b?.imagem });
      if (personalizada && imagem) selo.firstChild.replaceWith(tela);
      mount(previa, selo);
    };
    arquivo.onchange = async () => {
      const file = arquivo.files[0];
      const atual = ++versao;
      imagem = null;
      if (!file) return atualizar();
      icone.value = "personalizado";
      atualizar();
      salvar.disabled = true;
      try {
        if (file.size > 4 * 1024 * 1024 || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error();
        const bitmap = await createImageBitmap(file);
        try {
          if (atual !== versao) return;
          const ctx = tela.getContext("2d");
          const escala = 128 / Math.max(bitmap.width, bitmap.height);
          const w = bitmap.width * escala, h = bitmap.height * escala;
          ctx.clearRect(0, 0, 128, 128);
          ctx.drawImage(bitmap, (128 - w) / 2, (128 - h) / 2, w, h);
          const png = await new Promise(resolve => tela.toBlob(resolve, "image/png"));
          if (atual !== versao) return;
          if (!png) throw new Error();
          imagem = png;
        } finally { bitmap.close(); }
      } catch {
        if (atual === versao) {
          arquivo.value = "";
          toast("Escolha uma imagem PNG, JPG ou WebP de até 4 MB.", "error");
        }
      } finally {
        if (atual === versao) { salvar.disabled = false; atualizar(); }
      }
    };
    const fechar = () => { editor.hidden = true; mount(editor); };
    const salvar = enviar(b ? "Salvar alterações" : "Criar badge");
    const form = el("form", { class: "stack" }, el("div", { class: "badge-form" }, campo("Nome", nome), campo("Ícone", icone), previa),
      campo("Enviar imagem · PNG, JPG ou WebP até 4 MB", arquivo),
      el("div", { class: "member__actions" }, salvar, acao("Cancelar", fechar)));
    form.oninput = atualizar;
    form.onsubmit = e => {
      e.preventDefault();
      if (salvar.disabled) return;
      let body = { nome: nome.value, icone: icone.value };
      if (icone.value === "personalizado") {
        if (!imagem && !b?.imagem) return toast("Escolha uma imagem.", "error");
        if (imagem) {
          const dados = new FormData();
          dados.append("dados", JSON.stringify(body));
          dados.append("imagem", imagem, "icone.png");
          body = dados;
        }
      }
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
    card("Buscar usuário", null, busca, pessoa), card(admin ? "Catálogo de badges" : "Badges brancas", admin ? "As badges são visuais. O acesso administrativo depende da conta do Fluxer." : null, lista));
  await executar(async () => {
    const data = await apiRequest(path);
    if (!isCurrent(token)) return;
    catalogo = data.catalogo;
    desenhar();
  });
}
