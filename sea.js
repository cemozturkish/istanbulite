/* ══════════════════════════════════════════════════════════════
   THE LAND MOVES THE WATER — sea.js
   On the layered home (project.html, HOME_LAYERS) and THE DESKTOP the sea
   behind the vector map is water seen from above: small waves under one
   light, in the palette's own --map-sea and nothing else. It lies still
   until something ON it moves. A SHORE does -- a pull between the stops, an
   evening's card, the logo -- and then the land pushes the water in front of
   it and drags the water behind it: a swell runs ahead of the leading coast,
   a hollow opens behind the trailing one, the strait is squeezed and spills
   out of both its ends, and it all travels outward, bounces off the other
   shore and dies down again. So does everything else that stands on the sea
   (THE THINGS): a page rising from the foot of the screen pushes the water
   up in front of it and draws it back down when it goes, and what comes up
   out of nowhere (a card, a hexagon of the petek) sends a ring out from
   where it surfaced.

   - THE WATER is a small grid (WATER.cells at most) of shallow water: a
     height and a flow per cell. The one thing that ever moves it is that
     the water under a shore, or under a thing, must go at its own speed;
     pushing and pulling both fall out of that. It reads where they ARE
     every frame (the `land` and `things` project.html hands to mount), so
     it cannot come apart from the screen, whichever gesture or transition
     moved it.
   - THE SMALL WAVES are one tile, made once from the spectrum a wind raises
     (seaTile) and laid twice over at two sizes, a little turned, so no eye
     finds the tile in it. The water under them carries them along, and they
     run on only while it moves.
   - THE PICTURE is one WebGL2 quad per surface: how steep the water is at
     that point, small waves and swell together, under one light. It paints
     only the light and the shade, over the page's own CSS colour, so it
     follows the palette, the sun and the admin's overrides.
   - At rest nothing runs at all: the last picture stands, and no frame is
     asked for until stir() says something may be moving. Then it looks for a
     moment, and only steps the water if something really did.
   - Reduced motion, or a phone that cannot keep up: the same sea, still. No
     WebGL2: the flat colour.
   - `?deniz=0` turns it off (remembered), `?deniz=1` back on: the same
     pocket A/B map-ink.js carries, for the engine we cannot measure here.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const KILL_KEY = 'ist_sea_off';
  try {
    const q = new URLSearchParams(location.search).get('deniz');
    if (q === '0') localStorage.setItem(KILL_KEY, '1');
    if (q === '1') localStorage.removeItem(KILL_KEY);
  } catch (e) {}
  const killed = () => { try { return localStorage.getItem(KILL_KEY) === '1'; } catch (e) { return false; } };

  const DPR = Math.min(2, window.devicePixelRatio || 1);
  // The water. Lengths in CSS px, times in seconds.
  const WATER = {
    cells: 11000,      // the grid's size, whatever the screen's
    pad: 5,            // cells past every edge, where a wave dies instead of bouncing
    speed: 230,        // how fast a wave travels
    dt: 1 / 120,       // one step
    train: 5,          // short waves fall behind long ones by this much (px), so a push
                       // comes apart into rings instead of travelling as one lump
    beat: 0.2,         // a moving coast sends a ring this often
    ring: 1.25,        // ... this strong, beside the steady push
    push: 1.7,         // the land shoves harder than it moves: the stops are short walks
    drag: 0.7,         // the flow's own friction: how soon it all calms down
    level: 0.55,       // how soon a height left standing (the squeezed strait) runs out
    visc: 130,         // how far the water beside a sliding coast is taken along
    vmax: 460,         // a shore never counts as faster than this
    shove: 1,          // the same for a thing on the water, which goes further than a shore
    rise: 0.22,        // what comes up out of nowhere takes this long to push the water aside
    sink: 0.3,         // ... and what goes down where it stood pulls it back this much as hard
    smooth: 0.005,     // what takes the crumbs out from between the rings
    hush: 0.007,       // a height nobody can see any more: below it the sea is flat
    carry: 0.15,       // the small waves go along with the water, this share of its way
    home: 1.1,         // ... and are back where they were after about this long (s)
    reach: 9,          // ... and never further than this (px), or they bend like the grain in wood
  };
  // What the sea looks like.
  const LOOK = {
    tile: 256,         // the small waves' tile, texels a side
    wind: 1.15,        // where they run (radians, 0 is to the right, a quarter turn is down)
    run: 14,           // how fast they do while the water moves (px/s)
    swell: 60,         // how much steeper the water's own waves stand than they are
    light: 0.12,        // the brightest glint: the sea's own colour, this much lighter
    shade: 0.11,      // ... and the darkest side of a wave: this much darker
  };
  const REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  const hex = (s) => {
    s = String(s || '').trim();
    const m = s.match(/^rgba?\(([^)]+)\)/);
    if (m) return m[1].split(',').slice(0, 3).map((v) => Math.round(parseFloat(v)));
    s = s.replace('#', '');
    if (s.length === 3) s = s.replace(/./g, (c) => c + c);
    const n = parseInt(s, 16);
    return isNaN(n) ? null : [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  // The colour a surface stands on, off its own token.
  function toneOf(el, token) {
    const st = getComputedStyle(el);
    return hex(st.getPropertyValue(token)) || hex(st.backgroundColor);
  }
  // The light and the shade are that colour itself, a step lighter and a step
  // darker: any other colour, or a bigger step, reads as something lying on
  // the water. A pale sea is lit less, being nearly white already: beside a
  // moving coast it would be a white line drawn round the land. The shade is a
  // hair richer than the sea, or a warm sea goes gray in it; much richer and
  // it goes orange.
  const lightOf = (c) => {
    const by = 1 + Math.min(LOOK.light, 0.04 + 0.3 * (1 - Math.max(...c) / 255));
    return c.map((v) => Math.min(255, v * by) / 255);
  };
  const shadeOf = (c) => {
    const g = (c[0] + c[1] + c[2]) / 3;
    return c.map((v) => Math.max(0, Math.min(255, (g + (v - g) * 1.15) * (1 - LOOK.shade))) / 255);
  };

  // ── The small waves ──
  // One tile of a wind sea, seamless in both directions: every wave the wind
  // raises at once, as strong as it raises it (a peak, short waves far
  // weaker, hardly any across the wind: the long crests all lying one way are
  // what says water, any way at all is crumpled paper) and each starting
  // anywhere, put together by an inverse FFT. Then the crests are drawn
  // together and the troughs apart. Kept is the slope, two numbers a texel,
  // about 1 on average. The same tile every time.
  let tile = null;
  function seaTile() {
    if (tile) return tile;
    const n = LOOK.tile, m = n - 1;
    let seed = 7;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; };
    const cos = new Float32Array(n / 2), sin = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
    function line(re, im, at, by) {
      for (let i = 1, j = 0; i < n; i++) {
        let b = n >> 1;
        for (; j & b; b >>= 1) j ^= b;
        j ^= b;
        if (i >= j) continue;
        const a = at + i * by, c = at + j * by, r = re[a], q = im[a];
        re[a] = re[c]; re[c] = r; im[a] = im[c]; im[c] = q;
      }
      for (let len = 2; len <= n; len <<= 1) {
        for (let i = 0, h = len >> 1; i < n; i += len) {
          for (let k = 0; k < h; k++) {
            const w = k * (n / len), a = at + (i + k) * by, b = a + h * by;
            const x = re[b] * cos[w] - im[b] * sin[w], y = re[b] * sin[w] + im[b] * cos[w];
            re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
          }
        }
      }
    }
    const field = (re, im) => {
      for (let i = 0; i < n; i++) line(re, im, i * n, 1);
      for (let i = 0; i < n; i++) line(re, im, i, n);
      return re;
    };
    // The height, and how far each point is drawn toward its crest.
    const [hr, hi, xr, xi, yr, yi] = Array.from({ length: 6 }, () => new Float32Array(n * n));
    for (let j = 0, o = 0; j < n; j++) {
      for (let i = 0; i < n; i++, o++) {
        const kx = i < n / 2 ? i : i - n, ky = j < n / 2 ? j : j - n, k = Math.hypot(kx, ky);
        if (!k || k > n * 0.45) continue;
        const c = (kx * Math.cos(LOOK.wind) + ky * Math.sin(LOOK.wind)) / k;
        const power = Math.exp(-81 / (k * k) - (k * k) / 2500) / Math.pow(k, 4.4) * (0.02 + 0.98 * Math.pow(c, 8));
        const r = Math.sqrt(-2 * Math.log(rnd()) * power), t = 2 * Math.PI * rnd();
        const a = r * Math.cos(t), b = r * Math.sin(t);
        hr[o] = a; hi[o] = b;
        xr[o] = -b * kx / k; xi[o] = a * kx / k;
        yr[o] = -b * ky / k; yi[o] = a * ky / k;
      }
    }
    const h = field(hr, hi), dx = field(xr, xi), dy = field(yr, yi);
    const read = (a, x, y) => {
      const ix = Math.floor(x), iy = Math.floor(y), tx = x - ix, ty = y - iy;
      const p = (iy & m) * n, q = ((iy + 1) & m) * n, i0 = ix & m, i1 = (ix + 1) & m;
      return (a[p + i0] * (1 - tx) + a[p + i1] * tx) * (1 - ty) + (a[q + i0] * (1 - tx) + a[q + i1] * tx) * ty;
    };
    let sum = 0;
    for (let o = 0; o < n * n; o++) { const d = h[(o & ~m) + ((o + 1) & m)] - h[o]; sum += d * d; }
    const pinch = 0.4 / Math.sqrt(sum / (n * n)), H = new Float32Array(n * n);
    for (let j = 0, o = 0; j < n; j++) {
      for (let i = 0; i < n; i++, o++) {
        let x = i, y = j;
        for (let t = 0; t < 4; t++) { const a = read(dx, x, y), b = read(dy, x, y); x = i - pinch * a; y = j - pinch * b; }
        H[o] = read(h, x, y);
      }
    }
    const out = new Float32Array(n * n * 2);
    sum = 0;
    for (let j = 0, o = 0; j < n; j++) {
      for (let i = 0; i < n; i++, o += 2) {
        out[o] = H[j * n + ((i + 1) & m)] - H[j * n + ((i - 1) & m)];
        out[o + 1] = H[((j + 1) & m) * n + i] - H[((j - 1) & m) * n + i];
        sum += out[o] * out[o] + out[o + 1] * out[o + 1];
      }
    }
    sum = Math.sqrt(n * n / sum);
    tile = out.map((v) => v * sum);
    return tile;
  }

  // ── The water ──
  // Shallow water on a staggered grid: `eta` the height in each cell (as a
  // share of the depth), `u` / `v` the flow through the faces between them
  // in px/s.
  // Under a shore the flow IS the shore's velocity, and that one rule is the
  // whole of the pushing and the pulling: in front of a moving coast water
  // piles up because it is let in and cannot get out, behind it a hollow
  // opens, and along its sides `visc` drags a skirt of water with it.
  function Water() {
    const N = {
      W: 0, H: 0, cell: 8, nx: 0, ny: 0, quiet: 7, acc: 0, data: null,
      cutKey: '', masks: null, layKey: '', pose: null, from: null, vel: null, ox: 0, oy: 0,
      still: true,   // nothing moved at the last look
      go: 0,         // how far the shores did
      slid: false,   // the shores lie in the grid with a speed on them
      fresh: true,   // the next look is the first at this layout
      hid: false,    // a page stands over nearly all of the sea
      ran: 0,        // how long the small waves have been running, in s
      pace: 0,       // ... and how fast they do just now, 0 to 1
      laid: 0,       // how often the shores have been laid
    };
    let eta, p, last, u, v, u2, v2, land, lu, lv, coast, cu, cv, sx, sy, phase = 0;
    let stale = true;             // the shores have to be laid again
    const afloat = new Map();     // the things, by id

    function size(W, H) {
      if (W === N.W && H === N.H) return;
      N.W = W; N.H = H;
      N.cell = Math.max(5, Math.sqrt((W * H) / WATER.cells));
      N.nx = Math.ceil(W / N.cell) + 2 * WATER.pad;
      N.ny = Math.ceil(H / N.cell) + 2 * WATER.pad;
      const n = N.nx * N.ny;
      [eta, p, last, u, v, u2, v2, land, lu, lv, coast, cu, cv, sx, sy] = Array.from({ length: 15 }, () => new Float32Array(n));
      N.data = new Float32Array(n * 4);
      N.layKey = '';
    }
    function calm() {
      if (!N.nx) return;
      [eta, p, last, u, v].forEach((a) => a.fill(0));
      N.quiet = 7; N.acc = 0; N.pace = 0; phase = 0;
      // The small waves stay where the water has left them.
      pack();
    }

    // A coast one cell wide steps from cell to cell as it moves and beats a
    // row of dents into the water; two or three cells wide, it slides.
    function soften(a, w, h) {
      for (let pass = 0; pass < 2; pass++) {
        [[1, w, h, w], [w, h, w, 1]].forEach(([by, len, rows, next]) => {
          const b = new Float32Array(a.length);
          for (let r = 0; r < rows; r++) {
            for (let i = 0, o = r * next; i < len; i++, o += by) {
              b[o] = (a[i ? o - by : o] + 2 * a[o] + a[i < len - 1 ? o + by : o]) / 4;
            }
          }
          a = b;
        });
      }
      return a;
    }
    // Each shore as a small grey picture, two pixels to a cell, drawn once
    // for the size the map stands at and only slid about after that.
    function cut(L) {
      const q = 2 / N.cell;
      const [vx, vy, vw, vh] = L.view;
      const w = Math.max(1, Math.ceil(vw * L.s * q)), h = Math.max(1, Math.ceil(vh * L.s * q));
      const out = {};
      const paths = L.paths.map((d) => new Path2D(d));
      ['w', 'e'].forEach((side) => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.setTransform(L.s * q, 0, 0, L.s * q, -vx * L.s * q, -vy * L.s * q);
        g.beginPath();
        L.clip[side].forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.closePath();
        g.clip();
        paths.forEach((p) => g.fill(p, 'evenodd'));
        const px = g.getImageData(0, 0, w, h).data;
        const a = new Float32Array(w * h);
        for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3] / 255;
        // The gaps between the drawing's own lines are land too: left as
        // they are, water leaks up through the districts' borders.
        out[side] = soften(a, w, h).map((m) => Math.min(1, m * 1.8));
      });
      return { w, h, q, a: out, x: vx * L.s, y: vy * L.s };
    }
    function sample(M, side, x, y) {
      const fx = x * M.q - 0.5, fy = y * M.q - 0.5;
      const ix = Math.floor(fx), iy = Math.floor(fy);
      if (ix < 0 || iy < 0 || ix >= M.w - 1 || iy >= M.h - 1) return 0;
      const a = M.a[side], tx = fx - ix, ty = fy - iy, o = iy * M.w + ix;
      return (a[o] * (1 - tx) + a[o + 1] * tx) * (1 - ty) + (a[o + M.w] * (1 - tx) + a[o + M.w + 1] * tx) * ty;
    }

    // Where the land is now and how fast each shore is going. Answers how
    // far it has come since the last look, in px (0: it stands).
    function readLand(L, dt) {
      let far = 0;
      const cutKey = [L.id, L.s.toFixed(4), N.cell].join('|');
      if (cutKey !== N.cutKey) { N.cutKey = cutKey; N.masks = cut(L); }
      const layKey = [cutKey, L.x.toFixed(1), L.y.toFixed(1), N.nx, N.ny].join('|');
      if (layKey !== N.layKey) {
        // A new layout is not a movement: the map is somewhere else, it
        // did not travel there, and neither did anything on the water.
        N.layKey = layKey; N.pose = null; stale = true;
        afloat.clear(); N.fresh = true;
      }
      N.from = N.pose;
      N.pose = { w: L.w.slice(), e: L.e.slice() };
      N.vel = { w: [0, 0], e: [0, 0] };
      if (N.from) {
        ['w', 'e'].forEach((side) => [0, 1].forEach((i) => {
          const d = L[side][i] - N.from[side][i];
          // The tail of an ease is a hair a frame: no movement, and no speed
          // either, or the land would lie there pushing for good.
          if (Math.abs(d) < 0.02) return;
          far = Math.max(far, Math.abs(d));
          N.vel[side][i] = Math.max(-WATER.vmax, Math.min(WATER.vmax, WATER.push * d / dt));
        }));
      }
      N.ox = L.x + N.masks.x; N.oy = L.y + N.masks.y;
      return far;
    }
    // ... and the same for the things. One that is only partly there (`k`)
    // is smaller in the water and holds it less, so what fades in where it
    // stands comes up through the surface and pushes the water outward, and
    // what is suddenly gone lets it back in -- never down to nothing, and
    // softly (`sink`): water closing on a single point spikes there, and a
    // petek that had gone left a star in the middle of every hexagon. Each
    // of its four edges has a speed of its own, which is moving and growing
    // in one.
    function readThings(list, dt) {
      const W = N.W, H = N.H, most = dt / WATER.rise;
      let far = 0;
      N.hid = false;
      list.forEach((t) => {
        let a = afloat.get(t.id);
        const k = t.k == null ? 1 : Math.max(0, Math.min(1, t.k));
        if (!a) {
          // Already there at the first look: it did not come up just now.
          a = { g: N.fresh || t.slides ? k : 0, now: null };
          afloat.set(t.id, a);
        } else if (!t.slides && Math.hypot(t.x - a.at.x, t.y - a.at.y) > 60) {
          // A card that is suddenly on the other side of its mark did not
          // cross the water between: it comes up there.
          a.g = 0; a.now = null;
        }
        a.at = t; a.k = k; a.seen = true;
      });
      afloat.forEach((a, id) => {
        const t = a.at;
        if (!a.seen) {
          if (t.slides) { afloat.delete(id); N.still = false; return; }
          a.k = 0;
        }
        a.seen = false;
        const goes = Math.max(-most, Math.min(most, a.k - a.g));
        a.g += goes;
        const part = 0.55 + 0.45 * a.g, hw = t.w / 2 * part, hh = t.h / 2 * part, cx = t.x + t.w / 2, cy = t.y + t.h / 2;
        const now = [cx - hw, cy - hh, cx + hw, cy + hh];
        a.from = a.now || now;
        a.now = now;
        const force = WATER.shove * (goes < 0 ? WATER.sink : 1);
        let moved = 0;
        a.vel = now.map((q, i) => {
          const d = q - a.from[i];
          if (Math.abs(d) < 0.02) return 0;
          moved = Math.max(moved, Math.abs(d));
          return Math.max(-WATER.vmax, Math.min(WATER.vmax, force * d / dt));
        });
        far = Math.max(far, moved);
        if (a.g <= 0 && !moved) { afloat.delete(id); return; }
        // A page all the way up: there is no sea left to see.
        const sw = Math.min(W, now[2]) - Math.max(0, now[0]), sh = Math.min(H, now[3]) - Math.max(0, now[1]);
        if (!moved && sw > 0 && sh > 0 && sw * sh > 0.7 * W * H) N.hid = true;
      });
      N.fresh = false;
      return far;
    }
    // Everything there is, read once.
    function look(L, list, dt) {
      N.go = readLand(L, dt);
      if (N.go) N.slid = true;
      const far = Math.max(N.go, readThings(list, dt));
      // Standing, all of it is laid once more with no speed left in it.
      if (!far && (stale || !N.still)) lay(1, 1);
      N.still = !far;
      return far;
    }
    // The shores laid into the grid `k` of the way from where they were to
    // where they are; kept, so a page rising over a map that stands does
    // not lay the map again on every step.
    function layCoast(k) {
      const M = N.masks, c = N.cell, nx = N.nx, V = N.vel;
      const at = (side, i) => { const b = N.pose[side][i], a = N.from ? N.from[side][i] : b; return a + (b - a) * k; };
      N.laid++;
      const wx = N.ox + at('w', 0), wy = N.oy + at('w', 1), ex = N.ox + at('e', 0), ey = N.oy + at('e', 1);
      for (let j = 0, o = 0; j < N.ny; j++) {
        const y = (j - WATER.pad + 0.5) * c;
        for (let i = 0; i < nx; i++, o++) {
          const x = (i - WATER.pad + 0.5) * c;
          const a = sample(M, 'w', x - wx, y - wy), b = sample(M, 'e', x - ex, y - ey), m = a + b;
          coast[o] = m < 1 ? m : 1;
          if (m > 0.01) {
            cu[o] = (a * V.w[0] + b * V.e[0]) / m;
            cv[o] = (a * V.w[1] + b * V.e[1]) / m;
          } else { cu[o] = 0; cv[o] = 0; }
        }
      }
    }
    function lay(k, n) {
      if (stale || N.slid) { layCoast(k); stale = false; if (!N.go) N.slid = false; }
      land.set(coast); lu.set(cu); lv.set(cv);
      afloat.forEach((a) => put(a, k, n));
    }
    // One thing over them. Its edge is a couple of cells soft and reaches a
    // hair past the thing itself, as the coast's does -- and as soft as the
    // stride it takes, or a sheet thrown down (a hundred px a frame) stamps
    // a row of steps into the water behind it.
    function put(a, k, n) {
      const c = N.cell, nx = N.nx, pad = WATER.pad, V = a.vel;
      const [x0, y0, x1, y1] = a.now.map((q, i) => a.from[i] + (q - a.from[i]) * k);
      const w = x1 - x0, h = y1 - y0, held = Math.min(1, a.g * 1.6);
      if (w < 1 || h < 1 || !held) return;
      const soft = a.now.map((q, i) => c + 0.7 * Math.abs(q - a.from[i]) / n), most = Math.max(...soft);
      const by = 1.6 * most;      // how far past itself it reaches
      const i0 = Math.max(1, Math.floor((x0 - by) / c + pad)), i1 = Math.min(nx - 2, Math.ceil((x1 + by) / c + pad));
      const j0 = Math.max(1, Math.floor((y0 - by) / c + pad)), j1 = Math.min(N.ny - 2, Math.ceil((y1 + by) / c + pad));
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      for (let j = j0; j <= j1; j++) {
        const y = (j - pad + 0.5) * c, ty = Math.max(0, Math.min(1, (y - y0) / h));
        for (let i = i0, o = j * nx + i0; i <= i1; i++, o++) {
          const x = (i - pad + 0.5) * c;
          const inside = a.at.hex
            ? (w / 2 - Math.max(Math.abs(x - cx), Math.abs(x - cx) / 2 + Math.abs(y - cy) * 0.866)) / most
            : Math.min((x - x0) / soft[0], (x1 - x) / soft[2], (y - y0) / soft[1], (y1 - y) / soft[3]);
          const m = held * Math.min(1, 0.8 + 0.5 * inside);
          if (m < 0.01) continue;
          const tx = Math.max(0, Math.min(1, (x - x0) / w)), share = m / (m + land[o] * (1 - m));
          lu[o] += (V[0] + (V[2] - V[0]) * tx - lu[o]) * share;
          lv[o] += (V[1] + (V[3] - V[1]) * ty - lv[o]) * share;
          if (m > land[o]) land[o] = m;
        }
      }
    }

    function step() {
      phase += 2 * Math.PI * WATER.dt / WATER.beat;
      const pulse = 1 + WATER.ring * Math.sin(phase);
      const nx = N.nx, ny = N.ny, c = N.cell, dt = WATER.dt, pad = WATER.pad;
      const g = WATER.speed * WATER.speed * dt / c, nu = Math.min(0.2, WATER.visc * dt / (c * c));
      const damp = Math.exp(-WATER.drag * dt), dv = dt / c;
      const level = Math.exp(-(N.hid ? 6 : WATER.level) * dt);
      // What the height presses with: a short wave less than a long one, so
      // it travels slower and a push leaves a train of ripples behind its
      // first swell, the way water does. (1 - train^2 lap) p = eta, two
      // sweeps from where the last step left it.
      const k = (WATER.train * WATER.train) / (c * c), q = 1 / (1 + 4 * k), size = nx * ny;
      for (let o = 0; o < size; o++) { p[o] += eta[o] - last[o]; last[o] = eta[o]; }
      for (let s = 0; s < 2; s++) {
        for (let j = 1; j < ny - 1; j++) {
          for (let i = 1, o = j * nx + 1; i < nx - 1; i++, o++) p[o] = (eta[o] + k * (p[o - 1] + p[o + 1] + p[o - nx] + p[o + nx])) * q;
        }
      }
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1, o = j * nx + 1; i < nx - 1; i++, o++) {
          // the face to the left of the cell, and the one above it
          const mu = 0.5 * (land[o] + land[o - 1]), mv = 0.5 * (land[o] + land[o - nx]);
          let a = u[o] + nu * (u[o - 1] + u[o + 1] + u[o - nx] + u[o + nx] - 4 * u[o]) - g * (p[o] - p[o - 1]);
          let b = v[o] + nu * (v[o - 1] + v[o + 1] + v[o - nx] + v[o + nx] - 4 * v[o]) - g * (p[o] - p[o - nx]);
          a *= damp; b *= damp;
          if (mu > 0) a += (0.5 * (lu[o] + lu[o - 1]) * pulse - a) * Math.min(1, mu * 1.6);
          if (mv > 0) b += (0.5 * (lv[o] + lv[o - nx]) * pulse - b) * Math.min(1, mv * 1.6);
          u2[o] = a; v2[o] = b;
        }
      }
      let t = u; u = u2; u2 = t; t = v; v = v2; v2 = t;
      let most = 0;
      for (let j = 1; j < ny - 1; j++) {
        const ey = Math.min(j, ny - 1 - j);
        for (let i = 1, o = j * nx + 1; i < nx - 1; i++, o++) {
          let h = eta[o] - dv * (u[o + 1] - u[o] + v[o + nx] - v[o]) + WATER.smooth * (p[o - 1] + p[o + 1] + p[o - nx] + p[o + nx] - 4 * p[o]);
          const e = Math.min(ey, i, nx - 1 - i);
          if (e <= pad) { const s = 1 - 0.09 * (1 - e / (pad + 1)); h *= s; u[o] *= s; v[o] *= s; }
          // Water has no height under the land; it only has to be there.
          // Between a coast and the open sea it settles faster too, or the
          // narrow of the strait holds what was squeezed into it for good.
          const m = land[o];
          h *= m > 0.6 ? 0.94 : level * (1 - 0.03 * m);
          eta[o] = h;
          if (m < 0.6 && (h > most || -h > most)) most = Math.abs(h);
        }
      }
      return most;
    }

    // The small waves go where the water under them went, and drift home.
    function carry(dt) {
      const nx = N.nx, ny = N.ny, by = WATER.carry * dt, back = Math.exp(-dt / WATER.home);
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1, o = j * nx + 1; i < nx - 1; i++, o++) {
          sx[o] = (sx[o] + by * 0.5 * (u[o] + u[o + 1])) * back;
          sy[o] = (sy[o] + by * 0.5 * (v[o] + v[o + nx])) * back;
        }
      }
    }
    // What the picture needs of each cell: how steep it is, each way, and how
    // far the small waves on it have been carried.
    function pack() {
      const nx = N.nx, ny = N.ny, D = N.data, per = 0.5 / N.cell, far = 1 / (WATER.reach * WATER.reach);
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1, o = j * nx + 1, d = o * 4; i < nx - 1; i++, o++, d += 4) {
          const x = sx[o], y = sy[o], s = 1 / Math.sqrt(1 + (x * x + y * y) * far);
          D[d] = (eta[o + 1] - eta[o - 1]) * per;
          D[d + 1] = (eta[o + nx] - eta[o - nx]) * per;
          D[d + 2] = x * s;
          D[d + 3] = y * s;
        }
      }
    }

    // One frame: false when nothing moves and the sea is quiet, so there is
    // nothing to draw.
    function frame(L, list, dt) {
      const far = look(L, list, dt);
      if (far) N.quiet = 0;
      else if (N.quiet > 6) return false;
      N.acc = Math.min(0.05, N.acc + dt);
      const n = Math.floor(N.acc / WATER.dt);
      N.acc -= n * WATER.dt;
      let most = 0;
      for (let i = 1; i <= n; i++) {
        // What crosses more than a cell a frame is walked there step by
        // step with the water.
        if (far && (i === 1 || far > N.cell * 0.25)) lay(i / n, n);
        most = step();
      }
      if (!far && n) N.quiet = most < WATER.hush ? N.quiet + 1 : 0;
      N.most = most; N.far = far;
      if (N.quiet > 6) { calm(); return false; }
      if (n) carry(n * WATER.dt);
      // They run as long as the water does and come to a stand with it.
      const live = far ? 1 : Math.max(0, Math.min(1, (most - WATER.hush) / 0.08));
      N.pace += (live - N.pace) * Math.min(1, dt * 5);
      N.ran += dt * N.pace;
      pack();
      return true;
    }
    // The shores where they stand, for a sea nobody has looked at yet, or
    // one that lies still for good. Answers false while they are on their way.
    function settle(L) {
      if (readLand(L, 1)) { N.slid = true; return false; }
      N.go = 0;
      if (stale || N.slid) { layCoast(1); stale = N.slid = false; }
      return true;
    }
    return { N, size, calm, frame, settle, land: () => coast };
  }

  const VERT = `#version 300 es
    in vec2 p; uniform vec2 uSize; out vec2 at;
    void main() { at = (p * vec2(0.5, -0.5) + 0.5) * uSize; gl_Position = vec4(p, 0.0, 1.0); }`;
  // The grid is read with a cubic (four bilinear looks), or its cells would
  // show as corners in the swell. Swell and small waves stand under one light
  // from the top left: the side turned to it is lighter, the side turned away
  // darker, and where the water stands just so it throws the light straight
  // back, a glint.
  const FRAG = `#version 300 es
    precision highp float;
    uniform sampler2D uWater, uTile, uLand;
    uniform vec2 uGrid, uRun; uniform float uCell, uPad, uSwell;
    uniform vec3 uLight, uShade;
    in vec2 at; out vec4 color;
    vec4 water(vec2 px) {
      vec2 g = px / uCell + uPad - 0.5, i = floor(g), f = g - i;
      vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
      vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
      vec2 w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
      vec2 s0 = w0 + w1, s1 = w2 + w3;
      vec2 t0 = (i - 0.5 + w1 / s0) / uGrid, t1 = (i + 1.5 + w3 / s1) / uGrid;
      return (texture(uWater, vec2(t0.x, t0.y)) * s0.x + texture(uWater, vec2(t1.x, t0.y)) * s1.x) * s0.y
           + (texture(uWater, vec2(t0.x, t1.y)) * s0.x + texture(uWater, vec2(t1.x, t1.y)) * s1.x) * s1.y;
    }
    // The tile laid so many px wide, and turned.
    vec2 waves(vec2 px, float size, float turn) {
      mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
      return m * texture(uTile, px * m / size).rg;
    }
    void main() {
      vec4 w = water(at);
      vec2 px = at - w.zw;
      // The long ones faster than the short ones, as on any sea; and calmer
      // here, rougher there, the way a wind lies on it.
      vec2 s = waves(px - uRun * 1.3, 430.0, 0.14) * 0.75 + waves(px - uRun * 0.8 + 57.0, 250.0, -0.16) * 0.65;
      s *= 0.95 + 0.25 * clamp(waves(px + 300.0, 2100.0, 0.9).y, -1.0, 1.0);
      const vec2 SUN = vec2(0.447, 0.894);
      float a = dot(s, SUN), b = dot(w.xy, SUN) * uSwell;
      vec2 d = s + w.xy * uSwell * 0.5 - 0.9 * SUN;
      float v = 0.55 * a / (0.6 + abs(a)) + 0.8 * exp(-5.0 * dot(d, d)) - 0.12 + (b > 0.0 ? 0.8 : 1.0) * b / (0.8 + abs(b));
      // The map is see-through at the petek, and there is no water under land.
      float land = texture(uLand, (at / uCell + uPad) / uGrid).r;
      v = clamp(v, -1.0, 1.0) * (1.0 - smoothstep(0.45, 0.95, land));
      color = vec4(v > 0.0 ? uLight : uShade, 1.0) * abs(v);
    }`;

  // ── One surface ──
  // A clear canvas over `host`'s own flat colour, holding the light and the
  // shade on it in two steps of that colour (`token`). It follows the shared
  // water while `active()` says it is seen; the rest of the time the picture
  // it last drew stands.
  function Surface(host, token, active, water) {
    const canvas = document.createElement('canvas');
    canvas.className = 'fb-sea';
    canvas.setAttribute('aria-hidden', 'true');
    let gl = null, at = {}, drawn = '', laid = -1;
    try { gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); } catch (e) {}

    function program() {
      const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const pr = gl.createProgram();
      gl.attachShader(pr, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FRAG));
      gl.bindAttribLocation(pr, 0, 'p');
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      at = {};
      ['uSize', 'uGrid', 'uRun', 'uCell', 'uPad', 'uSwell', 'uLight', 'uShade', 'uWater', 'uTile', 'uLand'].forEach((n) => { at[n] = gl.getUniformLocation(pr, n); });
      [[0, 'uWater', gl.CLAMP_TO_EDGE], [1, 'uLand', gl.CLAMP_TO_EDGE], [2, 'uTile', gl.REPEAT]].forEach(([i, name, wrap]) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]
          .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
        gl.uniform1i(at[name], i);
      });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, LOOK.tile, LOOK.tile, 0, gl.RG, gl.FLOAT, seaTile());
      drawn = ''; laid = -1;
      return true;
    }
    if (!gl || !program()) return null;
    host.insertBefore(canvas, host.firstChild);

    // `still`: the water lies still, so the picture is drawn only if the one
    // standing there is of another size, another colour or another moment.
    function draw(still) {
      if (gl.isContextLost()) return;
      const N = water.N, tone = toneOf(host, token);
      if (!N.W || !tone) return;
      const by = still ? DPR : scale, w = Math.round(N.W * by), h = Math.round(N.H * by);
      const as = [w, h, tone, N.ran, N.laid].join();
      if (still && as === drawn) return;
      drawn = still ? as : '';
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N.nx, N.ny, 0, gl.RGBA, gl.FLOAT, N.data);
      if (laid !== N.laid) {
        laid = N.laid;
        gl.activeTexture(gl.TEXTURE1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, N.nx, N.ny, 0, gl.RED, gl.FLOAT, water.land());
      }
      gl.uniform2f(at.uSize, N.W, N.H);
      gl.uniform2f(at.uGrid, N.nx, N.ny);
      gl.uniform2f(at.uRun, Math.cos(LOOK.wind) * LOOK.run * N.ran, Math.sin(LOOK.wind) * LOOK.run * N.ran);
      gl.uniform1f(at.uCell, N.cell);
      gl.uniform1f(at.uPad, WATER.pad);
      gl.uniform1f(at.uSwell, LOOK.swell);
      gl.uniform3fv(at.uLight, lightOf(tone));
      gl.uniform3fv(at.uShade, shadeOf(tone));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const lost = (e) => e.preventDefault();
    const back = () => { program(); draw(true); };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', back);
    return {
      host, draw, active,
      again: () => { drawn = ''; },
      alive: () => canvas.isConnected,
      stop() {
        canvas.removeEventListener('webglcontextrestored', back);
        const ext = gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
        canvas.remove();
      },
    };
  }

  // The two surfaces on the layered home: the SEA under the vector map, and
  // the GROUND under the whole petek (the logo's wash, #fb-whole-scrim). One
  // water moves both, so a swell the leaving shores raised runs on across
  // the ground as it comes up over the sea.
  let sea = null, ground = null, water = null, landOf = null, thingsOf = null;
  let raf = 0, last = 0, scale = DPR, until = 0, wet = false;
  const covered = () => document.body.classList.contains('fb-page-on');
  const surfaces = () => [sea, ground].filter(Boolean);
  const fit = () => water.size(sea.host.clientWidth, sea.host.clientHeight);

  // A phone that cannot keep the water moving with the finger gets it at
  // half the resolution, and then lying still. The median of a run of frames,
  // so one frozen stretch after a tap decides nothing; and the line stands
  // under 30 a second, which is what an iPhone in Low Power Mode is held to
  // however fast it is.
  const PACE_MS = 42;
  const pace = { list: [], level: 0 };
  function paced(ms) {
    if (!pace.list) return;
    pace.list.push(ms);
    if (pace.list.length < 45) return;
    const m = pace.list.slice().sort((a, b) => a - b)[22];
    pace.list = m > PACE_MS ? [] : null;
    if (m <= PACE_MS) return;
    pace.level++;
    if (pace.level === 1 && DPR > 1) scale = 1;
    else pace.list = null;
  }
  // The sea lies still for good.
  const frozen = () => REDUCE || pace.level > 1 || (pace.level === 1 && DPR <= 1);

  // The sea as it lies: drawn once, and again only when it has to be. Answers
  // false if the shores are still on their way, to be asked again.
  function rest(L) {
    if (wet) water.calm();
    wet = false;
    if (!sea.host.clientWidth) return true;
    fit();
    if (L && !water.settle(L)) return false;
    surfaces().forEach((s) => { if (s === sea || s.active()) s.draw(true); });
    return true;
  }
  function tick(now) {
    raf = 0;
    if (!sea) return;
    const L = landOf && landOf();
    if (!L || frozen() || !surfaces().some((s) => s.active())) {
      if (!rest(L)) raf = requestAnimationFrame(tick);
      return;
    }
    const ms = last ? now - last : 1000 / 60;
    last = now;
    fit();
    if (water.frame(L, thingsOf ? thingsOf() : [], Math.max(1 / 240, Math.min(0.05, ms / 1000)))) {
      paced(ms);
      wet = true;
      surfaces().forEach((s) => { if (s.active()) s.draw(); });
    } else {
      rest(L);
      if (now > until) return;
    }
    raf = requestAnimationFrame(tick);
  }
  // Something may be moving (project.html says so on every frame that places
  // a shore, and whenever a page, a card or a sheet comes or goes): keep an
  // eye on the sea for `ms`. Looking costs next to nothing; the water itself
  // only runs once something has really moved.
  function stir(ms) {
    if (!sea || !landOf || !sea.host.clientWidth) return;
    until = Math.max(until, performance.now() + (ms || 250));
    if (raf) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  // `land()` answers where the two shores are now, or null: { id, view,
  // paths, clip, s, x, y, w: [x, y], e: [x, y] } -- the drawing (its own
  // pixels), its scale and corner on the box, and each shore's offset in px.
  // `things()` answers what else is on the sea: [{ id, x, y, w, h, k, hex,
  // slides }], a box in px on the same box. `k` is how much of it is there
  // (1), `hex` that it is the hexagon filling that box, `slides` that it
  // comes in from the side of the screen and never out of the water.
  function mount(box, land, things) {
    if (!box || killed()) return;
    if (land) landOf = land;
    if (things) thingsOf = things;
    if (!water) water = Water();
    // The layered home (a phone) or THE DESKTOP's vector map.
    const onMap = () => box.classList.contains('fb-layers') || box.classList.contains('fb-dvmap');
    if (!(sea && sea.host === box && sea.alive())) {
      if (sea) sea.stop();
      sea = Surface(box, '--map-sea', () =>
        onMap() && !box.classList.contains('fb-ingame') && !covered(), water);
    }
    if (!sea) return;
    const scrim = box.querySelector('.fb-whole-scrim');
    if (scrim && !(ground && ground.host === scrim && ground.alive())) {
      if (ground) ground.stop();
      ground = Surface(scrim, '--hive-bg', () =>
        onMap() && box.classList.contains('fb-whole-wash') && !covered(), water);
    }
    watch();
    stir();
  }

  // The light and the shade are worked out of the sea's colour, so they are
  // drawn again when that changes: the sun, the palette, the admin's own
  // colours arriving (a <style> in the head). And when the app comes back
  // from behind another, in case the phone has let the picture go.
  let eyes = null;
  const repaint = () => stir(1);
  const woke = () => { if (!document.hidden) { surfaces().forEach((s) => s.again()); stir(1); } };
  function watch() {
    if (eyes) return;
    eyes = new MutationObserver(repaint);
    eyes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-palette', 'data-theme'] });
    eyes.observe(document.head, { childList: true, subtree: true });
    document.addEventListener('visibilitychange', woke);
  }

  function unmount() {
    if (eyes) { eyes.disconnect(); eyes = null; document.removeEventListener('visibilitychange', woke); }
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    surfaces().forEach((s) => s.stop());
    sea = ground = water = landOf = thingsOf = null;
    until = 0;
    wet = false;
  }
  window.IstSea = { mount, unmount, stir };
})();
