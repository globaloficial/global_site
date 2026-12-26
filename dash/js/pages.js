const state = { server: null, token: 0, pending: {}, expira: 0 };

const FIELD_LABELS = {
  canalId: 'Canal da conexão',
  pausado: 'Conexão pausada',
  filtrarPalavroes: 'Filtro de palavrões',
  filtrarLinks: 'Filtro de links',
  ocultarServidor: 'Ocultar nome do servidor',
  ocultarPerfil: 'Ocultar link do perfil',
  ocultarInfoRecebida: 'Ocultar info dos outros servidores',
  mostrarIcone: 'Ícone do servidor (embed)',
  modoEnvio: 'Modo de envio',
  layout: 'Formato das mensagens'
};

const PONTE_LOG = {
  'ponte:layout': 'alterou o formato das mensagens da ponte',
  'ponte:criar': 'criou a ponte',
  'ponte:entrar': 'entrou na ponte',
  'ponte:sair': 'tirou este servidor da ponte',
  'ponte:remover': 'removeu um servidor da ponte',
  'ponte:removido': 'teve este servidor removido da ponte',
  'ponte:encerrar': 'encerrou a ponte',
  'ponte:renomear': 'renomeou a ponte',
  'ponte:pausa': 'mudou a pausa da ponte'
};

const SERVER_SECTIONS = [
  { id: '', label: 'Visão geral', icon: 'ri-dashboard-line' },
  { id: 'conexao', label: 'Chat global', icon: 'ri-global-line' },
  { id: 'pontes', label: 'Pontes', icon: 'ri-links-line' },
  { id: 'filtros', label: 'Filtros', icon: 'ri-shield-check-line' },
  { id: 'mensagens', label: 'Mensagens', icon: 'ri-chat-settings-line' },
  { id: 'logs', label: 'Registro de alterações', icon: 'ri-history-line' }
];

const TEAM_SECTIONS = [
  { id: 'cores', label: 'Cores das mensagens', icon: 'ri-palette-line', admin: true },
  { id: 'anuncios', label: 'Anúncios', icon: 'ri-megaphone-line', admin: true },
  { id: 'badges', label: 'Gerenciar badges', icon: 'ri-award-line' },
  { id: 'chat', label: 'Chat ao vivo', icon: 'ri-live-line' },
  { id: 'servidores', label: 'Todos os servidores', icon: 'ri-server-line' },
  { id: 'filtro', label: 'Filtro global', icon: 'ri-filter-3-line' },
  { id: 'bloqueios', label: 'Bloqueios', icon: 'ri-forbid-2-line' }
];

function serverBase() {
  const { plataforma, id } = state.server.servidor;
  return `#/s/${plataforma}/${id}`;
}

function isCurrent(token) {
  return token === state.token;
}

function barra() {
  const ativa = Object.keys(state.pending).length > 0;
  $('#save').hidden = !ativa;
  $('#save').classList.toggle('on', ativa);
}

function alterar(campo, valor) {
  if (valor === state.server.config[campo]) delete state.pending[campo];
  else state.pending[campo] = valor;
  barra();
}

function descartar(limpar = true) {
  if (Object.keys(state.pending).length && !confirmDialog('Descartar alterações não salvas?')) return false;
  if (limpar) {
    state.pending = {};
    barra();
  }
  return true;
}

async function saveServer(body) {
  const { plataforma, id } = state.server.servidor;
  const token = state.token;
  if (state.salvando) return;
  state.salvando = true;
  $('#saveb').disabled = true;
  $('#view').inert = true;
  try {
    const dados = await apiRequest('/dash/servidores/' + plataforma + '/' + id, { method: 'PATCH', body });
    if (!isCurrent(token)) return;
    state.server = dados;
    state.expira = Date.now() + 10000;
    state.pending = {};
    barra();
    toast('Alterações salvas');
    renderRoute();
  } catch (error) {
    if (isCurrent(token)) toast(error.message, 'error');
  } finally {
    state.salvando = false;
    $('#saveb').disabled = false;
    $('#view').inert = false;
  }
}

function nomeModo(modo) {
  if (modo === 'embed') return 'Embed';
  return 'Webhook';
}

