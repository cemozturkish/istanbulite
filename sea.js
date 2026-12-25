/* ══════════════════════════════════════════════════════════════
   THE LAND MOVES THE WATER — sea.js
   On the layered home (project.html, HOME_LAYERS) and THE DESKTOP the sea
   behind the vector map is one flat colour, the palette's own --map-sea,
   and it lies still until a SHORE moves -- a pull between the stops, an
   evening's card, the logo. Then the land pushes the water in front of it
   and drags the water behind it: a swell runs ahead of the leading coast, a
   hollow opens behind the trailing one, the strait is squeezed and spills
   out of both its ends, and it all travels outward, bounces off the other
   shore and dies down to the flat colour again. So does everything else
   that stands ON the sea (THE THINGS): a page rising from the foot of the
   screen pushes the water up in front of it and draws it back down when it
   goes, and what comes up out of nowhere (a card, a hexagon of the petek)
   sends a ring out from where it surfaced.

   - THE WATER is a small grid (WATER.cells at most) of shallow water: a
     height and a flow per cell. The one thing that ever moves it is that
     the water under a shore, or under a thing, must go at its own speed;
     pushing and pulling both fall out of that. It reads where they ARE
     every frame (the `land` and `things` project.html hands to mount), so
     it cannot come apart from the screen, whichever gesture or transition
     moved it.
   - THE PICTURE is only lines: one WebGL2 quad, clear wherever the water is
     flat, with a line along every crest and every trough. The sea itself
     stays the page's own CSS colour, so it follows the palette, the sun and
     the admin's overrides with nothing to repaint; the two inks are that
     same colour a step lighter and a step darker.
   - At rest nothing runs at all: no frame is asked for until stir() says
     something may be moving. Then it looks for a moment, and only steps
     the water if something really did.
   - No WebGL2, reduced motion, or a phone that cannot keep up: the flat
     colour.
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
    crest: 0.2,        // the line along a wave's top: this share of the way up to white
    trough: 0.93,      // ... and along its bottom: the sea's own colour, this much of it
    hush: 0.007,       // a height nobody can see any more: below it the sea is flat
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
  // The two inks are that colour itself, a small step lighter and the same
  // small step darker: pushed further, the lines beside a coast read as white
  // and dark brown ones drawn round the land. The crest goes a share of the
  // way it still has to white, so on a pale sea there is hardly one and the
  // troughs carry the picture. The trough is a hair richer than the sea, or a
  // warm sea goes gray in it; much richer and it goes orange.
  const crestOf = (c) => { const by = 1 + WATER.crest * (1 - Math.max(...c) / 255); return c.map((v) => v * by / 255); };
  const troughOf = (c) => {
    const g = (c[0] + c[1] + c[2]) / 3;
    return c.map((v) => Math.max(0, Math.min(255, (g + (v - g) * 1.15) * WATER.trough)) / 255);
  };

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
    };
    let eta, p, last, u, v, u2, v2, land, lu, lv, coast, cu, cv, phase = 0;
    let stale = true;             // the shores have to be laid again
    const afloat = new Map();     // the things, by id

    function size(W, H) {
      if (W === N.W && H === N.H) return;
      N.W = W; N.H = H;
      N.cell = Math.max(5, Math.sqrt((W * H) / WATER.cells));
      N.nx = Math.ceil(W / N.cell) + 2 * WATER.pad;
      N.ny = Math.ceil(H / N.cell) + 2 * WATER.pad;
      const n = N.nx * N.ny;
      [eta, p, last, u, v, u2, v2, land, lu, lv, coast, cu, cv] = Array.from({ length: 13 }, () => new Float32Array(n));
      N.data = new Float32Array(n * 2);
      N.layKey = '';
    }
    function calm() {
      if (!N.nx) return;
      [eta, p, last, u, v, N.data].forEach((a) => a.fill(0));
      N.quiet = 7; N.acc = 0; phase = 0;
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

    // What the picture needs of each cell: how steep it is, each way.
    function pack() {
      const nx = N.nx, ny = N.ny, D = N.data, per = 0.5 / N.cell;
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1, o = j * nx + 1; i < nx - 1; i++, o++) {
          D[o * 2] = (eta[o + 1] - eta[o - 1]) * per;
          D[o * 2 + 1] = (eta[o + nx] - eta[o - nx]) * per;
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
      pack();
      return true;
    }
    return { N, size, calm, frame };
  }

  const VERT = `#version 300 es
    in vec2 p; uniform vec2 uSize; out vec2 at;
    void main() { at = (p * vec2(0.5, -0.5) + 0.5) * uSize; gl_Position = vec4(p, 0.0, 1.0); }`;
  // The water is DRAWN, in the map's own hand: a pale line along the top of
  // every wave and a dark one along the bottom, as wide as the wave is high,
  // so a ring thins out as it travels and is gone. The grid holds the slope
  // and is read with a cubic (four bilinear looks), or its cells would show
  // as corners in the lines.
  const FRAG = `#version 300 es
    precision highp float;
    uniform sampler2D uWater;
    uniform vec2 uGrid; uniform float uCell, uPad;
    uniform vec3 uLight, uDark;
    in vec2 at; out vec4 color;
    vec2 water(vec2 px) {
      vec2 g = px / uCell + uPad - 0.5, i = floor(g), f = g - i;
      vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
      vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
      vec2 w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
      vec2 s0 = w0 + w1, s1 = w2 + w3;
      vec2 t0 = (i - 0.5 + w1 / s0) / uGrid, t1 = (i + 1.5 + w3 / s1) / uGrid;
      return (texture(uWater, vec2(t0.x, t0.y)).rg * s0.x + texture(uWater, vec2(t1.x, t0.y)).rg * s1.x) * s0.y
           + (texture(uWater, vec2(t0.x, t1.y)).rg * s0.x + texture(uWater, vec2(t1.x, t1.y)).rg * s1.x) * s1.y;
    }
    void main() {
      vec2 g = water(at);
      // How the slope itself turns here, and the way it turns hardest.
      const float E = 2.0;
      vec2 hx = (water(at + vec2(E, 0.0)) - g) / E, hy = (water(at + vec2(0.0, E)) - g) / E;
      float b = 0.5 * (hx.y + hy.x), mid = 0.5 * (hx.x + hy.y), half_ = 0.5 * (hx.x - hy.y);
      float r = sqrt(half_ * half_ + b * b), k = mid > 0.0 ? mid + r : mid - r;
      vec2 n = abs(hx.x - k) > abs(hy.y - k) ? vec2(-b, hx.x - k) : vec2(hy.y - k, -b);
      n = dot(n, n) > 1e-14 ? normalize(n) : vec2(1.0, 0.0);
      // A crest (k < 0) or a trough is where the slope across it is nothing:
      // that far off, and a line as wide as the wave is high.
      float high = abs(k) / 0.032, off = abs(dot(g, n)) / (abs(k) + 1e-6);
      float wide = 0.35 + 2.0 * (1.0 - exp(-3.0 * high));
      float line = 0.9 * (1.0 - smoothstep(wide - 0.5, wide + 0.5, off)) * smoothstep(0.018, 0.11, high);
      // Under the lines, a breath of the light on the slope between them.
      float lit = dot(g, vec2(23.0, 46.0)), tint = 0.16 * (1.0 - exp(-1.2 * abs(lit)));
      vec4 under = vec4(lit > 0.0 ? uLight : uDark, 1.0) * tint;
      vec4 over = vec4(k < 0.0 ? uLight : uDark, 1.0) * line;
      color = over + under * (1.0 - over.a);
    }`;

  // ── One surface ──
  // A clear canvas over `host`'s own flat colour. It draws the shared
  // water's lines while `active()` says it is seen, in two steps of that
  // colour (`token`); the rest of the time there is nothing on it.
  function Surface(host, token, active, water) {
    const canvas = document.createElement('canvas');
    canvas.className = 'fb-sea';
    canvas.setAttribute('aria-hidden', 'true');
    let gl = null, at = {};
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
      ['uSize', 'uGrid', 'uCell', 'uPad', 'uLight', 'uDark'].forEach((n) => { at[n] = gl.getUniformLocation(pr, n); });
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
        .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      return true;
    }
    if (!gl || !program()) return null;
    host.insertBefore(canvas, host.firstChild);

    function draw() {
      if (gl.isContextLost()) return;
      const N = water.N, tone = toneOf(host, token);
      if (!N.W || !tone) return;
      const w = Math.round(N.W * scale), h = Math.round(N.H * scale);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, N.nx, N.ny, 0, gl.RG, gl.FLOAT, N.data);
      gl.uniform2f(at.uSize, N.W, N.H);
      gl.uniform2f(at.uGrid, N.nx, N.ny);
      gl.uniform1f(at.uCell, N.cell);
      gl.uniform1f(at.uPad, WATER.pad);
      gl.uniform3fv(at.uLight, crestOf(tone));
      gl.uniform3fv(at.uDark, troughOf(tone));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function clear() {
      if (gl.isContextLost()) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    const lost = (e) => e.preventDefault();
    const back = () => { program(); };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', back);
    return {
      host, draw, clear, active,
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
  // half the resolution, and then not at all. The median of a run of frames,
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
  const stuck = () => pace.level > 1 || (pace.level === 1 && DPR <= 1);

  function dry() {
    if (!wet) return;
    wet = false;
    surfaces().forEach((s) => s.clear());
  }
  function rest() {
    raf = 0;
    if (water) water.calm();
    dry();
  }
  function tick(now) {
    raf = 0;
    const L = landOf && landOf();
    if (!sea || !L || stuck() || !surfaces().some((s) => s.active())) { rest(); return; }
    const ms = last ? now - last : 1000 / 60;
    last = now;
    fit();
    if (water.frame(L, thingsOf ? thingsOf() : [], Math.max(1 / 240, Math.min(0.05, ms / 1000)))) {
      paced(ms);
      wet = true;
      surfaces().forEach((s) => { if (s.active()) s.draw(); else s.clear(); });
    } else {
      dry();
      if (now > until) return;
    }
    raf = requestAnimationFrame(tick);
  }
  // Something may be moving (project.html says so on every frame that places
  // a shore, and whenever a page, a card or a sheet comes or goes): keep an
  // eye on the sea for `ms`. Looking costs next to nothing; the water itself
  // only runs once something has really moved.
  function stir(ms) {
    if (!sea || !landOf || stuck() || !sea.host.clientWidth) return;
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
    if (!box || REDUCE || killed()) return;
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
    stir();
  }

  function unmount() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    surfaces().forEach((s) => s.stop());
    sea = ground = water = landOf = thingsOf = null;
    until = 0;
    wet = false;
  }
  window.IstSea = { mount, unmount, stir };
})();
