// The invented city the App Store photos are taken in: made-up members,
// evenings, notes and results, and just enough of PostgREST to answer the
// app's own queries from them. Nothing here ever reaches the real database.
const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');

// `now` is the instant the photo is taken at (a real Date).
module.exports = function veri(now) {
  const ist = new Date(now.getTime() + 3 * 3600000);              // İstanbul's wall clock, in UTC fields
  const iso = (k = 0) => new Date(ist.getTime() + k * DAY).toISOString().slice(0, 10);
  const seed = (k = 0) => iso(k).split('-').map(Number).join('-');
  const at = (k, hm) => new Date(`${iso(k)}T${hm}:00+03:00`).toISOString();
  const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

  // id, name, district, place on the petek (axial, the reader at 0,0)
  const people = [
    [1, 'Deniz', 'Aksoy', 'kadikoy', 0, 0],
    [2, 'Elif', 'Kaya', 'besiktas', 0, -1], [3, 'Mert', 'Demir', 'sisli', 1, -1],
    [4, 'Zeynep', 'Arslan', 'uskudar', -1, 0], [5, 'Can', 'Yıldız', 'beyoglu', 1, 0],
    [6, 'Ayşe', 'Çelik', 'fatih', -1, 1], [7, 'Emre', 'Şahin', 'sariyer', 0, 1],
    [8, 'Selin', 'Koç', 'maltepe', 0, -2], [9, 'Burak', 'Aydın', 'bakirkoy', 1, -2],
    [10, 'Ece', 'Öztürk', 'kadikoy', 2, -2], [11, 'Kerem', 'Polat', 'beykoz', -1, -1],
    [12, 'Defne', 'Güneş', 'eyupsultan', 2, -1], [13, 'Onur', 'Kurt', 'atasehir', -2, 0],
    [14, 'Naz', 'Erdem', 'besiktas', 2, 0], [15, 'Ali', 'Tan', 'zeytinburnu', -2, 1],
    [16, 'Derya', 'Ak', 'umraniye', 1, 1], [17, 'Umut', 'Sezer', 'kagithane', -1, 2],
    [18, 'İpek', 'Uçar', 'sisli', 0, 2], [19, 'Baran', 'Ateş', 'fatih', 3, -2],
    [20, 'Lara', 'Bilgin', 'uskudar', -2, 2], [21, 'Kaan', 'Efe', 'kadikoy', -3, 1],
    [22, 'Melis', 'Doğan', 'beyoglu', 1, -3], [23, 'Tuna', 'Işık', 'sariyer', 2, -3],
    [24, 'Asya', 'Yalçın', 'maltepe', 3, -1], [25, 'Efe', 'Toprak', 'atasehir', -1, -2],
  ];
  const joined = (days) => new Date(now.getTime() - days * DAY).toISOString();
  const profiles = people.map(([n, first, last, nb], i) => ({
    id: uid(n), first_name: first, last_name: last, neighborhood: nb, birth_neighborhood: nb,
    birth_place: nb, email: `uye${n}@example.com`, phone: null, referral_code: 'ISTNBL' + pad(n), referred_by: n === 1 ? uid(5) : uid(1 + (n % 6)),
    joined_at: joined(60 + i * 9), updated_at: joined(1), onboarded_at: joined(50), palette_pref: 'mono', language_pref: 'default',
    avatar_url: null, avatar_hair: null, avatar_hat: null, avatar_accessory: null, avatar_shirt: null,
    cover_badges: [], profile_tags: [], profile_prompts: [], show_birthplace: false, intro_seen: null,
  }));
  // The profile that is opened in the photos.
  Object.assign(profiles[4], {
    birth_neighborhood: 'beyoglu', show_birthplace: true, avatar_hair: 'short', avatar_accessory: 'glasses', avatar_shirt: 'black', joined_at: joined(410),
    cover_badges: [{ id: 'haftabirincisi', slot: 0 }, { id: 'biryil', slot: 1 }, { id: 'galata', slot: 2 }],
    profile_tags: ['plak', 'tavla', 'vapur', 'kedi'],
    profile_prompts: [
      { q: 'cay', a: 'Yeni bir plak aldım, birlikte dinleyelim.' },
      { q: 'kaybol', a: 'Balat’ın arka sokakları, telefonsuz.' },
      { q: 'yokus', a: 'Yüksek Kaldırım. İnerken değil, çıkarken.' },
    ],
  });

  const cells = people.map(([n, first, last, nb, q, r]) => ({
    member_id: uid(n), q, r, first_name: first, last_name: last, neighborhood: nb,
    avatar_url: null, avatar_hair: null, avatar_hat: null, avatar_accessory: null, avatar_shirt: null, cover_badges: [],
    bonded: (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2 === 1, locked: false, joined_at: joined(100),
  })).filter((c) => c.member_id !== uid(1));

  const ev = (n, k, hm, nb, title, description, x) => Object.assign({
    id: uid(100 + n), title, description, title_en: null, description_en: null, neighborhood: nb, location: null,
    event_date: at(k, hm), end_date: null, audience: 'city', created_by: null, kefil_id: null, reach: null,
    edition_date: iso(0), edition_order: n, created_at: joined(3),
  }, x);
  const plan = (n, k, hm, nb, title, location, by, reach) =>
    ev(n, k, hm, nb, title, null, { audience: 'petek', created_by: uid(by), location, reach, edition_date: null });
  const events = [
    ev(1, 0, '20:00', 'beyoglu', 'Galata’da Plak Gecesi', 'Bir plak getir, sırayla çalalım. Pikap bizden.', { kefil_id: uid(5) }),
    ev(2, 1, '19:30', 'besiktas', 'Çarşı’da Tavla Turnuvası', 'On altı masa, çay sınırsız. Kaybeden anlatır.', { kefil_id: uid(2) }),
    ev(3, 2, '19:00', 'uskudar', 'Kuzguncuk’ta Okuma Akşamı', 'Bir sayfa oku, bir sayfa dinle.', { kefil_id: uid(4) }),
    ev(4, 3, '08:30', 'sariyer', 'Belgrad Ormanı Yürüyüşü', 'On kilometre, sonunda kahvaltı.', { kefil_id: uid(7) }),
    ev(5, 4, '11:00', 'fatih', 'Balat’ta Fotoğraf Turu', 'Makine şart değil.', { kefil_id: uid(6) }),
    plan(6, 0, '17:30', 'kadikoy', 'Moda’da çay, belki tavla', 'Moda Çay Bahçesi', 1, 'petek2'),
    plan(7, 3, '15:00', 'sisli', 'Bomonti’de antika pazarı', 'Bomonti', 3, 'petek'),
    // What Can has put on before.
    ev(8, -11, '20:00', 'beyoglu', 'Asmalımescit’te Akustik Gece', '', { kefil_id: uid(5), edition_date: iso(-12) }),
    ev(9, -32, '18:00', 'beyoglu', 'Karaköy’de Çorba Akşamı', '', { kefil_id: uid(5), edition_date: iso(-33) }),
  ];
  const event_rsvps = [[1, 1], [1, 2], [1, 7], [1, 4], [1, 12], [1, 14], [2, 1], [4, 1]].map(([e, u]) => ({ event_id: uid(100 + e), user_id: uid(u) }));
  const event_interest = [[1, 6, 'no'], [1, 16, 'no']].map(([e, u, verdict]) => ({ event_id: uid(100 + e), user_id: uid(u), verdict }));

  const note = (n, by, nb, body, minsAgo) => ({
    id: uid(300 + n), created_by: uid(by), neighborhood: nb, body, reach: 'petek2',
    created_at: new Date(now.getTime() - minsAgo * 60000).toISOString(),
    expires_at: new Date(now.getTime() - minsAgo * 60000 + DAY).toISOString(),
  });
  const map_notes = [
    note(1, 4, 'uskudar', 'Salacak’ta gün batımı bu akşam çok güzel olacak. Termosu olan gelsin.', 48),
    note(2, 14, 'besiktas', 'Vapur iskelesinde keman çalan biri var, durup dinleyin.', 130),
  ];
  const map_note_replies = [
    [1, 1, 'Termos bende, 17.00’de oradayım.', 35], [1, 6, 'Ben de simit alıp geliyorum.', 21], [1, 7, 'Vapurdayım, beni bekleyin!', 6],
  ].map(([n, by, body, m], i) => ({ id: uid(350 + i), note_id: uid(300 + n), author_id: uid(by), body, created_at: new Date(now.getTime() - m * 60000).toISOString() }));

  // Tonight's games, and enough weeks behind them for a member's record.
  const word = 'vapur';
  const score = (g) => [...g].map((c, i) => (c === word[i] ? 'correct' : word.includes(c) ? 'present' : 'absent'));
  const G = { 1: null, 2: ['kalem', 'sabun', 'vapur'], 3: ['kitap', 'havuz', 'yakup', 'vapur'], 4: ['pazar', 'vapur'],
    5: ['araba', 'kabul', 'vakur', 'vapur'], 7: ['deniz', 'parça', 'havuç', 'tabur', 'vapur'], 8: ['sokak', 'papuç', 'vapur'],
    10: ['kahve', 'tapon', 'vapur'], 12: ['bahar', 'vapur'], 14: ['roman', 'kapak', 'savur', 'vapur'] };
  let rid = 1000;
  const res = (u, game, k, won, attempts, guesses, hm) => ({ id: uid(rid++), user_id: uid(u), game, date: seed(k), won, attempts, guesses,
    neighborhood: people[u - 1][3], created_at: at(k, hm || `0${1 + (u % 8)}:${pad((u * 7) % 60)}`) });
  const game_results = [];
  Object.entries(G).forEach(([u, g]) => { if (g) game_results.push(res(+u, 'sozcel', 0, true, g.length, g.map(score))); });
  const grid = (hits, misses) => { const f = Array(9).fill('absent'); [0, 2, 5, 7].slice(0, hits).forEach((i) => { f[i] = 'correct'; }); [1, 4, 8].slice(0, misses).forEach((i) => { f[i] = 'present'; }); return [f.slice(0, 3), f.slice(3, 6), f.slice(6)]; };
  [[2, 4], [3, 3], [5, 4], [6, 2], [7, 3], [8, 4], [11, 3], [12, 2], [14, 4]].forEach(([u, h]) =>
    game_results.push(res(u, 'guncel', 0, h === 4, 5 - h, grid(h, 4 - h))));
  for (let k = 2; k < 37; k++) {
    [5, 2, 4, 3, 7, 8, 10, 1, 14].forEach((u, i) => {
      if ((k * 3 + i * 5) % (i + 3) === 0 && i) return;
      const a = u === 5 ? 2 + (k % 2) : 2 + ((k + i) % 4);
      game_results.push(res(u, 'sozcel', -k, true, a, null));
      if ((k + i) % 2) game_results.push(res(u, 'guncel', -k, false, 2 + ((k + i) % 3), null));
    });
  }

  const guncel_puzzles = [{
    puzzle_date: iso(0), kind: 'yil', answer_from: null, question_tr: null, question_en: null, topic_tr: null, topic_en: null,
    // Real events with their real dates: 2025's four are the answers.
    cards: [
      ['Louvre Müzesi’nden kraliyet mücevherleri çalındı.', '2025-10-19'],
      ['Notre-Dame Katedrali yeniden açıldı.', '2024-12-07'],
      ['Papa XIV. Leo seçildi.', '2025-05-08'],
      ['Paris Olimpiyatları başladı.', '2024-07-26'],
      ['Kahire’de Büyük Mısır Müzesi açıldı.', '2025-11-01'],
      ['Arjantin Dünya Kupası’nı kazandı.', '2022-12-18'],
      ['İspanya ve Portekiz’de elektrikler bir günlüğüne kesildi.', '2025-04-28'],
      ['James Webb teleskobunun ilk fotoğrafı yayımlandı.', '2022-07-11'],
      ['İtalya, Wembley’de Avrupa şampiyonu oldu.', '2021-07-11'],
    ].map(([text, date]) => ({ text, text_en: null, date })),
  }];

  const NB = { adalar: 'Adalar', arnavutkoy: 'Arnavutköy', atasehir: 'Ataşehir', avcilar: 'Avcılar', bagcilar: 'Bağcılar', bahcelievler: 'Bahçelievler',
    bakirkoy: 'Bakırköy', basaksehir: 'Başakşehir', bayrampasa: 'Bayrampaşa', besiktas: 'Beşiktaş', beykoz: 'Beykoz', beyoglu: 'Beyoğlu',
    cekmekoy: 'Çekmeköy', esenler: 'Esenler', eyupsultan: 'Eyüpsultan', fatih: 'Fatih', kadikoy: 'Kadıköy', kagithane: 'Kağıthane', kartal: 'Kartal',
    kucukcekmece: 'Küçükçekmece', maltepe: 'Maltepe', pendik: 'Pendik', sariyer: 'Sarıyer', sisli: 'Şişli', umraniye: 'Ümraniye', uskudar: 'Üsküdar',
    zeytinburnu: 'Zeytinburnu', istanbul_disi: 'İstanbul Dışı' };

  const tables = {
    profiles, profiles_public: profiles, events, event_rsvps, event_interest, map_notes, map_note_replies, game_results, guncel_puzzles,
    neighborhoods: Object.entries(NB).map(([id, name_tr]) => ({ id, name_tr })),
    game_night_slots: [{ game_date: iso(0), slot: 0, game: 'sozcel' }, { game_date: iso(0), slot: 1, game: 'guncel' }],
    sozcel_used_answers: [{ used_on: iso(0), word, definition: 'Yolcu ve yük taşıyan, buhar gücüyle çalışan gemi.', syllables: ['va', 'pur'], sozcul_id: uid(4) }],
    sozcel_sozcul_assignments: [{ user_id: uid(4), game_date: iso(0) }, { user_id: uid(5), game_date: iso(-9) }, { user_id: uid(5), game_date: iso(-20) }],
    site_palette: require('./palet.json'), card_title_font_sizes: [], game_day_toggles: [],
    app_settings: [{ key: 'onboarding_enabled', value: false }],
  };
  const ring = (c) => (Math.abs(c.q) + Math.abs(c.r) + Math.abs(c.q + c.r)) / 2;
  const rpcs = {
    hive_map: () => cells, hive_hidden_cells: () => [], hive_pokes_today: () => [],
    event_pokes_for: () => [],
    events_current_edition: () => iso(0), news_current_edition: () => iso(0), polls_current_edition: () => iso(0),
    plan_reach_counts: () => [{ petek: cells.filter((c) => ring(c) <= 1).length, petek2: cells.filter((c) => ring(c) <= 2).length, istanbul: cells.length }],
    hive_event_rsvp_status: (a) => event_rsvps.filter((r) => a.p_event_ids.includes(r.event_id) && r.user_id !== uid(1)).map((r) => ({ event_id: r.event_id, member_id: r.user_id })),
    hive_event_interest_status: (a) => event_interest.filter((r) => a.p_event_ids.includes(r.event_id)).map((r) => ({ event_id: r.event_id, member_id: r.user_id, verdict: r.verdict })),
    sozcel_daily_word: () => tables.sozcel_used_answers,
    hive_offer_slot: () => [{ code: 'K7M2QX', expires_at: joined(-300000) }],
    hive_offer_info: () => [{ status: 'ok', first_name: 'Deniz', neighborhood: 'kadikoy' }],
  };

  // ── PostgREST, as much of it as the app speaks ──
  const val = (row, col, op, v) => {
    const x = row[col], s = x == null ? null : String(x);
    if (op === 'is') return v === 'null' ? x == null : s === v;
    if (op === 'in') return v.replace(/^\(|\)$/g, '').split(',').map((y) => y.replace(/^"|"$/g, '')).includes(s);
    if (s == null) return false;
    const time = /T\d\d:/.test(s) && !isNaN(Date.parse(v));
    const [l, r] = time ? [Date.parse(s), Date.parse(v)] : (typeof x === 'number' ? [x, Number(v)] : [s, v]);
    return { eq: l === r, neq: l !== r, gt: l > r, gte: l >= r, lt: l < r, lte: l <= r }[op];
  };
  const test = (row, col, cond) => {
    if (cond.startsWith('not.')) return !test(row, col, cond.slice(4));
    const i = cond.indexOf('.');
    return !!val(row, col, cond.slice(0, i), cond.slice(i + 1));
  };
  function rest(name, params) {
    let rows = (tables[name] || []).slice();
    for (const [k, v] of params) {
      if (['select', 'order', 'limit', 'offset', 'columns', 'on_conflict'].includes(k)) continue;
      if (k === 'or') {
        const parts = v.slice(1, -1).split(',').map((p) => { const i = p.indexOf('.'); return [p.slice(0, i), p.slice(i + 1)]; });
        rows = rows.filter((r) => parts.some(([c, cond]) => test(r, c, cond)));
      } else rows = rows.filter((r) => test(r, k, v));
    }
    const order = params.get('order');
    if (order) order.split(',').reverse().forEach((o) => {
      const [c, dir] = o.split('.'), m = dir === 'desc' ? -1 : 1;
      rows.sort((a, b) => (a[c] < b[c] ? -m : a[c] > b[c] ? m : 0));
    });
    const total = rows.length, off = +(params.get('offset') || 0), lim = params.get('limit');
    return { total, rows: rows.slice(off, lim ? off + +lim : undefined) };
  }
  return { uid, iso, seed, at, tables, rpcs, rest, word, me: { id: uid(1), email: 'uye1@example.com', created_at: joined(200), aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} } };
};
