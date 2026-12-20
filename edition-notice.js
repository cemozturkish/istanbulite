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

  // ── The week notice ──
  // The first time a member opens the app in a new İstanbul week (Monday
  // 00:00, the same week IstScoreboard.weekCutoff() starts the board on),
  // the week that just ended is laid out as one page of the paper: the
  // district that won it, the districts' table, the week's players, who
  // was best at each game, and where the reader themself finished. One
  // button (or a tap anywhere outside the page's own scroll) lets them in.
  //
  // Numbers are the board's own (IstScoreboard.totals over last Monday to
  // Sunday, one game at a time so each game's best can be named): every
  // game's points per member, first-solver and Sözcü bonuses included; a
  // district's score is the sum of its members', the way the Instagram
  // scoreboard post adds them up. The admin's points count for their
  // district but they are never named as a player (offPlayers). Nothing
  // new is stored: what has been said is kept per browser, keyed by week.
  const WEEK_SEEN_KEY = 'istanbulite_week_seen';
  const WEEK_TOP = 5;
  const GAME_NAMES = { sozcel: 'Sözcel', tumcel: 'Tümcel', bulmaca: 'Çengel', guncel: 'Güncel' };
  const MONTHS = {
    tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  };

  const WEEK_COPY = {
    kicker:   { tr: 'Yeni hafta', en: 'A new week' },
    won:      { tr: (d) => `Geçen haftayı ${d} kazandı.`, en: (d) => `${d} won last week.` },
    tie:      { tr: (a, b) => `${a} ile ${b} berabere bitirdi.`, en: (a, b) => `${a} and ${b} finished level.` },
    winnerK:  { tr: 'Haftanın ilçesi', en: 'District of the week' },
    points:   { tr: 'puan', en: 'points' },
    playersN: { tr: (n) => `${n} oyuncu`, en: (n) => `${n} player${n === 1 ? '' : 's'}` },
    districts:{ tr: 'İlçeler', en: 'Districts' },
    players:  { tr: 'Oyuncular', en: 'Players' },
    games:    { tr: 'Oyunların en iyileri', en: 'Best at each game' },
    you:      { tr: 'Sen', en: 'You' },
    youRank:  { tr: (r, n, s) => `${n} oyuncu arasında ${r}. oldun, ${s} puanla.`,
                en: (r, n, s) => `You finished ${r} of ${n}, with ${s} points.` },
    youNb:    { tr: (d, r) => `${d} ${r}. sırada bitirdi.`, en: (d, r) => `${d} finished ${r}.` },
    youNone:  { tr: 'Geçen hafta oynamadın. Bu hafta senin olabilir.',
                en: 'You did not play last week. This one could be yours.' },
    total:    { tr: (n, p) => `${n} oyuncu · ${p} puan`, en: (n, p) => `${n} players · ${p} points` },
    go:       { tr: 'Yeni haftaya başla', en: 'Start the new week' },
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

  // Last week laid out, or null when nobody played it.
  async function lastWeek(sb) {
    const SB = global.IstScoreboard;
    const cutoff = SB.weekCutoff();                       // this Monday
    const dates = [];
    for (let i = 7; i >= 1; i--) {
      dates.push(isoOf(new Date(cutoff.getFullYear(), cutoff.getMonth(), cutoff.getDate() - i)));
    }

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

    const from = new Date(cutoff.getFullYear(), cutoff.getMonth(), cutoff.getDate() - 7);
    const to = new Date(cutoff.getFullYear(), cutoff.getMonth(), cutoff.getDate() - 1);
    return {
      from, to, districts, players, best, me, mine, myNb, myDistrict,
      count: scores.size,
      total: [...scores.values()].reduce((s, v) => s + v.score, 0),
    };
  }

  // ── The page ──
  function weekHTML(w, l) {
    const C = WEEK_COPY;
    const [d1, d2] = w.districts;
    const tie = d1 && d2 && d1.score === d2.score;
    const head = !d1 ? '' : tie ? C.tie[l](d1.name, d2.name) : C.won[l](d1.name);
    const top = w.districts[0] ? w.districts[0].score : 0;
    let step = 0;
    const st = () => `style="--i:${step++}"`;

    let h = `<div class="ist-wk-in" ${st()}>
      <p class="ui-label">${esc(up(C.kicker[l]))} · ${esc(up(rangeLabel(w.from, w.to, l)))}</p>
      ${head ? `<h1 class="ist-wk-h">${esc(head)}</h1>` : ''}
    </div>`;

    if (d1) {
      h += `<div class="ist-wk-win ist-wk-in" ${st()}>
        <span class="ist-wk-win-k">${esc(up(C.winnerK[l]))}</span>
        <span class="ist-wk-win-n">${esc(up(tie ? `${d1.name} · ${d2.name}` : d1.name))}</span>
        <span class="ist-wk-win-s"><b data-count="${d1.score}">${fmtN(d1.score, l)}</b> ${esc(C.points[l])} · ${esc(C.playersN[l](d1.players))}</span>
      </div>`;
    }

    if (w.districts.length) {
      const rows = w.districts.slice(0, WEEK_TOP);
      const mineOut = w.myDistrict && !rows.some(d => d.id === w.myDistrict.id);
      const row = (d, rank) => {
        const pct = top ? Math.max(4, Math.round(d.score / top * 100)) : 0;
        const mine = d.id === w.myNb;
        return `<li class="ist-wk-row${rank === 1 ? ' first' : ''}${mine ? ' mine' : ''}">
          <span class="ist-wk-r">${rank}</span>
          <span class="ist-wk-n">${esc(d.name)}</span>
          <span class="ist-wk-s" data-count="${d.score}">${fmtN(d.score, l)}</span>
          <span class="ist-wk-bar"><i style="--w:${pct}%"></i></span>
        </li>`;
      };
      h += `<section class="ist-wk-sec ist-wk-in" ${st()}>
        <p class="ui-label">${esc(up(C.districts[l]))}</p>
        <ol class="ist-wk-list">${rows.map((d, i) => row(d, rankOf(w.districts, i))).join('')}
          ${mineOut ? `<li class="ist-wk-gap">…</li>${row(w.myDistrict, w.myDistrict.rank)}` : ''}</ol>
      </section>`;
    }

    if (w.players.length) {
      const rows = w.players.slice(0, WEEK_TOP);
      h += `<section class="ist-wk-sec ist-wk-in" ${st()}>
        <p class="ui-label">${esc(up(C.players[l]))}</p>
        <ol class="ist-wk-list">${rows.map((p, i) => {
          const rank = rankOf(w.players, i);
          return `<li class="ist-wk-row ist-wk-prow${rank === 1 ? ' first' : ''}${p.uid === w.me ? ' mine' : ''}">
            <span class="ist-wk-r">${rank}</span>
            <span class="ist-wk-n">${esc(whoFrom(p.name, p.nbName, l))}</span>
            <span class="ist-wk-s" data-count="${p.score}">${fmtN(p.score, l)}</span>
          </li>`;
        }).join('')}</ol>
      </section>`;
    }

    if (w.best.length) {
      h += `<section class="ist-wk-sec ist-wk-in" ${st()}>
        <p class="ui-label">${esc(up(C.games[l]))}</p>
        <div class="ist-wk-games">${w.best.map(b => `
          <div class="ist-wk-game">
            <span class="ist-wk-g">${esc(up(GAME_NAMES[b.game] || b.game))}</span>
            <span class="ist-wk-gn">${esc(whoFrom(b.name, b.nbName, l))}</span>
            <span class="ist-wk-gs">${fmtN(b.score, l)} ${esc(C.points[l])}</span>
          </div>`).join('')}</div>
      </section>`;
    }

    const youLines = [];
    if (w.mine) youLines.push(C.youRank[l](w.mine.rank, w.mine.of, fmtN(w.mine.score, l)));
    else if (w.me) youLines.push(C.youNone[l]);
    if (w.myDistrict) youLines.push(C.youNb[l](w.myDistrict.name, w.myDistrict.rank));
    if (youLines.length) {
      h += `<section class="ist-wk-you ist-wk-in" ${st()}>
        <p class="ui-label">${esc(up(C.you[l]))}</p>
        ${youLines.map(t => `<p class="ist-wk-you-t">${esc(t)}</p>`).join('')}
      </section>`;
    }

    h += `<div class="ist-wk-foot ist-wk-in" ${st()}>
      <p class="ui-label ui-quiet">${esc(up(C.total[l](fmtN(w.count, l), fmtN(w.total, l))))}</p>
      <button type="button" class="ui-btn ui-block ist-wk-go">${esc(C.go[l])}</button>
    </div>`;
    return h;
  }

  function reducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Numbers count up from zero as their section comes in.
  function countUp(root, l) {
    if (reducedMotion()) return;
    root.querySelectorAll('[data-count]').forEach(el => {
      const to = Number(el.dataset.count) || 0;
      const sec = el.closest('.ist-wk-in');
      const delay = 140 + (Number(sec?.style.getPropertyValue('--i')) || 0) * 110;
      const dur = 900;
      el.textContent = fmtN(0, l);
      setTimeout(() => {
        const t0 = performance.now();
        (function tick(now) {
          const k = Math.min(1, (now - t0) / dur);
          el.textContent = fmtN(Math.round(to * (1 - Math.pow(1 - k, 3))), l);
          if (k < 1) requestAnimationFrame(tick);
        })(t0);
      }, delay);
    });
  }

  // Shows last week if this browser has not been told about this week yet.
  // Resolves true if it showed. A week nobody played is marked said and
  // shows nothing; a fetch that failed is NOT marked, so the next launch
  // asks again.
  async function showWeek(opts) {
    const sb = opts && opts.sb;
    if (!sb || !global.IstScoreboard || !global.IstDate) return false;
    const week = isoOf(global.IstScoreboard.weekCutoff());
    let seen = null;
    try { seen = localStorage.getItem(WEEK_SEEN_KEY); } catch (e) { /* ignore */ }
    if (seen === week) return false;
    let w;
    try { w = await lastWeek(sb); }
    catch (err) { console.warn('week notice: could not read last week', err); return false; }
    const markWeek = () => { try { localStorage.setItem(WEEK_SEEN_KEY, week); } catch (e) { /* ignore */ } };
    if (!w || !w.districts.length) { markWeek(); return false; }
    // Something else took the screen while we were fetching.
    if (document.getElementById(ROOT_ID)?.classList.contains('show')) return false;

    const l = lang();
    let root = document.getElementById(ROOT_ID);
    if (!root) root = buildRoot();
    root.classList.add('ist-edn-week');
    root.setAttribute('lang', l);
    root.innerHTML = `<div class="ist-wk" role="dialog" aria-modal="true">${weekHTML(w, l)}</div>`;

    function dismiss(e) {
      // A press inside the page that is not the button is reading, not
      // leaving -- the page scrolls on a short screen.
      if (e && e.target.closest('.ist-wk') && !e.target.closest('.ist-wk-go')) return;
      markWeek();
      root.classList.remove('show', 'ist-edn-week', 'ist-wk-on');
      root.removeAttribute('lang');
      document.body.classList.remove('ist-edn-locked');
      root.removeEventListener('click', dismiss);
      document.removeEventListener('keydown', onKey);
      // The edition notice reuses this root with its own two lines.
      root.innerHTML = '<div class="ist-edn-msg"></div><div class="ist-edn-hint"></div>';
    }
    function onKey(e) { if (e.key === 'Escape' || e.key === 'Enter') dismiss(); }
    root.addEventListener('click', dismiss);
    document.addEventListener('keydown', onKey);
    document.body.classList.add('ist-edn-locked');
    root.classList.add('show');
    countUp(root, l);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ist-wk-on')));
    return true;
  }

  global.IstEditionNotice = { show, showWeek };
})(window);
