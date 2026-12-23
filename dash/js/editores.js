function abasEditor(opcoes, valor, mudar) {
  const grupo = el("div", { class: "seg seg--s ed-abas" });
  for (const [id, nome] of Object.entries(opcoes)) {
    grupo.append(el("button", { type: "button", value: id, "aria-selected": String(id === valor), onclick() {
      for (const item of grupo.children) item.setAttribute("aria-selected", String(item.value === id));
      mudar(id);
    } }, nome));
  }
  return grupo;
}

function previaMensagem(origem = "fluxer", destino = "discord") {
  const chat = el("div", { class: "ed-chat", "data-no-i18n": true });
  const abas = abasEditor({ discord: "Discord", fluxer: "Fluxer", stoat: "Stoat" }, destino, rede => {
    destino = rede;
    atualizar();
  });
  const painel = el("div", { class: "ed-painel stack" },
    el("div", { class: "ed-linha" }, el("h3", {}, "Prévia"), el("small", { class: "muted" }, "● Ao vivo")), abas, chat);
  let atual;
  function atualizar(opcoes = atual) {
    if (!opcoes) return;
    atual = opcoes;
    const { modelo, mensagem, servidor, cor, webhook, ocultar } = opcoes;
    const rede = servidor?.plataforma || origem;
    const stoat = destino === "stoat";
    const nome = servidor?.nome || "Aurora";
    const usuario = opcoes.usuario || Session.user;
    const autor = usuario.nome || "Lia";
    const dados = {
      nickname: autor, username: usuario.username || autor.toLowerCase().replace(/\s/g, ""),
      badge: "Staff", plataform: rede === destino ? "" : PLATFORM_LABEL[rede],
      servername: !ocultar && modelo.servidor !== false ? nome : "", message: mensagem
    };
    const titulo = preencherFormato(modelo.autor, dados, () => "").replace(/ +/g, " ");
    const perfil = !ocultar && modelo.perfil !== false && !(rede === "discord" && destino === "discord");
    const texto = preencherFormato(modelo.corpo, dados, rotulo => perfil ? "[" + rotulo + "](https://globalbot.site)" : "");
    const bot = el("img", { src: "/assets/icons/earth.png", alt: "", class: "ed-bot" });
    const cabecalho = el("div", { class: "ed-autor" }, webhook ? titulo : "Global", el("b", {}, stoat ? "BOT" : "APP"),
      el("time", {}, "Hoje às " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })));
    const corpo = el("div", { class: "ed-texto" }, textoAnuncio(texto));
    const identificacao = stoat ? [modelo.avatar && avatar(usuario), titulo] : [
      autor + " (" + dados.username + ") ",
      el("img", { src: "/assets/icons/" + rede + ".png", class: "ed-rede", alt: PLATFORM_LABEL[rede] })
    ];
    const ficha = el("div", { class: "ed-embed" },
      el("div", {}, el("strong", {}, identificacao),
        corpo, dados.servername && el("div", { class: "ed-rodape" }, dados.servername, !stoat && perfil && el("span", { class: "anuncio-link" }, " · Ver perfil"))),
      !stoat && modelo.avatar && avatar(usuario, "ed-foto"));
    ficha.style.borderColor = cor || "#0B0B0B";
    mount(chat, el("div", { class: "ed-canal" }, "#  chat-global"),
      el("div", { class: "ed-post" }, webhook ? avatar(usuario) : bot,
        el("div", {}, cabecalho, webhook ? corpo : ficha)));
  }
  return { painel, atualizar };
}

