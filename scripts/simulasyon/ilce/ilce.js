// The ilçe layer's simulation. One phone: three floors (map, petek, games), and
// on every one of them the LOGO goes between what is the reader's own and what
// is everybody's: ilçe / İstanbul, petek / koloni, their results / everybody's.
// What is settled is in CLAUDE.md, "Next idea: the ilçe".
// A screen is a POSE, a handful of numbers (how far in the map is, how much
// of the petek is there...), and every move is one pose walking to another,
// under the finger or by itself. See render().
(async () => {
  const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const up = (s) => s.toLocaleUpperCase('tr-TR');
  const [MAP, IST] = await Promise.all(['ilceler.json', 'app/istanbul-map-vector.json'].map(u => fetch(u).then(r => r.json())));
  const H = window.IlceHarita, ILCE = MAP.ilce;

  // Turkish endings (project.html's trFrom / trIn, and the genitive).
  const tail = (w) => { const l = w.toLocaleLowerCase('tr-TR'), v = (l.match(/[aeıioöuü]/g) || ['e']).pop(); return { back: 'aıou'.includes(v), v, hard: /[fstkçşhp]$/.test(l), poss: /(oğlu|düzü|hisarı|kuyu|köyü|kapı|çarşı|meydanı|paşa merkez)$/.test(l) && /(oğlu|düzü|hisarı|meydanı)$/.test(l), vow: /[aeıioöuü]$/.test(l) }; };
  const from = (w) => { const t = tail(w); return w + "'" + (t.poss ? 'n' : '') + (t.hard ? 't' : 'd') + (t.back ? 'an' : 'en'); };
  const at = (w) => { const t = tail(w); return w + "'" + (t.poss ? 'n' : '') + (t.hard ? 't' : 'd') + (t.back ? 'a' : 'e'); };
  const of = (w) => { const t = tail(w); return w + "'" + (t.vow ? 'n' : '') + ({ a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[t.v]) + 'n'; };

  /* ── what can be chosen ── */
  const SEG = {
    yazi: [['var', 'Var'], ['yok', 'Yok']],
    kimler: [['yol', 'Yalnız yol'], ['petek', 'Peteğim ve yol']],
    zaman: [['ilk', 'İlk günler'], ['ay', 'Bir ay sonra'], ['dolu', 'Kalabalık']],
  };
  const KEY = 'ist-ilce-sim-1';
  let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* private window */ }
  const S = { zaman: kept.zaman || 'ay', yazi: 'var', kimler: 'yol' };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...kept, zaman: S.zaman })); } catch (e) { /* the page works without it */ } };

  /* ── who and what is in the city: made up, the same every time ── */
  const rnd = (seed) => { let h = 1779033703; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = h << 13 | h >>> 19; return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const NAMES = 'Ayşe Mert Zeynep Emre Elif Can Defne Kerem Selin Burak Ece Onur Derya Barış Nil Kaan İpek Tuna Melis Ozan Seda Arda Naz Efe Lara Yiğit Su Deniz Aslı Berk'.split(' ');
  const HAIR = ['buzz', 'short', 'long', 'curly-long', 'side', 'curly', 'afro', 'bob', 'bangs', 'ponytail', 'bun', 'braids'], SHIRT = ['white', 'black', 'striped', 'collar', 'hoodie'], ACC = [null, null, null, null, 'glasses', 'sunglasses', 'headphones', 'earrings'];
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  let turn = 0;
  const person = (r) => ({ ad: NAMES[(turn += 1 + Math.floor(r() * 3)) % NAMES.length], look: [null, pick(r, HAIR), null, pick(r, ACC), pick(r, SHIRT)] });
  const ME = { ad: 'Uğur', look: [null, 'side', null, null, 'collar'], me: true };
  let home = { ilce: 'beyoglu', m: 'cihangir' };
  const parts = (id) => ILCE[id].m;
  const area = (id, m) => parts(id).find(a => a.id === m);
  const homeArea = () => area(home.ilce, home.m);
  const folk = {}, added = [], going = new Set();
  function people(id) {
    const n = { ilk: 2, ay: 23, dolu: 160 }[S.zaman], key = id + S.zaman + homeArea().id;
    if (folk[key]) return folk[key];
    const r = rnd(id + S.zaman), as = parts(id), out = []; turn = id.length * 7;
    const big = as.map(a => a.c[2] ** 0.7), sum = big.reduce((a, b) => a + b, 0);
    for (let i = 0; i < n; i++) { let x = r() * sum, k = 0; while (k < as.length - 1 && (x -= big[k]) > 0) k++; out.push({ ...person(r), ilce: id, m: as[k].id, mAd: as[k].ad }); }
    if (S.zaman !== 'ilk' && id === home.ilce) for (let i = 0; i < 3; i++) { const h = homeArea(); Object.assign(out[i], { m: h.id, mAd: h.ad }); }
    if (id === home.ilce) { const h = homeArea(); out.unshift({ ...ME, ilce: id, m: h.id, mAd: h.ad }); }
    return (folk[key] = out);
  }
  const WHAT = ['Kahve içelim, tanışalım', 'Halı saha, iki kişi eksik', 'Tavla turnuvası', 'Kitap takası', 'Köpekleri gezdiriyoruz', 'Pazar kahvaltısı', 'Akşam yürüyüşü', 'Satranç, yeni başlayanlara', 'Plak dinleme gecesi', 'Mahalle temizliği'];
  const DAYS = ['ÇAR', 'PER', 'CUM', 'CMT', 'PZR'], HOURS = ['11:00', '14:00', '19:00', '19:30', '20:30'];
  const evs = {};
  // An event is read because its kefil is on the reader's own petek: beside
  // them mostly, sometimes further, and then it had to be opened that far.
  // On the first days there is nobody, so all there is, is open to all.
  function host(r) {
    const x = r(), at = (n) => colony().filter(c => c.p && (n < 3 ? c.ring === n : c.ring > 2) && wayTo(c)), ring = x < 0.5 ? 1 : x < 0.72 ? 2 : 3;
    const c = [ring, 1].map(at).filter(a => a.length).map(a => pick(r, a))[0];
    return c ? { kefil: c, reach: c.ring === 1 ? pick(r, [1, 2]) : c.ring === 2 ? 2 : 99 } : { reach: 99 };
  }
  // How the reader and a kefil are connected: from one member to the one beside
  // them, the shortest way there is, and of two as short the straighter one.
  const beside = (c, all) => DIRS.map(([q, r]) => all.get((c.q + q) + ',' + (c.r + r))).filter(Boolean);
  function wayTo(k) {
    const all = new Map(colony().filter(c => c.p).map(c => [c.q + ',' + c.r, c])), far = new Map([[k, 0]]), me = all.get('0,0');
    for (const c of far.keys()) for (const n of beside(c, all)) if (!far.has(n)) far.set(n, far.get(c) + 1);
    if (!far.has(me)) return null;
    const off = (c) => Math.abs(c.x * k.y - c.y * k.x - me.x * (k.y - c.y) + me.y * (k.x - c.x)), way = [me];
    for (let c = me; c !== k;) way.push(c = beside(c, all).filter(n => far.get(n) === far.get(c) - 1).sort((a, b) => off(a) - off(b))[0]);
    return way;
  }
  function events(id) {
    const key = id + S.zaman + home.ilce + home.m; if (!evs[key]) {
      const r = rnd('e' + id + S.zaman), mine = id === home.ilce, as = parts(id).filter(a => a.c[2] > 34);
      const n = { ilk: mine ? 1 : r() < 0.22 ? 1 : 0, ay: mine ? 4 : r() < 0.5 ? 1 + Math.floor(r() * 2) : 0, dolu: mine ? 9 : 2 + Math.floor(r() * 5) }[S.zaman], used = new Set();
      evs[key] = Array.from({ length: n }, (_, i) => { let t; do t = pick(r, WHAT); while (used.has(t) && used.size < WHAT.length); used.add(t); const a = pick(r, as), d = Math.min(4, Math.floor(i * 5 / n)); return { id: key + i, t, m: a.id, mAd: a.ad, ilce: id, d, h: pick(r, HOURS), ...host(r) }; }).sort((a, b) => a.d - b.d);
    }
    return [...added.filter(e => e.ilce === id), ...evs[key]];
  }

  /* ── the petek ── */
  const DIRS = [[0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]];
  const STEP = [91.5, 79.3], CXY = [196, 452];
  const AWAY = 0.76;   // how much smaller the petek is when everybody is on it
  const ringOf = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
  const field = []; for (let q = -8; q <= 8; q++) for (let r = -7; r <= 6; r++) { const x = CXY[0] + STEP[0] * (q + r / 2), y = CXY[1] + STEP[1] * r; if (x > -125 && x < 517 && y > -60 && y < 925) field.push({ q, r, x, y, ring: ringOf(q, r) }); }
  const colonies = {};
  const colony = () => { const k = S.zaman + home.ilce + home.m; return colonies[k] || (colonies[k] = settleColony()); };
  function settleColony() {
    const r = rnd('koloni' + S.zaman), near = { ilk: 0, ay: 4, dolu: 6 }[S.zaman], far = { ilk: 0, ay: 0.55, dolu: 0.95 }[S.zaman];
    const order = [1, 0, 3, 4, 2, 5], full = new Set(order.slice(0, near).map(i => DIRS[i].join()));
    const ids = Object.keys(ILCE); turn = 0;
    // From the reader outwards, and nobody stands where they touch nobody.
    const there = new Set(['0,0']), hold = (c) => DIRS.some(([a, b]) => there.has([c.q + a, c.r + b].join()));
    return [...field].sort((a, b) => a.ring - b.ring).map(c => {
      if (!c.ring) { const h = homeArea(); return { ...c, p: { ...ME, ilce: home.ilce, m: h.id, mAd: h.ad } }; }
      const has = c.ring === 1 ? full.has([c.q, c.r].join()) : c.ring === 2 ? r() < far : r() < far * (c.ring === 3 ? 0.7 : 0.35);
      if (!has || !hold(c)) return { ...c, seat: c.ring === 1 };
      there.add([c.q, c.r].join());
      const id = r() < 0.5 ? home.ilce : pick(r, ids), a = pick(r, parts(id));
      return { ...c, p: { ...person(r), ilce: id, m: a.id, mAd: a.ad, note: r() < 0.3, score: r() < 0.6 ? 2 + Math.floor(r() * 5) + '/6' : '' } };
    });
  }
  // Only the same ilçe reads a mahalle; everybody else reads the ilçe.
  const whence = (p) => { return p.ilce === home.ilce ? from(p.mAd) : from(ILCE[p.ilce].ad); };

  /* ── the screens of each arrangement, floor by floor from the top ── */
  const P = (z, map, pet, all, res, gam, adds, drw) => ({ z, map, pet, all, res, gam, adds, drw, ev: 0, dy: 0, k: 1 });
  const POSE = {
    ist: P(0, 1, 0, 0, 0, 0, 1, 1), ilce: P(1, 1, 0, 0, 0, 0, 1, 1),
    petek: P(1, 0.34, 1, 0, 0, 0.42, 0, 0), 
    oyun: P(1, 0.1, 1, 0, 1, 1, 0, 0), 
    koloni: P(1, 0, 1, 1, 0, 0, 0, 0), sonuc: P(1, 0, 1, 1, 1, 0, 0, 0),
  };
  const FLOORS = [['ilce', 'ist'], ['petek', 'koloni'], ['oyun', 'sonuc']];
  // The two ends the logo goes between, as they are written beside it.
  const ENDS = [['İLÇEN', 'İSTANBUL'], ['PETEĞİN', 'KOLONİ'], ['PETEĞİN', 'KOLONİ']];
  const TABS = [['ist', 'HARİTA'], ['petek', 'PETEK'], ['oyun', 'OYUN']];
  const TITLE = { ist: () => 'İstanbul', ilce: () => ILCE[open].ad, petek: () => 'Peteğin', oyun: () => 'Oyunlar', koloni: () => 'Bütün koloni', sonuc: () => 'Herkesin sonucu' };
  let floor = 1, far = false, open = home.ilce, sel = null, look = null, picked = null, form = null, first = 0, shown = {}, mk = null;   // mk: the pressed mark and which of its events is up
  const screenAt = (f, fr) => FLOORS[f][fr ? 1 : 0];
  const screen = () => screenAt(floor, far);

  /* ── the İstanbul drawing: each district's box on it ── */
  const boxOf = (d) => { const n = d.match(/-?[\d.]+/g).map(Number); let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let i = 0; i < n.length; i += 2) { a = Math.min(a, n[i]); c = Math.max(c, n[i]); b = Math.min(b, n[i + 1]); e = Math.max(e, n[i + 1]); } return [a, b, c, e]; };
  const DIST = {}; IST.districts.forEach(d => { if (ILCE[d.id]) DIST[d.id] = boxOf(d.d); });
  const S0 = 0.44, X0 = (393 - 1080 * S0) / 2;
  const topY = Math.min(...Object.values(DIST).map(b => b[1])), botY = Math.max(...Object.values(DIST).map(b => b[3]));
  const Y0 = 322 - (topY + botY) / 2 * S0;
  // Seven ilçe are off the edge of the phone's drawing. Where they would be
  // is read off the ones that are on it, so the camera still flies the right way.
  const line1 = (pts) => { const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n, k = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0); return (x) => my + k * (x - mx); };
  const ground = (id) => { const g = ILCE[id].geo; return [g[0], g[1], g[0] + ILCE[id].w / g[2], g[1] + ILCE[id].h / g[2]]; };
  const whole = Object.keys(DIST).filter(id => DIST[id][0] > 6 && DIST[id][2] < 1074);
  const fx = line1(whole.flatMap(id => [[ground(id)[0], DIST[id][0]], [ground(id)[2], DIST[id][2]]])), fy = line1(whole.flatMap(id => [[ground(id)[1], DIST[id][1]], [ground(id)[3], DIST[id][3]]]));
  const onDrawing = (id) => { if (whole.includes(id)) return DIST[id]; const g = ground(id); return [fx(g[0]), fy(g[1]), fx(g[2]), fy(g[3])]; };
  const reachable = (id) => { const b = DIST[id]; return b && Math.min(393, X0 + b[2] * S0) - Math.max(0, X0 + b[0] * S0) > 14; };

  /* ── the phone's furniture ── */
  const HEX = '<svg class="h" viewBox="0 0 1000 1155" aria-hidden="true"><path d="M500 0L1000 288.7V866.3L500 1155L0 866.3V288.7Z"/></svg>';
  const face = (p) => HEX + '<span class="av">' + window.IstAvatar.html(...p.look) + '</span>';
  const ICON = {
    ist: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
    ilce: '<path d="M12 21.5C8 16.6 5 13.2 5 9.6a7 7 0 0 1 14 0c0 3.6-3 7-7 11.9z"/><circle class="fi" cx="12" cy="9.6" r="1.8"/>',
    petek: '<path d="M12 2.8l5 2.9v5.8l-5 2.9-5-2.9V5.7z"/><path class="fi" d="M7 13l4.6 2.6v5.3L7 23.5l-4.6-2.6v-5.3z" transform="translate(0 -1.5)"/><path d="M17 11.5l4.6 2.6v5.3L17 22l-4.6-2.6v-5.3z"/>',
    oyun: '<path d="M7 7.5h10a4.2 4.2 0 0 1 4.1 3.3l1.1 5.3a2.6 2.6 0 0 1-4.4 2.3L15.6 16H8.4l-2.2 2.4a2.6 2.6 0 0 1-4.4-2.3l1.1-5.3A4.2 4.2 0 0 1 7 7.5z"/><path d="M7.6 10.4v3.6M5.8 12.2h3.6"/><circle class="fi" cx="16.5" cy="12" r="1.2"/>',
  };
  const ph = $('#ph');
  ph.innerHTML = '<div class="world"><div id="ist"></div><div id="ilc"></div><div id="pet"></div></div><div class="gcap"></div><div class="games"></div>' +
    '<div class="adds"></div><div class="rail" role="navigation" aria-label="Katlar"></div><div class="drw"></div><div class="gst"></div><div class="card"></div><div id="ek"></div>' +
    '<div class="bar-t"><div id="who"></div><div>5 OCAK<small>SALI</small></div></div><div class="bar-b"></div><div class="uc"></div><button type="button" class="logo" aria-label="İstanbulite"><i></i><i></i><i></i></button>';
  const E = Object.fromEntries([['world', '.world'], ['ist', '#ist'], ['ilc', '#ilc'], ['pet', '#pet'], ['gcap', '.gcap'], ['games', '.games'], ['adds', '.adds'], ['rail', '.rail'], ['drw', '.drw'], ['card', '.card'], ['gst', '.gst'], ['ek', '#ek'], ['who', '#who'], ['uc', '.uc']].map(([k, s]) => [k, $(s, ph)]));

  // A mark is a button of its own: it opens what is on there, not the place under it.
  const mark = (x, y, n, id, ad) => '<button type="button" class="mark" data-mk="' + id + '" aria-label="' + esc(ad) + ', ' + n + ' etkinlik" style="left:' + x + 'px;top:' + y + 'px"><i></i><i></i>' + (n > 1 ? '<b>' + n + '</b>' : '') + '</button>';
  // Everything on in the ilçe, soonest first. On the reader's own ilçe the card
  // walks through all of it, mark to mark; over İstanbul only the pressed ilçe's.
  const markEvents = () => events(mk.ilce).sort((a, b) => a.d - b.d || (a.h < b.h ? -1 : a.h > b.h ? 1 : 0));
  // The reader's own ilçe is dark, so its mark hangs under it and leaves it in sight.
  function drawIst() {
    E.ist.innerHTML = '<svg width="' + 1080 * S0 + '" height="' + 1920 * S0 + '" viewBox="0 0 1080 1920"><path class="v-land" d="' + IST.land + '"/><path class="im-side" d="' + IST.ink + '" style="pointer-events:none"/>' +
      IST.districts.map(d => '<path class="v-face' + (d.id === home.ilce && first !== 1 ? ' own' : '') + '" data-i="' + d.id + '" d="' + d.d + '"/>').join('') +
      '<path class="v-edge" d="' + IST.edge + '"/>' + ['own', 'sel'].map(c => '<clipPath id="c-' + c + '"><path clip-rule="evenodd" d=""/></clipPath><path class="v-edge ' + c + '" clip-path="url(#c-' + c + ')" d="' + IST.edge + '"/>').join('') + '<path class="v-ink" d="' + IST.ink + '"/></svg>' +
      (first ? '' : Object.keys(DIST).filter(reachable).map(id => { const n = events(id).length, d = IST.districts.find(q => q.id === id), x = d.cx * S0, scr = X0 + x; return n ? mark(Math.max(18 - X0, Math.min(375 - X0, x)), d.cy * S0 + (id === home.ilce ? 19 : 0), n, id, ILCE[id].ad) : ''; }).join(''));
  }
  // An ilçe in the room between the bars and the drawer.
  const ROOM = () => (first ? { x: 196, y: 400, w: 352, h: 470 } : { x: 217, y: 330, w: 322, h: 358 });
  let ki = 1;
  function drawIlce() {
    const il = ILCE[open], R = ROOM(), as = parts(open), mine = open === home.ilce && (!first || first > 2) ? homeArea().id : null;
    ki = Math.min(R.w / il.w, R.h / il.h);
    const evn = {}; if (!first) events(open).forEach(e => { (evn[e.m] = evn[e.m] || []).push(e); });
    const around = il.yakin.map(([id]) => { const [gx, gy, k] = il.geo; return '<path class="k-face" data-i="' + id + '" stroke-width="' + 2 / ki + '" d="' + H.d(MAP.komsu[id].map(r => r.map((v, i) => Math.round((v - (i % 2 ? gy : gx)) * k)))) + '"/>'; }).join('') +
      il.yakin.map(([id, x, y, q]) => { const f = Math.min(10.5, 2 * q * ki / (ILCE[id].ad.length * 0.62)); return f < 6 ? '' : '<text class="k-ad" x="' + x + '" y="' + (y + 4 / ki) + '" font-size="' + f / ki + '">' + esc(up(ILCE[id].ad)) + '</text>'; }).join('');
    // The mahalles carry no names: too many are too small for one. Pressed, a
    // mahalle says its own, above itself so the finger does not hide it.
    const name = (a) => '<text class="m-ad" x="' + Math.max(60 / ki, Math.min(il.w - 60 / ki, a.c[0])) + '" y="' + (a.c[1] - Math.max(8, a.c[2] * ki * 0.35) / ki) + '" font-size="' + 14 / ki + '">' + esc(up(a.ad)) + '</text>';
    E.ilc.innerHTML = '<svg width="' + il.w * ki + '" height="' + il.h * ki + '" viewBox="0 0 ' + il.w + ' ' + il.h + '">' + around + H.svg(il) + H.rim(il, mine, 'own', 'm-own') + '<g id="g-sel"></g>' + as.filter(a => a.id === sel && !mk).map(name).join('') + '</svg>' +
      Object.entries(evn).map(([m, es]) => { const a = as.find(q => q.id === m); return a ? mark(a.c[0] * ki, a.c[1] * ki - Math.min(8, a.c[2] * ki * 0.3), es.length, m, a.ad) : ''; }).join('');
    $$('.im-face', E.ilc).forEach(f => f.classList.toggle('own', f.dataset.m === mine));
    paintPlace();
  }
  // What is red: the pressed place, its half of the borders and its mark.
  // Only classes change, so it can happen under a moving finger.
  function paintPlace() {
    $$('.im-face', E.ilc).forEach(f => f.classList.toggle('sel', f.dataset.m === sel));
    const g = $('#g-sel', E.ilc); if (g && g.dataset.m !== String(sel)) { g.innerHTML = H.rim(ILCE[open], sel, 'sel', 'm-sel'); g.dataset.m = sel; }
    $$('.v-face', E.ist).forEach(f => f.classList.toggle('sel', !!look && f.dataset.i === look));
    $$('.mark', ph).forEach(m => m.classList.toggle('up', !!mk && m.dataset.mk === (mk.m || mk.ilce) && !!m.closest(mk.m ? '#ilc' : '#ist')));
  }
  let cells = [];
  function drawPetek() {
    const c = colony();
    E.pet.innerHTML = c.map((x, i) => x.p ? '<button type="button" class="hx" data-c="' + i + '" aria-label="' + esc(x.p.ad) + '">' + face(x.p) +
      '<em>' + esc(up(x.p.ad)) + '<small>' + (x.p.me ? 'SEN' : x.p.score || '–') + '</small></em>' + (x.p.note ? '<span class="nt">…</span>' : '') + '</button>'
      : '<button type="button" class="hx ' + (x.seat ? 'seat' : 'gh') + '"' + (x.seat ? ' aria-label="Birini çağır"' : ' tabindex="-1" aria-hidden="true"') + '>' + HEX + '</button>').join('');
    cells = c.map((x, i) => ({ ...x, el: E.pet.children[i], av: $('.av', E.pet.children[i]), em: $('em', E.pet.children[i]), nt: $('.nt', E.pet.children[i]) }));
    const n = c.filter(x => x.ring === 1 && x.p).length, played = c.filter(x => x.ring === 1 && x.p && x.p.score).length;
    E.gcap.innerHTML = 'SÖZCEL <span style="color:var(--red)">|</span> GÜNCEL<small>' + (n ? 'OYNAYAN: ' + played + ' / ' + n : 'YANINDA HENÜZ KİMSE YOK') + '</small>';
    E.games.innerHTML = '<div>Sözcel<small>OYNA</small></div><div class="no">Oyun<small>BUGÜN YOK</small></div><div>Güncel<small>OYNA</small></div>';
  }

  /* ── the drawer ── */
  const evRow = (e, where) => '<div class="ev"><time><small>' + DAYS[e.d] + '</small>' + e.h + '</time><div><b>' + esc(e.t) + '</b><span>' + esc(where ? e.mAd + ', ' + ILCE[e.ilce].ad : e.mAd) + '</span></div>' +
    (e.mine ? '<span>Senin</span>' : '<button type="button" data-go="' + e.id + '" class="' + (going.has(e.id) ? 'on' : '') + '">' + (going.has(e.id) ? 'GELİYORUM' : 'GİDİYORUM') + '</button>') + '</div>';
  function drawDrawer() {
    const s = screen(), D = E.drw; D.classList.toggle('form', !!form);
    if (form) return drawForm();
    if (mk) return drawEvent();
    // Another ilçe is not walked into. What is on there this week is still
    // read here, over İstanbul: an evening is a reason to cross town.
    if (s === 'ist' && look) {
      const ev = events(look);
      D.innerHTML = '<div class="hd"><b>' + esc(up(ILCE[look].ad)) + '</b><button type="button" data-x aria-label="Kapat">×</button></div><div class="in">' + (ev.length ? ev.map(e => evRow(e)).join('') : '<p class="none">Bu hafta ' + esc(at(ILCE[look].ad)) + ' bir şey yok.</p>') + '</div>'; return;
    }
    if (s === 'ist') {
      const mine = Object.keys(ILCE).flatMap(id => events(id)).filter(e => going.has(e.id) || e.mine);
      D.innerHTML = '<div class="hd"><b>AJANDAM</b></div><div class="in">' + (mine.length ? mine.map(e => evRow(e, true)).join('') : '<p class="none">Ajandanda henüz bir şey yok. Haritada bir ilçeye bas.</p>') + '</div>'; return;
    }
    const il = ILCE[open], a = sel && area(open, sel), all = people(open), who = a ? all.filter(p => p.m === a.id) : all, ev = events(open).filter(e => !a || e.m === a.id);
    const others = who.filter(p => !p.me), meHere = who.length !== others.length;
    // An empty place never says "0": it says what to do about it.
    const quiet = others.length ? '' : '<p class="none">' + esc(at(a ? a.ad : il.ad)) + (meHere ? ' ilk sensin.<button type="button" data-call>KOMŞUNU ÇAĞIR</button>' : ' henüz kimse yok.<button type="button" data-call>TANIDIĞIN VARSA ÇAĞIR</button>') + '</p>';
    D.innerHTML = '<div class="hd"><b>' + esc(up(a ? a.ad : il.ad)) + '</b>' + (a ? '<button type="button" data-x aria-label="Kapat">×</button>' : '') + '</div>' +
      (others.length || ev.length ? '<div class="bnd"><span>' + (others.length ? others.length + ' KİŞİ' + (meHere ? ' VE SEN' : '') : '') + '</span><span>' + (ev.length ? ev.length + ' ETKİNLİK, BU HAFTA' : '') + '</span></div>' : '') + '<div class="in">' +
      quiet + (others.length ? '<div class="ppl">' + others.slice(0, 24).map((p, i) => '<button type="button" data-p="' + all.indexOf(p) + '"><span class="hx">' + face(p) + '</span>' + esc(p.ad) + '</button>').join('') + '</div>' : '') +
      (ev.length ? ev.map(e => evRow(e)).join('') : a ? '' : '<p class="none">Bu hafta ' + esc(at(il.ad)) + ' bir şey yok.</p>') +
      (!a && S.zaman === 'ilk' ? '<p class="lb">YAKININDA</p>' + (il.yakin.flatMap(([id]) => events(id)).slice(0, 3).map(e => evRow(e, true)).join('') || '<p class="none">Komşu ilçelerde de bu hafta bir şey yok.</p>') : '') + '</div>';
  }
  const nogo = new Set();
  // An open event: a strip of cards at the top, one per event, and under the
  // map THE READER'S OWN PETEK. It is always theirs, everybody standing where
  // they always stand, so it is learnt once; an event only changes its
  // colours. When the kefil stands further out, the members on the way to them
  // are drawn and nobody else: how the reader is connected to this evening.
  // Nobody else's petek is ever shown because of an event.
  const WIDE = 341, HEXY = 588;
  let gst = [], strip = '', pos = 0, glide = 0, moving = false;
  function drawEvent() {
    const es = markEvents(), sig = es.map(e => e.id).join();
    pos = mk.i; glide++; moving = false;
    if (strip !== sig) {
      strip = sig;
      E.card.innerHTML = '<div class="trk">' + es.map((e, i) => { const b = (k, t) => '<button type="button" data-' + k + '="' + e.id + '">' + t + '</button>';
        return '<div class="cd" data-t="' + i + '" style="left:' + i * WIDE + 'px"><div class="et"><time><small>' + DAYS[e.d] + '</small>' + e.h + '</time><div><b>' + esc(e.t) + '</b><span>' + esc(e.mAd + ', ' + ILCE[e.ilce].ad) + '</span><small>' + (e.mine ? 'SENİN ETKİNLİĞİN' : e.kefil ? 'KEFİL: ' + esc(up(e.kefil.p.ad)) : 'HERKESE AÇIK') + '</small></div>' +
          '<div class="xn"><button type="button" class="x" data-x aria-label="Kapat">×</button>' + (es.length > 1 ? '<span>' + (i + 1) + ' / ' + es.length + '</span>' : '') + '</div></div>' + (e.mine ? '' : '<div class="yn">' + b('go', 'GİDİYORUM') + b('no', 'GİTMİYORUM') + '</div>') + '</div>'; }).join('') + '</div>';
    }
    const way = new Set(es.flatMap(e => e.kefil ? wayTo(e.kefil) : [])), c = colony().filter(x => x.ring < 2 || way.has(x) || (x.p && x.ring === 2 && es.some(e => e.mine)));
    E.gst.innerHTML = '<div class="gin">' + c.map((x, i) => x.p ? '<button type="button" class="gx" data-g="' + i + '" aria-label="' + esc(x.p.ad) + '">' + face(x.p) + '<em>' + esc(up(x.p.me ? 'Sen' : x.p.ad)) + '<small>KEFİL</small></em></button>' : '<span class="gx g-bos">' + HEX + '</span>').join('') + '</div><p class="sum"></p>';
    gst = c.map((x, i) => ({ ...x, cell: x, el: E.gst.firstChild.children[i] })); gst.forEach(x => x.el.style.setProperty('--n', x.ring));
    paintEvent(); track();
  }
  // Who said what: the same every time for one event and one person.
  function answer(x, e) {
    if (x.p.me) return e.mine ? 'kefil' : going.has(e.id) ? 'go' : nogo.has(e.id) ? 'no' : 'none';
    const k = e.mine ? { q: 0, r: 0 } : e.kefil; if (k && !e.mine && k.q === x.q && k.r === x.r) return 'kefil';
    // Somebody it was not opened to has not been asked.
    if (k && ringOf(x.q - k.q, x.r - k.r) > e.reach) return 'out';
    if (e.mine) return 'none';
    const v = rnd('cevap' + e.id + x.q + ',' + x.r)(); return v < 0.42 ? 'go' : v < 0.56 ? 'no' : 'none';
  }
  function paintEvent() {
    const e = markEvents()[mk.i], n = { go: 0, no: 0, none: 0 }, way = e.kefil && e.kefil.ring > 1 ? wayTo(e.kefil) : null;
    const shown = (x) => (way && way.includes(x.cell)) || (e.mine ? x.ring <= Math.min(2, e.reach) : x.ring < 2 && (!way || S.kimler === 'petek'));
    $$('.cd', E.card).forEach((c, i) => { c.classList.toggle('on', i === mk.i); });
    $$('[data-go]', E.card).forEach(b => b.classList.toggle('on', going.has(b.dataset.go))); $$('[data-no]', E.card).forEach(b => b.classList.toggle('on', nogo.has(b.dataset.no)));
    for (const x of gst) {
      const on = shown(x); let st = x.p ? answer(x, e) : 'bos';
      // A stranger on the way is only that. What they answered is not said.
      if (way && st !== 'kefil' && (x.ring > 1 || (st === 'out' && way.includes(x.cell)))) st = 'ara';
      x.el.className = 'gx g-' + st + (on ? '' : ' off'); if (on && x.p && st in n) n[st]++; if (on && st === 'kefil') n.go++;
    }
    // What is drawn fills the room under the card; the reader's own petek never moves.
    const at = gst.filter(shown).map(x => [67 * (x.q + x.r / 2), 58 * x.r]), lim = (i) => { const v = at.map(a => a[i]); return [Math.min(...v), Math.max(...v)]; }, [x0, x1] = lim(0), [y0, y1] = lim(1);
    const k = Math.min(1, 361 / (x1 - x0 + 63), 192 / (y1 - y0 + 73)), g = E.gst.firstChild;
    g.style.transform = 'translate(' + (196.5 - (x0 + x1) / 2 * k) + 'px,' + (HEXY - (y0 + y1) / 2 * k) + 'px) scale(' + k + ')'; g.style.setProperty('--fs', Math.min(13, 10 / k) + 'px'); g.dataset.way = way ? way.length - 1 : 0;
    const mid = way ? way.length - 2 : 0, mine = way ? colony().filter(x => x.p && x.ring === 1 && answer(x, e) === 'go').length : 0;
    E.gst.lastChild.innerHTML = (way ? '<b class="s-no">' + (mid === 1 ? 'ARANIZDA ' + esc(up(way[1].p.ad)) + ' VAR' : 'ARANIZDA ' + mid + ' KİŞİ VAR') + '</b>' : '') +
      (way ? (mine ? '<b class="s-go">PETEĞİNDEN ' + mine + ' KİŞİ GİDİYOR</b>' : '') : '<b class="s-go">' + n.go + ' GİDİYOR</b><b class="s-no">' + n.no + ' GİTMİYOR</b><b>' + n.none + ' CEVAP YOK</b>');
  }
  // The event in the middle of the strip is the one the map and the petek speak of.
  function setEvent(i) {
    mk.i = i; if (mk.m) mk.m = sel = markEvents()[i].m;
    paintPlace(); paintEvent(); if (picked) { picked = null; drawFrame(); }
  }
  function track(quiet) {
    $('.trk', E.card).style.transform = 'translate3d(' + -pos * WIDE + 'px,0,0)';
    const i = Math.max(0, Math.min($$('.cd', E.card).length - 1, Math.round(pos))); if (!quiet && mk && i !== mk.i) setEvent(i);
  }
  // A spring that takes over the finger's own speed, and can be caught again.
  function glideTo(to, v, quiet) {
    const me = ++glide; let last = 0; v = v || 0; moving = true;
    if (still.matches) { pos = to; moving = false; return track(quiet); }
    const step = (now) => {
      if (me !== glide || !mk) return; let t = last ? Math.min(0.034, (now - last) / 1000) : 0.008; last = now;
      for (; t > 0; t -= 0.004) { const h = Math.min(t, 0.004); v += (230 * (to - pos) - 29 * v) * h; pos += v * h; }
      if (Math.abs(to - pos) < 0.0008 && Math.abs(v) < 0.02) { pos = to; moving = false; } track(quiet); if (moving) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const REACH = [['petek', 'PETEĞİM'], ['petek2', 'PETEĞİMİN PETEĞİ'], ['koloni', 'KOLONİ']];
  function drawForm() {
    const as = parts(home.ilce), near = cells.filter(c => c.ring === 1 && c.p).length;
    const note = near ? { petek: 'Yanında duran ' + near + ' kişi görür.', petek2: 'Yanındakiler ve onların yanındakiler görür.', koloni: 'Peteğinin bağlı olduğu herkes görür.' }[form.kim] : 'Peteğinde henüz kimse yok, şimdilik yalnız sen görürsün.';
    E.drw.innerHTML = '<div class="hd"><b>' + (form.not ? 'NE DİYORSUN?' : 'NEREYE GİDİYORSUN?') + '</b><button type="button" data-fx aria-label="Kapat">×</button></div><div class="in">' +
      '<p class="lb">' + (form.not ? 'NOTUN' : 'NE YAPACAKSIN') + '</p><input id="f-t" maxlength="60" aria-label="Ne" placeholder="' + (form.not ? 'Fırının yanında yeni kahveci' : 'Kahve içelim, tanışalım') + '" value="' + esc(form.t) + '">' +
      '<p class="lb">NEREDE</p><select id="f-m" aria-label="Nerede">' + as.map(a => '<option value="' + a.id + '"' + (a.id === form.m ? ' selected' : '') + '>' + esc(a.ad) + '</option>').join('') + '</select>' +
      (form.not ? '' : '<p class="lb">NE ZAMAN</p><div class="ch">' + DAYS.map((d, i) => '<button type="button" data-d="' + i + '" class="' + (i === form.d ? 'on' : '') + '">' + d + '</button>').join('') + '</div>') +
      '<p class="lb">KİM GÖRSÜN</p><div class="ch">' + REACH.map(([k, t]) => '<button type="button" data-k="' + k + '" class="' + (k === form.kim ? 'on' : '') + '">' + t + '</button>').join('') + '</div><p class="hint">' + esc(note) + '</p><button type="button" class="go" data-send>DUYUR</button></div>';
  }

  /* ── the words round the edge ── */
  // Far is red, from the first screen on: a newcomer starts over İstanbul.
  const away = () => (first ? first === 1 || first === 5 : far);
  let hush = 0;
  function drawFrame() {
    const s = screen(), h = homeArea();
    ph.classList.toggle('far', away()); ph.classList.toggle('bas', first > 3);
    const w = picked || { ...ME, ilce: home.ilce, mAd: h.ad, me: true };
    E.who.innerHTML = first && first < 3 ? 'UĞUR<small>HOŞ GELDİN</small>' : picked ? '<span class="pick">' + esc(up(whence(w) + ' ' + w.ad)) + '</span><small>BAS, PROFİLİNİ GÖR</small>' : esc(up(w.ad)) + '<small>' + esc(up((first ? first !== 5 : s === 'ilce') ? w.mAd : ILCE[w.ilce].ad)) + '</small>';
    E.rail.innerHTML = TABS.map(([t, w], i) => '<button type="button" data-f="' + i + '" class="' + (i === floor ? 'on' : '') + '" aria-label="' + w + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[t] + '</svg>' + (i === floor ? '<span>' + w + '</span>' : '') + '</button>').join('');
    E.uc.innerHTML = first && first < 4 || S.yazi === 'yok' ? '' : ENDS[first ? 0 : floor].map((w, i) => '<button type="button" data-u="' + i + '" class="' + (i === +away() ? 'on' : '') + '">' + w + '</button>').join('');
    E.rail.classList.remove('quiet'); clearTimeout(hush); hush = setTimeout(() => E.rail.classList.add('quiet'), 2200);
    E.adds.innerHTML = ['not', 'plan'].map(t => '<button type="button" data-add="' + t + '" class="' + (form && !!form.not === (t === 'not') ? 'on' : '') + '">' + (t === 'not' ? 'NOT EKLE +' : 'ETKİNLİK EKLE +') + '</button>').join('');
    ph.classList.toggle('ilk', !!first);
    paintPlace();
    // Their own half of the drawn borders goes darker with them.
    const cell = (c, id) => $('#c-' + c + ' path', E.ist).setAttribute('d', id ? IST.districts.filter(q => q.id === id).map(q => q.cell).join('') : '');
    cell('own', first === 1 ? null : home.ilce); cell('sel', look);
    drawFirst(); drawPlan();
    $('#say').textContent = say(s);
  }
  function say(s) {
    if (first) return ['', 'Uzakta başlıyor: bütün İstanbul, çubuklar kırmızı.', 'İlçesine basınca yaklaştı, kırmızı gitti.', 'Mahallesi belli oldu.', 'Logoya burada bastırıyoruz.', 'Uzak yine kırmızı. Bir daha basınca evine döner.'][first];
    return far ? 'Uzaktasın: ' + TITLE[s]() + '. Logoya basınca kendine dönersin.' : 'Yakındasın: ' + TITLE[s]() + '. Logoya basınca uzaklaşırsın.';
  }

  /* ── the first opening ── */
  const missing = Object.keys(ILCE).filter(id => !reachable(id)).sort((a, b) => ILCE[a].ad.localeCompare(ILCE[b].ad, 'tr'));
  function drawFirst() {
    if (!first) { if (!$('.toast', E.ek)) E.ek.innerHTML = ''; return; }
    if (first === 1) E.ek.innerHTML = '<div class="first t"><b>Nerede oturuyorsun?</b><p>Haritada ilçene bas.</p></div><div class="out"><p>Haritaya sığmayanlar:</p><div>' + missing.map(id => '<button type="button" data-i="' + id + '">' + esc(up(ILCE[id].ad)) + '</button>').join('') + '</div></div>';
    if (first === 2) E.ek.innerHTML = '<div class="first t"><b>' + esc(of(ILCE[open].ad)) + ' neresinde?</b><p>Haritada mahallene bas ya da listeden seç.</p><select id="f-ilk" aria-label="Mahallen"><option value="">Listeden seç</option>' + parts(open).map(a => '<option value="' + a.id + '">' + esc(a.ad) + '</option>').join('') + '</select></div>';
    if (first === 3) { const h = homeArea(); E.ek.innerHTML = '<div class="first b"><span class="hx">' + face(ME) + '</span><div><small>ARTIK SEN</small><b>' + esc(from(h.ad)) + ' Uğur</b></div><button type="button" class="go" data-devam>DEVAM</button></div>'; }
    if (first === 4) E.ek.innerHTML = '<div class="first t"><b>Şimdi logoya bas.</b><p>Uzaklaşırsın, bütün İstanbul’u görürsün.</p></div>';
    if (first === 5) E.ek.innerHTML = '<div class="first t"><b>Burası herkesin.</b><p>Bir daha bas, kendi yerine dön.</p></div>';
  }
  function toast(t) { E.ek.innerHTML = '<div class="toast">' + esc(t) + '</div>'; const el = E.ek.firstChild; setTimeout(() => el.remove(), 2600); }

  /* ── the arrangement drawn beside the phone ── */
  function drawPlan() {
    const w = { ilce: 'İlçen', ist: 'İstanbul', petek: 'Peteğin', koloni: 'Bütün koloni', oyun: 'Peteğinin sonuçları', sonuc: 'Herkesin sonuçları' };
    $('#duzen .plan').innerHTML = '<b>Senin</b><b>Herkesin</b>' + FLOORS.map((f, i) => f.map((c, j) => '<button type="button" data-f="' + i + '" data-r="' + j + '" class="' + (!first && i === floor && !!j === far ? 'on' : '') + '">' + w[c] + '</button>').join('')).join('');
  }

  /* ── posing ── */
  const lerp = (a, b, t) => a + (b - a) * t, ramp = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  const mix = (a, b, t) => Object.fromEntries(Object.keys(a).map(k => [k, lerp(a[k], b[k], t)]));
  let pose = null;
  const show = (el, o, touch) => { el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; el.style.pointerEvents = touch && o > 0.8 ? 'auto' : 'none'; };
  function render(p) {
    pose = p;
    const il = ILCE[open], b = onDrawing(open), R = ROOM(), bw = Math.max(8, b[2] - b[0]), bh = Math.max(8, b[3] - b[1]);
    const s1 = ki * Math.sqrt(il.w * il.h / (bw * bh)), z = p.z, s = S0 * Math.pow(s1 / S0, z) * p.k, e = z * z * (3 - 2 * z);
    const mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2, cx = lerp(X0 + mx * S0, R.x, e), cy = lerp(Y0 + my * S0 + (first ? 36 : 0), R.y, e) + p.dy;
    // Up at the petek the map rides a little lower, under the people.
    const low = (1 - p.map) * 26;
    E.ist.style.transform = 'translate(' + (cx - mx * s) + 'px,' + (cy - my * s + low) + 'px) scale(' + s / S0 + ')';
    const q = s / s1;
    E.world.style.setProperty('--im', 1 / p.k);   // the marks keep their size
    E.ilc.style.transform = 'translate(' + (cx - il.w * ki * q / 2) + 'px,' + (cy - il.h * ki * q / 2 + low) + 'px) scale(' + q + ')';
    show(E.ist, p.map * (1 - ramp(0.35, 0.8, z)), true); show(E.ilc, p.map * ramp(0.12, 0.5, z), true);
    if (p.map < 0.9) E.ist.style.pointerEvents = E.ilc.style.pointerEvents = 'none';
    for (const c of cells) {
      const near = c.ring < 2, on = near ? (c.seat ? p.pet * (1 - p.res) : p.pet) : ramp((c.ring - 1.6) * 0.1, (c.ring - 1.6) * 0.1 + 0.4, p.all);
      const f = lerp(1, AWAY, p.all), k = (0.4 + 0.6 * Math.min(1, on * 1.4)) * f;
      c.el.style.transform = 'translate(' + (CXY[0] + (c.x - CXY[0]) * f - 43) + 'px,' + (CXY[1] + (c.y - CXY[1]) * f - 49.6 + (1 - p.pet) * 60) + 'px) scale(' + k + ')';
      show(c.el, on, true); if (!near && !c.p) c.el.style.pointerEvents = 'none';
      if (c.av) { c.av.style.opacity = 1 - p.res; c.em.style.opacity = p.res; }
      if (c.nt) show(c.nt, p.all * (1 - p.res));
    }
    show(E.gcap, p.res * (1 - p.all)); show(E.games, p.gam); E.games.style.transform = 'translateY(' + (1 - p.gam) * (p.all ? 90 : 26) + 'px)';
    show(E.adds, p.adds, true); E.adds.style.transform = 'translateY(' + (p.adds - 1) * 50 + 'px)';
    show(E.drw, p.drw > 0.02 ? 1 : 0, true); E.drw.style.transform = 'translateY(' + (1 - p.drw) * 105 + '%)';
    // The guest list pops outwards from the kefil, a step after the card.
    show(E.card, ramp(0.15, 0.6, p.ev), true); E.card.style.transform = 'translateY(' + (p.ev - 1) * 40 + 'px)';
    E.gst.style.visibility = p.ev > 0.02 ? 'visible' : 'hidden'; if (E.gst.lastChild) E.gst.lastChild.style.opacity = ramp(0.7, 1, p.ev);
    for (const g of gst) { const k = ramp(0.2 + 0.1 * g.ring, 0.6 + 0.08 * Math.min(5, g.ring), p.ev); g.el.style.transform = 'translate(' + (67 * (g.q + g.r / 2) - 31.5) + 'px,' + (58 * g.r - 36.4) + 'px) scale(' + k + ')'; g.el.style.pointerEvents = k > 0.8 && g.p ? '' : 'none'; }
    if (first) { show(E.adds, 0); show(E.drw, 0); show(E.games, 0); }
    show(E.rail, first ? 0 : form ? 0.15 : 1 - p.ev); E.rail.classList.toggle('off', !!(first || form || mk));
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let run = 0;
  function walk(to, ms) {
    const a = pose, me = ++run; if (!a || still.matches) { render(to); return; }
    let t = 0, last = 0;
    // A frozen frame delays the move and never eats it.
    const step = (now) => { if (me !== run) return; t += last ? Math.min(34, now - last) : 0; last = now; const k = Math.min(1, t / ms), e = 1 - Math.pow(1 - k, 3); render(mix(a, to, e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  // The room between the card and its petek. The map steps into it once, as the
  // first event opens, and is the same for every event after that.
  const GAP = [252, 482];
  function eventPose() {
    const h = GAP[1] - GAP[0], c = (GAP[0] + GAP[1]) / 2;
    if (screen() === 'ilce') { const k = Math.min(1, (h - 8) / (ILCE[open].h * ki)); return { ev: 1, k, dy: c - ROOM().y }; }
    const ys = $$('.mark', E.ist).map(m => Y0 + parseFloat(m.style.top)), a = Math.min(...ys), z = Math.max(...ys), b = onDrawing(home.ilce), own = Y0 + (b[1] + b[3]) / 2 * S0;
    const k = Math.min(1, (h - 34) / (z - a || 1)); return { ev: 1, k, dy: c - own - ((a + z) / 2 - own) * k };
  }
  const target = () => (first ? { ...POSE[away() ? 'ist' : 'ilce'], adds: 0, drw: 0 } : mk ? { ...POSE[screen()], drw: 0, adds: 0, ...eventPose() } : POSE[screen()]);
  function settle(ms) { drawDrawer(); drawFrame(); walk(target(), ms || 460); }
  function redraw() { run++; drawIst(); drawIlce(); drawPetek(); drawDrawer(); drawFrame(); render(target()); }
  function goFloor(f, fr) { floor = Math.max(0, Math.min(2, f)); far = !!fr; form = null; mk = null; picked = null; look = null; settle(); }
  const floorOf = (scr) => { const i = FLOORS.findIndex(r => r.includes(scr)); return [i, i >= 0 && FLOORS[i][1] === scr]; };
  const goMap = (scr) => { [floor, far] = floorOf(scr); form = null; picked = null; look = null; settle(640); };
  function goIlce(id) {
    if (first) { open = id; sel = null; first = 2; drawIlce(); settle(760); return; }
    if (id === home.ilce) { if (screen() !== 'ilce') { sel = null; drawIlce(); goMap('ilce'); } return; }
    if (screen() === 'ist') { look = look === id ? null : id; form = null; settle(1); }
  }
  // The app opens on the petek, whoever is on it.
  function startScreen() { open = home.ilce; sel = null; look = null; far = false; floor = floorOf('petek')[0]; }

  /* ── the finger ── */
  let drag = null, eat = false, scale = 1;
  const under = (e) => e.target.closest('.im-face, .v-face');
  ph.addEventListener('pointerdown', (e) => {
    if (e.button) return; const f = under(e); if (f) f.classList.add('down');
    drag = { y: e.clientY, x: e.clientX, t: e.timeStamp, f, id: e.pointerId, on: false, held: moving && !!mk && !!e.target.closest('.card'), pts: [], no: first || form || e.target.closest('.drw, .first') }; eat = false; if (drag.held) { glide++; moving = false; }
  });
  ph.addEventListener('pointermove', (e) => {
    if (!drag || drag.no || e.pointerId !== drag.id) return; const dy = (e.clientY - drag.y) / scale;
    const dx = (e.clientX - drag.x) / scale;
    // Sideways the strip is in the finger, and past its ends it only gives a little.
    if (mk && !drag.on && !drag.h && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { drag.h = true; glide++; moving = false; drag.x0 = dx; drag.pos = pos; if (drag.f) drag.f.classList.remove('down'); try { ph.setPointerCapture(drag.id); } catch (x) { /* gone already */ } }
    if (drag.h) {
      const n = markEvents().length - 1, p = drag.pos - (dx - drag.x0) / WIDE; drag.pts.push([e.timeStamp, p]); while (e.timeStamp - drag.pts[0][0] > 90) drag.pts.shift();
      pos = p < 0 ? p * 0.3 : p > n ? n + (p - n) * 0.3 : p; return track();
    }
    if (!drag.on) { if (Math.abs(dy) < 9 || Math.abs(dy) < Math.abs(e.clientX - drag.x) / scale) return; drag.on = true; run++; drag.p0 = target(); if (drag.f) drag.f.classList.remove('down'); try { ph.setPointerCapture(drag.id); } catch (x) { /* gone already */ } }
    const dir = dy > 0 ? -1 : 1, next = floor + dir, k = Math.min(1, Math.abs(dy) / 330);
    drag.dy = dy; drag.v = dy / Math.max(1, e.timeStamp - drag.t);
    render(next < 0 || next > 2 ? drag.p0 : mix(drag.p0, POSE[screenAt(next, far)], k));
  });
  const lift = (e) => { if (!drag) return; const d = drag; drag = null; $$('.down', ph).forEach(f => f.classList.remove('down')); if (d.h) {
    eat = true; setTimeout(() => { eat = false; }, 60); if (!mk) return;
    const a = d.pts[0], z = d.pts[d.pts.length - 1], v = e.type === 'pointerup' && a && z[0] > a[0] && e.timeStamp - z[0] < 60 ? (z[1] - a[1]) / (z[0] - a[0]) * 1000 : 0, from = Math.round(d.pos), n = markEvents().length - 1;
    // A third of a card is enough, or a flick; never more than one card at a time.
    const gone = pos + v * 0.16 - from;
    return glideTo(Math.max(0, Math.min(n, from + (Math.abs(gone) > 0.28 ? Math.sign(gone) : 0))), v);
  } if (d.held && mk) return glideTo(Math.round(pos)); if (!d.on) return; eat = true; setTimeout(() => { eat = false; }, 60); goFloor(floor + (Math.abs(d.dy) > 110 || Math.abs(d.v) > 0.45 ? (d.dy > 0 ? -1 : 1) : 0), far); };
  ph.addEventListener('pointerup', lift); ph.addEventListener('pointercancel', lift);
  ph.addEventListener('click', (e) => { if (eat) { e.stopPropagation(); e.preventDefault(); eat = false; } }, true);
  ph.addEventListener('click', (e) => {
    const t = (s) => e.target.closest(s), d = (s) => { const el = t(s); return el && el.dataset; }; let x;
    if (t('[data-devam]')) { first = 4; sel = null; drawIlce(); return settle(1); }
    if (t('.mark') && !first) {
      // Two marks can stand on each other: the nearer one is the one meant.
      const off = (m) => { const r = m.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY); };
      const m = e.detail ? $$('.mark', t('.mark').parentNode).reduce((a, b) => (off(b) < off(a) ? b : a)) : t('.mark');
      const k = m.dataset.mk, city = screen() === 'ist', same = mk && k === (mk.m || mk.ilce), on = mk && !city;
      mk = same ? null : { ilce: city ? k : open, m: city ? null : k, i: 0 }; if (mk && !city) mk.i = markEvents().findIndex(e => e.m === k);
      sel = mk && !city ? k : null; look = mk && city ? k : null; form = null; picked = null;
      // Another mark of the same ilçe: the strip runs to its card.
      if (mk && on) { drawFrame(); paintEvent(); return glideTo(mk.i, 0, true); }
      drawIlce(); return settle(560);
    }
    if (mk && (x = d('.cd')) && +x.t !== mk.i) { setEvent(+x.t); return glideTo(+x.t, 0, true); }
    if (mk && (x = d('[data-g]'))) { const p = gst[+x.g].p; picked = picked === p || p.me ? null : p; return drawFrame(); }
    // Anything but the card and its petek puts the event away, as in the app.
    if (mk && !t('.card') && !t('.gst') && !t('.logo, .uc button, .rail button')) { mk = null; sel = null; look = null; picked = null; drawIlce(); return settle(460); }
    if (!t('.card') && !t('.gst')) mk = null;
    if (t('.logo, .uc button')) {
      const u = d('.uc [data-u]');
      if (first && first < 4) return;
      // The lesson: out once, back once, and then the app opens where it opens.
      if (first === 4) { first = 5; return settle(900); }
      if (first === 5) { first = 6; settle(900); setTimeout(() => { if (first !== 6) return; first = 0; S.zaman = 'ilk'; segs(); startScreen(); drawIst(); drawIlce(); drawPetek(); settle(700); }, 1300); return; }
      if (first || (u && !!+u.u === far)) return;
      sel = null; form = null; picked = null; look = null; far = !far; $$('.hx.pk', ph).forEach(h => h.classList.remove('pk')); drawIlce(); return settle(700);
    }
    if ((x = d('.rail [data-f]'))) return goFloor(+x.f, far);
    if ((x = d('[data-add]'))) { const n = x.add === 'not'; form = form && !!form.not === n ? null : { not: n, t: '', m: homeArea().id, d: 1, kim: 'petek' }; sel = null; look = null; drawIlce(); return settle(1); }
    if (t('[data-fx]')) { form = null; return settle(1); }
    if (form && t('.drw')) {
      form.t = $('#f-t', ph).value; form.m = $('#f-m', ph).value;
      if ((x = d('[data-d]'))) form.d = +x.d; else if ((x = d('[data-k]'))) form.kim = x.k; else if (t('[data-send]')) {
        const a = area(home.ilce, form.m);
        added.push({ id: 'ben' + added.length, t: form.t.trim() || (form.not ? 'Fırının yanında yeni kahveci' : 'Kahve içelim, tanışalım'), m: a.id, mAd: a.ad, ilce: home.ilce, d: form.d, h: '19:00', mine: true, reach: { petek: 1, petek2: 2, koloni: 99 }[form.kim] });
        form = null; sel = a.id; drawIst(); drawIlce(); toast('Çıktı.'); return settle(1);
      } else return; drawForm(); return;
    }
    if (t('[data-call]')) return toast('Burada WhatsApp açılır: “Uğur seni peteğine çağırıyor.”');
    if (t('[data-x]')) { const ev = mk; mk = null; sel = null; look = null; picked = null; drawIlce(); return settle(ev ? 460 : 1); }
    if ((x = d('[data-go]'))) { nogo.delete(x.go); going.has(x.go) ? going.delete(x.go) : going.add(x.go); if (mk) return paintEvent(); const box = $('.drw .in', ph), sc = box ? box.scrollTop : 0; drawDrawer(); $('.drw .in', ph).scrollTop = sc; return; }
    if ((x = d('[data-no]'))) { going.delete(x.no); nogo.has(x.no) ? nogo.delete(x.no) : nogo.add(x.no); return paintEvent(); }
    if ((x = d('[data-p]'))) { picked = people(open)[+x.p]; return drawFrame(); }
    if ((x = d('.hx[data-c]'))) { const c = cells[+x.c].p; picked = picked === c || c.me ? null : c; $$('.hx.pk', ph).forEach(h => h.classList.remove('pk')); if (picked) cells[+x.c].el.classList.add('pk'); return drawFrame(); }
    if (t('.hx.seat')) return toast('Burada WhatsApp açılır: “Uğur seni peteğine çağırıyor.”');
    if ((x = d('.im-face'))) {
      if (first === 2 || first === 3) return settleIn(x.m);
      sel = sel === x.m ? null : x.m; picked = null; form = null; drawIlce(); return settle(1);
    }
    if ((x = d('.v-face, .k-face, .out [data-i]'))) return ILCE[x.i] && goIlce(x.i);
    if (sel || form || look) { sel = null; form = null; look = null; drawIlce(); settle(1); }
  });

  const settleIn = (m) => { home = { ilce: open, m }; sel = m; first = 3; drawIst(); drawIlce(); settle(1); };
  ph.addEventListener('change', (e) => { if (e.target.id === 'f-ilk' && e.target.value) settleIn(e.target.value); });

  /* ── the page round the phone ── */
  function segs() {
    for (const [k, list] of Object.entries(SEG)) $('#s-' + k).innerHTML = list.map(([v, t]) => '<button type="button" role="radio" aria-checked="' + (S[k] === v) + '" data-v="' + v + '">' + t + '</button>').join('');
  }
  function choose(id, v) {
    // Whose hexagons stand under an event is compared on the event that is open.
    if (id === 'kimler') { S.kimler = v; segs(); if (mk) return paintEvent(); goFloor(0); const m = $('.mark', E.ilc); return m && m.click(); }
    S[id] = v; mk = null; first = 0; sel = null; look = null; form = null; picked = null; open = home.ilce;
    keep(); segs(); redraw();
  }
  document.addEventListener('click', (e) => {
    const s = e.target.closest('.seg [data-v]'); if (s) return choose(s.closest('.seg').id.slice(2), s.dataset.v);
    const p = e.target.closest('.plan [data-f]'); if (p) { mk = null; first = 0; floor = +p.dataset.f; far = p.dataset.r === '1'; look = null; form = null; sel = null; picked = null; open = home.ilce; drawIst(); drawIlce(); return settle(620); }
    const h = e.target.closest('#hepsi [data-i]'); if (h) { mk = null; first = 0; home = { ilce: h.dataset.i, m: parts(h.dataset.i).reduce((a, b) => (b.c[2] > a.c[2] ? b : a)).id }; open = home.ilce; sel = null; look = null; form = null; picked = null; far = false; floor = floorOf('ilce')[0]; redraw(); $('.phone-col').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); }
  });
  $('#ilk').addEventListener('click', () => { S.zaman = 'ilk'; segs(); first = 1; far = false; form = null; sel = null; picked = null; floor = 0; redraw(); $('.phone-col').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); });
  function fit() { const col = $('.phone-col').clientWidth, one = innerWidth <= 880; scale = Math.min(1, (col - (one ? 34 : 18)) / 393, Math.max(0.7, (innerHeight - (one ? 96 : 250)) / 800)); const f = $('#fit'); f.style.cssText = 'width:' + 393 * scale + 'px;height:' + 800 * scale + 'px'; ph.style.transform = 'scale(' + scale + ')'; }
  addEventListener('resize', fit); fit();
  $('#n-m').textContent = Object.values(ILCE).reduce((a, i) => a + i.m.length, 0);
  $('#hepsi').innerHTML = Object.entries(ILCE).sort((a, b) => a[1].ad.localeCompare(b[1].ad, 'tr')).map(([id, i]) => '<button type="button" data-i="' + id + '"><svg viewBox="-10 -10 ' + (i.w + 20) + ' ' + (i.h + 54) + '" aria-hidden="true">' + H.svg(i, H.line(i) * 1.5) + '</svg>' + esc(i.ad) + '<small>' + i.m.length + ' mahalle</small></button>').join('');
  segs(); startScreen(); redraw();
  // Notes typed when this page still asked six questions are not thrown away.
  const old = [...Object.values(kept.not || {}), kept.genel].filter(Boolean);
  if (old.length) { $('#eski').hidden = false; $('#eski p').textContent = old.join('\n'); }
  window.__sim = { turn: (by) => { const n = markEvents().length, i = mk.i + by; if (i < 0 || i >= n) return false; setEvent(i); glideTo(i, 0, true); return true; }, S, choose, goFloor, goIlce, goMap, get screen() { return screen(); }, get far() { return away(); } };
})();
