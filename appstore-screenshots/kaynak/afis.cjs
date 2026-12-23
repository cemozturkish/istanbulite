// node afis.cjs <screens folder> <out folder>   lays the screens of cek.cjs
// out as the App Store photos: iPhone 6.9" (1290x2796), iPad 13" (2064x2752).
// The screens are expected in <screens>/iphone and <screens>/ipad.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const app = require('./uygulama.cjs');
const PAPER = { bg: '#f3f3f1', ink: '#0d0d0d', sub: '#555', red: '#ba3630' };
const DARK = { bg: '#383838', ink: '#fff', sub: '#c4c4c4', red: '#ff7b6e' };
const RED = { bg: '#ba3630', ink: '#fff', sub: '#ffe3df', red: '#ffd2cc' };
const EARTH = { bg: '#2e2117', ink: '#f3e3cb', sub: '#cdb595', red: '#e07a35' };

const P = {
  harita: ['İstanbulite', 'Bu hafta\nşehirde ne var?', 'Etkinlikler haritada, seninkiler ajandanda.'],
  bulusma: ['Buluşmalar', 'Bu akşam\nkim geliyor?', 'Gidiyorum de. Cevap vermeyeni dürt: “Geliyor musun?”'],
  petek: ['Petek', 'Yan yana büyüyen\nbir petek.', 'Takipçi yok, DM yok. Arkadaşına linki gönder, yanına yerleşsin.'],
  not: ['Notlar', 'Haritaya\nbir not bırak.', '24 saat durur. Görenler altına yazar.'],
  plan: ['Planlar', 'Bir yere\ngidiyorum.', 'Planını yaz, kimin göreceğini sen seç.'],
  guncel: ['Güncel', 'Ne zaman\nolmuştu?', 'Dokuz kart, dört doğru. Sağa ya da sola kaydır.'],
  sozcel: ['Sözcel', 'Her gün\nyeni bir kelime.', 'Günün sözcüsü seçer, bütün şehir çözer.'],
  profil: ['Profil', 'Burada tanı,\ndışarıda buluş.', 'Düzenlediği etkinlikler, dereceleri ve çay içmek için bir sebebi.'],
};
const SETS = {
  iphone: { w: 1290, h: 2796, list: [['harita', PAPER], ['bulusma', DARK], ['petek', RED], ['not', PAPER], ['plan', DARK], ['guncel', PAPER], ['sozcel', RED], ['profil', PAPER], ['disarida', EARTH]] },
  ipad: { w: 2064, h: 2752, list: [['harita', PAPER], ['bulusma', DARK], ['not', RED], ['guncel', PAPER], ['sozcel', DARK], ['profil', PAPER], ['disarida', EARTH]] },
};

const ICONS = (c) => `<svg viewBox="0 0 78 14" fill="${c}"><rect x="0" y="8" width="3.4" height="5" rx="1"/><rect x="5" y="6" width="3.4" height="7" rx="1"/><rect x="10" y="3.5" width="3.4" height="9.5" rx="1"/><rect x="15" y="1" width="3.4" height="12" rx="1"/>
<g fill="none" stroke="${c}" stroke-width="2"><path d="M25.5 5.2a10.4 10.4 0 0 1 14 0"/><path d="M28.4 8.3a6.2 6.2 0 0 1 8.2 0"/></g><path d="M32.5 13l2.5-2.7a3.6 3.6 0 0 0-5 0z"/>
<rect x="47.5" y="1.5" width="24" height="11" rx="3.4" fill="none" stroke="${c}" opacity=".45"/><rect x="49.2" y="3.2" width="20.6" height="7.6" rx="2"/><path d="M73 5v4c1.2-.4 1.8-1.1 1.8-2S74.200 5.400 73 5z" opacity=".5"/></svg>`;

// The device's own chrome, in points of its screen (iPhone 402x874, iPad 1032x1376).
const device = (kind, src, light) => kind === 'iphone' ? `
  <div class="dev iphone"><div class="scr"><img src="${src}">
    <b class="time" style="left:56px;top:21px;font-size:17px">9:41</b><i class="isl"></i>
    <span class="ic" style="right:33px;top:25px;width:78px">${ICONS('#fff')}</span>
    <i class="bar" style="width:140px;height:5px;bottom:8px;background:${light ? '#111' : '#fff'}"></i></div></div>` : `
  <div class="dev ipad"><div class="scr"><img src="${src}">
    <i class="bar" style="width:300px;height:5px;bottom:7px;background:${light ? '#111' : '#fff'}"></i></div></div>`;