function formatValue(campo, valor) {
  if (campo === 'layout' || campo === 'ponte:layout') return valor ? 'personalizado' : 'padrão';
  if (valor === null || valor === undefined) return campo === 'canalId' ? 'nenhum' : 'padrão';
  if (typeof valor === 'boolean') return valor ? 'ligado' : 'desligado';
  if (campo === 'canalId') {
    const canal = state.server && state.server.canais.find((item) => item.id === valor);
    return canal ? `#${canal.nome}` : valor;
  }
  if (campo === 'modoEnvio') return nomeModo(valor);
  return String(valor);
}

function aoPesquisar(atualizar) {
  let quadro;
  return () => {
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(atualizar);
  };
}

function serverGroups(items, renderItem) {
  const groups = [];
  for (const platform of ['discord', 'fluxer', 'stoat']) {
    const servers = items.filter((item) => item.plataforma === platform);
    if (!servers.length) continue;
    groups.push(
      el(
        'section',
        { class: 'server-group' },
        el('h3', { class: 'dnav__titulo', 'data-no-i18n': true }, PLATFORM_LABEL[platform]),
        el('div', { class: 'servers' }, servers.map(renderItem))
      )
    );
  }
  return groups;
}

async function pageServers(view, token, team) {
  const title = team ? 'Todos os servidores' : 'Seus servidores';
  const desc = team
    ? 'Todos os servidores onde o Global está, nas três plataformas.'
    : 'Servidores onde o Global está e você tem Administrador ou Gerenciar Canais.';

  mount(view, pageHead(title, desc), el('p', { class: 'muted' }, 'Carregando…'));

  let lista;
  try {
    lista = (await apiRequest(team ? '/dash/equipe/servidores' : '/dash/servidores')).servidores;
  } catch (error) {
    if (isCurrent(token))
      mount(
        view,
        pageHead(title, desc),
        emptyState('ri-error-warning-line', 'Não foi possível carregar', error.message)
      );
    return;
  }
  if (!isCurrent(token)) return;

  const grid = el('div', { class: 'listaSalas' });
  const search = el('input', {
    class: 'input',
    type: 'search',
    placeholder: 'Buscar servidor',
    'aria-label': 'Buscar servidor'
  });

  const draw = () => {
    const termo = search.value.trim().toLowerCase();
    const itens = lista.filter((item) => item.nome.toLowerCase().includes(termo));

    mount(
      grid,
      ...(itens.length
        ? serverGroups(itens, (item) => itemServidor(item))
        : [
            emptyState(
              'ri-server-line',
              lista.length ? 'Nenhum servidor encontrado' : 'Nenhum servidor por aqui',
              lista.length
                ? 'Tente buscar por outro nome.'
                : 'Você precisa ser Administrador ou ter Gerenciar Canais em um servidor onde o Global esteja. Peça a quem administra para adicionar o Global.'
            )
          ])
    );
  };

  search.addEventListener('input', aoPesquisar(draw));
  draw();
  mount(
    view,
    pageHead(title, desc),
    lista.length > 6 ? flex('searchbar', icon('search-line'), search) : null,
    grid
  );
}

function logDetail(item) {
  if (item.campo === 'ponte:pausa') return `${item.de ? 'pausada' : 'ativa'} → ${item.para ? 'pausada' : 'ativa'}`;
  if (item.campo === 'ponte:layout') return formatValue(item.campo, item.para);
  if (item.campo.startsWith('ponte:')) return item.de ? `${item.de} → ${item.para}` : String(item.para ?? '');
  return `${formatValue(item.campo, item.de)} → ${formatValue(item.campo, item.para)}`;
}

function logRow(item) {
  const text = PONTE_LOG[item.campo] || `alterou ${FIELD_LABELS[item.campo] || item.campo}`;

  return el(
    'li',
    {},
    el('i'),
    el(
      'div',
      {},
      el('strong', { 'data-no-i18n': true }, item.autor.nome),
      el('span', {}, text + ' · ' + logDetail(item)),
      el('small', {}, formatDate(item.em))
    )
  );
}

