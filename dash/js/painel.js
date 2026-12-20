const rotulos = {
  developer: "Desenvolvedor", staff: "Staff", verified: "Verificado",
  contributor: "Contribuidor", partner: "Parceiro", active: "Conversador", otobank: "Otobank"
};
const azuis = ["developer", "staff", "verified"];
const acao = (label, onclick, tipo = "line") => el("button", { type: "button", class: "btn btn--small btn--" + tipo, onclick }, label);

function mover(lista, i, delta) {
  const j = i + delta;
  if (j >= 0 && j < lista.length) [lista[i], lista[j]] = [lista[j], lista[i]];
}

function setas(lista, i, desenhar, nome) {
  return [-1, 1].map(d => el("button", {
    type: "button", class: "ordem", disabled: i + d < 0 || i + d >= lista.length,
    "aria-label": (d < 0 ? "Antecipar " : "Adiar ") + nome,
    onclick: () => { mover(lista, i, d); desenhar(); }
  }, d < 0 ? "↑" : "↓"));
}

async function pagePerfil(view, token) {
  mount(view, pageHead("Meu perfil", "Contas vinculadas e badges do Global."));
  const path = "/dash/perfil";
  try {
    const data = await apiRequest(path);
    if (!isCurrent(token)) return;
    const user = Session.user;
    const rede = PLATFORM_LABEL[data.outra];
    const par = data.conta || data.confirmar;
    async function mudar(rota, method, body) {
      try {
        const resposta = await apiRequest(path + rota, { method, body });
        if (resposta.url) return location.assign(resposta.url);
        state.server = null;
        toast("Perfil atualizado");
        renderRoute();
      } catch (e) { toast(e.message, "error"); }
    }
    const conta = (nome, pessoa) => el("div", { class: "pessoa" }, avatar(pessoa),
      el("div", {}, el("strong", {}, pessoa.nome), el("p", { class: "muted" }, nome + " · " + pessoa.id)));
    view.append(card("Contas", "Use os servidores das duas contas sem trocar de login. As badges são compartilhadas, as permissões de staff continuam na conta original.",
      conta(PLATFORM_LABEL[user.plataforma], user), par && conta(rede, par),
      !par && el("p", { class: "muted" }, "Confirme sua conta atual e entre com " + rede + ". Depois confira as duas contas antes de vincular."),
      data.conta ? acao("Desvincular " + rede, () => {
        if (confirmDialog("Desvincular as contas? Cada perfil volta a mostrar suas próprias badges.")) mudar("", "DELETE");
      }) : data.confirmar ? el("div", { class: "acoes" },
        acao("Confirmar vínculo", () => mudar("/vincular", "POST", { id: par.id }), "fill"),
        acao("Cancelar", () => mudar("", "DELETE"))) :
        acao("Vincular " + rede, () => mudar("/iniciar", "POST", {}), "fill")));
    const badges = new Map((data.definicoes || []).map(b => [b.id, b]));
    const obter = id => badges.get(id) || { nome: rotulos[id] || id, icone: id, azul: azuis.includes(id) };
    const grupos = [true, false].map(azul => data.badges.filter(b => azuis.includes(b) === azul));
    const painel = el("div", { class: "stack" });
    let destaque = data.selectedBadge;
    const desenhar = () => {
      const amostra = el("div", { class: "amostra" });
      mount(painel, amostra);
      grupos.forEach((grupo, n) => {
        if (!grupo.length) return;
        const ordem = [...grupo].sort((a, b) => Number(b === destaque) - Number(a === destaque));
        amostra.append(el("div", { class: "acoes" }, ordem.map(b => seloBadge(obter(b), b === destaque))));
        painel.append(el("strong", {}, n ? "Badges brancas" : "Badges azuis"));
        grupo.forEach((b, i) => painel.append(el("div", { class: "linha" },
          el("span", { "data-no-i18n": true }, obter(b).nome), ...setas(grupo, i, desenhar, obter(b).nome),
          acao(b === destaque ? "Tirar destaque" : "Destacar", () => { destaque = b === destaque ? null : b; desenhar(); }))));
      });
      if (!data.badges.length) return mount(painel, el("p", { class: "muted" }, "Você ainda não ganhou badges."));
      painel.append(acao("Salvar badges", () => mudar("", "PATCH", { ordem: grupos.flat(), destaque }), "fill"));
    };
    desenhar();
    view.append(card("Badges do perfil", "Organize cada cor separadamente. O destaque vem primeiro no seu grupo.", painel));
  } catch (e) { if (isCurrent(token)) toast(e.message, "error"); }
}

function exemploMensagem(origem) {
  const plataform = origem === state.server.servidor.plataforma ? "" : PLATFORM_LABEL[origem];
  return { badge: "Staff", plataform, nickname: "Lia", username: "lia", servername: "Aurora", message: "Alguém aí joga hoje à noite?" };
}

