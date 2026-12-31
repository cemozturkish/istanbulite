// ══════════════════════════════════════════════════════════════
// petek-rings.js — the reader's petek at the end of a game, and the
// slider under it: PETEĞİM · PETEĞİMİN PETEĞİ · KOLONİ (the whole petek).
// Sözcel, Güncel and İkilem stand it on their results.
//
// It is the petek itself: everybody where they really stand (hive_map's
// q and r, the reader at 0,0), what the night left them with on their own
// hexagon. The slider follows the finger: the drawing steps back as the
// thumb moves, and each ring pops in, one hexagon after another, as it
// passes half way to the next stop; coming back, the outermost go first.
// Distance is counted in cells, as everywhere else: one ring, two rings,
// then everybody on the map.
//
// What a hexagon says goes with the room it has (.pr-l0 / -l1 / -l2):
//   Peteğim            the name, and the board they played, in colours
//   Peteğimin peteği   the name and the score ("3/6")
//   Koloni             the score alone
//
//   const view = IstPetekRings.mount(box, {
//     cells: [{ id, q, r, name, text, rows, state: 'full'|'part'|'none', me, link }],
//             // text: the score; rows: [['correct'|'present'|'absent']], or
//             // 'cat1'..'cat4', Tümcel's own colours, on a plate of paper
//     hexTiles: true,        // the board's tiles are hexagons (Sözcel)
//     caption: (near) => '…',   // the members the slider takes in
//     onStop: (n) => {}, en });
//   view.enter();               // the tab has just been opened
//   view.paint(c => state, near => '…');   // the same people, recoloured
// ══════════════════════════════════════════════════════════════
(function (global) {
  // The petek's packing (profile-card.js): a regular pointy-top hexagon,
  // R to its corner, a gap of 0.064 of a hexagon between two.
  const R = 50, W = R * Math.sqrt(3), SX = W * 1.064, SY = SX * Math.sqrt(3) / 2;
  const HEX = 'M0 ' + -R + 'L' + W / 2 + ' ' + -R / 2 + 'V' + R / 2 + 'L0 ' + R + 'L' + -W / 2 + ' ' + R / 2 + 'V' + -R / 2 + 'Z';
  const CELL_MAX = 112;        // a hexagon's widest, in px
  const GHOST_RINGS = 6;       // how far the empty places are drawn
  const POP = 0.5;             // how far towards a stop its rings come in
  const NAME_PX = 6, NUM_PX = 4.5;
  const STEP = 26, RING_GAP = 90;

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ringOf = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
  const stopOf = (d) => d <= 1 ? 0 : d === 2 ? 1 : 2;
  const xy = (q, r) => ({ x: (q + r / 2) * SX, y: r * SY });
  const still = () => !!(global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // A name in capitals, set to the hexagon: smaller for a long one, cut
  // only when it would be too small to read.
  function nameHTML(name) {
    let t = String(name || '').trim().toLocaleUpperCase('tr-TR');
    if (t.length > 11) t = t.slice(0, 10) + '…';
    const size = Math.min(14, 72 / (Math.max(1, t.length) * 0.7));
    return '<text class="pr-n" y="0" font-size="' + size.toFixed(1) + '">' + esc(t) + '</text>';
  }

  // The board they played, in the middle of the hexagon under the name:
  // one path per colour, however many tiles.
  const HEX_TILE = [[0, -1.08], [0.935, -0.54], [0.935, 0.54], [0, 1.08], [-0.935, 0.54], [-0.935, -0.54]];
  const SQ_TILE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  function boardHTML(rows, hex) {
    const cols = Math.max(...rows.map(r => r.length)), t = Math.min(13, 60 / cols, 43 / rows.length), k = t * 0.44;
    const cats = /^cat[1-4]$/.test(rows[0][0]);
    const d = cats ? { cat1: '', cat2: '', cat3: '', cat4: '' } : { correct: '', present: '', absent: '' };
    rows.forEach((row, i) => row.forEach((v, j) => {
      const x = (j - (row.length - 1) / 2) * t, y = 9 + (i - (rows.length - 1) / 2) * t;
      d[v in d ? v : cats ? 'cat4' : 'absent'] += 'M' + (hex ? HEX_TILE : SQ_TILE).map(p => (x + p[0] * k).toFixed(2) + ' ' + (y + p[1] * k).toFixed(2)).join('L') + 'Z';
    }));
    if (cats) {
      const w = cols * t + 5, h = rows.length * t + 5;
      return '<g class="pr-b"><rect class="plate" x="' + -w / 2 + '" y="' + (9 - h / 2) + '" width="' + w + '" height="' + h + '"/>' +
        Object.keys(d).map(c => '<path style="fill:var(--' + c + ')" d="' + d[c] + '"/>').join('') + '</g>';
    }
    return '<g class="pr-b"><path class="a" d="' + d.absent + '"/><path class="c" d="' + d.correct + '"/><path class="p" d="' + d.present + '"/></g>';
  }
  const hasBoard = (c) => c.d <= 1 && Array.isArray(c.rows) && c.rows.length > 0 && c.rows.every(r => Array.isArray(r) && r.length);

  // The reader is red whatever they did; `state` on them (İkilem) says
  // which side they are on: filled, or outlined in red.
  const stateClass = (c) => c.me ? 'pr-me' + (c.state === 'part' ? ' pr-me-part' : '') : 'pr-' + (c.state || 'none');

  function mount(box, opts) {
    if (box._petekRings) box._petekRings.stop();
    const cells = opts.cells.map(c => Object.assign({ d: ringOf(c.q, c.r) }, c));
    const others = cells.filter(c => !c.me);
    const far = others.reduce((m, c) => Math.max(m, c.d), 0);
    const names = opts.names || (opts.en ? ['My petek', "My petek's petek", 'Colony'] : ['Peteğim', 'Peteğimin peteği', 'Koloni']);

    // The places nobody stands in, so there is a honeycomb to see at every
    // stop, however few people are on it.
    const taken = new Set(cells.map(c => c.q + ',' + c.r));
    const all = cells.slice(), G = Math.max(3, Math.min(far, GHOST_RINGS));
    for (let q = -G; q <= G; q++) for (let r = -G; r <= G; r++) {
      const d = ringOf(q, r);
      if (d && d <= G && !taken.has(q + ',' + r)) all.push({ q, r, d, ghost: true });
    }
    // Inside out and clockwise from the top: the order they pop in.
    const turn = (c) => { const p = xy(c.q, c.r); return (Math.atan2(p.x, -p.y) + 2 * Math.PI) % (2 * Math.PI); };
    all.sort((a, b) => a.d - b.d || turn(a) - turn(b));
    // How far into its stop's own wave each one is.
    const first = [0, 2, 3], count = {};
    all.forEach(c => {
      const n = count[c.d] = (count[c.d] || 0) + 1;
      c.stop = stopOf(c.d);
      c.nth = n - 1;
    });
    all.forEach(c => {
      const ring = Math.max(0, c.d - first[c.stop]);
      // A big ring takes no longer to go round than a small one.
      c.wait = Math.min(ring, 5) * RING_GAP + c.nth * Math.min(STEP, 260 / count[c.d]);
    });
    const waveLen = [0, 1, 2].map(s => all.reduce((m, c) => c.stop === s ? Math.max(m, c.wait) : m, 0));

    // What each stop has to fit: its rings, whole; at the last one,
    // everybody, wherever they stand.
    const hexBox = (n) => ({ x0: -n * SX - W / 2, x1: n * SX + W / 2, y0: -n * SY - R, y1: n * SY + R });
    const fits = [hexBox(1), hexBox(2), hexBox(3)];
    others.forEach(c => {
      const p = xy(c.q, c.r), f = fits[2];
      f.x0 = Math.min(f.x0, p.x - W / 2); f.x1 = Math.max(f.x1, p.x + W / 2);
      f.y0 = Math.min(f.y0, p.y - R); f.y1 = Math.max(f.y1, p.y + R);
    });

    box.innerHTML = '<div class="pr" lang="' + (opts.en ? 'en' : 'tr') + '">' +
      '<p class="pr-cap" id="pr-cap" aria-live="polite"></p>' +
      '<div class="pr-stage"><svg aria-hidden="true">' + all.map(c => {
        const p = xy(c.q, c.r);
        const cls = c.ghost ? 'pr-ghost' : stateClass(c) + (c.text ? ' pr-t' : '') + (hasBoard(c) ? ' pr-hb' : '');
        const link = c.link && c.id;
        return '<g transform="translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ')">' +
          '<g class="pr-pop ' + cls + (link ? ' author-link" data-user-id="' + esc(c.id) : '') + '"' +
          ' style="--in:' + Math.round(c.wait) + 'ms;--out:' + Math.round((waveLen[c.stop] - c.wait) * 0.35) + 'ms"><path d="' + HEX + '"/>' +
          (c.ghost ? '' : (hasBoard(c) ? boardHTML(c.rows, opts.hexTiles) : '') +
            (c.text ? '<text class="pr-v" y="0" font-size="27">' + esc(c.text) + '</text>' : '') + nameHTML(c.name)) +
          '</g></g>';
      }).join('') + '</svg></div>' +
      global.IstStops.html(names, 0, { id: 'pr-stops', labelId: 'pr-cap' }) + '</div>';
    const stage = box.querySelector('.pr-stage'), svg = stage.firstChild, cap = box.querySelector('.pr-cap');
    svg.querySelectorAll('.pr-pop').forEach((g, i) => { all[i].el = g; });

    let to = 0, at = 0, raf = 0, last = 0, w = 0, h = 0;

    const caption = (n) => {
      const near = others.filter(c => c.stop <= n);
      const t = near.length ? opts.caption(near)
        : opts.en ? ['Nobody beside you yet', "Nobody on your petek's petek yet", 'Nobody on the petek yet'][n]
          : ['Yanında henüz kimse yok', 'Peteğinin peteğinde henüz kimse yok', 'Petekte henüz kimse yok'][n];
      cap.textContent = t.toLocaleUpperCase(opts.en ? 'en' : 'tr-TR');
    };
    // Which rings are in, for where the thumb is.
    // And what each hexagon says, at the same moment.
    const rings = () => {
      all.forEach(c => c.el.classList.toggle('in', c.stop === 0 || to >= c.stop - 1 + POP));
      const level = to >= 1 + POP ? 2 : to >= POP ? 1 : 0;
      [0, 1, 2].forEach(n => svg.classList.toggle('pr-l' + n, n === level));
    };
    // The camera: between two stops, part way between what each has to fit.
    const draw = () => {
      if (!w || !h) return;
      const pose = (f) => ({
        s: Math.min(w / (f.x1 - f.x0 + 8), (h - 16) / (f.y1 - f.y0), CELL_MAX / W),
        x: (f.x0 + f.x1) / 2, y: (f.y0 + f.y1) / 2,
      });
      const i = Math.min(1, Math.floor(at)), k = at - i, a = pose(fits[i]), b = pose(fits[i + 1]);
      const s = a.s * Math.pow(b.s / a.s, k), x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
      svg.setAttribute('viewBox', [x - w / s / 2, y - h / s / 2, w / s, h / s].map(v => v.toFixed(2)).join(' '));
      svg.classList.toggle('pr-far', 16 * s < NAME_PX);
      svg.classList.toggle('pr-tiny', 34 * s < NUM_PX);
    };
    // The drawing trails the thumb a little, so a press on a stop and a
    // drag are one smooth movement. A frozen frame delays it, never skips it.
    const tick = (t) => {
      const dt = Math.min(34, last ? t - last : 16);
      last = t;
      at += (to - at) * (1 - Math.exp(-dt / 95));
      if (Math.abs(to - at) < 0.002) at = to;
      draw();
      raf = at === to ? 0 : requestAnimationFrame(tick);
    };
    const go = () => {
      if (still()) { at = to; draw(); return; }
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    };
    const measure = () => {
      if (stage.clientWidth === w && stage.clientHeight === h) return;
      w = stage.clientWidth; h = stage.clientHeight; draw();
    };
    global.IstStops.wire(box.querySelector('.ui-stops'), names, (n) => {
      caption(n);
      if (opts.onStop) opts.onStop(n);
    }, (v) => { to = v; rings(); go(); });

    const watch = global.ResizeObserver ? new ResizeObserver(measure) : null;
    if (watch) watch.observe(stage); else global.addEventListener('resize', measure);
    caption(0);
    rings();
    const view = {
      // The same people, asked something else: everybody recoloured where
      // they stand, with the slider left where it is.
      paint(stateOf, captionOf) {
        opts.caption = captionOf;
        all.forEach(c => {
          if (c.ghost) return;
          c.el.classList.remove('pr-me', 'pr-me-part', 'pr-full', 'pr-part', 'pr-none');
          c.state = stateOf(c);
          stateClass(c).split(' ').forEach(k => c.el.classList.add(k));
        });
        caption(Math.round(to));
      },
      // The tab has been opened: everybody in the stop it stands at pops in.
      enter() {
        measure();
        svg.classList.add('pr-still');
        all.forEach(c => c.el.classList.remove('in'));
        svg.getBoundingClientRect();
        svg.classList.remove('pr-still');
        requestAnimationFrame(() => requestAnimationFrame(rings));
      },
      stop() {
        cancelAnimationFrame(raf);
        if (watch) watch.disconnect(); else global.removeEventListener('resize', measure);
      },
    };
    box._petekRings = view;
    if (box.clientHeight) view.enter();
    return view;
  }

  global.IstPetekRings = { mount };
})(window);
