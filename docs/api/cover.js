import { ImageResponse } from '@vercel/og';

export const config = { runtime: 'edge' };

const API = 'https://api.globalbot.site';

const TAGS = {
  novidade: ['Novidade', '#2a4dff'],
  melhoria: ['Melhoria', '#14b8a6'],
  correcao: ['Correção', '#f59e0b'],
  plataformas: ['Plataformas', '#8b5cf6'],
  pontes: ['Pontes', '#06b6d4'],
  painel: ['Painel', '#6366f1'],
  site: ['Site', '#ec4899'],
  seguranca: ['Segurança', '#ef4444'],
  manutencao: ['Manutenção', '#64748b'],
  aviso: ['Aviso', '#f97316']
};

const FONT = (weight) => `https://cdn.jsdelivr.net/npm/@fontsource/figtree@5/files/figtree-latin-${weight}-normal.woff`;

async function loadFonts() {
  const fonts = [];
  for (const weight of [600, 700]) {
    try {
      const response = await fetch(FONT(weight));
      if (response.ok) fonts.push({ name: 'Figtree', data: await response.arrayBuffer(), weight, style: 'normal' });
    } catch {}
  }
  return fonts;
}

function mix(hex, other, amount) {
  const read = (value) => [1, 3, 5].map((index) => Number.parseInt(value.slice(index, index + 2), 16));
  const [a, b] = [read(hex), read(other)];
  return `rgb(${a.map((channel, index) => Math.round(channel * amount + b[index] * (1 - amount))).join(',')})`;
}

const h = (type, style, children) => ({ type, props: { style, children } });

export default async function handler(request) {
  const url = new URL(request.url);
  const number = Number.parseInt(url.searchParams.get('n'), 10);

  let item = null;
  try {
    const response = await fetch(`${API}/updates/${number}`);
    if (response.ok) item = await response.json();
  } catch {}

  const [tagName, accent] = TAGS[item && item.tag] || TAGS.novidade;
  const title = item ? item.titulo : 'Atualização';
  const description = item ? item.descricao : '';
  const fonts = await loadFonts();

  const glow = h('div', {
    position: 'absolute',
    right: -216,
    top: -252,
    width: 936,
    height: 882,
    borderRadius: 9999,
    background: `radial-gradient(closest-side, ${accent}b3, ${accent}00 70%)`
  });

  const grid = h('div', {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 700,
    height: 420,
    backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
    backgroundSize: '60px 60px'
  });

  const chip = h('div', {
    display: 'flex',
    alignItems: 'center',
    alignSelf: 'flex-start',
    padding: '12px 26px',
    borderRadius: 999,
    border: '1px solid rgba(255,255,255,0.16)',
    background: 'rgba(255,255,255,0.06)',
    color: '#d8dcec',
    fontSize: 29,
    fontWeight: 600
  }, [
    h('div', { display: 'flex', width: 13, height: 13, marginRight: 14, borderRadius: 9999, background: accent, boxShadow: `0 0 19px ${accent}` }),
    h('div', { display: 'flex' }, tagName)
  ]);

  const text = h('div', {
    position: 'absolute',
    left: 78,
    top: 0,
    bottom: 0,
    width: 696,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center'
  }, [
    chip,
    h('div', { display: 'flex', marginTop: 26, fontSize: 30, lineHeight: 1.4, color: '#9ba2b8', lineClamp: 2 }, description),
    h('div', { display: 'flex', marginTop: 26, fontSize: 74, lineHeight: 1.05, fontWeight: 600, letterSpacing: '-0.04em', color: '#f4f5f8', lineClamp: 3 }, title)
  ]);

  const digits = String(number).length;
  const tile = h('div', {
    position: 'absolute',
    right: 84,
    top: 153,
    width: 324,
    height: 324,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 77,
    border: '1px solid rgba(255,255,255,0.18)',
    background: `linear-gradient(145deg, ${mix(accent, '#ffffff', 0.9)}, ${mix(accent, '#0a0a0a', 0.35)})`,
    boxShadow: `0 36px 96px -24px ${accent}bf, 0 0 0 17px rgba(255,255,255,0.04)`,
    color: '#fff',
    fontWeight: 700,
    letterSpacing: '-0.05em',
    fontSize: digits === 1 ? 168 : digits === 2 ? 144 : digits === 3 ? 108 : 84
  }, String(number));

  const root = h('div', {
    position: 'relative',
    display: 'flex',
    width: '100%',
    height: '100%',
    background: '#0a0a0a',
    fontFamily: fonts.length ? 'Figtree' : 'sans-serif'
  }, [glow, grid, text, tile]);

  return new ImageResponse(root, {
    width: 1200,
    height: 630,
    fonts: fonts.length ? fonts : undefined,
    headers: { 'cache-control': 'public, s-maxage=86400, stale-while-revalidate=604800' }
  });
}
