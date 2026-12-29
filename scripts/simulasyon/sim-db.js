// The simulated Istanbul: members, a petek, evenings, notes, tonight's
// games and weeks of results, behind the same calls supabase-js takes.
// Nothing here talks to the real database. Everybody in it is made up.
(function (global) {
  const ME = 'a0000000-0000-4000-8000-000000000001';
  const uid = (n) => 'b0000000-0000-4000-8000-' + String(n).padStart(12, '0');
  const NBS = { bakirkoy: 'Bakırköy', bayrampasa: 'Bayrampaşa', bahcelievler: 'Bahçelievler', sisli: 'Şişli', eyupsultan: 'Eyüpsultan', gop: 'Gaziosmanpaşa', esenler: 'Esenler', bagcilar: 'Bağcılar', basaksehir: 'Başakşehir', kucukcekmece: 'Küçükçekmece', sultangazi: 'Sultangazi', uskudar: 'Üsküdar', kadikoy: 'Kadıköy', maltepe: 'Maltepe', umraniye: 'Ümraniye', cekmekoy: 'Çekmeköy', beykoz: 'Beykoz', sariyer: 'Sarıyer', besiktas: 'Beşiktaş', beyoglu: 'Beyoğlu', gungoren: 'Güngören', kagithane: 'Kağıthane', atasehir: 'Ataşehir', zeytinburnu: 'Zeytinburnu', fatih: 'Fatih', adalar: 'Adalar', arnavutkoy: 'Arnavutköy', avcilar: 'Avcılar', beylikduzu: 'Beylikdüzü', buyukcekmece: 'Büyükçekmece', catalca: 'Çatalca', esenyurt: 'Esenyurt', kartal: 'Kartal', pendik: 'Pendik', sancaktepe: 'Sancaktepe', silivri: 'Silivri', sultanbeyli: 'Sultanbeyli', sile: 'Şile', tuzla: 'Tuzla', istanbul_disi: 'İstanbul Dışı' };
  const PEOPLE = [
    ['Ayşe', 'besiktas'], ['Mert', 'kadikoy'], ['Zeynep', 'uskudar'], ['Emre', 'sisli'], ['Elif', 'fatih'], ['Can', 'beyoglu'],
    ['Defne', 'besiktas'], ['Burak', 'bakirkoy'], ['Selin', 'kadikoy'], ['Kerem', 'atasehir'], ['Nazlı', 'sariyer'], ['Oğuz', 'maltepe'],
    ['İpek', 'kagithane'], ['Barış', 'uskudar'], ['Ece', 'sisli'], ['Tolga', 'fatih'], ['Melis', 'bakirkoy'], ['Kaan', 'umraniye'],
    ['Derya', 'beyoglu'], ['Umut', 'eyupsultan'], ['Pınar', 'besiktas'], ['Serkan', 'zeytinburnu'], ['Gizem', 'beykoz'], ['Onur', 'bakirkoy'],
  ];
  const DIRS = [[0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]];

  function store() {
    const m = new Map();
    return { getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null), setItem: (k, v) => { m.set(String(k), String(v)); },
      removeItem: (k) => { m.delete(String(k)); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
  }
  const S = global.IstSim = { offset: 0, fast: false, local: store(), session: store(), ME, NBS, events: new EventTarget() };
  const now = () => new Date(Date.now() + S.offset);
  const nowISO = () => now().toISOString();
  const istDay = (k) => new Date(Date.now() + S.offset + 3 * 3600e3 + (k || 0) * 864e5).toISOString().slice(0, 10);
  const seedOf = (iso) => iso.split('-').map(Number).join('-');
  let db = {}, cells = [], offers = [], pokes = [], user = null, listeners = [], serial = 0;
  const tell = (type, detail) => S.events.dispatchEvent(new CustomEvent(type, { detail }));

  // An answer takes a moment, as a network's does: answered at once, a page
  // goes on before its own later scripts have run.
  const net = () => new Promise(r => setTimeout(r, 15));

  // ── the query builder ──
  const DAYS = new Set(['puzzle_date', 'used_on', 'game_date', 'edition_date']);
  function norm(col, v) {
    if (v == null) return v;
    if (DAYS.has(col)) { const p = String(v).split('-'); return p.length === 3 ? p[0] + '-' + p[1].padStart(2, '0') + '-' + p[2].padStart(2, '0') : v; }
    if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v)) return Date.parse(v);
    return v;
  }
  const same = (c, a, b) => { a = norm(c, a); b = norm(c, b); return a === b || (a != null && b != null && String(a) === String(b)); };
  const cmp = (c, a, b) => { a = norm(c, a); b = norm(c, b); return a == null || b == null ? NaN : a < b ? -1 : a > b ? 1 : 0; };
  const TEST = { eq: (c, a, b) => same(c, a, b), neq: (c, a, b) => !same(c, a, b), gt: (c, a, b) => cmp(c, a, b) > 0, gte: (c, a, b) => cmp(c, a, b) >= 0,
    lt: (c, a, b) => cmp(c, a, b) < 0, lte: (c, a, b) => cmp(c, a, b) <= 0, is: (c, a, b) => (a ?? null) === b, ilike: (c, a, b) => String(a).toLowerCase() === String(b).toLowerCase() };
  const KEYS = { event_rsvps: ['event_id', 'user_id'], event_interest: ['event_id', 'user_id'], game_state: ['user_id', 'game', 'date'], game_night_slots: ['game_date', 'slot'] };

  function from(table) {
    const rows = () => (db[table] || (db[table] = []));
    const q = { f: [], order: [], op: 'select', one: 0 };
    const add = (fn) => { q.f.push(fn); return api; };
    const api = {
      select(cols, o) { q.ret = true; if (o && o.count) q.count = true; if (o && o.head) q.head = true; return api; },
      in: (c, list) => add(r => (c === 'email' ? !!r._admin : list.some(v => same(c, r[c], v)))),
      not: (c, op, v) => add(r => !TEST[op](c, r[c], v)),
      or: (s) => { const t = s.split(',').map(x => /^(\w+)\.(\w+)\.(.*)$/.exec(x)); return add(r => t.some(m => TEST[m[2]](m[1], r[m[1]], m[3]))); },
      order(c, o) { q.order.push([c, o && o.ascending === false ? -1 : 1]); return api; },
      limit(n) { q.limit = n; return api; },
      range(a, b) { q.off = a; q.limit = b - a + 1; return api; },
      single() { q.one = 2; return api; }, maybeSingle() { q.one = 1; return api; },
      insert(v) { q.op = 'insert'; q.v = [].concat(v); return api; },
      upsert(v, o) { q.op = 'upsert'; q.v = [].concat(v); q.keys = o && o.onConflict ? o.onConflict.split(',').map(s => s.trim()) : KEYS[table] || ['id']; return api; },
      update(v) { q.op = 'update'; q.v = v; return api; },
      delete() { q.op = 'delete'; return api; },
      then(a, b) { return net().then(run).then(a, b); },
      catch(b) { return api.then(undefined, b); }, finally(f) { return api.then(x => { f(); return x; }); },
    };
    Object.keys(TEST).forEach(op => { api[op] = (c, v) => add(r => TEST[op](c, r[c], v)); });
    function make(v) {
      const r = Object.assign({ id: 'c' + String(++serial).padStart(8, '0'), created_at: nowISO() }, JSON.parse(JSON.stringify(v)));
      if (table === 'map_notes') { r.neighborhood = meRow().neighborhood; r.expires_at = new Date(+now() + 864e5).toISOString(); }
      rows().push(r);
      return r;
    }
    function run() {
      let out;
      if (q.op === 'insert') out = q.v.map(make);
      else if (q.op === 'upsert') out = q.v.map(v => { const had = rows().find(r => q.keys.every(k => same(k, r[k], v[k]))); return had ? Object.assign(had, v) : make(v); });
      else {
        out = rows().filter(r => q.f.every(fn => fn(r)));
        if (q.op === 'update') out.forEach(r => Object.assign(r, JSON.parse(JSON.stringify(q.v))));
        if (q.op === 'delete') db[table] = rows().filter(r => !out.includes(r));
      }
      if (q.op !== 'select') tell('write', { table, op: q.op, rows: out });
      if (q.op === 'update' && table === 'profiles' && 'intro_seen' in q.v) tell('seen', q.v.intro_seen);
      q.order.slice().reverse().forEach(([c, d]) => { out = out.slice().sort((x, y) => (cmp(c, x[c], y[c]) || 0) * d); });
      const count = q.count ? out.length : null;
      if (q.off) out = out.slice(q.off);
      if (q.limit != null) out = out.slice(0, q.limit);
      if (q.head) return { data: null, error: null, count };
      out = JSON.parse(JSON.stringify(out));
      if (q.one) return out.length ? { data: out[0], error: null } : { data: null, error: q.one === 2 ? { code: 'PGRST116', message: 'no rows' } : null };
      return { data: out, error: null, count };
    }
    return api;
  }

  // ── the petek ──
  const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
  const cellOf = (id) => cells.find(c => c.uid === id);
  const person = (id) => db.profiles.find(p => p.id === id) || {};
  const meRow = () => (user ? person(user.id) : {});
  function near(max) { const me = user && cellOf(user.id); return me ? cells.filter(c => c !== me && dist(c, me) <= max) : []; }
  // The link was opened: somebody nobody has met yet takes the place.
  function friendArrives(code) {
    const o = offers.find(x => x.code === code);
    if (!o || o.by) return;
    const who = db.profiles.find(p => p.id !== user.id && !p._admin && !cellOf(p.id));
    if (!who) return;
    let me = cellOf(user.id);
    if (!me) { me = { uid: user.id, q: 0, r: 0 }; cells.push(me); }
    const at = { uid: who.id, q: me.q + DIRS[o.dir][0], r: me.r + DIRS[o.dir][1] };
    if (cells.some(c => c.q === at.q && c.r === at.r)) return;
    cells.push(at);
    o.by = who.id;
    tell('joined', who.first_name);
  }
  S.shared = (d) => { const m = /\?([A-Z0-9]{6})/.exec((d && d.url) || ''); if (m) setTimeout(() => friendArrives(m[1]), 3500); };

  // İkilem: whole ballots, so the clues are worked out as the server does.
  const IK = {
    q: [['Karşıya neyle geçilir?', 'How do you cross?', 'Vapur', 'Ferry', 'Marmaray', 'Marmaray', [71, 29, '2026-10-17']], ['Nerede buluşulur?', 'Where do you meet?', 'Kadıköy', 'Kadıköy', 'Beşiktaş', 'Beşiktaş'],
      ['Gece ne yenir?', 'What do you eat at night?', 'Midye', 'Mussels', 'Kokoreç', 'Kokoreç', [58, 42, '2026-11-21']], ['Eve nasıl dönülür?', 'How do you get home?', 'Taksi', 'Taxi', 'Dolmuş', 'Dolmuş']],
    votes: { '0000': 4, '0001': 12, '0010': 3, '0011': 6, '0100': 5, '0101': 3, '0110': 2, '0111': 1, '1000': 1, '1001': 1, '1011': 2, '1100': 9, '1101': 4, '1110': 5, '1111': 3 },
  };
  let ik = { mine: [], hit: [], order: [] };
  const ikSplit = (n, on, s) => { const c = [0, 0]; Object.entries(IK.votes).forEach(([v, k]) => { if (on == null || +v[on] === s) c[+v[n]] += k; }); if (on == null && ik.mine[n] != null) c[ik.mine[n]]++; return c; };
  const ikBoard = () => ({ date: istDay(), theme_tr: 'Cumartesi akşamı', theme_en: 'Saturday night', polls: IK.q.map((q, slot) => {
    const mine = ik.mine[slot] == null ? null : ik.mine[slot], from = ik.order[ik.order.length - 1], n = ikSplit(slot);
    return { slot, q_tr: q[0], q_en: q[1], a_tr: q[2], a_en: q[3], b_tr: q[4], b_en: q[5], mine, hit: !!ik.hit[slot], opening: false, n: mine == null ? null : n, voters: n[0] + n[1],
      was: q[6] ? { date: q[6][2], n: q[6].slice(0, 2) } : null, clue: mine == null && from != null ? { slot: from, choice: ik.mine[from], n: ikSplit(slot, from, ik.mine[from]) } : null };
  }) });
  const ikPetek = () => near(99).flatMap((c, i) => (i % 5 === 4 ? [] : IK.q.map((_, slot) => ({ member_id: c.uid, slot, choice: (i * 7 + slot * 3) % 5 < 3 ? 0 : 1 })))).filter(r => ik.mine[r.slot] != null);
  const ikRow = () => { db.game_results = db.game_results.filter(r => !(r.user_id === user.id && r.game === 'ikilem')); db.game_results.push({ id: 'ikme', user_id: user.id, neighborhood: 'kadikoy', game: 'ikilem', date: seedOf(istDay()), won: false, attempts: ik.order.length * 10 + ik.hit.filter(Boolean).length, guesses: null, created_at: nowISO() }); };
  const RPC = {
    hive_map: () => { const me = user && cellOf(user.id); return !me ? [] : near(99).map(c => { const p = person(c.uid); return { member_id: c.uid, q: c.q - me.q, r: c.r - me.r, first_name: p.first_name, last_name: p.last_name, neighborhood: p.neighborhood, avatar_hair: p.avatar_hair, avatar_shirt: p.avatar_shirt, avatar_accessory: p.avatar_accessory, avatar_hat: null, avatar_url: null, cover_badges: [], bonded: dist(c, me) === 1, locked: false, joined_at: p.joined_at }; }); },
    // Last month's colony: a bigger one than the scenes' petek, lopsided as real ones are.
    hive_last_month: () => [[0, -1], [1, -1], [1, 0], [-1, 1], [-1, 0], [1, -2], [2, -1], [-1, -1], [2, -2], [-2, 1], [3, -2], [3, -3], [0, 1], [2, 0], [3, -1], [4, -2], [4, -3], [-3, 1], [5, -3], [1, 1], [0, -2], [5, -4]].map(([q, r], i) => { const p = person(uid(i + 1)); return { member_id: p.id, q, r, avatar_url: null, avatar_hair: p.avatar_hair, avatar_hat: null, avatar_accessory: null, avatar_shirt: p.avatar_shirt }; }),
    hive_hidden_cells: () => [],
    ikilem_board: () => ikBoard(),
    ikilem_petek: () => ikPetek(),
    ikilem_vote: ({ p_slot, p_choice }) => { const m = ik.mine; if (m[p_slot] == null) { m[p_slot] = p_choice; ik.order.push(p_slot); const n = ikSplit(p_slot); ik.hit[p_slot] = n[p_choice] >= n[1 - p_choice]; ikRow(); } return Object.assign(ikBoard(), { status: 'ok' }); },
    hive_offer_slot: ({ p_dir }) => { let o = offers.find(x => x.dir === p_dir && !x.by && x.owner === user.id); if (!o) { o = { dir: p_dir, owner: user.id, code: 'K7M2Q' + 'ABCDEF'[p_dir] }; offers.push(o); } return [{ code: o.code, expires_at: '2999-01-01T00:00:00Z' }]; },
    hive_offer_info: ({ p_code }) => { const o = offers.find(x => x.code === p_code); if (!o) return [{ status: 'invalid_code' }]; const p = person(o.owner); return [{ status: o.by ? 'spent' : 'ok', first_name: p.first_name, neighborhood: p.neighborhood }]; },
    hive_claim_slot: ({ p_code }) => {
      const o = offers.find(x => x.code === p_code);
      if (!o) return [{ status: 'invalid_code' }];
      if (o.by) return [{ status: 'spent' }];
      if (o.owner === user.id) return [{ status: 'self' }];
      const c = cellOf(o.owner);
      cells = cells.filter(x => x.uid !== user.id);
      cells.push({ uid: user.id, q: c.q + DIRS[o.dir][0], r: c.r + DIRS[o.dir][1] });
      o.by = user.id;
      return [{ status: 'ok', member_id: o.owner }];
    },
    hive_event_interest_status: ({ p_event_ids }) => db.event_interest.filter(r => p_event_ids.map(String).includes(String(r.event_id)) && r.user_id !== user.id && cellOf(r.user_id)).map(r => ({ event_id: r.event_id, member_id: r.user_id, verdict: r.verdict })),
    hive_event_rsvp_status: ({ p_event_ids }) => db.event_rsvps.filter(r => p_event_ids.map(String).includes(String(r.event_id)) && r.user_id !== user.id && cellOf(r.user_id)).map(r => ({ event_id: r.event_id, member_id: r.user_id })),
    hive_pokes_today: () => pokes.map(id => ({ member_id: id, in_at: null, out_at: nowISO() })),
    hive_poke: ({ p_member }) => { pokes.push(p_member); return 'ok'; },
    event_pokes_for: () => [], event_poke: () => 'ok',
    plan_reach_counts: () => [{ petek: near(1).length, petek2: near(2).length, istanbul: near(99).length }],
    sozcel_daily_word: () => db.sozcel_used_answers.filter(r => r.used_on === istDay()),
    sozcel_pool_count: () => 12,
    guncel_card_poll_results: () => [{ a_count: 3, b_count: 2 }],
    delete_own_account: () => null, report_member: () => null, report_map_note: () => null, unblock_member: () => null,
  };

  const session = () => (user ? { user, access_token: 'sim' } : null);
  const signal = (e) => listeners.slice().forEach(fn => { try { fn(e, session()); } catch (err) { /* a page that is gone */ } });
  S.client = {
    from,
    rpc: (name, args) => net().then(() => (RPC[name] ? { data: JSON.parse(JSON.stringify(RPC[name](args || {}))), error: null } : { data: null, error: { code: 'PGRST202', message: name } })),
    auth: {
      getSession: async () => ({ data: { session: session() }, error: null }),
      getUser: async () => ({ data: { user }, error: null }),
      onAuthStateChange: (fn) => { listeners.push(fn); return { data: { subscription: { unsubscribe() {} } } }; },
      signInWithPassword: async () => { signIn(); return { data: { session: session() }, error: null }; },
      signUp: async ({ options }) => { const d = (options && options.data) || {}; Object.assign(person(ME), { first_name: d.first_name, last_name: d.last_name, neighborhood: d.neighborhood, birth_place: d.birth_place }); signIn(); return { data: { session: session() }, error: null }; },
      signOut: async () => { user = null; signal('SIGNED_OUT'); return { error: null }; },
      resetPasswordForEmail: async () => ({ error: null }), updateUser: async () => ({ error: null }),
    },
  };
  function signIn() { user = { id: ME, email: 'sen@ornek.test', created_at: person(ME).joined_at }; }

  // ── a scenario ──
  function rng(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const spanDays = (a, b) => { const out = []; for (let t = Date.parse(a); t <= Date.parse(b); t += 864e5) out.push(new Date(t).toISOString().slice(0, 10)); return out; };

  // Days of play: `me` is how often and how well the reader plays.
  function play(days, seed, players, me) {
    const R = rng(seed), rows = [];
    const list = players.map((p, i) => ({ id: p.id, nb: p.neighborhood, skill: 0.15 + 0.8 * R(), often: 0.35 + 0.6 * R(), i }));
    if (me) list.push({ id: ME, nb: person(ME).neighborhood, skill: me[0], often: me[1], i: 99 });
    days.forEach((d, k) => ['sozcel', ['guncel', 'tumcel', 'bulmaca'][k % 3]].forEach(game => list.forEach(p => {
      if (R() > p.often) return;
      const bad = Math.min(5, Math.floor((1 - p.skill) * 5 * R() + R() * 1.6));
      let won = R() < 0.72 + 0.28 * p.skill, attempts = game === 'tumcel' ? Math.max(1, 4 - bad) : bad + 1;
      if (game === 'guncel') { attempts = Math.min(5, attempts); won = attempts === 1; }
      rows.push({ id: 'g' + String(rows.length).padStart(7, '0'), user_id: p.id, neighborhood: p.nb, game, date: seedOf(d), won, attempts,
        created_at: new Date(Date.parse(d + 'T05:00:00Z') + Math.floor(R() * 5e7)).toISOString() });
    })));
    return rows;
  }
  // Where everybody ended up, by the board's own arithmetic.
  async function standing(days) {
    const t = await global.IstScoreboard.totals(S.client, days);
    const ps = [...t.scores].map(([id, v]) => ({ id, s: v.score, nb: v.neighborhood })).sort((a, b) => b.s - a.s);
    const by = {}; ps.forEach(p => { by[p.nb] = (by[p.nb] || 0) + p.s; });
    const ds = Object.entries(by).sort((a, b) => b[1] - a[1]);
    const mine = ps.find(p => p.id === ME);
    return { ps, ds, me: mine ? ps.filter(p => p.s > mine.s).length + 1 : 0, nb: ds.findIndex(d => d[0] === person(ME).neighborhood) + 1 };
  }

  // Shapes for tonight's boards on the friends' hexagons.
  function guesses(game, n, R) {
    if (game === 'guncel') return [0, 1, 2].map(i => [0, 1, 2].map(j => ((i * 3 + j) % 9 < 4 ? (R() < 0.8 ? 'correct' : 'absent') : R() < 0.15 ? 'present' : 'absent')));
    if (game === 'tumcel') return [...Array(4 - n)].map(() => ['cat1', 'cat1', 'cat3', 'cat1']).concat(['cat2', 'cat1', 'cat4', 'cat3'].map(c => Array(4).fill(c)));
    return Array.from({ length: n }, (_, i) => Array.from({ length: 5 }, () => (i === n - 1 ? 'correct' : ['absent', 'present', 'correct'][Math.floor(R() * 3)])));
  }

  S.start = async function (o) {
    S.offset = Date.parse(o.at) - Date.now();
    S.fast = !!o.fast;
    S.local.clear(); S.session.clear();
    cells = []; offers = []; pokes = []; listeners = []; serial = 0; user = null;
    const R = rng(7);
    const hair = o.hair || [], shirt = o.shirt || [];
    const pick = (a) => (a.length ? a[Math.floor(R() * a.length)] : null);
    const mk = (id, first, nb, extra) => Object.assign({ id, first_name: first, last_name: '', neighborhood: nb, birth_place: nb, referral_code: 'SIM' + id.slice(-5), referred_by: null, joined_at: '2026-09-' + String(1 + Math.floor(R() * 28)).padStart(2, '0') + 'T09:00:00Z',
      email: null, phone: null, avatar_hair: pick(hair), avatar_shirt: pick(shirt), avatar_accessory: null, avatar_hat: null, cover_badges: [], profile_tags: [], profile_prompts: [], profile_items: null, show_birthplace: false, language_pref: 'default', palette_pref: 'mono', intro_seen: null, onboarded_at: '2026-09-30T00:00:00Z' }, extra);
    const people = PEOPLE.map(([n, d], i) => mk(uid(i + 1), n, d));
    const admin = mk(uid(900), 'Cem', 'bakirkoy', { _admin: true });
    const me = mk(ME, 'Deniz', 'kadikoy', { referred_by: admin.id, last_name: 'Yılmaz', joined_at: o.fresh ? new Date(+now() - 60e3).toISOString() : '2026-11-02T10:00:00Z',
      language_pref: o.lang === 'en' ? 'more_english' : 'default', palette_pref: o.palette, onboarded_at: o.fresh ? null : '2026-11-02T10:01:00Z', intro_seen: o.seen || [], avatar_hair: hair[1] || null });
    // A filled-in page, for looking at how a profile stands on a phone.
    if (o.filled) [me, people[0]].forEach(p => Object.assign(p, o.filled));
    const today = istDay();
    const at = (k, h) => istDay(k) + 'T' + h + ':00+03:00';
    const ev = (id, k, h, nb, title, title_en, description, description_en, kefil, more) => Object.assign({ id, event_date: at(k, h), neighborhood: nb, title, title_en, description, description_en, location: null, audience: 'city', created_by: admin.id, kefil_id: kefil, edition_date: today, edition_order: 0, created_at: nowISO() }, more);
    const lineup = o.games || ['sozcel', 'guncel'];
    db = {
      profiles: [me, ...people, admin], neighborhoods: Object.entries(NBS).map(([id, name_tr]) => ({ id, name_tr })),
      app_settings: o.noCards ? [{ key: 'onboarding_enabled', value: false }] : [], onboarding_copy: o.copy || [], event_rsvps: [], event_interest: [], map_note_replies: [], game_state: [], game_day_toggles: [],
      events: [
        ev('e1', 0, '19:30', 'besiktas', 'Sahilde akşam yürüyüşü', 'An evening walk by the water', 'İskeleden başlayıp Ortaköy’e yürüyoruz.', 'From the pier to Ortaköy, on foot.', uid(1)),
        ev('e2', 1, '20:00', 'kadikoy', 'Plak dinleme gecesi', 'A night of records', 'Herkes bir plak getiriyor, sırayla dinliyoruz.', 'Bring one record; we take turns.', uid(2)),
        ev('e3', 2, '18:00', 'uskudar', 'Gün batımında çay', 'Tea at sunset', 'Salacak’ta termosla buluşuyoruz.', 'We meet at Salacak with a thermos.', uid(3)),
        ev('e4', 4, '21:00', 'beyoglu', 'Kısa film akşamı', 'Short film night', 'Üç kısa film, sonra sohbet.', 'Three short films, then talk.', uid(6)),
        ev('e5', 5, '13:00', 'fatih', 'Açık sofra', 'An open table', 'Bir tabak yemek getir, sofraya otur.', 'Bring a dish and sit down.', uid(5)),
        // Over, and put on by the reader (o.filled puts it on their page).
        ev('e0', -24, '19:00', 'kadikoy', 'Moda’da plak takası', 'A record swap in Moda', null, null, ME),
      ],
      map_notes: [], game_night_slots: [0, 1, 2].map(slot => ({ game_date: today, slot, game: lineup[slot] || null })),
      sozcel_used_answers: [{ used_on: today, word: 'DENİZ', syllables: ['DE', 'NİZ'], definition: JSON.stringify({ note: null, root: 'Eski Türkçe teŋiz', rootLang: 'Türkçe', own: 'Vapurla karşıya geçerken üstünde olduğun şey.', defs: [{ cls: 'isim', text: 'Yeryüzünün çoğunu örten tuzlu su.' }] }), sozcul_id: uid(9) }],
      // The everyday board. Nothing made up: the scenes' day is 5 January 2027,
      // and these four fall on the 4th by the calendar; the rest are 2026's own.
      guncel_puzzles: [{ puzzle_date: today, kind: 'dun', cards: [
        ['Borsa İstanbul yeni yılın ilk işlem gününü yaptı.', 'Borsa Istanbul had its first trading day of the new year.', istDay(-1)],
        ['Dünya Kupası finali New Jersey’de oynandı.', 'The World Cup final was played in New Jersey.', '2026-07-19'],
        ['Dünya Braille Günü kutlandı.', 'World Braille Day was marked.', istDay(-1)],
        ['Cumhuriyet’in 103. yılı kutlandı.', 'The Republic’s 103rd anniversary was celebrated.', '2026-10-29'],
        ['Eurovision finali Viyana’da yapıldı.', 'The Eurovision final was held in Vienna.', '2026-05-16'],
        ['Burç Halife’nin açılışının üzerinden 17 yıl geçti.', 'It was 17 years since the Burj Khalifa opened.', istDay(-1)],
        ['NATO zirvesi Ankara’da toplandı.', 'The NATO summit met in Ankara.', '2026-07-07'],
        ['Yılın ilk pazartesisinde iş başı yapıldı.', 'People went back to work on the first Monday of the year.', istDay(-1)],
        ['Kış Olimpiyatları Milano’da açıldı.', 'The Winter Olympics opened in Milan.', '2026-02-06'],
      ].map(([text, text_en, date]) => ({ text, text_en, date })) }],
      tumcel_puzzles: [{ puzzle_date: today, quotes: [['Bir elin', 'nesi var,', 'iki elin', 'sesi var.'], ['Sakla', 'samanı,', 'gelir', 'zamanı.'], ['Komşu', 'komşunun', 'külüne', 'muhtaçtır.'], ['Gülü', 'seven', 'dikenine', 'katlanır.']].map((fragments, i) => ({ source: 'Atasözü', color: ['yellow', 'green', 'blue', 'purple'][i], fragments })) }],
      bulmaca_puzzles: [{ puzzle_date: today, rows: 4, cols: 4, grid: [['M', 'A', 'S', 'A'], ['A', null, null, 'Y'], ['R', null, null, 'A'], ['T', 'A', 'R', 'Z']],
        clues: { across: [{ num: 1, row: 0, col: 0, len: 4, clue: 'Üstünde yemek yenir' }, { num: 3, row: 3, col: 0, len: 4, clue: 'Biçem, üslup' }], down: [{ num: 1, row: 0, col: 0, len: 4, clue: 'Yılın üçüncü ayı' }, { num: 2, row: 0, col: 3, len: 4, clue: 'Kuru, keskin soğuk' }] } }],
      game_results: [],
    };
    // The petek: six people round two rings, unless the reader is alone.
    const ring = [[0, -1, 1], [1, -1, 2], [1, 0, 3], [-1, 1, 5], [1, -2, 4], [2, -1, 6], [-1, -1, 7], [2, -2, 10], [-2, 1, 8], [3, -2, 14]];
    if (o.petek === 'friends') { cells.push({ uid: ME, q: 0, r: 0 }); ring.forEach(([q, r, n]) => cells.push({ uid: uid(n), q, r })); }
    if (o.petek === 'invited') {
      // Ayşe's petek; the free place is on her lower side.
      cells.push({ uid: uid(1), q: 0, r: 0 }); [[0, -1, 7], [1, -1, 4], [-1, 0, 3]].forEach(([q, r, n]) => cells.push({ uid: uid(n), q, r }));
      offers.push({ code: 'AYSE23', dir: 5, owner: uid(1) });
      S.local.setItem('ist_petek_invite', JSON.stringify({ code: 'AYSE23', at: +now() }));
    }
    if (o.petek !== 'empty') {
      db.events.push(ev('p1', 1, '18:30', 'sisli', 'Kitapçı turu', null, null, null, null, { audience: 'petek', created_by: uid(1), location: 'Osmanbey metro çıkışı', reach: 'petek2', edition_date: null }));
      db.map_notes.push({ id: 'n1', created_by: uid(2), neighborhood: 'kadikoy', body: 'Moda sahili bu akşam çok güzel.', reach: 'petek2', created_at: new Date(+now() - 3 * 3600e3).toISOString(), expires_at: new Date(+now() + 21 * 3600e3).toISOString() });
      [['n2', 6, 'Kadıköy Rıhtım’da müzik var, yarım saat daha sürer.', 1], ['n3', 6, 'Bugün hava çok güzel.', 5], ['n4', 8, 'Balat’ta yeni açılan fırının simidi bir harika, sabah erken gidin.', 2]].forEach(([id, n, body, h]) =>
        db.map_notes.push({ id, created_by: uid(n), neighborhood: people[n - 1].neighborhood, body, reach: 'istanbul', created_at: new Date(+now() - h * 3600e3).toISOString(), expires_at: new Date(+now() + (24 - h) * 3600e3).toISOString() }));
      db.map_note_replies.push({ id: 'r1', note_id: 'n1', author_id: uid(3), body: 'Birazdan oradayım.', created_at: new Date(+now() - 2 * 3600e3).toISOString() });
      [['e1', 2], ['e1', 3], ['e2', 1], ['e3', 4], ['p1', 3]].forEach(([event_id, n]) => db.event_rsvps.push({ event_id, user_id: uid(n) }));
      db.event_interest.push({ event_id: 'e1', user_id: uid(5), verdict: 'no' });
      [1, 2, 4, 6].forEach((n, i) => lineup.slice(0, i % 2 ? 1 : 2).forEach(game => {
        const a = game === 'ikilem' ? 42 + (i % 3) : game === 'tumcel' ? 3 : 2 + (i % 3), won = game !== 'guncel' && game !== 'ikilem';
        db.game_results.push({ id: 't' + n + game, user_id: uid(n), neighborhood: people[n - 1].neighborhood, game, date: seedOf(today), won, attempts: a, guesses: guesses(game, a, R), created_at: new Date(+now() - 5e6).toISOString() });
      }));
    }
    ik = { mine: [], hit: [], order: [] };
    if (o.played) db.game_results.push({ id: 'tme', user_id: ME, neighborhood: 'kadikoy', game: 'sozcel', date: seedOf(today), won: true, attempts: 3, guesses: guesses('sozcel', 3, R), created_at: nowISO() });
    Object.entries(o.local || {}).forEach(([k, v]) => S.local.setItem(k, v));

    // Weeks behind: tried with one seed after another until the league
    // stands the way the scenario asks for.
    if (o.league) {
      const L = o.league, days = spanDays(L.from, L.to), tonight = db.game_results;
      const ps = L.few ? people.slice(0, 2) : people;
      for (let seed = 1; seed <= 600; seed++) {
        db.game_results = play(days, seed, ps, L.me);
        if (!L.want || L.want(await standing(days))) break;
        if (seed === 600) console.warn('simulation: no league fits', o);
      }
      db.game_results = tonight.concat(db.game_results);
    }
    if (!o.door) signIn();
  };
  S.appLoaded = (win) => tell('app', win);
})(window);