async function fillLogs(list, limit, token) {
  const { plataforma, id } = state.server.servidor;

  try {
    const { logs } = await apiRequest(`/dash/servidores/${plataforma}/${id}/logs`);
    if (!isCurrent(token)) return;
    const itens = limit ? logs.slice(0, limit) : logs;

    mount(
      list,
      ...(itens.length
        ? itens.map(logRow)
        : [
            emptyState(
              'ri-history-line',
              'Nada por aqui ainda',
              'As alterações feitas pelo painel aparecem neste registro.'
            )
          ])
    );
  } catch (error) {
    if (isCurrent(token))
      mount(list, emptyState('ri-error-warning-line', 'Não foi possível carregar', error.message));
  }
}

function ajuste(key, title, description, inverter = false, disabled = false) {
  const atual = state.server.config[key];
  return switchRow({
    title,
    description,
    checked: inverter ? !atual : atual,
    disabled,
    onChange: (value) => alterar(key, inverter ? !value : value)
  });
}

function pageConnection(view) {
  const { config, canais } = state.server;
  const select = el(
    'select',
    { class: 'sel', disabled: config.bloqueado },
    el('option', { value: '', disabled: true }, 'Escolha um canal'),
    canais.map((c) => el('option', { value: c.id, disabled: c.nsfw }, '#' + c.nome + (c.nsfw ? ' (+18)' : '')))
  );
  select.value = config.canalId || '';
  const ativo = ajuste(
    'pausado',
    'Chat ativo',
    'Pausar interrompe o envio e o recebimento.',
    true,
    !config.conectado || config.bloqueado
  );
  select.onchange = () => {
    alterar('canalId', select.value);
    $('.sw', ativo).disabled = false;
  };
  mount(
    view,
    pageHead('Chat global', 'Escolha onde a conversa vai aparecer.'),
    card(
      null,
      null,
      el('label', { class: 'field' }, el('span', {}, 'Canal do chat global'), select),
      ativo,
      ajuste(
        'ocultarServidor',
        'Mostrar o nome do servidor',
        'Ao ocultar, as embeds mostram “Recurso indisponível”. Nos webhooks, o nome e o link do perfil desaparecem.',
        true
      ),
      config.conectado &&
        acao(
          'Desconectar',
          () => {
            if (confirmDialog('Desconectar este servidor do chat global e descartar ajustes pendentes?'))
              saveServer({ canalId: null });
          },
          'danger'
        )
    )
  );
}

function pageMessages(view, token) {
  const { config } = state.server;
  const modos = el('div', { class: 'seg seg--s' });
  const servidor = ajuste(
    'ocultarServidor',
    'Mostrar o nome do servidor',
    'Ao ocultar, as embeds mostram “Recurso indisponível”. Nos webhooks, o nome e o link do perfil desaparecem.',
    true
  );
  const recebidas = ajuste(
    'ocultarInfoRecebida',
    'Informações de outros servidores',
    'Só pode ser desativado em webhooks.',
    true
  );
  function mostrar(modo) {
    const controle = $('.sw', recebidas);
    controle.disabled = modo !== 'webhook';
    if (controle.disabled) delete state.pending.ocultarInfoRecebida;
    controle.checked = controle.disabled || !(state.pending.ocultarInfoRecebida ?? config.ocultarInfoRecebida);
    for (const btn of modos.children) btn.setAttribute('aria-selected', String(btn.value === modo));
  }
  for (const value of ['embed', 'webhook']) {
    modos.append(
      el(
        'button',
        {
          type: 'button',
          value,
          onclick: () => {
            alterar('modoEnvio', value);
            mostrar(value);
          }
        },
        nomeModo(value)
      )
    );
  }
  recebidas.onchange = () =>
    $$('.ed-painel textarea', view).forEach((input) => input.dispatchEvent(new Event('input')));
  mostrar(config.modoEnvio);
  mount(
    view,
    pageHead('Mensagens', 'Defina como cada mensagem aparece no seu canal.'),
    el(
      'div',
      { class: 'grid2' },
      card('Modo de envio', 'Use webhook para personalizar o texto.', modos, recebidas),
      card(
        'Informações enviadas',
        null,
        servidor,
        ajuste('ocultarPerfil', 'Mostrar o perfil', 'Permite links para o perfil nas mensagens enviadas.', true)
      )
    ),
    editorPorDestino(token)
  );
}

function pageLogs(view, token) {
  const logs = el('ul', { class: 'pcard tl' });

  fillLogs(logs, 0, token);
  mount(
    view,
    pageHead('Registro de auditoria', 'Veja quem mudou as configurações deste servidor e quando.'),
    logs
  );
}

