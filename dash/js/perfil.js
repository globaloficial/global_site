const renderPerfil = (() => {
  const LARGURA = 1280;
  const ALTURA = 720;
  const ESCALA = 1.25;
  const MARGEM = 48;

  const COR = {
    azul: '#0330ef',
    fundo: '#FFFFFF',
    fundo2: '#f6f6f4',
    tinta: '#121315',
    mudo: '#5b5d62',
    apagado: '#a5a7ac',
    linha: 'rgba(0,0,0,0.12)',
    neutro: '#dcdcd8',
    aviso: '#b26a00',
    erro: '#c62828'
  };

  const FONTE_REGULAR = 'DM Sans, sans-serif';
  const FONTE_MEDIA = 'DM Sans, sans-serif';
  const FONTE_SEMI = 'DM Sans, sans-serif';
  const FONTE_TITULO = 'DM Sans, sans-serif';

  function espacar(ctx, valor) {
    if ('letterSpacing' in ctx) ctx.letterSpacing = valor;
  }

  function caminho(ctx, x, y, w, h, r) {
    const raio = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + raio, y);
    ctx.arcTo(x + w, y, x + w, y + h, raio);
    ctx.arcTo(x + w, y + h, x, y + h, raio);
    ctx.arcTo(x, y + h, x, y, raio);
    ctx.arcTo(x, y, x + w, y, raio);
    ctx.closePath();
  }

  function cortar(ctx, texto, larguraMax) {
    if (ctx.measureText(texto).width <= larguraMax) return texto;
    let corte = String(texto);
    while (corte.length > 1 && ctx.measureText(`${corte}…`).width > larguraMax) corte = corte.slice(0, -1);
    return `${corte.trimEnd()}…`;
  }

  function texto(ctx, valor, x, y, { fonte, cor, alinhar = 'left', espaco = '0px' }) {
    ctx.font = fonte;
    ctx.fillStyle = cor;
    ctx.textAlign = alinhar;
    ctx.textBaseline = 'alphabetic';
    espacar(ctx, espaco);
    ctx.fillText(valor, x, y);
    espacar(ctx, '0px');
  }

  const DESTAQUES = ['developer', 'staff', 'verified'];
  const ORDEM = [...DESTAQUES, 'contributor', 'partner', 'active', 'otobank'];

  const ROTULO_BADGE = rotulos;
  const fotos = new Map();
  function carregarFoto(url) {
    if (!fotos.has(url)) {
      const img = new Image();
      if (!url) return Promise.resolve(null);
      img.src = url;
      fotos.set(
        url,
        img
          .decode()
          .then(() => img)
          .catch(() => null)
      );
    }
    return fotos.get(url);
  }
  const iconeDoPerfil = (id, b) => carregarFoto(b?.imagem || '/api/dash/icones/' + encodeURIComponent(id));
  function createCanvas(width, height) {
    return Object.assign(document.createElement('canvas'), { width, height });
  }
  function valor(ctx, nome, x, y, largura, tamanho, cor) {
    ctx.font = `${tamanho}px ${FONTE_TITULO}`;
    while (tamanho > 28 && ctx.measureText(nome).width > largura) {
      ctx.font = `${--tamanho}px ${FONTE_TITULO}`;
    }
    texto(ctx, cortar(ctx, nome, largura), x, y, { fonte: ctx.font, cor, espaco: '-1px' });
  }

  function desenharAvatar(ctx, foto, nome) {
    ctx.save();
    caminho(ctx, 48, 48, 144, 144, 72);
    ctx.clip();
    if (foto) {
      ctx.drawImage(foto, 48, 48, 144, 144);
    } else {
      ctx.fillStyle = COR.azul;
      ctx.fill();
      texto(ctx, Array.from(nome)[0].toUpperCase(), 120, 145, {
        fonte: `72px ${FONTE_SEMI}`,
        cor: COR.fundo,
        alinhar: 'center'
      });
    }
    ctx.restore();
  }

  function desenharBadges(ctx, badges, imagens, definicoes) {
    const fonte = `22px ${FONTE_SEMI}`;
    ctx.font = fonte;
    const nomes = badges.map((chave) => definicoes.get(chave)?.nome || ROTULO_BADGE[chave]);
    const larguras = nomes.map((nome, i) => Math.ceil(ctx.measureText(nome).width) + (imagens[i] ? 87 : 44));
    const duasLinhas = larguras.reduce((total, largura) => total + largura + 14, -14) > LARGURA - 96;
    let x = 48;
    let y = duasLinhas ? 531 : 559;
    for (const [i, chave] of badges.entries()) {
      const nome = nomes[i];
      const destaque = DESTAQUES.includes(chave);
      const largura = larguras[i];
      if (y === 531 && (x + largura > LARGURA - 48 || (!destaque && DESTAQUES.includes(badges[i - 1])))) {
        x = 48;
        y += 78;
      }
      const reserva = i < badges.length - 1 ? 100 : 0;
      if (y === 609 && x + largura + reserva > LARGURA - 48) {
        texto(ctx, '+' + (badges.length - i), x, y + 39, { fonte, cor: COR.mudo });
        break;
      }
      caminho(ctx, x, y, largura, 62, 31);
      if (destaque) {
        ctx.fillStyle = COR.azul;
        ctx.fill();
      } else {
        ctx.strokeStyle = COR.linha;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      if (imagens[i]) {
        ctx.save();
        if ((definicoes.get(chave)?.icone || chave) === 'otobank') {
          caminho(ctx, x + 15, y + 12, 38, 38, 19);
          ctx.clip();
        }
        ctx.drawImage(imagens[i], x + 15, y + 12, 38, 38);
        ctx.restore();
      }
      texto(ctx, nome, x + (imagens[i] ? 65 : 22), y + 39, { fonte, cor: destaque ? COR.fundo : COR.tinta });
      x += largura + 14;
    }
  }

  async function gerarCardPerfil(dados) {
    const { username, displayName, avatar, mensagens = 0, contaCriada, servidor, servidorMensagens } = dados;
    const nome = displayName?.trim() || username || '?';
    const definicoes = new Map((dados.definicoes || []).map((b) => [b.id, b]));
    const prioridade = [dados.destaque, ...(dados.ordem || ORDEM), ...ORDEM, ...definicoes.keys()];
    const badges = [...new Set(prioridade)]
      .filter((b) => (ORDEM.includes(b) || definicoes.has(b)) && dados.badges?.includes(b))
      .sort((a, b) => Number(DESTAQUES.includes(b)) - Number(DESTAQUES.includes(a)));
    const [foto, imagens] = await Promise.all([
      carregarFoto(avatar, 3000),
      Promise.all(badges.slice(0, 24).map((b) => iconeDoPerfil(b, definicoes.get(b), dados.plataforma)))
    ]);
    const canvas = createCanvas(LARGURA * ESCALA, ALTURA * ESCALA);
    const ctx = canvas.getContext('2d');
    ctx.scale(ESCALA, ESCALA);
    ctx.fillStyle = COR.fundo;
    ctx.fillRect(0, 0, LARGURA, ALTURA);
    const legenda = { fonte: `25px ${FONTE_REGULAR}`, cor: COR.mudo };
    const data = new Date(contaCriada);
    const criacao =
      contaCriada && Number.isFinite(data.getTime())
        ? data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
        : 'Indisponível';

    desenharAvatar(ctx, foto, nome);
    valor(ctx, nome, 224, 121, 680, 60, COR.tinta);
    ctx.font = legenda.fonte;
    texto(ctx, cortar(ctx, `@${username || nome}`, 680), 224, 164, legenda);
    texto(ctx, 'Conta criada em', 1232, 104, { ...legenda, alinhar: 'right' });
    texto(ctx, criacao, 1232, 149, { fonte: `30px ${FONTE_SEMI}`, cor: COR.tinta, alinhar: 'right' });

    ctx.fillStyle = COR.fundo2;
    caminho(ctx, 48, 238, 422, 176, 30);
    ctx.fill();
    caminho(ctx, 492, 238, 740, 176, 30);
    ctx.fill();
    texto(ctx, 'Total de mensagens', 80, 292, legenda);
    valor(ctx, mensagens?.toLocaleString('pt-BR') ?? '—', 80, 371, 358, 64, COR.azul);
    texto(ctx, 'Servidor mais ativo · últimos 7 dias', 524, 292, legenda);
    if (servidorMensagens != null) {
      const total = servidorMensagens.toLocaleString('pt-BR');
      texto(ctx, `${total} ${servidorMensagens === 1 ? 'mensagem' : 'mensagens'}`, 1200, 292, {
        fonte: `22px ${FONTE_SEMI}`,
        cor: COR.azul,
        alinhar: 'right'
      });
    }
    valor(ctx, servidor || 'Sem atividade recente', 524, 370, 676, 48, COR.tinta);

    texto(ctx, 'Badges', 48, 499, { fonte: `38px ${FONTE_TITULO}`, cor: COR.tinta, espaco: '-1px' });
    if (badges.length) {
      desenharBadges(ctx, badges, imagens, definicoes);
    } else {
      caminho(ctx, 48, 531, 1184, 140, 26);
      ctx.strokeStyle = COR.linha;
      ctx.stroke();
      texto(ctx, 'Nenhuma badge ainda', 80, 590, { fonte: `26px ${FONTE_SEMI}`, cor: COR.tinta });
      texto(ctx, 'Converse no chat global para ganhar a badge Conversador.', 80, 631, legenda);
    }
    return canvas;
  }

  return gerarCardPerfil;
})();
