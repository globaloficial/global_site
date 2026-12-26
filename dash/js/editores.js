function textoAnuncio(texto) {
  return texto.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g).map((parte, i) => {
    if (i % 2 === 0) return parte;
    if (parte.startsWith('**')) return el('strong', {}, parte.slice(2, -2));
    if (parte.startsWith('`')) return el('code', {}, parte.slice(1, -1));
    return el('span', { class: 'anuncio-link' }, parte.slice(1, parte.indexOf(']')));
  });
}

function previaAnuncio(webhook) {
  const icone = assets.earth;
  const selo = el('span', { class: 'anuncio-selo' });
  const texto = el('div', { class: 'anuncio-texto' });
  const autor =
    !webhook &&
    el(
      'strong',
      { class: 'anuncio-autor' },
      el('img', { src: icone, alt: '', width: 20, height: 20 }),
      'Anúncios do Global'
    );
  const chat = el(
    'div',
    { class: 'anuncio-previa', 'data-no-i18n': true },
    el('img', { src: webhook ? icone : assets.earth, alt: '', width: 38, height: 38 }),
    el(
      'div',
      {},
      el('div', { class: 'anuncio-nome' }, el('strong', {}, webhook ? 'Anúncio do Global' : 'Global'), selo),
      texto
    )
  );
  const painel = el(
    'section',
    { class: 'anuncio-caso' },
    el('h4', {}, webhook ? 'Com webhook' : 'Sem webhook'),
    chat
  );

  function atualizar(plataforma, anuncio) {
    const stoat = plataforma === 'stoat';
    const embed = !webhook || anuncio.formato === 'embed';
    chat.dataset.plataforma = plataforma;
    selo.textContent = plataforma === 'discord' ? 'APP' : stoat && webhook ? 'WEBHOOK' : 'BOT';
    texto.classList.toggle('anuncio-embed', embed);
    texto.style.borderLeftColor = anuncio.cor;
    const titulo = anuncio.titulo.trim();
    const rodape = anuncio.rodape.trim();
    let descricao = anuncio.descricao.trim() || '…';
    if (stoat && rodape) descricao += '\n\n' + rodape;
    if (stoat && !webhook && titulo) descricao = '**' + titulo + '**\n\n' + descricao;
    mount(
      texto,
      autor,
      titulo && (!stoat || webhook) && el('strong', {}, titulo),
      el('div', {}, textoAnuncio(descricao)),
      !stoat && rodape && el('small', {}, rodape)
    );
  }
  return { painel, atualizar };
}

