// The colour page: two phones on the same screen, one by day and one by
// night, painted through the app's own preview pin (Palette.preview).
(function () {
  const { SCHEMES, landTokens, pageTokens, landRules, FIELDS, derive, checks, readNow } = window.IstRenk, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NAMES = { light: 'Gündüz', dark: 'Gece' }, PALS = [['mono', 'Siyah beyaz'], ['earth', 'Kahverengi']];
  const LOOKS = [['city', 'Harita'], ['petek', 'Petek'], ['games', 'Oyunlar'], ['event', 'Etkinlik'], ['week', 'Ajanda'], ['whole', 'Bütün petek'], ['profile', 'Profil'], ['customize', 'Kişiselleştir'], ['plan', 'Form'], ['month', 'Ay'], ['game.sozcel.red', 'Sözcel'], ['game.sozcel.end', 'Sözcel bitti'], ['game.guncel', 'Güncel'], ['results', 'Haftanın sonucu']];
  const KEEP = 'renk_v3';
  let st = { pal: 'mono', look: 'city', show: 'light', note: '', pick: { 'mono-light': 'kara1', 'mono-dark': 'aksam', 'earth-light': 'kara1', 'earth-dark': 'aksam' }, edit: {} };
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEEP) || '{}')); } catch (e) { /* a fresh one */ }
  const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(st)); } catch (e) { /* this visit only */ } };
  const phones = {}, open = new Set(), wide = matchMedia('(min-width: 901px)');
  const half = (t) => document.querySelector('.half[data-t="' + t + '"]');
  const key = (t) => st.pal + '-' + t, picked = (t) => SCHEMES[key(t)].find(s => s.id === st.pick[key(t)]) || SCHEMES[key(t)][0];
  const editKey = (t) => key(t) + '/' + picked(t).id, now = {};
  // The base colours in force: the direction's own, with what was changed.
  function base(t) {
    const s = picked(t), own = s.sea ? s : now[key(t)] && Object.assign({}, now[key(t)], s.map);
    return own ? Object.assign({}, own, st.edit[editKey(t)]) : null;
  }
  const mixDark = (h) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.86).toString(16).padStart(2, '0')).join('');
  function pin(t) {
    const s = picked(t), edit = st.edit[editKey(t)] || {}, changed = Object.keys(edit).length;
    // Today's with another land: what is live, and the map's land over it.
    if (!s.sea && (s.map || changed) && Object.keys(edit).every(f => f === 'land' || f === 'side')) {
      const live = window.__simPalette || { v: 1, states: {} }, was = live.states[key(t)] || {}, land = edit.land ? { land: edit.land, side: edit.side || mixDark(edit.land) } : Object.assign({}, s.face, s.map, edit);
      return { palette: st.pal, theme: t, overrides: { v: 1, states: Object.assign({}, live.states, { [key(t)]: { tokens: Object.assign({}, was.tokens, landTokens(land), pageTokens(key(t))), rules: (was.rules || []).concat(landRules(key(t), SCHEMES[key(t)][0].face.side)) } }) } };
    }
    if (!s.sea && !changed) return { palette: st.pal, theme: t, overrides: window.__simPalette || null };
    return { palette: st.pal, theme: t, overrides: { v: 1, states: { [key(t)]: derive(base(t), key(t)) } } };
  }
  function paintPhone(t) {
    const w = phones[t]; if (!w) return;
    w.__istPalettePreview = pin(t);
    const app = w.SimPhone.win;
    if (!app || !app.Palette) return;
    app.Palette.preview(pin(t));
    // Today's own colours, read off the app itself, to start changing from.
    if (!picked(t).sea && !now[key(t)]) {
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), probe = app.document.createElement('i');
      app.document.body.appendChild(probe);
      now[key(t)] = readNow((n) => { probe.style.color = 'var(' + n + ')'; cv.fillStyle = app.getComputedStyle(probe).color; cv.fillRect(0, 0, 1, 1); return '#' + [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''); });
      // Read with another land on, the land is not today's.
      if (picked(t).map) { const f = SCHEMES[key(t)][0].face; Object.assign(now[key(t)], { land: f.land, side: f.side, others: f.side }); }
      probe.remove(); side(t);
    }
  }
  function go(t) {
    const w = phones[t]; if (!w) return;
    half(t).classList.add('wait');
    w.__istPalettePreview = pin(t);
    clearTimeout(w.simWait); w.simWait = setTimeout(() => half(t).classList.remove('wait'), 25000);
    w.SimPhone.go('renk-' + st.look, { hour: t === 'dark' ? 'night' : 'day', palette: st.pal });
  }
  addEventListener('message', (e) => {
    if (e.data !== 'telefon') return;
    const t = ['light', 'dark'].find(x => half(x).querySelector('iframe').contentWindow === e.source); if (!t) return;
    const w = phones[t] = e.source;
    w.SimPhone.events.addEventListener('app', () => { paintPhone(t); setTimeout(() => paintPhone(t), 400); });
    w.SimPhone.events.addEventListener('there', () => half(t).classList.remove('wait'));
    go(t);
  });
  const wake = (t) => { const f = half(t).querySelector('iframe'); if (!f.getAttribute('src')) f.src = 'telefon.html'; };

  // ── The panel ──
  function thumb(c) {
    const hx = (x, y, f) => `<path d="M${x} ${y - 9}l7.8 4.5v9l-7.8 4.5l-7.8-4.5v-9z" fill="${f}" stroke="${c.line}" stroke-width="1.6"/>`;
    return `<svg viewBox="0 0 86 58" aria-hidden="true"><path fill="${c.sea}" d="M0 0h86v58H0z"/><path fill="${c.side}" d="M0 10h26l5 12-9 15H0z"/><path fill="${c.land}" stroke="${c.line}" stroke-width="1.6" d="M-2 8h28l5 11-9 14H-2z"/><path d="M12 8l4 12-7 13" fill="none" stroke="${c.line}" stroke-width="1.2"/>${hx(43, 21, c.others)}${hx(51.5, 35, c.me)}${hx(34.5, 35, c.fire)}<path fill="${c.card}" stroke="${c.ink}" stroke-width="1.6" d="M63 13h19v16H63z"/><path d="M66.500 18.500h12M66.500 23.500h8" stroke="${c.ink}" stroke-width="2"/><path fill="${c.ink}" d="M63 35h19v7H63z"/><path fill="${c.bar}" d="M0 0h86v5H0zM0 52h86v6H0z"/></svg>`;
  }
  function side(t) {
    const el = $('side-' + t); if (!el) return;
    const k = key(t), c = base(t), changed = Object.keys(st.edit[editKey(t)] || {}).length;
    el.innerHTML = `<h2>${NAMES[t]}</h2><div class="list">${SCHEMES[k].map(s => `<button type="button" class="dir" id="dir-${t}-${s.id}" data-dir="${s.id}" data-t="${t}" aria-pressed="${s === picked(t)}">${thumb(s.sea ? Object.assign({}, s, st.edit[k + '/' + s.id]) : now[k] || s.face)}<span><b>${esc(s.name)}</b><small>${esc(s.says)}</small></span></button>`).join('')}</div>
      <details data-edit="${t}"${open.has(t) ? ' open' : ''}><summary>${esc(picked(t).name)}: renkleri değiştir${changed ? ' (' + changed + ')' : ''}</summary>${c ? `<div class="cols">${FIELDS.filter(([f]) => c[f]).map(([f, n]) => `<label>${n}<input type="color" id="c-${t}-${f}" data-c="${f}" data-t="${t}" value="${c[f]}"></label>`).join('')}</div>
      <ul class="reads" id="reads-${t}">${reads(c)}</ul>${changed ? `<button type="button" class="btn ghost" data-undo="${t}">İlk hâline dön</button>` : ''}` : '<p class="small">Telefon açılınca gelecek.</p>'}</details>`;
    $('h-' + t).innerHTML = NAMES[t] + ' <span>' + esc(picked(t).name) + '</span>';
  }
  const reads = (c) => checks(c).map(r => `<li class="${r.v < r.need ? 'bad' : ''}"><span>${r.t}</span><span>${r.v.toFixed(1).replace('.', ',')}${r.v < r.need ? ', az' : ''}</span></li>`).join('');
  function paint() {
    $('pal').innerHTML = PALS.map(([v, n]) => `<button type="button" id="pal-${v}" data-pal="${v}" aria-pressed="${st.pal === v}">${n}</button>`).join('');
    $('screens').innerHTML = LOOKS.map(([v, n]) => `<button type="button" id="look-${v}" data-look="${v}" aria-pressed="${st.look === v}">${n}</button>`).join('');
    if (!$('side-light')) $('sides').innerHTML = '<section id="side-light"></section><section id="side-dark"></section>';
    side('light'); side('dark'); show();
    const on = $('screens').querySelector('[aria-pressed=true]'); if (on) $('screens').scrollLeft = on.offsetLeft - 60;
  }
  function show() {
    document.querySelectorAll('[data-show]').forEach(b => b.setAttribute('aria-pressed', b.dataset.show === st.show));
    ['light', 'dark'].forEach(t => { half(t).classList.toggle('up', t === st.show); if (wide.matches || t === st.show) wake(t); });
    // On a phone the half that is up is the one whose colours come first.
    $('sides').style.cssText = wide.matches ? '' : 'display:flex;flex-direction:' + (st.show === 'dark' ? 'column-reverse' : 'column');
    fit();
  }
  function fit() {
    document.querySelectorAll('.half').forEach(h => {
      const p = h.querySelector('.phone'), top = wide.matches ? 40 : 0;
      const k = Math.min(1, (h.clientWidth - 24) / 393, (h.clientHeight - top - 20) / 852);
      p.style.transform = 'scale(' + Math.max(k, 0.2) + ') translate(-50%,-50%)';
    });
  }
  const ro = new ResizeObserver(fit); ro.observe($('stage'));
  wide.addEventListener('change', show);

  function report() {
    const out = ['Renk seçimim:'];
    PALS.forEach(([p, pn]) => ['light', 'dark'].forEach(t => {
      const k = p + '-' + t, s = SCHEMES[k].find(x => x.id === st.pick[k]) || SCHEMES[k][0], e = st.edit[k + '/' + s.id] || {};
      out.push(`- ${pn}, ${NAMES[t].toLocaleLowerCase('tr')}: ${s.name} [${k}/${s.id}]` + (Object.keys(e).length ? '; değişen: ' + FIELDS.filter(([f]) => e[f]).map(([f, n]) => `${n} (${f}) ${e[f]}`).join(', ') : ''));
    }));
    if (st.note.trim()) out.push('Not: ' + st.note.trim());
    return out.join('\n');
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.pal) { st.pal = d.pal; keep(); paint(); go('light'); go('dark'); }
    else if (d.look) { st.look = d.look; keep(); paint(); go('light'); go('dark'); }
    else if (d.dir) { st.pick[key(d.t)] = d.dir; if (!wide.matches) st.show = d.t; keep(); side(d.t); show(); paintPhone(d.t); $('dir-' + d.t + '-' + d.dir).focus({ preventScroll: true }); }
    else if (d.undo) { delete st.edit[editKey(d.undo)]; keep(); side(d.undo); paintPhone(d.undo); }
    else if (d.show) { st.show = d.show; keep(); show(); }
    else if (b.id === 'grow') { const on = document.body.classList.toggle('big'); b.setAttribute('aria-pressed', on); }
    else if (b.id === 'copy') {
      try { await navigator.clipboard.writeText(report()); b.textContent = 'Kopyalandı'; setTimeout(() => { b.textContent = 'Seçimimi kopyala'; }, 2000); }
      catch (err) { $('note').value = report(); $('note').select(); b.textContent = 'Seçildi, elle kopyala'; }
    }
  });
  document.addEventListener('toggle', (e) => { const t = e.target.dataset && e.target.dataset.edit; if (t) open[e.target.open ? 'add' : 'delete'](t); }, true);
  document.addEventListener('input', (e) => {
    const d = e.target.dataset;
    if (d.c) { (st.edit[editKey(d.t)] = st.edit[editKey(d.t)] || {})[d.c] = e.target.value; keep(); $('reads-' + d.t).innerHTML = reads(base(d.t)); paintPhone(d.t); }
    if (e.target.id === 'note') { st.note = e.target.value; keep(); }
  });
  // The pane is redrawn when the picker is let go, never under it.
  document.addEventListener('change', (e) => { if (e.target.dataset.c) side(e.target.dataset.t); });
  $('note').value = st.note;
  paint();
  window.IstRenkSayfa = { phones, go, st, paint, paintPhone };
})();
