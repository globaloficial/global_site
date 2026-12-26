function conteudoChat(m) {
  const partes = [];
  const texto = m.texto || '';
  let inicio = 0;
  for (const match of texto.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi)) {
    const trecho = match[0].replace(/[.,;:!?)\]]+$/, '');
    let url;
    try {
      url = new URL(/^www\./i.test(trecho) ? 'https://' + trecho : trecho);
    } catch {
      continue;
    }
    const rotulo = /\.(mp4|mov|webm|m4v|avi|mkv|ogv|3gp)$/i.test(url.pathname)
      ? '[video]'
      : /\.(png|jpe?g|gif|webp|avif|bmp|heic|svg)$/i.test(url.pathname)
        ? '[imagem]'
        : trecho;
    partes.push(
      texto.slice(inicio, match.index),
      el('a', { href: url.href, target: '_blank', rel: 'noopener noreferrer' }, rotulo)
    );
    inicio = match.index + trecho.length;
  }
  partes.push(texto.slice(inicio));
  if (m.midias?.length) partes.push(texto ? ' ' : '', m.midias.join(' '));
  return texto || m.midias?.length ? partes : 'Mensagem com mídia';
}

function verMensagem(m) {
  const u = m.usuario;
  const servidor = { ...m.servidor, plataforma: m.plataforma };
  const fechar = acao('Fechar', () => janela.close());
  const janela = el(
    'dialog',
    { class: 'ed-modal detalhes-chat', 'aria-labelledby': 'titulo-mensagem' },
    el(
      'div',
      { class: 'stack' },
      el('div', { class: 'ed-linha' }, el('h3', { id: 'titulo-mensagem' }, 'Usuário e servidor'), fechar),
      identidadePainel(u, m.plataforma),
      el(
        'small',
        { class: 'muted' },
        u.criado ? 'Conta criada em ' + formatDate(u.criado) : 'Data de criação indisponível'
      ),
      identidadePainel(servidor, m.plataforma, true),
      el('div', { class: 'texto-chat', 'data-no-i18n': true }, conteudoChat(m)),
      el('small', { class: 'muted' }, 'Mensagem ' + m.id + ' · ' + formatDate(m.em))
    )
  );
  janela.onclose = () => janela.remove();
  janela.onclick = (e) => {
    const r = janela.getBoundingClientRect();
    if (
      e.target === janela &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      janela.close();
  };
  $('#view').append(janela);
  janela.showModal();
}

function pageChat(view, token, path = '/dash/equipe/chat', perms = null) {
  const lista = el('div', { class: 'stack' });
  const estado = el('small', { class: 'muted', role: 'status' });
  const busca = el('input', {
    class: 'input',
    type: 'search',
    placeholder: 'Buscar por nome, servidor ou ID',
    'aria-label': 'Buscar mensagens'
  });

  const linhas = new Map();
  const paginas = [null];
  let proxima = null;
  let timer;
  let requisicao = 0;
  let pausado = false;
  const pausa = acao('Pausar', () => {
    pausado = !pausado;
    pausa.textContent = pausado ? 'Retomar' : 'Pausar';
  });
  const anterior = acao('Mais recentes', () => mudarPagina(-1));
  const antigas = acao('Mais antigas', () => mudarPagina(1));
  const aoVivo = acao('Voltar ao vivo', () => mudarPagina(0));
  anterior.hidden = antigas.hidden = aoVivo.hidden = true;
  mount(
    view,
    pageHead(
      'Chat ao vivo',
      perms
        ? 'Mensagens desta ponte nos últimos 7 dias.'
        : 'Mensagens públicas dos últimos 7 dias. Pontes privadas ficam de fora.'
    ),
    el('div', { class: 'acoes' }, estado, pausa, anterior, antigas, aoVivo),
    busca,
    lista
  );
  function mudarPagina(direcao) {
    if (direcao > 0) paginas.push(proxima);
    else if (direcao < 0) paginas.pop();
    else paginas.length = 1;
    pausado = false;
    pausa.textContent = 'Pausar';
    anterior.hidden = aoVivo.hidden = paginas.length === 1;
    antigas.hidden = true;
    estado.textContent = 'Carregando…';
    linhas.clear();
    mount(lista);
    carregar();
  }
  function moderar(m, tipo) {
    const editar = tipo === 'editar';
    const titulo = { editar: 'Editar cópias', apagar: 'Excluir mensagem', banir: 'Banir do Global' }[tipo];
    const texto = el('textarea', { class: 'inp', required: true, maxlength: 1500 });
    texto.value = m.texto || '';
    const motivo = el('input', { class: 'inp', required: true, maxlength: 200 });
    const erroForm = el('small', { role: 'alert' });
    const confirmar = el(
      'button',
      { class: 'btn btn--sm btn--' + (editar ? 'fill' : 'danger'), type: 'submit' },
      editar ? 'Salvar edição' : titulo
    );
    const form = el(
      'form',
      { class: 'stack' },
      el('h3', {}, titulo),
      el(
        'div',
        { class: 'pessoa' },
        avatar(m.usuario),
        el(
          'div',
          { 'data-no-i18n': true },
          el('strong', {}, m.usuario.nome),
          el('p', {}, PLATFORM_LABEL[m.plataforma] + ' · ' + m.usuario.id)
        )
      ),
      editar ? el('label', { class: 'upd-field' }, 'Mensagem', texto) : el('p', { 'data-no-i18n': true }, m.texto),
      editar &&
        el(
          'small',
          { class: 'muted' },
          'As cópias serão marcadas como editadas. A mensagem original será preservada.'
        ),
      el('label', { class: 'upd-field' }, 'Motivo', motivo),
      erroForm,
      el(
        'div',
        { class: 'ed-acoes' },
        acao('Cancelar', () => janela.close()),
        confirmar
      )
    );
    const janela = el('dialog', { class: 'ed-modal', 'aria-label': titulo }, form);
    janela.onclose = () => janela.remove();
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!isCurrent(token) || confirmar.disabled) return;
      if (!motivo.value.trim() || (editar && !texto.value.trim()))
        return (erroForm.textContent = 'Preencha os campos.');
      if (!confirmDialog('Confirmar a ação de ' + tipo + '? Ela ficará registrada na auditoria privada.')) return;
      confirmar.disabled = true;
      try {
        const body = { motivo: motivo.value.trim() };
        if (editar) body.texto = texto.value;
        const r = await apiRequest(path + '/' + m.id + '/' + tipo, { method: 'POST', body });
        janela.close();
        toast(r.resultado);
      } catch (erro) {
        erroForm.textContent = erro.message;
        confirmar.disabled = false;
      }
    };
    view.append(janela);
    janela.showModal();
  }
  function linha(m) {
    const u = m.usuario;
    return el(
      'article',
      { class: 'pcard mensagem' },
      el(
        'div',
        { class: 'pessoa' },
        avatar(u),
        el('strong', {}, u.nome),
        badge(PLATFORM_LABEL[m.plataforma], 'brand'),
        el('small', {}, formatDate(m.em))
      ),
      el('p', { class: 'corpo', 'data-no-i18n': true }, conteudoChat(m)),
      el(
        'div',
        { class: 'acoes' },
        acao('Ver mensagem', () => verMensagem(m)),
        (!perms || perms.includes('editar')) && acao('Editar cópias', () => moderar(m, 'editar')),
        (!perms || perms.includes('excluir')) && acao('Excluir', () => moderar(m, 'apagar'), 'danger'),
        !perms && acao('Banir do Global', () => moderar(m, 'banir'), 'danger')
      )
    );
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
      const dados = await apiRequest(antes ? path + '?antes=' + encodeURIComponent(antes) : path);
      if (!isCurrent(token) || atual !== requisicao) return;
      const { mensagens } = dados;
      const ids = new Set(mensagens.map((m) => m.id));
      for (const [id, item] of linhas)
        if (!ids.has(id)) {
          item.no.remove();
          linhas.delete(id);
        }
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
        linhas.set(m.id, {
          no,
          conteudo,
          chave: [m.id, m.usuario.nome, m.usuario.username, m.usuario.id, m.servidor.nome, m.servidor.id]
            .join(' ')
            .toLowerCase()
        });
      }
      filtrar();
      estado.textContent = mensagens.length
        ? 'Atualizado às ' + new Date().toLocaleTimeString(document.documentElement.lang)
        : 'Aguardando mensagens';
    } catch (e) {
      if (!isCurrent(token) || atual !== requisicao) return;
      if (e.status === 401 || e.status === 403) {
        mount(lista);
        linhas.clear();
        ++state.token;
      }
      estado.textContent = e.message;
    } finally {
      if (view.isConnected && isCurrent(token) && atual === requisicao) timer = setTimeout(carregar, 4000);
    }
  }
  carregar();
}
