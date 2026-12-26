// ══════════════════════════════════════════════════════════════
// stops.js — a slider with a few named stops (ui.css's .ui-stops): the
// plan's and the note's KİM GÖRSÜN on the map, and the petek under the
// games' end screens (petek-rings.js). IstStops.html() draws it,
// IstStops.wire() makes it work.
// ══════════════════════════════════════════════════════════════
(function (global) {
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Dragged, pressed near a stop, or walked with the arrow keys. A press
  // that turns into a vertical move is the sheet's scroll and changes
  // nothing (touch-action: pan-y hands it to the page, and a value is only
  // taken once the move is clearly sideways or the finger lifts where it
  // went down). While it is dragged the thumb follows the finger and the
  // nearest stop is taken live -- onInput fires each time it changes, so
  // what the form says about it moves with the thumb -- and on release it
  // settles onto that stop.
  function stopsHTML(names, idx, { id, cls, labelId }) {
    const n = names.length;
    return '<div class="ui-stops' + (cls ? ' ' + cls : '') + '" id="' + id + '" role="slider" tabindex="0" aria-labelledby="' + labelId + '"' +
        ' aria-valuemin="0" aria-valuemax="' + (n - 1) + '" aria-valuenow="' + idx + '"' +
        ' aria-valuetext="' + esc(names[idx]) + '" data-value="' + idx + '"' +
        ' style="--ui-stops-n: ' + n + '; --ui-stops-at: ' + idx + '">' +
      '<div class="ui-stops-rail" aria-hidden="true"><i class="ui-stops-fill"></i>' +
        names.map((_, i) => '<i class="ui-stops-tick' + (i <= idx ? ' on' : '') + '" style="--i: ' + i + '"></i>').join('') +
        '<b class="ui-stops-thumb"></b></div>' +
      '<div class="ui-stops-names" aria-hidden="true">' +
        names.map((nm, i) => '<span class="ui-stops-name' + (i === idx ? ' on' : '') + '" style="--i: ' + i + '">' + esc(nm) + '</span>').join('') +
      '</div>' +
    '</div>';
  }
  // `onMove(at)`, optional, is told where the thumb stands in stops (a
  // fraction while it is dragged), for a picture that follows it.
  function wireStops(el, names, onInput, onMove) {
    if (!el) return;
    const n = names.length;
    const rail = el.querySelector('.ui-stops-rail');
    const ticks = el.querySelectorAll('.ui-stops-tick');
    const labels = el.querySelectorAll('.ui-stops-name');
    let value = Number(el.dataset.value) || 0;
    let press = null;
    const clamp = (v) => Math.max(0, Math.min(n - 1, v));
    const paint = (at) => {
      el.style.setProperty('--ui-stops-at', String(at));
      const v = Math.round(at);
      ticks.forEach((t, i) => t.classList.toggle('on', i <= at + 0.001));
      labels.forEach((l, i) => l.classList.toggle('on', i === v));
      if (onMove) onMove(at);
    };
    const take = (v) => {
      v = clamp(v);
      if (v === value) return;
      value = v;
      el.dataset.value = String(v);
      el.setAttribute('aria-valuenow', String(v));
      el.setAttribute('aria-valuetext', names[v]);
      if (onInput) onInput(v);
    };
    const atX = (x) => {
      const r = rail.getBoundingClientRect();
      const pad = parseFloat(getComputedStyle(el).getPropertyValue('--ui-stops-pad')) || 15;
      const span = Math.max(1, r.width - 2 * pad);
      return clamp((x - r.left - pad) / span * (n - 1));
    };
    const settle = () => { el.classList.remove('ui-stops-drag'); paint(value); };
    el.addEventListener('pointerdown', (e) => {
      if (e.button != null && e.button > 0) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
    });
    el.addEventListener('pointermove', (e) => {
      if (!press || e.pointerId !== press.id) return;
      if (!press.drag) {
        const dx = Math.abs(e.clientX - press.x), dy = Math.abs(e.clientY - press.y);
        if (dx < 5 || dx < dy) return;
        press.drag = true;
        el.classList.add('ui-stops-drag');
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
      }
      const at = atX(e.clientX);
      paint(at);
      take(Math.round(at));
    });
    const end = (e, commit) => {
      if (!press || e.pointerId !== press.id) return;
      const wasDrag = press.drag;
      press = null;
      if (!wasDrag && commit) take(Math.round(atX(e.clientX)));
      settle();
    };
    el.addEventListener('pointerup', (e) => end(e, true));
    el.addEventListener('pointercancel', (e) => end(e, false));
    el.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      let v = null;
      if (step) v = value + step;
      else if (e.key === 'Home') v = 0;
      else if (e.key === 'End') v = n - 1;
      if (v == null) return;
      e.preventDefault();
      take(v);
      settle();
    });
  }

  global.IstStops = { html: stopsHTML, wire: wireStops };
})(window);
