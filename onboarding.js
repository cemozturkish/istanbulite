// Onboarding — first-time introductions, not a tour.
//
// A new member is not walked through anything. They land on the home
// screen standing in their own petek and do whatever they like; the FIRST
// time they reach something (a stop of the layered home, a game, an
// evening's card, the whole petek behind the logo, their own profile, ...)
// a small card says what it is, and one press puts it away for good. The
// next card waits until they reach the next thing they have never reached.
//
// That replaced a forced tour (welcome → language hold → a dozen locked
// beats → kefil code → finish) that held the whole app behind a firewall
// until the end. Consent to the rules is given at signup (index.html), so
// nothing here has to gate anything.
//
// project.html (the only page that loads this) says when something has
// been reached:
//   IstOnboarding.first(key, { still })
// `still`, when given, is asked again at the moment the card would show:
// a card queued behind another one is dropped (and NOT marked seen) if
// the reader has meanwhile left the thing it is about. A few reaches are
// noticed here instead (a member named on the bar, the reader's own
// profile sheet opened), so profile-card.js needs no hooks of its own.
// Attaching has no card: the sheet a "+" opens explains itself
// (openHiveCall in profile-card.js).
//
// Who gets them: accounts that are new when this runs (onboarded_at is
// null — it is written straight away) and, after that, any account with
// an intro record (profiles.intro_seen, db/onboarding_v2_intros.sql, or
// this browser's own copy). A member who went through the old tour has
// neither and sees nothing. The admin's kill switch
// (app_settings.onboarding_enabled = false) turns all of it off.
//
// Mount once after auth:
//   IstOnboarding.maybeRun({ sb, user })  → true on the account's first launch