function chip(text, onRemove) {
  return el(
    'span',
    { class: 'chip' },
    text,
    el('button', { type: 'button', 'aria-label': `Remover ${text}`, onclick: onRemove }, icon('ri-close-line'))
  );
}

async function pageTeamFilter(view, token) {
  mount(
    view,
    pageHead('Filtro global', 'Palavras bloqueadas e liberadas em todo o Global.'),
    el('p', { class: 'muted' }, 'Carregando…')
  );

  const run = async (request) => {
    try {
      draw(await request());
      toast('Filtro atualizado');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const act = (acao, palavra) =>
    run(() => apiRequest('/dash/equipe/filtro', { method: 'POST', body: { acao, palavra } }));

  const word = el('input', {
    class: 'input',
    type: 'text',
    maxlength: '50',
    placeholder: 'Palavra',
    'aria-label': 'Palavra'
  });
  const kind = el(
    'select',
    { class: 'input input--short', 'aria-label': 'Ação' },
    el('option', { value: 'add' }, 'Bloquear'),
    el('option', { value: 'liberar' }, 'Liberar')
  );
  const form = el(
    'form',
    { class: 'field' },
    word,
    kind,
    el('button', { class: 'btn btn--fill', type: 'submit' }, icon('ri-add-line'), 'Adicionar')
  );

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!word.value.trim()) return;
    act(kind.value, word.value);
    word.value = '';
  });

  const lists = el('div', { class: 'stack' });

  const draw = (data) => {
    if (!isCurrent(token)) return;

    const group = (title, items, remove) =>
      card(
        title,
        `${items.length} palavra(s)`,
        items.length
          ? el('div', { class: 'chips' }, ...items.map((item) => chip(item, () => act(remove, item))))
          : el('p', { class: 'muted' }, 'Nenhuma por enquanto.')
      );

    mount(lists, group('Bloqueadas', data.proibidas, 'remove'), group('Liberadas', data.liberadas, 'desliberar'));
    $('#filter-total').textContent = `${data.totalEntradas} entradas no filtro, somando as listas de arquivos.`;
  };

  try {
    const data = await apiRequest('/dash/equipe/filtro');
    if (!isCurrent(token)) return;
    mount(
      view,
      pageHead('Filtro global', 'Palavras bloqueadas e liberadas em todo o Global.'),
      card('Adicionar palavra', null, form, el('p', { class: 'muted', id: 'filter-total' })),
      lists
    );
    draw(data);
  } catch (error) {
    if (isCurrent(token))
      mount(
        view,
        pageHead('Filtro global'),
        emptyState('ri-error-warning-line', 'Não foi possível carregar', error.message)
      );
  }
}