function pageAnuncios(view, token) {
  const caminho = '/dash/equipe/anuncios';
  const campo = (label, input) => el('label', { class: 'upd-field' }, label, input);
  const opcao = (value, label) => el('option', { value }, label);
  const destino = el(
    'select',
    { class: 'sel' },
    opcao('global', 'Chat global'),
    opcao('pontes', 'Todas as pontes'),
    opcao('ambos', 'Ambos')
  );
  const formato = el('select', { class: 'sel' }, opcao('texto', 'Mensagem'), opcao('embed', 'Embed'));
  const titulo = el('input', { class: 'inp', maxlength: 100, placeholder: 'Título do anúncio' });
  const descricao = el('textarea', {
    class: 'inp',
    maxlength: 1800,
    required: true,
    placeholder: 'Escreva seu anúncio…'
  });
  const rodape = el('input', { class: 'inp', maxlength: 90, placeholder: 'Opcional' });
  const cor = el('input', { type: 'color', class: 'anuncio-cor', value: '#0330ef' });
  const cabecalho = el(
    'div',
    { class: 'anuncio-campos' },
    campo('Título', titulo),
    campo('Cor', cor),
    contaGotas(cor)
  );
  const final = campo('Rodapé', rodape);
  const enviar = el(
    'button',
    { type: 'submit', class: 'btn btn--sm btn--fill', disabled: true },
    'Enviar anúncio'
  );
  const progresso = el('div', { class: 'muted', role: 'status' });
  let plataforma = 'discord';
  const previas = [previaAnuncio(true), previaAnuncio(false)];
  const redes = el(
    'div',
    { class: 'seg seg--s', role: 'group', 'aria-label': 'Plataforma da prévia' },
    ['discord', 'fluxer', 'stoat'].map((rede) =>
      el(
        'button',
        {
          type: 'button',
          value: rede,
          'data-no-i18n': true,
          onclick: () => {
            plataforma = rede;
            desenhar();
          }
        },
        PLATFORM_LABEL[rede]
      )
    )
  );
  const formulario = el(
    'form',
    { class: 'stack' },
    el('div', { class: 'two' }, campo('Destino', destino), campo('Formato', formato)),
    cabecalho,
    campo('Mensagem', descricao),
    final,
    el('div', { class: 'member__actions' }, enviar, progresso)
  );
  mount(
    view,
    pageHead(
      'Anúncios',
      'O Global usa o webhook de cada canal quando disponível. Caso contrário, o bot envia o anúncio em um embed.'
    ),
    el(
      'div',
      { class: 'two anuncio-grid' },
      card('Novo anúncio', null, formulario),
      card(
        'Prévia',
        null,
        redes,
        previas.map((previa) => previa.painel)
      )
    )
  );
  function dadosAnuncio() {
    const embed = formato.value === 'embed';
    return {
      destino: destino.value,
      formato: formato.value,
      descricao: descricao.value,
      titulo: embed ? titulo.value : '',
      rodape: embed ? rodape.value : '',
      cor: embed ? cor.value : cor.defaultValue
    };
  }
  function desenhar() {
    const anuncio = dadosAnuncio();
    cabecalho.hidden = final.hidden = anuncio.formato !== 'embed';
    for (const botao of redes.children) botao.setAttribute('aria-pressed', botao.value === plataforma);
    for (const previa of previas) previa.atualizar(plataforma, anuncio);
  }
  function mostrar(envio) {
    enviar.disabled = !!envio && !envio.finalizado;
    if (!envio) return;
    progresso.textContent =
      (envio.finalizado ? 'Concluído' : 'Enviando') +
      ' · ' +
      envio.enviados +
      '/' +
      envio.total +
      ' enviados · ' +
      envio.falhas +
      ' falhas';
    if (!envio.finalizado) setTimeout(consultar, 2000);
  }
  async function consultar() {
    if (!isCurrent(token)) return;
    try {
      const data = await apiRequest(caminho);
      if (isCurrent(token)) mostrar(data.envio);
    } catch (e) {
      if (isCurrent(token)) mount(progresso, e.message, acao('Verificar', consultar));
    }
  }
  formulario.oninput = desenhar;
  formulario.onsubmit = async (e) => {
    e.preventDefault();
    if (enviar.disabled || !descricao.value.trim()) return;
    const perguntas = {
      global: 'Enviar este anúncio agora para o chat global?',
      pontes: 'Enviar este anúncio agora para todas as pontes?',
      ambos: 'Enviar este anúncio agora para o chat global e todas as pontes?'
    };
    if (!confirmDialog(perguntas[destino.value])) return;
    const body = dadosAnuncio();
    enviar.disabled = true;
    try {
      const data = await apiRequest(caminho, { method: 'POST', body });
      if (!isCurrent(token)) return;
      formulario.reset();
      desenhar();
      mostrar(data.envio);
    } catch (e) {
      if (!isCurrent(token)) return;
      toast(e.message, 'error');
      consultar();
    }
  };
  desenhar();
  consultar();
}

function abasEditor(opcoes, valor, mudar) {
  const grupo = el('div', { class: 'seg seg--s ed-abas' });
  for (const [id, nome] of Object.entries(opcoes)) {
    grupo.append(
      el(
        'button',
        {
          type: 'button',
          value: id,
          'aria-selected': String(id === valor),
          onclick() {
            for (const item of grupo.children) item.setAttribute('aria-selected', String(item.value === id));
            mudar(id);
          }
        },
        nome
      )
    );
  }
  return grupo;
}

