// Stands the real app (the simulation's build, scripts/simulasyon) on a made-up
// city and photographs it at an iPhone's own size, one picture per scene.
// Everybody in the pictures is invented. Used by build.cjs.
const http = require('http');
const fs = require('fs');
const path = require('path');

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2' };
const PHONE = { width: 430, height: 932 };
const INSETS = { top: 59, bottom: 34 };

function serve(dir) {
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/host') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end(`<!DOCTYPE html><meta charset="utf-8"><script>
        window.IstDate = { parseYMD: (s) => { const p = String(s).split('-').map(Number); return p.length === 3 ? new Date(p[0], p[1] - 1, p[2]) : null; }, now: () => new Date() };
        </script><script src="/app/scoreboard.js"></script><script src="/sim-db.js"></script>`);
    }
    const f = path.join(dir, path.normalize(p));
    if (!f.startsWith(dir) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// Runs in the host page: the simulation's world, dressed for the pictures.
async function world(o) {
  const S = window.IstSim, ME = S.ME;
  const uid = (n) => 'b0000000-0000-4000-8000-' + String(n).padStart(12, '0');
  const HAIR = ['short', 'long', 'curly-long', 'buzz', 'long', 'short', 'curly-long'];
  await S.start({
    at: o.at, fast: true, petek: 'friends', lang: 'tr', palette: o.palette || 'mono', games: ['sozcel', 'guncel', 'tumcel'],
    hair: [null, 'short', 'long', 'curly-long', 'buzz'], shirt: [null, 'black'], seen: o.seen,
    league: { from: '2026-11-16', to: '2027-01-03', me: [0.8, 0.85], want: (x) => x.me === 3 },
    local: { istanbulite_palette: o.palette || 'mono', istanbulite_lang_pref: 'default', istanbulite_week_seen: '2027-01-04', istanbulite_month_seen: '2027-01-01' },
  });
  const db = S.client.from;
  const set = (t, id, v) => db(t).update(v).eq('id', id);
  // Faces, by name: the same person is the same person in every picture.
  const FACE = { 1: ['long', null], 2: ['short', 'black'], 3: ['curly-long', null], 4: ['buzz', 'black'], 5: ['long', 'black'], 6: ['short', null], 7: ['curly-long', 'black'],
    8: ['buzz', null], 9: ['long', null], 10: ['short', 'black'], 11: ['curly-long', null], 12: ['buzz', 'black'], 13: ['long', 'black'], 14: ['short', null], 15: ['curly-long', 'black'], 16: ['short', 'black'],
    17: ['long', null], 18: ['buzz', null], 19: ['curly-long', null], 20: ['short', null], 21: ['long', 'black'], 22: ['buzz', 'black'], 23: ['curly-long', 'black'], 24: ['short', 'black'] };
  for (const [n, [h, s]] of Object.entries(FACE)) await set('profiles', uid(n), { avatar_hair: h, avatar_shirt: s, avatar_accessory: null });
  await set('profiles', ME, {
    first_name: 'Deniz', last_name: 'Aksoy', neighborhood: 'kadikoy', birth_place: 'uskudar', joined_at: '2026-11-02T10:00:00Z',
    avatar_hair: 'curly-long', avatar_shirt: 'black', avatar_accessory: null,
    cover_badges: [{ id: 'kizkulesi', slot: 0 }, { id: 'boga', slot: 1 }, { id: 'haftabirincisi', slot: 2 }, { id: 'burc-balik', slot: 3 }],
    profile_tags: ['vapur', 'çay', 'tavla', 'fotoğraf'],
    profile_prompts: [{ q: 'pazar', a: 'Vapurla karşıya, simit elde, dönüş belli değil.' }, { q: 'cay', a: 'Tavlada yenilmek istiyorsan.' }, { q: 'yokus', a: 'Kuzguncuk’ta, İcadiye’den yukarı.' }],
  });
  await set('events', 'e1', { title: 'Galata’da plak gecesi', neighborhood: 'beyoglu', event_date: o.day + 'T20:00:00+03:00', description: 'Herkes bir plak getiriyor, sırayla dinliyoruz.', kefil_id: uid(1) });
  await set('events', 'e4', { title: 'Sahilde yürüyüş', neighborhood: 'besiktas' });
  if (o.played) for (const [game, attempts, guesses] of [['sozcel', 3, [['absent', 'absent', 'absent', 'present', 'absent'], ['correct', 'correct', 'absent', 'correct', 'absent'], Array(5).fill('correct')]], ['guncel', 1, [['correct', 'absent', 'correct'], ['absent', 'absent', 'correct'], ['absent', 'correct', 'absent']]]])
    await db('game_results').insert({ user_id: ME, neighborhood: 'kadikoy', game, date: o.day.split('-').map(Number).join('-'), won: true, attempts, guesses });
  // Who is coming, on the kefil's own petek.
  await db('event_rsvps').delete().eq('event_id', 'e1'); await db('event_interest').delete().eq('event_id', 'e1');
  for (const n of [2, 4, 7]) await db('event_rsvps').insert({ event_id: 'e1', user_id: uid(n) });
  if (o.going) { await db('event_rsvps').insert({ event_id: 'e1', user_id: ME }); await db('event_interest').insert({ event_id: 'e1', user_id: ME, verdict: 'yes' }); }
  // A petek as it stands a few weeks in: the simulation's ten, and the rest of the city.
  const more = [[1, -3, 16], [2, -3, 9], [0, -3, 20], [3, -3, 11], [0, -2, 12], [-1, -2, 13], [-2, 0, 15], [-1, 0, 17], [2, 0, 18], [0, 1, 19], [1, 1, 21], [-2, 2, 22], [-1, 2, 23], [0, 2, 24]];
  const rpc = S.client.rpc;
  S.client.rpc = async (name, args) => {
    const res = await rpc(name, args);
    if (name !== 'hive_map' || !o.big) return res;
    const { data: ps } = await db('profiles').select('*');
    for (const [q, r, n] of more) {
      if (res.data.some(c => c.q === q && c.r === r)) continue;
      const p = ps.find(x => x.id === uid(n));
      if (res.data.some(c => c.member_id === p.id)) continue;
      res.data.push(Object.assign({}, res.data[0], { member_id: p.id, q, r, first_name: p.first_name, neighborhood: p.neighborhood, avatar_hair: p.avatar_hair, avatar_shirt: p.avatar_shirt, avatar_accessory: p.avatar_accessory, joined_at: p.joined_at, bonded: (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2 === 1 }));
    }
    return res;
  };
}

// For a picture with no phone in it: the app's furniture out of the way and
// its paper see-through, so the drawing itself stands on the picture's ground.
const BARE = `html, body, .fb, .fb.fb-home-on, .fb-whole-scrim { background: transparent !important; }
  #ist-pc-mount, nav, header, .fb-logo-btn, #fb-levels, #fb-home-adds, #fb-evdrawer, #fb-home-games, #fb-evpager, #fb-gcap, .fb-sea, .fb-whole-scrim, .fb-reset { opacity: 0 !important; }`;
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const inGame = (page) => page.frames().find(f => /sozcel|guncel/.test(f.url()));
const tapGame = (page, g) => page.click(`#fb-home-games [data-game="${g}"]`);

// What each picture shows, reached by the presses a member would make.
const SCENES = {
  // Neither shore steps aside for the card here, and the card hangs under its
  // mark: the picture is the city, both sides of it.
  city: { going: true, patch: (t) => t.replace(/const VMAP_OPEN = \{[\s\S]*?\n\};/, 'const VMAP_OPEN = { w: { w: [0, 0], e: [0, 0] }, e: { w: [0, 0], e: [0, 0] } };'),
    last: (p) => p.evaluate(() => {
      const c = document.getElementById('fb-evcard'), d = document.querySelector('#fb-home-dots [data-k="c"][data-d="beyoglu"]');
      const b = c.getBoundingClientRect(), m = d.getBoundingClientRect();
      c.style.translate = `${215 - (b.left + b.width / 2)}px ${m.bottom + 46 - b.top}px`;
    }), scale: 5, bare: BARE + ' #fb-map { opacity: 0 !important; } #fb-vmap, .fbv-shore, #fb-home-dots .dim { opacity: 1 !important; }', drive: async (p) => {
    await p.evaluate(() => window.__fb.homeStop(-1)); await wait(900);
    await p.click('#fb-home-dots [data-k="c"][data-d="beyoglu"]'); await wait(2600);
  } },
  event: { big: true, drive: async (p) => {
    await p.evaluate(() => window.__fb.homeStop(-1)); await wait(900);
    await p.click('#fb-home-dots [data-k="c"][data-d="beyoglu"]'); await wait(2600);
  }, going: true },
  call: { drive: async (p) => {
    await p.locator('#fb-petek button.ist-hive-cell:not([data-member-id]):not([data-me]):not([disabled])').first().click();
    await p.waitForSelector('#hc-stage'); await wait(3400);
  } },
  whole: { big: true, scale: 5, bare: BARE,
    last: (p) => p.evaluate(() => document.querySelectorAll('.ist-hive-cell').forEach(c => { if (c.getBoundingClientRect().top < 182) c.style.visibility = 'hidden'; })),
    drive: async (p) => { await p.evaluate(() => window.__fb.openPetek()); await wait(3500); } },
  game: { drive: async (p) => {
    await p.evaluate(() => window.__fb.homeStop(1)); await wait(900);
    await tapGame(p, 'sozcel'); await wait(2500);
    const f = inGame(p);
    await f.click('#szi-go'); await wait(1600);
    for (const w of ['KALEM', 'DEMİR']) {
      const keys = await f.evaluate((w) => { const b = document.querySelectorAll('#syl-board .letter-box'); return [...w].filter((_, i) => !b[i].classList.contains('correct')); }, w);
      for (const k of [...keys, 'GİR']) { await f.evaluate((k) => [...document.querySelectorAll('#keyboard .key')].find(b => b.textContent.trim() === k).click(), k); await wait(130); }
      await wait(2600);
    }
    await wait(1200);
  } },
  profile: { played: true, scale: 4, bare: 'nav, header, .fb-logo-btn { opacity: 0 !important; }', clip: '.ist-sheet-overlay.open .ist-sheet', drive: async (p) => { await p.click('#ist-pc-me'); await wait(2500); } },
};

async function shoot(simDir, only, onShot) {
  const { chromium } = require('playwright');
  const srv = await serve(path.resolve(simDir)), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const out = {};
  const one = async ([name, sc]) => {
    const ctx = await browser.newContext({ viewport: PHONE, deviceScaleFactor: sc.scale || 3, isMobile: true, hasTouch: true, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
    ctx.setDefaultTimeout(8000);
    const host = await ctx.newPage();
    await host.goto(base + '/host');
    const src = fs.readFileSync(path.join(__dirname, '..', '..', 'onboarding.js'), 'utf8');
    const seen = [...new Set([...src.matchAll(/^\s+'?([a-z][\w.]*)'?:\s*\{/gm)].map(m => m[1]))];
    const day = '2027-01-05';
    await host.evaluate(world, { at: `${day}T${sc.night ? '19' : '13'}:00:00+03:00`, day, big: !!sc.big, going: !!sc.going, played: !!sc.played, palette: sc.palette, seen });
    await ctx.addInitScript(() => {
      try { if (window.opener && window.opener.IstSim) window.IstSim = window.opener.IstSim; } catch (e) { /* the host itself */ }
      if (window !== window.top || window.opener) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {} };
    });
    const [page] = await Promise.all([ctx.waitForEvent('page'), host.evaluate(() => { window.open('about:blank'); })]);
    page.on('pageerror', e => console.warn(name + ': ' + e.message));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: INSETS.top, topMax: INSETS.top, bottom: INSETS.bottom, bottomMax: INSETS.bottom, left: 0, right: 0 } });
    if (sc.patch) await page.route('**/app/project.html', async (route) => {
      const res = await route.fetch(), text = await res.text(), out = sc.patch(text);
      if (out === text) throw new Error(name + ': nothing in project.html to patch');
      await route.fulfill({ response: res, body: out });
    });
    await page.goto(base + '/app/project.html');
    await page.waitForFunction(() => window.__fb && window.__fb.ready && document.querySelector('#fb-petek .ist-hive-cell[data-me]'), null, { timeout: 30000 });
    await wait(2500);
    await sc.drive(page);
    if (sc.bare) {
      await page.addStyleTag({ content: sc.bare }); await wait(700);
      // Whatever still lays paper across the whole screen.
      if (!sc.clip) await page.evaluate(() => document.querySelectorAll('body *').forEach(e => {
        const b = e.getBoundingClientRect(), c = getComputedStyle(e);
        if (b.width > 380 && b.height > 700 && (c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.boxShadow !== 'none')) { e.style.setProperty('background', 'transparent', 'important'); e.style.setProperty('box-shadow', 'none', 'important'); }
      }));
      if (sc.last) await sc.last(page);
      await wait(300);
    }
    out[name] = await (sc.clip ? page.locator(sc.clip).first() : page).screenshot({ type: 'png', omitBackground: !!sc.bare });
    if (onShot) onShot(name, out[name]);
    await ctx.close();
  };
  // Two at a time: more than that and the animations fall behind.
  const queue = Object.entries(SCENES).filter(([name]) => !only || only.includes(name));
  try {
    await Promise.all([0, 1].map(async () => { while (queue.length) await one(queue.shift()); }));
  } finally { await browser.close(); srv.close(); }
  return out;
}
module.exports = { shoot, SCENES };
