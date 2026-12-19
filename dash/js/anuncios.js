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
  const cabecalho = el("div", { class: "anuncio-campos" }, campo("Título", titulo), campo("Cor", cor));
  const final = campo("Rodapé", rodape);
  const enviar = el("button", { type: "submit", class: "btn btn--sm btn--fill", disabled: true }, "Enviar anúncio");
  const progresso = el("div", { class: "muted", role: "status" });
  const previa = el("div", { class: "anuncio-texto", "data-no-i18n": true });
  const formulario = el("form", { class: "stack" },
    el("div", { class: "two" }, campo("Destino", destino), campo("Formato", formato)),
    cabecalho, campo("Mensagem", descricao), final,
    el("div", { class: "member__actions" }, enviar, progresso));
  mount(view, pageHead("Anúncios", "Envie uma mensagem aos canais ativos pelo webhook do Global."),
    el("div", { class: "two anuncio-grid" },
      card("Novo anúncio", null, formulario),
      card("Prévia", null, el("div", { class: "anuncio-previa" },
        el("img", { src: "/assets/anuncio.png", alt: "", width: 44, height: 44 }),
        el("div", {}, el("strong", { "data-no-i18n": true }, "Anúncio do Global"), previa)))));
  function desenhar() {
    const embed = formato.value === "embed";
    cabecalho.hidden = final.hidden = !embed;
    previa.classList.toggle("anuncio-embed", embed);
    previa.style.borderColor = cor.value;
    mount(previa, embed && titulo.value.trim() && el("strong", {}, titulo.value.trim()),
      el("div", {}, descricao.value.trim() || "…"),
      embed && rodape.value.trim() && el("small", {}, rodape.value.trim()));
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
    const body = { destino: destino.value, formato: formato.value, titulo: titulo.value, descricao: descricao.value, rodape: rodape.value, cor: cor.value };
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
