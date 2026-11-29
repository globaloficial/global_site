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
    await page.goto(`https://${host}/cover-render?n=${number}`, { waitUntil: 'networkidle0', timeout: 20000 });
    await page.waitForSelector('body[data-ready="1"]', { timeout: 10000 });

    const image = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });

    response.setHeader('Content-Type', 'image/png');
    response.setHeader('Cache-Control', 'public, s-maxage=31536000, stale-while-revalidate=86400');
    response.status(200).send(image);
  } catch (error) {
    response.status(500).end();
  } finally {
    if (browser) await browser.close();
  }
};
