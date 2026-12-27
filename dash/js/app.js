const pages = {
  calls: paginaCalls,
  filtrosPonte: (v) => adicionarControleLocal(v, false, true),
  logsPonte: (v) => adicionarControleLocal(v, true, true),
  gestao: abrirGestao,
  home: overview,
  permissoes: paginaPermissoes,
  conexao: pageConnection,
  pontes: pageBridges,
  filtros: (v) => adicionarControleLocal(v, false),
  registros: (v) => adicionarControleLocal(v, true),
  mensagens: pageMessages,
  logs: pageLogs,
  lista: meusServidores,
  conta: pagePerfil,
  perfil: pagePerfil,
  cores: pageCores,
  anuncios: pageAnuncios,
  badges: pageTeamBadges,
  chat: pageChat,
  servidores: (v, t) => pageServers(v, t, true),
  filtro: pageTeamFilter,
  bloqueios: pageTeamBlocks,
  posts: pageUpdates
};
SERVER_SECTIONS.find((x) => x.id === 'logs').label = 'Registro de auditoria';
SERVER_SECTIONS.splice(5, 0, { id: 'permissoes', label: 'Permissões', icon: 'key-2-fill' });
SERVER_SECTIONS.push({ id: 'registros', label: 'Logs do chat', icon: 'registro-chat' });
let groups;
function menus(u) {
  const equipe = TEAM_SECTIONS.filter((x) => u.equipe && (!x.admin || u.administrador));
  groups = [
    ['Servidor', ...SERVER_SECTIONS.map((x) => [x.id || 'home', x.label, x.icon])],
    [
      'Administração',
      ...equipe.map((x) => [x.id, x.label, x.icon]),
      ...(u.calls ? [['calls', 'Calls', 'ri-voiceprint-line']] : []),
      ...(u.atualizacoes ? [['posts', 'Atualizações', 'pencil-line']] : [])
    ]
  ];
}
function toggleMenu(on) {
  document.body.classList.toggle('aberto', on);
  $('#fundo').hidden = !on;
  $('#abrir')?.setAttribute('aria-expanded', String(on));
}
$('#fundo').onclick = () => toggleMenu(false);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleMenu(false);
});
function go(id, index = indice) {
  fecharConta();
  if (!descartar()) return;
  const movimento =
    id === 'lista' && page !== 'lista'
      ? 'volta'
      : id === 'home' && page !== 'lista' && index !== indice
        ? 'troca'
        : '';
  toggleMenu(false);
  if (pop.open) pop.close();
  indice = index;
  page = id;
  caminhoExtra = [];
  gravarRota();
  renderRoute(movimento);
}
function modal(title, ...contents) {
  mount(
    pop,
    flex(
      'between',
      el('h3', {}, title),
      btn('square', 'Fechar', () => pop.close(), icon('close-line'))
    ),
    ...contents
  );
  if (!pop.open) pop.showModal();
}
pop.onclick = (e) => {
  if (
    (e.target === pop && e.clientX < pop.getBoundingClientRect().left) ||
    (e.target === pop && e.clientX > pop.getBoundingClientRect().right)
  )
    pop.close();
};
function escolherServidor() {
  const campo = el('input', {
    class: 'inp',
    placeholder: 'Buscar servidor',
    type: 'search',
    'aria-label': 'Buscar servidor'
  });
  const lista = flex('choices listaSalas');
  function draw() {
    const items = salas.map(resumoSala).filter((s) => s.nome.toLowerCase().includes(campo.value.toLowerCase()));
    mount(lista, ...serverGroups(items, (s) => itemServidor(s, true)));
    if (!items.length) lista.textContent = 'Nenhum servidor encontrado.';
  }
  campo.oninput = aoPesquisar(draw);
  draw();
  modal(
    'Trocar servidor',
    campo,
    lista,
    acao('Ver todos os servidores', () => go('lista'))
  );
}
function shell() {
  const s = state.server?.servidor;
  const inicio = page === 'lista';
  document.body.classList.toggle('inicio', inicio);
  const menu = btn('square', 'Abrir menu', () => toggleMenu(true), icon('menu-line'));
  menu.id = 'abrir';
  const theme = btn(
    'square',
    'Alternar tema',
    () => {
      document.body.classList.toggle('night');
      shell();
    },
    icon(document.body.classList.contains('night') ? 'sun' : 'moon')
  );
  const user = Session.user;
  mount(
    $('#topo'),
    menu,
    btn('marca', 'Visão geral', () => go('lista'), pic(assets.earth, 32), 'Global'),
    el('nav', { id: 'caminho', class: 'caminho', 'aria-label': 'Caminho da dashboard' }),
    flex('spacer'),
    btn(
      'help',
      'Ver tutorial',
      () => {
        toggleMenu(false);
        fecharConta();
        iniciarGuia(false);
      },
      icon('information-line'),
      'Guia'
    ),
    theme,
    btn('who', 'Minha conta', menuConta, pic(user.avatar, 33))
  );
  caminhoPainel();
  if (inicio) {
    mount(side);
    return;
  }
  const nav = el('nav', { 'aria-label': 'Menu principal' });
  const select =
    s &&
    btn(
      'picker',
      'Trocar servidor',
      escolherServidor,
      iconeServidor(s, 38),
      el(
        'span',
        {},
        el('strong', {}, s.nome),
        el('small', {}, pic(assets[s.plataforma], 14), PLATFORM_LABEL[s.plataforma])
      ),
      acaoCurta('Trocar')
    );
  groups.forEach(([title, ...items]) => {
    if (!items.length || (title === 'Servidor' && !s)) return;
    const list = flex(
      'navlist',
      ...items.flatMap(([id, label, ico]) => {
        const node = btn('navitem', label, () => go(id), icon(ico), label);
        if (page === id || (['gestao', 'filtrosPonte', 'logsPonte'].includes(page) && id === 'pontes'))
          node.setAttribute('aria-current', 'page');
        return id === 'logs' ? [flex('subhead', 'Registros'), node] : node;
      })
    );
    nav.append(flex('subhead', title));
    nav.append(list);
  });
  const voltar = btn(
    'navitem voltarLista',
    'Voltar para meus servidores',
    () => go('lista'),
    'Voltar para meus servidores'
  );
  const plataforma = PLATFORM_LABEL[user.plataforma];
  const usuario = usuarioComTag(user);
  const tag = usuario.match(/#\d{4}$/)?.[0] || '';
  const contaAtual = btn(
    'picker contaAtual',
    ['Opções da conta', user.nome, plataforma, usuario].filter(Boolean).join(', '),
    menuConta,
    pic(user.avatar, 36),
    el(
      'span',
      {},
      el(
        'strong',
        { title: user.nome },
        el('bdi', {}, user.nome),
        plataforma &&
          el('img', {
            src: assets[user.plataforma],
            width: 15,
            height: 15,
            alt: plataforma,
            title: plataforma
          })
      ),
      usuario &&
        el(
          'small',
          { title: '@' + usuario },
          el('bdi', {}, '@' + usuario.slice(0, usuario.length - tag.length)),
          tag
        )
    ),
    acaoCurta('Menu')
  );
  mount(side, select, voltar, nav, flex('rodapeConta', flex('subhead', 'Minha conta'), contaAtual));
  const atual = side.querySelector('[aria-current]');
  if (atual && atual.getBoundingClientRect().bottom > nav.getBoundingClientRect().bottom)
    nav.scrollTop = atual.offsetTop - nav.offsetTop - 40;
}
let transicao;
function gravarRota() {
  const s = salas[indice]?.servidor;
  const pag = ['gestao', 'filtrosPonte', 'logsPonte'].includes(page) ? 'pontes' : page;
  const hash = groups[0].some((x) => x[0] === pag) && s ? 's/' + s.plataforma + '/' + s.id + '/' + pag : pag;
  if (location.hash !== '#/' + hash) history.pushState(null, '', '#/' + hash);
}
function lerRota() {
  const [id, rede, guild, pag] = location.hash.slice(2).split('/');
  if (id === 's') {
    indice = salas.findIndex((a) => a.servidor.id === guild && a.servidor.plataforma === rede);
    page = indice < 0 ? 'lista' : pag || 'home';
  } else page = id === 'equipe' ? rede : id || 'lista';
  caminhoExtra = [];
  renderRoute();
}
let carregamento;
function iniciarTransicao() {
  const veil = $('#veil');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const atual = {};
  carregamento?.cancelar();
  carregamento = atual;
  view.setAttribute('aria-busy', 'true');
  const inicio = setTimeout(() => {
    veil.className = 'leaving';
    requestAnimationFrame(() => {
      if (carregamento === atual) veil.classList.add('in');
    });
  }, 180);
  let saida;
  atual.cancelar = () => {
    clearTimeout(inicio);
    clearTimeout(saida);
  };
  return () => {
    if (carregamento !== atual) return;
    view.removeAttribute('aria-busy');
    clearTimeout(inicio);
    if (veil.classList.contains('gone')) return;
    veil.classList.add('out');
    saida = setTimeout(
      () => {
        veil.className = 'gone';
      },
      reduzir ? 0 : 480
    );
  };
}

async function renderRoute(movimento = '') {
  const terminar = iniciarTransicao();
  transicao?.cancel();
  $('#permsGlobal')?.remove();
  const t = ++state.token;
  try {
    const servidor =
      groups[0].slice(1).some((x) => x[0] === page) || ['gestao', 'filtrosPonte', 'logsPonte'].includes(page);
    if (
      !servidor &&
      !['conta', 'perfil', 'lista'].includes(page) &&
      !groups[1].slice(1).some((x) => x[0] === page)
    )
      page = 'lista';
    if (page === 'lista') {
      const r = await apiRequest('/dash/servidores');
      if (!isCurrent(t)) return;
      salas = r.servidores.map((servidor) => ({ servidor }));
    }
    if (servidor && salas[indice]) {
      const s = salas[indice].servidor;
      const atual = state.server?.servidor;
      if (s.id !== atual?.id || s.plataforma !== atual?.plataforma || Date.now() >= state.expira) {
        const dados = await apiRequest('/dash/servidores/' + s.plataforma + '/' + s.id);
        if (!isCurrent(t)) return;
        state.server = dados;
        state.expira = Date.now() + 10000;
      }
    } else if (servidor) page = 'lista';
    if (page === 'lista') state.server = null;
    document.title = page === 'posts' ? 'Atualizações' : 'Dashboard';
    view.dataset.section = page;
    shell();
    window.scrollTo(0, 0);
    mount(view, flex('muted', 'Carregando…'));
    await pages[page](view, t);
    if (!isCurrent(t)) return;
    simplificar();
    if (movimento && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      transicao = view.animate(
        [
          { opacity: 0.35, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 180 }
      );
    if (tutorial === page)
      setTimeout(() => {
        if (isCurrent(t) && tutorial === page && !pop.open) iniciarGuia(true);
      }, 350);
  } catch (e) {
    if (isCurrent(t))
      mount(
        view,
        card(
          'Não foi possível abrir a página',
          e instanceof ApiError ? e.message : 'Atualize a página e tente novamente.',
          acao('Tentar de novo', () => renderRoute()),
          acao('Meus servidores', () => go('lista'))
        )
      );
  } finally {
    terminar();
  }
}
function showLogin() {
  ++state.token;
  document.body.classList.remove('logado');
  $('#login').hidden = false;
  mount(view);
  mount(side);
  fecharConta();
  pop.close();
}
async function iniciarPainel() {
  const terminar = iniciarTransicao();
  try {
    const u = await Session.load();
    if (!u) return showLogin();
    menus(u);
    prepararGuia();
    chaveBarra = 'global.barra.' + u.id;
    try {
      exibirBarra(localStorage.getItem(chaveBarra) !== 'oculta');
    } catch {}
    document.body.classList.add('logado');
    if (location.hash.startsWith('#/s/')) {
      try {
        salas = (await apiRequest('/dash/servidores')).servidores.map((servidor) => ({ servidor }));
      } catch (e) {
        toast(e.message, 'error');
      }
    }
    window.addEventListener('popstate', () => {
      if (Session.user) {
        state.pending = {};
        barra();
        lerRota();
      }
    });
    lerRota();
  } finally {
    terminar();
  }
}
document.addEventListener('DOMContentLoaded', iniciarPainel);
$('#undo').onclick = () => {
  state.pending = {};
  barra();
  renderRoute();
};
$('#saveb').onclick = () => saveServer(state.pending);
function atividade(s) {
  const dias = s.semana.map((x) =>
    new Date(x.dia)
      .toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'America/Sao_Paulo' })
      .replace('.', '')
  );
  const valores = s.semana.map((x) => Number(x.mensagens) || 0);
  const maximo = Math.max(1, ...valores);
  const fmt = (n) => n.toLocaleString('pt-BR');
  const numero = el('strong', { class: 'big' }, fmt(valores.reduce((a, b) => a + b)));
  const titulo = el('span', {}, 'mensagens');
  const topo = flex(
    'between',
    el('h3', {}, 'Atividade do servidor'),
    flex('week', icon('calendar'), 'Últimos 7 dias')
  );
  const linha = flex('sum', numero, titulo);
  const area = flex('chart');
  const pts = valores.map((v, i) => [i * 100, 138 - (122 * v) / maximo]);
  let path = 'M0 ' + pts[0][1];
  for (let i = 1; i < 7; i++) {
    const [x, y] = pts[i];
    path += ' C' + (x - 57) + ' ' + pts[i - 1][1] + ' ' + (x - 43) + ' ' + y + ' ' + x + ' ' + y;
  }
  area.innerHTML =
    '<svg viewBox="0 0 600 140" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0330ef" stop-opacity=".25"/><stop offset="1" stop-color="#0330ef" stop-opacity=".015"/></linearGradient></defs><path d="' +
    path +
    ' L600 140H0Z" fill="url(#ink)"/><path d="' +
    path +
    '" fill="none" stroke="var(--blue)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>';
  let foco = -1;
  function mostrar(i) {
    numero.textContent = fmt(i < 0 ? valores.reduce((a, b) => a + b) : valores[i]);
    titulo.textContent = i < 0 ? 'mensagens' : 'mensagens · ' + dias[i];
    area.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === i));
  }
  pts.forEach(([x, y], i) => {
    const dot = btn(
      'dot',
      dias[i] + ' · ' + fmt(valores[i]),
      () => mostrar((foco = foco === i ? -1 : i)),
      el('span', {}, dias[i])
    );
    dot.onfocus = () => mostrar(i);
    dot.onblur = () => mostrar(foco);
    dot.style.left = x / 6 + '%';
    dot.style.setProperty('--y', y / 1.4 + '%');
    dot.onmouseenter = () => mostrar(i);
    dot.onmouseleave = () => mostrar(foco);
    area.append(dot);
  });
  return flex(
    'box activity',
    topo,
    linha,
    area,
    el('small', { class: 'muted totalServidor' }, 'Total de mensagens · ' + fmt(s.total))
  );
}