function camposLayout(layout, salvar) {
  const modelo = modeloSalvo(layout && "webhook" in layout ? layout.webhook : layout);
  const destino = state.server.servidor.plataforma;
  const previa = previaMensagem(destino === "fluxer" ? "discord" : "fluxer", destino);
  const exemplo = el("textarea", { class: "inp", rows: 2, maxlength: 1800 }, "Alguém quer entrar na call?");
  previa.painel.append(el("label", { class: "upd-field" }, "Mensagem de exemplo", exemplo));
  const aviso = el("p", { class: "muted invalido", role: "status" });
  const autor = el("input", { class: "inp", value: modelo.autor, maxlength: 80 });
  const corpo = el("textarea", { class: "inp", rows: 3, maxlength: 300 }, modelo.corpo);
  const confirmar = acao("Salvar formato", () => salvar({ autor: autor.value, corpo: corpo.value }), "fill");
  function atualizar() {
    const erro = erroFormato(autor.value, corpo.value);
    confirmar.disabled = Boolean(erro);
    aviso.textContent = erro;
    aviso.hidden = !erro;
    if (!erro) previa.atualizar({ modelo: { autor: autor.value, corpo: corpo.value }, mensagem: exemplo.value,
      webhook: true, ocultar: state.pending.ocultarInfoRecebida ?? state.server.config.ocultarInfoRecebida });
  }
  function campo(entrada, titulo, variaveis) {
    entrada.spellcheck = false;
    entrada.oninput = atualizar;
    return el("div", {}, el("label", { class: "upd-field" }, titulo, entrada), el("div", { class: "ed-tags" }, variaveis.map(v =>
      el("button", { type: "button", onclick() {
        entrada.setRangeText(v, entrada.selectionStart, entrada.selectionEnd, "end");
        entrada.focus();
        atualizar();
      } }, v))));
  }
  exemplo.oninput = atualizar;
  atualizar();
  const nomes = ["$badge", "$plataform", "$nickname", "$username"];
  return el("div", { class: "ed-grid" }, el("div", { class: "stack" },
    campo(autor, "Autor", nomes), campo(corpo, "Mensagem", ["$message", "$servername", "$profile{Ver perfil}", ...nomes]),
    aviso, el("a", { class: "muted", href: "/docs/wiki/linguagem", target: "_blank", rel: "noopener" }, "Como usar as variáveis"),
    el("div", { class: "ed-acoes" }, acao("Restaurar padrão", () => salvar(null)), confirmar)), previa.painel);
}

function seletorCor(mudar) {
  const amostra = el("input", { type: "color", "aria-label": "Escolher cor" });
  const numero = max => el("input", { class: "inp", type: "number", inputmode: "numeric", min: 0, max, required: true });
  const hex = el("input", { class: "inp", maxlength: 7, spellcheck: "false" });
  const rgb = [numero(255), numero(255), numero(255)];
  const inteiro = numero(16777215);
  const cursor = el("i");
  const plano = el("div", { class: "ed-plano" }, cursor);
  const matiz = el("input", { class: "ed-matiz", type: "range", min: 0, max: 360, step: "any", "aria-label": "Matiz" });
  let s = 1, v = 1;
  function aplicar(n, calcular = true, foco) {
    const canais = [n >> 16, (n >> 8) & 255, n & 255];
    if (calcular) {
      const [r, g, b] = canais;
      const max = Math.max(...canais), delta = max - Math.min(...canais);
      v = max / 255;
      s = max ? delta / max : 0;
      if (delta) {
        const h = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
        matiz.value = (h * 60 + 360) % 360;
      }
    }
    plano.style.backgroundColor = "hsl(" + matiz.value + " 100% 50%)";
    cursor.style.left = s * 100 + "%";
    cursor.style.top = (1 - v) * 100 + "%";
    const cor = "#" + n.toString(16).padStart(6, "0");
    amostra.value = cor;
    if (foco !== hex) hex.value = cor.toUpperCase();
    inteiro.value = n;
    rgb.forEach((input, i) => { input.value = canais[i]; });
    mudar(cor);
  }
  function pintar() {
    const canal = i => {
      const k = (i + Number(matiz.value) / 60) % 6;
      return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))));
    };
    aplicar(canal(5) * 65536 + canal(3) * 256 + canal(1), false);
  }
  function apontar(e) {
    const rect = plano.getBoundingClientRect();
    s = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    v = 1 - Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pintar();
  }
  plano.onpointerdown = e => { plano.setPointerCapture(e.pointerId); apontar(e); };
  plano.onpointermove = e => { if (plano.hasPointerCapture(e.pointerId)) apontar(e); };
  matiz.oninput = pintar;
  amostra.oninput = () => aplicar(parseInt(amostra.value.slice(1), 16));
  hex.oninput = () => /^#?[0-9a-f]{6}$/i.test(hex.value) ? aplicar(parseInt(hex.value.replace("#", ""), 16), true, hex) : mudar(null);
  inteiro.oninput = () => inteiro.validity.valid ? aplicar(inteiro.valueAsNumber) : mudar(null);
  for (const input of rgb) input.oninput = () => rgb.every(i => i.validity.valid) ? aplicar(rgb.reduce((n, i) => n * 256 + i.valueAsNumber, 0)) : mudar(null);
  const campos = [hex, ...rgb, inteiro];
  const painel = el("div", { class: "stack" }, el("div", { class: "ed-linha" }, el("h3", {}, "Cor da embed"), amostra), plano, matiz,
    el("div", { class: "ed-valores" }, ["HEX", "R", "G", "B", "Inteiro"].map((label, i) => el("label", { class: "upd-field" }, label, campos[i]))));
  return { painel, definir: cor => aplicar(parseInt(cor.slice(1), 16)) };
}

