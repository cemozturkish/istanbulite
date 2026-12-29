// ══════════════════════════════════════════════════════════════
// game-feel.js — sound, touch, particles and the climb: ONE feel for the
// whole app. All five games load it, and project.html does for the week's
// and month's results (edition-notice.js).
// Declares REDUCED, wait, Sfx, buzz, Fx, centerOf, soundButton,
// mountSpeaker and climbCard for the page.
//
// The same thing sounds the same everywhere:
//   tap   a key or a button        pick  a card chosen, a step higher each time
//   pass  a card put back          flip  cards turned over or shuffled
//   tick  a count, a place passed  hit   something found
//   miss  something wrong          win / lose   the game is over
// ──────────────────────────────────────────────────────────────
// Everything here is decoration on top of the game and never decides
// anything: a press is answered, scored and saved exactly as before.
// Under prefers-reduced-motion nothing moves (REDUCED); a phone with
// no Web Audio stays silent; a page with no Haptics plugin buzzes
// through navigator.vibrate where there is one (Android) or not at all.
const REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// ── Sound: synthesised, so there are no files to fetch. Off is kept
// per browser (ist_game_sfx) and is the speaker in the top corner.
const Sfx = (() => {
  const KEY = 'ist_game_sfx';
  let on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  let ctx = null, master = null, noiseBuf = null;
  function ac() {
    if (!on) return null;
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try {
        ctx = new C();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }
  function tone(f, at, dur, o) {
    const c = ac(); if (!c) return;
    o = o || {};
    const t = c.currentTime + at;
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.16, t + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.03);
  }
  // A card turning: a short breath of filtered noise.
  function swish(at, dur, vol) {
    const c = ac(); if (!c) return;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.2), c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + at;
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf;
    bp.type = 'bandpass'; bp.frequency.setValueAtTime(1800, t); bp.frequency.exponentialRampToValueAtTime(4200, t + dur); bp.Q.value = 0.9;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.02);
  }
  const semi = (f, n) => f * Math.pow(2, n / 12);
  const SOUNDS = {
    tap:  () => tone(620, 0, 0.06, { type: 'triangle', vol: 0.07 }),
    flip: () => swish(0, 0.11, 0.1),
    // A find: a major arpeggio, a step higher with every find in a row.
    hit:  (k) => { const b = semi(523.25, 2 * Math.min(k || 0, 5));
      tone(b, 0, 0.13, { type: 'triangle' }); tone(semi(b, 4), 0.07, 0.14, { type: 'triangle' });
      tone(semi(b, 7), 0.14, 0.26, { type: 'triangle', vol: 0.18 }); },
    gem:  (k) => { tone(semi(1046.5, 2 * (k || 0)), 0, 0.18, { vol: 0.1 }); tone(semi(1568, 2 * (k || 0)), 0.04, 0.2, { vol: 0.05 }); },
    miss: () => { tone(220, 0, 0.32, { type: 'sawtooth', vol: 0.07, to: 92 }); tone(110, 0.01, 0.34, { type: 'square', vol: 0.035, to: 55 }); },
    tick: (k) => tone(semi(660, k || 0), 0, 0.06, { type: 'triangle', vol: 0.05 }),
    // A card picked: a short rising pair, a step higher with each pick.
    pick: (k) => { const b = semi(587.3, 2 * (k || 0)); swish(0, 0.1, 0.07);
      tone(b, 0.01, 0.1, { type: 'triangle', vol: 0.12 }); tone(semi(b, 5), 0.07, 0.16, { type: 'triangle', vol: 0.12 }); },
    // A card passed: a swish and a soft low note.
    pass: () => { swish(0, 0.13, 0.09); tone(330, 0.02, 0.12, { type: 'sine', vol: 0.05, to: 262 }); },
    star: (k) => { tone(semi(784, 4 * (k || 0)), 0, 0.22, { type: 'triangle', vol: 0.15 }); tone(semi(1568, 4 * (k || 0)), 0.03, 0.2, { vol: 0.05 }); },
    win:  () => [0, 4, 7, 12, 16].forEach((n, k) => tone(semi(523.25, n), k * 0.085, 0.34, { type: 'triangle', vol: 0.13 })),
    lose: () => [0, -3, -7].forEach((n, k) => tone(semi(392, n), k * 0.17, 0.36, { type: 'triangle', vol: 0.1 })),
  };
  return {
    // Before the page has been touched the browser holds every sound back
    // and lets them all go at the first press: such a sound is not made.
    play(name, k) { if (!on || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; try { if (SOUNDS[name]) SOUNDS[name](k); } catch (e) {} },
    unlock() { ac(); },
    get on() { return on; },
    set(v) {
      on = !!v;
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
      if (!on && ctx) { try { ctx.suspend(); } catch (e) {} }
    },
  };
})();