async function pageTeamBlocks(view, token) {
  mount(
    view,
    pageHead('Bloqueios', 'Usuários e servidores bloqueados do Global.'),
    el('p', { class: 'muted' }, 'Carregando…')
  );

  const table = el('div');

  const perfis = new Map();
  const draw = (lista) => {
    if (!isCurrent(token)) return;
    const fila = [];
    const itens = lista.map((item) => {
      const servidor = item.tipo === 'servidor';
      const pessoa = perfis.get(item.id) || item;
      const identidade = el('div', {}, identidadePainel(pessoa, pessoa.plataforma, servidor));
      if (!servidor && !perfis.has(item.id)) fila.push({ id: item.id, identidade });
      return el(
        'li',
        {},
        el(
          'div',
          { class: 'bloqueio-cab' },
          identidade,
          acao('Desbloquear', () => unblock(item))
        ),
        el('p', { 'data-no-i18n': true }, item.motivo || 'Motivo não informado')
      );
    });
    mount(
      table,
      card(
        null,
        null,
        itens.length
          ? el('ul', { class: 'bloqueios' }, itens)
          : emptyState(
              'ri-checkbox-circle-line',
              'Tudo limpo por aqui',
              'Nenhum servidor ou pessoa está bloqueado.'
            )
      )
    );

    async function carregar() {
      while (fila.length && isCurrent(token)) {
        const { id, identidade } = fila.shift();
        if (!identidade.isConnected) return;
        try {
          const perfil = await apiRequest('/dash/equipe/bloqueios/usuario/' + encodeURIComponent(id));
          if (perfil.id !== id || !identidade.isConnected || !isCurrent(token)) continue;
          perfis.set(id, perfil);
          mount(identidade, identidadePainel(perfil, perfil.plataforma));
        } catch (erro) {
          if (erro.status === 401 || erro.status === 403) return;
        }
      }
    }
    for (let i = 0; i < Math.min(3, itens.length); i++) carregar();
  };

  const unblock = async (item) => {
    try {
      draw((await apiRequest(`/dash/equipe/bloqueios/${item.tipo}/${item.id}`, { method: 'DELETE' })).bloqueios);
      toast('Desbloqueado');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const kind = el(
    'select',
    { class: 'input input--short', 'aria-label': 'Tipo' },
    el('option', { value: 'servidor' }, 'Servidor'),
    el('option', { value: 'usuario' }, 'Usuário')
  );
  const id = el('input', { class: 'input', type: 'text', placeholder: 'ID', 'aria-label': 'ID', required: true });
  const reason = el('input', {
    class: 'input',
    type: 'text',
    maxlength: '200',
    placeholder: 'Motivo (opcional)',
    'aria-label': 'Motivo'
  });
  const form = el(
    'form',
    { class: 'field field--wrap' },
    kind,
    id,
    reason,
    el('button', { class: 'btn btn--danger', type: 'submit' }, icon('ri-forbid-2-line'), 'Bloquear')
  );

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      draw(
        (
          await apiRequest('/dash/equipe/bloqueios', {
            method: 'POST',
            body: { tipo: kind.value, id: id.value.trim(), motivo: reason.value }
          })
        ).bloqueios
      );
      id.value = '';
      reason.value = '';
      toast('Bloqueado');
    } catch (error) {
      toast(error.message, 'error');
    }
  });

  try {
    const { bloqueios } = await apiRequest('/dash/equipe/bloqueios');
    if (!isCurrent(token)) return;
    mount(
      view,
      pageHead('Bloqueios', 'Usuários e servidores bloqueados do Global.'),
      card('Novo bloqueio', null, form),
      table
    );
    draw(bloqueios);
  } catch (error) {
    if (isCurrent(token))
      mount(
        view,
        pageHead('Bloqueios'),
        emptyState('ri-error-warning-line', 'Não foi possível carregar', error.message)
      );
  }
}

function participantRow(ponte, participante, run, base) {
  const info = el(
    'div',
    { class: 'member__info' },
    el('strong', {}, participante.nomeServidor),
    el(
      'span',
      { class: 'member__meta' },
      badge(PLATFORM_LABEL[participante.plataforma] || participante.plataforma, 'brand'),
      participante.eu ? badge('Este servidor', 'ok') : null,
      participante.dono ? badge('Dono da ponte') : null,
      participante.pausado ? badge('Pausado', 'warn') : null,
      participante.canalNome ? el('span', { class: 'muted' }, `# ${participante.canalNome}`) : null
    )
  );

  const actions = el('div', { class: 'member__actions' });

  if (participante.eu) {
    actions.append(
      el(
        'button',
        {
          class: 'btn btn--line btn--small',
          type: 'button',
          onclick: () =>
            run(
              () =>
                apiRequest(`${base}/${ponte.codigo}`, {
                  method: 'PATCH',
                  body: { pausado: !participante.pausado }
                }),
              participante.pausado ? 'Ponte retomada' : 'Ponte pausada'
            )
        },
        icon(participante.pausado ? 'ri-play-line' : 'ri-pause-line'),
        participante.pausado ? 'Retomar' : 'Pausar'
      ),
      el(
        'button',
        {
          class: 'btn btn--line btn--small',
          type: 'button',
          onclick: () => {
            if (!confirmDialog('Tirar este servidor da ponte? O canal deixa de enviar e receber mensagens dela.'))
              return;
            run(
              () =>
                apiRequest(`${base}/${ponte.codigo}/participantes/${participante.guildId}`, { method: 'DELETE' }),
              'Você saiu da ponte'
            );
          }
        },
        icon('ri-logout-box-line'),
        'Sair'
      )
    );
  } else if (ponte.souDono) {
    actions.append(
      el(
        'button',
        {
          class: 'btn btn--line btn--small',
          type: 'button',
          onclick: () => {
            if (!confirmDialog(`Remover ${participante.nomeServidor} da ponte?`)) return;
            run(
              () =>
                apiRequest(`${base}/${ponte.codigo}/participantes/${participante.guildId}`, { method: 'DELETE' }),
              'Servidor removido'
            );
          }
        },
        icon('ri-user-unfollow-line'),
        'Remover'
      )
    );
  }

  return el('li', { class: 'member' }, info, actions);
}

