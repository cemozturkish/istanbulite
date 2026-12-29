// ── ÖBÜR OYUNA GEÇ: the door from one of tonight's games to the next ──
//
// A member stuck on one game is better off playing another for a while
// and coming back fresh than staring at the same board: guessing
// yesterday's news in Güncel is often exactly what unsticks a Sözcel
// word, and the other way round. So every game page, when it stands
// inside the app, carries one small tile on its top line, beside the back
// arrow, naming the other game tonight's lineup has ("⇄ GÜNCEL"). Pressing
// it asks project.html to swap games in place. Nothing is lost: every game
// saves its board as it is played, so coming back finds it where it was.
//
// And at the moment a member is most likely stuck, the page says so once
// a night (IstGameSwitch.nudge, called by the page itself -- Sözcel after
// a third wrong guess, Çengel after a second wrong check, Güncel after a
// second lost life): a card under the tile, "Tıkandın mı? Biraz Güncel
// oyna, sonra dön. Tahtan burada bekliyor."
//
// The list of other games is project.html's (it knows tonight's lineup,
// which games the admin switched off, and which the reader has finished):
// the page asks with {type: 'ist-other-games', game} and gets back
// {type: 'ist-other-games-list', games: [{key, title, done}]}, the
// unfinished ones first. Pressing the tile posts
// {type: 'ist-switch-game', from, to}. Opened outside the app -- or on a
// night with no other game -- there is no answer and no tile.
//
// Loaded as <script src="game-switch.js?v=1" data-game="sozcel" defer>.
(function () {
  if (window.self === window.top) return;
  const script = document.currentScript;
  const ME = script && script.dataset.game;
  if (!ME) return;
  // The Sözcü's word screen is a form, not the game.
  if (/[?&]sozcu=1/.test(location.search)) return;

  const en = () => !!(window.I18N && I18N.lang === 'more_english');
  let others = [];
  let tile = null;
  let card = null;
  let cardTimer = 0;

  const ICON = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">' +
    '<path d="M3 7h12M11 3l4 4-4 4M17 13H5M9 9l-4 4 4 4" fill="none" stroke="currentColor" ' +
    'stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter"/></svg>';

  function css() {
    if (document.getElementById('ist-gswitch-css')) return;
    const st = document.createElement('style');
    st.id = 'ist-gswitch-css';
    st.textContent = `
      .ist-gswitch {
        position: fixed;
        z-index: 1500;
        top: var(--gsw-top, 10px);
        left: var(--gsw-left, calc(var(--screen-inset, 18px) + 40px));
        height: 32px;
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 0 10px 0 8px;
        background: var(--lit-hi, var(--paper, #fff));
        color: var(--ink, #111);
        border: 2px solid var(--ink, #111);
        box-shadow: 0 3px 0 var(--ink, #111);
        font: 800 0.66rem/1 var(--font-ui, sans-serif);
        letter-spacing: 0.12em;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        transition: transform 0.08s ease, box-shadow 0.08s ease;
        animation: ist-gsw-in 0.45s cubic-bezier(0.3, 1.4, 0.5, 1) both 0.2s;
      }
      .ist-gswitch svg { width: 15px; height: 15px; flex: none; }
      .ist-gswitch:active { transform: translateY(3px); box-shadow: 0 0 0 var(--ink, #111); }
      .ist-gswitch.ist-gsw-done { color: var(--muted, #777); }
      .ist-gswitch.ist-gsw-nudge {
        background: var(--ink-red, #B93631);
        color: #fff;
        animation: ist-gsw-pulse 1.1s ease-in-out 3;
      }
      @keyframes ist-gsw-in {
        from { opacity: 0; transform: translateY(-8px) scale(0.8); }
        to   { opacity: 1; transform: none; }
      }
      @keyframes ist-gsw-pulse {
        0%, 100% { transform: none; }
        50% { transform: translateY(-2px) scale(1.08); }
      }
      .ist-gsw-card {
        position: fixed;
        z-index: 1501;
        top: calc(var(--gsw-top, 10px) + 44px);
        left: max(8px, calc(var(--gsw-left, 58px) - 50px));
        width: min(270px, calc(100vw - 2 * var(--screen-inset, 18px)));
        box-sizing: border-box;
        padding: 11px 12px 12px;
        background: var(--lit, var(--paper-card, #fff));
        color: var(--ink, #111);
        border: 2px solid var(--ink, #111);
        border-bottom-width: 5px;
        font-family: var(--font-ui, sans-serif);
        text-align: left;
        cursor: pointer;
        transform-origin: 70px -10px;
        animation: ist-gsw-card 0.45s cubic-bezier(0.3, 1.3, 0.5, 1) both;
      }
      .ist-gsw-card.ist-gsw-out { animation: ist-gsw-card-out 0.22s ease-in both; }
      .ist-gsw-card::before {
        content: '';
        position: absolute;
        top: -9px;
        left: 58px;
        width: 12px;
        height: 12px;
        background: inherit;
        border-left: 2px solid var(--ink, #111);
        border-top: 2px solid var(--ink, #111);
        transform: rotate(45deg);
      }
      .ist-gsw-k {
        font: 800 0.62rem/1 var(--font-ui, sans-serif);
        letter-spacing: 0.14em;
        color: var(--ink-red, #B93631);
        margin-bottom: 6px;
      }
      .ist-gsw-t { font-size: 0.86rem; line-height: 1.35; }
      .ist-gsw-go {
        display: inline-block;
        margin-top: 9px;
        font: 800 0.66rem/1 var(--font-ui, sans-serif);
        letter-spacing: 0.14em;
        color: var(--ink, #111);
        border-bottom: 2px solid var(--ink-red, #B93631);
        padding-bottom: 2px;
      }
      .ist-gsw-x {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 26px;
        height: 26px;
        border: 0;
        background: none;
        color: var(--muted, #777);
        font: 700 16px/1 var(--font-ui, sans-serif);
        cursor: pointer;
      }
      @keyframes ist-gsw-card {
        from { opacity: 0; transform: translateY(-6px) scale(0.85); }
        to   { opacity: 1; transform: none; }
      }
      @keyframes ist-gsw-card-out {
        to { opacity: 0; transform: translateY(-6px) scale(0.92); }
      }
      @media (prefers-reduced-motion: reduce) {
        .ist-gswitch, .ist-gsw-card, .ist-gsw-card.ist-gsw-out { animation: none !important; }
      }
    `;
    document.head.appendChild(st);
  }

  // Uppercased here, never by CSS: the document is lang="tr", and an
  // uppercased English word would print "İ".
  function up(s) { return String(s || '').toLocaleUpperCase(en() ? 'en' : 'tr-TR'); }
  // Every game's name ends in -el, so the dative is always 'e.
  function dative(title) { return title + "'e"; }

  function target() { return others[0] || null; }

  function render() {
    const g = target();
    if (!g) { if (tile) tile.remove(); tile = null; document.documentElement.classList.remove('ist-has-gswitch'); return; }
    css();
    if (!tile) {
      tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'ist-gswitch';
      tile.addEventListener('click', (e) => { e.stopPropagation(); go(); });
      document.body.appendChild(tile);
    }
    tile.setAttribute('lang', en() ? 'en' : 'tr');
    tile.innerHTML = ICON + '<span>' + up(g.title) + '</span>';
    tile.classList.toggle('ist-gsw-done', !!g.done);
    const label = en() ? 'Switch to ' + g.title : dative(g.title) + ' geç';
    tile.setAttribute('aria-label', label);
    tile.title = label;
    document.documentElement.classList.add('ist-has-gswitch');
    place();
  }

  // On the back arrow's own line, just after it: every page puts that
  // arrow somewhere slightly different, so it is measured, not assumed.
  function place() {
    if (!tile) return;
    const back = document.querySelector('.game-back-btn');
    const r = back && back.getBoundingClientRect();
    const root = document.documentElement.style;
    if (r && r.width) {
      root.setProperty('--gsw-top', Math.max(4, Math.round(r.top + r.height / 2 - 16)) + 'px');
      root.setProperty('--gsw-left', Math.round(r.right + 8) + 'px');
    }
    // Where the tile ends, for a page that keeps its top line's first
    // words clear of it (Güncel's question, see guncel.html).
    requestAnimationFrame(() => {
      if (!tile) return;
      root.setProperty('--gsw-end', Math.round(tile.getBoundingClientRect().right) + 'px');
    });
  }
  window.addEventListener('resize', place);
  window.addEventListener('load', place);

  function go() {
    const g = target();
    if (!g) return;
    hideCard(true);
    try { parent.postMessage({ type: 'ist-switch-game', from: ME, to: g.key }, '*'); } catch (_) {}
  }

  function hideCard(now) {
    clearTimeout(cardTimer);
    if (tile) tile.classList.remove('ist-gsw-nudge');
    if (!card) return;
    const c = card;
    card = null;
    if (now) { c.remove(); return; }
    c.classList.add('ist-gsw-out');
    setTimeout(() => c.remove(), 230);
  }

  function nightKey() {
    try { if (window.IstDate && IstDate.gameNightSeed) return IstDate.gameNightSeed(); } catch (_) {}
    return new Date().toISOString().slice(0, 10);
  }

  // Said once a night per game: a reader told twice is being nagged.
  function nudge() {
    const g = target();
    if (!g || !tile || card) return false;
    const key = 'ist_gswitch_nudge_' + ME + '_' + nightKey();
    try { if (localStorage.getItem(key)) return false; localStorage.setItem(key, '1'); } catch (_) {}
    const E = en();
    card = document.createElement('div');
    card.className = 'ist-gsw-card';
    card.setAttribute('role', 'status');
    card.setAttribute('lang', E ? 'en' : 'tr');
    card.innerHTML =
      '<button type="button" class="ist-gsw-x" aria-label="' + (E ? 'Close' : 'Kapat') + '">×</button>' +
      '<div class="ist-gsw-k">' + (E ? 'STUCK?' : 'TIKANDIN MI?') + '</div>' +
      '<div class="ist-gsw-t"></div>' +
      '<span class="ist-gsw-go">' + up(E ? 'Play ' + g.title : dative(g.title) + ' geç') + ' ›</span>';
    const say = E
      ? 'Play a little ' + g.title + ' and come back fresh. Your board will be right here.'
      : 'Biraz ' + g.title + ' oyna, sonra taze bir kafayla dön. Tahtan burada seni bekliyor.';
    const text = card.querySelector('.ist-gsw-t');
    text.style.whiteSpace = 'pre-line';
    text.textContent = window.I18N && I18N.lines ? I18N.lines(say) : say;
    card.querySelector('.ist-gsw-x').addEventListener('click', (e) => { e.stopPropagation(); hideCard(); });
    card.addEventListener('click', (e) => { e.stopPropagation(); go(); });
    document.body.appendChild(card);
    tile.classList.add('ist-gsw-nudge');
    cardTimer = setTimeout(() => hideCard(), 12000);
    return true;
  }

  window.addEventListener('message', (e) => {
    if (e.source !== parent || !e.data || e.data.type !== 'ist-other-games-list') return;
    others = (e.data.games || []).filter(g => g && g.key && g.key !== ME && g.title);
    render();
  });

  function ask() {
    try { parent.postMessage({ type: 'ist-other-games', game: ME }, '*'); } catch (_) {}
  }
  ask();
  // A language flip re-labels it.
  if (window.I18N && typeof I18N.onChange === 'function') {
    try { I18N.onChange(render); } catch (_) {}
  }

  window.IstGameSwitch = {
    nudge,
    // A game that has just been finished re-asks, so the tile can say
    // whether the next one is still to play.
    refresh: ask,
  };
})();
