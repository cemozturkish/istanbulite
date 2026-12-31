// The ilçe layer's simulation: a phone drawn from scratch in the app's own
// hand, to try where the ilçe could stand before anything in the app changes.
// Nothing here is the app; only the drawings, the avatars and the type are.
//
//   python3 scripts/make-ilce-maps.py        (writes ilceler.json)
//   node scripts/simulasyon/ilce/build.cjs <out-dir>
const fs = require('fs'), path = require('path');
const HERE = __dirname, ROOT = path.join(HERE, '..', '..', '..');
const OUT = process.argv[2] && path.resolve(process.argv[2]);
if (!OUT) { console.error('usage: node scripts/simulasyon/ilce/build.cjs <out-dir>'); process.exit(1); }
fs.mkdirSync(path.join(OUT, 'app'), { recursive: true });
for (const f of ['index.html', 'ilce.css', 'ilce.js', 'harita.js', 'ilceler.json']) fs.copyFileSync(path.join(HERE, f), path.join(OUT, f));
// The logo's strokes: logo-dark-mono-01.jpg with its light turned into alpha.
fs.copyFileSync(path.join(HERE, 'logo-line-mask.png'), path.join(OUT, 'app', 'logo-line-mask.png'));
for (const f of ['avatar.js', 'assets/map/istanbul-map-vector.json', 'assets/fonts/inter-latin.woff2', 'assets/fonts/inter-latin-ext.woff2',
  'assets/loading/logo-fill-mask.png', 'assets/loading/logo-outline-mask.png', 'assets/ist-mark-letters.png', 'assets/ist-mark-outline.png'])
  fs.copyFileSync(path.join(ROOT, f), path.join(OUT, 'app', path.basename(f)));
console.log('-> ' + OUT);
