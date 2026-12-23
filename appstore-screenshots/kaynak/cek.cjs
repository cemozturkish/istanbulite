// node cek.cjs <iphone|ipad> <out folder> [screen …]   photographs the app's screens.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const app = require('./uygulama.cjs'), screens = require('./ekranlar.cjs');
const DEVICES = {
  iphone: { size: { width: 402, height: 874 }, dpr: 3, insets: { top: 62, bottom: 34, left: 0, right: 0 } },
  ipad: { size: { width: 1032, height: 1376 }, dpr: 2, insets: { top: 24, bottom: 20, left: 0, right: 0 } },
};
const GUN = process.env.GUN || '2026-12-23';     // the day the photos are taken on
(async () => {
  const [device, out, ...only] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const server = await app.serve(), browser = await chromium.launch({ args: ['--lang=tr-TR'], env: Object.assign({}, process.env, { LANG: 'tr_TR.UTF-8', LANGUAGE: 'tr' }) });
  const todo = Object.entries(screens).filter(([k]) => !only.length || only.includes(k));
  const one = async ([name, s]) => {
    const o = await app.open(browser, server.address().port, Object.assign({}, DEVICES[device], { when: `${GUN}T${s.at}:00`, board: s.board, palette: s.palette }));
    o.page.setDefaultTimeout(8000);
    try { await s.do(o.page, o.db); console.log('✓', name); } catch (e) { process.exitCode = 1; console.error('✗', name, e.message.split('\n')[0]); }
    await o.page.screenshot({ path: path.join(out, name + '.png') });
    await o.ctx.close();
  };
  // Three at a time: every app is a full page with a WebGL sea on it.
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) await one(todo.shift()); }));
  await browser.close(); server.close();
})();
