// The ilçe layer's simulation. One phone, four arrangements of its screens.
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
  const to = (w) => { const t = tail(w); return w + "'" + (t.poss ? 'n' : t.vow ? 'y' : '') + (t.back ? 'a' : 'e'); };
  const of = (w) => { const t = tail(w); return w + "'" + (t.vow ? 'n' : '') + ({ a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[t.v]) + 'n'; };

  /* ── what can be chosen ── */
  const DUZEN = {
    yol: { t: 'Tek yol', say: 'İlçen, İstanbul ile peteğin arasında bir durak.',
      why: 'Ekranı çektikçe şehirden mahallene, oradan insanlarına inersin. Logonun tek işi kalır: herkesi göstermek. Arkanda duran harita da artık bütün İstanbul değil, kendi ilçen.', eksi: 'Sekme sayısı üçten dörde çıkar.' },
    logo: { t: 'Logo uzaklaştırır', say: 'Logo her katta aynı işi yapar: yakından uzağa.',
      why: 'Yakında ilçen, peteğin ve oyunların var. Logoya basınca İstanbul, bütün koloni ve herkesin sonuçları gelir. Yeni sekme gerekmez.', eksi: 'Logoya basılabildiğini bilmeyen biri İstanbul haritasını hiç görmez.' },
    iki: { t: 'Haritada iki düğme', say: 'Haritanın üstünde iki yazı durur: ilçen ve İstanbul.',
      why: 'Anlatmak gerekmez, düğmenin üstünde yazıyor. Logo bugünkü gibi kalır.', eksi: 'Logonun iki hali duruyor, üstüne bir geçiş daha ekleniyor. En çok ekranı olan düzen bu.' },
    bugun: { t: 'Bugünkü', say: 'Şu anki uygulama, ilçe ekranı yok.',
      why: 'Karşılaştırmak için. Üç kat var, logo her katın ikinci halini açıyor.', eksi: 'Peteği boş olan birinin kendi semtinde bakacağı bir yer yok.' },
  };
  const KARAR = [
    { id: 'duzen', q: '1. İlçe nerede dursun?', p: 'Telefonun üstündeki düğmelerle aynı seçim.', rec: 'yol', o: Object.entries(DUZEN).filter(([k]) => k !== 'bugun').map(([k, d]) => [k, d.t, d.say]) },
    { id: 'acilis', q: '2. Uygulama hangi ekranda açılsın?', p: 'Kimseyi tanımadan indiren birinin peteği boş. İlk gördüğü şey altı tane artı oluyor.', rec: 'duruma', o: [
      ['duruma', 'Yanında biri olana kadar ilçende, sonra petekte', 'Boş petek kimsenin ilk ekranı olmaz.'], ['petek', 'Hep petekte', 'Bugünkü gibi.'], ['ilce', 'Hep ilçende', 'Petek bir adım ötede kalır.']] },
    { id: 'ad', q: '3. Resmi mahalle mi, semt mi?', p: 'Beyoğlu’nun 45 resmi mahallesi var ve Taksim onlardan biri değil. Moda da değil, resmi adı Caferağa.', rec: 'semt', o: [
      ['semt', 'İnsanların söylediği ad', 'Taksim, Cihangir, Moda. Listeyi bir kere elden geçirmek gerekir.'], ['resmi', 'Resmi mahalle', 'Liste hazır, ama kimse “Caferağa’danım” demez.']] },
    { id: 'gorur', q: '4. Mahalleni kim görsün?', p: 'Artık tanımadığın insanlar var. Ad, yüz ve mahalle bir araya gelince bir insanı bulmak kolaylaşır.', rec: 'ilcem', o: [
      ['ilcem', 'Yalnız kendi ilçemdekiler', 'Beyoğlu’ndakine “Cihangir’den Uğur”, başkasına “Beyoğlu’ndan Uğur”.'], ['herkes', 'Herkes', 'Her yerde mahalle yazar.'], ['sec', 'Üye kendisi seçer', 'Ayarlarda bir satır daha.']] },
    { id: 'baska', q: '5. Başka bir ilçeye bakılabilsin mi?', p: 'Haritada komşu ilçeye basmayı dene.', rec: 'bak', o: [
      ['bak', 'Bakılsın, ama misafir olarak', 'Etkinliğine gidersin, oraya bir şey yazamazsın.'], ['kapali', 'Hayır, herkes kendi ilçesinde', 'Daha mahrem, ama şehri dolaşmak için bir sebep eksilir.'], ['yaz', 'Bakılsın, yazılsın da', 'İlçenin sahibi kalmaz.']] },
    { id: 'onay', q: '6. Bütün ilçeye açılan etkinlik nasıl çıksın?', p: 'Bugün bir üyenin planını en fazla kolonisi görüyor. İlçeye açılınca hiç tanımadığı insanlar da görecek.', rec: 'once', o: [
      ['once', 'Önce sen bakarsın', 'İlk aylar için. Yazı “bekliyor” diye durur, sen onaylayınca çıkar.'], ['petekli', 'Peteğinde biri olan hemen, olmayan onayla', 'Tanınan insan beklemez.'], ['hemen', 'Hemen çıkar', 'Kötü bir şey yazılırsa sen görene kadar durur.']] },
  ];
  const SEG = {
    duzen: Object.entries(DUZEN).map(([k, d]) => [k, d.t]),
    zaman: [['ilk', 'İlk günler'], ['ay', 'Bir ay sonra'], ['dolu', 'Kalabalık']],
    yazi: [['yok', 'Yok'], ['tek', 'Gelince söyler'], ['hep', 'Hepsi']],
  };
  const KEY = 'ist-ilce-sim-1';
  let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* private window */ }
  const S = Object.assign({ duzen: 'yol', zaman: 'ay', yazi: 'tek', acilis: '', ad: '', gorur: '', baska: '', onay: '', not: {}, genel: '', secti: {} }, kept);
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* the page works without it */ } };
  const K = (id) => S[id] || KARAR.find(k => k.id === id).rec;

  /* ── who and what is in the city: made up, the same every time ── */
  const rnd = (seed) => { let h = 1779033703; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = h << 13 | h >>> 19; return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const NAMES = 'Ayşe Mert Zeynep Emre Elif Can Defne Kerem Selin Burak Ece Onur Derya Barış Nil Kaan İpek Tuna Melis Ozan Seda Arda Naz Efe Lara Yiğit Su Deniz Aslı Berk'.split(' ');
  const HAIR = ['buzz', 'short', 'long', 'curly-long', 'side', 'curly', 'afro', 'bob', 'bangs', 'ponytail', 'bun', 'braids'], SHIRT = ['white', 'black', 'striped', 'collar', 'hoodie'], ACC = [null, null, null, null, 'glasses', 'sunglasses', 'headphones', 'earrings'];
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  let turn = 0;
  const person = (r) => ({ ad: NAMES[(turn += 1 + Math.floor(r() * 3)) % NAMES.length], look: [null, pick(r, HAIR), null, pick(r, ACC), pick(r, SHIRT)] });
  const ME = { ad: 'Uğur', look: [null, 'side', null, null, 'collar'], me: true };
  let home = { ilce: 'beyoglu', m: 'cihangir' };
  const parts = (id) => H.areas(ILCE[id], K('ad') === 'semt');
  const area = (id, m) => parts(id).find(a => a.id === m);
  // Where the reader lives, whatever the parts are called just now.
  function homeArea() { const a = area(home.ilce, home.m); if (a) return a; const list = parts(home.ilce); return list.find(x => x.id === 'cihangir') || list.reduce((p, q) => (q.c[2] > p.c[2] ? q : p)); }
  const folk = {}, added = [], going = new Set();
  function people(id) {
    const n = { ilk: 2, ay: 23, dolu: 160 }[S.zaman], key = id + S.zaman + K('ad') + homeArea().id;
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
  function events(id) {
    const key = id + S.zaman + K('ad') + home.ilce; if (!evs[key]) {
      const r = rnd('e' + id + S.zaman), mine = id === home.ilce, as = parts(id).filter(a => a.c[2] > 34);
      const n = { ilk: mine ? 1 : r() < 0.22 ? 1 : 0, ay: mine ? 4 : r() < 0.5 ? 1 + Math.floor(r() * 2) : 0, dolu: mine ? 9 : 2 + Math.floor(r() * 5) }[S.zaman], used = new Set();
      evs[key] = Array.from({ length: n }, (_, i) => { let t; do t = pick(r, WHAT); while (used.has(t) && used.size < WHAT.length); used.add(t); const a = pick(r, as), d = Math.min(4, Math.floor(i * 5 / n)); return { id: key + i, t, m: a.id, mAd: a.ad, ilce: id, d, h: pick(r, HOURS), kim: pick(r, NAMES) }; }).sort((a, b) => a.d - b.d);
    }
    return [...added.filter(e => e.ilce === id), ...evs[key]];
  }

  /* ── the petek ── */
  const DIRS = [[0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]];
  const STEP = [91.5, 79.3], CXY = [196, 452];
  const ringOf = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
  const field = []; for (let q = -6; q <= 6; q++) for (let r = -6; r <= 5; r++) { const x = CXY[0] + STEP[0] * (q + r / 2), y = CXY[1] + STEP[1] * r; if (x > -50 && x < 443 && y > 40 && y < 800) field.push({ q, r, x, y, ring: ringOf(q, r) }); }
  function colony() {
    const r = rnd('koloni' + S.zaman), near = { ilk: 0, ay: 4, dolu: 6 }[S.zaman], far = { ilk: 0, ay: 0.42, dolu: 0.92 }[S.zaman];
    const order = [1, 0, 3, 4, 2, 5], full = new Set(order.slice(0, near).map(i => DIRS[i].join()));
    const ids = Object.keys(ILCE); turn = 0;
    return field.map(c => {
      if (!c.ring) { const h = homeArea(); return { ...c, p: { ...ME, ilce: home.ilce, m: h.id, mAd: h.ad } }; }
      const has = c.ring === 1 ? full.has([c.q, c.r].join()) : c.ring === 2 ? r() < far : r() < far * (c.ring === 3 ? 0.7 : 0.35);
      if (!has) return { ...c, seat: c.ring === 1 };
      const id = r() < 0.5 ? home.ilce : pick(r, ids), a = pick(r, parts(id));
      return { ...c, p: { ...person(r), ilce: id, m: a.id, mAd: a.ad, note: r() < 0.3, score: r() < 0.6 ? 2 + Math.floor(r() * 5) + '/6' : '' } };
    });
  }
  // The rule of decision 4, in one place: what is printed under a name.
  const whence = (p) => { const m = K('gorur') === 'herkes' || p.ilce === home.ilce || p.me; return m ? from(p.mAd) : from(ILCE[p.ilce].ad); };

  /* ── the screens of each arrangement, floor by floor from the top ── */
  const P = (z, map, pet, all, res, gam, adds, drw) => ({ z, map, pet, all, res, gam, adds, drw });
  const POSE = {
    ist: P(0, 1, 0, 0, 0, 0, 1, 1), ilce: P(1, 1, 0, 0, 0, 0, 1, 1),
    petek: P(1, 0.34, 1, 0, 0, 0.42, 0, 0), petekI: P(0, 0.34, 1, 0, 0, 0.42, 0, 0),
    oyun: P(1, 0.1, 1, 0, 1, 1, 0, 0), oyunI: P(0, 0.1, 1, 0, 1, 1, 0, 0),
    koloni: P(1, 0, 1, 1, 0, 0, 0, 0), notlar: P(0, 0, 1, 1, 0, 0, 0, 0), sonuc: P(1, 0, 1, 1, 1, 0, 0, 0),
  };
  const LAY = {
    bugun: [['ist', 'notlar'], ['petekI', 'koloni'], ['oyunI', 'sonuc']],
    logo: [['ilce', 'ist'], ['petek', 'koloni'], ['oyun', 'sonuc']],
    iki: [['ilce', 'notlar'], ['petek', 'koloni'], ['oyun', 'sonuc']],
    yol: [['ist', null], ['ilce', null], ['petek', 'koloni'], ['oyun', 'sonuc']],
  };
  const TITLE = { ist: () => 'İstanbul', ilce: () => ILCE[open].ad, petek: () => 'Peteğin', petekI: () => 'Peteğin', oyun: () => 'Oyunlar', oyunI: () => 'Oyunlar', koloni: () => 'Bütün koloni', notlar: () => 'Koloni ve notları', sonuc: () => 'Herkesin sonucu' };
  let floor = 2, far = false, mapMode = 'ilce', open = home.ilce, sel = null, picked = null, form = null, first = 0, shown = {};
  const floors = () => LAY[S.duzen];
  function screenAt(f, fr) {
    let s = fr ? floors()[f][1] || floors()[f][0] : floors()[f][0];
    if (S.duzen === 'iki' && f === 0 && !fr && mapMode === 'ist') s = 'ist';
    return s;
  }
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
    '<div class="adds"></div><div class="rail" role="navigation" aria-label="Katlar"></div><div class="iki"></div><div class="drw"></div><div id="ek"></div>' +
    '<div class="bar-t"><div id="who"></div><div>5 OCAK<small>SALI</small></div></div><div class="bar-b"></div><button type="button" class="logo" aria-label="İstanbulite"><i></i><i></i></button>';
  const E = Object.fromEntries([['ist', '#ist'], ['ilc', '#ilc'], ['pet', '#pet'], ['gcap', '.gcap'], ['games', '.games'], ['adds', '.adds'], ['rail', '.rail'], ['iki', '.iki'], ['drw', '.drw'], ['ek', '#ek'], ['who', '#who']].map(([k, s]) => [k, $(s, ph)]));

  const mark = (x, y, n, wait) => '<span class="mark' + (wait ? ' wait' : '') + '" style="left:' + x + 'px;top:' + y + 'px"><i></i><i></i>' + (n > 1 ? '<b>' + n + '</b>' : '') + '</span>';
  function drawIst() {
    E.ist.innerHTML = '<svg width="' + 1080 * S0 + '" height="' + 1920 * S0 + '" viewBox="0 0 1080 1920"><path class="v-land" d="' + IST.land + '"/><path class="im-side" d="' + IST.ink + '" style="pointer-events:none"/>' +
      IST.districts.map(d => '<path class="v-face' + (d.id === home.ilce && first !== 1 ? ' own' : '') + '" data-i="' + d.id + '" d="' + d.d + '"/>').join('') +
      '<path class="v-edge" d="' + IST.edge + '"/><path class="v-ink" d="' + IST.ink + '"/></svg>' +
      (first ? '' : Object.keys(DIST).filter(reachable).map(id => { const n = events(id).length, d = IST.districts.find(q => q.id === id), x = d.cx * S0, scr = X0 + x; return n ? mark(Math.max(18 - X0, Math.min(375 - X0, x)), d.cy * S0, n) : ''; }).join(''));
  }
  // An ilçe in the room between the bars and the drawer.
  const ROOM = () => (first ? { x: 196, y: 400, w: 352, h: 470 } : S.duzen === 'iki' ? { x: 217, y: 304, w: 322, h: 304 } : { x: 217, y: 330, w: 322, h: 358 });
  let ki = 1;
  function drawIlce() {
    const il = ILCE[open], R = ROOM(), as = parts(open), mine = open === home.ilce && !first ? homeArea().id : null;
    ki = Math.min(R.w / il.w, R.h / il.h);
    const evn = {}; if (!first) events(open).forEach(e => { (evn[e.m] = evn[e.m] || []).push(e); });
    const around = il.yakin.map(([id]) => { const [gx, gy, k] = il.geo; return '<path class="k-face" data-i="' + id + '" stroke-width="' + 2 / ki + '" d="' + H.d(MAP.komsu[id].map(r => r.map((v, i) => Math.round((v - (i % 2 ? gy : gx)) * k)))) + '"/>'; }).join('') +
      il.yakin.map(([id, x, y, r]) => { const f = Math.min(10.5, 2 * r * ki / (ILCE[id].ad.length * 0.62)); return f < 6 ? '' : '<text class="k-ad" x="' + x + '" y="' + (y + 4 / ki) + '" font-size="' + f / ki + '">' + esc(up(ILCE[id].ad)) + '</text>'; }).join('');
    const label = (a) => {
      const r = a.c[2] * ki, name = up(a.ad), w = name.split(' '), cut = [[name]];
      for (let i = 1; i < w.length; i++) cut.push([w.slice(0, i).join(' '), w.slice(i).join(' ')]);
      const size = (ls) => Math.min(11, 2.12 * r / (Math.max(...ls.map(l => l.length)) * 0.68), 1.7 * r / ls.length), ls = cut.reduce((p, q) => (size(q) > size(p) + 0.4 ? q : p));
      let f = size(ls); const hot = a.id === mine || a.id === sel;
      if (f < 5.8) { if (!hot) return ''; f = 9; }
      const drop = evn[a.id] ? Math.min(16, r * 0.62) : 0, y0 = a.c[1] + (drop - (ls.length - 1) * f * 0.55 + f * 0.36) / ki;
      return ls.map((l, i) => '<text class="m-ad' + (hot ? ' lt' : '') + '" x="' + a.c[0] + '" y="' + (y0 + i * f * 1.08 / ki) + '" font-size="' + f / ki + '">' + esc(l) + '</text>').join('');
    };
    E.ilc.innerHTML = '<svg width="' + il.w * ki + '" height="' + il.h * ki + '" viewBox="0 0 ' + il.w + ' ' + il.h + '">' + around + H.svg(il, K('ad') === 'semt') + as.map(label).join('') + '</svg>' +
      Object.entries(evn).map(([m, es]) => { const a = as.find(q => q.id === m); return a ? mark(a.c[0] * ki, a.c[1] * ki - Math.min(8, a.c[2] * ki * 0.3), es.length, es.every(e => e.wait)) : ''; }).join('');
    $$('.im-face', E.ilc).forEach(f => { f.classList.toggle('own', f.dataset.m === mine); f.classList.toggle('sel', f.dataset.m === sel); });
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
    (e.wait ? '<span>Bekliyor</span>' : e.mine ? '<span>Senin</span>' : '<button type="button" data-go="' + e.id + '" class="' + (going.has(e.id) ? 'on' : '') + '">' + (going.has(e.id) ? 'GELİYORUM' : 'GİDİYORUM') + '</button>') + '</div>';
  const guest = () => open !== home.ilce;
  function drawDrawer() {
    const s = screen(), D = E.drw; D.classList.toggle('form', !!form);
    if (form) return drawForm();
    if (s === 'ist') {
      const mine = Object.keys(ILCE).flatMap(id => events(id)).filter(e => going.has(e.id) || e.mine);
      D.innerHTML = '<div class="hd"><b>AJANDAM</b></div><div class="in">' + (mine.length ? mine.map(e => evRow(e, true)).join('') : '<p class="none">Ajandanda henüz bir şey yok. Haritada bir ilçeye bas.</p>') + '</div>'; return;
    }
    const il = ILCE[open], a = sel && area(open, sel), all = people(open), who = a ? all.filter(p => p.m === a.id) : all, ev = events(open).filter(e => !a || e.m === a.id);
    const others = who.filter(p => !p.me), meHere = who.length !== others.length;
    // An empty place never says "0": it says what to do about it.
    const quiet = !others.length ? '<p class="none">' + (guest() ? esc(at(a ? a.ad : il.ad)) + ' henüz kimse yok.' : meHere ? esc(at(a ? a.ad : il.ad)) + ' ilk sensin.<button type="button" data-call>KOMŞUNU ÇAĞIR</button>' : esc(at(a.ad)) + ' henüz kimse yok.<button type="button" data-call>TANIDIĞIN VARSA ÇAĞIR</button>') + '</p>' : '';
    const seen = K('gorur') === 'herkes' || !guest();
    D.innerHTML = '<div class="hd"><b>' + esc(up(a ? a.ad : il.ad)) + '</b>' + (a ? '<button type="button" data-x aria-label="Kapat">×</button>' : '') + '</div>' +
      (others.length || ev.length ? '<div class="bnd"><span>' + (others.length ? others.length + ' KİŞİ' + (meHere ? ' VE SEN' : '') : '') + '</span><span>' + (ev.length ? ev.length + ' ETKİNLİK, BU HAFTA' : '') + '</span></div>' : '') + '<div class="in">' +
      quiet + (others.length && (!a || seen) ? '<div class="ppl">' + others.slice(0, 24).map((p, i) => '<button type="button" data-p="' + all.indexOf(p) + '"><span class="hx">' + face(p) + '</span>' + esc(p.ad) + '</button>').join('') + '</div>' : '') +
      (ev.length ? ev.map(e => evRow(e)).join('') : a ? '' : '<p class="none">Bu hafta ' + esc(at(il.ad)) + ' bir şey yok.</p>') +
      (!a && S.zaman === 'ilk' && !guest() ? '<p class="lb">YAKININDA</p>' + (il.yakin.flatMap(([id]) => events(id)).slice(0, 3).map(e => evRow(e, true)).join('') || '<p class="none">Komşu ilçelerde de bu hafta bir şey yok.</p>') : '') + '</div>';
  }
  const REACH = [['petek', 'PETEĞİM'], ['koloni', 'KOLONİM'], ['ilce', 'İLÇEM']];
  function drawForm() {
    const as = parts(home.ilce), il = ILCE[home.ilce].ad, near = cells.filter(c => c.ring === 1 && c.p).length;
    const waits = K('onay') === 'once' || (K('onay') === 'petekli' && !near);
    const note = { petek: near ? 'Yanında duran ' + near + ' kişi görür.' : 'Peteğinde henüz kimse yok, kimse görmez.', koloni: 'Peteğinin bağlı olduğu herkes görür.', ilce: waits ? 'Önce biz bakarız, sonra bütün ' + il + ' görür.' : 'Bütün ' + il + ' hemen görür.' }[form.kim];
    E.drw.innerHTML = '<div class="hd"><b>' + (form.not ? 'NE DİYORSUN?' : 'NEREYE GİDİYORSUN?') + '</b><button type="button" data-fx aria-label="Kapat">×</button></div><div class="in">' +
      '<p class="lb">' + (form.not ? 'NOTUN' : 'NE YAPACAKSIN') + '</p><input id="f-t" maxlength="60" aria-label="Ne" placeholder="' + (form.not ? 'Fırının yanında yeni kahveci' : 'Kahve içelim, tanışalım') + '" value="' + esc(form.t) + '">' +
      '<p class="lb">NEREDE</p><select id="f-m" aria-label="Nerede">' + as.map(a => '<option value="' + a.id + '"' + (a.id === form.m ? ' selected' : '') + '>' + esc(a.ad) + '</option>').join('') + '</select>' +
      (form.not ? '' : '<p class="lb">NE ZAMAN</p><div class="ch">' + DAYS.map((d, i) => '<button type="button" data-d="' + i + '" class="' + (i === form.d ? 'on' : '') + '">' + d + '</button>').join('') + '</div>') +
      '<p class="lb">KİM GÖRSÜN</p><div class="ch">' + REACH.map(([k, t]) => '<button type="button" data-k="' + k + '" class="' + (k === form.kim ? 'on' : '') + '">' + t + '</button>').join('') + '</div><p class="hint">' + esc(note) + '</p><button type="button" class="go" data-send>DUYUR</button></div>';
  }

  /* ── the words round the edge ── */
  let hush = 0;
  function drawFrame() {
    const s = screen(), k = S.duzen, h = homeArea();
    ph.classList.toggle('far', far && !first);
    const w = picked || { ...ME, ilce: home.ilce, mAd: h.ad, me: true };
    E.who.innerHTML = first && first < 3 ? 'UĞUR<small>HOŞ GELDİN</small>' : picked ? '<span class="pick">' + esc(up(whence(w) + ' ' + w.ad)) + '</span><small>BAS, PROFİLİNİ GÖR</small>' : esc(up(w.ad)) + '<small>' + esc(up(w.mAd + ', ' + ILCE[w.ilce].ad)) + '</small>';
    const tabs = k === 'yol' ? ['ist', 'ilce', 'petek', 'oyun'] : [k === 'bugun' ? 'ist' : k === 'logo' && !far ? 'ilce' : 'ist', 'petek', 'oyun'];
    const word = (t) => ({ ist: k === 'iki' ? 'HARİTA' : 'İSTANBUL', ilce: up(ILCE[s === 'ilce' ? open : home.ilce].ad), petek: 'PETEK', oyun: 'OYUN' }[t]);
    E.rail.innerHTML = tabs.map((t, i) => '<button type="button" data-f="' + i + '" class="' + (i === floor ? 'on' : '') + '" aria-label="' + esc(word(t)) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[t] + '</svg>' + (S.yazi === 'hep' || (S.yazi === 'tek' && i === floor) ? '<span>' + esc(word(t)) + '</span>' : '') + '</button>').join('');
    E.rail.classList.remove('quiet'); clearTimeout(hush); if (S.yazi === 'tek') hush = setTimeout(() => E.rail.classList.add('quiet'), 2200);
    E.adds.innerHTML = s === 'ilce' && guest() && K('baska') !== 'yaz' ? '<button type="button" class="guest" data-home>MİSAFİRSİN. ' + esc(up(to(ILCE[home.ilce].ad))) + ' DÖN</button>'
      : ['not', 'plan'].map(t => '<button type="button" data-add="' + t + '" class="' + (form && !!form.not === (t === 'not') ? 'on' : '') + '">' + (t === 'not' ? 'NOT EKLE +' : 'ETKİNLİK EKLE +') + '</button>').join('');
    E.iki.innerHTML = k === 'iki' ? [['ilce', up(ILCE[open].ad)], ['ist', 'İSTANBUL']].map(([m, t]) => '<button type="button" data-mm="' + m + '" class="' + (mapMode === m ? 'on' : '') + '">' + esc(t) + '</button>').join('') : '';
    ph.classList.toggle('ilk', !!first);
    drawFirst(); drawPlan();
    $('#say').textContent = say(s);
  }
  function say(s) {
    if (first) return ['', 'İlk açılış: ilçesine haritadan basıyor.', 'Harita ilçesine indi, mahallesine basıyor.', 'Adı ve yeri belli oldu. Hepsi iki basış.'][first];
    const L = { bugun: 'Logo: ' + (far ? 'geri döner.' : 'bu katın ikinci halini açar.'), logo: 'Logo: ' + (far ? 'yakına getirir.' : 'uzaklaştırır.'), iki: 'Logo: ' + (far ? 'geri döner.' : 'bütün koloniyi açar.'), yol: 'Logo: ' + (far ? 'geri döner.' : 'herkesi gösterir.') }[S.duzen];
    return 'Şu an: ' + TITLE[s]() + '. ' + L;
  }

  /* ── the first opening ── */
  const missing = Object.keys(ILCE).filter(id => !reachable(id)).sort((a, b) => ILCE[a].ad.localeCompare(ILCE[b].ad, 'tr'));
  function drawFirst() {
    if (!first) { if (!$('.toast', E.ek)) E.ek.innerHTML = ''; return; }
    if (first === 1) E.ek.innerHTML = '<div class="first t"><b>Nerede oturuyorsun?</b><p>Haritada ilçene bas.</p></div><div class="out"><p>Haritaya sığmayanlar:</p><div>' + missing.map(id => '<button type="button" data-i="' + id + '">' + esc(up(ILCE[id].ad)) + '</button>').join('') + '</div></div>';
    if (first === 2) E.ek.innerHTML = '<div class="first t"><b>' + esc(of(ILCE[open].ad)) + ' neresinde?</b><p>Mahallene bas. Yanlış yer mi? Komşu ilçeye de basabilirsin.</p></div>';
    if (first === 3) { const h = homeArea(); E.ek.innerHTML = '<div class="first b"><span class="hx">' + face(ME) + '</span><div><small>ARTIK SEN</small><b>' + esc(from(h.ad)) + ' Uğur</b></div><button type="button" class="go" data-basla>BAŞLA</button></div>'; }
  }
  function toast(t) { E.ek.innerHTML = '<div class="toast">' + esc(t) + '</div>'; const el = E.ek.firstChild; setTimeout(() => el.remove(), 2600); }

  /* ── the arrangement drawn beside the phone ── */
  function drawPlan() {
    const d = DUZEN[S.duzen], fs = floors(), s = screen(), cellsOf = [], names = new Set();
    fs.forEach(([a, b], i) => {
      const list = S.duzen === 'iki' && i === 0 ? [['ilce', 0, 'ilce'], ['notlar', 1], ['ist', 0, 'ist'], null] : [[a, 0], b ? [b, 1] : null];
      list.forEach(c => { if (c) names.add(c[0]); cellsOf.push(c ? '<button type="button" data-f="' + i + '" data-r="' + c[1] + '"' + (c[2] ? ' data-mm="' + c[2] + '"' : '') + ' class="' + (i === floor && c[0] === s ? 'on' : '') + '">' + esc(c[0] === 'ilce' ? 'İlçen' : TITLE[c[0]]()) + '</button>' : '<i></i>'); });
    });
    $('#duzen').innerHTML = '<h3>' + d.t + '</h3><p class="why">' + d.why + ' <strong>Eksisi:</strong> ' + d.eksi + '</p><div class="plan"><b>Çekerek</b><b>' + (S.duzen === 'logo' ? 'Logo: uzak' : 'Logoya basınca') + '</b>' + cellsOf.join('') + '</div><p class="n">' + names.size + ' ekran</p>';
  }

  /* ── posing ── */
  const lerp = (a, b, t) => a + (b - a) * t, ramp = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  const mix = (a, b, t) => Object.fromEntries(Object.keys(a).map(k => [k, lerp(a[k], b[k], t)]));
  let pose = null;
  const show = (el, o, touch) => { el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; el.style.pointerEvents = touch && o > 0.8 ? 'auto' : 'none'; };
  function render(p) {
    pose = p;
    const il = ILCE[open], b = onDrawing(open), R = ROOM(), bw = Math.max(8, b[2] - b[0]), bh = Math.max(8, b[3] - b[1]);
    const s1 = ki * Math.sqrt(il.w * il.h / (bw * bh)), z = p.z, s = S0 * Math.pow(s1 / S0, z), e = z * z * (3 - 2 * z);
    const mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2, cx = lerp(X0 + mx * S0, R.x, e), cy = lerp(Y0 + my * S0 + (first ? 36 : 0), R.y, e);
    // Up at the petek the map rides a little lower, under the people.
    const low = (1 - p.map) * 26;
    E.ist.style.transform = 'translate(' + (cx - mx * s) + 'px,' + (cy - my * s + low) + 'px) scale(' + s / S0 + ')';
    const q = s / s1;
    E.ilc.style.transform = 'translate(' + (cx - il.w * ki * q / 2) + 'px,' + (cy - il.h * ki * q / 2 + low) + 'px) scale(' + q + ')';
    show(E.ist, p.map * (1 - ramp(0.35, 0.8, z)), true); show(E.ilc, p.map * ramp(0.12, 0.5, z), true);
    if (p.map < 0.9) E.ist.style.pointerEvents = E.ilc.style.pointerEvents = 'none';
    for (const c of cells) {
      const near = c.ring < 2, on = near ? (c.seat ? p.pet * (1 - p.res) : p.pet) : ramp((c.ring - 1.6) * 0.16, (c.ring - 1.6) * 0.16 + 0.35, p.all);
      const k = 0.4 + 0.6 * Math.min(1, on * 1.4);
      c.el.style.transform = 'translate(' + (c.x - 43) + 'px,' + (c.y - 49.6 + (1 - p.pet) * 60) + 'px) scale(' + k + ')';
      show(c.el, on, true); if (!near && !c.p) c.el.style.pointerEvents = 'none';
      if (c.av) { c.av.style.opacity = 1 - p.res; c.em.style.opacity = p.res; }
      if (c.nt) show(c.nt, p.all * (1 - p.res));
    }
    show(E.gcap, p.res * (1 - p.all)); show(E.games, p.gam); E.games.style.transform = 'translateY(' + (1 - p.gam) * (p.all ? 90 : 26) + 'px)';
    show(E.adds, p.adds, true); E.adds.style.transform = 'translateY(' + (p.adds - 1) * 50 + 'px)';
    show(E.drw, p.drw > 0.02 ? 1 : 0, true); E.drw.style.transform = 'translateY(' + (1 - p.drw) * 105 + '%)';
    show(E.iki, p.drw * (form ? 0 : 1), true); E.iki.style.bottom = 52 + E.drw.offsetHeight + 10 + 'px';
    if (first) { show(E.adds, 0); show(E.drw, 0); show(E.iki, 0); show(E.games, 0); }
    show(E.rail, first ? 0 : form ? 0.15 : 1, true);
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
  const target = () => (first ? { ...POSE[first === 1 ? 'ist' : 'ilce'], adds: 0, drw: 0 } : POSE[screen()]);
  function settle(ms) { drawDrawer(); drawFrame(); walk(target(), ms || 460); }
  function redraw() { run++; drawIst(); drawIlce(); drawPetek(); drawDrawer(); drawFrame(); render(target()); }
  function goFloor(f, fr) { floor = Math.max(0, Math.min(floors().length - 1, f)); far = !!fr && !!floors()[floor][1]; form = null; picked = null; if (screen() !== 'ilce' && open !== home.ilce && screen() !== 'ist') { open = home.ilce; sel = null; drawIlce(); } settle(); }
  const floorOf = (scr) => { const i = floors().findIndex(r => r.includes(scr)); return [i, i >= 0 && floors()[i][1] === scr]; };
  function goMap(scr) {   // İstanbul or an ilçe, wherever this arrangement keeps it
    if (S.duzen === 'iki') { mapMode = scr; floor = 0; far = false; } else { const [f, fr] = floorOf(scr); if (f < 0) return toast('Bugünkü uygulamada ilçe ekranı yok.'); floor = f; far = fr; }
    form = null; picked = null; settle(640);
  }
  function goIlce(id) {
    if (first) { open = id; sel = null; first = 2; drawIlce(); settle(760); return; }
    if (S.duzen === 'bugun') return toast('Bugünkü uygulamada ilçe ekranı yok.');
    if (id !== home.ilce && K('baska') === 'kapali') return toast('Buraya yalnız ' + (tail(ILCE[id].ad).poss ? ILCE[id].ad + 'nda' : at(ILCE[id].ad)) + ' oturanlar girebilir.');
    const hop = screen() === 'ilce'; open = id; sel = null; drawIlce();
    if (hop) { form = null; picked = null; E.ilc.animate([{ opacity: 0 }, { opacity: 1 }], 260); settle(1); } else goMap('ilce');
  }
  function startScreen() {
    const lone = !cells.some(c => c.ring === 1 && c.p), w = K('acilis'), il = S.duzen !== 'bugun' && (w === 'ilce' || (w === 'duruma' && lone));
    open = home.ilce; sel = null; mapMode = 'ilce'; far = false; floor = il ? floorOf('ilce')[0] : floors().length - 2;
  }

  /* ── the finger ── */
  let drag = null, eat = false, scale = 1;
  const under = (e) => e.target.closest('.im-face, .v-face');
  ph.addEventListener('pointerdown', (e) => {
    if (e.button) return; const f = under(e); if (f) f.classList.add('down');
    drag = { y: e.clientY, x: e.clientX, t: e.timeStamp, f, id: e.pointerId, on: false, no: first || form || e.target.closest('.drw, .first') }; eat = false;
  });
  ph.addEventListener('pointermove', (e) => {
    if (!drag || drag.no || e.pointerId !== drag.id) return; const dy = (e.clientY - drag.y) / scale;
    if (!drag.on) { if (Math.abs(dy) < 9 || Math.abs(dy) < Math.abs(e.clientX - drag.x) / scale) return; drag.on = true; run++; drag.p0 = target(); if (drag.f) drag.f.classList.remove('down'); try { ph.setPointerCapture(drag.id); } catch (x) { /* gone already */ } }
    const dir = dy > 0 ? -1 : 1, next = floor + dir, k = Math.min(1, Math.abs(dy) / 330);
    drag.dy = dy; drag.v = dy / Math.max(1, e.timeStamp - drag.t);
    render(next < 0 || next >= floors().length ? drag.p0 : mix(drag.p0, POSE[screenAt(next, far)], k));
  });
  const lift = () => { if (!drag) return; const d = drag; drag = null; $$('.down', ph).forEach(f => f.classList.remove('down')); if (!d.on) return; eat = true; setTimeout(() => { eat = false; }, 60); goFloor(floor + (Math.abs(d.dy) > 110 || Math.abs(d.v) > 0.45 ? (d.dy > 0 ? -1 : 1) : 0), far); };
  ph.addEventListener('pointerup', lift); ph.addEventListener('pointercancel', lift);
  ph.addEventListener('click', (e) => { if (eat) { e.stopPropagation(); e.preventDefault(); eat = false; } }, true);
  ph.addEventListener('click', (e) => {
    const t = (s) => e.target.closest(s), d = (s) => { const el = t(s); return el && el.dataset; }; let x;
    if (t('[data-basla]')) { first = 0; S.zaman = 'ilk'; segs(); startScreen(); redraw(); return; }
    if (t('.logo')) { if (first) return; if (!far && !floors()[floor][1]) return goFloor(floorOf('petek')[0], true); sel = null; form = null; picked = null; far = !far; if (screen() === 'ilce' && open !== home.ilce) open = home.ilce; drawIlce(); settle(620); return; }
    if ((x = d('.rail [data-f]'))) return goFloor(+x.f, far && S.duzen !== 'logo');
    if ((x = d('.iki [data-mm]'))) return goMap(x.mm);
    if (t('[data-home]')) return goIlce(home.ilce);
    if ((x = d('[data-add]'))) { const n = x.add === 'not'; form = form && !!form.not === n ? null : { not: n, t: '', m: homeArea().id, d: 1, kim: S.duzen === 'bugun' ? 'petek' : 'ilce' }; sel = null; drawIlce(); return settle(1); }
    if (t('[data-fx]')) { form = null; return settle(1); }
    if (form && t('.drw')) {
      form.t = $('#f-t', ph).value; form.m = $('#f-m', ph).value;
      if ((x = d('[data-d]'))) form.d = +x.d; else if ((x = d('[data-k]'))) form.kim = x.k; else if (t('[data-send]')) {
        const lone = !cells.some(c => c.ring === 1 && c.p), wait = form.kim === 'ilce' && (K('onay') === 'once' || (K('onay') === 'petekli' && lone)), a = area(home.ilce, form.m);
        added.push({ id: 'ben' + added.length, t: form.t.trim() || (form.not ? 'Fırının yanında yeni kahveci' : 'Kahve içelim, tanışalım'), m: a.id, mAd: a.ad, ilce: home.ilce, d: form.d, h: '19:00', wait, mine: true });
        form = null; if (S.duzen !== 'bugun') { sel = a.id; } drawIst(); drawIlce(); toast(wait ? 'Bize geldi. Bakınca bütün ' + ILCE[home.ilce].ad + ' görecek.' : 'Çıktı.'); return settle(1);
      } else return; drawForm(); return;
    }
    if (t('[data-call]')) return toast('Burada WhatsApp açılır: “Uğur seni peteğine çağırıyor.”');
    if (t('[data-x]')) { sel = null; drawIlce(); return settle(1); }
    if ((x = d('[data-go]'))) { going.has(x.go) ? going.delete(x.go) : going.add(x.go); const sc = $('.drw .in', ph).scrollTop; drawDrawer(); $('.drw .in', ph).scrollTop = sc; return; }
    if ((x = d('[data-p]'))) { picked = people(open)[+x.p]; return drawFrame(); }
    if ((x = d('.hx[data-c]'))) { const c = cells[+x.c].p; picked = picked === c || c.me ? null : c; $$('.hx.pk', ph).forEach(h => h.classList.remove('pk')); if (picked) cells[+x.c].el.classList.add('pk'); return drawFrame(); }
    if (t('.hx.seat')) return toast('Burada WhatsApp açılır: “Uğur seni peteğine çağırıyor.”');
    if ((x = d('.im-face'))) {
      if (first === 2 || first === 3) { home = { ilce: open, m: x.m }; sel = x.m; first = 3; drawIlce(); return settle(1); }
      sel = sel === x.m ? null : x.m; picked = null; form = null; drawIlce(); return settle(1);
    }
    if ((x = d('.v-face, .k-face, .out [data-i]'))) return ILCE[x.i] && goIlce(x.i);
    if (sel || form) { sel = null; form = null; drawIlce(); settle(1); }
  });

  /* ── the page round the phone ── */
  function segs() {
    for (const [k, list] of Object.entries(SEG)) $('#s-' + k).innerHTML = list.map(([v, t]) => '<button type="button" role="radio" aria-checked="' + (S[k] === v) + '" data-v="' + v + '">' + t + '</button>').join('');
  }
  function kararlar() {
    $('#kararlar').innerHTML = KARAR.map(k => '<div class="karar"><h3>' + k.q + '</h3><p>' + k.p + '</p><div class="opts" role="radiogroup" aria-label="' + esc(k.q) + '">' +
      k.o.map(([v, t, s]) => '<button type="button" role="radio" class="' + (v === k.rec ? 'rec' : '') + '" aria-checked="' + (!!S.secti[k.id] && S[k.id] === v) + '" data-k="' + k.id + '" data-v="' + v + '"><b>' + t + '</b><span>' + s + '</span></button>').join('') +
      '</div><textarea rows="1" id="not-' + k.id + '" aria-label="' + esc(k.q) + ' için not" placeholder="Notun">' + esc(S.not[k.id] || '') + '</textarea></div>').join('');
  }
  function choose(id, v) {
    const was = screen(); S[id] = v; if (id === 'ad') { sel = null; home.m = homeArea().id; }
    if (id === 'duzen') { const scr = first ? 'petek' : was; const alike = { petekI: 'petek', petek: 'petekI', oyunI: 'oyun', oyun: 'oyunI' }; mapMode = scr === 'ist' ? 'ist' : 'ilce'; let [f, fr] = floorOf(scr); if (f < 0) [f, fr] = floorOf(alike[scr] || ''); if (S.duzen === 'iki' && scr === 'ist') f = 0, fr = false; if (f < 0) f = 0, fr = false; floor = f; far = fr; first = 0; open = home.ilce; sel = null; form = null; }
    if (id === 'zaman') { picked = null; sel = null; }
    if (id === 'acilis') { first = 0; startScreen(); }
    keep(); segs(); kararlar(); redraw();
  }
  document.addEventListener('click', (e) => {
    const s = e.target.closest('.seg [data-v]'); if (s) return choose(s.closest('.seg').id.slice(2), s.dataset.v);
    const o = e.target.closest('.opts [data-v]'); if (o) { S.secti[o.dataset.k] = 1; return choose(o.dataset.k, o.dataset.v); }
    const p = e.target.closest('.plan [data-f]'); if (p) { first = 0; if (p.dataset.mm) mapMode = p.dataset.mm; floor = +p.dataset.f; far = p.dataset.r === '1'; form = null; sel = null; picked = null; open = home.ilce; drawIst(); drawIlce(); return settle(620); }
    const h = e.target.closest('#hepsi [data-i]'); if (h) { first = 0; if (S.duzen === 'bugun') S.duzen = 'yol'; home = { ilce: h.dataset.i, m: parts(h.dataset.i).reduce((a, b) => (b.c[2] > a.c[2] ? b : a)).id }; open = home.ilce; sel = null; form = null; picked = null; far = false; mapMode = 'ilce'; floor = floorOf('ilce')[0]; segs(); redraw(); $('.phone-col').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); }
  });
  document.addEventListener('input', (e) => { const n = /^not-(.+)/.exec(e.target.id); if (n) S.not[n[1]] = e.target.value; else if (e.target.id === 'genel') S.genel = e.target.value; else return; keep(); });
  $('#ilk').addEventListener('click', () => { S.zaman = 'ilk'; if (S.duzen === 'bugun') S.duzen = 'yol'; segs(); first = 1; far = false; form = null; sel = null; picked = null; floor = 0; redraw(); $('.phone-col').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); });
  $('#kopya').addEventListener('click', async () => {
    const t = 'İlçe katmanı, kararlarım\n' + KARAR.map(k => '\n' + k.q + '\n' + (S.secti[k.id] ? k.o.find(o => o[0] === S[k.id])[1] : 'Seçmedim (öneri: ' + k.o.find(o => o[0] === k.rec)[1] + ')') + (S.not[k.id] ? '\nNot: ' + S.not[k.id] : '')).join('\n') + (S.genel ? '\n\nBaşka: ' + S.genel : '');
    try { await navigator.clipboard.writeText(t); $('#kopya-de').textContent = 'Kopyalandı. Sohbete yapıştır.'; } catch (x) { $('#genel').value = t; $('#kopya-de').textContent = 'Kopyalanamadı, yukarıdaki kutuya yazdım.'; }
  });
  function fit() { const col = $('.phone-col').clientWidth, one = innerWidth <= 880; scale = Math.min(1, (col - (one ? 34 : 18)) / 393, Math.max(0.7, (innerHeight - (one ? 96 : 250)) / 800)); const f = $('#fit'); f.style.cssText = 'width:' + 393 * scale + 'px;height:' + 800 * scale + 'px'; ph.style.transform = 'scale(' + scale + ')'; }
  addEventListener('resize', fit); fit();
  $('#genel').value = S.genel || '';
  $('#n-m').textContent = Object.values(ILCE).reduce((a, i) => a + i.m.length, 0);
  $('#hepsi').innerHTML = Object.entries(ILCE).sort((a, b) => a[1].ad.localeCompare(b[1].ad, 'tr')).map(([id, i]) => '<button type="button" data-i="' + id + '"><svg viewBox="-10 -10 ' + (i.w + 20) + ' ' + (i.h + 54) + '" aria-hidden="true">' + H.svg(i, false, H.line(i) * 1.5) + '</svg>' + esc(i.ad) + '<small>' + i.m.length + ' mahalle</small></button>').join('');
  segs(); kararlar(); drawIst(); drawIlce(); drawPetek(); startScreen(); if (S.duzen !== 'bugun') { floor = floorOf('ilce')[0]; } redraw();
  window.__sim = { S, choose, goFloor, goIlce, goMap, get screen() { return screen(); } };
})();
