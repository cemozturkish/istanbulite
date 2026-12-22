/* ══════════════════════════════════════════════════════════════
   THE SEA IS PAINTED, AND THE LAND MOVES IT — sea-brush.js
   On the layered home (project.html, HOME_LAYERS) and THE DESKTOP the
   water behind the vector map is not a flat --map-sea: it is covered edge
   to edge with small brush strokes in the sea's own tones. The ground
   under the whole petek (the logo's wash) is painted the same way, in its
   own --hive-bg.

   It does not drift on its own. The painting lies still until a SHORE
   moves -- a pull between the stops, an evening's card, the logo -- and
   then the land pushes the water in front of it and drags the water behind
   it: a swell runs ahead of the leading coast, a hollow opens behind the
   trailing one, the strait is squeezed and spills out of both its ends, and
   it all travels outward, bounces off the other shore and dies down.

   - THE PAINTING is made once, stroke by stroke (a pool of sprites, each a
     loaded brush drawn bristle by bristle), in tones that are the sea moved
     a little toward something already on the map (the land, the 3D edge, the
     light), read off the box's own --map-* tokens, so it follows the
     palette, the sun and the admin's overrides with no colour of its own.
   - THE WATER is a small grid (WATER.cells at most) of shallow water: a
     height and a flow per cell. The one thing that ever moves it is that
     the water under a shore must go at that shore's own speed; pushing and
     pulling both fall out of that. It reads where the shores ARE every
     frame (the `land` project.html hands to mount), so it cannot come apart
     from the map, whichever gesture moved it.
   - THE PICTURE is one WebGL2 quad: the painting looked up a little way off
     (the paint is carried with the water) and lit by the slope of it.
   - At rest nothing runs at all: no frame is asked for until stir() says a
     shore may have moved.
   - No WebGL2, reduced motion, or a phone that cannot keep up: the same
     painting, standing still.
   - `?deniz=0` turns it off (remembered), `?deniz=1` back on: the same
     pocket A/B map-ink.js carries, for the engine we cannot measure here.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const KILL_KEY = 'ist_sea_brush_off';
  try {
    const q = new URLSearchParams(location.search).get('deniz');
    if (q === '0') localStorage.setItem(KILL_KEY, '1');
    if (q === '1') localStorage.removeItem(KILL_KEY);
  } catch (e) {}
  const killed = () => { try { return localStorage.getItem(KILL_KEY) === '1'; } catch (e) { return false; } };

  // The fine brush: short strokes, laid close in overlapping rows.
  const B = { len: [26, 44], th: [7, 11], bow: 0.14, stepX: 21, stepY: 6, tilt: 0.32 };
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  // The water. Lengths in CSS px, times in seconds.
  const WATER = {
    cells: 5600,       // the grid's size, whatever the screen's
    pad: 5,            // cells past every edge, where a wave dies instead of bouncing
    speed: 230,        // how fast a wave travels
    dt: 1 / 120,       // one step
    train: 15,         // waves shorter than about this many px x 6 fall behind the
                       // long ones, which is what makes rings of them and not one
    push: 1.7,         // the land shoves harder than it moves: the stops are short walks
    drag: 0.7,         // the flow's own friction: how soon it all calms down
    level: 0.55,       // how soon a height left standing (the squeezed strait) runs out
    visc: 700,         // how far the water beside a sliding coast is taken along
    vmax: 720,         // a shore never counts as faster than this
    back: 1.3,         // how soon carried paint finds its place again
    reach: 70,         // the furthest a stroke is carried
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
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => {
    let r = Math.random() * list.reduce((s, x) => s + x[1], 0);
    for (const x of list) { if ((r -= x[1]) <= 0) return x[0]; }
    return list[0][0];
  };

  // ONE brush stroke: lands narrow, opens up, narrows a little at the lift;
  // every bristle leaves its own line, heavy where the brush lands and
  // breaking up into dry streaks where it runs out of paint.
  function paintStroke(len, th, bow, col) {
    const pad = th + 4, h = th * 2 + Math.abs(bow) * len + pad;
    const c = document.createElement('canvas');
    c.width = Math.ceil((len + pad * 2) * DPR); c.height = Math.ceil(h * DPR);
    const g = c.getContext('2d');
    g.scale(DPR, DPR); g.lineCap = 'round'; g.lineJoin = 'round';
    const cy = h / 2, x0 = pad, bend = bow * len * (Math.random() < 0.5 ? -1 : 1);
    const spine = (u) => [x0 + u * len, cy - bend * 4 * u * (1 - u)];
    const norm = (u) => { const dy = -bend * 4 * (1 - 2 * u), m = Math.hypot(len, dy); return [-dy / m, len / m]; };
    const width = (u) => th * (u < 0.15 ? 0.55 + 3 * u : u > 0.85 ? 1 - (u - 0.85) * 2 : 1);
    // A soft underpaint, so the bristles sit on paint rather than on nothing.
    g.fillStyle = rgba(col, 0.55);
    g.beginPath();
    for (let i = 0; i <= 20; i++) { const u = i / 20, p = spine(u), nn = norm(u), w = width(u) * 0.42; g.lineTo(p[0] + nn[0] * w, p[1] + nn[1] * w); }
    for (let i = 20; i >= 0; i--) { const u = i / 20, p = spine(u), nn = norm(u), w = width(u) * 0.42; g.lineTo(p[0] - nn[0] * w, p[1] - nn[1] * w); }
    g.fill();
    const n = Math.round(th * 2.4);
    for (let k = 0; k < n; k++) {
      const f = (k / (n - 1) - 0.5) + rnd(-0.03, 0.03);
      const load = rnd(0.55, 1), runOut = rnd(0.55, 1.05), shade = rnd(-0.035, 0.035);
      const bc = shade > 0 ? mix(col, [255, 255, 255], shade) : mix(col, [0, 0, 0], -shade);
      g.lineWidth = rnd(0.7, 1.7);
      const start = Math.abs(f) * rnd(0, 0.12);
      let prev = null;
      for (let i = 0; i <= 24; i++) {
        const u = start + (i / 24) * (1 - start - rnd(0, 0.05));
        const p0 = spine(u), nn = norm(u), w = width(u);
        const p = [p0[0] + nn[0] * f * w, p0[1] + nn[1] * f * w];
        const a = load * (u < runOut ? 1 - u * 0.35 : Math.random() < 0.4 ? 0.35 : 0);
        if (prev && a > 0.02) {
          g.strokeStyle = rgba(bc, Math.min(1, a));
          g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(p[0], p[1]); g.stroke();
        }
        prev = p;
      }
    }
    return { img: c, w: c.width / DPR, h: c.height / DPR, ox: x0, oy: cy };
  }

  // Which way a stroke leans where it lies: a long swell across the sea.
  const lean = (x, y) => B.tilt * (Math.sin(x / 70 + y / 110) * 0.6 + Math.sin(y / 45 - x / 160) * 0.4);

  // The three tones a surface is painted in, off its own tokens.
  function tokens(el, keys) {
    const st = getComputedStyle(el);
    const sea = hex(st.getPropertyValue(keys.base)) || hex(st.backgroundColor);
    if (!sea) return null;
    const land = hex(st.getPropertyValue(keys.light)) || sea;
    const edge = hex(st.getPropertyValue(keys.dark)) || mix(sea, [0, 0, 0], 0.4);
    return { sea, land, edge, key: sea.join() + '|' + land.join() + '|' + edge.join() };
  }

  // ── The painting ──
  // Every stroke of it, onto one canvas W x H CSS px at `scale`.
  function paint(ctx, tk, W, H, scale) {
    // A bigger brush for a bigger wall: the stroke count goes with the
    // area, so past a phone's the brush grows instead (up to 1.8x).
    const k = Math.min(1.8, Math.max(1, Math.sqrt((W * H) / 400000)));
    const sea = tk.sea, white = [255, 255, 255];
    const T = [
      [sea, 4], [mix(sea, white, 0.05), 3], [mix(sea, tk.land, 0.2), 2],
      [mix(sea, tk.edge, 0.06), 3], [mix(sea, tk.edge, 0.11), 1.2], [mix(sea, white, 0.1), 0.9],
    ];
    const pool = [];
    for (let i = 0; i < 90; i++) pool.push(paintStroke(rnd(B.len[0], B.len[1]) * k, rnd(B.th[0], B.th[1]) * k, B.bow * rnd(0.3, 1), pick(T)));
    // Laid brick-wise on a jittered grid, each row overlapping the last,
    // so no paper shows between them.
    const strokes = [];
    for (let y = -12 * k, row = 0; y < H + 12 * k; y += B.stepY * k, row++) {
      for (let x = -60 * k + (row % 2) * B.stepX * k / 2 + rnd(-6, 6); x < W + 30 * k; x += B.stepX * k * rnd(0.8, 1.15)) {
        strokes.push({ s: pool[(Math.random() * pool.length) | 0], x: x + rnd(-4, 4), y: y + rnd(-2, 2), flip: Math.random() < 0.5 });
      }
    }
    strokes.sort(() => Math.random() - 0.5);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = rgba(mix(sea, tk.edge, 0.03), 1);
    ctx.fillRect(0, 0, W, H);
    strokes.forEach(({ s, x, y, flip }) => {
      const a = lean(x, y), ca = Math.cos(a) * scale, sa = Math.sin(a) * scale;
      ctx.setTransform(ca, sa, -sa, ca, x * scale, y * scale);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(s.img, -s.ox, -s.oy, s.w, s.h);
    });
  }

  // ── The water ──
  // Shallow water on a staggered grid: `eta` the height in each cell (as a
  // share of the depth), `u` / `v` the flow through the faces between them
  // in px/s, `dx` / `dy` how far the paint in a cell has been carried.
  // Under a shore the flow IS the shore's velocity, and that one rule is the
  // whole of the pushing and the pulling: in front of a moving coast water
  // piles up because it is let in and cannot get out, behind it a hollow
  // opens, and along its sides `visc` drags a skirt of water with it.
  function Water() {
    const N = {
      W: 0, H: 0, cell: 8, nx: 0, ny: 0, quiet: 0, acc: 0, data: null,
      cutKey: '', masks: null, layKey: '', pose: null, from: null, vel: null, still: true, ox: 0, oy: 0,
    };
    let eta, p, last, u, v, u2, v2, dx, dy, land, lu, lv;

    function size(W, H) {
      if (W === N.W && H === N.H) return;
      N.W = W; N.H = H;
      N.cell = Math.max(7, Math.sqrt((W * H) / WATER.cells));
      N.nx = Math.ceil(W / N.cell) + 2 * WATER.pad;
      N.ny = Math.ceil(H / N.cell) + 2 * WATER.pad;
      const n = N.nx * N.ny;
      [eta, p, last, u, v, u2, v2, dx, dy, land, lu, lv] = Array.from({ length: 12 }, () => new Float32Array(n));
      N.data = new Float32Array(n * 4);
      N.layKey = '';
    }
    function calm() {
      if (!N.nx) return;
      [eta, p, last, u, v, dx, dy, N.data].forEach((a) => a.fill(0));
      N.quiet = 0; N.acc = 0;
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
        out[side] = soften(a, w, h);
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
      let far = 0, fresh = false;
      const cutKey = [L.id, L.s.toFixed(4), N.cell].join('|');
      if (cutKey !== N.cutKey) { N.cutKey = cutKey; N.masks = cut(L); }
      const layKey = [cutKey, L.x.toFixed(1), L.y.toFixed(1), N.nx, N.ny].join('|');
      if (layKey !== N.layKey) {
        // A new layout is not a movement: the map is somewhere else, it
        // did not travel there.
        N.layKey = layKey; N.pose = null; fresh = true;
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
      // Standing, it is laid once more with no speed left in it.
      if (!far && (fresh || !N.still)) lay(1);
      N.still = !far;
      return far;
    }
    // The land laid into the grid `k` of the way from where it was to where
    // it is.
    function lay(k) {
      const M = N.masks, c = N.cell, nx = N.nx, V = N.vel;
      const at = (side, i) => { const b = N.pose[side][i], a = N.from ? N.from[side][i] : b; return a + (b - a) * k; };
      const wx = N.ox + at('w', 0), wy = N.oy + at('w', 1), ex = N.ox + at('e', 0), ey = N.oy + at('e', 1);
      for (let j = 0, o = 0; j < N.ny; j++) {
        const y = (j - WATER.pad + 0.5) * c;
        for (let i = 0; i < nx; i++, o++) {
          const x = (i - WATER.pad + 0.5) * c;
          const a = sample(M, 'w', x - wx, y - wy), b = sample(M, 'e', x - ex, y - ey), m = a + b;
          land[o] = m < 1 ? m : 1;
          if (m > 0.01) {
            lu[o] = (a * V.w[0] + b * V.e[0]) / m;
            lv[o] = (a * V.w[1] + b * V.e[1]) / m;
          } else { lu[o] = 0; lv[o] = 0; }
        }
      }
    }

    function step() {
      const nx = N.nx, ny = N.ny, c = N.cell, dt = WATER.dt, pad = WATER.pad;
      const g = WATER.speed * WATER.speed * dt / c, nu = Math.min(0.2, WATER.visc * dt / (c * c));
      const damp = Math.exp(-WATER.drag * dt), dv = dt / c;
      const back = Math.exp(-WATER.back * dt), level = Math.exp(-WATER.level * dt);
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
          if (mu > 0) a += (0.5 * (lu[o] + lu[o - 1]) - a) * Math.min(1, mu * 1.6);
          if (mv > 0) b += (0.5 * (lv[o] + lv[o - nx]) - b) * Math.min(1, mv * 1.6);
          u2[o] = a; v2[o] = b;
        }
      }
      let t = u; u = u2; u2 = t; t = v; v = v2; v2 = t;
      let most = 0;
      for (let j = 1; j < ny - 1; j++) {
        const ey = Math.min(j, ny - 1 - j);
        for (let i = 1, o = j * nx + 1; i < nx - 1; i++, o++) {
          let h = eta[o] - dv * (u[o + 1] - u[o] + v[o + nx] - v[o]) + 0.007 * (p[o - 1] + p[o + 1] + p[o - nx] + p[o + nx] - 4 * p[o]);
          const e = Math.min(ey, i, nx - 1 - i);
          if (e <= pad) { const s = 1 - 0.09 * (1 - e / (pad + 1)); h *= s; u[o] *= s; v[o] *= s; }
          // Water has no height under the land; it only has to be there.
          // Between a coast and the open sea it settles faster too, or the
          // narrow of the strait holds what was squeezed into it for good.
          const m = land[o];
          h *= m > 0.6 ? 0.94 : level * (1 - 0.03 * m);
          eta[o] = h;
          const fx = 0.5 * (u[o] + u[o + 1]), fy = 0.5 * (v[o] + v[o + nx]);
          dx[o] = (dx[o] + fx * dt) * back;
          dy[o] = (dy[o] + fy * dt) * back;
          const e2 = Math.abs(h) * 60 + Math.abs(dx[o]) + Math.abs(dy[o]);
          if (e2 > most) most = e2;
        }
      }
      return most;
    }

    // What the picture needs of each cell: how far the paint has gone, the
    // height, and how much its slope faces the light (up and to the left).
    function pack() {
      const nx = N.nx, ny = N.ny, D = N.data, R = WATER.reach;
      for (let j = 0, o = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++, o++) {
          const p = o * 4, x = dx[o], y = dy[o], l = Math.sqrt(x * x + y * y), k = l > 0.01 ? R * Math.tanh(l / R) / l : 1;
          D[p] = x * k; D[p + 1] = y * k; D[p + 2] = eta[o];
          D[p + 3] = i && j && i < nx - 1 && j < ny - 1
            ? (eta[o + 1] - eta[o - 1]) * 0.45 + (eta[o + nx] - eta[o - nx]) * 0.89 : 0;
        }
      }
    }

    // One frame. Answers false once the sea has gone quiet again.
    function frame(L, dt) {
      const far = readLand(L, dt);
      N.acc = Math.min(0.05, N.acc + dt);
      const n = Math.floor(N.acc / WATER.dt);
      N.acc -= n * WATER.dt;
      let most = 0;
      for (let i = 1; i <= n; i++) {
        // A shore leaving the screen crosses more than a cell a frame, so
        // it is walked there step by step with the water.
        if (far && (i === 1 || far > N.cell * 0.25)) lay(i / n);
        most = step();
      }
      if (far) N.quiet = 0;
      else if (n) N.quiet = most < 0.8 ? N.quiet + 1 : 0;
      if (N.quiet > 6) { calm(); return false; }
      pack();
      return true;
    }
    return { N, size, calm, frame, cut: (L) => readLand(L, 1) };
  }

  const VERT = `#version 300 es
    in vec2 p; uniform vec2 uSize; out vec2 at;
    void main() { at = (p * vec2(0.5, -0.5) + 0.5) * uSize; gl_Position = vec4(p, 0.0, 1.0); }`;
  // The grid is read with a cubic (four bilinear looks), or its cells show
  // as facets in the light.
  const FRAG = `#version 300 es
    precision highp float;
    uniform sampler2D uPaint, uWater;
    uniform vec2 uSize, uGrid; uniform float uCell, uPad;
    uniform vec3 uSea, uLight, uDark;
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
    void main() {
      vec4 w = water(at);
      vec3 c = texture(uPaint, (at - w.xy) / uSize).rgb;
      // The light is laid on with the same brush: a stroke that stands out
      // of the painting takes more of it than one that does not.
      float grain = 1.0 + clamp(dot(c - uSea, vec3(5.0)), -0.45, 0.45);
      // Bent, so a low ripple far out still shows beside the swell that is
      // breaking on the coast; and nothing at all below a hair, so the sea
      // goes quiet rather than shimmering to a stop.
      float lit = w.a * 3.2 + w.b * 0.45, a = max(abs(lit) - 0.004, 0.0);
      a = 1.0 - exp(-2.1 * pow(a, 0.72));
      c = lit > 0.0 ? mix(c, uLight, a * 0.72 * grain) : mix(c, uDark, a * 0.72 * (2.0 - grain));
      color = vec4(c, 1.0);
    }`;

  // ── One painted surface ──
  // A canvas filling `host`, its tones read off three tokens on `tokenEl`.
  // It draws the shared water while `active()` says it is seen, and is the
  // painting alone the rest of the time.
  function Surface(host, tokenEl, keys, active, water) {
    const canvas = document.createElement('canvas');
    canvas.className = 'fb-sea';
    canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);
    const S = { host, canvas, active, W: 0, H: 0, key: '', tk: null, scale: DPR, moving: false, gl: null, at: {} };
    if (!REDUCE) {
      try { S.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); } catch (e) {}
    }

    function program() {
      const gl = S.gl;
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
      S.at = {};
      ['uPaint', 'uWater', 'uSize', 'uGrid', 'uCell', 'uPad', 'uSea', 'uLight', 'uDark'].forEach((n) => { S.at[n] = gl.getUniformLocation(pr, n); });
      S.tex = [0, 1].map((unit) => {
        const t = gl.createTexture(), wrap = unit ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
        return t;
      });
      gl.uniform1i(S.at.uPaint, 0);
      gl.uniform1i(S.at.uWater, 1);
      return true;
    }
    if (S.gl && !program()) {
      // A canvas that has been asked for WebGL can never be a 2D one.
      S.gl = null;
      const c = canvas.cloneNode(false);
      canvas.replaceWith(c);
      S.canvas = c;
    }

    function build() {
      const tk = tokens(tokenEl, keys), W = host.clientWidth, H = host.clientHeight;
      if (!tk || !W || !H) return;
      Object.assign(S, { key: tk.key, tk, W, H });
      const w = Math.round(W * S.scale), h = Math.round(H * S.scale);
      S.canvas.width = w; S.canvas.height = h;
      if (!S.gl) { paint(S.canvas.getContext('2d'), tk, W, H, S.scale); return; }
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      paint(c.getContext('2d'), tk, W, H, S.scale);
      const gl = S.gl;
      if (gl.isContextLost()) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      c.width = c.height = 0;   // the texture has it now
      draw();
    }

    function draw() {
      const gl = S.gl, N = water.N;
      if (!gl || !S.tk || gl.isContextLost()) return;
      water.size(S.W, S.H);
      gl.viewport(0, 0, S.canvas.width, S.canvas.height);
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N.nx, N.ny, 0, gl.RGBA, gl.FLOAT, N.data);
      const f = (c) => c.map((x) => x / 255);
      gl.uniform2f(S.at.uSize, S.W, S.H);
      gl.uniform2f(S.at.uGrid, N.nx, N.ny);
      gl.uniform1f(S.at.uCell, N.cell);
      gl.uniform1f(S.at.uPad, WATER.pad);
      gl.uniform3fv(S.at.uSea, f(S.tk.sea));
      gl.uniform3fv(S.at.uLight, f(mix(S.tk.sea, [255, 255, 255], 0.5)));
      gl.uniform3fv(S.at.uDark, f(mix(S.tk.sea, S.tk.edge, 0.6)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // The palette moved (the sun, a switch, the admin's preview) or the box
    // did: paint it again.
    function check() {
      const tk = tokens(tokenEl, keys);
      if (tk && (tk.key !== S.key || host.clientWidth !== S.W || host.clientHeight !== S.H)) build();
    }
    const lost = (e) => e.preventDefault();
    const back = () => { if (program()) build(); };
    S.canvas.addEventListener('webglcontextlost', lost);
    S.canvas.addEventListener('webglcontextrestored', back);
    build();
    return {
      host, S, draw, check, build, active,
      alive: () => S.canvas.isConnected,
      stop() {
        S.canvas.removeEventListener('webglcontextrestored', back);
        const ext = S.gl && S.gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
        S.canvas.remove();
      },
    };
  }

  // The two surfaces on the layered home: the SEA under the vector map, and
  // the GROUND under the whole petek (the logo's wash, #fb-whole-scrim),
  // which is the map's land tone -- the same ladder, one step down it. One
  // water moves both, so a swell the leaving shores raised runs on across
  // the ground as it comes up over the sea.
  let sea = null, ground = null, water = null, landOf = null;
  let raf = 0, last = 0, watch = 0;
  const covered = () => !!document.querySelector('.ist-sheet-overlay.open') ||
    document.body.classList.contains('fb-page-on');
  const surfaces = () => [sea, ground].filter(Boolean);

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
    if (pace.level === 1 && DPR > 1) surfaces().forEach((s) => { s.S.scale = 1; s.build(); });
    else pace.list = null;
  }
  const stuck = () => pace.level > 1 || (pace.level === 1 && DPR <= 1);

  function rest() {
    raf = 0;
    if (!water) return;
    water.calm();
    surfaces().forEach((s) => s.draw());
  }
  function tick(now) {
    raf = 0;
    const L = landOf && landOf();
    if (!sea || !L || stuck() || !surfaces().some((s) => s.active())) { rest(); return; }
    const ms = last ? now - last : 1000 / 60;
    last = now;
    paced(ms);
    water.size(sea.S.W, sea.S.H);
    if (!water.frame(L, Math.max(1 / 240, Math.min(0.05, ms / 1000)))) { rest(); return; }
    surfaces().forEach((s) => { if (s.active()) s.draw(); });
    raf = requestAnimationFrame(tick);
  }
  // A shore may have moved (project.html says so on every frame that places
  // them): wake the water if it did.
  function stir() {
    if (raf || !sea || !sea.S.gl || !landOf || stuck() || !sea.S.W) return;
    const L = landOf();
    if (!L) return;
    water.size(sea.S.W, sea.S.H);
    const P = water.N.pose;
    if (P && ['w', 'e'].every((k) => Math.abs(L[k][0] - P[k][0]) < 0.3 && Math.abs(L[k][1] - P[k][1]) < 0.3)) return;
    if (!P) { water.cut(L); return; }     // the first look: where they stand, not a move
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  // `land()` answers where the two shores are now, or null: { id, view,
  // paths, clip, s, x, y, w: [x, y], e: [x, y] } -- the drawing (its own
  // pixels), its scale and corner on the box, and each shore's offset in px.
  function mount(box, land) {
    if (!box || killed()) return;
    if (land) landOf = land;
    if (!water) water = Water();
    // The layered home (a phone) or THE DESKTOP's vector map: both stand
    // on the painted sea.
    const onMap = () => box.classList.contains('fb-layers') || box.classList.contains('fb-dvmap');
    if (!(sea && sea.host === box && sea.alive())) {
      if (sea) sea.stop();
      sea = Surface(box, box, { base: '--map-sea', light: '--map-land', dark: '--map-edge' }, () =>
        onMap() && !box.classList.contains('fb-ingame') && !covered(), water);
    }
    const scrim = box.querySelector('.fb-whole-scrim');
    if (scrim && !(ground && ground.host === scrim && ground.alive())) {
      if (ground) ground.stop();
      ground = Surface(scrim, scrim, { base: '--hive-bg', light: '--map-sea', dark: '--map-edge' }, () =>
        onMap() && box.classList.contains('fb-whole-wash') && !covered(), water);
    }
    // Once a second, at rest or not: is it still the palette and the box it
    // was painted for?
    if (!watch) watch = setInterval(() => { if (!document.hidden) surfaces().forEach((s) => s.check()); }, 1000);
    stir();
  }

  function unmount() {
    if (raf) cancelAnimationFrame(raf);
    if (watch) clearInterval(watch);
    raf = watch = 0;
    surfaces().forEach((s) => s.stop());
    sea = ground = water = landOf = null;
  }
  // Back from the background: some engines hand the canvas back empty.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf) surfaces().forEach((s) => s.draw()); });

  window.IstSeaBrush = { mount, unmount, stir };
})();