function bridgeCard(ponte, run, base, limites) {
  const copy = el(
    'button',
    {
      class: 'code',
      type: 'button',
      'aria-label': 'Copiar código da ponte',
      onclick: async () => {
        try {
          await navigator.clipboard.writeText(ponte.codigo);
          toast('Código copiado');
        } catch {
          toast('Não foi possível copiar. Selecione o código e copie.', 'error');
        }
      }
    },
    ponte.codigo,
    icon('ri-file-copy-line')
  );

  const owner = ponte.souDono
    ? el(
        'div',
        { class: 'brg__a' },
        el(
          'button',
          {
            class: 'pill',
            type: 'button',
            onclick: () => {
              const nome = window.prompt('Novo nome da ponte', ponte.nome);
              if (nome && nome.trim() && nome.trim() !== ponte.nome)
                run(
                  () => apiRequest(`${base}/${ponte.codigo}`, { method: 'PATCH', body: { nome } }),
                  'Ponte renomeada'
                );
            }
          },
          'Renomear'
        ),
        el(
          'button',
          {
            class: 'pill pill--x',
            type: 'button',
            onclick: () => {
              if (
                !confirmDialog(
                  'Encerrar a ponte? Todos os canais são desligados dela e o código deixa de funcionar.'
                )
              )
                return;
              run(() => apiRequest(`${base}/${ponte.codigo}`, { method: 'DELETE' }), 'Ponte encerrada');
            }
          },
          'Encerrar'
        )
      )
    : null;

  const local = ponte.participantes.find((p) => p.eu);
  const destinos = ponte.participantes.filter((p) => !p.eu);
  const redes = [...new Set(ponte.participantes.map((p) => PLATFORM_LABEL[p.plataforma]))];
  const ativa = !local?.pausado && destinos.some((p) => !p.pausado);
  const origem = local?.canalNome ? '#' + local.canalNome : state.server.servidor.nome;
  const rota = destinos.length ? origem + ' ⇄ ' + destinos.map((p) => p.nomeServidor).join(', ') : origem;
  return el(
    'li',
    { class: 'bridge' },
    el(
      'div',
      { class: 'brg' },
      el('div', { class: 'brg__n', 'data-no-i18n': true }, el('strong', {}, ponte.nome), el('small', {}, rota)),
      el('span', { class: 'tag', 'data-no-i18n': true }, redes.join(' + ')),
      el(
        'span',
        { class: ativa ? 'state on' : 'state' },
        ativa ? 'Ativa' : local?.pausado || destinos.length ? 'Pausada' : 'Aguardando'
      ),
      null
    ),
    acessoPonte(ponte),
    el(
      'details',
      { class: 'maisPonte' },
      el('summary', {}, 'Opções da ponte'),
      el(
        'details',
        { class: 'participantes' },
        el('summary', {}, 'Servidores e código da ponte'),
        el(
          'div',
          { class: 'acoes' },
          copy,
          el(
            'span',
            { class: 'muted' },
            ponte.participantes.length + ' de ' + limites.participantes + ' servidores'
          )
        ),
        listaParticipantes(ponte, run, base)
      ),
      podeEditar(ponte)
        ? editorLayout(ponte, (layout) =>
            run(
              () => apiRequest(`${base}/${ponte.codigo}`, { method: 'PATCH', body: { layout } }),
              'Layout da ponte salvo'
            )
          )
        : null,
      owner
    )
  );
}

function channelSelect(canais, label) {
  const select = el(
    'select',
    { class: 'input', 'aria-label': label, disabled: canais.length === 0 },
    el('option', { value: '' }, canais.length ? 'Escolha um canal' : 'Nenhum canal livre'),
    ...canais.map((canal) => el('option', { value: canal.id }, `# ${canal.nome}`))
  );

  return select;
}

