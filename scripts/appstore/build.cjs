// The App Store pictures: six real screens of the app as its files say now,
// each in a phone under a line of copy, 1290×2796 (the 6.9" iPhone slot).
//
//   node scripts/simulasyon/build.cjs <sim-dir>
//   node scripts/appstore/build.cjs <sim-dir>
//
// Writes appstore-screenshots/. Needs Playwright with Chromium. The screens
// themselves are staged in scenes.cjs; the copy and the grounds are here.
const fs = require('fs');
const path = require('path');
const { shoot } = require('./scenes.cjs');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'appstore-screenshots');
const PICTURES = [
  { file: '01-harita', scene: 'city', ground: 'sea', open: { css: [44, 98], w: 342, top: 600, mark: true }, k: 'İstanbulite', h: 'Hayat<br>dışarıda.', p: 'Bu hafta şehirde ne var, haritada gör.' },
  { file: '02-etkinlik', scene: 'event', ground: 'red', k: 'Etkinlikler', h: 'Bu akşam<br>kim geliyor?', p: 'Gidiyorum de, gelenleri petekte gör.' },
  { file: '03-cagir', scene: 'call', ground: 'ink', k: 'Petek', h: 'Çağır,<br>yanına gelsin.', p: 'Linki gönder. O basınca yan yanasınız.' },
  { file: '04-petek', scene: 'whole', ground: 'sea', open: { css: [20, 182], w: 390, top: 620 }, k: 'Büyük petek', h: 'Takipçi yok.<br>DM yok.', p: 'Yan yana duran insanlar var.' },
  { file: '05-oyun', scene: 'game', ground: 'ink', k: 'Oyunlar', h: 'Her gün<br>yeni bir kelime.', p: 'Bütün şehir aynı kelimeyi arıyor.' },
  { file: '06-profil', scene: 'profile', ground: 'red', sheet: true, k: 'Profil', h: 'Rozetlerin<br>seni anlatsın.', p: 'Doğduğun ilçe, burcun, birinci bitirdiğin hafta.' },
];
const GROUNDS = {
  paper: '--bg:#f4f4f2;--fg:#0d0d0d;--sub:#4d4d4d;--k:#ba332f;--edge:#0a0a0a',
  sea: '--bg:#ebebeb;--fg:#0d0d0d;--sub:#4d4d4d;--k:#ba332f;--edge:#0a0a0a',
  ink: '--bg:#363636;--fg:#fff;--sub:#cfcfcf;--k:#ff7d72;--edge:#6a6a6a',
  red: '--bg:#ba332f;--fg:#fff;--sub:#ffe3df;--k:#fff;--edge:#7c1c19',
};
const uri = (f, type) => `data:${type};base64,` + fs.readFileSync(path.join(ROOT, f)).toString('base64');

