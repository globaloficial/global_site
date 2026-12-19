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
  const path = /^\/blog\/(\d+)\/?$/.exec(url.pathname);
  const number = Number(path?.[1] || url.searchParams.get('n'));

  const pageResponse = await fetch(`${url.origin}/atualizacoes`);
  if (!pageResponse.ok) return pageResponse;
  let html = await pageResponse.text();

  if (!Number.isSafeInteger(number) || number < 1) {
    return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }

  let item = null;
  try {
    const response = await fetch(`${API}/updates/${number}`);
    if (response.ok) item = await response.json();
  } catch {}

  if (item) {
    const title = item.titulo;
    const description = item.descricao || title;
    const image = item.imagem || `${url.origin}/api/cover?n=${number}&v=5&i=${item.data}`;
    const page = `${url.origin}/blog/${number}`;

    html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)}</title>`);
    html = setMeta(html, 'name', 'description', description);
    html = setMeta(html, 'property', 'og:type', 'article');
    html = setMeta(html, 'property', 'og:title', title);
    html = setMeta(html, 'property', 'og:description', description);
    html = setMeta(html, 'property', 'og:url', page);
    html = setMeta(html, 'property', 'og:image', image);
    html = setMeta(html, 'name', 'twitter:title', title);
    html = setMeta(html, 'name', 'twitter:description', description);
    html = setMeta(html, 'name', 'twitter:image', image);
  }

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': item ? 'public, s-maxage=300, stale-while-revalidate=600' : 'no-store'
    }
  });
}
