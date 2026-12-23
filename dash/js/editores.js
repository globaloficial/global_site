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
    const { modelo, mensagem, servidor, cor, webhook, ocultar, fotos } = opcoes;
    const rede = servidor?.plataforma || origem;
    const stoat = destino === "stoat";
    const nome = servidor?.nome || "Aurora";
    const usuario = Session.user;
    const autor = usuario.nome || "Lia";
    const dados = {
      nickname: autor, username: usuario.username || autor.toLowerCase().replace(/\s/g, ""),
      badge: "Staff", plataform: rede === destino ? "" : PLATFORM_LABEL[rede],
      servername: !ocultar && modelo.servidor !== false ? nome : "", message: mensagem || (fotos?.childElementCount && !webhook ? fotos.childElementCount > 1 ? "*Mídias anexadas*" : "*Mídia anexada*" : "")
    };
    const titulo = preencherFormato(modelo.autor, dados, () => "").replace(/ +/g, " ");
    const perfil = !ocultar && modelo.perfil !== false && !(rede === "discord" && destino === "discord");
    const texto = preencherFormato(modelo.corpo, dados, rotulo => perfil ? "[" + rotulo + "](https://globalbot.site)" : "");
    const bot = el("img", { src: "/assets/icons/earth.png", alt: "", class: "ed-bot" });
    const cabecalho = el("div", { class: "ed-autor" }, webhook ? titulo : "Global", el("b", {}, stoat ? "BOT" : "APP"),
      el("time", {}, "Hoje às " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })));
    const corpo = el("div", { class: "ed-texto" }, textoAnuncio(texto));
    const ficha = el("div", { class: "ed-embed" },
      el("div", {}, el("strong", { class: perfil ? "ed-link" : "" }, stoat && modelo.avatar && avatar(usuario), titulo),
        corpo, dados.servername && el("div", { class: "ed-rodape" }, !stoat && modelo.icone && avatar(servidor || { nome }), dados.servername)),
      !stoat && modelo.avatar && avatar(usuario, "ed-foto"));
    ficha.style.borderColor = cor || "#0B0B0B";
    mount(chat, el("div", { class: "ed-canal" }, "#  chat-global"),
      el("div", { class: "ed-post" }, webhook ? avatar(usuario) : bot,
        el("div", {}, cabecalho, webhook ? corpo : ficha, fotos)));
  }
  return { painel, atualizar };
}

