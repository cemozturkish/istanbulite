// Serves the repo to the two drawing scripts: masks and fetch() need http.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
module.exports = (run) => {
  const srv = http.createServer((q, a) => {
    const f = path.join(ROOT, path.normalize(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(a);
  }).listen(0, '127.0.0.1', async () => {
    try { await run(`http://127.0.0.1:${srv.address().port}/brand/instagram-sabit/`); }
    catch (e) { console.error(e); process.exitCode = 1; }
    srv.close();
    process.exit();
  });
};