function previaMensagem(origem = 'fluxer', destino = 'discord') {
  const chat = el('div', { class: 'ed-chat', 'data-no-i18n': true });
  const abas = abasEditor({ discord: 'Discord', fluxer: 'Fluxer', stoat: 'Stoat' }, destino, (rede) => {
    destino = rede;
    atualizar();
  });
  const painel = el(
    'div',
    { class: 'ed-painel stack' },
    el('div', { class: 'ed-linha' }, el('h3', {}, 'Prévia'), el('small', { class: 'muted' }, '● Ao vivo')),
    abas,
    chat
  );
  let atual;
  function atualizar(opcoes = atual) {
    if (!opcoes) return;
    atual = opcoes;
    const { modelo, mensagem, servidor, cor, webhook, ocultar } = opcoes;
    const rede = servidor?.plataforma || origem;
    const stoat = destino === 'stoat';
    const nome = servidor?.nome || 'Aurora';
    const usuario = opcoes.usuario || Session.user;
    const autor = usuario.nome || usuario.username;
    const dados = {
      nickname: autor,
      username: usuario.username || autor.toLowerCase().replace(/\s/g, ''),
      role: opcoes.cargo,
      badge: 'Staff',
      plataform: rede === destino ? '' : PLATFORM_LABEL[rede],
      servername: !ocultar && modelo.servidor !== false ? nome : '',
      message: mensagem
    };
    const titulo = preencherFormato(modelo.autor, dados, () => '').replace(/ +/g, ' ');
    const perfil = !ocultar && modelo.perfil !== false && !(rede === 'discord' && destino === 'discord');
    const texto = preencherFormato(modelo.corpo, dados, (rotulo) =>
      perfil ? '[' + rotulo + '](https://globalbot.site)' : ''
    );
    const bot = el('img', { src: assets.earth, alt: '', class: 'ed-bot' });
    const cabecalho = el(
      'div',
      { class: 'ed-autor' },
      webhook ? titulo : 'Global',
      el('b', {}, stoat ? 'BOT' : 'APP'),
      el('time', {}, 'Hoje às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))
    );
    const corpo = el('div', { class: 'ed-texto' }, textoAnuncio(texto));
    const identificacao = stoat
      ? [modelo.avatar && avatar(usuario), titulo]
      : [
          autor + ' (' + dados.username + ') ',
          el('img', { src: assets[rede], class: 'ed-rede', alt: PLATFORM_LABEL[rede] })
        ];
    const ficha = el(
      'div',
      { class: 'ed-embed' },
      el(
        'div',
        {},
        el('strong', {}, identificacao),
        corpo,
        dados.servername &&
          el(
            'div',
            { class: 'ed-rodape' },
            dados.servername,
            !stoat && perfil && el('span', { class: 'anuncio-link' }, ' · Ver perfil')
          )
      ),
      !stoat && modelo.avatar && avatar(usuario, 'ed-foto')
    );
    ficha.style.borderColor = cor || '#0B0B0B';
    mount(
      chat,
      el('div', { class: 'ed-canal' }, '#  chat-global'),
      el(
        'div',
        { class: 'ed-post' },
        webhook ? avatar(usuario) : bot,
        el('div', {}, cabecalho, webhook ? corpo : ficha)
      )
    );
  }
  return { painel, atualizar };
}

function camposLayout(layout, salvar, ponte = false) {
  const modelo = modeloSalvo(layout && 'webhook' in layout ? layout.webhook : layout);
  const destino = state.server.servidor.plataforma;
  const previa = previaMensagem(destino === 'fluxer' ? 'discord' : 'fluxer', destino);
  const amostra = ponte ? moderacao.amostra(ponte, atualizar) : null;
  const exemplo = el('textarea', { class: 'inp', rows: 2, maxlength: 1800 }, 'Alguém quer entrar na call?');
  previa.painel.append(el('label', { class: 'upd-field' }, 'Mensagem de exemplo', exemplo));
  const aviso = el('p', { class: 'muted invalido', role: 'status' });
  const autor = el('input', { class: 'inp', value: modelo.autor, maxlength: 80 });
  const corpo = el('textarea', { class: 'inp', rows: 3, maxlength: 300 }, modelo.corpo);
  const confirmar = acao('Salvar formato', () => salvar({ autor: autor.value, corpo: corpo.value }), 'fill');
  function atualizar() {
    const erro = erroFormato(autor.value, corpo.value, ponte);
    confirmar.disabled = Boolean(erro);
    aviso.textContent = erro;
    aviso.hidden = !erro;
    if (!erro)
      previa.atualizar({
        modelo: { autor: autor.value, corpo: corpo.value },
        mensagem: exemplo.value,
        webhook: true,
        cargo: amostra?.cargo(),
        usuario: amostra?.pessoa(),
        ocultar: state.pending.ocultarInfoRecebida ?? state.server.config.ocultarInfoRecebida
      });
  }
  function campo(entrada, titulo, variaveis) {
    entrada.spellcheck = false;
    entrada.oninput = atualizar;
    return el(
      'div',
      {},
      el('label', { class: 'upd-field' }, titulo, entrada),
      el(
        'details',
        { class: 'opcoesVar' },
        el('summary', {}, 'Inserir informação'),
        el(
          'div',
          { class: 'ed-tags' },
          variaveis.map((v) =>
            el(
              'button',
              {
                type: 'button',
                onclick() {
                  entrada.setRangeText(v, entrada.selectionStart, entrada.selectionEnd, 'end');
                  entrada.focus();
                  atualizar();
                }
              },
              v
            )
          )
        )
      )
    );
  }
  if (ponte)
    previa.painel.append(
      amostra.campo,
      el(
        'small',
        { class: 'muted' },
        '$role mostra o cargo mais alto da ponte. Sem cargo, fica vazio. A badge é opcional.'
      )
    );
  exemplo.oninput = atualizar;
  atualizar();
  const nomes = [...(ponte ? ['$role'] : []), '$badge', '$plataform', '$nickname', '$username'];
  return el(
    'div',
    { class: 'ed-grid' },
    el(
      'div',
      { class: 'stack' },
      campo(autor, 'Autor', nomes),
      campo(corpo, 'Mensagem', ['$message', '$servername', '$profile{Ver perfil}', ...nomes]),
      aviso,
      el(
        'a',
        { class: 'muted', href: '/docs/wiki/linguagem', target: '_blank', rel: 'noopener' },
        'Como usar as variáveis'
      ),
      el(
        'div',
        { class: 'ed-acoes' },
        acao('Restaurar padrão', () => salvar(null)),
        confirmar
      )
    ),
    previa.painel
  );
}

function contaGotas(campo) {
  const direto = window.isSecureContext && typeof window.EyeDropper === 'function';
  const arquivo = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true });
  const botao = acao('Conta-gotas', async () => {
    if (!direto) return arquivo.click();
    try {
      const { sRGBHex } = await new window.EyeDropper().open();
      escolher(sRGBHex);
    } catch (erro) {
      if (erro.name !== 'AbortError') toast('Não foi possível abrir o conta-gotas.', 'error');
    }
  });
  botao.prepend(icon('ri-dropper-line'));
  botao.title = direto ? 'Selecionar uma cor da tela' : 'Selecionar uma cor de uma captura de tela';
  function escolher(hex) {
    if (!campo.isConnected) return;
    campo.value = hex;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  }
  arquivo.onchange = () => {
    const foto = arquivo.files[0];
    if (!foto) return;
    arquivo.value = '';
    const imagem = el('img', { alt: 'Toque na cor desejada' });
    const dica = el('span', { role: 'status' }, 'Toque na imagem para escolher uma cor.');
    const janela = el(
      'dialog',
      { class: 'ed-modal', 'aria-label': 'Conta-gotas' },
      el(
        'div',
        { class: 'stack' },
        dica,
        imagem,
        acao('Cancelar', () => janela.close())
      )
    );
    const url = URL.createObjectURL(foto);
    janela.onclose = () => {
      URL.revokeObjectURL(url);
      janela.remove();
    };
    imagem.onerror = () => {
      janela.close();
      toast('Escolha uma imagem PNG, JPEG ou WebP.', 'error');
    };
    imagem.onclick = (e) => {
      const rect = imagem.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) * imagem.naturalWidth) / rect.width);
      const y = Math.floor(((e.clientY - rect.top) * imagem.naturalHeight) / rect.height);
      const ctx = el('canvas', { width: 1, height: 1 }).getContext('2d');
      ctx.drawImage(imagem, x, y, 1, 1, 0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      if (!a) return (dica.textContent = 'Ponto transparente. Escolha outra parte da imagem.');
      escolher('#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join(''));
      janela.close();
    };
    arquivo.after(janela);
    janela.showModal();
    imagem.src = url;
  };
  return el(
    'div',
    { class: 'ed-pipeta' },
    botao,
    arquivo,
    !direto && el('small', { class: 'muted' }, 'Escolha uma captura de tela e toque na cor desejada.')
  );
}

