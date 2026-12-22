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
    const vinculadas = data.vinculadas || [];
    const par = data.confirmar;
    const livres = Object.keys(PLATFORM_LABEL).filter(rede => rede !== user.plataforma && !vinculadas.some(c => c.plataforma === rede));
    function iniciar(plataforma) {
      if (plataforma !== "stoat" && user.plataforma !== "stoat") return mudar("/iniciar", "POST", { plataforma });
      entrarStoat(async codigo => {
        const resposta = await apiRequest(path + "/iniciar", { method: "POST", body: { plataforma, codigo } });
        location.assign(resposta.url);
      });
    }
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
    view.append(card("Contas", "Gerencie seus servidores com um único login. As badges são compartilhadas e as permissões de equipe continuam na conta original.",
      conta(PLATFORM_LABEL[user.plataforma], user),
      user.plataforma === "stoat" && el("a", { href: "/perfil/stoat/" + user.id }, "Ver perfil público"),
      ...vinculadas.map(c => el("div", { class: "linha" }, conta(PLATFORM_LABEL[c.plataforma], c),
        acao("Desvincular", () => {
          if (confirmDialog("Desvincular " + c.nome + " do " + PLATFORM_LABEL[c.plataforma] + "?")) mudar("/" + c.plataforma, "DELETE");
        }))),
      par && conta(PLATFORM_LABEL[par.plataforma], par),
      par ? el("div", { class: "acoes" },
        acao("Confirmar vínculo", () => mudar("/vincular", "POST", { id: par.id }), "fill"),
        acao("Cancelar", () => mudar("/cancelar", "DELETE"))) :
        el("div", { class: "acoes" }, livres.map(rede => acao("Vincular " + PLATFORM_LABEL[rede], () => iniciar(rede))))));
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

function editorPorDestino(token) {
  const { servidor, config, permissoes } = state.server;
  const base = `/dash/servidores/${servidor.plataforma}/${servidor.id}`;
  const seletor = el("select", { class: "sel", onchange: mostrar });
  const campos = el("div");
  const aviso = el("div", { class: "muted", role: "status" });
  const painel = el("details", { class: "editor", hidden: !permissoes.dono },
    el("summary", {}, "Personalizar mensagem"),
    el("label", { class: "field" }, el("span", {}, "Destino"), seletor),
    aviso, campos);
  const bloco = card(null, null, painel);
  bloco.hidden = painel.hidden;
  const destinos = new Map();

  function adicionar(id, nome, layout, url, grupo) {
    destinos.set(id, { layout, url });
    grupo.append(el("option", { value: id, "data-no-i18n": grupo !== seletor }, nome));
  }

  function mostrar() {
    const destino = destinos.get(seletor.value);
    if (!destino) return;
    if (!destino.editor) {
      destino.editor = camposLayout(destino.layout, async layout => {
        if (state.salvando || !isCurrent(token)) return;
        state.salvando = true;
        $("#saveb").disabled = true;
        painel.inert = true;
        try {
          const dados = await apiRequest(destino.url, { method: "PATCH", body: { layout } });
          if (!isCurrent(token)) return;
          if (destino.url === base) config.layout = dados.config.layout;
          destino.layout = layout;
          destino.editor = null;
          mostrar();
          toast(destino.url === base ? "Formato do chat global salvo" : "Layout da ponte salvo");
        } catch (error) {
          if (isCurrent(token)) toast(error.message, "error");
        } finally {
          painel.inert = false;
          $("#saveb").disabled = false;
          state.salvando = false;
        }
      });
    }
    mount(campos, destino.editor);
  }

  if (permissoes.dono) {
    adicionar("global", "Chat global", config.layout, base, seletor);
    mostrar();
  }

  async function carregarPontes() {
    mount(aviso, "Carregando pontes…");
    try {
      const { pontes } = await apiRequest(base + "/pontes");
      if (!isCurrent(token)) return;
      const grupo = el("optgroup", { label: "Pontes" });
      for (const ponte of pontes) {
        if (!ponte.editarLayout) continue;
        const canal = ponte.participantes.find(p => p.eu)?.canalNome;
        const nome = ponte.nome + (canal ? " · #" + canal : "");
        adicionar(ponte.codigo, nome, ponte.layout, base + "/pontes/" + encodeURIComponent(ponte.codigo), grupo);
      }
      aviso.hidden = true;
      if (!grupo.children.length) return;
      seletor.append(grupo);
      bloco.hidden = painel.hidden = false;
      mostrar();
    } catch (error) {
      if (!isCurrent(token)) return;
      bloco.hidden = false;
      if (!permissoes.dono) mount(bloco, aviso);
      mount(aviso, error.message, acao("Tentar novamente", () => {
        if (!permissoes.dono) mount(bloco, painel);
        painel.append(aviso, campos);
        carregarPontes();
      }));
    }
  }
  carregarPontes();
  return bloco;
}

