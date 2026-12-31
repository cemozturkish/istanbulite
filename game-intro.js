// ══════════════════════════════════════════════════════════════
// game-intro.js — a game's front page, on every opening until its board is
// finished: the name, what tonight asks, where the reader stands, one button.
//
// Tümcel and Çengel wear it. Sözcel, Güncel and İkilem drew their own before
// this file existed; a new game takes this one.
//
//   await IstGameIntro.open(() => ({ title, ask, note, figure, chips, status, button }))
//     figure: an <svg> of tonight's board, as markup
//     chips: [{ text, color, ink, done }]   the answer's kinds, in their colours
//
// It resolves when the reader puts it away: the button, a press anywhere on
// it, Enter or Space. The function is asked again when the language changes.
// It stands UNDER the page's own corner buttons (z-index 200), so the way
// back, the ? and the speaker stay pressable.
// ══════════════════════════════════════════════════════════════
(function (global) {
  const CSS = `
    .gin { position: fixed; inset: 0; z-index: 150; display: flex; padding: 58px var(--screen-inset, 18px) 16px;
      overflow-y: auto; cursor: pointer; opacity: 0; transition: opacity 0.3s ease;
      -webkit-tap-highlight-color: transparent; }
    .gin.in { opacity: 1; }
    .gin.out { opacity: 0; pointer-events: none; }
    .gin-card { box-sizing: border-box; width: min(100%, 340px); margin: auto; padding: 16px 18px;
      background: var(--lit-hi, var(--paper)); color: var(--ink); border: 2px solid var(--ink); border-bottom-width: 6px;
      font-family: var(--font-ui); text-align: left; transform: translateY(22px);
      transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
    .gin.in .gin-card { transform: none; }
    .gin.out .gin-card { transform: translateY(30px); transition: transform 0.35s ease-in; }
    .gin-title { margin: 0; font: 900 2.5rem/1 var(--font-ui); letter-spacing: -0.04em; }
    .gin-ask { margin: 10px 0 0; padding-top: 10px; border-top: 2px solid var(--ink); font-size: 1.1rem; line-height: 1.25; font-weight: 900; letter-spacing: -0.015em; }
    .gin-note { margin: 6px 0 0; font-size: 0.86rem; line-height: 1.4; font-weight: 600; color: var(--muted); white-space: pre-line; }
    .gin-chips { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-top: 12px; }
    .gin-chip { display: flex; justify-content: space-between; gap: 6px; padding: 9px 10px 7px; border: 2px solid var(--ink); border-bottom-width: 4px;
      font-size: 0.66rem; font-weight: 800; line-height: 1.2; letter-spacing: 0.1em; }
    .gin-figure { margin-top: 12px; }
    .gin-figure svg { display: block; width: 100%; height: min(190px, 30vh); }
    .gin-status { margin: 12px 0 0; font-size: 0.9rem; line-height: 1.35; font-weight: 700; white-space: pre-line; }
    .gin .ui-btn { width: 100%; margin-top: 14px; text-transform: none; }
    @media (max-height: 430px) {
      .gin { padding-top: 50px; padding-bottom: 8px; }
      .gin-card { padding: 10px 14px; }
      .gin-title { font-size: 1.9rem; }
      .gin-chip { padding: 6px 8px 4px; }
      .gin-figure, .gin-chips, .gin-status, .gin .ui-btn { margin-top: 9px; }
    }
    @media (prefers-reduced-motion: reduce) { .gin, .gin-card { transition: none !important; } }`;

  const esc = (s) => global.I18N.escapeHtml(s);

  function open(say) {
    if (!document.getElementById('gin-css')) {
      const st = document.createElement('style');
      st.id = 'gin-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const ov = document.createElement('div');
    ov.className = 'gin';
    ov.id = 'gin';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'gin-title');
    const paint = () => {
      const s = say();
      ov.lang = global.I18N.isEnglish() ? 'en' : 'tr';
      ov.innerHTML = `<div class="gin-card">
        <h1 class="gin-title" id="gin-title" lang="tr">${esc(s.title)}</h1>
        <p class="gin-ask">${esc(s.ask)}</p>
        ${s.note ? `<p class="gin-note">${esc(s.note)}</p>` : ''}
        ${s.figure ? `<div class="gin-figure" aria-hidden="true">${s.figure}</div>` : ''}
        ${s.chips ? `<div class="gin-chips" lang="tr">${s.chips.map(c =>
          `<span class="gin-chip" style="background:${c.color};color:${c.ink}"><span>${esc(c.text)}</span>${c.done ? '<b>✓</b>' : ''}</span>`).join('')}</div>` : ''}
        ${s.status ? `<p class="gin-status">${esc(s.status)}</p>` : ''}
        <button type="button" class="ui-btn" id="gin-go">${esc(s.button)}</button></div>`;
    };
    paint();
    document.body.appendChild(ov);

    return new Promise(resolve => {
      let shut = false, at = Infinity;
      const close = () => {
        // The press that opened the game must not also put this away.
        if (shut || performance.now() - at < 400) return;
        shut = true;
        document.removeEventListener('keydown', key, true);
        ov.classList.remove('in');
        ov.classList.add('out');
        setTimeout(() => ov.remove(), 380);
        resolve();
      };
      const key = (e) => {
        if (e.key === 'Escape' || e.key === 'Tab') return;
        // Nothing typed here may land on the board underneath.
        if (e.key !== 'Enter' && e.key !== ' ') { e.stopImmediatePropagation(); return; }
        // A corner button in focus answers its own key.
        const on = document.activeElement;
        if (on && on !== document.body && !ov.contains(on)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      };
      ov.addEventListener('click', close);
      document.addEventListener('keydown', key, true);
      if (global.I18N.onChange) global.I18N.onChange(() => { if (!shut) paint(); });
      requestAnimationFrame(() => requestAnimationFrame(() => { at = performance.now(); ov.classList.add('in'); }));
    });
  }

  global.IstGameIntro = { open };
})(window);