function camposLayout(layout, salvar, inicial = state.server?.config.modoEnvio) {
  const legado = layout && !("embed" in layout || "webhook" in layout);
  const modelos = {
    webhook: legado ? modeloSalvo(layout) : layout?.webhook || null,
    embed: layout?.embed || null
  };
  const padrao = { autor: autorPadrao, corpo: "$message", avatar: true, servidor: true, icone: true, perfil: true };
  const rascunhos = {
    embed: { ...padrao, ...modelos.embed },
    webhook: { ...(modelos.webhook || modeloSalvo(null)) }
  };
  let modo = inicial === "webhook" ? "webhook" : "embed";
  const destino = state.server?.servidor.plataforma || "discord";
  const previa = previaMensagem(destino === "fluxer" ? "discord" : "fluxer", destino);
  const exemplo = el("textarea", { class: "inp", rows: 2, maxlength: 1800 }, "Alguém quer entrar na call?");
  const fotos = el("div", { class: "ed-fotos" });
  const anexos = el("input", { type: "file", hidden: true, multiple: true, accept: "image/png,image/jpeg,image/webp,image/gif" });
  const limpar = acao("Remover imagens", () => { anexos.value = ""; anexos.onchange(); });
  limpar.hidden = true;
  anexos.onchange = () => {
    const arquivos = [...anexos.files].filter(f => /^image\/(png|jpeg|webp|gif)$/.test(f.type)).slice(0, 2);
    mount(fotos, arquivos.map(f => {
      const url = URL.createObjectURL(f);
      const imagem = el("img", { alt: f.name });
      imagem.onload = imagem.onerror = () => URL.revokeObjectURL(url);
      imagem.src = url;
      return imagem;
    }));
    limpar.hidden = !arquivos.length;
    exemplo.oninput();
  };
  previa.painel.append(el("label", { class: "upd-field" }, "Mensagem de exemplo", exemplo),
    el("div", { class: "ed-acoes" }, anexos, limpar, acao("Testar imagens", () => anexos.click())),
    el("small", { class: "muted" }, "Teste até duas imagens locais. Elas não serão enviadas. Na embed, os anexos aparecem em outra mensagem logo abaixo. A origem pode ocultar o perfil e o servidor."));
  const area = el("div", { class: "stack" });
  const abas = abasEditor({ embed: "Embed", webhook: "Webhook" }, modo, valor => { modo = valor; desenhar(); });
  function desenhar() {
    const modelo = rascunhos[modo];
    const embed = modo === "embed";
    const aviso = el("p", { class: "muted", role: "status" });
    function gravar(valor) {
      const novos = { ...modelos, [modo]: valor };
      salvar(novos.embed || novos.webhook ? novos : null, modo);
    }
    const confirmar = acao("Salvar formato", () => gravar(modelo), "fill");
    function atualizar() {
      const erro = erroFormato(modelo.autor, modelo.corpo);
      confirmar.disabled = Boolean(erro);
      aviso.textContent = erro;
      aviso.hidden = !erro;
      aviso.classList.toggle("invalido", Boolean(erro));
      if (!erro) previa.atualizar({ modelo, fotos, mensagem: exemplo.value, webhook: !embed, ocultar: state.pending.ocultarInfoRecebida ?? state.server?.config.ocultarInfoRecebida });
    }
    function campo(chave, titulo, variaveis) {
      const entrada = chave === "autor" ? el("input", { class: "inp", maxlength: 80 }) : el("textarea", { class: "inp", rows: 3, maxlength: 300 });
      entrada.value = modelo[chave];
      entrada.spellcheck = false;
      entrada.oninput = () => { modelo[chave] = entrada.value; atualizar(); };
      return el("div", {}, el("label", { class: "upd-field" }, titulo, entrada), el("div", { class: "ed-tags" }, variaveis.map(v =>
        el("button", { type: "button", onclick() {
          entrada.setRangeText(v, entrada.selectionStart, entrada.selectionEnd, "end");
          entrada.focus();
          entrada.oninput();
        } }, v))));
    }
    function opcao(chave, titulo, sim) {
      const select = el("select", { class: "sel", onchange() {
        modelo[chave] = select.value === "sim";
        atualizar();
      } }, el("option", { value: "sim" }, sim), el("option", { value: "nao" }, "Nenhum"));
      select.value = modelo[chave] ? "sim" : "nao";
      return el("label", { class: "upd-field" }, titulo, select);
    }
    const alternar = (chave, title) => switchRow({ title, checked: modelo[chave], onChange(valor) { modelo[chave] = valor; atualizar(); } });
    const nomes = ["$badge", "$plataform", "$nickname", "$username"];
    mount(area, campo("autor", embed ? "Título" : "Autor", nomes),
      campo("corpo", embed ? "Descrição" : "Mensagem", ["$message", "$servername", "$profile{Ver perfil}", ...nomes]),
      embed && el("div", { class: "ed-dupla" }, opcao("avatar", "Miniatura", "Avatar do autor"), opcao("servidor", "Rodapé", "$servername")),
      embed && alternar("icone", "Mostrar ícone do servidor"), embed && alternar("perfil", "Link do perfil no título"),
      aviso, el("a", { class: "muted", href: "/docs/wiki/linguagem", target: "_blank", rel: "noopener" }, "Como usar as variáveis"),
      el("div", { class: "ed-acoes" }, acao("Restaurar padrão", () => gravar(null)), confirmar));
    exemplo.oninput = atualizar;
    atualizar();
  }
  desenhar();
  return el("div", { class: "ed-grid" }, el("div", { class: "stack" }, abas, area), previa.painel);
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
  let plataforma = "fluxer", destino, cor, versao = 0, timer;
  const id = el("input", { class: "inp", placeholder: "Cole o ID do servidor", maxlength: 26, autocomplete: "off" });
  const resultado = el("div", { class: "ed-servidor", role: "status" });
  const previa = previaMensagem();
  const aviso = el("small", { class: "muted", role: "status" });
  const salvar = acao("Salvar cor", () => enviar(cor), "fill");
  const restaurar = acao("Restaurar padrão", () => enviar(null));
  const atualizar = valor => {
    cor = valor;
    salvar.disabled = !destino || !cor;
    restaurar.disabled = !destino;
    aviso.textContent = cor ? "Cores pessoais e de badges têm prioridade." : "Use HEX com seis dígitos, RGB de 0 a 255 ou inteiro de 0 a 16777215.";
    if (cor) previa.atualizar({ servidor: destino?.servidor || { nome: "Aurora", plataforma }, modelo: {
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
    mount(resultado, "Buscando servidor…");
    const url = "/dash/servidores/" + plataforma + "/" + codigo;
    timer = setTimeout(async () => {
      try {
        const { servidor, config } = await apiRequest(url);
        if (!isCurrent(token) || versao !== atual) return;
        if (servidor.id !== codigo || servidor.plataforma !== plataforma) throw new Error("Servidor incompatível.");
        destino = { servidor, url };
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
  const formulario = el("div", { class: "stack ed-painel" }, el("h3", {}, "Identificar servidor"), abas,
    el("label", { class: "upd-field" }, "ID do servidor", id), resultado, seletor.painel, aviso,
    el("div", { class: "ed-acoes" }, restaurar, salvar));
  mount(view, pageHead("Cores dos servidores", "Defina a cor das embeds enviadas por um servidor."),
    el("div", { class: "ed-grid" }, formulario, previa.painel));
  buscar();
}