async function pageBridges(view, token) {
  const { plataforma, id } = state.server.servidor;
  const base = `/dash/servidores/${plataforma}/${id}/pontes`;
  const forms = el('div', { class: 'grid2', hidden: true });
  const abrir = el(
    'button',
    {
      class: 'btn btn--sm',
      onclick: () => {
        forms.hidden = !forms.hidden;
        abrir.textContent = forms.hidden ? 'Nova ponte' : 'Cancelar';
      }
    },
    'Nova ponte'
  );
  const head = pageHead('Pontes', 'Ligue canais de plataformas diferentes em uma única conversa.', abrir);

  mount(view, head, el('p', { class: 'muted' }, 'Carregando…'));

  let data;
  try {
    data = await apiRequest(base);
  } catch (error) {
    if (isCurrent(token))
      mount(view, head, emptyState('ri-error-warning-line', 'Não foi possível carregar', error.message));
    return;
  }
  if (!isCurrent(token)) return;

  const body = el('div', { class: 'stack' });

  const run = async (request, success) => {
    try {
      data = await request();
      forms.hidden = true;
      abrir.textContent = 'Nova ponte';
      toast(success);
    } catch (error) {
      toast(error.message, 'error');
      return;
    }
    if (isCurrent(token)) draw();
  };

  const draw = () => {
    const livres = data.canaisLivres;
    const createName = el('input', {
      class: 'input',
      type: 'text',
      maxlength: '40',
      placeholder: 'Nome da ponte (opcional)',
      'aria-label': 'Nome da ponte'
    });
    const createChannel = channelSelect(livres, 'Canal da nova ponte');
    const createButton = el(
      'button',
      { class: 'btn btn--fill', type: 'button', disabled: data.adulto || livres.length === 0 },
      icon('ri-add-line'),
      'Criar ponte'
    );
    const joinCode = el('input', {
      class: 'input',
      type: 'text',
      maxlength: '9',
      placeholder: 'Código (XXXX-XXXX)',
      'aria-label': 'Código da ponte',
      autocomplete: 'off'
    });
    const joinChannel = channelSelect(livres, 'Canal que vai entrar');
    const joinButton = el(
      'button',
      { class: 'btn btn--fill', type: 'button', disabled: data.adulto || livres.length === 0 },
      icon('ri-login-box-line'),
      'Entrar'
    );

    createButton.addEventListener('click', () => {
      if (!createChannel.value) return toast('Escolha um canal primeiro.', 'error');
      run(
        () => apiRequest(base, { method: 'POST', body: { nome: createName.value, canalId: createChannel.value } }),
        'Ponte criada'
      );
    });

    joinButton.addEventListener('click', () => {
      if (!joinCode.value.trim()) return toast('Digite o código da ponte.', 'error');
      if (!joinChannel.value) return toast('Escolha um canal primeiro.', 'error');
      run(
        () =>
          apiRequest(`${base}/entrar`, {
            method: 'POST',
            body: { codigo: joinCode.value, canalId: joinChannel.value }
          }),
        'Você entrou na ponte'
      );
    });

    mount(
      forms,
      card(
        'Criar ponte',
        'Você recebe um código para chamar os servidores amigos.',
        el('div', { class: 'stack stack--tight' }, createName, createChannel, createButton)
      ),
      card(
        'Entrar numa ponte',
        'Use o código que um amigo te passou.',
        el('div', { class: 'stack stack--tight' }, joinCode, joinChannel, joinButton)
      )
    );
    mount(
      body,
      data.adulto
        ? el(
            'div',
            { class: 'alert alert--danger' },
            icon('ri-forbid-2-line'),
            'Servidores +18 não podem usar pontes, conforme a Política de Privacidade.'
          )
        : null,
      forms,
      data.pontes.length
        ? el(
            'ul',
            { class: 'pcard brgs' },
            data.pontes.map((ponte) => bridgeCard(ponte, run, base, data.limites))
          )
        : card(
            null,
            null,
            emptyState(
              'ri-links-line',
              'Nenhuma ponte por aqui',
              'Crie uma ponte ou entre numa com o código de um amigo.'
            )
          ),
      el(
        'p',
        { class: 'muted' },
        `Até ${data.limites.participantes} servidores por ponte e ${data.limites.pontes} pontes por servidor. Use um canal livre que não seja +18.`
      )
    );
  };

  mount(view, head, body);
  draw();
}
