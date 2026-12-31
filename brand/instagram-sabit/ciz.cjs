// Draws the three pinned Instagram posts (kaynak.html) as 1080×1440 PNGs
// beside this file. With no argument it draws the chosen look (a heading in
// each column's colour); 'siyah&ust&alcak' is the black one. Needs Playwright:  node brand/instagram-sabit/ciz.cjs
const path = require('path');
const { chromium } = require('playwright');
require('./sunucu.cjs')(async (base) => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 3240, height: 1440 } });
  await p.goto(base + 'kaynak.html' + '?' + (process.argv[2] || 'renkli&koyu&ust&alcak'), { waitUntil: 'networkidle' });
  await p.waitForSelector('body[data-ready]');
  await p.evaluate(() => document.fonts.ready);
  for (const s of await p.$$('.p')) await s.screenshot({ path: path.join(__dirname, await s.getAttribute('data-slug') + '.png') });
  await b.close();
});
