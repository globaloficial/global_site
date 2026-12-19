const chromium = require('@sparticuz/chromium');
const puppeteer = require('puppeteer-core');

module.exports = async function handler(request, response) {
  const number = Number.parseInt(request.query.n, 10);

  if (!Number.isInteger(number) || number < 1) {
    response.status(400).end();
    return;
  }

  const host = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL || 'globalbot.site';
  let browser;

  try {
    browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: { width: 1200, height: 630, deviceScaleFactor: 1 },
      executablePath: await chromium.executablePath(),
      headless: 'shell'
    });

    const page = await browser.newPage();
    const result = await page.goto(`https://${host}/cover-render?n=${number}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
    if (!result || !result.ok()) throw new Error('Página da capa indisponível');
    await page.waitForSelector('body[data-ready]', { timeout: 12000 });
    if (!await page.$('body[data-ready="1"]')) throw new Error('Capa indisponível');

    const image = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });

    response.setHeader('Content-Type', 'image/png');
    response.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    response.status(200).send(image);
  } catch (error) {
    console.error('cover', error && error.stack ? error.stack : error);
    response.setHeader('Cache-Control', 'no-store');
    response.redirect(302, 'https://globalbot.site/assets/og.png?v=2');
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
};
