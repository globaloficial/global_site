async function abrirPerfil() {
  const status = document.querySelector("[role=status]");
  const id = location.pathname.split("/").filter(Boolean).pop();
  try {
    if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id)) throw new Error();
    const resposta = await fetch("/api/perfil/stoat/" + id);
    if (!resposta.ok) throw new Error();
    const perfil = await resposta.json();
    const foto = document.querySelector(".foto");
    foto.onerror = () => { foto.hidden = true; };
    foto.src = perfil.avatar;
    document.title = perfil.nome + " · Global";
    document.querySelector("h1").textContent = perfil.nome;
    document.querySelector("#usuario").textContent = "@" + perfil.username;
    for (const badge of perfil.badges) {
      const item = document.createElement("li");
      item.textContent = badge.nome;
      if (badge.azul) item.className = "azul";
      if (badge.destaque) item.prepend("★ ");
      document.querySelector("ul").append(item);
    }
    document.querySelector("#mensagens").textContent = perfil.mensagens.toLocaleString("pt-BR");
    document.querySelector("#desde").textContent = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" }).format(perfil.desde);
    const botao = document.querySelector("button");
    botao.onclick = async () => {
      const link = location.origin + location.pathname;
      try {
        await navigator.clipboard.writeText(link);
        botao.textContent = "Link copiado";
        setTimeout(() => { botao.textContent = "Copiar link do perfil"; }, 2000);
      } catch {
        window.prompt("Copie o link do perfil", link);
      }
    };
    status.hidden = true;
    document.querySelector("#perfil").hidden = false;
  } catch {
    status.textContent = "Perfil indisponível. Confira o link ou tente novamente em instantes.";
  }
}

abrirPerfil();
