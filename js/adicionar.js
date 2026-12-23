(() => {
  const seletor = 'a[href*="oauth2/authorize?client_id=1562253521942745089"],a[href="/invite"]';
  const convite = location.pathname.replace(/\/$/, "") === "/invite";
  document.querySelectorAll(seletor).forEach(link => { link.href = "/invite"; });
  const permissoes = [
    "Ver canais", "Enviar mensagens", "Gerenciar mensagens", "Ver histórico de mensagens",
    "Anexar arquivos", "Incorporar links", "Adicionar reações", "Usar emojis externos", "Gerenciar webhooks"
  ];
  const plataformas = [
    {
      id: "fluxer", nome: "Fluxer", comando: "g.conectar", permissoes,
      botao: "Adicionar ao Fluxer",
      link: "https://fluxer.com/oauth2/authorize?client_id=1562253521942745089&scope=bot&permissions=4503600164629568"
    },
    {
      id: "discord", nome: "Discord", comando: "/conectar", permissoes,
      botao: "Adicionar ao Discord",
      link: "https://discord.com/oauth2/authorize?client_id=1570965038087413971&permissions=2252764571102209&integration_type=0&scope=applications.commands+bot"
    },
    {
      id: "stoat", nome: "Stoat", comando: "g.conectar",
      permissoes: ["Ver canais", "Enviar mensagens", "Gerenciar mensagens", "Enviar arquivos", "Inserir embeds", "Reagir", "Masquerade", "Gerenciar webhooks"],
      botao: "Adicionar ao Stoat",
      link: "https://stoat.chat/bot/01M7ZPBRQA2YZXZMYHFF1D65P6"
    }
  ];

  const textos = {
    pt: {
      titulo: "Adicionar o Global",
      autorizar: "Escolha o servidor e autorize o Global.",
      conferir: "Confira as permissões do bot no canal.",
      usar: "No canal escolhido, use",
      acesso: "Você precisa de Gerenciar Servidor para adicionar o Global e de Gerenciar Canais para conectar o chat.",
      acessoStoat: "O convite abre a página do Global no Stoat. Para conectar o chat, você precisa de Gerenciar Canais.",
      permissoesBot: "Permissões recomendadas"
    },
    en: {
      titulo: "Add Global",
      autorizar: "Choose the server and authorize Global.",
      conferir: "Check the bot’s permissions in the channel.",
      usar: "In that channel, use",
      acesso: "You need Manage Server to add the bot and Manage Channels to connect a channel.",
      acessoStoat: "Choose a server on the bot’s page. You need Manage Channels to connect a channel.",
      permissoesBot: "Recommended permissions"
    },
    es: {
      titulo: "Añadir Global",
      autorizar: "Elige el servidor y autoriza a Global.",
      conferir: "Revisa los permisos del bot en el canal.",
      usar: "En el canal elegido, usa",
      acesso: "Necesitas Gestionar servidor para añadir el bot y Gestionar canales para conectar el canal.",
      acessoStoat: "Elige un servidor en la página del bot. Necesitas Gestionar canales para conectar el canal.",
      permissoesBot: "Permisos recomendados"
    }
  };

  function elemento(tag, classe, texto) {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    if (texto) no.textContent = texto;
    return no;
  }

  function icone({ id }) {
    const imagem = elemento("img", "am-icone");
    imagem.src = "/assets/icons/" + id + ".png";
    imagem.alt = "";
    imagem.width = imagem.height = 36;
    return imagem;
  }

  function abrir() {
    if (document.querySelector("dialog.am")) return;
    const idioma = document.documentElement.lang.split("-")[0];
    const { titulo, autorizar, conferir, usar, acesso, acessoStoat, permissoesBot } = textos[idioma] || textos.pt;
    const modal = elemento("dialog", "am");
    modal.setAttribute("aria-labelledby", "am-title");
    const caixa = elemento("div", "am-box");
    const fechar = elemento("button", "am-x", "×");
    fechar.setAttribute("aria-label", "Fechar");
    fechar.onclick = () => modal.close();
    const conteudo = elemento("div", "am-view");
    caixa.append(fechar, conteudo);
    modal.append(caixa);

    function cabecalho(nome, plataforma) {
      const h2 = elemento("h2", "am-title", nome);
      h2.id = "am-title";
      h2.tabIndex = -1;
      if (plataforma) h2.prepend(icone(plataforma));
      conteudo.replaceChildren(h2);
      modal.scrollTop = 0;
      if (modal.open) h2.focus({ preventScroll: true });
    }

    function escolher(anterior) {
      cabecalho(titulo);
      const opcoes = elemento("div", "am-choices");
      for (const plataforma of plataformas) {
        const botao = elemento("button", "am-choice");
        const seta = elemento("span", "am-arrow", "→");
        seta.setAttribute("aria-hidden", "true");
        botao.append(icone(plataforma), plataforma.nome, seta);
        botao.onclick = () => detalhes(plataforma);
        opcoes.append(botao);
      }
      conteudo.append(elemento("p", "am-note", "Escolha a plataforma do seu servidor."), opcoes);
      if (anterior) opcoes.children[plataformas.indexOf(anterior)].focus({ preventScroll: true });
    }

    function detalhes(plataforma) {
      cabecalho(plataforma.nome, plataforma);
      const lista = elemento("ul", "am-perms");
      for (const nome of plataforma.permissoes) lista.append(elemento("li", "", nome));
      const passos = elemento("ol", "am-steps");
      const comando = elemento("li", "", usar + " ");
      comando.append(elemento("code", "am-cmd", plataforma.comando));
      passos.append(elemento("li", "", autorizar), elemento("li", "", conferir), comando);
      const acoes = elemento("div", "am-actions");
      const voltar = elemento("button", "am-voltar", "Voltar");
      voltar.onclick = () => escolher(plataforma);
      const adicionar = elemento("a", "am-add", plataforma.botao);
      adicionar.href = plataforma.link;
      adicionar.target = "_blank";
      adicionar.rel = "noopener noreferrer";
      acoes.append(voltar, adicionar);
      conteudo.append(
        elemento("p", "am-note", plataforma.id === "stoat" ? acessoStoat : acesso),
        elemento("h3", "", "Como conectar"), passos,
        elemento("h3", "", permissoesBot), lista, acoes
      );
    }

    modal.addEventListener("click", evento => {
      if (evento.target === modal) modal.close();
    });
    modal.addEventListener("close", () => {
      modal.remove();
      document.documentElement.classList.remove("am-lock");
      if (convite && location.pathname !== "/") history.replaceState(history.state, "", "/");
    });
    escolher();
    document.body.append(modal);
    document.documentElement.classList.add("am-lock");
    modal.showModal();
    conteudo.firstChild.focus({ preventScroll: true });
  }

  document.addEventListener("click", evento => {
    if (evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
    const link = evento.target.closest(seletor);
    if (!link || link.closest(".am")) return;
    evento.preventDefault();
    abrir();
  });

  if (convite) abrir();
})();
