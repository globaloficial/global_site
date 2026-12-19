export const config = { runtime: 'edge' };

const API = 'https://api.globalbot.site';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function setMeta(html, attribute, name, content) {
  const pattern = new RegExp(`(<meta ${attribute}="${name}" content=")[^"]*(")`);
  return html.replace(pattern, (_, inicio, fim) => inicio + escapeHtml(content) + fim);
}

export default async function handler(request) {
  const url = new URL(request.url);
  const number = Number.parseInt(url.searchParams.get('n'), 10);

  const pageResponse = await fetch(`${url.origin}/atualizacoes`);
  if (!pageResponse.ok) return pageResponse;
  let html = await pageResponse.text();

  if (!Number.isInteger(number) || number < 1) {
    return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }

  let item = null;
  try {
    const response = await fetch(`${API}/updates/${number}`);
    if (response.ok) item = await response.json();
  } catch {}

  if (item) {
    const title = item.titulo;
    const description = item.descricao || `Confira as mudanças e atualizações do post número ${number}`;
    const image = item.imagem || `${url.origin}/api/cover?n=${number}&v=4&i=${item.data}`;
    const page = `${url.origin}/blog/${number}`;

    html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)} · Global</title>`);
    html = setMeta(html, 'name', 'description', description);
    html = setMeta(html, 'property', 'og:title', title);
    html = setMeta(html, 'property', 'og:description', description);
    html = setMeta(html, 'property', 'og:url', page);
    html = setMeta(html, 'property', 'og:image', image);
    html = setMeta(html, 'name', 'twitter:image', image);
  }

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, s-maxage=300, stale-while-revalidate=600'
    }
  });
}
