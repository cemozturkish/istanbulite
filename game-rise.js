// ══════════════════════════════════════════════════════════════
// game-rise.js — the end of every game, in two steps.
//
//   const gained = await IstRise.play({ sb, game, name, points, verdict });
//
// THE RISE: the score climbs up from under the screen the way the week's
// results do (climbCard, game-feel.js), and then the reader climbs the
// week's board, one place at a time, past everybody this score has just
// taken them over. Call it AFTER the game's row is written, once, as the
// game ends. The board is the week's own (IstScoreboard.totals); where the
// reader stood before is the same board without what this game brought them
// today, first-solver bonuses included, and that is the number it answers
// with (null when the board could not be read: the score stands alone
// then). A press seats everybody, the next one goes on; Escape goes on.
// It answers as it starts to leave, so what comes next is already under it.
//
//   IstRise.end({ sb, game, name, points, verdict, tab, answers(el), shown(el),
//                 cell(row) → { state, text, rows }, share });
//
// THE END SCREEN, for a game with none of its own (Tümcel, Çengel; Sözcel,
// Güncel and İkilem have theirs): the score, and two tabs under it, the
// reader's petek (petek-rings.js) and the answers. One screen, no scroll.
// Also what a finished board opens on. `share` is the text its Paylaş sends;
// without one there is no button. IstRise.share(text) is that send, for every
// game: the phone's share sheet, else the clipboard (answers true if copied).
//
// Needs scoreboard.js, ist-date.js, game-feel.js and ui.css; the end screen
// also stops.js and petek-rings.js/.css.
// ══════════════════════════════════════════════════════════════
(function (global) {
  const ROWS = 5, STEP_MS = 340;
  const en = () => !!(global.I18N && I18N.isEnglish && I18N.isEnglish());
  const L = (tr, e) => (en() ? e : tr);
  const esc = (s) => I18N.escapeHtml(s);

  function styles() {
    if (document.getElementById('ist-rise-css')) return;
    const st = document.createElement('style');
    st.id = 'ist-rise-css';
    st.textContent = `
      .gz { --paper: var(--lit-hi); --ink-red: var(--lit-red); --row: clamp(38px, 8.4vh, 54px); --gap: 7px;
        position: fixed; inset: 0; z-index: 1500; overflow: hidden; display: flex; justify-content: center;
        background: var(--paper); color: var(--ink); font-family: var(--font-ui); cursor: pointer;
        opacity: 0; transition: opacity 0.25s ease; }
      .gz.on { opacity: 1; }
      .gz-in { box-sizing: border-box; width: 100%; max-width: 430px; margin: auto; padding: 14px 18px; display: flex; flex-direction: column; gap: 14px; }
      .gz-card { visibility: hidden; position: relative; z-index: 2; box-sizing: border-box; padding: 14px 16px 12px;
        display: flex; align-items: flex-end; justify-content: space-between; gap: 12px;
        background: var(--ink); color: var(--paper); border: 2px solid var(--ink); border-bottom-width: 5px; }
      .gz-card.up, .gz-card.in { visibility: visible; }
      .gz-card.up { z-index: 6; will-change: transform; }
      .gz-card small { display: block; font-size: 0.66rem; font-weight: 800; letter-spacing: 0.14em; }
      .gz-v { font-size: clamp(1.15rem, 6vw, 1.6rem); font-weight: 900; line-height: 1.1; margin-top: 4px; }
      .gz-p { flex: none; font-size: clamp(2rem, 11vw, 2.8rem); font-weight: 900; line-height: 0.9; font-variant-numeric: tabular-nums; }
      .gz-p::before { content: '+'; }
      .gz-week { transition: opacity 0.3s ease; }
      .gz-week.off { opacity: 0; }
      .gz-say { min-height: 1.3em; margin: 3px 0 9px; font-size: 1.15rem; font-weight: 900; line-height: 1.25; }
      .gz-lad { position: relative; height: calc(var(--n) * (var(--row) + var(--gap)) - var(--gap)); }
      .gz-hole, .gz-row { position: absolute; left: 0; right: 0; top: 0; height: var(--row); box-sizing: border-box;
        transform: translateY(calc(var(--at) * (var(--row) + var(--gap)))); }
      .gz-hole { display: flex; align-items: center; padding-left: 12px; font-weight: 900; font-variant-numeric: tabular-nums;
        border: 2px dashed color-mix(in srgb, var(--ink) 26%, transparent); }
      .gz-row { left: 2.5em; display: flex; align-items: center; gap: 8px; padding: 0 12px;
        background: var(--paper); border: 2px solid var(--ink); border-bottom-width: 4px;
        transition: transform 0.3s cubic-bezier(0.3, 1.3, 0.5, 1), opacity 0.25s ease; }
      .gz-row.away { opacity: 0; pointer-events: none; }
      .gz-row b { flex: 1; min-width: 0; font-size: 0.95rem; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .gz-row small { font-weight: 500; font-size: 0.72rem; color: var(--muted); }
      .gz-row span { font-weight: 900; font-variant-numeric: tabular-nums; }
      .gz-row.me { z-index: 3; border-color: var(--ink-red); background: var(--ink-red); color: var(--paper); }
      .gz-row.me small { color: inherit; opacity: 0.85; }
      .ge { position: fixed; inset: 0; z-index: 150; box-sizing: border-box; padding: 56px 14px 14px;
        display: flex; justify-content: center; background: var(--frame-bg, var(--paper)); color: var(--ink); font-family: var(--font-ui); }
      .ge-in { width: 100%; max-width: 460px; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
      .ge-in > * { flex: none; }
      .ge .gz-card { visibility: visible; --paper: var(--lit-hi); }
      .ge-pane.ge-pane { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; gap: 6px; }
      .ge-pane[hidden] { display: none; }
      .ge-next { text-align: center; font-size: 0.72rem; color: var(--muted); }
      @media (max-height: 520px) { .ge { padding: 50px 14px 8px; } .ge-in { gap: 6px; } .ge .gz-card { padding: 8px 12px 6px; } }
      .gz-row.me.lift { box-shadow: 0 10px 22px rgba(0, 0, 0, 0.3); }
      @media (prefers-reduced-motion: reduce) { .gz, .gz-week, .gz-row { transition: none; } }`;
    document.head.appendChild(st);
  }

  // The days of this week so far, padded ISO, Monday first.
  function weekDays() {
    const d = IstScoreboard.weekCutoff(), out = [], today = IstDate.iso();
    for (let k = 0; k < 7; k++) {
      const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
      const iso = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
      if (iso > today) break;
      out.push(iso);
    }
    return out;
  }

  // { others: the rows on the page, before / after: the reader's place
  //   (0 first), from: the first place shown, n, gained, score }
  async function standing(o) {
    const days = weekDays();
    const { data: { session } } = await o.sb.auth.getSession();
    if (!session) return null;
    const uid = session.user.id;
    const [week, now, places] = await Promise.all([
      IstScoreboard.totals(o.sb, days),
      IstScoreboard.totals(o.sb, [IstDate.gameNight()], { game: o.game }),
      o.sb.from('neighborhoods').select('id, name_tr'),
    ]);
    const districts = new Map((places.data || []).map(p => [p.id, p.name_tr]));
    if (week.error || now.error || !week.scores.get(uid) || !now.scores.get(uid)) return null;
    const score = week.scores.get(uid).score, gained = now.scores.get(uid).score;
    const rest = [...week.scores].filter(([id]) => id !== uid).map(([id, v]) => ({ id, score: v.score, nb: v.neighborhood }))
      .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
    // A tie is a shared place: only a higher score stands above the reader.
    const above = (s) => rest.filter(r => r.score > s).length;
    const after = above(score), before = above(score - gained);
    const n = Math.min(ROWS, rest.length + 1);
    // One place above the reader where there is one, the rest below them.
    const from = Math.max(0, Math.min(after - 1, rest.length + 1 - n));
    const others = rest.slice(from, from + n).map((r, k) => ({ ...r, j: from + k }));
    const { data } = await o.sb.from('profiles').select('id, first_name, neighborhood').in('id', others.map(r => r.id).concat(uid));
    const who = new Map((data || []).map(p => [p.id, p]));
    const label = (id, nb) => {
      const p = who.get(id) || {};
      return { name: p.first_name || L('Üye', 'Member'), nb: districts.get(p.neighborhood || nb) || '' };
    };
    others.forEach(r => Object.assign(r, label(r.id, r.nb)));
    return { others, before, after, from, n, gained, score, me: label(uid) };
  }

  function sayAfter(s) {
    const up = s.before - s.after;
    if (s.after === 0) return up ? L('Haftanın birincisi oldun!', 'You are first this week!') : L('Haftanın birincisisin!', 'Still first this week!');
    if (up) return L(up + ' kişiyi geçtin, ' + (s.after + 1) + '. sıradasın.', 'Past ' + up + (up === 1 ? ' player' : ' players') + ', up to ' + (s.after + 1) + '.');
    return L('Bu hafta ' + (s.after + 1) + '. sıradasın.', 'You are number ' + (s.after + 1) + ' this week.');
  }

  async function play(o) {
    styles();
    // Not kept waiting for a slow line: the score alone, then.
    const s = await Promise.race([standing(o).catch(() => null), wait(4000).then(() => null)]);
    return new Promise(done => {
      const root = document.createElement('div');
      root.className = 'gz';
      root.lang = en() ? 'en' : 'tr';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      const row = (r, cls, at) => `<div class="gz-row ${cls}" style="--at:${at}"><b>${esc(r.name)}${r.nb ? ` <small lang="tr">${esc(r.nb)}</small>` : ''}</b><span>${r.score}</span></div>`;
      root.innerHTML = `<div class="gz-in">
          ${cardHTML(o, s ? s.gained : o.points, true)}
          ${s ? `<div class="gz-week off"><div class="ui-label">${L('HAFTANIN TABLOSU', 'THIS WEEK’S BOARD')}</div><p class="gz-say" aria-live="polite"></p>
            <div class="gz-lad" style="--n:${s.n}">${Array.from({ length: s.n }, (_, k) => `<div class="gz-hole" style="--at:${k}">${s.from + k + 1}</div>`).join('')}
            ${s.others.map(r => row(r, '', 0)).join('')}${row({ ...s.me, score: s.score - s.gained }, 'me', 0)}</div></div>` : ''}
          <button type="button" class="ui-btn ui-block">${L('ATLA', 'SKIP')}</button></div>`;
      document.body.appendChild(root);
      const q = (x) => root.querySelector(x);
      const card = q('.gz-card'), go = q('.ui-btn'), week = q('.gz-week'), me = q('.gz-row.me');
      const rows = [...root.querySelectorAll('.gz-row:not(.me)')];
      let settled = false, closed = false, climb = null;

      // Everybody's place while the reader stands at `at`.
      const seat = (at) => {
        rows.forEach((el, k) => {
          const j = s.others[k].j, p = (j < at ? j : j + 1) - s.from;
          el.style.setProperty('--at', p);
          el.classList.toggle('away', p < 0 || p >= s.n);
        });
        me.style.setProperty('--at', at - s.from);
        me.classList.toggle('away', at - s.from >= s.n);
      };
      function settle() {
        if (settled) return;
        settled = true;
        if (climb) climb.finish(); else { card.classList.add('in'); q('.gz-p').textContent = q('.gz-p').dataset.count; }
        go.textContent = L('DEVAM', 'CONTINUE');
        if (!s) return;
        week.classList.remove('off');
        seat(s.after);
        me.classList.remove('lift');
        me.querySelector('span').textContent = s.score;
        q('.gz-say').textContent = sayAfter(s);
      }
      function close() {
        if (closed) return;
        closed = settled = true;
        document.removeEventListener('keydown', key);
        root.classList.remove('on');
        done(s ? s.gained : null);
        setTimeout(() => root.remove(), 260);
      }
      const press = () => { if (settled) close(); else settle(); };
      const key = (e) => { if (e.key === 'Escape') close(); else if ((e.key === 'Enter' || e.key === ' ') && e.target !== go) press(); };
      root.addEventListener('click', () => { Sfx.play('tap'); press(); });
      document.addEventListener('keydown', key);

      if (s) seat(Math.min(s.before, s.from + s.n));
      requestAnimationFrame(() => root.classList.add('on'));
      if (REDUCED || !card.animate) { settle(); return; }

      (async () => {
        await wait(260);
        if (settled) return;
        await new Promise(r => { climb = climbCard(card, 1500, String, r); });
        climb = null;
        if (settled) return;
        Sfx.play('hit', 2); buzz('hit'); Fx.burst(centerOf(q('.gz-p')), 'small');
        if (!s) { settle(); return; }
        week.classList.remove('off');
        await wait(550);
        // From wherever they stood (just under the page, if it was further
        // down) up to their place, a note higher with each one passed.
        const start = Math.min(s.before, s.from + s.n), hops = start - s.after;
        const num = me.querySelector('span');
        me.classList.add('lift');
        for (let k = 1; k <= hops && !settled; k++) {
          seat(start - k);
          num.textContent = Math.round(s.score - s.gained + s.gained * k / hops);
          Sfx.play('tick', 2 * k); buzz('pick');
          await wait(STEP_MS);
        }
        if (settled) return;
        if (!hops) {
          me.animate([{ scale: 1 }, { scale: 1.05 }, { scale: 1 }], { duration: 320, easing: 'ease-out' });
          Sfx.play('tick', 4);
        }
        settle();
        if (s.after === 0) { Sfx.play('win'); buzz('win'); Fx.confetti(); }
        else if (hops) { Sfx.play('star', 1); buzz('hit'); Fx.burst(centerOf(me)); }
      })();
    });
  }

  const cardHTML = (o, pts, up) => `<div class="gz-card"><div><small>${esc(o.name.toLocaleUpperCase('tr-TR'))}</small><div class="gz-v">${esc(o.verdict)}</div></div>
            <div class="gz-p" data-count="${pts}">${up ? 0 : pts}</div></div>`;

  // Tonight's finished rows on the reader's petek, their own included.
  async function petek(o) {
    const { data: { session } } = await o.sb.auth.getSession();
    const { data: cells, error } = await o.sb.rpc('hive_map');
    if (!session || error) return null;
    const uid = session.user.id;
    const members = (cells || []).filter(c => c.member_id && c.member_id !== uid);
    let q = o.sb.from('game_results').select('user_id, attempts, won, guesses')
      .eq('game', o.game).eq('date', IstDate.gameNightSeed()).gte('attempts', 1);
    // A petek too big to be named in one address asks for the night whole.
    if (members.length < 100) q = q.in('user_id', members.map(m => m.member_id).concat(uid));
    const { data, error: e2 } = await q;
    if (e2) return null;
    const rows = new Map((data || []).map(r => [r.user_id, r]));
    const said = (id) => (rows.has(id) ? o.cell(rows.get(id)) : { state: 'none', text: '' });
    return members.map(m => ({ id: m.member_id, q: m.q || 0, r: m.r || 0, name: m.first_name || L('Anonim', 'Anonymous'), link: true, ...said(m.member_id) }))
      .concat({ ...said(uid), state: null, q: 0, r: 0, me: true, name: L('Sen', 'You') });
  }

  function end(o) {
    styles();
    const old = document.querySelector('.ge');
    if (old) old.remove();
    const root = document.createElement('section');
    root.className = 'ge';
    root.lang = en() ? 'en' : 'tr';
    root.innerHTML = `<div class="ge-in">${cardHTML(o, o.points)}
        <div class="ui-chips ui-fill" role="tablist">
          <button type="button" class="ui-chip" role="tab">${L('PETEĞİN', 'YOUR PETEK')}</button>
          <button type="button" class="ui-chip" role="tab">${esc(o.tab)}</button></div>
        <div class="ge-pane"></div><div class="ge-pane"></div>
        ${o.share ? `<button type="button" class="ui-btn ui-block ge-share">${L('PAYLAŞ', 'SHARE')}</button>` : ''}
        <div class="ge-next">${esc(IstDate.untilNextNight({ prefixTr: 'Yeni ' + o.name, prefixEn: 'New ' + o.name + ' in' }))}</div></div>`;
    document.body.appendChild(root);
    const tabs = [...root.querySelectorAll('.ui-chip')], panes = [...root.querySelectorAll('.ge-pane')];
    const send = root.querySelector('.ge-share');
    if (send) send.addEventListener('click', async () => {
      Sfx.play('tap');
      if (!await share(o.share)) return;
      send.textContent = L('KOPYALANDI!', 'COPIED!');
      setTimeout(() => { send.textContent = L('PAYLAŞ', 'SHARE'); }, 2000);
    });
    let view = null;
    const show = (n) => {
      tabs.forEach((b, k) => { b.classList.toggle('on', k === n); b.setAttribute('aria-selected', k === n); });
      panes.forEach((p, k) => { p.hidden = k !== n; });
      if (n) { if (o.shown) o.shown(panes[1]); } else if (view) view.enter();
    };
    tabs.forEach((b, k) => b.addEventListener('click', () => { Sfx.play('tap'); show(k); }));
    o.answers(panes[1]);
    show(0);
    petek(o).catch(() => null).then(cells => {
      // No petek to show: the answers are the whole of it.
      if (!cells) { tabs[0].hidden = true; show(1); return; }
      view = IstPetekRings.mount(panes[0], {
        cells, en: en(),
        onStop: (n) => Sfx.play('tick', n),
        caption: (near) => L('Oynayan ', 'Played ') + near.filter(c => c.state !== 'none').length + '/' + near.length + ' · ' +
          L('Bulan ', 'Solved it ') + near.filter(c => c.state === 'full').length,
      });
    });
  }

  async function share(text) {
    if (navigator.share) {
      try { await navigator.share({ text }); return false; }
      catch (e) { if (e && e.name === 'AbortError') return false; }
    }
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; }
  }

  // What tonight's game has brought the reader, bonuses included; null when
  // it cannot be read. For a finished board that is opened again.
  async function gained(o) {
    try {
      const { data: { session } } = await o.sb.auth.getSession();
      const t = await IstScoreboard.totals(o.sb, [IstDate.gameNight()], { game: o.game });
      return t.error || !session || !t.scores.get(session.user.id) ? null : t.scores.get(session.user.id).score;
    } catch (e) { return null; }
  }

  global.IstRise = { play, end, gained, share };
})(window);
