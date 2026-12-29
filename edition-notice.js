// The edition notice — a one-line screen the reader gets the first time
// they open the app since the sun last rose or set over Istanbul: "the sun
// rose over Istanbul today at 06:58. Kütüphane has been renewed." / "the
// sun set... at 19:42. Kahvehane has been renewed." Tap anywhere to
// continue. That is the whole of it.
//
// The second sentence is the reason the first one is worth saying.
// SUNRISE RENEWS KÜTÜPHANE AND SUNSET RENEWS KAHVEHANE (see ist-date.js),
// so each edge of the day turns exactly one side's page, and this is the
// one place the reader is told which -- the sun is not a clock to them
// until it is shown to be doing something.
//
// It is the same object onboarding's own welcome screen is (full-screen,
// centered, tap-anywhere) but it says one sentence instead of holding a
// conversation, and it runs once per EDITION rather than once per account —
// see ist-date.js's editionKey(), which is exactly "which paper is out, and
// which day it belongs to" (a night edition spans midnight, so it is named
// for the day it began on, and this notice follows that same key rather
// than re-deriving its own).
//
// It never competes with onboarding: project.html only calls show() once
// onboarding has declined to run (already onboarded, or no session) — a
// brand-new account gets the welcome screen, not this one, on its first
// launch.
//
// THE SOUND BELONGS TO THE TAP, and that is a platform rule rather than a
// preference. This screen opens itself the moment the app does, with no
// user gesture behind it, and every engine — WKWebView hardest of all —
// refuses to play audio until there has been one. The dismissing tap IS
// that gesture, so the crows are what the reader lets the day in WITH
// rather than what greets them, and they carry over into the app behind
// the screen for their couple of seconds. Anything that tried to play on
// arrival would be silently refused on the platform ~90% of readers are
// on, which is the worst of both: code that looks like it works and a
// feature nobody ever hears.
(function (global) {
  const ROOT_ID = 'ist-edn-root';
  // Which edition the reader has already been told about, so a second
  // launch inside the same day/night says nothing.
  const SEEN_KEY = 'istanbulite_edition_seen';

  // The Turkish locative after a clock time follows the LAST WORD SPOKEN,
  // not the last digit written: "19:42" is read "on dokuz kırk iki", so it
  // is 19:42'de; "07:03" ends on üç, so 07:03'te; "18:30" on otuz, so
  // 18:30'da; and on the hour the minutes are not said at all, so 07:00 is
  // yedi'de. It used to be 'te on every time, which is right for three
  // minutes in ten. Vowel harmony and the hardened t after ç/ş/t/k are
  // baked into the two tables rather than derived -- there are only
  // fifteen number words that can end a time.
  const LOC_UNITS = ['da', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da']; // sıfır, bir … dokuz
  const LOC_TENS = ['da', 'da', 'de', 'da', 'ta', 'de'];                          // (sıfır), on, yirmi, otuz, kırk, elli
  function trAt(t) {
    const [h, m] = String(t).split(':').map(Number);
    const n = m || h || 0;
    return n % 10 ? LOC_UNITS[n % 10] : LOC_TENS[Math.floor(n / 10)];
  }

  const COPY = {
    sunrise: {
      tr: (t) => `Güneş bugün İstanbul'da ${t}'${trAt(t)} doğdu. Kütüphane yenilendi.`,
      en: (t) => `The sun rose over Istanbul today at ${t}. Kütüphane has been renewed.`,
    },
    sunset: {
      tr: (t) => `Güneş bugün İstanbul'da ${t}'${trAt(t)} battı. Kahvehane yenilendi.`,
      en: (t) => `The sun set over Istanbul today at ${t}. Kahvehane has been renewed.`,
    },
    tapHint: { tr: 'devam etmek için herhangi bir yere dokun', en: 'tap anywhere to continue' },
  };

  // What each edition arrives with. Two entries because a sunrise and a
  // sunset are not the same moment — today they are one recording of the
  // same crows, and giving the sunset its own is changing one line here.
  // A missing file is silence and nothing else (see play()), so the screen
  // works exactly as it did before a recording is dropped in.
  const SOUND = {
    sunrise: 'assets/sound/crows.m4a',
    sunset: 'assets/sound/crows.m4a',
  };

  // Every way this can fail — no file there yet, a codec the device will
  // not take, a play() the engine refuses anyway — is silence, never an
  // exception thrown into the dismissal. The screen must always close.
  function play(audio) {
    if (!audio) return;
    try {
      const p = audio.play();
      if (p && p.catch) p.catch(() => {});
    } catch (err) { /* ignore */ }
  }

  function lang() {
    return (global.I18N && global.I18N.isEnglish && global.I18N.isEnglish()) ? 'en' : 'tr';
  }

  function fmtTime(d) {
    return new Intl.DateTimeFormat('tr-TR', {
      timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(d);
  }

  // The key is the edition itself (date + gun/gece), not a timestamp — two
  // launches inside the same edition must read as the same notice, however
  // far apart they are, and a launch in the next one must always read as new.
  function editionSeenKey() {
    if (!global.IstDate) return null;
    const e = IstDate.editionKey();
    return `${e.date}_${e.edition}`;
  }

  function lastSeen() {
    try { return localStorage.getItem(SEEN_KEY); } catch (e) { return null; }
  }
  function markSeen(key) {
    try { localStorage.setItem(SEEN_KEY, key); } catch (e) { /* ignore */ }
  }

  function buildRoot() {
    const root = document.createElement('div');
    root.id = ROOT_ID;
    root.innerHTML = `
      <div class="ist-edn-msg"></div>
      <div class="ist-edn-hint"></div>
    `;
    document.body.appendChild(root);
    return root;
  }

  // Types `text` into `el` one letter at a time, the same plain letter-by-
  // letter reveal onboarding's own welcome screen uses (addMsgTypedOnly in
  // onboarding.js) — resolves once the whole sentence is on screen.
  function typeInto(el, text, speed) {
    return new Promise(resolve => {
      let i = 0;
      (function tick() {
        el.textContent = text.slice(0, i);
        if (i >= text.length) { resolve(); return; }
        i++;
        setTimeout(tick, speed);
      })();
    });
  }

  // Shows the notice if the reader has not seen this edition yet. Returns
  // true if it showed, false if there was nothing to say (already seen, or
  // the clock/sun module is not on this page).
  function show() {
    const key = editionSeenKey();
    if (!key || lastSeen() === key) return false;

    const e = IstDate.editionKey();
    const rising = e.edition === 'gun';
    const { sunrise, sunset } = IstDate.sunTimes();
    const t = fmtTime(rising ? sunrise : sunset);
    const l = lang();
    const line = (rising ? COPY.sunrise : COPY.sunset)[l](t);

    // Armed as the screen goes up so the bytes are in by the time the
    // reader taps — the tap's own permission to play does not survive a
    // wait for the network.
    const crows = new Audio(SOUND[rising ? 'sunrise' : 'sunset']);
    crows.preload = 'auto';
    crows.load();

    let root = document.getElementById(ROOT_ID);
    if (!root) root = buildRoot();
    if (!root.querySelector('.ist-edn-msg')) root.innerHTML = '<div class="ist-edn-msg"></div><div class="ist-edn-hint"></div>';
    const msg = root.querySelector('.ist-edn-msg');
    const hint = root.querySelector('.ist-edn-hint');
    msg.textContent = '';
    hint.textContent = COPY.tapHint[l];
    hint.classList.remove('show');

    function dismiss() {
      // First thing, and synchronously: play() is allowed only while the
      // tap that triggered it is being handled, and anything awaited before
      // it spends that permission.
      play(crows);
      markSeen(key);
      root.classList.remove('show');
      document.body.classList.remove('ist-edn-locked');
      root.removeEventListener('click', dismiss);
    }
    root.addEventListener('click', dismiss);

    document.body.classList.add('ist-edn-locked');
    root.classList.add('show');
    // The hint — and the "tap anywhere" it promises — only appears once the
    // whole sentence has actually typed out; showing it earlier would be a
    // hint for a gesture that skips text the reader hasn't read yet.
    typeInto(msg, line, 28).then(() => hint.classList.add('show'));
    return true;
  }

  // ── The results: last week, and last month ──
  // The first time a member opens the app in a new İstanbul week (Monday
  // 00:00, the same week IstScoreboard.weekCutoff() starts the board on)
  // or a new month, the one that just ended is played back in scenes: the
  // districts, then the players, then who was best at each game and where
  // the reader finished.
  //
  // EVERYBODY RISES INTO THEIR PLACE. The ladder stands empty; each one
  // comes up from under the screen, is held large in the middle while the
  // points count up, and drops into their own row (climb). The reader
  // goes first if they are further down than the top five, then fifth to
  // first, so the winner is the last thing found out. A press while they
  // are climbing runs the rest in within a second; the next one moves on.
  //
  // Numbers are the board's own (IstScoreboard.totals over the period's
  // days, one game at a time so each game's best can be named): every
  // game's points per member, first-solver and Sözcü bonuses included; a
  // district's score is the sum of its members', the way the Instagram
  // scoreboard post adds them up. The admin's points count for their
  // district but they are never named as a player (offPlayers). Nothing
  // new is stored: what has been said is kept per browser, keyed by week
  // and by month.
  const WEEK_SEEN_KEY = 'istanbulite_week_seen';
  const MONTH_SEEN_KEY = 'istanbulite_month_seen';
  const WEEK_TOP = 5;
  // The first month whose beginning cleared the petek. Before it a month
  // turned over with everybody still where they stood.
  const FIRST_RESET = '2027-01-01';
  const GAME_NAMES = { sozcel: 'Sözcel', tumcel: 'Tümcel', bulmaca: 'Çengel', guncel: 'Güncel', ikilem: 'İkilem' };
  const MONTHS = {
    tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  };

  // What differs between the two: `m` is the month's own name.
  const PERIOD_COPY = {
    week: {
      kicker:  { tr: () => 'Geçen hafta', en: () => 'Last week' },
      won:     { tr: (d) => `Geçen haftayı ${d} kazandı.`, en: (d) => `${d} won last week.` },
      youNone: { tr: () => 'Geçen hafta oynamadın. Bu hafta senin olabilir.',
                 en: () => 'You did not play last week. This one could be yours.' },
      go:      { tr: 'Yeni haftaya başla', en: 'Start the new week' },
    },
    month: {
      kicker:  { tr: () => 'Ayın sonuçları', en: () => 'The month’s results' },
      won:     { tr: (d, m) => `${m} ayını ${d} kazandı.`, en: (d, m) => `${d} won ${m}.` },
      youNone: { tr: (m) => `${m} ayında oynamadın. Bu ay senin olabilir.`,
                 en: (m) => `You did not play in ${m}. This month could be yours.` },
      go:      { tr: 'Yeni aya başla', en: 'Start the new month' },
    },
  };
  const COPY_ALL = {
    tie:      { tr: (a, b) => `${a} ile ${b} berabere bitirdi.`, en: (a, b) => `${a} and ${b} finished level.` },
    first:    { tr: (w) => `${w} birinci oldu.`, en: (w) => `${w} came first.` },
    points:   { tr: 'puan', en: 'points' },
    playersN: { tr: (n) => `${n} oyuncu`, en: (n) => `${n} player${n === 1 ? '' : 's'}` },
    districts:{ tr: 'İlçeler', en: 'Districts' },
    players:  { tr: 'Oyuncular', en: 'Players' },
    games:    { tr: 'Oyunların en iyileri', en: 'Best at each game' },
    you:      { tr: 'Sen', en: 'You' },
    yours:    { tr: 'Senin ilçen', en: 'Your district' },
    youRank:  { tr: (r, n, s) => `${n} oyuncu arasında ${r}. oldun, ${s} puanla.`,
                en: (r, n, s) => `You finished ${r} of ${n}, with ${s} points.` },
    youNb:    { tr: (d, r) => `${d} ${r}. sırada bitirdi.`, en: (d, r) => `${d} finished ${r}.` },
    skip:     { tr: 'Atla', en: 'Skip' },
    next:     { tr: 'Devam', en: 'Next' },
  };

  // What a new month opens on: the petek is empty again, and what standing
  // beside somebody means until the next time. January says the year too.
  const OPEN_COPY = {
    kicker: { tr: (m, y) => `Yeni ay · ${m} ${y}`, en: (m, y) => `New month · ${m} ${y}` },
    title:  { tr: 'Petekler sıfırlandı.', en: 'The peteks have been reset.' },
    yearKicker: { tr: 'Yeni yıl', en: 'New year' },
    yearTitle:  { tr: (y) => `Mutlu yıllar! ${y} başladı.`, en: (y) => `Happy new year! ${y} is here.` },
    // A sentence a line, as everywhere in the app.
    body: { tr: ['Yeni bağlantılar için yeni bir şans.', 'Yan yana gelen, ay sonuna kadar ayrılamaz.', 'Kimlerin yanında olacağını ona göre seç.'],
            en: ['A new chance for new connections.', 'Side by side means until the month ends.', 'Choose who you want beside you.'] },
    colony: { tr: (m, n) => `${m} kolonin · ${n} kişi`, en: (m, n) => `Your ${m} colony · ${n} people` },
    results: { tr: (m) => `${m} sonuçlarına bak`, en: (m) => `See ${m}’s results` },
    goYear:  { tr: 'Yeni yıla başla', en: 'Start the new year' },
    close:   { tr: 'Kapat', en: 'Close' },
  };

  function isoOf(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function esc(s) {
    if (global.I18N && global.I18N.escapeHtml) return global.I18N.escapeHtml(String(s));
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Uppercase in JS, in Turkish case: the document is lang="tr", and a
  // district name is Turkish whichever language the page is in.
  const up = (s) => String(s || '').toLocaleUpperCase('tr-TR');
  const fmtN = (n, l) => Number(n || 0).toLocaleString(l === 'en' ? 'en-US' : 'tr-TR');

  // "AYŞE nur" -> "Ayşe": the first word of the first name, set in
  // Turkish case (the same shape the Instagram post prints a name in).
  function displayName(first) {
    const w = String(first || '').trim().split(/\s+/)[0];
    if (!w) return '';
    return w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1).toLocaleLowerCase('tr-TR');
  }

  // "Kadıköy'den Ayşe" / "Ayşe from Kadıköy".
  function whoFrom(name, nbName, l) {
    if (!nbName) return name;
    if (l === 'en') return `${name} from ${nbName}`;
    const abl = global.I18N && global.I18N.ablative;
    return `${nbName}${abl ? abl(nbName) : "'den"} ${name}`;
  }

  // "14–20 Aralık" / "30 Kasım – 6 Aralık".
  function rangeLabel(from, to, l) {
    const m = MONTHS[l];
    if (from.getMonth() === to.getMonth()) {
      return l === 'en' ? `${m[to.getMonth()]} ${from.getDate()}–${to.getDate()}`
        : `${from.getDate()}–${to.getDate()} ${m[to.getMonth()]}`;
    }
    return l === 'en' ? `${m[from.getMonth()]} ${from.getDate()} – ${m[to.getMonth()]} ${to.getDate()}`
      : `${from.getDate()} ${m[from.getMonth()]} – ${to.getDate()} ${m[to.getMonth()]}`;
  }

  // Ranks with ties shared (1, 2, 2, 4), over a list sorted by score.
  function rankOf(list, i) {
    let r = i;
    while (r > 0 && list[r - 1].score === list[i].score) r--;
    return r + 1;
  }

  // The days from..to laid out, or null when nobody played in them.
  async function results(sb, from, to) {
    const SB = global.IstScoreboard;
    const dates = [];
    for (const d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) dates.push(isoOf(d));

    // One game at a time, summed here: the same queries totals() makes for
    // all four at once, and each game's own week comes out of it for free.
    const perGame = {};
    const scores = new Map();
    for (const game of SB.ALL_GAMES) {
      const t = await SB.totals(sb, dates, { game });
      if (t.error) throw t.error;
      perGame[game] = t.scores;
      t.scores.forEach((v, uid) => {
        const prev = scores.get(uid);
        if (!prev) { scores.set(uid, { ...v }); return; }
        prev.score += v.score;
        if (v.neighborhood && (!prev.lastDate || (v.lastDate && v.lastDate >= prev.lastDate))) {
          prev.neighborhood = v.neighborhood;
          prev.lastDate = v.lastDate;
        }
      });
    }
    if (scores.size === 0) return null;

    const ids = [...scores.keys()];
    const prof = new Map();
    for (let i = 0; i < ids.length; i += 100) {
      const { data, error } = await sb.from('profiles')
        .select('id, first_name, neighborhood').in('id', ids.slice(i, i + 100));
      if (error) throw error;
      (data || []).forEach(p => prof.set(p.id, p));
    }
    const names = {};
    const { data: nbs } = await sb.from('neighborhoods').select('id, name_tr');
    (nbs || []).forEach(n => { names[n.id] = n.name_tr; });
    const nbName = (id) => names[id] || id;

    let me = null;
    try { const { data } = await sb.auth.getSession(); me = data?.session?.user?.id || null; } catch (e) { /* ignore */ }
    let myNb = null;
    if (me) {
      myNb = prof.get(me)?.neighborhood || null;
      if (!myNb) {
        try {
          const { data } = await sb.from('profiles').select('neighborhood').eq('id', me).maybeSingle();
          myNb = data?.neighborhood || null;
        } catch (e) { /* ignore */ }
      }
    }

    const off = SB.offPlayers ? await SB.offPlayers(sb) : new Set();
    const byNb = new Map();
    const all = [];                                       // every scorer, for the reader's own rank
    scores.forEach((v, uid) => {
      const p = prof.get(uid) || {};
      const nb = v.neighborhood || p.neighborhood || null;
      if (nb && nb !== 'istanbul_disi') {
        const d = byNb.get(nb) || { id: nb, name: nbName(nb), score: 0, players: 0 };
        d.score += v.score; d.players += 1;
        byNb.set(nb, d);
      }
      all.push({ uid, score: v.score, nb, name: displayName(p.first_name), off: off.has(uid) });
    });
    const bySc = (a, b) => b.score - a.score || a.name.localeCompare(b.name, 'tr');
    all.sort(bySc);
    const players = all.filter(p => !p.off && p.name && p.score > 0)
      .map(p => ({ ...p, nbName: p.nb ? nbName(p.nb) : '' }));
    const districts = [...byNb.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'tr'));

    // Each game's best member (the admin is not named here either).
    const best = [];
    for (const game of SB.ALL_GAMES) {
      const m = perGame[game];
      if (!m || !m.size) continue;
      let top = null;
      m.forEach((v, uid) => {
        if (off.has(uid) || v.score <= 0) return;
        const name = displayName(prof.get(uid)?.first_name);
        if (!name) return;
        if (!top || v.score > top.score || (v.score === top.score && name.localeCompare(top.name, 'tr') < 0)) {
          const nb = v.neighborhood || prof.get(uid)?.neighborhood || null;
          top = { uid, name, score: v.score, nbName: nb && nb !== 'istanbul_disi' ? nbName(nb) : '' };
        }
      });
      if (top) best.push({ game, ...top });
    }

    // The reader's own place: among everybody who scored (the admin too,
    // so the admin sees their own line), ties shared.
    let mine = null;
    if (me) {
      const i = all.findIndex(p => p.uid === me);
      if (i >= 0) mine = { rank: rankOf(all, i), score: all[i].score, of: all.length };
    }
    let myDistrict = null;
    if (myNb) {
      const i = districts.findIndex(d => d.id === myNb);
      if (i >= 0) myDistrict = { ...districts[i], rank: rankOf(districts, i) };
    }

    return {
      districts, players, best, me, mine, myNb, myDistrict,
      count: scores.size,
      total: [...scores.values()].reduce((s, v) => s + v.score, 0),
    };
  }

  // ── The scenes ──
  // One row of the ladder: the empty place, and the card that will land
  // in it.
  function slotHTML(r) {
    return `<li class="ist-wk-slot${r.rank === 1 ? ' first' : ''}${r.mine ? ' mine' : ''}">
      <span class="ist-wk-hole" aria-hidden="true">${r.rank}</span>
      <div class="ist-wk-card">
        <span class="ist-wk-r">${r.rank}</span>
        <span class="ist-wk-n"><b>${esc(r.name)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span>
        <span class="ist-wk-s" data-count="${r.score}">${esc(r.scoreText)}</span>
        <span class="ist-wk-bar"><i style="--w:${r.pct}%"></i></span>
      </div>
    </li>`;
  }
  function ladderHTML(rows) {
    // A row that does not follow on from the one above it stands apart.
    return `<ol class="ist-wk-ladder">${rows.map((r, i) =>
      (i && r.out ? '<li class="ist-wk-gap" aria-hidden="true">…</li>' : '') + slotHTML(r)).join('')}</ol>`;
  }

  // ── The colony letting go ──
  // The petek the reader stood on as the month ended, everybody in their own
  // place. It empties from the outside in, ring by ring, the drawing coming
  // closer as it goes, until only the reader is left; then the six places
  // round them open. `cells` are { q, r, ...avatar } with the reader at
  // (0, 0); with nobody but the reader it opens on the empty places.
  const ringOf = (c) => (Math.abs(c.q) + Math.abs(c.r) + Math.abs(c.q + c.r)) / 2;
  const SIX = [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]];
  const HOLE = '<svg viewBox="-30 -30 1060 1215"><path class="hole" d="M 500 0 L 1000 288.7 L 1000 866.3 L 500 1155 L 0 866.3 L 0 288.7 Z"/><path class="plus" d="M 500 437.5 V 717.5 M 360 577.5 H 640"/></svg>';
  function colonyHTML(cells) {
    const at = (c) => `style="--x:${c.q + c.r / 2};--y:${c.r}"`;
    const face = (c) => (global.IstAvatar && ringOf(c) <= 6 && 'avatar_shirt' in c
      ? IstAvatar.html(c.avatar_url, c.avatar_hair, c.avatar_hat, c.avatar_accessory, c.avatar_shirt) : '');
    return `<div class="ist-wk-col" aria-hidden="true"><div class="ist-wk-plane">
      ${SIX.map(([q, r], i) => `<span class="ist-wk-hx open" ${at({ q, r }).replace('"', `"--i:${i};`)}>${HOLE}</span>`).join('')}
      ${cells.map(c => `<span class="ist-wk-hx who${ringOf(c) ? '' : ' me'}" data-ring="${ringOf(c)}" ${at(c)}><i>${face(c)}</i></span>`).join('')}
    </div></div>`;
  }
  // Runs it on the scene's own drawing; `later` is the scenes' timer, so
  // leaving stops it.
  function runColony(stage, cells, later, then) {
    const box = stage.querySelector('.ist-wk-col'), plane = box.firstElementChild;
    const rings = Math.max(0, ...cells.map(ringOf));
    const cw = box.clientWidth / 3.3, sx = cw * 1.064, sy = cw * 0.9215, ch = cw * 1.155;
    plane.style.setProperty('--cw', cw + 'px');
    // The whole of what still stands, centred, never larger than the last
    // pose, where the reader and the six places fill the box.
    const pose = (upTo) => {
      const xs = [0], ys = [0];
      if (upTo > 0) cells.forEach(c => { if (ringOf(c) <= upTo) { xs.push((c.q + c.r / 2) * sx); ys.push(c.r * sy); } });
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const s = upTo > 0 ? Math.min(1, box.clientWidth / (x1 - x0 + cw), box.clientHeight / (y1 - y0 + ch)) : 1;
      plane.style.transform = `scale(${s}) translate(${-(x0 + x1) / 2}px, ${-(y0 + y1) / 2}px)`;
    };
    const end = () => { pose(0); stage.classList.add('emptied'); then(); };
    if (!rings || reducedMotion()) { end(); return; }
    pose(rings);
    const step = Math.max(170, Math.min(420, 2000 / rings));
    let t = 1100;                                   // long enough to see who was there
    for (let k = rings; k >= 1; k--) {
      const n = k;
      later(() => {
        stage.querySelectorAll(`.ist-wk-hx[data-ring="${n}"]`).forEach(h => h.classList.add('gone'));
        Sfx.play('tick', n);
        if (n > 1) pose(n - 1);
      }, t);
      t += step;
    }
    later(end, t + 160);
  }

  // `start` is the first day of the month that has begun.
  function openingOf(start, last, colony, l) {
    const O = OPEN_COPY, y = start.getFullYear(), jan = start.getMonth() === 0;
    return {
      open: true, year: jan,
      kicker: jan ? O.yearKicker[l] : O.kicker[l](MONTHS[l][start.getMonth()], y),
      title: jan ? O.yearTitle[l](y) : O.title[l],
      cells: colony,
      html: `<p class="ui-label ui-quiet ist-wk-whose">${colony.length > 1 ? esc(O.colony[l](last, colony.length)) : '&nbsp;'}</p>
        ${colonyHTML(colony)}
        <div class="ist-wk-open">
          ${jan ? `<p class="ui-title">${esc(O.title[l])}</p>` : ''}
          ${O.body[l].map(s => `<p class="ui-body">${esc(s)}</p>`).join('')}
        </div>`,
      go: O.results[l](last),
    };
  }

  // { title, after, html } per scene; `after` is the headline once the
  // first place has landed.
  function scenesOf(w, kind, l) {
    const P = PERIOD_COPY[kind], C = COPY_ALL;
    const month = MONTHS[l][w.from.getMonth()];
    const row = (o, top) => ({ ...o, scoreText: fmtN(o.score, l), pct: top ? Math.max(4, Math.round(o.score / top * 100)) : 0 });
    const out = [];

    if (w.districts.length) {
      const [d1, d2] = w.districts, top = d1.score;
      const mk = (d, rank, extra) => row({ rank, name: d.name, score: d.score, mine: d.id === w.myNb,
        sub: d.id === w.myNb ? `${C.yours[l]} · ${C.playersN[l](d.players)}` : C.playersN[l](d.players), ...extra }, top);
      const rows = w.districts.slice(0, WEEK_TOP).map((d, i) => mk(d, rankOf(w.districts, i)));
      if (w.myDistrict && !w.districts.slice(0, WEEK_TOP).some(d => d.id === w.myNb)) {
        rows.push(mk(w.myDistrict, w.myDistrict.rank, { out: true }));
      }
      out.push({
        title: C.districts[l],
        after: d2 && d1.score === d2.score ? C.tie[l](d1.name, d2.name) : P.won[l](d1.name, month),
        html: ladderHTML(rows),
      });
    }

    if (w.players.length) {
      const [p1, p2] = w.players, top = p1.score;
      const rows = w.players.slice(0, WEEK_TOP).map((p, i) => row({
        rank: rankOf(w.players, i), name: p.uid === w.me ? C.you[l] : p.name, sub: p.nbName, score: p.score, mine: p.uid === w.me,
      }, top));
      if (w.mine && w.mine.score > 0 && !rows.some(r => r.mine)) {
        rows.push(row({ rank: w.mine.rank, name: C.you[l], sub: C.playersN[l](w.mine.of), score: w.mine.score, mine: true, out: true }, top));
      }
      out.push({
        title: C.players[l],
        after: p2 && p1.score === p2.score ? C.tie[l](p1.name, p2.name) : C.first[l](whoFrom(p1.name, p1.nbName, l)),
        html: ladderHTML(rows),
      });
    }

    const you = [];
    if (w.mine) you.push(C.youRank[l](w.mine.rank, w.mine.of, fmtN(w.mine.score, l)));
    else if (w.me) you.push(P.youNone[l](month));
    if (w.myDistrict) you.push(C.youNb[l](w.myDistrict.name, w.myDistrict.rank));
    if (w.best.length || you.length) {
      out.push({
        title: w.best.length ? C.games[l] : C.you[l],
        html: `<div class="ist-wk-games">${w.best.map(b => `
          <div class="ist-wk-tile"><div class="ist-wk-card ist-wk-game">
            <span class="ist-wk-g">${esc(up(GAME_NAMES[b.game] || b.game))}</span>
            <span class="ist-wk-gn">${esc(whoFrom(b.name, b.nbName, l))}</span>
            <span class="ist-wk-gs"><span data-count="${b.score}">${fmtN(b.score, l)}</span> ${esc(C.points[l])}</span>
          </div></div>`).join('')}</div>
          ${you.length ? `<div class="ist-wk-you"><p class="ui-label">${esc(C.you[l])}</p>
            ${you.map(t => `<p class="ist-wk-you-t">${esc(t)}</p>`).join('')}</div>` : ''}`,
      });
    }
    return out;
  }

  function reducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // One card's whole move is game-feel.js's climbCard: the games end with
  // the same one, and it sounds the same.
  const CLIMB_MS = 1150, CLIMB_LAST_MS = 1900, CLIMB_STEP = 0.66;
  const RUSH_MS = 950, RUSH_CARD_MS = 380, RUSH_LAST_MS = 480;

  // Puts the scenes up one after another; resolves nothing, calls `done`
  // when the reader has left the last one.
  function playScenes(w, kind, l, done) {
    const scenes = w.districts.length ? scenesOf(w, kind, l) : [];
    if (w.opening) scenes.unshift(openingOf(w.start, MONTHS[l][w.from.getMonth()], w.colony, l));
    const lastGo = w.opening && w.start.getMonth() === 0 ? OPEN_COPY.goYear[l] : PERIOD_COPY[kind].go[l];
    let root = document.getElementById(ROOT_ID);
    if (!root) root = buildRoot();
    root.classList.add('ist-edn-week');
    root.setAttribute('lang', l);
    const range = kind === 'month' ? `${MONTHS[l][w.from.getMonth()]} ${w.from.getFullYear()}` : rangeLabel(w.from, w.to, l);
    root.innerHTML = `<div class="ist-wk" role="dialog" aria-modal="true">
        <p class="ui-label ist-wk-k"></p>
        <h1 class="ist-wk-h" aria-live="polite"></h1>
        <div class="ist-wk-scene"></div>
        <button type="button" class="ui-btn ui-block ist-wk-go"></button>
        <button type="button" class="ui-link ist-wk-quit">${esc(OPEN_COPY.close[l])}</button>
      </div>`;
    const page = root.firstElementChild;
    const head = page.querySelector('.ist-wk-h');
    const stage = page.querySelector('.ist-wk-scene');
    const go = page.querySelector('.ist-wk-go');
    const quit = page.querySelector('.ist-wk-quit');
    const kicker = page.querySelector('.ist-wk-k');
    let at = -1, timers = [], moves = [], pending = null, hurry = null, born = 0;

    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    function headline(text) {
      head.textContent = text;
      if (!reducedMotion() && head.animate) {
        head.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
      }
    }
    // Everybody in their place, whether they got there or were seated.
    function settle() {
      if (!pending) return;
      const s = pending;
      pending = null; hurry = null;
      timers.forEach(clearTimeout); timers = [];
      moves.forEach(m => m.finish()); moves = [];
      stage.querySelectorAll('.ist-wk-card').forEach(c => c.classList.add('in'));
      stage.classList.add('done');
      root.classList.remove('climbing');
      born = Date.now();
      if (s.after) headline(s.after);
      go.textContent = at === scenes.length - 1 ? lastGo : s.go || COPY_ALL.next[l];
    }
    function scene(i) {
      at = i;
      timers.forEach(clearTimeout); timers = [];
      stage.classList.remove('emptied');
      pending = scenes[i];
      born = Date.now();
      moves = []; hurry = null;
      stage.classList.remove('done');
      stage.innerHTML = scenes[i].html;
      page.scrollTop = 0;
      kicker.textContent = scenes[i].kicker || `${PERIOD_COPY[kind].kicker[l]()} · ${range}`;
      // On the last one the button itself is the way out.
      quit.classList.toggle('off', i === scenes.length - 1);
      headline(scenes[i].title);
      go.textContent = COPY_ALL.skip[l];
      // Last in the list first: the reader's own far row, then 5th to 1st.
      // The games' tiles are not a ranking; they come in the order they
      // are read.
      const cards = Array.from(stage.querySelectorAll('.ist-wk-card'));
      if (stage.querySelector('.ist-wk-ladder')) cards.reverse();
      if (reducedMotion() || !cards.length || !cards[0].animate) {
        settle();
        if (scenes[i].open) runColony(stage, scenes[i].cells, later, () => { if (scenes[i].year) Fx.confetti(); });
        return;
      }
      root.classList.add('climbing');
      const ranked = !!stage.querySelector('.ist-wk-ladder');
      const climb = (n, ms) => moves.push(climbCard(cards[n], ms, v => fmtN(v, l), () => {
        if (!ranked || n < cards.length - 1) { Sfx.play('tick', 2 * n); buzz('pick'); return; }
        Sfx.play('win'); buzz('win'); Fx.confetti();   // the first place
      }));
      let t = 420, end = t;
      cards.forEach((c, n) => {
        const ms = ranked && n === cards.length - 1 ? CLIMB_LAST_MS : CLIMB_MS;
        later(() => climb(n, ms), t);
        end = t + ms;
        t += CLIMB_MS * CLIMB_STEP;
      });
      later(settle, end + 60);
      // Pressed on: whoever is on the way hurries home and the rest follow
      // at a run, the winner still last, all of it inside RUSH_MS.
      hurry = () => {
        hurry = null;
        timers.forEach(clearTimeout); timers = [];
        moves.forEach(m => m.rush(RUSH_CARD_MS));
        const from = moves.length, left = cards.length - from;
        const gap = left > 1 ? Math.min(150, (RUSH_MS - RUSH_LAST_MS) / (left - 1)) : 0;
        for (let n = from; n < cards.length; n++) {
          later(() => climb(n, n === cards.length - 1 ? RUSH_LAST_MS : RUSH_CARD_MS), (n - from) * gap);
        }
        later(settle, Math.max(RUSH_CARD_MS, left ? (left - 1) * gap + RUSH_LAST_MS : 0) + 60);
      };
    }
    function close() {
      timers.forEach(clearTimeout); timers = []; pending = null;
      root.classList.remove('show', 'ist-edn-week', 'climbing');
      root.removeAttribute('lang');
      document.body.classList.remove('ist-edn-locked');
      root.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      // The edition notice reuses this root with its own two lines.
      root.innerHTML = '<div class="ist-edn-msg"></div><div class="ist-edn-hint"></div>';
      done();
    }
    // A press hurries whoever is still climbing; the next one moves on. The
    // moment a scene comes up it takes none, so a double press does not
    // skip what it has just opened.
    function press() {
      if (Date.now() - born < 350) return;
      if (pending) {
        // Already running: nothing left to skip.
        if (hurry) hurry();
        return;
      }
      if (at + 1 < scenes.length) scene(at + 1); else close();
    }
    function onClick(e) {
      if (e.target.closest('.ist-wk-quit')) { close(); return; }
      // The opening is there to be read: only its button moves on.
      if (scenes[at].open && !e.target.closest('.ist-wk-go')) return;
      press();
    }
    function onKey(e) {
      if (e.repeat) return;
      if (e.key === 'Escape') close();
      else if ((e.key === 'Enter' || e.key === ' ') && e.target !== go && e.target !== quit) press();
    }
    root.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.body.classList.add('ist-edn-locked');
    root.classList.add('show');
    scene(0);
  }

  // The reader's own row: when they joined, and what they look like.
  // null when it cannot be read.
  async function ownRow(sb) {
    const { data } = await sb.auth.getSession();
    const me = data?.session?.user?.id;
    if (!me) return null;
    const { data: row, error } = await sb.from('profiles')
      .select('joined_at, avatar_url, avatar_hair, avatar_hat, avatar_accessory, avatar_shirt').eq('id', me).maybeSingle();
    return error ? null : row;
  }
  // Who stood round the reader as the month ended (hive_last_month,
  // db/hive_month_reset.sql). A preview has no such month yet and takes the
  // petek as it stands. Anything that fails is a colony of one: the scene
  // still says what it has to.
  async function lastColony(sb, self, preview) {
    let cells = [];
    try {
      const { data, error } = await sb.rpc(preview ? 'hive_map' : 'hive_last_month');
      if (!error && Array.isArray(data)) cells = data.filter(c => c.q || c.r);
    } catch (e) { /* ignore */ }
    return [{ ...(self || {}), q: 0, r: 0 }, ...cells];
  }

  // Shows the week (or month) that ended, if this browser has not been
  // told about it yet. Resolves true if it showed. One nobody played is
  // marked said and shows nothing; a fetch that failed is NOT marked, so
  // the next launch asks again. `force` shows it whatever has been said
  // and records nothing (project.html?sonuclar=hafta / =ay); `newYear`
  // with it shows the month as the coming 1 January will. `still` is asked
  // again once everything has been fetched: a reader who has gone into
  // something meanwhile is left alone, and it is not marked.
  // It is owed for the whole of its week or month, whichever day the
  // reader first comes in.
  async function showPeriod(kind, opts) {
    const sb = opts && opts.sb, force = !!(opts && opts.force);
    if (!sb || !global.IstScoreboard || !global.IstDate) return false;
    let now = global.IstDate.now();
    if (opts.newYear) now = new Date(now.getFullYear() + 1, 0, 1);
    const start = kind === 'month' ? new Date(now.getFullYear(), now.getMonth(), 1) : global.IstScoreboard.weekCutoff();
    const from = kind === 'month' ? new Date(start.getFullYear(), start.getMonth() - 1, 1)
      : new Date(start.getFullYear(), start.getMonth(), start.getDate() - 7);
    const to = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1);
    const seenKey = kind === 'month' ? MONTH_SEEN_KEY : WEEK_SEEN_KEY;
    const id = isoOf(start);
    const mark = () => { if (!force) try { localStorage.setItem(seenKey, id); } catch (e) { /* ignore */ } };
    let seen = null;
    try { seen = localStorage.getItem(seenKey); } catch (e) { /* ignore */ }
    if (seen === id && !force) return false;
    const opening = kind === 'month' && (force || id >= FIRST_RESET);
    // Before there was a reset to tell, a month well under way is old news
    // to a browser that has never been told about one.
    if (kind === 'month' && !opening && !seen && now.getDate() > 7) { mark(); return false; }
    let w, colony = [];
    try {
      if (kind === 'month') {
        const self = await ownRow(sb);
        if (!self && !force) return false;
        // Joined after this month had begun: nothing of theirs was cleared
        // and last month was not theirs.
        if (!force && self.joined_at && global.IstDate.now(new Date(self.joined_at)) >= start) { mark(); return false; }
        if (opening) colony = await lastColony(sb, self, force);
      }
      w = await results(sb, from, to);
    } catch (err) { console.warn('results: could not read the last ' + kind, err); return false; }
    if (!w || !w.districts.length) {
      if (!opening) { mark(); return false; }
      w = { districts: [] };                    // nobody played; the reset is still news
    }
    if (!force && opts.still && !opts.still()) return false;
    // Something else took the screen while we were fetching.
    if (document.getElementById(ROOT_ID)?.classList.contains('show')) return false;
    playScenes({ ...w, from, to, start, opening, colony }, kind, lang(), mark);
    return true;
  }
  const showWeek = (opts) => showPeriod('week', opts);
  const showMonth = (opts) => showPeriod('month', opts);

  global.IstEditionNotice = { show, showWeek, showMonth };
})(window);
