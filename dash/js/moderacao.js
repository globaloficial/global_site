const moderacao = (() => {
  const caixa = (...itens) => flex('gm', ...itens);
  const linha = (...itens) => flex('gmLinha', ...itens);
  const nota = (t) => el('small', { class: 'muted' }, t);
  const titulo = (t) => el('h3', {}, t);
  const campo = (nome, valor = '', limite = 120) =>
    el('input', { class: 'inp', 'aria-label': nome, placeholder: nome, value: valor, maxlength: limite });
  const label = (t, x) => el('label', { class: 'gmLabel' }, t, x);
  function escolha(nome, lista, valor) {
    const node = el(
      'select',
      { class: 'sel', 'aria-label': nome },
      lista.map(([v, t]) => el('option', { value: v }, t))
    );
    if (valor != null) node.value = valor;
    return node;
  }
  const op = (nome, fn, forte = false) => acao(nome, fn, forte ? 'fill' : 'line');
  function confirmar(t, corpo, fn) {
    modal(
      t,
      el('p', {}, corpo),
      linha(
        op('Cancelar', () => pop.close()),
        op(
          'Confirmar',
          () => {
            pop.close();
            fn();
          },
          true
        )
      )
    );
  }
  function abas(opcoes, primeira, abrir) {
    const barra = flex('gmAbas'),
      conteudo = caixa();
    const seletor = opcoes.length > 3 ? escolha('Seção da ponte', opcoes, primeira) : null;
    if (seletor) seletor.onchange = () => trocar(seletor.value);
    function trocar(k) {
      if (seletor) seletor.value = k;
      for (const b of barra.children) b.setAttribute('aria-pressed', String(b.value === k));
      mount(conteudo, abrir(k));
    }
    for (const [k, t] of opcoes) {
      const b = btn('gmTab', t, () => trocar(k), t);
      b.value = k;
      barra.append(b);
    }
    trocar(primeira);
    return caixa(seletor && flex('secaoPonte', label('Gerenciar ponte', seletor)), barra, conteudo);
  }
  const listaRedes = Object.entries(PLATFORM_LABEL);
  const niveis = ['Mínimo', 'Médio', 'Máximo'];
  const familias = {
    palavras: {
      nome: 'Palavrões',
      tipos: { palavrao: 'Palavrões', ofensa: 'Insultos explícitos', adulto: 'Conteúdo adulto' },
      padrao: ['palavrao', 'ofensa'],
      dicas: [
        'Só termos extremos.',
        'Inclui outros termos de baixo calão.',
        'Também detecta letras repetidas e trocas por números.'
      ]
    },
    links: {
      nome: 'Links',
      tipos: {
        convite: 'Convites de servidores',
        curto: 'Links encurtados',
        site: 'Sites em geral',
        gif: 'GIFs',
        imagem: 'Imagens',
        video: 'Vídeos'
      },
      padrao: ['convite', 'curto'],
      dicas: ['Bloqueia convites.', 'Bloqueia convites e links encurtados.', 'Inclui sites em geral.']
    }
  };

  function baseModeracao() {
    const s = state.server.servidor;
    return '/dash/servidores/' + s.plataforma + '/' + s.id + '/moderacao/';
  }
  async function carregar(p, logs, comum = false) {
    const url =
      baseModeracao() + (p ? (comum ? 'ponte/' : 'local/') + p.codigo : 'global') + (logs ? '?logs=1' : '');
    return { ...(await apiRequest(url)), url, fila: Promise.resolve() };
  }
  function auditar(d) {
    queueMicrotask(() => {
      const body = structuredClone(d.logs ? { canal: d.canal } : { grupos: d.grupos, regras: d.regras });
      d.fila = d.fila
        .then(async () => {
          if (d.falha) return;
          const r = await apiRequest(d.url, { method: 'PATCH', body: { ...body, versao: d.versao } });
          d.versao = r.versao;
          state.expira = 0;
          toast('Alterações salvas');
        })
        .catch((e) => {
          d.falha = true;
          toast(e.message, 'error');
          renderRoute();
        });
    });
  }
  function categorias(d, permitido) {
    const area = caixa();
    for (const [id, f] of Object.entries(familias)) {
      const g = d.grupos[id];
      const opcoes = flex('opcoesFiltro'),
        resumo = nota('');
      const revelar = btn(
        'abrirFiltro',
        'Opções de ' + f.nome,
        () => abrir(opcoes.hidden),
        icon('arrow-down-s-line')
      );
      function abrir(on) {
        opcoes.hidden = !on;
        revelar.setAttribute('aria-expanded', String(on));
      }
      const principal = switchRow({
        title: f.nome,
        description: '',
        checked: g.ativo,
        onChange: (on) => {
          if (!permitido()) return;
          auditar(d, f.nome, g.ativo, on);
          g.ativo = on;

          revelar.hidden = !on;
          abrir(on);
          atualizar();
        }
      });
      principal.querySelector('small').replaceWith(resumo);
      const barra = el('input', {
        type: 'range',
        min: 0,
        max: 2,
        step: 1,
        value: g.nivel,
        'aria-label': 'Nível de ' + f.nome
      });
      const marcas = flex('marcasNivel', ...niveis.map((n) => el('span', {}, n)));
      const dica = nota(''),
        painel = flex('nivelFiltro', barra, marcas, dica);
      const controles = new Map();
      const presets = ['convite', 'curto', 'site'];
      function atualizar() {
        painel.hidden = revelar.hidden = !g.ativo;
        resumo.textContent = !g.ativo
          ? 'Desativado'
          : !g.itens.length
            ? 'Nenhum bloqueio'
            : g.itens.length + (g.itens.length === 1 ? ' categoria ativa' : ' categorias ativas');
        barra.setAttribute('aria-valuetext', niveis[g.nivel]);
        barra.style.setProperty('--pos', g.nivel * 50 + '%');
        [...marcas.children].forEach((m, i) => m.classList.toggle('escolhido', i === g.nivel));
        for (const [k, input] of controles) input.checked = g.itens.includes(k);
        const manual = id === 'links' && presets.some((k, i) => g.itens.includes(k) !== i <= g.nivel);
        dica.textContent = !g.itens.length
          ? 'Abra as opções e marque o que deseja bloquear.'
          : manual
            ? 'Seleção personalizada. Arraste para reaplicar um nível.'
            : f.dicas[g.nivel];
        if (id === 'links' && g.itens.length) {
          const midias = ['imagem', 'gif', 'video'].filter((k) => g.itens.includes(k));
          dica.textContent += midias.length
            ? ' Também bloqueia ' + midias.map((k) => f.tipos[k].toLowerCase()).join(', ') + '.'
            : ' Imagens, GIFs e vídeos livres.';
        }
      }
      let anterior = g.nivel;
      barra.oninput = () => {
        if (!permitido() || !g.ativo) return;
        g.nivel = Number(barra.value);
        if (id === 'links')
          g.itens = [...presets.slice(0, g.nivel + 1), ...g.itens.filter((k) => !presets.includes(k))];
        atualizar();
      };
      barra.onchange = () => {
        if (anterior !== g.nivel || id === 'links')
          auditar(d, 'Nível de ' + f.nome, niveis[anterior], niveis[g.nivel]);
        anterior = g.nivel;
      };
      opcoes.append(
        nota(
          id === 'links'
            ? 'Marque o que bloquear. A barra altera só convites, encurtadores e sites. Mídias são escolhidas à parte.'
            : 'O nível vale só para as categorias marcadas.'
        )
      );
      for (const [chave, nome] of Object.entries(f.tipos)) {
        const opcao = marcarFiltro(nome, g.itens.includes(chave), (on) => {
          if (!permitido() || !g.ativo) return;
          if (on) g.itens.push(chave);
          else g.itens = g.itens.filter((x) => x !== chave);
          auditar(d, nome, on ? 'permitido' : 'bloqueado', on ? 'bloqueado' : 'permitido');
          atualizar();
        });
        controles.set(chave, opcao.querySelector('input'));
        opcoes.append(opcao);
      }
      abrir(false);
      atualizar();
      area.append(flex('grupoFiltro', flex('linhaFiltro', principal, revelar), painel, opcoes));
    }
    return area;
  }
  function marcarFiltro(nome, checked, mudar) {
    const input = el('input', { type: 'checkbox', checked, onchange: () => mudar(input.checked) });
    return el('label', { class: 'tipoFiltro' }, input, nome);
  }
  const executar = ({ data }) => {
    try {
      const { regras, texto, grupos } = data;
      const achados = [];
      const guardar = (nome, m, inicio = 0) => {
        if (m[0].length && achados.length < 80) achados.push({ nome, trecho: m[0], pos: inicio + m.index });
      };
      const nivel = data.nivel ?? 1;
      const termos = {
        palavrao: [
          ['caralho', 'porra', 'puta', 'putas', 'foder', 'foda', 'fodas', 'fodido', 'fodida', 'buceta', 'boceta'],
          [
            'merda',
            'cacete',
            'bosta',
            'cu',
            'fudeu',
            'fuder',
            'fudido',
            'fudida',
            'fodeu',
            'putaria',
            'pqp',
            'vtnc',
            'vsf'
          ]
        ],
        ofensa: [
          [
            'filho da puta',
            'filha da puta',
            'vai tomar no cu',
            'vai se foder',
            'arrombado',
            'arrombada',
            'desgraçado',
            'desgraçada'
          ],
          ['fdp', 'filho de uma puta', 'filha de uma puta', 'babaca', 'imbecil', 'escroto', 'escrota']
        ],
        adulto: [
          ['pornografia', 'pornô', 'porno', 'hentai'],
          ['pornográfico', 'pornográfica', 'nudes', 'nsfw']
        ]
      };
      const links = [];
      const padrao =
        /(?:https?:\/\/|www\.)[^\s<>"']+|(?<![\p{L}\p{N}_@.-])(?:[\p{L}\d-]+\.)+(?:com|org|net|io|gg|app|br|pt|me|co|ly|be|dev|site|xyz|chat|tv|to|gd|link|info|edu|gov|us|eu|ai|live|cc|club|tech|online|shop|store|cloud|fun|sh|page|top|is|social|media|click|space|network|world|video|games|wiki|bio|gy)(?![\p{L}\p{N}_-])(?:[/?#][^\s<>"']*)?/giu;
      for (const m of texto.matchAll(padrao)) {
        m[0] = m[0].replace(/[.,;!?)\]}*]+$/, '');
        let url;
        try {
          url = new URL(/^https?:\/\//i.test(m[0]) ? m[0] : 'https://' + m[0]);
        } catch {
          continue;
        }
        const host = url.hostname.toLowerCase().replace(/\.$/, ''),
          caminho = url.pathname.toLowerCase();
        const dominio = (...lista) => lista.some((d) => host === d || host.endsWith('.' + d));
        const formato = (url.searchParams.get('format') || url.searchParams.get('fm') || '').toLowerCase();
        let tipo = 'site';
        if (
          dominio('discord.gg', 'fluxer.gg', 'rvlt.gg', 'stoat.gg') ||
          (dominio(
            'discord.com',
            'discordapp.com',
            'fluxer.com',
            'fluxer.app',
            'stoat.chat',
            'stoatapp.com',
            'revolt.chat'
          ) &&
            /^\/(invite|i|join)\//.test(caminho))
        )
          tipo = 'convite';
        else if (dominio('bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'cutt.ly', 'rb.gy', 'ow.ly', 'buff.ly'))
          tipo = 'curto';
        else if (dominio('tenor.com', 'giphy.com', 'giphy.co', 'gph.is') || /\.gifv?$/.test(caminho)) tipo = 'gif';
        else if (/\.(png|jpe?g|jfif|avif|webp|bmp|svg|heic|tiff?|apng|jxl)$/.test(caminho)) tipo = 'imagem';
        else if (
          dominio('youtu.be', 'youtube.com', 'tiktok.com', 'vimeo.com') ||
          /\.(mp4|webm|mov|mkv|m4v)$/.test(caminho)
        )
          tipo = 'video';
        else if (formato === 'gif') tipo = 'gif';
        else if (
          /^(png|jpe?g|webp|avif)$/.test(formato) ||
          dominio('i.imgur.com', 'images.unsplash.com', 'i.redd.it') ||
          (dominio('pbs.twimg.com') && caminho.startsWith('/media/'))
        )
          tipo = 'imagem';
        links.push(m);
        if (grupos?.links[tipo]) guardar(grupos.links[tipo], m);
      }
      const normalizar = (t) => {
        let v = t.toLowerCase().normalize('NFC');
        if (nivel === 2)
          v = v
            .replace(/[013457]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' })[c])
            .replace(/([a-záéíóúãõç])\1+/gu, '$1');
        return v;
      };
      const tokens = [...texto.matchAll(/[\p{L}\p{M}\p{N}_]+/gu)].filter(
        (t) => !links.some((l) => t.index >= l.index && t.index < l.index + l[0].length)
      );
      for (const [chave, nome] of Object.entries(grupos?.palavras || {})) {
        const lista = termos[chave]
          .slice(0, nivel + 1)
          .flat()
          .map((t) => normalizar(t).split(' '));
        for (const [i, t] of tokens.entries()) {
          const palavra = normalizar(t[0]);
          for (const frase of lista) {
            if (frase[0] !== palavra) continue;
            const fim = tokens[i + frase.length - 1];
            if (!fim || !frase.every((v, j) => normalizar(tokens[i + j][0]) === v)) continue;
            const trecho = texto.slice(t.index, fim.index + fim[0].length);
            if (frase.length > 1 && !/^[\p{L}\p{M}\p{N}\s]+$/u.test(trecho)) continue;
            guardar(nome, { 0: trecho, index: t.index });
            break;
          }
        }
      }
      for (const r of regras) {
        const re = new RegExp(r.regex, 'giu');
        if (re.test('')) {
          postMessage({ erro: 'Use uma expressão que não corresponda a texto vazio.' });
          return;
        }
        re.lastIndex = 0;
        if (r.tipo === 'link') {
          for (const link of links) for (const m of link[0].matchAll(re)) guardar(r.nome, m, link.index);
        } else for (const m of texto.matchAll(re)) guardar(r.nome, m);
      }
      postMessage({ achados: achados.sort((a, b) => a.pos - b.pos || b.trecho.length - a.trecho.length) });
    } catch {
      postMessage({ erro: 'Regex inválida. Confira os parênteses e colchetes.' });
    }
  };
  function verificar(texto, regras, d) {
    const grupos = {};
    for (const [id, g] of Object.entries(d?.grupos || {})) {
      grupos[id] = Object.fromEntries(g.ativo ? g.itens.map((k) => [k, familias[id].tipos[k]]) : []);
    }
    if (!regras.length && !Object.values(grupos).some((x) => Object.keys(x).length)) return Promise.resolve([]);
    return new Promise((ok, erro) => {
      const url = URL.createObjectURL(new Blob(['onmessage=' + executar.toString()], { type: 'text/javascript' }));
      let w;
      try {
        w = new Worker(url);
      } catch {
        URL.revokeObjectURL(url);
        erro(Error('Abra o arquivo em um navegador compatível com Web Workers.'));
        return;
      }
      function fim({ achados, erro: motivo }) {
        clearTimeout(timer);
        w.terminate();
        URL.revokeObjectURL(url);
        if (motivo) erro(Error(motivo));
        else ok(achados);
      }
      const timer = setTimeout(
        () => fim({ erro: 'O processamento demorou demais. Simplifique a expressão.' }),
        800
      );
      w.onerror = () => fim({ erro: 'Falha ao testar a regra.' });
      w.onmessage = (e) => fim(e.data);
      w.postMessage({ regras, texto, grupos, nivel: d?.grupos.palavras.nivel });
    });
  }
  function marcarTexto(l) {
    const p = el('p', { class: 'textoFiltrado' });
    let pos = 0;
    for (const a of l.achados) {
      if (a.pos < pos) continue;
      p.append(l.texto.slice(pos, a.pos), el('mark', {}, a.trecho));
      pos = a.pos + a.trecho.length;
    }
    p.append(l.texto.slice(pos));
    return p;
  }
  const unicos = (l, campo) => [...new Set(l.achados.map((x) => x[campo]))].join(' · ');
  const nomeCanal = (id) =>
    id ? '#' + (state.server.canais.find((c) => c.id === id)?.nome || id) : 'Só na dashboard';
  function cartaoLog(l, webhook = false) {
    const hora = new Date(l.em).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    return flex(
      'eventoFiltro' + (webhook ? ' webhookFiltro' : ''),
      webhook && linha(pic(assets.earth, 28), el('strong', {}, 'Global'), nota('Canal · ' + nomeCanal(l.canal))),
      flex(
        'cabecalhoFiltro',
        el('b', {}, l.sentido === 'entrada' ? 'Entrada bloqueada' : 'Saída bloqueada'),
        nota(hora)
      ),
      marcarTexto(l),
      el('strong', { class: 'motivoFiltro' }, unicos(l, 'nome')),
      nota(l.origem),
      webhook && nota(l.conexao),
      webhook && nota('Trechos bloqueados · ' + unicos(l, 'trecho')),
      !webhook && l.canal && op('Ver aviso', () => modal('Prévia do aviso', cartaoLog(l, true)))
    );
  }
  function registros(d, permitido = () => true) {
    const area = caixa(),
      lista = caixa();
    const canal = escolha(
      'Canal de logs',
      [['', 'Só na dashboard'], ...state.server.canais.map((c) => [c.id, '#' + c.nome])],
      d.canal
    );
    const salvar = op('Salvar canal', () => {
      if (!permitido()) return;
      if (d.canal !== canal.value) auditar(d, 'Canal de logs', nomeCanal(d.canal), nomeCanal(canal.value));
      d.canal = canal.value;
      salvar.disabled = true;
    });
    salvar.disabled = true;
    canal.onchange = () => (salvar.disabled = d.canal === canal.value);
    const busca = campo('Buscar palavra ou regra'),
      sentido = escolha('Filtrar sentido', [
        ['', 'Todos'],
        ['entrada', 'Entrada'],
        ['saida', 'Saída']
      ]);
    let limite = 8;
    function render() {
      const termo = busca.value.toLowerCase().trim();
      const filtrados = d.logs.filter(
        (l) =>
          (!sentido.value || l.sentido === sentido.value) &&
          [l.texto, l.origem, unicos(l, 'nome')].join(' ').toLowerCase().includes(termo)
      );
      mount(lista, ...filtrados.slice(0, limite).map((l) => cartaoLog(l)));
      if (!filtrados.length)
        lista.append(nota(d.logs.length ? 'Nenhum bloqueio corresponde à busca.' : 'Nenhum bloqueio até agora.'));
      if (filtrados.length > limite)
        lista.append(
          op('Ver mais', () => {
            limite += 8;
            render();
          })
        );
    }
    busca.oninput = sentido.onchange = () => {
      limite = 8;
      render();
    };
    mount(
      area,
      titulo('Mensagens bloqueadas'),
      d.logs.length ? flex('acoesFiltro', busca, sentido) : null,
      lista,
      el(
        'details',
        { class: 'destinoAvisos' },
        el('summary', {}, 'Configurar avisos'),
        caixa(
          nota('Opcional. Escolha um canal para receber avisos no canal selecionado.'),
          flex('acoesFiltro', canal, salvar)
        )
      )
    );
    render();
    return area;
  }

  function filtros(d, escopo, permitido = () => true) {
    const area = caixa();
    const ajuda =
      'Separe os itens por vírgulas, com ou sem espaço. Por exemplo, “spam, golpe, oferta” ou “spam,golpe,oferta”.';
    function formulario(r) {
      const tipo = escolha(
        'Tipo de filtro',
        [
          ['texto', 'Palavras e frases'],
          ['link', 'Links']
        ],
        r?.tipo
      );
      const nome = campo('Nome da regra', r?.nome, 42);
      const valor = el(
        'textarea',
        { class: 'inp', rows: 3, maxlength: 1000, 'aria-label': 'Itens da regra', spellcheck: 'false' },
        r?.valor || ''
      );
      const avancado = el('input', { type: 'checkbox', checked: r?.avancado });
      const dica = nota(''),
        erro = el('small', { role: 'alert', class: 'erroRegra' });
      function atualizar() {
        erro.textContent = '';
        valor.placeholder = avancado.checked
          ? '\\bspam\\d{1,3}\\b'
          : tipo.value === 'link'
            ? 'exemplo.com, site.org'
            : 'spam, golpe, oferta';
        dica.textContent = avancado.checked
          ? 'Use uma expressão sem barras externas. Aqui as vírgulas fazem parte da regex.'
          : ajuda;
      }
      tipo.onchange = avancado.onchange = atualizar;
      atualizar();
      const salvar = op(
        'Salvar regra',
        async () => {
          if (!permitido() || salvar.disabled) return;
          if (!r && d.regras.length >= 30) return (erro.textContent = 'Limite de 30 regras na prévia.');
          const regra = {
            nome: nome.value.trim(),
            tipo: tipo.value,
            avancado: avancado.checked,
            valor: valor.value.trim()
          };
          if (!regra.nome || d.regras.some((x) => x !== r && x.nome.toLowerCase() === regra.nome.toLowerCase()))
            return (erro.textContent = 'Escolha um nome único para a regra.');
          if (regra.avancado) {
            if (!regra.valor || regra.valor.length > 180)
              return (erro.textContent = 'Use uma expressão com até 180 caracteres.');
            regra.regex = regra.valor;
          } else {
            const lista = new Map();
            for (const item of regra.valor.split(',')) {
              const termo = item.trim().replace(/\s+/g, ' ');
              if (termo && !lista.has(termo.toLowerCase())) lista.set(termo.toLowerCase(), termo);
            }
            if (!lista.size) return (erro.textContent = 'Informe pelo menos uma palavra, frase ou link.');
            regra.valor = [...lista.values()].join(', ');
            const padroes = [...lista.values()]
              .sort((a, b) => b.length - a.length)
              .map((t) => t.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&').replace(/ /g, '\\s+'));
            const alternativas = '(?:' + padroes.join('|') + ')';
            regra.regex =
              regra.tipo === 'texto'
                ? '(?<![\\p{L}\\p{M}\\p{N}_])' + alternativas + '(?![\\p{L}\\p{M}\\p{N}_])'
                : alternativas;
          }
          salvar.disabled = true;
          try {
            await verificar('', [regra]);
            if (!pop.open || !erro.isConnected || !permitido()) return;
            auditar(d, r ? 'Editou regra' : 'Criou regra', r?.nome || '—', regra.nome);
            if (r) Object.assign(r, regra);
            else d.regras.push(regra);
            pop.close();
            render();
          } catch (e) {
            erro.textContent = e.message;
          } finally {
            salvar.disabled = false;
          }
        },
        true
      );
      modal(
        r ? 'Editar regra' : 'Nova regra',
        caixa(
          nome,
          tipo,
          valor,
          dica,
          el('label', { class: 'tipoFiltro' }, avancado, 'Regex avançada'),
          erro,
          salvar
        )
      );
    }
    function render() {
      const entrada = el('textarea', {
        class: 'inp',
        placeholder: 'Digite uma mensagem ou cole um link',
        maxlength: 2000,
        'aria-label': 'Mensagem de teste'
      });
      const resultado = el('p', { role: 'status' });
      let seq = 0;
      const limpar = () => {
        seq++;
        resultado.textContent = '';
      };
      area.oninput = limpar;
      area.onchange = limpar;
      const testar = op('Testar mensagem', async () => {
        const atual = ++seq;
        if (!entrada.value.trim()) return (resultado.textContent = 'Digite uma mensagem para testar.');
        resultado.textContent = 'Verificando…';
        try {
          const hits = await verificar(entrada.value, d.regras, d);
          if (seq !== atual) return;
          resultado.textContent = hits.length
            ? 'Bloqueada por ' + [...new Set(hits.map((x) => x.nome))].join(', ') + '.'
            : 'Permitida por estes filtros.';
        } catch (e) {
          if (seq === atual) resultado.textContent = e.message;
        }
      });
      const teste = el(
        'details',
        { class: 'destinoAvisos testeFiltro' },
        el('summary', {}, 'Testar filtros'),
        caixa(
          nota('Testa só as regras desta página, sem enviar a mensagem nem gerar logs.'),
          entrada,
          testar,
          resultado
        )
      );
      mount(
        area,
        nota(escopo),
        categorias(d, permitido),
        teste,
        flex(
          'cabecalhoFiltro regrasPersonalizadas',
          flex(
            'textoRegras',
            titulo('Regras personalizadas'),
            !d.regras.length && nota('Crie uma regra para bloquear palavras, frases ou links específicos.')
          ),
          op('Nova regra', () => formulario())
        ),
        ...d.regras.map((r) =>
          flex(
            'gmBox',
            linha(
              el('strong', {}, r.nome),
              nota((r.tipo === 'link' ? 'Links' : 'Palavras') + (r.avancado ? ' · Regex' : ''))
            ),
            el('code', {}, r.valor),
            linha(
              op('Editar', () => formulario(r)),
              op('Excluir', () =>
                confirmar('Excluir regra?', r.nome, () => {
                  if (permitido()) {
                    auditar(d, 'Excluiu regra', r.nome, '—');
                    d.regras = d.regras.filter((x) => x !== r);
                    render();
                  }
                })
              )
            )
          )
        )
      );
    }
    render();
    return area;
  }
  const controla = (s) =>
    s.permissoes.pode || s.permissoes.dono || s.permissoes.administrador || s.permissoes.gerenciaCanais;
  let ponteLocal;
  async function localUI(v, logs, naPonte = false) {
    const s = state.server,
      p = naPonte ? ponteLocal : null;
    if (!controla(s)) return mount(v, nota('Você não tem acesso a esta página.'));
    if (naPonte && !p) return go('pontes');
    const token = state.token,
      d = await carregar(p, logs);
    if (!isCurrent(token)) return;
    const alternar = () => go(p ? (logs ? 'filtrosPonte' : 'logsPonte') : logs ? 'filtros' : 'registros');
    const tituloPagina = logs ? 'Logs do chat' : 'Filtros';
    if (p)
      caminhoPainel([
        [p.nome, () => go('pontes')],
        [tituloPagina, () => go(page)]
      ]);
    const contexto = p
      ? 'Só em ' +
        s.servidor.nome +
        ' na ponte ' +
        p.nome +
        '. Os outros servidores e o chat global ficam de fora.'
      : 'Só no chat global de ' + s.servidor.nome + '. As pontes têm filtros e logs próprios.';
    const cab = pageHead(tituloPagina, contexto, op(logs ? 'Configurar filtros' : 'Ver logs', alternar));
    cab.classList.add('escopo');
    mount(
      v,
      p && op('Voltar às pontes', () => go('pontes')),
      cab,
      card(
        null,
        null,
        logs ? registros(d) : filtros(d, 'Os filtros valem nos dois sentidos e são salvos automaticamente.')
      )
    );
  }
  const direitos = {
    chat: 'Ver chat e IDs',
    editar: 'Editar mensagens',
    excluir: 'Excluir mensagens',
    banir: 'Banir e desbanir',
    servidores: 'Ver servidores e donos',
    membros: 'Ver membros',
    filtros: 'Gerenciar filtros',
    logs: 'Ver logs e definir canal',
    formato: 'Editar mensagens do webhook',
    cargos: 'Gerenciar cargos e membros'
  };
  const secoes = {
    chat: 'Chat ao vivo',
    servidores: 'Servidores',
    membros: 'Membros',
    cargos: 'Cargos',
    filtros: 'Filtros',
    logs: 'Logs',
    formato: 'Mensagens'
  };
  let atual;
  const dono = (p) => p.editarLayout || p.acesso?.length;
  function gerenciar(p) {
    const s = state.server;
    if (!controla(s)) return null;
    const abrir = (id) => {
      ponteLocal = p;
      go(id);
    };
    return flex(
      'acoesPonte',
      dono(p, s) &&
        op(
          'Gerenciar ponte',
          () => {
            atual = p;
            go('gestao');
          },
          true
        ),
      el(
        'details',
        { class: 'locais' },
        el('summary', {}, 'Filtros e logs locais'),
        nota('Só para ' + s.servidor.nome + ' nesta ponte.'),
        linha(
          op('Filtros locais', () => abrir('filtrosPonte')),
          op('Logs locais', () => abrir('logsPonte'))
        )
      )
    );
  }
  async function gestao(v, t) {
    const p = atual;
    if (!p) return go('pontes');
    const url = baseModeracao() + 'gestao/' + p.codigo;
    const { gestao: g, pessoas, acesso } = await apiRequest(url);
    if (!isCurrent(t)) return;
    const opcoes = Object.entries(secoes).filter(
      ([k]) => acesso.includes(k) || (k === 'membros' && acesso.includes('banir'))
    );
    const uid = (u) => u.plataforma + ':' + u.id;
    async function salvar() {
      try {
        await apiRequest(url, { method: 'PATCH', body: g });
        toast('Ponte atualizada');
      } catch (e) {
        toast(e.message, 'error');
      }
      if (isCurrent(t)) renderRoute();
    }
    function cargo(c, i) {
      const nome = campo('Nome do cargo', c.nome, 32);
      const selecao = (itens, ativos) =>
        itens.map(([id, texto]) => {
          const x = el('input', { type: 'checkbox', checked: ativos.includes(id) });
          x.onchange = () => (x.checked ? ativos.push(id) : ativos.splice(ativos.indexOf(id), 1));
          return el('label', { class: 'gmLinha' }, x, texto);
        });
      const mover = (n) => {
        g.cargos.splice(i, 1);
        g.cargos.splice(i + n, 0, c);
        salvar();
      };
      modal(
        'Cargo',
        nome,
        titulo('Permissões'),
        ...selecao(Object.entries(direitos), c.perms),
        titulo('Membros'),
        ...selecao(
          pessoas.map((u) => [uid(u), u.nome + ' · ' + u.plataforma]),
          c.membros
        ),
        op(
          'Salvar',
          () => {
            c.nome = nome.value;
            g.cargos[i] = c;
            pop.close();
            salvar();
          },
          true
        ),
        i > 0 &&
          i < g.cargos.length &&
          op('Subir', () => {
            pop.close();
            mover(-1);
          }),
        i < g.cargos.length - 1 &&
          op('Descer', () => {
            pop.close();
            mover(1);
          }),
        i < g.cargos.length &&
          op('Excluir', () =>
            confirmar('Excluir cargo?', c.nome, () => {
              g.cargos.splice(i, 1);
              salvar();
            })
          )
      );
    }
    function abrir(k) {
      const area = caixa();
      if (k === 'chat') queueMicrotask(() => pageChat(area, t, url + '/chat', acesso));
      if (k === 'filtros' || k === 'logs')
        carregar(p, k === 'logs', true)
          .then((d) =>
            mount(area, k === 'logs' ? registros(d) : filtros(d, 'Vale para todos os servidores desta ponte.'))
          )
          .catch((e) => mount(area, nota(e.message)));
      if (k === 'servidores')
        for (const x of p.participantes)
          area.append(
            linha(x.nomeServidor || x.guildId, nota(PLATFORM_LABEL[x.plataforma]), x.dono && badge('Proprietário'))
          );
      if (k === 'formato')
        area.append(
          camposLayout(
            p.layout,
            async (layout) => {
              try {
                await apiRequest(url.split('/moderacao/')[0] + '/pontes/' + p.codigo, {
                  method: 'PATCH',
                  body: { layout }
                });
                p.layout = layout;
                toast('Formato salvo');
              } catch (e) {
                toast(e.message, 'error');
              }
            },
            p
          )
        );
      if (k === 'cargos')
        area.append(
          op('Novo cargo', () => cargo({ nome: '', membros: [], perms: [] }, g.cargos.length), true),
          ...g.cargos.map((c, i) => op(c.nome, () => cargo(structuredClone(c), i)))
        );
      if (k === 'membros') {
        const busca = campo('Buscar nome ou ID'),
          lista = caixa();
        function desenhar() {
          mount(
            lista,
            ...pessoas
              .filter((u) => (u.nome + ' ' + uid(u)).toLowerCase().includes(busca.value.toLowerCase()))
              .map((u) => {
                const id = uid(u),
                  banido = g.banidos.includes(id),
                  texto = banido ? 'Desbanir' : 'Banir';
                return linha(
                  avatar(u),
                  el('strong', {}, u.nome),
                  nota(id),
                  acesso.includes('banir') &&
                    op(texto, () =>
                      confirmar(texto + ' da ponte?', u.nome, () => {
                        g.banidos = banido ? g.banidos.filter((x) => x !== id) : [...g.banidos, id];
                        salvar();
                      })
                    )
                );
              })
          );
        }
        busca.oninput = desenhar;
        desenhar();
        area.append(nota('Pessoas com mensagens recentes, cargos ou bloqueios.'), busca, lista);
      }
      return area;
    }
    mount(
      v,
      pageHead(
        p.nome,
        'As alterações aqui valem para a ponte inteira.',
        op('Voltar às pontes', () => go('pontes'))
      ),
      opcoes.length ? abas(opcoes, opcoes[0][0], abrir) : nota('Nenhuma seção disponível.')
    );
  }
  return {
    gestao,
    gerenciar,
    localUI,
    amostra: (p, mudar) => {
      const role = campo('Cargo de exemplo', '', 32);
      role.oninput = mudar;
      return { campo: label('Cargo de exemplo', role), cargo: () => role.value, pessoa: () => Session.user };
    },
    editar: (p) => dono(p, state.server) && p.editarLayout
  };
})();
const {
  gestao: abrirGestao,
  gerenciar: acessoPonte,
  localUI: adicionarControleLocal,
  editar: podeEditar
} = moderacao;