function editorLayout(layout, salvar) {
  const modelo = modeloSalvo(layout);
  const autor = el("input", { class: "input", spellcheck: "false", value: modelo.autor });
  const corpo = el("textarea", { class: "input", rows: 4, spellcheck: "false" }, modelo.corpo);
  const preview = el("div", { class: "amostra" });
  const aviso = el("p", { class: "muted", role: "status" });
  const confirmar = acao("Salvar formato", () => {
    if (!erroFormato(autor.value, corpo.value)) salvar({ autor: autor.value.trim(), corpo: corpo.value.trim() });
  }, "fill");
  const origem = el("select", { class: "sel", onchange: atualizar },
    Object.entries(PLATFORM_LABEL).map(([value, nome]) => el("option", { value }, nome)));
  origem.value = state.server.servidor.plataforma;
  function atualizar() {
    const exemplo = exemploMensagem(origem.value);
    const erro = erroFormato(autor.value, corpo.value);
    confirmar.disabled = Boolean(erro);
    aviso.textContent = erro || "Formato válido.";
    aviso.classList.toggle("invalido", Boolean(erro));
    preview.hidden = Boolean(erro);
    if (erro) return;
    const nome = preencherFormato(autor.value, exemplo, () => "").replace(/ +/g, " ");
    let link;
    const texto = preencherFormato(corpo.value, exemplo, rotulo => {
      if (origem.value === "discord" && !exemplo.plataform) return "";
      link = el("span", { class: "link-exemplo" }, rotulo);
      return "\0";
    });
    const [antes, depois] = texto.split("\0");
    mount(preview, el("strong", {}, nome), el("p", {}, antes, link, depois));
  }
  function campo(titulo, input, funcoes) {
    input.oninput = atualizar;
    const inserir = valor => {
      input.setRangeText(valor, input.selectionStart, input.selectionEnd, "end");
      input.focus();
      atualizar();
    };
    return el("div", {}, el("label", {}, titulo, input),
      el("div", { class: "acoes" }, funcoes.map(f => acao(f, () => inserir(f)))));
  }
  atualizar();
  const nomes = ["$badge", "$plataform", "$nickname", "$username"];
  return el("details", { class: "editor" }, el("summary", {}, "Personalizar mensagem"),
    el("p", { class: "muted" }, "Use $badge e $nickname no autor e $message na mensagem. $username é opcional. Clique numa função para inserir no cursor."),
    campo("Autor", autor, nomes), campo("Mensagem", corpo, ["$message", "$servername", "$profile{Ver perfil}", ...nomes]),
    aviso, el("label", { class: "field" }, "Origem da prévia", origem), preview, el("p", { class: "muted" }, "Ficou com dúvidas? ",
      el("a", { href: "/docs/wiki/linguagem", target: "_blank", rel: "noopener" }, "Consulte a wiki da linguagem.")),
    el("div", { class: "acoes" }, confirmar, acao("Restaurar padrão", () => salvar(null))));
}

async function metricas(numeros, grafico, total, token) {
  const { servidor, config } = state.server;
  try {
    const m = await apiRequest("/dash/servidores/" + servidor.plataforma + "/" + servidor.id + "/metricas");
    if (!isCurrent(token)) return;
    const max = Math.max(1, ...m.semana.map(d => d.mensagens));
    const data = new Intl.DateTimeFormat(document.documentElement.lang, { weekday: "short", timeZone: "America/Sao_Paulo" });
    const valor = n => n.toLocaleString(document.documentElement.lang);
    const stat = (n, label) => el("div", { class: "stat" }, el("b", {}, valor(n)), el("span", {}, label));
    mount(numeros, stat(m.semana.at(-1).mensagens, "Mensagens hoje"), stat(m.servidores, "Servidores conectados"),
      stat(m.pontes, "Pontes ativas"), stat([config.filtrarPalavroes, config.filtrarLinks].filter(Boolean).length + " / 2", "Filtros ativos"));
    mount(grafico, m.semana.map(d => {
      const barra = el("i");
      barra.style.setProperty("--h", Math.round(d.mensagens * 84 / max) + "%");
      const dia = data.format(d.dia).replace(".", "");
      return el("div", { class: "wk__b", title: valor(d.mensagens), "aria-label": dia + " · " + valor(d.mensagens) },
        barra, el("span", {}, dia.charAt(0).toUpperCase() + dia.slice(1)));
    }));
    total.textContent = "Total de mensagens deste servidor · " + valor(m.total);
  } catch (e) { if (isCurrent(token)) mount(numeros, el("p", { class: "muted" }, e.message)); }
}

