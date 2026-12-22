function entrarStoat(vincular) {
  const dialog = document.createElement("dialog");
  dialog.className = "login-stoat";
  dialog.setAttribute("aria-labelledby", "stoat-titulo");
  dialog.innerHTML = `
    <form>
      <div class="stoat-topo">
        <img src="/assets/icons/stoat.png" width="36" height="36" alt="Stoat">
        <button type="button" aria-label="Fechar">×</button>
      </div>
      <h2 id="stoat-titulo"></h2>
      <p>Envie <code>g.vincular</code> na conversa privada com o Global no Stoat. Digite aqui o código que o bot enviar.</p>
      <label for="stoat-codigo">Código de acesso</label>
      <input id="stoat-codigo" required autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="XXXX-XXXX-XXXX">
      <small>O código vale por 3 minutos e só funciona uma vez.</small>
      <p role="alert"></p>
      <button class="btn" type="submit"></button>
    </form>`;
  const form = dialog.querySelector("form");
  const input = dialog.querySelector("input");
  const enviar = dialog.querySelector("[type=submit]");
  const alerta = dialog.querySelector("[role=alert]");
  dialog.querySelector("h2").textContent = vincular ? "Confirmar conta do Stoat" : "Entrar com Stoat";
  enviar.textContent = vincular ? "Continuar" : "Entrar";
  dialog.querySelector("[type=button]").onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  input.oninput = () => {
    input.value = (input.value.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 12).match(/.{1,4}/g) || []).join("-");
    alerta.textContent = "";
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (enviar.disabled) return;
    const codigo = input.value;
    if (codigo.length !== 14) {
      alerta.textContent = "Confira os 12 caracteres do código.";
      return;
    }
    enviar.disabled = true;
    try {
      if (vincular) {
        await vincular(codigo);
      } else {
        const resposta = await fetch("/api/auth/stoat", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ codigo })
        });
        const dados = await resposta.json();
        if (!resposta.ok || !dados.ok) throw new Error(dados.erro || "Não foi possível entrar.");
        location.assign(location.pathname + "?login=ok" + location.hash);
      }
      dialog.close();
    } catch (erro) {
      alerta.textContent = erro.message;
      input.select();
    } finally {
      enviar.disabled = false;
    }
  };
  document.body.append(dialog);
  dialog.showModal();
  input.focus();
}

document.addEventListener("click", event => {
  if (event.target.closest("[data-stoat]")) entrarStoat();
});