// A picture with no phone: the drawing itself from `css` (the corner of the
// 430pt screen it starts at), `w` points wide across the picture. A sheet
// comes up from under the picture's foot.
const wordmark = () => `<i class="wm" style="-webkit-mask-image:url(${uri('assets/social/wordmark-ring.png', 'image/png')});background:#ba332f"></i><i class="wm" style="-webkit-mask-image:url(${uri('assets/social/wordmark-fill.png', 'image/png')});background:#0d0d0d"></i>`;
const bare = (x, src) => {
  if (x.sheet) return `<img class="sheet" src="${src}">`;
  const k = 1290 / x.open.w;
  return `<div class="open" style="top:${x.open.top}px"><img style="width:${430 * k}px;left:${-x.open.css[0] * k}px;top:${-x.open.css[1] * k}px" src="${src}"></div>${x.open.mark ? wordmark() : ''}`;
};
const phone = (x, src) => `<div class="phone"><div class="screen"><img src="${src}"><div class="isle"></div><div class="time">9:41</div>
<svg class="sys" viewBox="0 0 168 34" fill="#fff"><rect x="0" y="21" width="8" height="12" rx="2"/><rect x="12" y="15" width="8" height="18" rx="2"/><rect x="24" y="8" width="8" height="25" rx="2"/><rect x="36" y="1" width="8" height="32" rx="2"/>
<g fill="none" stroke="#fff" stroke-width="5.5"><path d="M58 13a26 26 0 0 1 36 0M65 21a16 16 0 0 1 22 0"/></g><path d="M76 33l-6-7a9 9 0 0 1 12 0z"/>
<rect x="107" y="2" width="52" height="29" rx="9" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/><rect x="111.500" y="6.500" width="43" height="20" rx="5"/><path d="M162 12v9q4-1 4-4.500t-4-4.500z" opacity=".5"/></svg>
<div class="home"></div></div></div>`;
const html = (x, shot) => `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><style>
@font-face{font-family:Inter;src:url(${uri('assets/fonts/inter-latin-ext.woff2', 'font/woff2')}) format("woff2");font-weight:100 900;unicode-range:U+0100-02BA,U+1E00-1E9F,U+20A0-20C0}
@font-face{font-family:Inter;src:url(${uri('assets/fonts/inter-latin.woff2', 'font/woff2')}) format("woff2");font-weight:100 900}
*{box-sizing:border-box;margin:0}
body{${GROUNDS[x.ground]};width:1290px;height:2796px;overflow:hidden;background:var(--bg);color:var(--fg);font-family:Inter;position:relative}
.k{position:absolute;left:100px;right:100px;top:112px;display:flex;align-items:center;gap:34px;font-size:36px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:var(--k);white-space:nowrap}
.k::after{content:"";flex:1;height:6px;background:var(--fg)}
h1{position:absolute;left:94px;top:186px;font-size:142px;line-height:1.02;font-weight:900;letter-spacing:-.045em;white-space:nowrap}
p{position:absolute;left:100px;top:504px;font-size:46px;line-height:1.3;font-weight:500;color:var(--sub);white-space:nowrap}
.phone{position:absolute;left:50%;top:622px;width:994px;height:2080px;margin-left:-497px;border-radius:150px;background:#0a0a0a;box-shadow:0 0 0 4px var(--edge),0 40px 90px rgba(0,0,0,.28)}
.screen{position:absolute;left:32px;top:32px;width:930px;height:2016px;border-radius:120px;overflow:hidden;background:#363636}
.screen img{width:930px;display:block}
.open{position:absolute;left:0;right:0;bottom:0;overflow:hidden}.open img{position:absolute;display:block}
.sheet{position:absolute;left:50px;top:660px;width:1190px;filter:drop-shadow(0 -14px 50px rgba(0,0,0,.45))}
.wm{position:absolute;left:345px;bottom:90px;width:600px;height:200px;-webkit-mask:center/contain no-repeat}
.isle{position:absolute;left:50%;top:24px;width:270px;height:78px;margin-left:-135px;border-radius:40px;background:#000}
.time{position:absolute;left:112px;top:36px;font-size:38px;font-weight:700;color:#fff}
.sys{position:absolute;right:84px;top:44px;height:34px}
.home{position:absolute;left:50%;bottom:18px;width:300px;height:11px;margin-left:-150px;border-radius:6px;background:${x.scene === 'whole' ? '#000' : '#fff'}}
</style><body><div class="k">${x.k}</div><h1>${x.h}</h1><p>${x.p}</p>
${(x.open || x.sheet ? bare : phone)(x, 'data:image/png;base64,' + shot.toString('base64'))}</body></html>`;

(async () => {
  const sim = process.argv[2];
  if (!sim) { console.error('usage: node scripts/appstore/build.cjs <sim-dir>'); process.exit(1); }
  const shots = await shoot(sim, PICTURES.map(x => x.scene));
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1290, height: 2796 }, deviceScaleFactor: 1 });
  fs.mkdirSync(OUT, { recursive: true });
  const done = [];
  for (const x of PICTURES) {
    await page.setContent(html(x, shots[x.scene]));
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]));
    // Copy that runs past the margin is a picture to fix, not to ship.
    const over = await page.evaluate(() => [...document.querySelectorAll('h1,p')].filter(e => e.getBoundingClientRect().right > 1230).map(e => e.textContent));
    if (over.length) throw new Error(x.file + ': too wide: ' + over.join(' / '));
    const f = path.join(OUT, `istanbulite-${x.file}.png`);
    await page.screenshot({ path: f, type: 'png' });
    done.push(f);
  }
  await page.setViewportSize({ width: 1974, height: 700 });
  await page.setContent('<style>body{margin:0;display:flex;gap:6px;background:#fff}img{height:700px;width:324px}</style>' + done.map(f => `<img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">`).join(''));
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
  await page.screenshot({ path: path.join(OUT, '_overview.png') });
  await browser.close();
  console.log(done.length + ' pictures -> ' + OUT);
})().catch(e => { console.error(e.message); process.exit(1); });