const page = (kind, set, name, c, src) => {
  const pad = kind === 'ipad', end = name === 'disarida', k = pad ? 1 : 0;
  // scale: device points -> photo pixels; where the device's screen starts.
  const s = pad ? (end ? 1.62 : 1.46) : (end ? 2.36 : 2.224), top = pad ? (end ? 900 : 628) : (end ? 1370 : 720);
  const [kick, head, sub] = P[name] || [];
  return `<!doctype html><html lang="tr"><meta charset="utf-8"><style>
  @font-face{font-family:Inter;src:url(/assets/fonts/inter-latin.woff2);font-weight:100 900;unicode-range:U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}
  @font-face{font-family:Inter;src:url(/assets/fonts/inter-latin-ext.woff2);font-weight:100 900;unicode-range:U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF}
  *{box-sizing:border-box;margin:0}body{width:${set.w}px;height:${set.h}px;overflow:hidden;position:relative;background:${c.bg};color:${c.ink};font-family:Inter;-webkit-font-smoothing:antialiased}
  .txt{position:absolute;left:${pad ? 150 : 102}px;right:${pad ? 150 : 102}px;top:${pad ? 118 : 138}px}
  .k{display:flex;align-items:center;gap:${pad ? 44 : 36}px;font-weight:800;font-size:${pad ? 38 : 35}px;letter-spacing:.2em;text-transform:uppercase;color:${c.red};white-space:nowrap}
  .k:after{content:"";flex:1;height:6px;background:${c.ink}}
  h1{font-weight:900;font-size:${pad ? 116 : 124}px;line-height:1.04;letter-spacing:-.045em;margin-top:${pad ? 34 : 42}px;white-space:pre-line}
  p{font-weight:500;font-size:${pad ? 48 : 47}px;line-height:1.34;color:${c.sub};margin-top:${pad ? 22 : 28}px;text-wrap:balance}
  .end{position:absolute;inset:0;text-align:center}.end .wm{position:relative;margin:${pad ? 150 : 300}px auto 0;width:${pad ? 760 : 740}px;aspect-ratio:1160/272}
  .wm i{position:absolute;inset:0;-webkit-mask:var(--m) center/100% 100% no-repeat}
  .end h1{font-size:${pad ? 200 : 206}px;line-height:.98;margin-top:${pad ? 60 : 130}px${pad ? ';white-space:normal' : ''}}.end p{margin:${pad ? 40 : 46}px auto 0;max-width:${pad ? 1500 : 960}px}
  .dev{position:absolute;left:50%;top:${top}px;transform:translateX(-50%) scale(${s});transform-origin:50% 0;background:#0a0a0a;box-shadow:0 0 0 1.500px #5a5a5a,0 14px 46px rgba(0,0,0,.34)}
  .iphone{padding:13px;border-radius:69px;margin-top:-29px}.iphone .scr{width:402px;height:874px;border-radius:56px}
  .ipad{padding:22px;border-radius:44px;margin-top:-34px}.ipad .scr{width:1032px;height:1376px;border-radius:24px}
  .scr{position:relative;overflow:hidden;background:#383838}.scr img{display:block;width:100%;height:100%}.scr>*{position:absolute}.scr>img{position:static}
  .time{color:#fff;font-weight:600;line-height:1}.isl{left:50%;top:13px;width:124px;height:36px;border-radius:18px;background:#000;transform:translateX(-50%)}
  .ic svg{display:block;width:100%}.bar{left:50%;transform:translateX(-50%);border-radius:3px}
  </style>${end ? `<div class="end"><div class="wm"><i style="--m:url(/assets/social/wordmark-ring.png);background:#120b06"></i><i style="--m:url(/assets/social/wordmark-fill.png);background:#c9571a"></i></div>
    <h1>Hayat${pad ? ' ' : '\n'}dışarıda.</h1><p>Seni ekranda tutmak için değil, sokağa çıkarmak için.</p></div>`
    : `<div class="txt"><div class="k">${kick}</div><h1>${head}</h1><p>${sub}</p></div>`}${device(kind, src, name === 'petek')}</html>`;
};

(async () => {
  const [shots, out] = process.argv.slice(2);
  const server = await app.serve(), base = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch();
  for (const [kind, set] of Object.entries(SETS)) {
    const dir = path.join(out, kind);
    fs.mkdirSync(dir, { recursive: true });
    const p = await browser.newPage({ viewport: { width: set.w, height: set.h } });
    for (const [i, [name, c]] of set.list.entries()) {
      const src = 'data:image/png;base64,' + fs.readFileSync(path.join(shots, kind, (name === 'disarida' ? 'gece' : name) + '.png')).toString('base64');
      const html = page(kind, set, name, c, src);
      await p.route('**/afis', (r) => r.fulfill({ contentType: 'text/html', body: html }));
      await p.goto(base + 'afis');
      await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((x) => x.decode())); });
      await p.screenshot({ path: path.join(dir, `istanbulite-${String(i + 1).padStart(2, '0')}-${name}.png`) });
      await p.unroute('**/afis');
    }
    await p.close();
  }
  await browser.close(); server.close();
})();