async function overview(view, t) {
  avisarPermissoes(state.server, t);
  const s = state.server,
    c = s.config,
    online = c.conectado && !c.pausado;
  const channel = s.canais.find((x) => x.id === c.canalId)?.nome;
  const base = '/dash/servidores/' + s.servidor.plataforma + '/' + s.servidor.id;
  const m = await apiRequest(base + '/metricas').catch(() => null);
  if (!isCurrent(t)) return;
  const f = Number(!!c.filtrarLinks) + Number(!!c.filtrarPalavroes),
    p = m?.pontes ?? '—';
  const head = flex(
    'between hero',
    flex(
      'serverTitle',
      iconeServidor(s.servidor, 52),
      el(
        'div',
        {},
        el('h1', {}, s.servidor.nome),
        flex(
          'subtitle',
          PLATFORM_LABEL[s.servidor.plataforma],
          channel && ' · #' + channel,
          el(
            'span',
            { class: online ? 'status ok' : 'status' },
            online ? 'Conectado' : c.conectado ? 'Pausado' : 'Desconectado'
          )
        )
      )
    ),
    btn(
      'btn btn--sm ' + (online ? 'btn--line' : 'btn--fill'),
      'Controlar chat',
      () => (c.conectado ? saveServer({ pausado: !c.pausado }) : go('conexao')),
      icon(online ? 'pause-fill' : 'play-fill'),
      online ? 'Pausar chat' : c.conectado ? 'Retomar chat' : 'Conectar'
    )
  );
  const metrics = flex(
    'box numbers',
    ...[
      ['chat-3-line', 'Mensagens hoje', m?.semana?.at(-1)?.mensagens ?? '—', 'logs'],
      ['global', 'Servidores conectados', m?.servidores ?? '—', 'lista'],
      ['links-line', 'Pontes ativas', p, 'pontes'],
      ['shield', 'Filtros ativos', f + ' / 2', 'filtros']
    ].map(([ic, title, n, id]) =>
      flex('metric', flex('metriclabel', icon(ic), title), el('strong', {}, String(n)))
    )
  );
  const links = flex(
    'box links',
    el('h3', {}, 'Configurações'),
    ...[...SERVER_SECTIONS.slice(1, 5), SERVER_SECTIONS.find((x) => x.id === 'registros')].map(
      ({ id, label, icon: ic }, i) =>
        btn(
          'linkrow',
          label,
          () => go(id),
          flex('tile', icon(ic)),
          label,
          el(
            'small',
            {},
            [
              online ? '#' + channel : c.conectado ? 'Pausado' : 'Desconectado',
              p + (p === 1 ? ' ativa' : ' ativas'),
              f + ' de 2 ativos',
              nomeModo(c.modoEnvio)
            ][i]
          ),
          acaoCurta('Abrir')
        )
    )
  );
  const historic = flex('stack');
  fillLogs(historic, 3, t);
  const resumo = el(
    'details',
    { class: 'extra' },
    el('summary', {}, 'Atividade e histórico'),
    metrics,
    m?.semana?.length === 7 ? atividade(m) : flex('muted', 'Estatísticas indisponíveis no momento.'),
    flex(
      'box historico',
      flex(
        'between',
        el('h3', {}, 'Últimas alterações'),
        acao('Ver todas', () => go('logs'))
      ),
      historic
    )
  );
  const nomes = ['Chat global', 'Pontes', 'Filtros', 'Mensagens', 'Logs do chat'];
  const dicas = [
    'Escolha o canal que recebe as conversas.',
    'Ligue canais de servidores diferentes.',
    'Bloqueie palavras e links no chat global.',
    'Ajuste a aparência das mensagens.',
    'Veja o que foi bloqueado no chat global.'
  ];
  links.querySelectorAll('.linkrow').forEach((row, i) => {
    const info = el('span', { class: 'explica' }, nomes[i], el('small', {}, dicas[i]));
    row.childNodes[1].replaceWith(info);
  });
  links.children[3].after(links.lastElementChild);
  mount(view, head, links, resumo);
}
const contaPop = el('div', { class: 'contaPop', popover: 'manual', 'aria-label': 'Minha conta' });
document.body.append(contaPop);
let origemConta;
function fecharConta() {
  if (!origemConta) return;
  contaPop.hidePopover();
  origemConta.setAttribute('aria-expanded', 'false');
  origemConta = null;
}
document.addEventListener('pointerdown', (e) => {
  if (origemConta && !contaPop.contains(e.target) && !origemConta.contains(e.target)) fecharConta();
});
document.addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Escape' && origemConta) {
      e.stopImmediatePropagation();
      origemConta.focus();
      fecharConta();
    }
  },
  true
);
let chaveBarra;
function exibirBarra(ativa) {
  document.body.classList.toggle('semTrilha', !ativa);
  if (ativa) caminhoPainel();
}
function preferencias() {
  toggleMenu(false);
  modal(
    'Configurações',
    switchRow({
      title: 'Barra de navegação',
      description: 'Mostra o caminho da página no topo. O menu lateral continua disponível.',
      checked: !document.body.classList.contains('semTrilha'),
      onChange: (ativa) => {
        exibirBarra(ativa);
        try {
          localStorage.setItem(chaveBarra, ativa ? 'visivel' : 'oculta');
        } catch {
          toast('A preferência vale só nesta sessão.');
        }
      }
    }),
    acao('Concluir', () => pop.close(), 'fill')
  );
}
function menuConta(event) {
  const origem = event.currentTarget;
  if (origemConta === origem) return fecharConta();
  fecharConta();
  origemConta = origem;
  const lateral = origem.classList.contains('contaAtual');
  if (!lateral) toggleMenu(false);
  const item = (label, ico, acao) =>
    btn(
      'navitem',
      label,
      () => {
        fecharConta();
        acao();
      },
      icon(ico),
      label
    );
  const sair = () =>
    modal(
      'Sair da conta?',
      acao('Cancelar', () => pop.close()),
      acao(
        'Sair',
        async () => {
          try {
            await Session.logout();
            location.assign('/dashboard');
          } catch (e) {
            toast(e.message, 'error');
          }
        },
        'fill'
      )
    );
  mount(
    contaPop,
    flex('subhead', 'Conta'),
    item('Conta', 'conta-vinculada', () => go('conta')),
    item('Perfil', 'user-3-line', () => go('perfil')),
    item('Configurações', 'settings-3-fill', preferencias),
    item('Sair', 'logout', sair)
  );
  const rect = origem.getBoundingClientRect();
  contaPop.classList.toggle('acima', lateral);
  contaPop.showPopover();
  contaPop.style.left =
    Math.max(
      10,
      Math.min(innerWidth - contaPop.offsetWidth - 10, lateral ? rect.left : rect.right - contaPop.offsetWidth)
    ) + 'px';
  contaPop.style.top =
    Math.max(
      8,
      Math.min(
        innerHeight - contaPop.offsetHeight - 8,
        lateral ? rect.top - contaPop.offsetHeight - 8 : rect.bottom + 10
      )
    ) + 'px';
  origem.setAttribute('aria-expanded', 'true');
  if (!event.detail) contaPop.querySelector('button').focus();
}
window.addEventListener('resize', fecharConta);
function conviteServidor(s) {
  const discord = s.plataforma === 'discord';
  const url = new URL(
    discord
      ? 'https://discord.com/oauth2/authorize?client_id=1570965038087413971&permissions=2252764571102209&integration_type=0&scope=applications.commands+bot'
      : 'https://fluxer.com/oauth2/authorize?client_id=1562253521942745089&scope=bot&permissions=4503600164629568'
  );
  url.searchParams.set('guild_id', s.id);
  return el(
    'a',
    { class: 'servidorItem convite', href: url.href, target: '_blank', rel: 'noopener noreferrer' },
    iconeServidor(s, 42, true),
    el('div', {}, el('strong', {}, s.nome)),
    acaoCurta('Adicionar')
  );
}

