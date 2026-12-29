// Builds the simulation of the first-time cards and of the week's / month's
// results: the app's own files, unchanged, over a made-up database.
//
//   node scripts/simulasyon/build.cjs <out-dir>
//
// telefonlar.html in the same folder is the other simulation: the same app
// on every phone it is opened on, as the app and as the website. Its wall of
// pictures is taken by shoot.cjs, after this.
//
// Serve <out-dir> (any static server) and open index.html. Re-run it after
// changing the app: what it shows is whatever the app's files say now.
// The one thing read from the live site is the published palette
// (site_palette, public), so the colours are the members' own.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const OUT = process.argv[2] && path.resolve(process.argv[2]);
if (!OUT) { console.error('usage: node scripts/simulasyon/build.cjs <out-dir>'); process.exit(1); }
const APP = path.join(OUT, 'app');
fs.rmSync(APP, { recursive: true, force: true });
fs.mkdirSync(APP, { recursive: true });

const PAGES = ['index.html', 'project.html', 'sozcel.html', 'guncel.html', 'ikilem.html', 'tumcel.html', 'bulmaca.html', 'gizlilik.html'];
const CDN = /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2"><\/script>/;

// Files the pages name, followed through scripts and stylesheets.
const seen = new Set();
function take(rel) {
  rel = rel.replace(/[?#].*$/, '');
  if (seen.has(rel) || /\.(m4a|md)$/.test(rel)) return;
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src) || !fs.statSync(src).isFile()) return;
  seen.add(rel);
  const dst = path.join(APP, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (!/\.(html|js|css)$/.test(rel)) { fs.copyFileSync(src, dst); return; }
  let text = fs.readFileSync(src, 'utf8');
  for (const m of text.matchAll(/["'`(]([\w./-]+\.(?:js|css|png|jpg|svg|json|txt|woff2))(?:\?v=\d+)?["'`)]/g)) take(m[1]);
  if (/\.(html|css)$/.test(rel)) {
    // A frame has no notch, so the phone's insets are handed in as variables
    // (sim-client.js). Inside a custom property WebKit does not resolve env()
    // at all, and neither does this.
    text = text.replace(/(--[\w-]+:[^;{}]*?)env\(safe-area-inset-(?:top|bottom)[^)]*\)/g, '$10px')
      .replace(/env\(safe-area-inset-(top|bottom)[^)]*\)/g, 'var(--sim-$1, 0px)');
  }
  if (rel.endsWith('.html')) {
    const page = path.basename(rel, '.html');
    if (page !== 'gizlilik') {
      if (!CDN.test(text)) throw new Error(rel + ': the supabase script tag was not found');
      text = text.replace(CDN, '').replace(/<head>/, '<head>\n  <script src="sim-client.js" data-page="' + page + '"></script>');
    }
  }
  if (rel === 'project.html') {
    // The agenda only comes up for a real finger, so the simulator is
    // given the function the finger ends in.
    if (!text.includes('window.__fb = {')) throw new Error('project.html: window.__fb was not found');
    text = text.replace('window.__fb = {', 'window.__fb = { simAgenda() { agendaTo(1); },');
  }
  fs.writeFileSync(dst, text);
}

(async () => {
  PAGES.forEach(take);
  for (let i = 1; i <= 10; i++) take(`assets/loading/logo-dark-mono-${String(i).padStart(2, '0')}.jpg`);
  let palette = null;
  try {
    const src = fs.readFileSync(path.join(ROOT, 'palette.js'), 'utf8');
    const url = /SB_URL = '([^']+)'/.exec(src)[1], key = /SB_KEY = '([^']+)'/.exec(src)[1];
    const res = await fetch(url + '/rest/v1/site_palette?id=eq.live&select=overrides', { headers: { apikey: key, Authorization: 'Bearer ' + key } });
    palette = res.ok ? ((await res.json())[0] || {}).overrides || null : null;
  } catch (e) { console.warn('live palette not read (' + e.message + '); using the stylesheets alone'); }
  fs.writeFileSync(path.join(APP, 'sim-client.js'),
    'window.__simPalette = ' + JSON.stringify(palette) + ';\n' + fs.readFileSync(path.join(__dirname, 'sim-client.js'), 'utf8'));
  for (const f of ['index.html', 'sim-db.js', 'drive.js', 'sim.js', 'telefonlar.html', 'telefonlar.js', 'devices.js']) fs.copyFileSync(path.join(__dirname, f), path.join(OUT, f));
  console.log(seen.size + ' app files -> ' + OUT + (palette ? ', live palette' : ''));
})();
