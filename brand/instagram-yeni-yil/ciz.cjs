// Draws the New Year row (kaynak.html) as three 1080×1440 PNGs beside this
// file. Needs Playwright:  node brand/instagram-yeni-yil/ciz.cjs
const path = require('path');
const { chromium } = require('playwright');
require('../instagram-sabit/sunucu.cjs')(async (base) => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 3240, height: 1440 } });
  p.on('pageerror', e => { console.error(e); process.exit(1); });
  await p.goto(base.replace('instagram-sabit', 'instagram-yeni-yil') + 'kaynak.html', { waitUntil: 'networkidle' });
  await p.waitForSelector('body[data-ready]');
  await p.evaluate(() => document.fonts.ready);
  for (const s of await p.$$('.p')) await s.screenshot({ path: path.join(__dirname, await s.getAttribute('data-slug') + '.png') });
  await b.close();
});
