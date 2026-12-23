function textoAnuncio(texto) {
  return texto.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g).map((parte, i) => {
    if (i % 2 === 0) return parte;
    if (parte.startsWith("**")) return el("strong", {}, parte.slice(2, -2));
    if (parte.startsWith("`")) return el("code", {}, parte.slice(1, -1));
    return el("span", { class: "anuncio-link" }, parte.slice(1, parte.indexOf("]")));
  });
}

function previaAnuncio(webhook) {
  const icone = "/assets/anuncio.png";
  const selo = el("span", { class: "anuncio-selo" });
  const texto = el("div", { class: "anuncio-texto" });
  const autor = !webhook && el("strong", { class: "anuncio-autor" },
    el("img", { src: icone, alt: "", width: 20, height: 20 }), "Anúncios do Global");
  const chat = el("div", { class: "anuncio-previa", "data-no-i18n": true },
    el("img", { src: webhook ? icone : "/assets/icons/earth.png", alt: "", width: 38, height: 38 }),
    el("div", {}, el("div", { class: "anuncio-nome" },
      el("strong", {}, webhook ? "Anúncio do Global" : "Global"), selo), texto));
  const painel = el("section", { class: "anuncio-caso" },
    el("h4", {}, webhook ? "Com webhook" : "Sem webhook"), chat);

  function atualizar(plataforma, anuncio) {
    const stoat = plataforma === "stoat";
    const embed = !webhook || anuncio.formato === "embed";
    chat.dataset.plataforma = plataforma;
    selo.textContent = plataforma === "discord" ? "APP" : stoat && webhook ? "WEBHOOK" : "BOT";
    texto.classList.toggle("anuncio-embed", embed);
    texto.style.borderLeftColor = anuncio.cor;
    const titulo = anuncio.titulo.trim();
    const rodape = anuncio.rodape.trim();
    let descricao = anuncio.descricao.trim() || "…";
    if (stoat && rodape) descricao += "\n\n" + rodape;
    if (stoat && !webhook && titulo) descricao = "**" + titulo + "**\n\n" + descricao;
    mount(texto, autor, titulo && (!stoat || webhook) && el("strong", {}, titulo),
      el("div", {}, textoAnuncio(descricao)), !stoat && rodape && el("small", {}, rodape));
  }
  return { painel, atualizar };
}

function pageAnuncios(view, token) {
  const caminho = "/dash/equipe/anuncios";
  const campo = (label, input) => el("label", { class: "upd-field" }, label, input);
  const opcao = (value, label) => el("option", { value }, label);
  const destino = el("select", { class: "sel" }, opcao("global", "Chat global"), opcao("pontes", "Todas as pontes"), opcao("ambos", "Ambos"));
  const formato = el("select", { class: "sel" }, opcao("texto", "Mensagem"), opcao("embed", "Embed"));
  const titulo = el("input", { class: "inp", maxlength: 100, placeholder: "Título do anúncio" });
  const descricao = el("textarea", { class: "inp", maxlength: 1800, required: true, placeholder: "Escreva seu anúncio…" });
  const rodape = el("input", { class: "inp", maxlength: 90, placeholder: "Opcional" });
  const cor = el("input", { type: "color", class: "anuncio-cor", value: "#0330ef" });
  const cabecalho = el("div", { class: "anuncio-campos" }, campo("Título", titulo), campo("Cor", cor), contaGotas(cor));
  const final = campo("Rodapé", rodape);
  const enviar = el("button", { type: "submit", class: "btn btn--sm btn--fill", disabled: true }, "Enviar anúncio");
  const progresso = el("div", { class: "muted", role: "status" });
  let plataforma = "discord";
  const previas = [previaAnuncio(true), previaAnuncio(false)];
  const redes = el("div", { class: "seg seg--s", role: "group", "aria-label": "Plataforma da prévia" },
    ["discord", "fluxer", "stoat"].map(rede => el("button", {
      type: "button", value: rede, "data-no-i18n": true,
      onclick: () => { plataforma = rede; desenhar(); }
    }, PLATFORM_LABEL[rede])));
  const formulario = el("form", { class: "stack" },
    el("div", { class: "two" }, campo("Destino", destino), campo("Formato", formato)),
    cabecalho, campo("Mensagem", descricao), final,
    el("div", { class: "member__actions" }, enviar, progresso));
  mount(view, pageHead("Anúncios", "O Global usa o webhook de cada canal quando disponível. Caso contrário, o bot envia o anúncio em um embed."),
    el("div", { class: "two anuncio-grid" },
      card("Novo anúncio", null, formulario),
      card("Prévia", null, redes, previas.map(previa => previa.painel))));
  function dadosAnuncio() {
    const embed = formato.value === "embed";
    return {
      destino: destino.value, formato: formato.value, descricao: descricao.value,
      titulo: embed ? titulo.value : "", rodape: embed ? rodape.value : "", cor: embed ? cor.value : cor.defaultValue
    };
  }
  function desenhar() {
    const anuncio = dadosAnuncio();
    cabecalho.hidden = final.hidden = anuncio.formato !== "embed";
    for (const botao of redes.children) botao.setAttribute("aria-pressed", botao.value === plataforma);
    for (const previa of previas) previa.atualizar(plataforma, anuncio);
  }
  function mostrar(envio) {
    enviar.disabled = !!envio && !envio.finalizado;
    if (!envio) return;
    progresso.textContent = (envio.finalizado ? "Concluído" : "Enviando") + " · " + envio.enviados + "/" + envio.total + " enviados · " + envio.falhas + " falhas";
    if (!envio.finalizado) setTimeout(consultar, 2000);
  }
  async function consultar() {
    if (!isCurrent(token)) return;
    try {
      const data = await apiRequest(caminho);
      if (isCurrent(token)) mostrar(data.envio);
    } catch (e) {
      if (isCurrent(token)) mount(progresso, e.message, acao("Verificar", consultar));
    }
  }
  formulario.oninput = desenhar;
  formulario.onsubmit = async e => {
    e.preventDefault();
    if (enviar.disabled || !descricao.value.trim()) return;
    const perguntas = {
      global: "Enviar este anúncio agora para o chat global?",
      pontes: "Enviar este anúncio agora para todas as pontes?",
      ambos: "Enviar este anúncio agora para o chat global e todas as pontes?"
    };
    if (!confirmDialog(perguntas[destino.value])) return;
    const body = dadosAnuncio();
    enviar.disabled = true;
    try {
      const data = await apiRequest(caminho, { method: "POST", body });
      if (!isCurrent(token)) return;
      formulario.reset();
      desenhar();
      mostrar(data.envio);
    } catch (e) {
      if (!isCurrent(token)) return;
      toast(e.message, "error");
      consultar();
    }
  };
  desenhar();
  consultar();
}