// ── Touch: the app's Haptics plugin where it is installed (the game is
// an iframe of the app's own page, so it is the parent's Capacitor),
// navigator.vibrate otherwise.
function buzz(kind) {
  try {
    const cap = window.Capacitor || (window.parent && window.parent !== window && window.parent.Capacitor);
    const H = cap && cap.Plugins && cap.Plugins.Haptics;
    if (H) {
      // Wrong is the one that must be felt: the phone's own error, then a thud.
      if (kind === 'miss') { H.notification({ type: 'ERROR' }); setTimeout(() => H.impact({ style: 'HEAVY' }), 260); }
      else if (kind === 'win') H.notification({ type: 'SUCCESS' });
      else H.impact({ style: kind === 'hit' ? 'MEDIUM' : 'LIGHT' });
      return;
    }
    if (navigator.vibrate) navigator.vibrate(kind === 'miss' ? [60, 45, 60, 45, 110] : kind === 'win' ? [20, 40, 20, 40, 60] : 14);
  } catch (e) {}
}

// ── Particles: one canvas over the page, drawn only while something is
// flying. Colours are the palette's own, read at the moment of the
// burst (the sun may have turned them since the last one).
const Fx = (() => {
  let cv = null, ctx = null, parts = [], raf = 0, dpr = 1, last = 0;
  function size() {
    if (!cv) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(innerWidth * dpr);
    cv.height = Math.round(innerHeight * dpr);
  }
  function ensure() {
    if (cv) return !!ctx;
    cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:100000;pointer-events:none';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    ctx = cv.getContext('2d');
    size();
    window.addEventListener('resize', size);
    return !!ctx;
  }
  function colors() {
    const probe = document.createElement('span');
    probe.style.display = 'none';
    document.body.appendChild(probe);
    const get = (v, fb) => { probe.style.color = 'var(' + v + ', ' + fb + ')'; return getComputedStyle(probe).color; };
    const out = { red: get('--ink-red', '#B93631'), ink: get('--ink', '#111'), paper: get('--lit-hi', '#fff') };
    probe.remove();
    return out;
  }
  function hex(x, y, r) {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 3 * k - Math.PI / 2;
      ctx[k ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a));
    }
    ctx.closePath();
    ctx.fill();
  }
  function tick(t) {
    raf = 0;
    const dt = last ? Math.min(3, (t - last) / 16.67) : 1;
    last = t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => (p.life += dt) < p.max);
    for (const p of parts) {
      const k = p.life / p.max;
      if (p.ring) {
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = p.col;
        ctx.lineWidth = 3 * (1 - k) + 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - k, 3)), 0, Math.PI * 2);
        ctx.stroke();
        continue;
      }
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      ctx.fillStyle = p.col;
      if (p.shape === 'hex') { hex(p.x, p.y, p.s * 0.75); continue; }
      if (p.shape === 'dot') { ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.5, 0, Math.PI * 2); ctx.fill(); continue; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, p.flutter ? Math.cos(p.life * 0.18 + p.ph) : 1);
      ctx.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (parts.length) raf = requestAnimationFrame(tick);
    else { last = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function go() { if (!raf) raf = requestAnimationFrame(tick); }
  return {
    // kind: 'hit' (a find), 'small' (a hexagon filling in the HUD).
    burst(pt, kind) {
      if (REDUCED || !pt || !ensure()) return;
      const c = colors();
      const small = kind === 'small';
      const set = small ? [c.red, c.paper] : [c.red, c.red, c.ink, c.paper];
      const n = small ? 12 : 30;
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (small ? 1.2 : 2.6) + Math.random() * (small ? 2 : 5);
        parts.push({
          x: pt.x, y: pt.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (small ? 0.4 : 1.6),
          g: small ? 0.08 : 0.17, drag: 0.97, life: 0, max: (small ? 26 : 40) + Math.random() * 22,
          s: (small ? 3 : 4) + Math.random() * (small ? 2.5 : 4.5), col: set[k % set.length],
          shape: ['hex', 'sq', 'dot'][k % 3], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
        });
      }
      parts.push({ ring: true, x: pt.x, y: pt.y, life: 0, max: small ? 22 : 28, r0: small ? 4 : 12, r1: small ? 22 : 64, col: c.red });
      go();
    },
    confetti() {
      if (REDUCED || !ensure()) return;
      const c = colors();
      const set = [c.red, c.ink, c.paper, c.red];
      for (let k = 0; k < 110; k++) {
        const side = k % 2 ? 1 : -1;
        parts.push({
          x: innerWidth / 2 + side * (innerWidth * 0.15 + Math.random() * innerWidth * 0.3),
          y: innerHeight + 10,
          vx: -side * (1 + Math.random() * 4), vy: -(9 + Math.random() * 7),
          g: 0.2, drag: 0.985, life: 0, max: 110 + Math.random() * 70,
          s: 6 + Math.random() * 6, col: set[k % set.length], shape: k % 5 === 0 ? 'hex' : 'sq',
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, flutter: true, ph: Math.random() * 6,
        });
      }
      go();
    },
  };
})();

