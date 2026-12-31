// Films the New Year story (hikaye.html), 1080×1920, 30fps, lossless frames.
//   node brand/instagram-yeni-yil/ciz-hikaye.cjs <out-dir> [seconds…]
// With seconds given it only takes those frames, as PNGs.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { chromium } = require('playwright');
const [OUT, ...AT] = process.argv.slice(2);
if (!OUT) { console.error('usage: ciz-hikaye.cjs <out-dir> [seconds…]'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
require('../instagram-sabit/sunucu.cjs')(async (base) => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => { console.error(e); process.exit(1); });
  await p.goto(base.replace('instagram-sabit', 'instagram-yeni-yil') + 'hikaye.html', { waitUntil: 'networkidle' });
  await p.waitForSelector('body[data-ready]');
  await p.evaluate(() => document.fonts.ready);
  const shot = async (t, o) => { await p.evaluate(t => seek(t), t); return p.screenshot(o); };
  if (AT.length) for (const t of AT) await shot(+t, { path: path.join(OUT, `hikaye-${t}.png`) });
  else {
    const n = 30 * await p.evaluate(() => DUR);
    const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
      '-vf', 'scale=in_range=pc:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '10', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(OUT, 'yeni-yil-hikaye.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise(r => ff.on('close', r));
    for (let f = 0; f < n; f++) if (!ff.stdin.write(await shot(f / 30, { type: 'png' }))) await new Promise(r => ff.stdin.once('drain', r));
    ff.stdin.end();
    if (await done) throw new Error('ffmpeg failed');
  }
  await b.close();
});
