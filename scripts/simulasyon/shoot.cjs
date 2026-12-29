// Takes the pictures telefonlar.html's wall is made of: every screen on
// every phone, as the app and as the website.
//
//   node scripts/simulasyon/shoot.cjs <out-dir> [phones] [screens] [modes]
//
// after build.cjs has filled <out-dir>. The last three are comma lists that
// narrow it (e.g. se1,se3 petek,plan app). It also writes shots/olcum.json:
// for each picture, text that is cut off or stands outside the screen.
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const { PHONES, SCREENS } = require('./devices.js');
const [OUT, ph, sc, md] = process.argv.slice(2);
if (!OUT) { console.error('usage: node scripts/simulasyon/shoot.cjs <out-dir> [phones] [screens] [modes]'); process.exit(1); }
const has = (list, v) => !list || list === '-' || list.split(',').includes(v);
const DIR = path.resolve(OUT), SHOTS = path.join(DIR, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const server = http.createServer((q, r) => {
  const f = path.join(DIR, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(DIR) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

// Runs in every frame: words a reader would find cut.
const MEASURE = () => {
  const out = [], W = innerWidth, H = innerHeight;
  const shown = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.1) return false; } return true; };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const t = n.data.trim(); if (!t || /SCRIPT|STYLE|OPTION/.test(n.parentElement.tagName)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const r = rg.getBoundingClientRect(), el = n.parentElement;
    if (!r.width || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W || !shown(el)) continue;
    const why = [];
    if (r.left < -1 || r.right > W + 1) why.push('yandan taşıyor');
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const c = getComputedStyle(e); if (c.overflowX === 'visible' && c.overflowY === 'visible') continue;
      const b = e.getBoundingClientRect();
      if (c.overflowX !== 'visible' && c.overflowX !== 'auto' && c.overflowX !== 'scroll' && (r.right > b.right + 1 || r.left < b.left - 1)) why.push('yandan kesik');
      if (!/auto|scroll/.test(c.overflowY) && c.overflowY !== 'visible' && (r.bottom > b.bottom + 3 || r.top < b.top - 3)) why.push('alttan/üstten kesik');
      break;
    }
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size < 9) why.push('çok küçük yazı ' + size.toFixed(1));
    if (why.length) out.push(t.slice(0, 40) + ' | ' + [...new Set(why)].join(', '));
  }
  return out;
};

// The wall reads one file per screen and mode (packs/<screen>-<mode>.json,
// phone -> picture), so a published copy is fifty files and not eight hundred.
async function pack() {
  const dir = path.join(DIR, 'packs'); fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch(), page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/devices.js`);
  for (const s of SCREENS) for (const mode of ['app', 'web']) {
    const ids = PHONES.map(p => p.id).filter(id => fs.existsSync(path.join(SHOTS, `${id}-${mode}-${s.id}.jpg`)));
    if (!ids.length) continue;
    const out = await page.evaluate(async ([ids, tail]) => Object.fromEntries(await Promise.all(ids.map(async (id) => {
      const im = await createImageBitmap(await (await fetch('/shots/' + id + tail)).blob());
      const c = document.createElement('canvas'); c.width = Math.round(im.width / 1.5); c.height = Math.round(im.height / 1.5);
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
      return [id, c.toDataURL('image/webp', 0.72).split(',')[1]];
    }))), [ids, `-${mode}-${s.id}.jpg`]);
    fs.writeFileSync(path.join(dir, `${s.id}-${mode}.json`), JSON.stringify(out));
  }
  await browser.close();
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/telefonlar.html#shoot`;
  const jobs = [];
  for (const p of PHONES) for (const mode of p.group === 'Android' ? ['web'] : ['app', 'web']) for (const s of SCREENS)
    if (has(ph, p.id) && has(sc, s.id) && has(md, mode)) jobs.push({ p, mode, s });
  if (ph === 'none') console.log('packing the pictures already taken');
  const file = path.join(SHOTS, 'olcum.json');
  const found = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const total = jobs.length; let done = 0;
  // Several browsers, not several tabs: a tab in the background is throttled.
  await Promise.all(Array.from({ length: 11 }, async () => {
    const browser = await chromium.launch();
    for (let j; (j = jobs.shift());) {
      const name = `${j.p.id}-${j.mode}-${j.s.id}`, h = j.mode === 'app' ? j.p.h : j.p.web;
      const page = await browser.newPage({ viewport: { width: j.p.w, height: h }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: false });
      try {
        await page.goto(url);
        const errs = await page.evaluate(([a, b, c]) => window.simShot(a, b, c), [j.p.id, j.mode, j.s.id]);
        const cut = [];
        for (const f of page.frames().slice(1)) cut.push(...await f.evaluate(MEASURE).catch(() => []));
        found[name] = { cut: [...new Set(cut)], errs };
        await page.screenshot({ path: path.join(SHOTS, name + '.jpg'), type: 'jpeg', quality: 72 });
      } catch (e) {
        // A busy machine is slow to open an app: once more before giving up.
        if (!j.again) { jobs.push({ ...j, again: true }); await page.close(); continue; }
        found[name] = { failed: String(e.message).slice(0, 200) }; console.error(name, String(e.message).split('\n')[0]); }
      await page.close();
      if (++done % 25 === 0) console.log(done + ' / ' + total);
    }
    await browser.close();
  }));
  fs.writeFileSync(file, JSON.stringify(found, null, 1));
  await pack();
  server.close();
  console.log(total + ' pictures -> ' + SHOTS);
})();
