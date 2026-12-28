// Draws the three pinned Instagram posts (kaynak.html) as 1080×1440 PNGs
// beside this file. Needs Playwright:  node brand/instagram-sabit/ciz.cjs
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
// Served rather than opened as a file: a CSS mask does not load from file://.
const srv = http.createServer((q, a) => {
  const f = path.join(ROOT, path.normalize(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(a);
}).listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 3240, height: 1440 } });
  await p.goto(`http://127.0.0.1:${srv.address().port}/brand/instagram-sabit/kaynak.html`, { waitUntil: 'networkidle' });
  await p.waitForSelector('body[data-ready]');
  await p.evaluate(() => document.fonts.ready);
  for (const s of await p.$$('.p')) await s.screenshot({ path: path.join(__dirname, await s.getAttribute('data-slug') + '.png') });
  await b.close(); srv.close();
});