function editorLayout(layout, salvar) {
  return el("details", { class: "editor" }, el("summary", {}, "Personalizar mensagem"), camposLayout(layout, salvar));
}

function camposLayout(layout, salvar) {
  const modelo = modeloSalvo(layout);
  const autor = el("input", { class: "input", spellcheck: "false", value: modelo.autor });
  const corpo = el("textarea", { class: "input", rows: 4, spellcheck: "false" }, modelo.corpo);
  const preview = el("div", { class: "amostra" });
  const aviso = el("p", { class: "muted", role: "status" });
  const confirmar = acao("Salvar formato", () => {
    if (!erroFormato(autor.value, corpo.value)) salvar({ autor: autor.value.trim(), corpo: corpo.value.trim() });
  }, "fill");
  const exemplo = { badge: "Staff", plataform: "Fluxer", nickname: "Lia", username: "lia", servername: "Aurora", message: "Alguém aí joga hoje à noite?" };
  function atualizar() {
    const erro = erroFormato(autor.value, corpo.value);
    confirmar.disabled = Boolean(erro);
    aviso.textContent = erro || "Formato válido.";
    aviso.classList.toggle("invalido", Boolean(erro));
    preview.hidden = Boolean(erro);
    if (erro) return;
    const nome = preencherFormato(autor.value, exemplo, () => "").replace(/ +/g, " ");
    let link;
    const texto = preencherFormato(corpo.value, exemplo, rotulo => {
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
  return el("div", { class: "stack" },
    el("p", { class: "muted" }, "Use $badge e $nickname no autor e $message na mensagem. $username é opcional. Clique numa função para inserir no cursor."),
    campo("Autor", autor, nomes), campo("Mensagem", corpo, ["$message", "$servername", "$profile{Ver perfil}", ...nomes]),
    aviso, preview, el("p", { class: "muted" }, "Ficou com dúvidas? ",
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

function conteudoChat(m) {
  const partes = [];
  const texto = m.texto || "";
  let inicio = 0;
  for (const match of texto.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi)) {
    const trecho = match[0].replace(/[.,;:!?)\]]+$/, "");
    let url;
    try {
      url = new URL(/^www\./i.test(trecho) ? "https://" + trecho : trecho);
    } catch { continue; }
    const rotulo = /\.(mp4|mov|webm|m4v|avi|mkv|ogv|3gp)$/i.test(url.pathname) ? "[video]"
      : /\.(png|jpe?g|gif|webp|avif|bmp|heic|svg)$/i.test(url.pathname) ? "[imagem]" : trecho;
    partes.push(texto.slice(inicio, match.index),
      el("a", { href: url.href, target: "_blank", rel: "noopener noreferrer" }, rotulo));
    inicio = match.index + trecho.length;
  }
  partes.push(texto.slice(inicio));
  if (m.midias?.length) partes.push(texto ? " " : "", m.midias.join(" "));
  return texto || m.midias?.length ? partes : "Mensagem com mídia";
}

async function acompanhar(lista, token) {
  if (!isCurrent(token) || !Session.user?.equipe) return;
  try {
    if (!document.hidden) {
      const { mensagens } = await apiRequest("/dash/equipe/chat");
      if (!isCurrent(token)) return;
      mount(lista, mensagens.length ? mensagens.slice(0, 3).map(m => el("li", { class: "live" },
        avatar(m.usuario), el("div", { "data-no-i18n": true }, el("strong", {}, m.usuario.nome,
          el("em", {}, PLATFORM_LABEL[m.plataforma])), el("span", { "data-no-i18n": true }, conteudoChat(m))),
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
  const paginas = [null];
  let proxima = null;
  let timer;
  let requisicao = 0;
  let pausado = false;
  const pausa = acao("Pausar", () => {
    pausado = !pausado;
    pausa.textContent = pausado ? "Retomar" : "Pausar";
  });
  const anterior = acao("Mais recentes", () => mudarPagina(-1));
  const antigas = acao("Mais antigas", () => mudarPagina(1));
  const aoVivo = acao("Voltar ao vivo", () => mudarPagina(0));
  anterior.hidden = antigas.hidden = aoVivo.hidden = true;
  mount(view, pageHead("Chat ao vivo", "Mensagens públicas dos últimos 7 dias. Pontes privadas ficam de fora."),
    el("div", { class: "acoes" }, estado, pausa, anterior, antigas, aoVivo), busca, lista);
  function mudarPagina(direcao) {
    if (direcao > 0) paginas.push(proxima);
    else if (direcao < 0) paginas.pop();
    else paginas.length = 1;
    pausado = false;
    pausa.textContent = "Pausar";
    anterior.hidden = aoVivo.hidden = paginas.length === 1;
    antigas.hidden = true;
    estado.textContent = "Carregando…";
    linhas.clear();
    mount(lista);
    carregar();
  }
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
      el("p", { class: "corpo", "data-no-i18n": true }, conteudoChat(m)),
      el("details", {}, el("summary", {}, "Usuário e servidor"),
        el("p", {}, "@" + u.username + " · " + u.id),
        el("p", {}, "Conta criada em " + (u.criado ? formatDate(u.criado) : "data indisponível")),
        el("div", { class: "pessoa" }, avatar({ ...s, plataforma: m.plataforma }), s.nome + " · " + s.id), el("small", {}, "Mensagem " + m.id)),
      el("div", { class: "acoes" }, acao("Editar cópias", () => moderar(m, "editar")),
        acao("Excluir", () => moderar(m, "apagar"), "danger"), acao("Banir do Global", () => moderar(m, "banir"), "danger")));
  }
  function filtrar() {
    for (const [id, item] of linhas) item.no.hidden = !item.chave.includes(busca.value.toLowerCase());
  }
  busca.oninput = filtrar;
  async function carregar() {
    if (!isCurrent(token) || !Session.user) return;
    clearTimeout(timer);
    const atual = ++requisicao;
    try {
      if (document.hidden) return;
      const antes = paginas.at(-1);
      const dados = await apiRequest(antes ? path + "?antes=" + encodeURIComponent(antes) : path);
      if (!isCurrent(token) || atual !== requisicao) return;
      const { mensagens } = dados;
      const ids = new Set(mensagens.map(m => m.id));
      for (const [id, item] of linhas) if (!ids.has(id)) { item.no.remove(); linhas.delete(id); }
      if (pausado) return;
      proxima = dados.proxima;
      antigas.hidden = !proxima;
      let seguinte = null;
      for (const m of mensagens.reverse()) {
        const item = linhas.get(m.id);
        const conteudo = JSON.stringify([m.texto, m.midias]);
        if (item?.conteudo === conteudo) {
          seguinte = item.no;
          continue;
        }
        const no = linha(m);
        if (item) item.no.replaceWith(no);
        else lista.insertBefore(no, seguinte);
        seguinte = no;
        linhas.set(m.id, { no, conteudo, chave: [m.id, m.usuario.nome, m.usuario.username, m.usuario.id, m.servidor.nome, m.servidor.id].join(" ").toLowerCase() });
      }
      filtrar();
      estado.textContent = mensagens.length ? "Atualizado às " + new Date().toLocaleTimeString(document.documentElement.lang) : "Aguardando mensagens";
    } catch (e) {
      if (!isCurrent(token) || atual !== requisicao) return;
      if (e.status === 401 || e.status === 403) { mount(lista); linhas.clear(); ++state.token; }
      estado.textContent = e.message;
    } finally {
      if (isCurrent(token) && atual === requisicao) timer = setTimeout(carregar, 4000);
    }
  }
  carregar();
}