function centerOf(el) {
  if (!el || !el.getBoundingClientRect) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

// ── The speaker: one button, one setting, on every game ──
function soundButton(b) {
  if (!b) return;
  const en = () => !!(window.I18N && I18N.isEnglish && I18N.isEnglish());
  const paint = () => {
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="s" d="M3.5 9.2h3.8L12 5v14l-4.7-4.2H3.5z"/><path d="' +
      (Sfx.on ? 'M15.5 8.8a4.6 4.6 0 0 1 0 6.4M18.2 6.2a8.4 8.4 0 0 1 0 11.6' : 'M16 9.5l5 5M21 9.5l-5 5') + '"/></svg>';
    b.setAttribute('aria-pressed', String(Sfx.on));
    b.title = Sfx.on ? (en() ? 'Sound on' : 'Ses açık') : (en() ? 'Sound off' : 'Ses kapalı');
    b.setAttribute('aria-label', b.title);
  };
  b.addEventListener('click', () => {
    Sfx.set(!Sfx.on);
    if (Sfx.on) { Sfx.unlock(); Sfx.play('tap'); }
    paint();
  });
  paint();
  if (window.I18N && I18N.onChange) I18N.onChange(paint);
}
// For a game with no controls of its own up there (Tümcel, Çengel): drawn
// bare like the help button game-help.js makes, just inside it.
function mountSpeaker() {
  const st = document.createElement('style');
  st.textContent = `.gf-sound { position: fixed; top: 10px; right: 50px; z-index: 200; width: 38px; height: 38px; padding: 0;
      border: 0; background: none; color: var(--ink); display: flex; align-items: center; justify-content: center; cursor: pointer; }
    .gf-sound svg { width: 23px; height: 23px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
    .gf-sound svg .s { fill: currentColor; stroke: none; }`;
  document.head.appendChild(st);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'gf-sound';
  document.body.appendChild(b);
  soundButton(b);
}

// ── The climb: a card comes up from under the screen, is held large while
// its number ([data-count]) counts up, then drops into its own place. The
// week's results and the end of a game are the same move. `fmt` prints the
// number, `onLand` runs once it is down. Keeps no time for the caller.
function climbCard(card, ms, fmt, onLand) {
  fmt = fmt || String;
  const q = card.getBoundingClientRect();
  const from = innerHeight - q.top + 24;
  const peak = innerHeight * 0.44 - (q.top + q.height / 2);
  // Never wider than the screen while it is held.
  const big = Math.min(1.14, (innerWidth - 12) / q.width);
  card.classList.add('up');
  Sfx.play('flip');
  const anim = card.animate([
    { transform: `translateY(${from}px) scale(${big})`, easing: 'cubic-bezier(.12,.85,.25,1)' },
    { transform: `translateY(${peak}px) scale(${big})`, offset: 0.42 },
    { transform: `translateY(${peak - 5}px) scale(${big})`, offset: 0.7, easing: 'cubic-bezier(.6,0,.8,.5)' },
    { transform: 'translateY(0) scale(1)', offset: 0.88, easing: 'ease-out' },
    { transform: 'translateY(4px) scale(1.012, .94)', offset: 0.93, easing: 'ease-in-out' },
    { transform: 'none' },
  ], { duration: ms, fill: 'none' });
  const num = card.querySelector('[data-count]');
  const to = Number(num && num.dataset.count) || 0;
  let raf = 0;
  const count = () => {
    const k = Math.min(1, (anim.currentTime || 0) / (ms * 0.62));
    num.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 2))));
    if (k < 1) raf = requestAnimationFrame(count);
  };
  if (num) count();
  const land = () => {
    cancelAnimationFrame(raf);
    if (num) num.textContent = fmt(to);
    card.classList.remove('up');
    card.classList.add('in');
  };
  anim.onfinish = () => { land(); if (onLand) onLand(); };
  return {
    finish() { anim.onfinish = null; anim.cancel(); land(); },
    // The rest of the way in at most `left` ms, still seen.
    rush(left) {
      const rest = ms - (anim.currentTime || 0);
      if (anim.playState === 'running' && rest > left) anim.updatePlaybackRate(rest / left);
    },
  };
}
