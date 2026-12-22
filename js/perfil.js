function prepararAcoes(tag) {
  const copiar = document.querySelector("#copiar");
  const adicionar = document.querySelector("#adicionar");
  const amigos = document.querySelector("#amigos");
  const instrucao = document.querySelector("#instrucao");
  const rotulo = copiar.querySelector("span");
  let temporizador;

  async function copiarTag() {
    clearTimeout(temporizador);
    try {
      await navigator.clipboard.writeText(tag);
    } catch {
      const selecao = window.getSelection();
      selecao.selectAllChildren(document.querySelector("#usuario"));
      rotulo.textContent = "Copiar usuário";
      instrucao.textContent = "Copie a tag acima e cole em Adicionar amigo no Stoat.";
      amigos.hidden = false;
      return false;
    }
    amigos.hidden = true;
    rotulo.textContent = "Usuário copiado";
    instrucao.textContent = "Tag copiada. No Stoat, cole em Adicionar amigo e envie o pedido.";
    temporizador = setTimeout(() => { rotulo.textContent = "Copiar usuário"; }, 2500);
    return true;
  }

  copiar.onclick = copiarTag;
  adicionar.onclick = async () => {
    if (await copiarTag()) location.assign(amigos.href);
  };
}

function mostrarEstatisticas({ mensagens, desde }) {
  const lista = document.querySelector(".estatisticas-perfil");
  if (Number.isSafeInteger(mensagens) && mensagens >= 0) {
    const total = document.querySelector("#mensagens");
    total.textContent = mensagens.toLocaleString("pt-BR");
    total.parentElement.hidden = false;
  }
  if (Number.isFinite(desde) && desde > 0 && desde <= Date.now()) {
    const data = document.querySelector("#desde");
    data.textContent = new Intl.DateTimeFormat("pt-BR", {
      month: "short", year: "numeric", timeZone: "UTC"
    }).format(desde);
    data.parentElement.hidden = false;
  }
  lista.hidden = !lista.querySelector("div:not([hidden])");
}

async function abrirPerfil() {
  const status = document.querySelector("[role=status]");
  const id = location.pathname.split("/").filter(Boolean).pop();
  try {
    if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id)) throw new Error();
    const resposta = await fetch("/api/perfil/stoat/" + id);
    if (!resposta.ok) throw new Error();
    const perfil = await resposta.json();
    if (!/^.{1,32}#\d{4}$/.test(perfil.tag)) throw new Error();
    const foto = document.querySelector(".foto");
    foto.onerror = () => { foto.hidden = true; };
    foto.src = perfil.avatar;
    document.title = perfil.nome + " · Global";
    document.querySelector("h1").textContent = perfil.nome;
    document.querySelector("#usuario").textContent = perfil.tag;
    mostrarEstatisticas(perfil);
    prepararAcoes(perfil.tag);
    status.hidden = true;
    document.querySelector("#perfil").hidden = false;
  } catch {
    status.textContent = "Perfil indisponível. Confira o link ou tente novamente em instantes.";
  }
}

abrirPerfil();
