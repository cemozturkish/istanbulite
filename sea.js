/* ══════════════════════════════════════════════════════════════
   THE LAND MOVES THE WATER — sea.js
   On the layered home (project.html, HOME_LAYERS) and THE DESKTOP the sea
   behind the vector map is one flat colour, the palette's own --map-sea,
   and it lies still until a SHORE moves -- a pull between the stops, an
   evening's card, the logo. Then the land pushes the water in front of it
   and drags the water behind it: a swell runs ahead of the leading coast, a
   hollow opens behind the trailing one, the strait is squeezed and spills
   out of both its ends, and it all travels outward, bounces off the other
   shore and dies down to the flat colour again.

   - THE WATER is a small grid (WATER.cells at most) of shallow water: a
     height and a flow per cell. The one thing that ever moves it is that
     the water under a shore must go at that shore's own speed; pushing and
     pulling both fall out of that. It reads where the shores ARE every
     frame (the `land` project.html hands to mount), so it cannot come apart
     from the map, whichever gesture moved it.
   - THE PICTURE is only lines: one WebGL2 quad, clear wherever the water is
     flat, with a line along every crest and every trough. The sea itself
     stays the page's own CSS colour, so it follows the palette, the sun and
     the admin's overrides with nothing to repaint; the two inks are that
     same colour a step lighter and a step darker. Nothing is drawn close
     to a coast: a wave shows once it has left the land.
   - At rest nothing runs at all: no frame is asked for until stir() says a
     shore may have moved.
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
    drag: 0.5,         // the flow's own friction: how soon it all calms down
    level: 0.55,       // how soon a height left standing (the squeezed strait) runs out
    visc: 130,         // how far the water beside a sliding coast is taken along
    vmax: 460,         // a shore never counts as faster than this
    smooth: 0.005,     // what takes the crumbs out from between the rings
    crest: 0.35,       // the line along a wave's top: this share of the way up to white
    trough: 0.87,      // ... and along its bottom: the sea's own colour, this much of it
    bare: 32,          // this close to a coast (px) nothing is drawn at all
    open: 64,          // ... and from here out a wave is drawn in full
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
  // The two inks are that colour's own: never white, never a brown or a black
  // off another token, so a line reads as the water itself catching the light
  // and not as a pen going over it. The crest goes a share of the way it still
  // has to white, so on a pale sea there is hardly one and the troughs carry
  // the picture. The trough is a step down and a little richer, or a warm sea
  // would go gray in it.
  const crestOf = (c) => { const by = 1 + WATER.crest * (1 - Math.max(...c) / 255); return c.map((v) => v * by / 255); };
  const troughOf = (c) => {
    const g = (c[0] + c[1] + c[2]) / 3;
    return c.map((v) => Math.max(0, Math.min(255, (g + (v - g) * 1.4) * WATER.trough)) / 255);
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
      W: 0, H: 0, cell: 8, nx: 0, ny: 0, quiet: 0, acc: 0, data: null,
      cutKey: '', masks: null, layKey: '', pose: null, from: null, vel: null, still: true, ox: 0, oy: 0,
    };
    let eta, p, last, u, v, u2, v2, land, lu, lv, away, phase = 0;

    function size(W, H) {
      if (W === N.W && H === N.H) return;
      N.W = W; N.H = H;
      N.cell = Math.max(5, Math.sqrt((W * H) / WATER.cells));
      N.nx = Math.ceil(W / N.cell) + 2 * WATER.pad;
      N.ny = Math.ceil(H / N.cell) + 2 * WATER.pad;
      const n = N.nx * N.ny;
      [eta, p, last, u, v, u2, v2, land, lu, lv, away] = Array.from({ length: 11 }, () => new Float32Array(n));
      N.data = new Float32Array(n * 4);
      N.layKey = '';
    }
    function calm() {
      if (!N.nx) return;
      [eta, p, last, u, v, N.data].forEach((a) => a.fill(0));
      N.quiet = 0; N.acc = 0; phase = 0;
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
      phase += 2 * Math.PI * WATER.dt / WATER.beat;
      const pulse = 1 + WATER.ring * Math.sin(phase);
      const nx = N.nx, ny = N.ny, c = N.cell, dt = WATER.dt, pad = WATER.pad;
      const g = WATER.speed * WATER.speed * dt / c, nu = Math.min(0.2, WATER.visc * dt / (c * c));
      const damp = Math.exp(-WATER.drag * dt), dv = dt / c;
      const level = Math.exp(-WATER.level * dt);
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

    // How far each cell stands from the nearest land, in cells: two sweeps
    // across the grid, each cell one step further than its nearest neighbour.
    // A cell the coast only half covers starts part of a cell out, so the
    // measure slides with a moving shore instead of stepping.
    function measure() {
      const nx = N.nx, ny = N.ny, D = 1.4142;
      for (let o = 0; o < away.length; o++) away[o] = land[o] > 0.02 ? 1.5 * (1 - land[o]) : 1e3;
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1, o = j * nx + 1; i < nx - 1; i++, o++) {
          away[o] = Math.min(away[o], away[o - 1] + 1, away[o - nx] + 1, away[o - nx - 1] + D, away[o - nx + 1] + D);
        }
      }
      for (let j = ny - 2; j > 0; j--) {
        for (let i = nx - 2, o = j * nx + i; i > 0; i--, o--) {
          away[o] = Math.min(away[o], away[o + 1] + 1, away[o + nx] + 1, away[o + nx + 1] + D, away[o + nx - 1] + D);
        }
      }
    }
    // What the picture needs of each cell: how steep it is, each way, and how
    // much of it may be drawn. A line hugging the coast reads as an outline
    // round the land and not as water, so a wave shows once it has left it.
    function pack() {
      measure();
      const nx = N.nx, ny = N.ny, D = N.data, per = 0.5 / N.cell;
      const from = WATER.bare / N.cell, over = (WATER.open - WATER.bare) / N.cell;
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1, o = j * nx + 1; i < nx - 1; i++, o++) {
          const t = Math.max(0, Math.min(1, (away[o] - from) / over));
          D[o * 4] = (eta[o + 1] - eta[o - 1]) * per;
          D[o * 4 + 1] = (eta[o + nx] - eta[o - nx]) * per;
          D[o * 4 + 2] = t * t * (3 - 2 * t);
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
      else if (n) N.quiet = most < WATER.hush ? N.quiet + 1 : 0;
      if (N.quiet > 6) { calm(); return false; }
      pack();
      return true;
    }
    return { N, size, calm, frame, cut: (L) => readLand(L, 1) };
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
    vec3 water(vec2 px) {
      vec2 g = px / uCell + uPad - 0.5, i = floor(g), f = g - i;
      vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
      vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
      vec2 w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
      vec2 s0 = w0 + w1, s1 = w2 + w3;
      vec2 t0 = (i - 0.5 + w1 / s0) / uGrid, t1 = (i + 1.5 + w3 / s1) / uGrid;
      return (texture(uWater, vec2(t0.x, t0.y)).rgb * s0.x + texture(uWater, vec2(t1.x, t0.y)).rgb * s1.x) * s0.y
           + (texture(uWater, vec2(t0.x, t1.y)).rgb * s0.x + texture(uWater, vec2(t1.x, t1.y)).rgb * s1.x) * s1.y;
    }
    void main() {
      vec3 here = water(at);
      vec2 g = here.xy;
      // How the slope itself turns here, and the way it turns hardest.
      const float E = 2.0;
      vec2 hx = (water(at + vec2(E, 0.0)).xy - g) / E, hy = (water(at + vec2(0.0, E)).xy - g) / E;
      float b = 0.5 * (hx.y + hy.x), mid = 0.5 * (hx.x + hy.y), half_ = 0.5 * (hx.x - hy.y);
      float r = sqrt(half_ * half_ + b * b), k = mid > 0.0 ? mid + r : mid - r;
      vec2 n = abs(hx.x - k) > abs(hy.y - k) ? vec2(-b, hx.x - k) : vec2(hy.y - k, -b);
      n = dot(n, n) > 1e-14 ? normalize(n) : vec2(1.0, 0.0);
      // A crest (k < 0) or a trough is where the slope across it is nothing:
      // that far off, and a line as wide as the wave is high.
      float high = abs(k) / 0.032, off = abs(dot(g, n)) / (abs(k) + 1e-6);
      float wide = 0.35 + 2.0 * (1.0 - exp(-3.0 * high));
      float line = 0.9 * (1.0 - smoothstep(wide - 0.5, wide + 0.5, off)) * smoothstep(0.018, 0.07, high);
      // Under the lines, a breath of the light on the slope between them.
      float lit = dot(g, vec2(23.0, 46.0)), tint = 0.16 * (1.0 - exp(-1.2 * abs(lit)));
      vec4 under = vec4(lit > 0.0 ? uLight : uDark, 1.0) * tint;
      vec4 over = vec4(k < 0.0 ? uLight : uDark, 1.0) * line;
      // Nothing beside the land: see pack().
      color = (over + under * (1.0 - over.a)) * clamp(here.z, 0.0, 1.0);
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
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N.nx, N.ny, 0, gl.RGBA, gl.FLOAT, N.data);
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
  let sea = null, ground = null, water = null, landOf = null;
  let raf = 0, last = 0, scale = DPR;
  const covered = () => !!document.querySelector('.ist-sheet-overlay.open') ||
    document.body.classList.contains('fb-page-on');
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

  function rest() {
    raf = 0;
    if (!water) return;
    water.calm();
    surfaces().forEach((s) => s.clear());
  }
  function tick(now) {
    raf = 0;
    const L = landOf && landOf();
    if (!sea || !L || stuck() || !surfaces().some((s) => s.active())) { rest(); return; }
    const ms = last ? now - last : 1000 / 60;
    last = now;
    paced(ms);
    fit();
    if (!water.frame(L, Math.max(1 / 240, Math.min(0.05, ms / 1000)))) { rest(); return; }
    surfaces().forEach((s) => { if (s.active()) s.draw(); else s.clear(); });
    raf = requestAnimationFrame(tick);
  }
  // A shore may have moved (project.html says so on every frame that places
  // them): wake the water if it did.
  function stir() {
    if (raf || !sea || !landOf || stuck() || !sea.host.clientWidth) return;
    const L = landOf();
    if (!L) return;
    fit();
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
    if (!box || REDUCE || killed()) return;
    if (land) landOf = land;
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
    sea = ground = water = landOf = null;
  }
  window.IstSea = { mount, unmount, stir };
})();
