// Taking the app to a place in it, by the presses a member would make.
// Shared by the cards' simulation (sim.js) and the phones' (telefonlar.js).
// `win` answers the app's window, `run` which start this is: a new start
// abandons whatever the last one was still waiting for.
(function (global) {
  global.SimDrive = function (win, run) {
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  async function until(fn, ms) {
    const end = Date.now() + (ms || 10000), mine = run();
    while (Date.now() < end && mine === run()) { let v = null; try { v = fn(); } catch (e) { /* not yet */ } if (v) return v; await wait(60); }
    return null;
  }
  const q = (sel) => win().document.querySelector(sel);
  function tap(el) {
    const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, composed: true, pointerId: 1, isPrimary: true, pointerType: 'touch', button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    el.dispatchEvent(new (win()).PointerEvent('pointerdown', o)); el.dispatchEvent(new (win()).PointerEvent('pointerup', o));
    el.dispatchEvent(new (win()).MouseEvent('click', o));
  }
  const settled = () => wait(650);
  // A press while the screen is still arriving is swallowed, as it is for a
  // finger, so a game is pressed again until it is really up.
  async function openGame(game) {
    const up = () => q('.fb.fb-ingame') || q('#fb-game-overlay.open');
    for (let i = 0; i < 5 && !up(); i++) { tap(await until(() => q('#fb-home-games [data-game="' + game + '"]'))); await until(up, 1500); }
    if (!up()) throw new Error(game + ' did not open');
  }
  // A press can be lost while the page is still busy, so it is made again
  // until the form is up.
  const openForm = async (kind) => {
    for (let i = 0; i < 4; i++) {
      tap(await until(() => q('#fb-home-adds [data-add="' + kind + '"]')));
      for (let k = 0; k < 10; k++) { await wait(100); if (q('.fbl-fmscroll form, #fb-note-form, #fb-plan-form')) return; }
    }
  };
  const DRIVE = {
    city: async () => win().__fb.homeStop(-1),
    games: async () => win().__fb.homeStop(1),
    whole: async () => win().__fb.openPetek(),
    profile: async () => tap(await until(() => q('#ist-pc-me'))),
    customize: async () => { await DRIVE.profile(); (await until(() => q('#po-bar [data-face="customize"]'))).click(); },
    settings: async () => { await DRIVE.profile(); (await until(() => q('#po-bar [data-face="settings"]'))).click(); },
    badges: async () => { await DRIVE.customize(); await wait(700); (await until(() => q('#po-badges [data-badge-slot]'))).click(); },
    member: async () => tap(await until(() => q('#fb-petek .ist-hive-cell[data-member-id]'))),
    event: async () => { win().__fb.homeStop(-1); await settled(); await until(() => win().__fb.homeHasEvents); win().__fb.openFirstHomeEvent(); },
    going: async () => { await DRIVE.event(); tap(await until(() => q('#fb-evcard [data-rsvp="yes"]'))); await wait(1500); tap(await until(() => q('#fb-evcard .fb-evcard-x'))); },
    note: async () => { win().__fb.homeStop(-1); await settled(); await openForm('note'); },
    month: async () => tap(await until(() => q('#ist-pc-date'))),
    agenda: async () => { win().__fb.homeStop(-1); await settled(); await until(() => q('#fb-evdrawer .fbl-head')); win().__fb.simAgenda(); },
    // Into a game, past its front page, and on to a later moment of it.
    game: async (game, moment) => {
      await openGame(game);
      const front = { sozcel: ['#sz-intro.szi-in', '#szi-go', '.sz-intro-on'], guncel: ['#gn-intro-ov.gi-in', '#gi-go', '.gn-intro-on'], tumcel: ['#gin.in', '#gin-go', '#gin.in'], bulmaca: ['#gin.in', '#gin-go', '#gin.in'] }[game];
      if (!front) return;
      const g = (sel) => q(game === 'tumcel' || game === 'bulmaca' ? '#fb-game-frame' : '#fb-inline-frame').contentDocument.querySelector(sel);
      await until(() => g(front[0])); await wait(900);
      g(front[1]).click();
      await until(() => !g(front[2])); await wait(1300);
      if (moment === 'throw') g('#gn-yes').click();
      if (moment === 'rest') for (let i = 0; i < 5; i++) { g('#gn-no').click(); await wait(700); if (q('#ist-intro.show')) { q('#ist-intro').click(); await wait(900); } }
      if (moment === 'early') for (let i = 0; i < 4; i++) { g('#gn-yes').click(); await wait(700); }
      // A letter already in its place is on the board and is not typed again.
      const word = async (w) => {
        const boxes = q('#fb-inline-frame').contentDocument.querySelectorAll('#syl-board .letter-box');
        for (const k of [...[...w].filter((_, i) => !boxes[i].classList.contains('correct')), 'GİR']) { Array.from(q('#fb-inline-frame').contentDocument.querySelectorAll('#keyboard .key')).find(b => b.textContent.trim() === k).click(); await wait(120); } };
      if (moment === 'red') await word('KALEM');
      if (moment === 'black') { await word('KALEM'); await wait(2200); await word('METRO'); }
      if (moment === 'none') await word('KUTUP');
      // A first game: the board is told so the way the word's own card tells
      // it, and the cards on the way to the third guess are put away.
      if (moment === 'next' || moment === 'hint') {
        const tell = win().Function('f', 'k', 'f.contentWindow.postMessage({ type: "ist-game-card", key: k }, "*")');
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
    alone: async () => { win().__fb.homeStop(1); await settled(); tap(await until(() => q('#fb-home-games [data-game="sozcel"]'))); await wait(1600); tap(q('#fb-logo-btn')); },
    plan: async () => { win().__fb.homeStop(-1); await settled(); await openForm('plan'); },
  };
  return { DRIVE, openGame, until, q, tap, settled, wait };
  };
})(window);
