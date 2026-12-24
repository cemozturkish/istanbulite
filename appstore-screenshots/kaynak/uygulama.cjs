// Runs the real app (project.html, as the iOS app shows it) in Chromium on
// the invented city of veri.cjs. Every request leaving localhost is answered
// here or dropped, so a photo can never touch the live database.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const veri = require('./veri.cjs');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain' };
// @supabase/supabase-js's browser build; see README.md for where it comes from.
const SUPABASE_JS = process.env.SUPABASE_JS;

exports.serve = () => new Promise((ok) => {
  const s = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': (TYPES[path.extname(f)] || 'application/octet-stream') + (/html|js|css|txt|json/.test(f) ? '; charset=utf-8' : '') });
    fs.createReadStream(f).pipe(r);
  }).listen(0, '127.0.0.1', () => ok(s));
});

// One app, open and settled. `when` is an İstanbul wall-clock time.
exports.open = async (browser, port, { when, size, dpr, insets, board, palette = 'mono' }) => {
  const now = new Date(when + '+03:00'), db = veri(now);
  db.tables.profiles[0].palette_pref = palette;
  // A game already under way, the way another device would have left it.
  db.tables.game_state = board ? [{ user_id: db.me.id, game: board.game, date: db.seed(), state: board.state }] : [];
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const exp = Math.floor(now.getTime() / 1000) + 86400 * 30;
  const session = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: db.me.id, exp, role: 'authenticated' })}.x`, refresh_token: 'x', token_type: 'bearer', expires_in: 86400 * 30, expires_at: exp, user: db.me };
  await ctx.addInitScript(({ now, session, palette, uid, week, month }) => {
    const D = Date, off = now - D.now();
    window.Date = new Proxy(D, {
      construct: (T, a, N) => Reflect.construct(T, a.length ? a : [T.now() + off], N === window.Date ? T : N),
      apply: (T) => new T(T.now() + off).toString(),
      get: (T, k) => (k === 'now' ? () => T.now() + off : T[k]),
    });
    const noop = () => Promise.resolve({});
    window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { getInfo: () => Promise.resolve({ build: '16', version: '1.09' }), getLaunchUrl: noop, addListener: noop } } };
    if (window === window.top && !sessionStorage.primed) {
      sessionStorage.primed = '1';
      const put = { 'sb-fgxispjoiynnoqitwpks-auth-token': JSON.stringify(session), istanbulite_palette_pref: palette,
        ['ist_whatsnew_' + uid]: '999', ist_game_sfx: 'off', istanbulite_week_seen: week, istanbulite_month_seen: month };
      Object.entries(put).forEach(([k, v]) => localStorage.setItem(k, v));
    }
  }, { now: now.getTime(), session, palette, uid: db.me.id,
    // Last week's and last month's results have been shown already.
    week: db.iso(-((new Date(now.getTime() + 3 * 3600000).getUTCDay() + 6) % 7)), month: db.iso(0).slice(0, 8) + '01' });
  const page = await ctx.newPage();
  const missing = new Set();
  await ctx.route((u) => u.hostname !== '127.0.0.1', async (route) => {
    const q = route.request(), u = new URL(q.url());
    const head = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
    const json = (body, status = 200, more) => route.fulfill({ status, headers: Object.assign({ 'content-type': 'application/json' }, head, more), body: q.method() === 'HEAD' ? '' : JSON.stringify(body) });
    if (u.hostname === 'cdn.jsdelivr.net' && /supabase-js/.test(u.pathname)) return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(SUPABASE_JS) });
    if (u.pathname.endsWith('/app-version.json')) return json({ ios: { min_build: 1 } });
    if (!u.hostname.endsWith('supabase.co')) return route.abort();
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: head });
    if (u.pathname === '/auth/v1/user') return json(db.me);
    if (u.pathname.startsWith('/auth/')) return json(session);
    const m = u.pathname.match(/^\/rest\/v1\/(rpc\/)?(\w+)$/);
    if (!m) return json({}, 404);
    if (m[1]) {
      if (!db.rpcs[m[2]]) { missing.add('rpc ' + m[2]); return json({ code: 'PGRST202', message: 'no such function' }, 404); }
      return json(db.rpcs[m[2]](q.postDataJSON() || {}));
    }
    if (!['GET', 'HEAD'].includes(q.method())) return json([], 201);
    if (!db.tables[m[2]]) missing.add(m[2]);
    const { rows, total } = db.rest(m[2], u.searchParams);
    const one = /pgrst\.object/.test(q.headers().accept || '');
    if (one && rows.length !== 1) return json({ code: 'PGRST116', details: 'The result contains 0 rows', message: '' }, 406);
    return json(one ? rows[0] : rows, 200, { 'content-range': `0-${Math.max(0, rows.length - 1)}/${total}` });
  });
  page.on('pageerror', (e) => console.error('  [page]', e.message));
  if (process.env.VERBOSE) page.on('console', (c) => ['error', 'warning'].includes(c.type()) && console.error('  [console]', c.text().slice(0, 200)));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
  await page.goto(`http://127.0.0.1:${port}/project.html`);
  await page.waitForFunction(() => window.__fb && window.__fb.ready, null, { timeout: 30000 });
  await page.waitForFunction(() => document.querySelectorAll('.ist-hive-cell').length > 6, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(3500);
  return { page, ctx, db, missing };
};