async function acompanhar(lista, token) {
  if (!isCurrent(token) || !Session.user?.equipe) return;
  try {
    if (!document.hidden) {
      const { mensagens } = await apiRequest("/dash/equipe/chat");
      if (!isCurrent(token)) return;
      mount(lista, mensagens.length ? mensagens.slice(0, 3).map(m => el("li", { class: "live" },
        avatar(m.usuario), el("div", { "data-no-i18n": true }, el("strong", {}, m.usuario.nome,
          el("em", {}, PLATFORM_LABEL[m.plataforma])), el("span", {}, m.texto || "Mensagem com mídia")),
        el("small", {}, new Date(m.em).toLocaleTimeString(document.documentElement.lang, { hour: "2-digit", minute: "2-digit" }))))
        : el("li", { class: "muted" }, "Aguardando mensagens"));
    }
  } catch (e) {
    mount(lista, el("li", { class: "muted" }, e.message));
    if (e.status === 401 || e.status === 403) return;
  }
  setTimeout(() => acompanhar(lista, token), 5000);
}

function pageChat(view, token) {
  const lista = el("div", { class: "stack" });
  const estado = el("small", { class: "muted", role: "status" });
  const busca = el("input", { class: "input", type: "search", placeholder: "Buscar por nome, servidor ou ID", "aria-label": "Buscar mensagens" });
  const path = "/dash/equipe/chat";
  const linhas = new Map();
  let pausado = false;
  const pausa = acao("Pausar", () => {
    pausado = !pausado;
    pausa.textContent = pausado ? "Retomar" : "Pausar";
  });
  mount(view, pageHead("Chat ao vivo", "Até 100 mensagens públicas dos últimos dez minutos. Pontes privadas ficam de fora."),
    el("div", { class: "acoes" }, estado, pausa), busca, lista);
  async function moderar(m, tipo) {
    let texto;
    if (tipo === "editar") {
      texto = prompt("Editar as cópias do Global. A edição será identificada e o original será preservado.", m.texto);
      if (!texto?.trim()) return;
    }
    const motivo = prompt("Informe o motivo para " + tipo + " · " + m.usuario.nome);
    if (!motivo?.trim() || !confirmDialog("Confirmar a ação de " + tipo + "? Ela ficará registrada na auditoria privada.")) return;
    try {
      const r = await apiRequest(path + "/" + m.id + "/" + tipo, { method: "POST", body: { texto, motivo } });
      toast(r.resultado);
    } catch (e) { toast(e.message, "error"); }
  }
  function linha(m) {
    const u = m.usuario;
    const s = m.servidor;
    return el("article", { class: "pcard mensagem" },
      el("div", { class: "pessoa" }, avatar(u), el("strong", {}, u.nome), badge(PLATFORM_LABEL[m.plataforma], "brand"), el("small", {}, formatDate(m.em))),
      el("p", { class: "corpo" }, m.texto || "Mensagem com mídia"),
      el("details", {}, el("summary", {}, "Usuário e servidor"),
        el("p", {}, "@" + u.username + " · " + u.id),
        el("p", {}, "Conta criada em " + (u.criado ? formatDate(u.criado) : "data indisponível")),
        el("div", { class: "pessoa" }, avatar(s), s.nome + " · " + s.id), el("small", {}, "Mensagem " + m.id)),
      el("div", { class: "acoes" }, acao("Editar cópias", () => moderar(m, "editar")),
        acao("Excluir", () => moderar(m, "apagar"), "danger"), acao("Banir do Global", () => moderar(m, "banir"), "danger")));
  }
  function filtrar() {
    for (const [id, item] of linhas) item.no.hidden = !item.chave.includes(busca.value.toLowerCase());
  }
  busca.oninput = filtrar;
  async function carregar() {
    if (!isCurrent(token) || !Session.user) return;
    try {
      if (document.hidden) return;
      const { mensagens } = await apiRequest(path);
      if (!isCurrent(token)) return;
      const ids = new Set(mensagens.map(m => m.id));
      for (const [id, item] of linhas) if (!ids.has(id)) { item.no.remove(); linhas.delete(id); }
      if (pausado) return;
      for (const m of mensagens.reverse()) {
        const anterior = linhas.get(m.id);
        if (anterior?.texto === m.texto) continue;
        const no = linha(m);
        if (anterior) anterior.no.replaceWith(no);
        else lista.prepend(no);
        linhas.set(m.id, { no, texto: m.texto, chave: [m.id, m.usuario.nome, m.usuario.username, m.usuario.id, m.servidor.nome, m.servidor.id].join(" ").toLowerCase() });
      }
      filtrar();
      estado.textContent = mensagens.length ? "Atualizado às " + new Date().toLocaleTimeString(document.documentElement.lang) : "Aguardando mensagens";
    } catch (e) {
      if (!isCurrent(token)) return;
      if (e.status === 401 || e.status === 403) { mount(lista); linhas.clear(); ++state.token; }
      estado.textContent = e.message;
    } finally {
      if (isCurrent(token)) setTimeout(carregar, 4000);
    }
  }
  carregar();
}