function indicadorCor(titulo) {
  const bloco = el('i');
  const valor = el('strong');
  const painel = el(
    'div',
    { class: 'ed-cor' },
    bloco,
    el('div', {}, el('small', { class: 'muted' }, titulo), valor)
  );
  function definir(hex, alternativa) {
    bloco.style.backgroundColor = hex || '';
    valor.textContent = hex?.toUpperCase() || alternativa;
  }
  return { painel, definir };
}

function seletorCor(mudar) {
  const amostra = el('input', { type: 'color', 'aria-label': 'Escolher cor' });
  const numero = (max) =>
    el('input', { class: 'inp', type: 'number', inputmode: 'numeric', min: 0, max, required: true });
  const hex = el('input', { class: 'inp', maxlength: 7, spellcheck: 'false' });
  const rgb = [numero(255), numero(255), numero(255)];
  const inteiro = numero(16777215);
  const cursor = el('i');
  const plano = el('div', { class: 'ed-plano' }, cursor);
  const matiz = el('input', {
    class: 'ed-matiz',
    type: 'range',
    min: 0,
    max: 360,
    step: 'any',
    'aria-label': 'Matiz'
  });
  let s = 1,
    v = 1;
  function aplicar(n, calcular = true, foco) {
    const canais = [n >> 16, (n >> 8) & 255, n & 255];
    if (calcular) {
      const [r, g, b] = canais;
      const max = Math.max(...canais),
        delta = max - Math.min(...canais);
      v = max / 255;
      s = max ? delta / max : 0;
      if (delta) {
        const h = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
        matiz.value = (h * 60 + 360) % 360;
      }
    }
    plano.style.backgroundColor = 'hsl(' + matiz.value + ' 100% 50%)';
    cursor.style.left = 'clamp(9px,' + s * 100 + '%,100% - 9px)';
    cursor.style.top = 'clamp(9px,' + (1 - v) * 100 + '%,100% - 9px)';
    const cor = '#' + n.toString(16).padStart(6, '0');
    amostra.value = cor;
    if (foco !== hex) hex.value = cor.toUpperCase();
    inteiro.value = n;
    rgb.forEach((input, i) => {
      input.value = canais[i];
    });
    mudar(cor);
  }
  function pintar() {
    const canal = (i) => {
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
  plano.onpointerdown = (e) => {
    plano.setPointerCapture(e.pointerId);
    apontar(e);
  };
  plano.onpointermove = (e) => {
    if (plano.hasPointerCapture(e.pointerId)) apontar(e);
  };
  matiz.oninput = pintar;
  amostra.oninput = () => aplicar(parseInt(amostra.value.slice(1), 16));
  hex.oninput = () =>
    /^#?[0-9a-f]{6}$/i.test(hex.value)
      ? aplicar(parseInt(hex.value.replace('#', ''), 16), true, hex)
      : mudar(null);
  inteiro.oninput = () => (inteiro.validity.valid ? aplicar(inteiro.valueAsNumber) : mudar(null));
  for (const input of rgb)
    input.oninput = () =>
      rgb.every((i) => i.validity.valid)
        ? aplicar(rgb.reduce((n, i) => n * 256 + i.valueAsNumber, 0))
        : mudar(null);
  const campos = [hex, ...rgb, inteiro];
  const painel = el(
    'div',
    { class: 'stack' },
    el('div', { class: 'ed-linha' }, el('h3', {}, 'Cor da embed'), amostra),
    contaGotas(amostra),
    plano,
    matiz,
    el(
      'div',
      { class: 'ed-valores' },
      ['HEX', 'R', 'G', 'B', 'Inteiro'].map((label, i) => el('label', { class: 'upd-field' }, label, campos[i]))
    )
  );
  return { painel, definir: (cor) => aplicar(parseInt(cor.slice(1), 16)) };
}

function pageCores(view, token) {
  let tipo = 'servidor';
  let plataforma = 'fluxer',
    destino,
    cor,
    versao = 0,
    timer;
  const id = el('input', {
    class: 'inp',
    placeholder: 'Cole o ID do servidor',
    maxlength: 26,
    autocomplete: 'off'
  });
  const rotulo = el('span', {}, 'ID do servidor');
  const tipos = abasEditor({ servidor: 'Servidor', usuario: 'Usuário' }, tipo, (novo) => {
    if (tipo === novo) return;
    tipo = novo;
    rotulo.textContent = tipo === 'usuario' ? 'ID do usuário' : 'ID do servidor';
    id.placeholder = 'Cole o ' + rotulo.textContent;
    id.value = '';
    buscar();
  });
  const resultado = el('div', { class: 'ed-servidor', role: 'status' });
  const previa = previaMensagem();
  const aviso = el('small', { class: 'muted', role: 'status' });
  const salvar = acao('Salvar cor', () => enviar(cor), 'fill');
  const restaurar = acao('Restaurar padrão', () => enviar(null));
  const corAtual = indicadorCor('Cor atual');
  const nova = indicadorCor('Nova cor');
  const atualizar = (valor) => {
    nova.definir(valor, 'Inválida');
    cor = valor;
    salvar.disabled = !destino || !cor;
    restaurar.disabled = !destino?.config.cor;
    aviso.textContent = cor
      ? tipo === 'usuario'
        ? 'A cor pessoal tem prioridade nesta plataforma.'
        : 'Cores pessoais e de badges têm prioridade.'
      : 'Use HEX com seis dígitos, RGB de 0 a 255 ou inteiro de 0 a 16777215.';
    if (cor)
      previa.atualizar({
        usuario: tipo === 'usuario' ? destino?.usuario || { nome: 'Usuário' } : Session.user,
        servidor: destino?.servidor || { nome: 'Aurora', plataforma },
        modelo: {
          autor: autorPadrao,
          corpo: '$message',
          avatar: true,
          servidor: true,
          icone: true,
          perfil: true
        },
        mensagem: 'Alguém quer entrar na call?',
        cor
      });
  };
  const seletor = seletorCor(atualizar);
  function mostrar(config) {
    destino.config = config;
    const hex = config.cor ?? config.corPadrao ?? (tipo === 'servidor' ? '#0b0b0b' : null);
    corAtual.definir(hex, 'Do servidor');
    seletor.definir(hex || '#0b0b0b');
  }
  function buscar() {
    clearTimeout(timer);
    const atual = ++versao;
    destino = null;
    corAtual.definir(null, '—');
    seletor.definir('#0330ef');
    const codigo = id.value.trim();
    const valido = plataforma === 'stoat' ? /^[0-9A-HJKMNP-TV-Z]{26}$/ : /^\d{15,25}$/;
    if (!valido.test(codigo))
      return mount(resultado, codigo ? 'Confira o ID e a plataforma.' : 'Informe o ID para carregar a cor atual.');
    mount(resultado, 'Buscando…');
    const url = (tipo === 'usuario' ? '/dash/equipe/cores/' : '/dash/servidores/') + plataforma + '/' + codigo;
    timer = setTimeout(async () => {
      try {
        const dados = await apiRequest(url);
        const alvo = dados[tipo],
          config = dados.config;
        if (!isCurrent(token) || versao !== atual) return;
        if (alvo.id !== codigo || alvo.plataforma !== plataforma)
          throw new Error('ID ou plataforma incompatível.');
        destino = { [tipo]: alvo, url };
        mount(
          resultado,
          avatar(alvo),
          el('div', {}, el('strong', { 'data-no-i18n': true }, alvo.nome), el('p', {}, PLATFORM_LABEL[plataforma]))
        );
        mostrar(config);
      } catch (e) {
        if (versao === atual && isCurrent(token)) mount(resultado, e.message);
      }
    }, 350);
  }
  async function enviar(valor) {
    if (!destino || formulario.inert) return;
    formulario.inert = true;
    try {
      const { config } = await apiRequest(destino.url, { method: 'PATCH', body: { cor: valor } });
      if (!isCurrent(token)) return;
      mostrar(config);
      toast(valor ? 'Cor salva' : 'Cor padrão restaurada');
    } catch (e) {
      if (isCurrent(token)) toast(e.message, 'error');
    } finally {
      formulario.inert = false;
    }
  }
  id.oninput = buscar;
  const abas = abasEditor(PLATFORM_LABEL, plataforma, (rede) => {
    plataforma = rede;
    buscar();
  });
  const formulario = el(
    'div',
    { class: 'stack ed-painel' },
    el('h3', {}, 'Definir cor'),
    tipos,
    abas,
    el('label', { class: 'upd-field' }, rotulo, id),
    resultado,
    el('div', { class: 'ed-dupla' }, corAtual.painel, nova.painel),
    seletor.painel,
    aviso,
    el('div', { class: 'ed-acoes' }, restaurar, salvar)
  );
  mount(
    view,
    pageHead('Cores das mensagens', 'Escolha um servidor ou usuário e a plataforma de origem.'),
    el('div', { class: 'ed-grid' }, formulario, previa.painel)
  );
  buscar();
}