function servidoresAusentes(busca) {
  const area = flex('listaSalas semBot');
  area.id = 'semGlobal';
  area.hidden = true;
  let redes;
  const consultar = async (rede) => {
    try {
      const inicio = await apiRequest('/dash/convites/' + rede, { method: 'POST', body: {} });
      location.assign(inicio.url);
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  function desenhar() {
    if (!redes || area.hidden) return;
    const termo = busca.value.trim().toLowerCase();
    const itens = Object.values(redes)
      .flat()
      .filter((s) => s && (s.nome + ' ' + s.plataforma).toLowerCase().includes(termo));
    const opcoes = Object.entries(redes).map(([rede, lista]) =>
      acao((lista ? 'Atualizar ' : 'Consultar ') + PLATFORM_LABEL[rede], () => consultar(rede))
    );
    const consultado = Object.values(redes).some(Array.isArray);
    mount(
      area,
      !opcoes.length && flex('muted', 'No Stoat, escolha o servidor ao adicionar o Global.'),
      opcoes.length > 0 &&
        el('p', { class: 'muted' }, 'Autorize a consulta para ver onde você pode adicionar o Global.'),
      ...serverGroups(itens, conviteServidor),
      consultado &&
        !itens.length &&
        flex(
          'muted',
          termo ? 'Nenhum servidor corresponde à busca.' : 'Nenhum servidor disponível nas contas consultadas.'
        ),
      flex('acoes', ...opcoes, el('a', { class: 'btn btn--line', href: '/invite' }, 'Adicionar o Global'))
    );
  }
  const pergunta = 'Servidores sem o Global';
  const abrir = btn(
    'procurarMais',
    pergunta,
    async () => {
      area.hidden = !area.hidden;
      abrir.setAttribute('aria-expanded', String(!area.hidden));
      abrir.lastElementChild.textContent = area.hidden ? 'Ver' : 'Ocultar';
      if (area.hidden) return;
      mount(area, flex('muted', 'Consultando contas…'));
      try {
        redes = (await apiRequest('/dash/convites')).redes;
        desenhar();
      } catch {
        mount(
          area,
          flex('muted', 'Não foi possível consultar suas contas agora.'),
          el('a', { class: 'btn btn--line', href: '/invite' }, 'Adicionar o Global')
        );
      }
    },
    pergunta,
    acaoCurta('Ver')
  );
  abrir.setAttribute('aria-controls', area.id);
  abrir.setAttribute('aria-expanded', 'false');
  if (location.hash.startsWith('#/convites')) {
    const erro = location.hash.endsWith('/erro');
    history.replaceState(null, '', '#/lista');
    queueMicrotask(() => {
      abrir.click();
      abrir.scrollIntoView({ block: 'start' });
      if (erro) toast('Consulta não concluída. Confira se usou a mesma conta vinculada.', 'error');
    });
  }
  return { abrir, area, desenhar };
}

function meusServidores() {
  const busca = el('input', { type: 'search', placeholder: 'Buscar servidor', 'aria-label': 'Buscar servidor' });
  const campo = flex('searchbar', icon('search-line'), busca);
  const grid = flex('listaSalas');
  const ausentes = servidoresAusentes(busca);
  const topo = flex(
    'listTitle',
    el('h1', {}, 'Meus servidores'),
    el(
      'p',
      { class: 'intro' },
      'Escolha um servidor para configurar o chat global ou criar uma ponte entre canais.'
    )
  );
  function desenhar() {
    const termo = busca.value.trim().toLowerCase();
    const combina = (s) => (s.nome + ' ' + s.plataforma).toLowerCase().includes(termo);
    const grupos = serverGroups(salas.map(resumoSala).filter(combina), (s) => itemServidor(s));
    mount(grid, ...grupos);
    if (!grupos.length)
      mount(
        grid,
        emptyState('search-line', 'Nenhum servidor encontrado', 'Confira o nome ou procure pela plataforma.')
      );
  }
  busca.oninput = aoPesquisar(() => {
    desenhar();
    ausentes.desenhar();
  });
  desenhar();
  mount(
    view,
    topo,

    campo,
    grid,
    ausentes.abrir,
    ausentes.area
  );
}
function recolher(node, title) {
  if (!node) return;
  const d = el('details', { class: 'extra' });
  node.replaceWith(d);
  d.append(el('summary', {}, title), node);
}
function simplificar() {
  if (page === 'badges') {
    const logos = view.querySelector('details.editor')?.closest('.pcard');
    if (logos) view.append(logos);
  }

  if (page === 'mensagens') {
    const editor = view.querySelector('details.editor');
    if (editor) editor.open = false;
    const [modo, info] = view.querySelectorAll('.grid2>.pcard');
    if (info) recolher(info, 'Nome do servidor e perfil');
    if (modo) {
      const sw = modo.querySelector('.row');
      const refresh = () => {
        if (sw) sw.hidden = !!sw.querySelector('input:disabled');
      };
      refresh();
      modo.addEventListener('click', refresh);
    }
  }
  if (page === 'conexao') {
    const botao = view.querySelector('.pcard>.btn--danger');
    if (botao) recolher(botao, 'Desconectar servidor');
  }
  if (page === 'pontes') {
    const original = view.querySelector('.grid2');
    if (!original) return;
    const cols = original.children;
    const abas = abasEditor({ criar: 'Criar', entrar: 'Usar código' }, 'criar', (key) => {
      cols[0].hidden = key !== 'criar';
      cols[1].hidden = key === 'criar';
    });
    original.before(abas);
    function sync() {
      abas.hidden = original.hidden;
      if (cols[1]) cols[1].hidden = abas.firstChild.getAttribute('aria-selected') === 'true';
      if (cols[0]) cols[0].hidden = !cols[1].hidden;
    }
    new MutationObserver(sync).observe(original, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true
    });
    sync();
  }
  if (page === 'cores') {
    const inputs = view.querySelector('.ed-valores');
    if (inputs) {
      const more = el(
        'details',
        { class: 'extra' },
        el('summary', {}, 'RGB e inteiro'),
        flex('rgb', ...Array.from(inputs.children).slice(1))
      );
      inputs.after(more);
    }
  }
}
