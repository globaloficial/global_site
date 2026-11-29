const chromium = require('@sparticuz/chromium');
const puppeteer = require('puppeteer-core');

module.exports = async function handler(request, response) {
  const number = Number.parseInt(request.query.n, 10);

  if (!Number.isInteger(number) || number < 1) {
    response.status(400).end();
    return;
  }

  const host = request.headers['x-forwarded-host'] || request.headers.host;
  let browser;

  try {
    browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: { width: 1200, height: 630, deviceScaleFactor: 1 },
      executablePath: await chromium.executablePath(),
      headless: 'shell'
    });

    const page = await browser.newPage();
    await page.goto(`https://${host}/cover-render?n=${number}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForSelector('body[data-ready="1"]', { timeout: 12000 });

    const image = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });

    response.setHeader('Content-Type', 'image/png');
    response.setHeader('Cache-Control', 'public, s-maxage=31536000, stale-while-revalidate=86400');
    response.status(200).send(image);
  } catch (error) {
    console.error('cover', error && error.stack ? error.stack : error);
    response.setHeader('Cache-Control', 'no-store');
    if (request.query.debug) {
      response.status(500).setHeader('Content-Type', 'text/plain; charset=utf-8');
      response.send(String(error && error.stack ? error.stack : error));
      return;
    }

    response.setHeader('X-Cover-Error', String(error && error.message).slice(0, 200).replace(/[^\x20-\x7e]/g, ' '));
    response.redirect(302, 'https://globalbot.site/assets/og.png');
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
};