function pageCores(view, token) {
  let tipo = "servidor";
  let plataforma = "fluxer", destino, cor, versao = 0, timer;
  const id = el("input", { class: "inp", placeholder: "Cole o ID do servidor", maxlength: 26, autocomplete: "off" });
  const rotulo = el("span", {}, "ID do servidor");
  const tipos = abasEditor({ servidor: "Servidor", usuario: "Usuário" }, tipo, novo => {
    if (tipo === novo) return;
    tipo = novo;
    rotulo.textContent = tipo === "usuario" ? "ID do usuário" : "ID do servidor";
    id.placeholder = "Cole o " + rotulo.textContent;
    id.value = "";
    buscar();
  });
  const resultado = el("div", { class: "ed-servidor", role: "status" });
  const previa = previaMensagem();
  const aviso = el("small", { class: "muted", role: "status" });
  const salvar = acao("Salvar cor", () => enviar(cor), "fill");
  const restaurar = acao("Restaurar padrão", () => enviar(null));
  const atualizar = valor => {
    cor = valor;
    salvar.disabled = !destino || !cor;
    restaurar.disabled = !destino;
    aviso.textContent = cor ? (tipo === "usuario" ? "A cor pessoal tem prioridade nesta plataforma." : "Cores pessoais e de badges têm prioridade.") : "Use HEX com seis dígitos, RGB de 0 a 255 ou inteiro de 0 a 16777215.";
    if (cor) previa.atualizar({ usuario: destino?.usuario, servidor: destino?.servidor || { nome: "Aurora", plataforma }, modelo: {
      autor: autorPadrao, corpo: "$message", avatar: true, servidor: true, icone: true, perfil: true
    }, mensagem: "Alguém quer entrar na call?", cor });
  };
  const seletor = seletorCor(atualizar);
  function buscar() {
    clearTimeout(timer);
    const atual = ++versao;
    destino = null;
    seletor.definir("#0330ef");
    const codigo = id.value.trim();
    const valido = plataforma === "stoat" ? /^[0-9A-HJKMNP-TV-Z]{26}$/ : /^\d{15,25}$/;
    if (!valido.test(codigo)) return mount(resultado, codigo ? "Confira o ID e a plataforma." : "Informe o ID para carregar a cor atual.");
    mount(resultado, "Buscando…");
    const url = (tipo === "usuario" ? "/dash/equipe/cores/" : "/dash/servidores/") + plataforma + "/" + codigo;
    timer = setTimeout(async () => {
      try {
        const dados = await apiRequest(url);
        const servidor = dados[tipo], config = dados.config;
        if (!isCurrent(token) || versao !== atual) return;
        if (servidor.id !== codigo || servidor.plataforma !== plataforma) throw new Error("ID ou plataforma incompatível.");
        destino = { [tipo]: servidor, url };
        mount(resultado, avatar(servidor), el("div", {}, el("strong", { "data-no-i18n": true }, servidor.nome), el("p", {}, PLATFORM_LABEL[plataforma])));
        seletor.definir(config.cor || "#0b0b0b");
      } catch (e) {
        if (versao === atual && isCurrent(token)) mount(resultado, e.message);
      }
    }, 350);
  }
  async function enviar(valor) {
    if (!destino || formulario.inert) return;
    formulario.inert = true;
    try {
      const { config } = await apiRequest(destino.url, { method: "PATCH", body: { cor: valor } });
      if (!isCurrent(token)) return;
      seletor.definir(config.cor || "#0b0b0b");
      toast(valor ? "Cor salva" : "Cor padrão restaurada");
    } catch (e) {
      if (isCurrent(token)) toast(e.message, "error");
    } finally { formulario.inert = false; }
  }
  id.oninput = buscar;
  const abas = abasEditor(PLATFORM_LABEL, plataforma, rede => { plataforma = rede; buscar(); });
  const formulario = el("div", { class: "stack ed-painel" }, el("h3", {}, "Definir cor"), tipos, abas,
    el("label", { class: "upd-field" }, rotulo, id), resultado, seletor.painel, aviso,
    el("div", { class: "ed-acoes" }, restaurar, salvar));
  mount(view, pageHead("Cores das mensagens", "Escolha um servidor ou usuário e a plataforma de origem."),
    el("div", { class: "ed-grid" }, formulario, previa.painel));
  buscar();
}
