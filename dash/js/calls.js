async function paginaCalls(v, t) {
  let selecionada = null,
    aba = 'pessoas',
    ocupado = false;
  const lista = flex('stack');
  const nome = (c) => (c.codigo === 'GLOBAL' ? 'Call Global' : 'Privada · ' + c.codigo);
  async function atualizar() {
    if (!isCurrent(t) || ocupado) return;
    ocupado = true;
    try {
      const { salas } = await apiRequest('/dash/calls');
      if (!isCurrent(t)) return;
      const c = salas.find((x) => x.codigo === selecionada);
      if (!c) {
        selecionada = null;
        mount(
          lista,
          ...salas.map((x) =>
            card(
              nome(x),
              x.status +
                ' · ' +
                x.duracao +
                ' · Servidores ' +
                x.servidores.length +
                ' · Participantes ' +
                x.servidores.reduce((n, s) => n + s.participantes.length, 0),
              acao('Abrir painel', () => {
                selecionada = x.codigo;
                aba = 'pessoas';
                atualizar();
              })
            )
          )
        );
        if (!salas.length)
          mount(
            lista,
            emptyState('ri-voiceprint-line', 'Nenhuma call ativa', 'Use g.call entrar global em um canal de voz.')
          );
        return;
      }
      const agir = async (acao, dados) => {
        try {
          await apiRequest('/dash/calls/' + c.codigo, {
            method: 'POST',
            body: { inicio: c.inicio, acao, ...dados }
          });
          toast('Alteração aplicada');
          atualizar();
        } catch (e) {
          toast(e.message, 'error');
        }
      };
      const ajustar = (tipo, titulo) => {
        const campo = el('input', { class: 'inp', type: 'number', min: 1, max: 100, value: c[tipo] });
        modal(
          titulo,
          campo,
          acao(
            'Aplicar',
            () => {
              if (campo.reportValidity()) {
                pop.close();
                agir(tipo, { valor: campo.valueAsNumber });
              }
            },
            'fill'
          )
        );
      };
      const topo = card(
        nome(c),
        'As ações de moderação são anunciadas na call.',
        flex(
          'acoes',
          acao('Voltar', () => {
            selecionada = null;
            atualizar();
          }),
          acao('Voz · ' + c.volume + '%', () => ajustar('volume', 'Volume da voz')),
          acao('Bots · ' + c.musica + '%', () => ajustar('musica', 'Volume dos bots')),
          Session.user.administrador &&
            acao(aba === 'logs' ? 'Participantes' : 'Logs', () => {
              aba = aba === 'logs' ? 'pessoas' : 'logs';
              atualizar();
            })
        )
      );
      if (aba === 'logs') {
        const { logs } = await apiRequest('/dash/calls/' + c.codigo + '/logs');
        if (isCurrent(t))
          mount(
            lista,
            topo,
            card(
              'Atividade',
              'Últimos eventos desta call',
              ...logs.map((l) => flex('entry', formatDate(l.em) + ' · ' + l.origem + ' · ' + l.texto))
            )
          );
      } else
        mount(
          lista,
          topo,
          ...c.servidores.map((s) =>
            card(
              s.nome,
              PLATFORM_LABEL[s.plataforma],
              ...s.participantes.map((p) =>
                flex(
                  'linha',
                  pic(p.avatarUrl, 34),
                  el('strong', {}, p.nome),
                  p.bot && badge('Bot'),
                  p.falando && badge('Falando'),
                  !p.bot &&
                    s.plataforma !== 'stoat' &&
                    acao('Desconectar', () => {
                      if (confirmDialog('Desconectar ' + p.nome + '?'))
                        agir('desconectar', { chave: s.chave, id: p.id });
                    })
                )
              ),
              acao(
                'Desconectar servidor',
                () => {
                  if (confirmDialog('Desconectar ' + s.nome + '?')) agir('remover', { chave: s.chave });
                },
                'danger'
              )
            )
          )
        );
    } catch (e) {
      if (isCurrent(t)) toast(e.message, 'error');
    } finally {
      ocupado = false;
    }
  }
  async function historico() {
    try {
      const { logs } = await apiRequest('/dash/calls/historico');
      if (isCurrent(t))
        modal(
          'Atividade dos últimos 7 dias',
          ...logs.map((l) =>
            flex('entry', formatDate(l.em) + ' · ' + l.sala.split('/')[0] + ' · ' + l.origem + ' · ' + l.texto)
          ),
          !logs.length && flex('muted', 'Sem registros recentes.')
        );
    } catch (e) {
      toast(e.message, 'error');
    }
  }
  mount(
    v,
    pageHead(
      'Calls',
      'Servidores e participantes conectados agora.',
      flex('acoes', Session.user.administrador && acao('Histórico', historico), acao('Atualizar', atualizar))
    ),
    lista
  );
  await atualizar();
  const timer = setInterval(() => {
    if (!isCurrent(t)) clearInterval(timer);
    else if (!document.hidden && !pop.open && !lista.contains(document.activeElement)) atualizar();
  }, 5000);
}
