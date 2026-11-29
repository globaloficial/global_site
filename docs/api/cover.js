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

  const text = h('div', { display: 'flex', flexDirection: 'column', flex: 1, paddingRight: 40 }, [
    h('div', {
      display: 'flex',
      alignSelf: 'flex-start',
      padding: '10px 22px',
      borderRadius: 999,
      border: '2px solid rgba(255,255,255,0.18)',
      background: 'rgba(255,255,255,0.06)',
      color: '#fff',
      fontSize: 28,
      fontWeight: 700
    }, tagName),
    h('div', { display: 'flex', marginTop: 28, color: 'rgba(255,255,255,0.6)', fontSize: 30 }, description.slice(0, 120)),
    h('div', { display: 'flex', marginTop: 16, color: '#fff', fontSize: title.length > 40 ? 62 : 80, fontWeight: 800, lineHeight: 1.05 }, title.slice(0, 90))
  ]);

  const tile = h('div', {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 300,
    height: 300,
    borderRadius: 72,
    background: `linear-gradient(145deg, ${accent}, #0a0a0a 160%)`,
    border: '2px solid rgba(255,255,255,0.25)',
    color: '#fff',
    fontSize: String(number).length > 3 ? 110 : 160,
    fontWeight: 800
  }, String(number));

  const root = h('div', {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    height: '100%',
    padding: '0 90px',
    background: `radial-gradient(circle at 80% 50%, ${accent}66 0%, #0a0a0a 55%)`,
    fontFamily: 'sans-serif'
  }, [text, tile]);

  return new ImageResponse(root, {
    width: 1200,
    height: 630,
    headers: { 'cache-control': 'public, s-maxage=86400, stale-while-revalidate=604800' }
  });
}
