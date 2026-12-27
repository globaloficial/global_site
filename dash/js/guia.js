let caminhoExtra = [];
function caminhoPainel(etapas = caminhoExtra) {
  caminhoExtra = etapas;
  const trilha = document.getElementById('caminho');
  if (!trilha) return;
  const rota = [['Meus servidores', () => go('lista')]];
  const pessoal = { perfil: 'Meu perfil', conta: 'Minha conta' };
  const equipe = groups[1].slice(1);
  const admin = equipe.find(([id]) => id === page);
  const servidor = state.server?.servidor;
  if (pessoal[page]) rota.push([pessoal[page], () => go(page)]);
  else if (admin) {
    rota.push(
      [
        'Administração',
        () =>
          modal(
            'Administração',
            ...equipe.map(([id, nome, ico]) => btn('navitem', nome, () => go(id), icon(ico), nome))
          )
      ],
      [admin[1], () => go(page)]
    );
  } else if (page !== 'lista') {
    rota.push([servidor.nome, () => go('home')]);
    const id = ['gestao', 'filtrosPonte', 'logsPonte'].includes(page) ? 'pontes' : page;
    const funcao = groups[0].slice(1).find((x) => x[0] === id);
    if (id !== 'home' && funcao) rota.push([funcao[1], () => go(id)]);
  }
  rota.push(...etapas);
  mount(
    trilha,
    ...rota.flatMap(([nome, abrir], i) => {
      const alvo = btn(
        'trecho',
        'Ir para ' + nome,
        () => {
          toggleMenu(false);
          if (i === rota.length - 1) window.scrollTo(0, 0);
          else abrir();
        },
        nome
      );
      alvo.title = nome;
      if (i === rota.length - 1) alvo.setAttribute('aria-current', 'page');
      return [el('span', { 'aria-hidden': 'true' }, '/'), alvo];
    })
  );
  trilha.onscroll = () => {
    trilha.classList.toggle('antes', trilha.scrollLeft > 2);
    trilha.classList.toggle('depois', trilha.scrollLeft + trilha.clientWidth < trilha.scrollWidth - 2);
  };
  trilha.scrollLeft = trilha.scrollWidth;
  trilha.onscroll();
}
function acaoCurta(texto) {
  return el('span', { class: 'acaoCurta', 'aria-hidden': 'true' }, texto);
}
function itemServidor(s, seletor = false) {
  const corresponde = (a) => a?.servidor.id === s.id && a.servidor.plataforma === s.plataforma;
  function abrir() {
    let i = salas.findIndex(corresponde);
    if (i < 0) i = salas.push({ servidor: s }) - 1;
    go('home', i);
  }
  const status = s.bloqueado ? 'Bloqueado' : s.pausado ? 'Pausado' : s.conectado ? 'Conectado' : 'Conectar';
  return btn(
    'servidorItem' + (seletor ? ' choose' : ''),
    s.nome,
    abrir,
    iconeServidor(s, 42, true),
    el(
      'div',
      {},
      el('strong', {}, s.nome),
      el('small', { class: status === 'Conectado' ? 'connected' : '' }, status)
    ),
    acaoCurta(seletor && corresponde(salas[indice]) ? 'Atual' : 'Abrir')
  );
}
function listaParticipantes(ponte, run, base) {
  return flex(
    'listaSalas participantesGrid',
    ...serverGroups(ponte.participantes, (x) => {
      const s = salas.find((a) => a.servidor.id === x.guildId && a.servidor.plataforma === x.plataforma);
      const linha = participantRow(ponte, x, run, base);
      const info = linha.querySelector('.member__info');
      const nome = info.querySelector('strong');
      const topo = flex(
        'nomeParticipante',
        iconeServidor(
          s?.servidor || { nome: x.nomeServidor, id: x.guildId, plataforma: x.plataforma, icone: x.icone },
          36,
          true
        ),
        nome
      );
      info.prepend(topo);
      info.querySelector('.member__meta')?.firstElementChild?.remove();
      return el('ul', { class: 'members' }, linha);
    })
  );
}
window.addEventListener('resize', () => {
  const trilha = document.getElementById('caminho');
  if (trilha) {
    trilha.scrollLeft = trilha.scrollWidth;
    trilha.onscroll?.();
  }
});
function passosDaTela(automatico) {
  const passos = [];
  function passo(alvo, titulo, texto) {
    const opcoes = typeof alvo === 'string' ? view.querySelectorAll(alvo) : [alvo];
    const item = Array.from(opcoes).find(
      (x) =>
        x?.getClientRects().length &&
        !x.closest('[hidden]') &&
        !x.matches('details:not([open]) > :not(summary),details:not([open]) > :not(summary) *') &&
        x.offsetWidth &&
        x.offsetHeight &&
        getComputedStyle(x).visibility === 'visible'
    );
    if (item) passos.push({ alvo: item, titulo, texto });
  }
  function botao(nome, titulo, texto) {
    passo(
      Array.from(view.querySelectorAll('button')).find(
        (b) => b.offsetWidth && (b.innerText.trim() === nome || b.title === nome)
      ),
      titulo,
      texto
    );
  }
  function regras() {
    passo(
      '.escopo',
      'Onde isso vale?',
      page === 'gestao'
        ? 'Estas regras e seus registros abrangem a ponte inteira. Para cuidar de um servidor, volte a Pontes e abra Filtros e logs locais.'
        : page.endsWith('Ponte')
          ? 'Só este servidor nesta ponte. Para mudar as regras de todos, abra Gerenciar ponte se tiver permissão.'
          : 'Só o chat global deste servidor. Para bloquear uma palavra só aqui, use Filtros e depois Nova regra. As pontes não mudam.'
    );
    passo(
      '.linhaFiltro',
      'Escolha o que bloquear',
      'Ative o filtro e arraste a barra entre Mínimo, Médio e Máximo. Abra a seta para escolher as categorias.'
    );
    passo(
      '.nivelFiltro:not([hidden])',
      'Ajuste a intensidade',
      'Palavrões e Links têm níveis independentes. A barra de links nunca ativa imagens, vídeos ou GIFs. Uma regra personalizada ainda pode bloquear esses endereços.'
    );
    passo(
      '.testeFiltro summary',
      'Confira antes de enviar',
      'Teste uma mensagem com as regras desta página. O resultado não fica nos logs.'
    );
    passo(
      '.opcoesFiltro:not([hidden]) .tipoFiltro',
      'Faça exceções',
      'Desmarque uma categoria para liberar, por exemplo, GIFs. Uma regra personalizada ainda pode bloquear a mensagem.'
    );
    botao(
      'Nova regra',
      'Crie sua regra',
      'Separe por vírgulas, com ou sem espaço. “spam, golpe” e “spam,golpe” funcionam igual. A regra vale na entrada e na saída.'
    );
    passo(
      '.destinoAvisos summary',
      'Avisos opcionais',
      'Os bloqueios já aparecem aqui. Abra esta opção só se quiser receber avisos em outro canal.'
    );
    passo(
      '[aria-label="Canal de logs"]',
      'Onde receber os avisos',
      'Escolha um canal e toque em Salvar canal. Você também pode deixar os registros só na dashboard.'
    );
    passo(
      '[aria-label="Filtrar sentido"]',
      'Encontre um bloqueio',
      'Filtre por entrada ou saída e procure a palavra ou o nome da regra.'
    );
    botao('Ver aviso', 'Veja o aviso', 'Confira como o trecho bloqueado aparece no canal escolhido.');
    passo('.gmBox code', 'Ajuste uma regra', 'Use Editar para mudar o padrão ou Excluir para remover a regra.');
  }
  function formato() {
    passo(
      '.ed-grid input.inp',
      'Quem enviou?',
      page === 'gestao' || view.querySelector('[aria-label="Cargo de exemplo"]')
        ? 'Use $nickname para o nome e $role para o cargo mais alto. A badge é opcional na ponte.'
        : 'Mantenha $nickname e $badge no nome do autor. Abra Inserir informação para ver as outras opções.'
    );
    passo(
      '.ed-grid textarea',
      'Monte a mensagem',
      'Use $message onde o texto deve aparecer. Confira a prévia antes de salvar o formato.'
    );
    passo(
      '[aria-label="Cargo de exemplo"]',
      'Veja como fica',
      'Digite um cargo para conferir como ele aparece no nome.'
    );
  }
  function servidores() {
    passo(
      '.searchbar',
      'Ache seu servidor',
      'Digite o nome ou procure na lista. Os servidores ficam separados por plataforma.'
    );
    passo(
      '.servidorItem:not(.convite)',
      'Escolha um servidor',
      'Toque em Abrir para ver o canal conectado e as configurações desse servidor.'
    );
    if (!automatico) {
      passo(
        '.procurarMais',
        'Faltou algum servidor?',
        'Abra a lista e autorize a consulta no Discord ou Fluxer. No Stoat, use Adicionar o Global.'
      );
      passo(
        '.servidorItem.convite',
        'Adicione o Global',
        'Confira o servidor na plataforma e autorize a entrada. Depois, volte e atualize a lista.'
      );
    }
  }
  function gestao() {
    const aba = view.querySelector('.gmAbas .gmTab[aria-pressed=true]');
    passo(
      '.secaoPonte select',
      'Gerenciar ponte',
      'Escolha uma seção. Filtros e Logs aqui abrangem a ponte inteira.'
    );
    passo(
      aba,
      'Você está em ' + (aba?.innerText || 'Pontes'),
      'Escolha uma seção para gerenciar a ponte. Filtros e Logs aqui abrangem todos os servidores participantes.'
    );
    switch (aba?.value) {
      case 'chat':
        botao(
          'Ver mensagem',
          'Confira a origem',
          'Veja a origem e os IDs. Se tiver permissão, você também pode editar, excluir ou banir por aqui.'
        );
        botao('Editar', 'Edite o texto', 'Abra a mensagem, ajuste o texto e salve a edição.');
        botao('Excluir', 'Exclua uma mensagem', 'Confira o texto antes de confirmar a exclusão na ponte.');
        break;
      case 'servidores':
        passo(
          '.gmServidores .gmNome',
          'Conheça os servidores',
          'Os servidores estão separados por plataforma. Cada cartão mostra o canal, o dono e o ID.'
        );
        passo(
          '.gmServidores summary',
          'Veja quem participa',
          'Abra a lista para conferir quem já enviou mensagens por esse servidor.'
        );
        break;
      case 'membros':
        passo(
          '.gmPainel input',
          'Encontre alguém',
          'Busque por nome, ID ou servidor. Confira a plataforma antes de agir.'
        );
        botao(
          'Atribuir cargos',
          'Escolha os cargos',
          'Marque os cargos da pessoa e salve para aplicar as permissões.'
        );
        break;
      case 'cargos':
        botao(
          'Criar cargo',
          'Organize a equipe',
          'Crie um cargo ou selecione um existente para editar. O primeiro da lista tem a maior prioridade.'
        );
        passo(
          '[aria-label="Nome do cargo"]',
          'Dê um nome ao cargo',
          'Escolha um nome fácil de reconhecer. Ele também pode aparecer nas mensagens com $role.'
        );
        passo(
          '.gmCheck',
          'Defina o acesso',
          'Ative só o que a pessoa precisa fazer. Depois toque em Salvar cargo.'
        );
        passo(
          '.gmCargos .gmTab[value=membros][aria-pressed=false]',
          'Escolha os membros',
          'Abra Membros do cargo para incluir ou remover pessoas.'
        );
        passo(
          '[aria-label="Plataforma"]',
          'Confira a plataforma',
          'Escolha a rede da conta. A busca confere o ID ou username nessa plataforma.'
        );
        passo(
          '[aria-label="Username ou ID"]',
          'Adicione alguém',
          'Digite o username ou ID e toque em Adicionar membro. Você também pode escolher alguém na lista abaixo.'
        );
        break;
      case 'filtros':
      case 'logs':
        regras();
        break;
      case 'formato':
        formato();
        break;
    }
    if (['chat', 'membros'].includes(aba?.value)) {
      botao(
        'Banir da ponte',
        'Limite o acesso',
        'O banimento impede a pessoa de enviar mensagens só nesta ponte. Você pode desfazer depois.'
      );
      botao('Desbanir', 'Permita o retorno', 'A pessoa poderá enviar mensagens novamente nesta ponte.');
    }
  }
  switch (page) {
    case 'lista':
    case 'servidores':
      servidores();
      break;
    case 'calls':
      passo('.vozCard', 'Calls ativas', 'Abra uma sala para ver os servidores, os participantes e o volume.');
      passo(
        '.vozTabs',
        'Consulte a sala',
        'Pessoas mostra as conexões. Volume ajusta as vozes e os bots separadamente. Os logs ficam disponíveis para xMqR e Mubi.'
      );
      passo(
        '.vozServidor',
        'Desconectar',
        'Confira o servidor e a pessoa antes de confirmar. A ação fica registrada.'
      );
      break;
    case 'permissoes':
      passo(
        '.acessosGlobal',
        'Permissões do Global',
        'Confira os acessos do servidor e dos canais conectados. Cada permissão mostra qual recurso depende dela.'
      );
      passo(
        '.dpane__h button',
        'Verificar novamente',
        'Depois de ajustar o cargo do Global ou as permissões do canal na plataforma, atualize a lista aqui.'
      );
      break;
    case 'home':
      passo(
        '.hero',
        'Seu chat global',
        'Confira o canal e o status da conexão. Aqui você pode conectar, pausar ou retomar o chat.'
      );
      passo(
        '.linkrow',
        'Ajuste o chat',
        'Toque em Chat global para escolher o canal. Depois de mudar algo, toque em Salvar.'
      );
      if (!automatico)
        passo(
          '.extra summary',
          'Acompanhe o servidor',
          'Abra os dados de atividade para consultar o histórico e as estatísticas disponíveis.'
        );
      passo(
        document.querySelector('#topo .who'),
        'Seu perfil',
        'Toque na foto para acessar Conta e Perfil. Em Configurações, você pode ocultar a barra de navegação.'
      );
      break;
    case 'conexao':
      passo(
        'select',
        'Escolha o canal',
        'É aqui que as mensagens do chat global chegam. Escolha um canal e salve.'
      );
      passo(
        '.row',
        'Pause sem desconectar',
        'Desative Chat ativo para interromper o envio e o recebimento. Ative de novo para voltar.'
      );
      passo(
        '.row + .row',
        'Controle a identificação',
        'Escolha se as outras comunidades podem ver o nome deste servidor.'
      );
      passo(
        '.extra summary',
        'Desconecte o servidor',
        'Abra esta opção se quiser encerrar a conexão com o chat global.'
      );
      break;
    case 'pontes':
      passo(
        '.dpane__h button',
        'Crie ou entre em uma ponte',
        'Uma ponte liga canais de servidores diferentes. Abra Nova ponte para criar uma ou entrar com um código.'
      );
      passo(
        '[aria-label="Canal da nova ponte"]',
        'Escolha um canal livre',
        'Dê um nome à ponte, selecione um canal e toque em Criar ponte.'
      );
      passo(
        '[aria-label="Código da ponte"]',
        'Entre com um convite',
        'Cole o código recebido e escolha o canal que vai participar.'
      );
      passo(
        '.locais summary',
        'Só neste servidor',
        'Abra para filtrar mensagens ou ver bloqueios só deste servidor na ponte. O chat global tem suas próprias regras.'
      );
      passo(
        '.maisPonte summary',
        'Opções da ponte',
        'Veja o código e os servidores participantes. Outras opções dependem do seu acesso.'
      );
      botao(
        'Filtros locais',
        'Ajuste só este servidor',
        'Filtros locais e Logs locais abrem direto na ponte escolhida. As outras comunidades mantêm as próprias configurações.'
      );
      botao(
        'Gerenciar ponte',
        'Cuide da sua ponte',
        'Os filtros e logs em Gerenciar ponte abrangem todos os servidores da ponte.'
      );
      passo(
        '.participantes summary',
        'Encontre o código',
        'Abra para copiar o código e ver os servidores conectados por plataforma.'
      );
      passo(
        '.editor summary',
        'Personalize as mensagens',
        'Ajuste o nome e o texto do webhook. Use $role para mostrar o cargo da ponte.'
      );
      break;
    case 'gestao':
      gestao();
      break;
    case 'filtros':
    case 'registros':
    case 'logsPonte':
    case 'filtrosPonte':
      regras();
      botao(
        'Ver logs',
        'Confira os bloqueios',
        'Abra os registros desta conexão e escolha o canal para os avisos.'
      );
      break;
    case 'logs':
      passo('.tl li', 'Registro de auditoria', 'Confira quem alterou cada configuração, o horário e o que mudou.');
      passo(
        'h2',
        'Procurando mensagens bloqueadas?',
        'Abra Logs do chat no menu para encontrar as mensagens e os trechos bloqueados.'
      );
      break;
    case 'mensagens':
      passo(
        '.seg',
        'Escolha o formato',
        'Embed mostra a mensagem em um cartão. Webhook usa o nome e o avatar de quem enviou.'
      );
      passo(
        '.row',
        'Informações recebidas',
        'No modo webhook, escolha se quer ver as informações de outros servidores.'
      );
      passo(
        '.extra summary',
        'O que os outros veem',
        'Escolha se o nome do servidor e o link do perfil vão acompanhar suas mensagens.'
      );
      passo(
        '.editor summary',
        'Personalize o webhook',
        'Abra o editor, escolha um destino e confira o resultado antes de salvar.'
      );
      formato();
      break;
    case 'conta':
      passo('.pessoa', 'Sua conta principal', 'Aqui aparece a conta usada para entrar na dashboard.');
      passo(
        '.acoes button',
        'Vincule outra plataforma',
        'Vincule outra conta para acessar os servidores dela e compartilhar as badges.'
      );
      botao(
        'Desvincular',
        'Separe as contas',
        'Confira a plataforma da conta antes de confirmar que quer desvincular.'
      );
      break;
    case 'perfil':
      passo(
        '.faixa',
        'Organize as badges',
        'Arraste as badges da mesma cor para mudar a ordem. Toque em uma para destacar ou tirar o destaque.'
      );
      passo(
        '.badgeActions button',
        'Salve a ordem',
        'A prévia muda na hora. Toque em Salvar badges para guardar as alterações.'
      );
      passo(
        '.redesPerfil',
        'Compare os perfis',
        'Troque de plataforma para conferir foto, nome e estatísticas de cada conta vinculada.'
      );
      passo('.ampliarPerfil', 'Veja o cartão maior', 'Amplie para conferir os detalhes do g.perfil.');
      break;
    case 'cores':
      passo('.seg', 'Escolha o destino', 'Selecione servidor ou usuário e indique a plataforma certa.');
      passo(
        'input[placeholder^="Cole"]',
        'Confira o ID',
        'Cole o ID e confira os dados da conta ou do servidor antes de alterar a cor.'
      );
      passo(
        '.ed-matiz',
        'Ajuste a cor',
        'Arraste para mudar o tom. Use o seletor acima ou digite o valor exato da cor.'
      );
      botao('Salvar cor', 'Aplique a nova cor', 'Confira a prévia antes de salvar.');
      break;
    case 'anuncios':
      passo('select', 'Para onde vai?', 'Escolha o chat global ou as pontes e confira o alcance do anúncio.');
      passo(
        view.querySelectorAll('select')[1],
        'Escolha a apresentação',
        'Defina como o anúncio vai aparecer nos canais.'
      );
      passo('textarea', 'Escreva o aviso', 'Digite o conteúdo e confira a prévia nas três plataformas.');
      botao('Enviar anúncio', 'Revise antes de enviar', 'Confira o destino e o texto.');
      break;
    case 'badges':
      botao('Criar badge', 'Crie uma badge', 'Escolha o nome, a imagem e os emojis que vão representar a badge.');
      passo(
        'input[placeholder^="Cole"]',
        'Encontre um usuário',
        'Selecione a plataforma, cole o ID e busque a pessoa para gerenciar as badges dela.'
      );
      passo(
        '.badge-editar',
        'Ajuste o catálogo',
        'Abra a badge que quer alterar e confira a arte antes de salvar.'
      );
      passo('.editor summary', 'Logos das plataformas', 'Configure os emojis que identificam cada plataforma.');
      break;
    case 'chat':
      passo('.acoes .btn', 'Acompanhe o chat', 'Pause as atualizações para ler com calma e retome quando quiser.');
      passo(
        'input[placeholder^="Buscar"]',
        'Filtre a conversa',
        'Procure por nome, servidor ou trecho da mensagem.'
      );
      botao(
        'Ver mensagem',
        'Confira os detalhes',
        'Veja a mensagem e os dados do autor e do servidor antes de moderar.'
      );
      botao(
        'Editar cópias',
        'Modere com cuidado',
        'Você pode editar as cópias. Confira a mensagem e o autor antes de excluir ou banir.'
      );
      break;
    case 'filtro':
      passo(
        'input',
        'Escolha a palavra',
        'Digite a palavra que a equipe quer bloquear ou liberar no chat global.'
      );
      passo('select', 'Defina a ação', 'Escolha Bloquear ou Liberar e toque em Adicionar.');
      passo('.chip', 'Revise as listas', 'Use o botão ao lado de uma palavra para retirar a regra.');
      break;
    case 'bloqueios':
      passo('select', 'Quem será bloqueado?', 'Escolha usuário ou servidor e confira o ID antes de continuar.');
      passo(
        'input[placeholder^="Motivo"]',
        'Registre o motivo',
        'Explique o que aconteceu para a equipe entender o bloqueio.'
      );
      botao(
        'Desbloquear',
        'Desfaça um bloqueio',
        'Confira os dados da pessoa ou servidor na lista e confirme o desbloqueio.'
      );
      break;
    case 'posts':
      passo(
        'input[placeholder^="Título"]',
        'Apresente a novidade',
        'Escreva um título curto e um resumo do que mudou.'
      );
      passo('select', 'Organize o post', 'Selecione a categoria e confira a data da atualização.');
      passo(
        '.upd-area:not(.upd-area--short)',
        'Escreva o conteúdo',
        'Use Markdown para organizar o texto e inclua uma imagem se quiser.'
      );
      passo('.row', 'Publique quando estiver pronto', 'Desative Publicado para guardar o texto como rascunho.');
      break;
  }
  passo(
    document.querySelector('#save:not([hidden]) #saveb'),
    'Guarde suas mudanças',
    'Salve para aplicar as alterações ou descarte para voltar à configuração anterior.'
  );
  if (!passos.length)
    passo(
      view.querySelector('h1,h2,h3') || document.querySelector('#caminho .trecho:last-child'),
      'Navegue pela dashboard',
      'Abra o menu lateral para mudar de página.'
    );
  return passos;
}
let guiaId;
function prepararGuia() {
  guiaId = 'global.guia.v2.' + Session.user.id;

  try {
    tutorial = localStorage.getItem(guiaId) || 'lista';
  } catch {}
}
let tutorial = 'lista';
function lembrar(etapa) {
  tutorial = etapa;
  try {
    localStorage.setItem(guiaId, etapa);
  } catch {}
}
function iniciarGuia(automatico) {
  if (document.querySelector('dialog[open]')) return;
  const lista = page === 'lista' && automatico;
  const etapas = passosDaTela(automatico);
  if (!etapas.length) return;
  let i = 0,
    alvo;
  const guia = el('dialog', { class: 'guia', 'aria-labelledby': 'guiaTitulo', 'aria-describedby': 'guiaTexto' });
  const lente = flex('lente');
  const aviso = flex('avisoGuia');
  guia.append(lente, aviso);
  document.body.append(guia);
  const yOrigem = scrollY;
  function sair(pular) {
    if (automatico || tutorial === page) lembrar(pular || !lista ? 'fim' : 'home');
    window.removeEventListener('resize', posicionar);
    guia.close();
    guia.remove();
    document.body.classList.remove('guiando');
    window.scrollTo(0, yOrigem);
  }
  function posicionar() {
    if (!guia.open) return;
    const w = innerWidth,
      h = innerHeight;
    if (!alvo.isConnected) return sair(true);
    const r = alvo.getBoundingClientRect();
    const escala = Math.min(r.width < 185 ? 1.12 : 1.05, (w - 24) / (Math.min(r.width, w - 42) + 14));
    const base = Math.min(r.width + 14, (w - 24) / escala);
    lente.style.width = base + 'px';
    lente.style.setProperty('--zoom', escala);
    lente.style.maxHeight = Math.max(35, Math.min(h * 0.42, h - 208) / escala) + 'px';
    const largura = base * escala,
      alto = lente.offsetHeight * escala;
    aviso.style.maxHeight = Math.max(64, h - alto - 40) + 'px';
    const altura = aviso.offsetHeight;
    const cx = r.x + r.width / 2,
      cy = r.y + r.height / 2;
    const x = Math.max(12, Math.min(w - largura - 12, cx - largura / 2));
    const acima = cy > h / 2;
    const inicio = Math.max(10, Math.min(h - alto - altura - 24, cy - alto / 2 - (acima ? altura + 14 : 0)));
    const y = acima ? inicio + altura + 14 : inicio;
    const top = acima ? inicio : inicio + alto + 14;
    Object.assign(lente.style, { left: x + 'px', top: y + 'px' });
    Object.assign(aviso.style, {
      left: Math.max(12, Math.min(w - aviso.offsetWidth - 12, cx - aviso.offsetWidth / 2)) + 'px',
      top: top + 'px'
    });
  }
  function mostrar() {
    const { alvo: atual, titulo, texto } = etapas[i];
    alvo = atual;
    if (!alvo) return sair(true);
    const copia = alvo.cloneNode(true);
    copia.querySelectorAll('input').forEach((x, j) => {
      x.checked = alvo.querySelectorAll('input')[j].checked;
    });
    copia.inert = true;
    copia.removeAttribute('id');
    copia.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    if (alvo.matches('select')) copia.selectedIndex = alvo.selectedIndex;
    if (alvo.matches('textarea,input')) copia.value = alvo.value;
    mount(lente, copia);
    lente.scrollTop = aviso.scrollTop = 0;
    const fim = i === etapas.length - 1;
    const avancar = acao(
      fim ? (lista ? 'Escolher servidor' : 'Entendi') : 'Próximo',
      () => {
        if (fim) sair(false);
        else {
          i++;
          mostrar();
        }
      },
      'fill'
    );
    mount(
      aviso,
      flex(
        'between',
        el('small', {}, i + 1 + ' de ' + etapas.length),
        btn('skip', 'Pular tutorial', () => sair(true), 'Pular')
      ),
      el('h2', { id: 'guiaTitulo' }, titulo),
      el('p', { id: 'guiaTexto' }, texto),
      flex(
        'between',
        i
          ? btn(
              'skip',
              'Voltar',
              () => {
                i--;
                mostrar();
              },
              'Voltar'
            )
          : el('span'),
        avancar
      )
    );
    posicionar();
    avancar.focus({ preventScroll: true });
  }
  guia.oncancel = (e) => {
    e.preventDefault();
    sair(true);
  };
  document.body.classList.add('guiando');
  guia.showModal();
  mostrar();
  window.addEventListener('resize', posicionar);
}
document.addEventListener('pointerdown', (e) => {
  const botao = e.target.closest('.btn,.navitem,.servidorItem,.linkrow,.choose,.seg button');
  if (!botao || botao.disabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = botao.getBoundingClientRect(),
    t = Math.max(r.width, r.height) * 2;
  const onda = el('span', { class: 'onda' });
  Object.assign(onda.style, {
    width: t + 'px',
    height: t + 'px',
    left: e.clientX - r.left - t / 2 + 'px',
    top: e.clientY - r.top - t / 2 + 'px'
  });
  botao.append(onda);
  onda.onanimationend = () => onda.remove();
});

if (matchMedia('(prefers-color-scheme: dark)').matches) document.body.classList.add('night');
