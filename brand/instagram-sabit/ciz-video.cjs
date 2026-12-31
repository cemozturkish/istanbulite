// Films the three pinned posts (hareket.js) as looping 1080×1920 Reels, 30fps:
// the still's own 1080×1440 is the middle of one, which is what the profile shows.
// BEST=1 is for the ones to post: lossless frames, lighter compression, slower.
// ONLY=0 (1, 2) films one of them.
//   FFMPEG=/path/to/ffmpeg node brand/instagram-sabit/ciz-video.cjs <out-dir> [seconds…]
// With seconds given it only takes those frames, as PNGs, to look at.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { chromium } = require('playwright');
const serve = require('./sunucu.cjs');
const [OUT, ...AT] = process.argv.slice(2);
const BEST = !!process.env.BEST;
if (!OUT) { console.error('usage: ciz-video.cjs <out-dir> [seconds…]'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
serve(async (base) => {
  const b = await chromium.launch();
  await Promise.all((process.env.ONLY ? [+process.env.ONLY] : [0, 1, 2]).map(async (i) => {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    p.on('pageerror', e => { console.error(e); process.exit(1); });
    await p.goto(base + 'kaynak.html?video&renkli&koyu&ust&alcak&reels', { waitUntil: 'networkidle' });
    await p.waitForSelector('body[data-ready]');
    await p.evaluate(() => document.fonts.ready);
    // Only this post stands on the page; seek() still finds it by its place.
    await p.evaluate(i => document.querySelectorAll('.p').forEach((s, k) => { s.style.display = k === i ? '' : 'none'; }), i);
    const slug = await p.evaluate(i => document.querySelectorAll('.p')[i].dataset.slug, i);
    const shot = async (t, o) => { await p.evaluate(([i, t]) => seek(i, t), [i, t]); return p.screenshot(o); };
    if (AT.length) { for (const t of AT) await shot(+t, { path: path.join(OUT, `${slug}-${t}.png`) }); return; }
    const n = Math.round(30 * await p.evaluate(i => DUR[i], i));
    const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', BEST ? 'png' : 'mjpeg', '-i', '-',
      '-vf', `scale=${BEST ? '' : 'in_color_matrix=bt601:'}in_range=pc:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', BEST ? '8' : '15', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(OUT, slug + '.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise(r => ff.on('close', r));
    for (let f = 0; f < n; f++) if (!ff.stdin.write(await shot(f / 30, BEST ? { type: 'png' } : { type: 'jpeg', quality: 98 }))) await new Promise(r => ff.stdin.once('drain', r));
    ff.stdin.end();
    if (await done) throw new Error('ffmpeg failed on ' + slug);
  }));
  await b.close();
});