(function (global) {
  // ── Copy ──
  // One card per key, TR / EN. `\n\n` breaks a paragraph. Every key can
  // be overridden from admin.html (Users → Onboarding), stored in
  // onboarding_copy under 'intro.<key>' (see copyFor) — an empty field
  // falls back to the text written here.
  const COPY = {
    petek: {
      tr: 'Bu senin peteğin. Ortadaki altıgen sensin.\n\nBirini yanına almak için bir + işaretine bas ve ona linki gönder. Biri sana kod verdiyse onu da oraya yazarsın.',
      en: 'This is your petek. The hexagon in the middle is you.\n\nTo bring somebody beside you, press a + and send them the link. If somebody gave you a code, that is where you type it too.',
    },
    // The same first card for somebody who arrived through a petek link
    // ({name} is who sent it; see setInvitedBy).
    invited: {
      tr: 'Bu senin peteğin. Seni {name} çağırdı, artık yan yanasınız.\n\nBoş yerlere sen de arkadaşlarını çağırabilirsin.',
      en: 'This is your petek. {name} called you here; now you stand side by side.\n\nYou can call your own friends into the empty places.',
    },
    // After the first game is finished, while nobody is attached yet.
    alone: {
      tr: 'Peteğindekilerin sonuçları altıgenlerinde görünür. Şu an kimse yok: bir arkadaşını çağır.',
      en: 'Your petek’s results show on their hexagons. There is nobody yet: call a friend.',
    },
    whole: {
      tr: 'Bu bütün petek: yan yana duran herkes. Herkes yanındakiyle yüz yüze tanıştı; sen de öyle büyüteceksin.\n\nLogoya bir daha bas, geri dön. Logoyu basılı tutarsan da uygulama Türkçe ile İngilizce arasında geçiş yapar.',
      en: 'This is the whole petek: everybody standing side by side. Each of them met the one beside them face to face — and that is how yours grows too.\n\nPress the logo again to come back. Hold it down and the app switches between Turkish and English.',
    },
    member: {
      tr: 'Adı yukarıda, çubukta. Ada basarsan profilini görürsün.\n\nİstanbulite’te kimseye mesaj yazılmaz — ama onu dışarıda bulabilirsin.',
      en: 'Their name is up on the bar. Press it to see their profile.\n\nNobody messages anybody on Istanbulite — but you can find them outside.',
    },
    profile: {
      tr: 'Burası senin sayfan. Avatarını buradan giydirirsin; şapkalar ve rozetler dışarıda, etkinliklere giderek kazanılır — satın alınamaz.\n\nKefalet kodun Ayarlar’da. Gerçekten kefil olabileceğin birine ver: yanlış davranırsa sorumluluk sende.',
      en: 'This is your page. Dress your avatar here; hats and badges are earned outside, by going to evenings — they cannot be bought.\n\nYour kefil code is under Settings. Give it to somebody you would really vouch for: if they misbehave, it is on you.',
    },
    city: {
      tr: 'Burası şehir. Haritadaki işaretler bu haftanın akşamları; kırmızı olanlara daha bakmadın. Birine bas: ne, nerede, kim gidiyor.\n\nAltta ajandan duruyor: gideceğini söylediğin akşamlar — yukarı çekersen bütün hafta açılır.',
      en: 'This is the city. The marks on the map are this week’s evenings; the red ones you have not looked at yet. Press one: what, where, who is going.\n\nYour agenda sits at the bottom: the evenings you said you are going to — pull it up for the whole week.',
    },
    games: {
      tr: 'Burası oyunlar. Her gece yarısı yenileri gelir; bugün {games} var.\n\nPeteğindekilerin sonuçları altıgenlerinde görünür. Günün skorları da İstanbulite’in Instagram hesabından paylaşılıyor.',
      en: 'These are the games. New ones every midnight; today it is {games}.\n\nYour petek’s results show on their hexagons. The day’s scores are also shared on Istanbulite’s Instagram account.',
    },
    'game.sozcel': {
      tr: 'Sözcel: günün kelimesini bul. Altı tahminin var. Yerindeki harf koyu, kelimede olup yeri yanlış olan kırmızı.\n\nKelimeyi her gün bir İstanbulite seçer: Günün Sözcüsü.',
      en: 'Sözcel: find the day’s word. You have six guesses. A letter in its place goes dark, a right letter in the wrong place goes red.\n\nEvery day an Istanbulite picks the word: the Sözcü of the day.',
    },
    'game.tumcel': {
      tr: 'Tümcel: on altı parça, dört alıntı. Parçaları doğru bir araya getir, dört cümleyi geri kur.',
      en: 'Tümcel: sixteen fragments, four quotes. Put the pieces back together and rebuild the four sentences.',
    },
    'game.bulmaca': {
      tr: 'Çengel: günün küçük bulmacası. Bir kareye bas, tanımını oku, harfleri yaz.',
      en: 'Çengel: the day’s small crossword. Press a square, read its clue, type the letters.',
    },
    'game.guncel': {
      tr: 'Güncel: dokuz karttan dördü sorunun cevabı. Cevap olduğunu düşündüğünü sağa, olmayanı sola at.\n\nEmin değilsen aşağı kaydır, geç: kart sonra yine gelir. Dört kart seçince oyun biter.',
      en: 'Güncel: four of the nine cards answer the question. Throw a card right if you think it does, left if not.\n\nNot sure? Swipe down to pass: the card comes round again. The game ends when you have picked four.',
    },
    event: {
      tr: 'Bu bir akşam: ne, nerede, ne zaman ve kim kefil. GİDİYORUM dersen peteğindekiler görür.\n\nKart açıkken petek bu akşamın misafir listesidir: gidenlerin altıgeni kırmızı.',
      en: 'This is an evening: what, where, when, and who vouches for it. Say GOING and your petek sees it.\n\nWhile the card is open, the petek is its guest list: the hexagons of those going turn red.',
    },
    agenda: {
      tr: 'Haftalık ajandan: gideceğini söylediğin her akşam ve kendi planların, gün gün. Bir güne basarsan o gün için plan kurarsın.',
      en: 'Your weekly agenda: every evening you said you are going to and your own plans, day by day. Press a day to make a plan for it.',
    },
    plan: {
      tr: 'Bir yere mi gidiyorsun? Ne, nerede, ne zaman. Kimin göreceğini sen seçersin: peteğin, peteğinin peteği ya da peteğindeki bütün İstanbul.',
      en: 'Going somewhere? What, where, when. You choose who sees it: your petek, your petek’s petek, or all of İstanbul on your petek.',
    },
  };
  // The first card a new account meets carries a welcome over it.
  const WELCOME = {
    tr: { lead: 'Hoş geldin.', kefil: '{KEFIL} sana kefil oldu.' },
    en: { lead: 'Welcome.',    kefil: '{KEFIL} vouched for you.' },
  };
  const STEP_TAP = { tr: 'Devam etmek için dokun', en: 'Tap to continue' };   // a walk's, beside its count
  const TAP = { tr: 'Devam etmek için herhangi bir yere dokun', en: 'Tap anywhere to continue' };

  // ── What each card is ABOUT ──
  // Everything on the screen is dimmed except the card and these. Each
  // entry answers a list of GROUPS; a group is one or more elements and is
  // cut out of the wash as ONE hole around all of them (the petek's
  // hexagons are one hole, the two game buttons two). An element that is
  // not on the screen right now is simply left out, so a card about
  // something that is not there just dims the whole screen.
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const PETEK_CELLS = '#fb-petek .ist-hive-cell[data-me], #fb-petek .ist-hive-cell[data-member-id], #fb-petek .ist-hive-cell[data-dir]';
  // The petek's hexagons are cut out one by one, each in its own shape
  // ({ hex: el } instead of a group), so the wash between them stays dark
  // and the petek reads as the petek rather than as a grey rectangle.
  const hexes = () => $$(PETEK_CELLS).map(c => ({ hex: c }));
  // Tonight's games, not the Sözcü's button standing among them.
  const GAME_BTNS = '#fb-home-games .fb-gbtn:not(.fb-sozbtn):not([data-sozcu])';
  const sheetOf = (id) => $('#' + id + ':not([hidden]) .ist-sheet');
  const FOCUS = {
    petek:   () => hexes(),
    invited: () => hexes(),
    alone:   () => hexes(),
    whole:   () => [[$('#fb-map')], [$('#fb-logo-btn')]],
    member:  () => [[$('#ist-pc-me')], { hex: $('#fb-petek .ist-hive-picked') }],
    profile: () => [[sheetOf('profile-overlay')]],
    city:    () => [[$('#fb-evdrawer')], [$('#fb-home-adds')]].concat($$('#fb-home-dots > *').map(d => [d])),
    games:   () => $$(GAME_BTNS).map(b => [b]).concat(hexes()),
    event:   () => [[$('#fb-evcard:not([hidden])') || $('#fb-evdrawer')]].concat(hexes()),
    agenda:  () => [[sheetOf('fb-plan-overlay') || $('#fb-evdrawer')]],
    plan:    () => [[sheetOf('fb-plan-overlay') || $('#fb-evdrawer')], [$('#fb-home-adds')]],
  };
  // What a step of a walk (whats-new.js) can be about, beyond the cards'
  // own. 'games.<key>' is that game's button, or all of them on a day it
  // is not on.
  const PLACES = {
    seats:  () => { const s = $$('#fb-petek .ist-hive-cell[data-dir]').map(c => ({ hex: c })); return s.length ? s : hexes(); },
    reset:  () => [[$('#fb-reset')], [$('#fb-logo-btn')]],
    // The marks on the map; in a week with none, the agenda that says so.
    city:   () => {
      const m = $$('#fb-home-dots > *').map(d => [d]);
      return m.length ? m : [[$('#fb-evdrawer')], [$('#fb-dk-week')]];
    },
    me:     () => [[$('#ist-pc-me')]],
  };
  function placeFor(at) {
    if (at.indexOf('games.') === 0) {
      const b = $('#fb-home-games [data-game="' + at.slice(6) + '"]');
      return b ? [[b]] : $$(GAME_BTNS).map(x => [x]);
    }
    return (PLACES[at] || FOCUS[at] || (() => []))();
  }
  function focusFor(key) {
    if (walking) return placeFor(walking.steps[walking.i].at);
    if (key.indexOf('game.') === 0) {
      const inline = $('#fb-inline-game:not([hidden])');
      return [[inline || sheetOf('fb-game-overlay')]];
    }
    return FOCUS[key] ? FOCUS[key]() : [];
  }

  // ── State ──
  let sb = null, user = null, kefilName = '';
  let active = false;          // intros are on for this account
  let decided = false;         // maybeRun has finished deciding `active`
  let seen = new Set();        // keys already introduced
  let welcomePending = false;  // the next card carries WELCOME
  let invitedBy = '';          // who sent the petek link this account came by
  let hasColumn = true;        // profiles.intro_seen exists
  let dbCopy = {};             // admin overrides, keyed 'intro.<key>'
  const queue = [];            // [{ key, still }] waiting for the card
  let showing = null;          // the key on screen
  let walking = null;          // { steps, i, busy, go, done } — a walk (see walk())
  let root = null;

  function lang() {
    return global.I18N && I18N.isEnglish && I18N.isEnglish() ? 'en' : 'tr';
  }
  function localKey() { return user ? 'ist_intro_' + user.id : null; }
  function readLocal() {
    try {
      const raw = localStorage.getItem(localKey());
      if (raw == null) return null;
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return null; }
  }
  function writeLocal() {
    try { localStorage.setItem(localKey(), JSON.stringify(Array.from(seen))); } catch (e) { /* ignore */ }
  }
  // Best-effort, fire-and-forget: the server copy is what carries the
  // record to a second device. A database without the column simply
  // never hears it.
  function writeServer() {
    if (!hasColumn || !sb || !user) return;
    sb.from('profiles').update({ intro_seen: Array.from(seen) }).eq('id', user.id)
      .then(({ error }) => { if (error && error.code === '42703') hasColumn = false; },
            () => {});
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }
  function copyFor(key, l) {
    const row = dbCopy['intro.' + key];
    const over = row && (l === 'en' ? row.body_en : row.body_tr);
    if (over) return over;
    return COPY[key] ? COPY[key][l] : '';
  }

  // ── The card ──
  const SVGNS = 'http://www.w3.org/2000/svg';
  const HOLE_PAD = 8;     // paper around what is shown, px
  const HOLE_R = 8;       // the hole's corner
  function ensureRoot() {
    if (root && root.isConnected) return root;
    root = document.createElement('div');
    root.id = 'ist-intro';
    root.hidden = true;
    // The wash is one even-odd path: the screen, with a rounded hole
    // around each thing the card is about. Built with DOM calls (an SVG
    // fragment through innerHTML is parsed as HTML on WebKit).
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'ist-intro-wash');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('fill-rule', 'evenodd');
    svg.appendChild(path);
    root.appendChild(svg);
    const card = document.createElement('div');
    card.className = 'ist-intro-card ui-box ui-foot';
    card.setAttribute('role', 'dialog');
    card.innerHTML = `
        <div class="ist-intro-lead ui-label" hidden></div>
        <div class="ist-intro-body"></div>
        <div class="ist-intro-tap ui-label ui-quiet"></div>`;
    root.appendChild(card);
    document.body.appendChild(root);
    // One press anywhere puts it away. Nothing of the press reaches the
    // app underneath -- not even where a hole shows a button through the
    // wash: a drag that starts on it starts nothing, and the click that
    // ends the press is the dismissal.
    //
    // Caught on the WINDOW in the capture phase, the first place any event
    // reaches: the app has capture listeners of its own on the document
    // (profile-card.js puts your own name back on a press elsewhere, the
    // map note window closes, ...), and stopping the press at the card was
    // too late for them -- dismissing the card about a member named on the
    // bar took the name off the bar with it. Same for the keys: Escape put
    // the card away AND closed the evening it was about.
    const mine = (e) => root && !root.hidden && e.target && root.contains(e.target);
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove',
     'touchend', 'mousedown', 'mouseup'].forEach(t => {
      global.addEventListener(t, (e) => { if (mine(e)) e.stopPropagation(); }, { capture: true, passive: true });
    });
    global.addEventListener('click', (e) => {
      if (!mine(e)) return;
      e.preventDefault();
      e.stopPropagation();
      if (walking) nextStep(); else hideCard();
    }, true);
    global.addEventListener('keydown', (e) => {
      if (showing && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault(); e.stopPropagation();
        if (!walking) hideCard();
        else if (e.key === 'Escape') endWalk();
        else if (!e.repeat) nextStep();
      }
    }, true);
    return root;
  }

  // The rect around everything in one group, or null if none of it is on
  // the screen (hidden, faded right out, or of no size).
  function groupRect(g) {
    if (g && !Array.isArray(g)) {
      // One hexagon: its own pointy-top silhouette, which fills the cell's
      // box exactly (profile-card.css, THE FLAT PETEK). Only a couple of
      // pixels of air: the gap to the next hexagon is small, and two holes
      // that overlapped would fill each other back in (even-odd).
      const q = groupRect([g.hex]);
      if (!q) return null;
      const d = HOLE_PAD - 2;
      return { x0: q.x0 + d, y0: q.y0 + d, x1: q.x1 - d, y1: q.y1 - d, hex: true };
    }
    const els = g;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    (els || []).forEach(el => {
      if (!el || !el.isConnected) return;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.05) return;
      const q = el.getBoundingClientRect();
      if (q.width < 1 || q.height < 1) return;
      x0 = Math.min(x0, q.left); y0 = Math.min(y0, q.top);
      x1 = Math.max(x1, q.right); y1 = Math.max(y1, q.bottom);
    });
    if (x0 === Infinity) return null;
    x0 = Math.max(0, x0 - HOLE_PAD); y0 = Math.max(0, y0 - HOLE_PAD);
    x1 = Math.min(innerWidth, x1 + HOLE_PAD); y1 = Math.min(innerHeight, y1 + HOLE_PAD);
    return (x1 - x0 > 1 && y1 - y0 > 1) ? { x0, y0, x1, y1 } : null;
  }
  function holePath(q) {
    if (!q.hex) return roundRect(q);
    const cx = (q.x0 + q.x1) / 2, h4 = (q.y1 - q.y0) / 4;
    return `M${cx},${q.y0}L${q.x1},${q.y0 + h4}L${q.x1},${q.y1 - h4}` +
           `L${cx},${q.y1}L${q.x0},${q.y1 - h4}L${q.x0},${q.y0 + h4}Z`;
  }
  function roundRect(q) {
    const R = Math.min(HOLE_R, (q.x1 - q.x0) / 2, (q.y1 - q.y0) / 2);
    return `M${q.x0 + R},${q.y0}H${q.x1 - R}A${R},${R} 0 0 1 ${q.x1},${q.y0 + R}` +
           `V${q.y1 - R}A${R},${R} 0 0 1 ${q.x1 - R},${q.y1}H${q.x0 + R}` +
           `A${R},${R} 0 0 1 ${q.x0},${q.y1 - R}V${q.y0 + R}A${R},${R} 0 0 1 ${q.x0 + R},${q.y0}Z`;
  }
  // Where the card stands. Its room runs from under the top bar to above
  // the bottom bar; inside it the card goes into the tallest strip none of
  // the holes reaches (hugging the bar that strip touches, else centred in
  // it), so it never covers what it is about. Only when no strip is tall
  // enough does it settle for the place that covers least (under the top
  // bar on a tie). It ignores moves of a few pixels, so it stands still
  // while the holes follow a target that is still settling.
  let cardY = null;
  function placeCard(holes) {
    const card = root.querySelector('.ist-intro-card');
    const H = innerHeight, h = card.offsetHeight;
    const bar = document.getElementById('ist-pc-mount');
    const nav = document.querySelector('.section-rule > header');
    const navTop = nav ? nav.getBoundingClientRect().top : H;
    const lo = Math.max(12, bar ? bar.getBoundingClientRect().bottom + 12 : 60);
    const hi = Math.max(lo, (navTop > H * 0.6 ? navTop : H) - 12);
    const free = [];
    let y = lo;
    holes.map(q => [q.y0, q.y1]).sort((a, b) => a[0] - b[0]).forEach(([a, b]) => {
      if (a > y) free.push([y, Math.min(a, hi)]);
      y = Math.max(y, b);
    });
    if (y < hi) free.push([y, hi]);
    const fits = free.filter(([a, b]) => b - a >= h + 12);
    let want;
    if (fits.length) {
      const [a, b] = fits.reduce((m, f) => (f[1] - f[0] > m[1] - m[0] ? f : m));
      want = a <= lo + 1 ? a : b >= hi - 1 ? b - h : (a + b - h) / 2;
    } else {
      const cost = (t) => holes.reduce((n, q) =>
        n + Math.max(0, Math.min(q.y1, t + h) - Math.max(q.y0, t)) * (q.x1 - q.x0), 0);
      want = lo;
      [Math.max(lo, hi - h), Math.max(lo, (lo + hi - h) / 2)].forEach(t => {
        if (cost(t) < cost(want) - 1) want = t;
      });
    }
    want = Math.max(8, Math.min(want, H - h - 8));
    if (cardY == null || Math.abs(want - cardY) > 24) cardY = want;
    card.style.top = Math.round(cardY) + 'px';
  }
  // While a card stands, the holes follow what they are cut around, every
  // frame: a stop settling, the game buttons stepping up, a sheet sliding
  // in. A handful of rects a frame costs nothing.
  let washRaf = 0;
  function paintWash() {
    washRaf = 0;
    if (!showing || !root) return;
    const W = innerWidth, H = innerHeight;
    const holes = focusFor(showing).map(groupRect).filter(Boolean);
    const svg = root.querySelector('.ist-intro-wash');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.querySelector('path').setAttribute('d',
      `M0,0H${W}V${H}H0Z` + holes.map(holePath).join(''));
    placeCard(holes);
    washRaf = requestAnimationFrame(paintWash);
  }

  function showCard(key) {
    const el = ensureRoot();
    const l = lang();
    showing = key;
    const lead = el.querySelector('.ist-intro-lead');
    if (welcomePending) {
      welcomePending = false;
      const w = WELCOME[l];
      // Just the welcome. Naming the kefil here told a stranger "Cem
      // vouched for you" about an admin they have never heard of, and
      // told somebody who came by a link what the card under it says.
      lead.textContent = w.lead;
      lead.hidden = false;
    } else {
      lead.hidden = true;
    }
    const body = el.querySelector('.ist-intro-body');
    body.innerHTML = fillVars(copyFor(key, l), l).split(/\n\s*\n/)
      .map(p => `<p class="ui-body">${escapeHTML(p)}</p>`).join('');
    const card = el.querySelector('.ist-intro-card');
    // The document is lang="tr"; an English card says so, or CSS
    // uppercases its line the Turkish way ("TAP ANYWHERE TO CONTİNUE").
    card.setAttribute('lang', l);
    el.querySelector('.ist-intro-tap').textContent = TAP[l];
    // Seen the moment it is shown: a reader who closes the app with the
    // card up has still been told.
    seen.add(key);
    writeLocal();
    writeServer();
    el.hidden = false;
    el.classList.remove('show');
    cardY = null;
    cancelAnimationFrame(washRaf);
    paintWash();
    void el.offsetWidth;
    el.classList.add('show');
  }

  function hideCard() {
    if (!root || !showing) return;
    showing = null;
    root.classList.remove('show');
    setTimeout(() => {
      if (showing) return;
      cancelAnimationFrame(washRaf); washRaf = 0;
      root.hidden = true;
      // The next one, if anything was reached while this one stood.
      setTimeout(pump, 120);
    }, 200);
  }

  // ── A walk ── the same card and the same light, taken through several
  // places in a row (whats-new.js, after an update). It is shown to
  // everybody, whether or not their account has intros, and marks none of
  // them seen. steps: [{ at, lead, title, body }]; go(at) takes the app to
  // that place and resolves once it stands there (project.html).
  const beat = (ms) => new Promise(r => setTimeout(r, ms));
  function walk(steps, go) {
    if (!steps.length || showing || walking) return Promise.resolve(false);
    return new Promise(done => {
      walking = { steps, i: -1, busy: false, go, done };
      showing = '@walk';
      const el = ensureRoot();
      el.classList.remove('show');
      el.hidden = false;          // presses are held from the first moment
      nextStep();
    });
  }
  async function nextStep() {
    const w = walking;
    if (!w || w.busy) return;
    if (w.i + 1 >= w.steps.length) { endWalk(); return; }
    w.busy = true;
    // The card and the dimming go while the app moves, so the way there is
    // seen; they come back once it has arrived.
    if (w.i >= 0) { root.classList.remove('show'); await beat(200); }
    cancelAnimationFrame(washRaf); washRaf = 0;
    const step = w.steps[w.i + 1];
    try { await w.go(step.at); } catch (e) { console.warn('walk: could not get to ' + step.at, e); }
    if (walking !== w) return;
    w.i += 1;
    const l = lang();
    const lead = root.querySelector('.ist-intro-lead');
    lead.textContent = step.lead;
    lead.hidden = false;
    root.querySelector('.ist-intro-body').innerHTML =
      `<p class="ui-title">${escapeHTML(step.title)}</p><p class="ui-body">${escapeHTML(step.body)}</p>`;
    root.querySelector('.ist-intro-card').setAttribute('lang', l);
    const tap = root.querySelector('.ist-intro-tap');
    tap.innerHTML = `<span class="ist-intro-n">${w.i + 1} / ${w.steps.length}</span>${escapeHTML(STEP_TAP[l])}`;
    cardY = null;
    paintWash();
    void root.offsetWidth;
    root.classList.add('show');
    w.busy = false;
  }
  async function endWalk() {
    const w = walking;
    if (!w) return;
    walking = null;
    cancelAnimationFrame(washRaf); washRaf = 0;   // the light goes out as it stands
    hideCard();
    try { await w.go(null); } catch (e) { /* the app is where it is */ }
    w.done(true);
  }

  // {games}: tonight's games, read off the buttons the card is about, so
  // the text names exactly what is lit.
  function fillVars(text, l) {
    text = text.replace(/\{name\}/g, invitedBy);
    if (text.indexOf('{games}') < 0) return text;
    const names = $$(GAME_BTNS + ' .nm').map(n => n.textContent.trim()).filter(Boolean);
    const and = l === 'en' ? ' and ' : ' ve ';
    const games = names.length
      ? (names.length > 2 ? names.slice(0, -1).join(', ') + and + names[names.length - 1] : names.join(and))
      : (l === 'en' ? 'two games' : 'iki oyun');
    return text.replace(/\{games\}/g, games);
  }

  function pump() {
    if (!active || showing) return;
    // The page about an update has the screen (whats-new.js); it says when
    // it is gone.
    if (global.IstWhatsNew && IstWhatsNew.isOpen()) return;
    while (queue.length) {
      const next = queue.shift();
      // Came through a petek link: the first card says who called them
      // instead, and the plain one is not owed any more.
      if (next.key === 'petek' && invitedBy && !seen.has('invited')) {
        next.key = 'invited';
        seen.add('petek');
      }
      if (seen.has(next.key)) continue;
      if (next.still && !safe(next.still)) continue;   // left it; not seen
      showCard(next.key);
      return;
    }
  }
  function safe(fn) { try { return !!fn(); } catch (e) { return false; } }

  // ── The one entry point project.html calls ──
  function first(key, opts) {
    if (!COPY[key]) return;
    if (decided && !active) return;
    if (seen.has(key) || showing === key) return;
    if (queue.some(q => q.key === key)) return;
    queue.push({ key, still: opts && opts.still });
    // A card asked for at the very moment of a press would come up under
    // the frame that press is still painting; a beat later reads better.
    if (decided) setTimeout(pump, 260);
  }

  // ── What is noticed here rather than in project.html ──
  // The bar's own name.
  function wireNotices() {
    document.addEventListener('ist-whatsnew-closed', pump);
    document.addEventListener('click', (e) => {
      if (!active || !e.target.closest) return;
      // The reader's own name on the top bar → their profile sheet (or,
      // with a member named there, that member's; only the first is ours).
      if (e.target.closest('#ist-pc-me')) {
        setTimeout(() => {
          if (global.IstSheet && IstSheet.isOpen && IstSheet.isOpen('profile-overlay')) {
            first('profile', { still: () => IstSheet.isOpen('profile-overlay') });
          }
        }, 450);
      }
    }, true);
    // A member pressed on the petek and named on the bar.
    document.addEventListener('ist-hive-pick', (e) => {
      if (!active) return;
      const d = e.detail;
      if (d && d.id && (!user || d.id !== String(user.id))) {
        first('member', { still: () => {
          const pc = global.IstProfileCard;
          return !pc || !pc.barMemberId || !!pc.barMemberId();
        } });
      }
    });
  }

  // ── Deciding ──
  let running = false;
  async function maybeRun(opts) {
    if (running) return false;
    running = true;
    sb = opts.sb; user = opts.user;
    let firstLaunch = false;
    try {
      if (!sb || !user) return false;
      // Admin kill switch. Missing row = on.
      const { data: setting } = await sb.from('app_settings')
        .select('value').eq('key', 'onboarding_enabled').maybeSingle();
      if (setting && setting.value === false) return false;

      let profile = null;
      let res = await sb.from('profiles')
        .select('onboarded_at, referred_by, intro_seen').eq('id', user.id).maybeSingle();
      if (res.error && res.error.code === '42703') {
        hasColumn = false;
        res = await sb.from('profiles')
          .select('onboarded_at, referred_by').eq('id', user.id).maybeSingle();
      }
      profile = res.data;
      if (!profile) return false;

      const local = readLocal();
      const server = hasColumn && Array.isArray(profile.intro_seen) ? profile.intro_seen : null;

      if (!profile.onboarded_at) {
        // A brand-new account. Mark it onboarded at once: there is no
        // "end" to reach any more, and the record of what has been seen
        // is what keeps the intros going on later launches.
        firstLaunch = true;
        active = true;
        welcomePending = true;
        const upd = {
          onboarded_at: new Date().toISOString(),
          // Never shown; admin-notification.js reads it (see CLAUDE.md).
          mascot: document.documentElement.getAttribute('data-palette') === 'earth' ? 'dog' : 'cat',
        };
        if (hasColumn) upd.intro_seen = [];
        sb.from('profiles').update(upd).eq('id', user.id).then(() => {}, () => {});
        if (profile.referred_by) {
          try {
            const { data: k } = await sb.from('profiles_public')
              .select('first_name').eq('id', profile.referred_by).maybeSingle();
            kefilName = (k && k.first_name) || '';
          } catch (e) { kefilName = ''; }
        }
      } else if (local || server) {
        active = true;
      }
      if (!active) { queue.length = 0; return false; }

      (local || []).forEach(k => seen.add(k));
      (server || []).forEach(k => seen.add(k));
      writeLocal();

      try {
        const { data: rows } = await sb.from('onboarding_copy').select('key, body_tr, body_en');
        (rows || []).forEach(r => { dbCopy[r.key] = r; });
      } catch (e) { dbCopy = {}; }

      wireNotices();
      return firstLaunch;
    } catch (e) {
      console.error('intros did not start', e);
      return firstLaunch;
    } finally {
      decided = true;
      if (!active) queue.length = 0;
      else setTimeout(pump, 400);
    }
  }

  global.IstOnboarding = {
    maybeRun,
    first,
    walk,
    // project.html, when a petek link was spent on this launch.
    setInvitedBy(name) { invitedBy = String(name || '').trim(); },
    get active() { return active; },
    // The copy, for admin.html's editor to show the defaults.
    COPY,
  };
})(window);
