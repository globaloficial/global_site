const avisosFechados = new Map();

async function consultarPermissoes({ servidor }) {
  const { locais } = await apiRequest(
    '/dash/servidores/' + servidor.plataforma + '/' + servidor.id + '/permissoes'
  );
  if (!locais?.length) throw new Error('Consulta indisponível');
  return locais;
}

function ausentes(local) {
  return local.itens.filter((item) => item.estado === false);
}

async function avisarPermissoes(s, t) {
  const locais = await consultarPermissoes(s).catch(() => null);
  if (!locais || !isCurrent(t)) return;
  const chave = s.servidor.plataforma + '/' + s.servidor.id;
  const assinatura = JSON.stringify(
    locais.map((local) => [local.canalId, ausentes(local).map((item) => item.id)])
  );
  if (!locais.some((local) => ausentes(local).length)) {
    avisosFechados.delete(chave);
    return;
  }
  if (avisosFechados.get(chave) === assinatura) return;
  const aviso = el('aside', { id: 'permsGlobal', 'aria-label': 'Permissões do Global', 'aria-live': 'polite' });
  const fechar = () => {
    avisosFechados.set(chave, assinatura);
    aviso.remove();
  };
  const atualizar = btn(
    'square',
    'Atualizar permissões',
    async () => {
      atualizar.disabled = true;
      const novos = await consultarPermissoes(s).catch(() => null);
      if (!aviso.isConnected) return;
      atualizar.disabled = false;
      if (!novos) {
        $('p', aviso).textContent = 'Não foi possível verificar agora. Tente novamente.';
        return;
      }
      desenhar(novos);
    },
    icon('refresh')
  );
  const sair = btn('square', 'Fechar aviso', fechar, icon('close-line'));
  function desenhar(dados) {
    const falta = [...new Set(dados.flatMap((local) => ausentes(local).map((item) => item.nome)))];
    const incompleto = dados.some((local) => local.itens.some((item) => item.estado === null));
    const titulo = falta.length ? 'Faltam permissões' : incompleto ? 'Verificação incompleta' : 'Tudo certo!';
    mount(
      aviso,
      flex('between', icon('key-2-fill'), el('strong', {}, titulo), atualizar, sair),
      el(
        'p',
        {},
        falta.length
          ? 'Alguns recursos podem ficar indisponíveis em ' + s.servidor.nome + '.'
          : incompleto
            ? 'Não foi possível conferir todos os acessos.'
            : 'O Global já tem os acessos verificados.'
      ),
      falta.length > 0 &&
        el(
          'ul',
          {},
          ...falta.slice(0, 3).map((nome) => el('li', {}, nome)),
          falta.length > 3 && el('li', {}, 'Mais ' + (falta.length - 3))
        ),
      acao('Ver permissões', () => go('permissoes'), 'fill')
    );
    if (!falta.length && !incompleto) setTimeout(() => aviso.remove(), 6000);
  }
  desenhar(locais);
  document.body.append(aviso);
}

async function paginaPermissoes(view, t) {
  const s = state.server;
  const rede = PLATFORM_LABEL[s.servidor.plataforma];
  const painel = flex('acessosGlobal');
  const lista = flex('listaAcessos');
  const escolha = el('select', { class: 'sel', 'aria-label': 'Verificar permissões em', onchange: desenhar });
  const atualizar = acao('Verificar novamente', consultar);
  let locais = [];
  mount(
    view,
    pageHead('Permissões do Global', 'Confira quais recursos o Global pode usar no ' + rede + '.', atualizar),
    painel
  );
  async function consultar() {
    atualizar.disabled = true;
    atualizar.textContent = 'Verificando…';
    const anterior = escolha.selectedIndex < 0 ? null : escolha.value;
    mount(painel, flex('muted', 'Consultando permissões…'));
    try {
      locais = await consultarPermissoes(s);
      if (!isCurrent(t)) return;
      mount(
        escolha,
        ...locais.map((local) => {
          const id = local.canalId;
          const nome = id ? '#' + (s.canais.find((c) => c.id === id)?.nome || id) : 'Servidor';
          const n = ausentes(local).length;
          const pendente = local.itens.some((i) => i.estado === null);
          return el(
            'option',
            { value: id || '' },
            nome + (n ? ' · ' + n + ' em falta' : '') + (pendente ? ' · Verificação parcial' : '')
          );
        })
      );
      if (anterior === null) escolha.value = locais.find((l) => ausentes(l).length)?.canalId || '';
      else if (locais.some((l) => (l.canalId || '') === anterior)) escolha.value = anterior;
      mount(
        painel,
        card(
          locais.length > 1 ? 'Servidor ou canal' : 'Permissões do servidor',
          'Ajuste o cargo do Global no ' +
            rede +
            ' e confira as permissões específicas de cada canal. As calls são verificadas no nível do servidor.',
          locais.length > 1 && escolha
        ),
        lista
      );
      desenhar();
    } catch {
      if (isCurrent(t))
        mount(
          painel,
          card('Não foi possível consultar as permissões', 'Tente verificar novamente em alguns instantes.')
        );
    } finally {
      atualizar.disabled = false;
      atualizar.textContent = 'Verificar novamente';
    }
  }
  function desenhar() {
    const local = locais.find((l) => l.canalId === escolha.value) || locais[0];
    const secoes = [
      [false, 'Em falta'],
      [null, 'Não verificado'],
      [true, 'Concedidas']
    ];
    mount(
      lista,
      ...secoes.map(([estado, titulo]) => {
        const itens = local.itens.filter((i) => i.estado === estado);
        if (!itens.length) return null;
        const dica =
          estado === false
            ? 'Ative apenas as permissões dos recursos que você usa.'
            : estado === null
              ? 'A plataforma não confirmou estes acessos. Tente novamente.'
              : null;
        return card(
          titulo + ' (' + itens.length + ')',
          dica,
          ...itens.map((item) =>
            flex(
              'acessoGlobal',
              el(
                'span',
                { class: 'sinalAcesso', 'data-estado': String(estado), 'aria-hidden': 'true' },
                estado === true ? '✓' : estado === false ? '×' : '?'
              ),
              el('div', {}, el('strong', {}, item.nome), flex('muted', item.uso))
            )
          )
        );
      })
    );
  }
  await consultar();
}
