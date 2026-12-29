// The simulator's own page: which scene is up, how the app is taken there,
// and what is written about it. sim-db.js is the world, sim-client.js the
// seam inside the app's pages.
(function () {
  const S = window.IstSim, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wait = (ms) => new Promise(r => setTimeout(r, ms));

  // ── The scenes ──
  const STARTS = [
    { id: 'kapi', t: 'Kayıt formundan başla', s: 'Kapı, kayıt, sonra uygulamanın ilk açılışı.', petek: 'empty', door: true },
    { id: 'yeni', t: 'Kaydını yapmış, ilk kez açıyor', s: 'Peteğinde kimse yok. İstediğin yere bas; her yeni yerin kartı kendiliğinden çıkar.', petek: 'empty' },
    { id: 'linkle', t: 'Ayşe’nin linkiyle geliyor', s: 'Açıldığında Ayşe’nin yanına oturmuş oluyor.', petek: 'invited' },
  ].map(x => Object.assign(x, { tab: 'ilk', fresh: true }));
  const CARDS = [
    { key: 'petek', t: 'Petek', s: 'Uygulama ilk açıldığında', petek: 'empty', fresh: true },
    { key: 'invited', t: 'Linkle gelen', s: 'Bir arkadaşın linkiyle ilk açılışta', petek: 'invited', fresh: true },
    { key: 'city', t: 'Şehir', s: 'Aşağı çekip haritaya ilk varışta' },
    { key: 'event', t: 'Bir etkinliğin kartı', s: 'Haritada bir işarete ilk basışta' },
    { key: 'going', t: 'Ajandana eklendi', s: 'İlk GİDİYORUM’dan sonra, kart kapanınca' },
    { key: 'month', t: 'Bu ay', s: 'Sağ üstteki tarihe ilk basışta' },
    { key: 'agenda', t: 'Bütün hafta', s: 'Ajandayı ilk kez yukarı çekince' },
    { key: 'note', t: 'Not ekle', s: 'Not formu ilk açıldığında' },
    { key: 'plan', t: 'Etkinlik ekle', s: 'Plan formu ilk açıldığında' },
    { key: 'games', t: 'Oyunlar', s: 'Yukarı itip oyunlara ilk varışta' },
    { key: 'game.sozcel', t: 'Sözcel', s: 'BAŞLA’ya basınca' },
    { key: 'game.sozcel.red', t: 'Sözcel: ilk kırmızı', s: 'KALEM yazdı, E tuttu' },
    { key: 'game.sozcel.black', t: 'Sözcel: ilk yerinde', s: 'Sonra METRO yazdı, E yerini buldu' },
    { key: 'game.sozcel.next', t: 'Sözcel: ilk oyun', s: 'PETEK, VEZİR, ZEHİR yazdı; her tahminden sonra' },
    { key: 'game.sozcel.hint', t: 'Sözcel: ipuçları', s: 'İlk oyunda ikinci, dördüncü ve beşinci tahminden sonra' },
    { key: 'game.sozcel.none', t: 'Sözcel: hiçbiri yok', s: 'KUTUP yazdı, hiçbiri tutmadı' },
    { key: 'game.guncel', t: 'Güncel', s: 'OYNA’ya basınca' },
    { key: 'game.guncel.throw', t: 'Güncel: geçmek', s: 'İlk kart atılınca' },
    { key: 'game.guncel.early', t: 'Güncel: erken bitti', s: 'Kartlar bitmeden dördünü sağa atınca' },
    { key: 'game.guncel.rest', t: 'Güncel: kalanlar cevap', s: 'Beş kartı sola atınca, dört kart kaldı' },
    { key: 'game.tumcel', t: 'Tümcel', s: 'Oyun ilk açıldığında', games: ['sozcel', 'tumcel'] },
    { key: 'game.bulmaca', t: 'Çengel', s: 'Oyun ilk açıldığında', games: ['sozcel', 'bulmaca'] },
    { key: 'alone', t: 'Peteğinde kimse yok', s: 'Bir oyun bitirip çıkınca, hâlâ yalnızsa', petek: 'empty', played: true },
    { key: 'logo', t: 'Logoya bas', s: 'Peteğine ilk kişi gelince' },
    { key: 'whole', t: 'Bütün petek', s: 'Logoya ilk basışta' },
    { key: 'member', t: 'Başka bir üye', s: 'Bir altıgene ilk basışta' },
    { key: 'profile', t: 'Kendi sayfan', s: 'Kendi adına ilk basışta' },
    { key: 'customize', t: 'Kişiselleştir', s: 'Kişiselleştir’e ilk basışta' },
    { key: 'badges', t: 'Rozetler', s: 'Adının altındaki bir yere ilk basışta' },
    { key: 'settings', t: 'Ayarlar', s: 'Ayarlar’a ilk basışta' },
  ].map(x => Object.assign({ petek: 'friends' }, x, { id: x.key, tab: 'ilk', card: true }));
  const WEEK = { at: '2026-12-28T09:30:00+03:00', night: '2026-12-28T21:00:00+03:00', from: '2026-12-21', to: '2026-12-27' };
  const MONTH = { at: '2027-01-01T11:00:00+03:00', night: '2027-01-01T21:00:00+03:00', from: '2026-12-01', to: '2026-12-31' };
  const BOTH = { at: '2027-02-01T09:30:00+03:00', night: '2027-02-01T21:00:00+03:00', from: '2027-01-01', to: '2027-01-31' };
  const tieP = (x) => x.ps[1] && x.ps[0].s === x.ps[1].s, tieD = (x) => x.ds[1] && x.ds[0][1] === x.ds[1][1];
  // The colour page's screens (renk.html): the app as a member who has seen
  // every card finds it.
  const LOOKS = [
    { key: 'city', t: 'Harita' }, { key: 'petek', t: 'Petek' }, { key: 'games', t: 'Oyunlar' }, { key: 'event', t: 'Etkinlik' }, { key: 'week', t: 'Ajanda' },
    { key: 'whole', t: 'Bütün petek' }, { key: 'profile', t: 'Profil' }, { key: 'customize', t: 'Kişiselleştir' }, { key: 'plan', t: 'Form' }, { key: 'month', t: 'Ay' },
    { key: 'game.sozcel.red', t: 'Sözcel' }, { key: 'game.sozcel.end', t: 'Sözcel bitti' }, { key: 'game.guncel', t: 'Güncel' }, { key: 'game.guncel.end', t: 'Güncel bitti' }, { key: 'results', t: 'Hafta', when: true },
  ].map(x => Object.assign({ petek: 'friends' }, x, { id: 'renk-' + x.key, tab: 'ilk', card: true, look: true, played: x.key === 'profile' }));
  const RESULTS = [
    { id: 'h-besli', t: 'İlk beştesin', s: 'İlçen de ilk beşte. En sık görülecek hâli.', when: WEEK, me: [0.75, 0.85], want: x => x.me >= 2 && x.me <= 5 && x.nb >= 2 && x.nb <= 5 && !tieP(x) && !tieD(x) },
    { id: 'h-birinci', t: 'Haftanın birincisi sensin', s: 'İlçen de birinci.', when: WEEK, me: [1, 1], want: x => x.me === 1 && x.nb === 1 && !tieP(x) && !tieD(x) },
    { id: 'h-geride', t: 'İlk beşin dışındasın', s: 'Önce sen çıkıyorsun, sonra ilk beş.', when: WEEK, me: [0.3, 0.45], want: x => x.me > 8 && x.nb > 5 && !tieP(x) && !tieD(x) },
    { id: 'h-yok', t: 'Geçen hafta hiç oynamadın', s: 'Listede yoksun.', when: WEEK, me: null, want: x => !tieP(x) && !tieD(x) },
    { id: 'h-berabere', t: 'İki oyuncu berabere', s: 'Birincilik paylaşılıyor.', when: WEEK, me: [0.6, 0.7], want: x => tieP(x) && x.me > 2 },
    { id: 'h-az', t: 'Çok az kişi oynadı', s: 'Üç oyuncu, iki ilçe. İlk haftalarda böyle görünebilir.', when: WEEK, me: [0.6, 0.6], few: true, want: x => x.me === 2 },
    { id: 'a-ay', t: 'Ay başı', s: '1 Ocak: Aralık ayının sonuçları.', when: MONTH, me: [0.7, 0.8], want: x => x.me >= 2 && x.me <= 8 },
    { id: 'a-ikisi', t: 'Ay başı pazartesiye denk geldi', s: '1 Şubat: önce ay çıkıyor, uygulamayı bir daha açınca hafta.', when: BOTH, me: [0.7, 0.8], both: true },
  ].map(x => Object.assign(x, { tab: 'hafta', petek: 'friends' }));
  LOOKS.forEach(x => { if (x.when) Object.assign(x, RESULTS[0], { id: x.id, look: true, t: x.t }); });
  const ALL = [...STARTS, ...CARDS, ...RESULTS];
  const byId = (id) => ALL.find(x => x.id === id) || LOOKS.find(x => x.id === id);
  // Standing inside renk.html this page is only a phone: no panel, nothing
  // remembered, taken from screen to screen by window.SimPhone.
  const PHONE = window.name.startsWith('telefon');
  if (PHONE) document.documentElement.classList.add('phone-only');
  // Cards that never owe themselves to a scene that is not about them.
  const KEYS = CARDS.map(c => c.key);

  // ── What is remembered in this browser ──
  const KEEP = 'sim_v1';
  let st = { tab: 'ilk', at: 'yeni', lang: 'tr', hour: 'day', palette: 'mono', size: '393x852', notes: {}, copy: {} };
  if (PHONE) st.size = 'fit'; else try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEEP) || '{}')); } catch (e) { /* a fresh one */ }
  if (!byId(st.at)) st.at = 'yeni';
  const keep = () => { if (PHONE) return; try { localStorage.setItem(KEEP, JSON.stringify(st)); } catch (e) { /* this visit only */ } };
  let COPY = null, seen = new Set(), run = 0, win = null;
  const cur = () => byId(st.at);
  const copyId = (key) => key + '.' + st.lang;
  const textOf = (key) => (copyId(key) in st.copy ? st.copy[copyId(key)] : COPY && COPY[key] ? COPY[key][st.lang] : '');

  // ── Starting one ──
  async function start(id, again) {
    const x = byId(id), mine = ++run;
    st.at = id; st.tab = x.tab; keep();
    document.body.classList.remove('open');
    seen = new Set(); say(''); paint();
    const w = x.when || { at: '2027-01-05T13:00:00+03:00', night: '2027-01-05T21:00:00+03:00' };
    const seenAll = KEYS.filter(k => k !== x.key && !(x.key === 'logo' && k === 'whole'));
    if (!again) await S.start({
      at: st.hour === 'night' ? w.night : w.at, fast: !!(x.card || x.when), fresh: !!x.fresh, door: x.door, petek: x.petek, games: x.games, played: x.played,
      lang: st.lang, palette: st.palette, hair: [null, 'short', 'long', 'curly-long', 'buzz', 'side', 'bob', 'bun', 'afro'], shirt: [null, 'black', 'striped', 'hoodie'],
      seen: x.look ? KEYS : x.card ? seenAll : x.when ? KEYS : [],
      copy: KEYS.map(k => ({ key: 'intro.' + k, body_tr: st.copy[k + '.tr'] || null, body_en: st.copy[k + '.en'] || null })),
      league: x.when && { from: w.from, to: w.to, me: x.me, few: x.few, want: x.want },
      // Only the results a scene is about are owed.
      local: Object.assign({ istanbulite_palette: st.palette, istanbulite_lang_pref: st.lang === 'en' ? 'more_english' : 'default' },
        !x.when ? { istanbulite_week_seen: '2027-01-04', istanbulite_month_seen: '2027-01-01' }
          : x.when === WEEK ? { istanbulite_month_seen: '2026-12-01' } : x.both ? {} : { istanbulite_week_seen: '2026-12-28' }),
    });
    if (mine !== run) return;
    const old = $('app'), f = old.cloneNode(false);
    f.src = 'app/' + (x.door && !again ? 'index.html' : 'project.html');
    win = null;
    old.replaceWith(f);
  }

  // ── Taking the app to a card, by the presses a member would make ──
  async function until(fn, ms) {
    const end = Date.now() + (ms || 6000), mine = run;
    while (Date.now() < end && mine === run) { let v = null; try { v = fn(); } catch (e) { /* not yet */ } if (v) return v; await wait(60); }
    return null;
  }
  const q = (sel) => win.document.querySelector(sel);
  function tap(el) {
    const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, composed: true, pointerId: 1, isPrimary: true, pointerType: 'touch', button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    el.dispatchEvent(new win.PointerEvent('pointerdown', o)); el.dispatchEvent(new win.PointerEvent('pointerup', o));
    el.dispatchEvent(new win.MouseEvent('click', o));
  }
  const settled = () => wait(650);
  // On a slow device a press can land while the screen is still walking to
  // its stop and only finish the walk: pressed again until it has opened.
  async function press(sel, opened) {
    for (let i = 0; i < 8; i++) {
      tap(await until(() => q(sel)));
      const end = Date.now() + 1800;
      while (Date.now() < end) { if (q(opened)) return; await wait(60); }
    }
  }
  const DRIVE = {
    week: async () => { await DRIVE.going(); await wait(700); win.__fb.simAgenda(); },
    city: async () => win.__fb.homeStop(-1),
    games: async () => win.__fb.homeStop(1),
    whole: async () => win.__fb.openPetek(),
    profile: async () => tap(await until(() => q('#ist-pc-me'))),
    customize: async () => { await DRIVE.profile(); (await until(() => q('.po-actions [data-face="customize"]'))).click(); },
    settings: async () => { await DRIVE.profile(); (await until(() => q('.po-actions [data-face="settings"]'))).click(); },
    badges: async () => { await DRIVE.customize(); await wait(700); (await until(() => q('#po-badges [data-badge-slot]'))).click(); },
    member: async () => tap(await until(() => q('#fb-petek .ist-hive-cell[data-member-id]'))),
    event: async () => { win.__fb.homeStop(-1); await settled(); await until(() => win.__fb.homeHasEvents); win.__fb.openFirstHomeEvent(); },
    going: async () => { await DRIVE.event(); tap(await until(() => q('#fb-evcard [data-rsvp="yes"]'))); await wait(1500); tap(await until(() => q('#fb-evcard .fb-evcard-x'))); },
    note: async () => { win.__fb.homeStop(-1); await settled(); await press('#fb-home-adds [data-add="note"]', '#fb-fmfile:not([hidden])'); },
    month: async () => tap(await until(() => q('#ist-pc-date'))),
    agenda: async () => { win.__fb.homeStop(-1); await settled(); await until(() => q('#fb-evdrawer .fbl-head')); win.__fb.simAgenda(); },
    // Into a game, past its front page, and on to a later moment of it.
    game: async (game, moment) => {
      await press('#fb-home-games [data-game="' + game + '"]', '.fb.fb-ingame, #fb-game-overlay.open');
      const front = { sozcel: ['#sz-intro.szi-in', '#szi-go', '.sz-intro-on'], guncel: ['#gn-intro-ov.gi-in', '#gi-go', '.gn-intro-on'] }[game];
      if (!front) return;
      const g = (sel) => q('#fb-inline-frame').contentDocument.querySelector(sel);
      await until(() => g(front[0])); await wait(900);
      g(front[1]).click();
      await until(() => !g(front[2])); await wait(1300);
      if (moment === 'throw') g('#gn-yes').click();
      if (moment === 'rest') for (let i = 0; i < 5; i++) { g('#gn-no').click(); await wait(700); if (q('#ist-intro.show')) { q('#ist-intro').click(); await wait(900); } }
      if (moment === 'early' || (moment === 'end' && game === 'guncel')) for (let i = 0; i < 4; i++) { g('#gn-yes').click(); await wait(700); }
      if (moment === 'end' && game === 'guncel') return;
      // A letter already in its place is on the board and is not typed again.
      const word = async (w) => {
        const boxes = q('#fb-inline-frame').contentDocument.querySelectorAll('#syl-board .letter-box');
        for (const k of [...[...w].filter((_, i) => !boxes[i].classList.contains('correct')), 'GİR']) { Array.from(q('#fb-inline-frame').contentDocument.querySelectorAll('#keyboard .key')).find(b => b.textContent.trim() === k).click(); await wait(120); } };
      if (moment === 'end') { await word('KALEM'); await wait(2200); await word('DENİZ'); await wait(3500); }
      if (moment === 'red') await word('KALEM');
      if (moment === 'black') { await word('KALEM'); await wait(2200); await word('METRO'); }
      if (moment === 'none') await word('KUTUP');
      // A first game: the board is told so the way the word's own card tells
      // it, and the cards on the way to the third guess are put away.
      if (moment === 'next' || moment === 'hint') {
        const tell = win.Function('f', 'k', 'f.contentWindow.postMessage({ type: "ist-game-card", key: k }, "*")');
        tell(q('#fb-inline-frame'), 'game.sozcel'); tell(q('#fb-inline-frame'), ''); await wait(100);
        if (moment === 'hint') { await word('KUTUP'); await wait(1900); await word('ROMAN'); return; }
        for (const w of ['PETEK', 'VEZİR']) {
          await word(w); await wait(2300);
          for (let i = 0; i < 4 && q('#ist-intro.show'); i++) { q('#ist-intro').click(); await wait(900); }
        }
        await word('ZEHİR');
      }
    },
    // Sözcel is finished already: look at it, and come back out by the logo.
    alone: async () => { win.__fb.homeStop(1); await settled(); tap(await until(() => q('#fb-home-games [data-game="sozcel"]'))); await wait(1600); tap(q('#fb-logo-btn')); },
    plan: async () => { win.__fb.homeStop(-1); await settled(); await press('#fb-home-adds [data-add="plan"]', '#fb-fmfile:not([hidden])'); },
  };
  S.events.addEventListener('app', async (e) => {
    win = e.detail;
    const x = cur(), mine = run;
    COPY = (win.IstOnboarding && win.IstOnboarding.COPY) || COPY;
    paint();
    if (PHONE && !x.card) return;
    if (!x.card || !(await until(() => win.__fb && win.__fb.ready && q('#fb-petek .ist-hive-cell[data-me]')))) return;
    await wait(500);
    if (mine !== run) return;
    try {
      if (x.key.startsWith('game.')) { win.__fb.homeStop(1); await settled(); await DRIVE.game(x.key.split('.')[1], x.key.split('.')[2]); }
      else if (DRIVE[x.key]) await DRIVE[x.key]();
      S.events.dispatchEvent(new CustomEvent('there', { detail: x.id }));
    } catch (err) { console.error('simulation: could not get to ' + x.key, err); }
  });
  S.events.addEventListener('seen', (e) => { seen = new Set(e.detail); paint(); });
  S.events.addEventListener('joined', (e) => { say(e.detail + ' linkini açtı.'); setTimeout(() => say(''), 5000); });
  function say(t) { $('said').textContent = t; $('said').hidden = !t; }

  // ── The panel ──
  const SETS = [
    ['lang', 'Dil', [['tr', 'Türkçe'], ['en', 'English']]],
    ['hour', 'Saat', [['day', 'Gündüz'], ['night', 'Gece']]],
    ['palette', 'Renk', [['mono', 'Siyah beyaz'], ['earth', 'Kahverengi']]],
    ['size', 'Ekran', [['393x852', 'iPhone'], ['375x667', 'Küçük'], ['320x568', 'Büyük yazı'], ['fit', 'Tam']]],
  ];
  function noteHTML(x) {
    return `<label>Notun<textarea id="note-${esc(x.id)}" data-note="${esc(x.id)}" placeholder="Burada neyi değiştireyim?">${esc(st.notes[x.id] || '')}</textarea></label>`;
  }
  function editHTML(x) {
    const text = x.card ? `<label>Kartın yazısı (${st.lang === 'tr' ? 'Türkçe' : 'English'})<textarea class="text" id="copy-${esc(x.id)}" data-copy="${esc(x.key)}">${esc(textOf(x.key))}</textarea></label>
      <div class="pair"><button type="button" class="btn" data-go="${esc(x.id)}">Kartta gör</button>${copyId(x.key) in st.copy ? `<button type="button" class="btn ghost" data-undo="${esc(x.key)}">Eski yazı</button>` : ''}</div>` : '';
    const again = x.when ? `<div class="pair"><button type="button" class="btn" data-go="${esc(x.id)}">Baştan oynat</button><button type="button" class="btn ghost" data-again>Uygulamayı yeniden aç</button></div>` : !x.card ? `<div class="pair"><button type="button" class="btn" data-go="${esc(x.id)}">Baştan başla</button><button type="button" class="btn ghost" data-again>Kapatıp yeniden aç</button></div>` : '';
    return `<div class="edit">${text}${again}${noteHTML(x)}</div>`;
  }
  const mark = (x) => (x.card && copyId(x.key) in st.copy ? 'Yazı değişti' : st.notes[x.id] ? 'Not var' : x.card && cur().fresh && !cur().card && seen.has(x.key) ? 'Görüldü' : '');
  const list = (xs) => `<ul>${xs.map(x => `<li class="${x.id === st.at ? 'on' : ''}"><button type="button" class="row" data-go="${esc(x.id)}"${x.id === st.at ? ' aria-current="true"' : ''}><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span><i>${mark(x)}</i></button>${x.id === st.at ? editHTML(x) : ''}</li>`).join('')}</ul>`;
  const BODY = {
    ilk: () => `<h2>Baştan yaşa</h2><p class="small">Yeni bir üye gibi gez. Logoya bas, haritaya in, oyun aç. Çağırdığın arkadaş birkaç saniye sonra gelir.</p>${list(STARTS)}
      <h2>Kart kart bak</h2><p class="small">Her satır uygulamayı o kartın çıktığı ana götürür.</p>${list(CARDS)}`,
    hafta: () => `<h2>Haftanın ve ayın sonuçları</h2><p class="small">Yeni haftanın ilk açılışında çıkar. İnsanlar tırmanırken basarsan hepsi yerine oturur, sonraki basış ilerletir.</p>${list(RESULTS)}`,
    not: () => `<h2>Notların</h2><p class="small">Yazdıkların bu tarayıcıda durur. Kopyalayıp sohbete yapıştır, uygulamada değiştireyim.</p>
      <textarea id="out" class="text" readonly aria-label="Bütün notlar">${esc(report())}</textarea>
      <div class="pair" style="margin-top:10px"><button type="button" class="btn" id="copyall">Kopyala</button></div>`,
  };
  function report() {
    const out = [];
    ALL.forEach(x => {
      const lines = [];
      if (x.card) ['tr', 'en'].forEach(l => { const v = st.copy[x.key + '.' + l]; if (v != null) lines.push('Yeni yazı (' + l.toUpperCase() + '):\n' + v); });
      if (st.notes[x.id]) lines.push('Not: ' + st.notes[x.id]);
      if (lines.length) out.push('## ' + x.t + ' [' + x.id + ']\n' + lines.join('\n'));
    });
    return out.length ? out.join('\n\n') : 'Henüz not yok.';
  }
  function paint() {
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === st.tab));
    $('set').innerHTML = SETS.map(([k, name, opts]) => `<span>${name}</span><div class="seg">${opts.map(([v, t]) => `<button type="button" id="set-${k}-${v}" data-set="${k}" data-v="${v}" aria-pressed="${st[k] === v}">${t}</button>`).join('')}</div>`).join('');
    // A redraw never takes the field somebody is typing in.
    const typing = document.activeElement && document.activeElement.matches('#body textarea:not([readonly])');
    if (!typing) $('body').innerHTML = BODY[st.tab]();
    const x = cur(), n = x.card ? CARDS.indexOf(x) + 1 + ' / ' + CARDS.length : x.when ? RESULTS.indexOf(x) + 1 + ' / ' + RESULTS.length : seen.size + ' kart görüldü';
    $('where').innerHTML = `<b>${esc(x.t)}</b><span>${n} · liste</span>`;
  }

  // ── The phone, scaled into whatever room there is ──
  function fit() {
    const r = $('stage').getBoundingClientRect(), p = $('phone'), wide = innerWidth > 860, pad = wide ? 28 : 8;
    let [w, h] = st.size === 'fit' ? [Math.min(r.width, 480), r.height] : st.size.split('x').map(Number), k = 1;
    if (st.size !== 'fit') k = Math.min(1, (r.width - pad * 2) / w, (r.height - pad * 2) / h);
    p.style.width = w + 'px'; p.style.height = h + 'px'; p.style.boxSizing = 'content-box';
    p.style.transform = `scale(${k}) translate(-50%,-50%)`;
  }
  const ro = new ResizeObserver(fit); ro.observe($('stage'));

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.tab) { st.tab = d.tab; keep(); paint(); $('panel').scrollTop = 0; }
    else if (d.go) start(d.go);
    else if ('again' in d) start(st.at, true);
    else if (d.undo) { delete st.copy[copyId(d.undo)]; keep(); start(st.at); }
    else if (d.set) { st[d.set] = d.v; keep(); if (d.set === 'size') { fit(); paint(); } else start(st.at); }
    else if (b.id === 'where') { st.tab = cur().tab; paint(); document.body.classList.toggle('open'); const on = document.querySelector('li.on'); if (on) on.scrollIntoView({ block: 'center' }); }
    else if (b.id === 'shut') document.body.classList.remove('open');
    else if (b.id === 'prev' || b.id === 'next') { const i = ALL.indexOf(cur()) + (b.id === 'next' ? 1 : -1); start(ALL[(i + ALL.length) % ALL.length].id); }
    else if (b.id === 'copyall') {
      try { await navigator.clipboard.writeText(report()); b.textContent = 'Kopyalandı'; }
      catch (err) { $('out').focus(); $('out').select(); b.textContent = 'Seçildi, elle kopyala'; }
    }
  });
  document.addEventListener('input', (e) => {
    const d = e.target.dataset, v = e.target.value;
    if (d.note) { if (v.trim()) st.notes[d.note] = v; else delete st.notes[d.note]; keep(); }
    if (d.copy) { if (v.trim() && v !== COPY?.[d.copy]?.[st.lang]) st.copy[copyId(d.copy)] = v; else delete st.copy[copyId(d.copy)]; keep(); }
  });
  fit();
  if (PHONE) { window.SimPhone = { LOOKS, events: S.events, get win() { return win; }, go(id, set) { Object.assign(st, set); return start(id); } }; parent.postMessage('telefon', '*'); return; }
  start(st.at);
})();
