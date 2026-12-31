// The three films. seek(i, t) puts post i at second t; nothing runs on a
// clock, so ciz-video.cjs can take every frame exactly. t = 0 and t = DUR[i]
// are the still, which is what makes the loop (and the grid's cover) seamless.
const DUR = [27.35, 19.2, 22.6];
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const out = (x) => 1 - Math.pow(1 - x, 3);
const pop = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
const mix = (a, b, x) => a + (b - a) * x;
const INK = '#161616', RED = '#B93631', GONE = '#d5d1c8';

function seek(i, t) {
  const S = document.querySelectorAll('.p')[i], $ = (q) => S.querySelector(q);
  if (t >= DUR[i]) t = 0;
  [day, weekFilm, month][i](S, $, t);
  // The count is the film's alone: in after the cover, gone before it.
  $('h3').style.opacity = seg(t, .55, .85) * (1 - seg(t, DUR[i] - .5, DUR[i] - .2));
}
const count = ($, n) => { $('h3').textContent = `2027’DE ${n} DEFA`; };

const HAIR = [null, 'buzz', 'short', 'long', 'curly-long'];
const faces = {};
const face = (n) => faces[n] || (faces[n] = IstAvatar.html(null, HAIR[n % 5], null, n % 4 === 1 ? 'glasses' : null, n % 3 ? null : 'black').match(/<svg[\s\S]*<\/svg>/)[0]);
const hexBox = (cx, cy, w, bg, inner, more = '') => { const h = w * 2 / Math.sqrt(3); return `<div class="hex" style="left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;background:${bg};${more}">${inner}</div>`; };
const RING = [[0, 0], [1, 0], [.5, .866], [-.5, .866], [-1, 0], [-.5, -.866], [.5, -.866]];

// GÜNLÜK: what a day holds, one after the other in one window.
const ACTS = [[1.15, birak], [8.7, sozcel], [13.8, tumcel], [18.25, guncel], [21.75, skorlar]], DAY_IN = [.6, 1.15], DAY_OUT = [26.2, 26.8];
// The note leaves the petek for its place under the window, and its 24 hours run while the games are played.
const NOTE = [7.95, 8.4], NOTE_UP = 7.35, NOTE_END = 25.95;
// How tall the window stands: over the whole petek while the notes are read, low over
// the keyboard while the word is played (the note folds to its one line), else its own.
const TALL = 1010, LOW = 575, HIGH = 655;
function day(S, $, t) {
  let B = $('.big');
  if (!B) { $('.scene').insertAdjacentHTML('beforeend', '<div class="card big"></div>'); B = $('.big'); }
  const on = ease(seg(t, ...DAY_IN)) * (1 - ease(seg(t, ...DAY_OUT)));
  count($, t < DAY_IN[0] ? 365 : Math.max(1, Math.round(365 * seg(t, DAY_IN[0], DAY_OUT[1]))));
  $('.leaves').style.transform = `translateX(${on * 420}px)`;
  $('.c-guncel').style.transform = `translateX(${on * 700}px)`;
  $('.c-sozcel').style.opacity = on > 0 ? 0 : 1;
  // The still's note makes room; the one written here comes down from the petek.
  const N = $('.c-not'), back = DAY_OUT[1], fly = ease(seg(t, ...NOTE)), fold = fly * (1 - ease(seg(t, ACTS[2][0] - .15, ACTS[2][0] + .25))), left = 1 - seg(t, NOTE[1], NOTE_END), film = t >= DAY_IN[0] + .3 && t < back;
  N.querySelector('.k').textContent = `NOT · ${film ? Math.max(1, 24 - Math.floor(24 * (1 - left))) : 24} SAAT`;
  N.style.opacity = !film ? (t < back ? 1 - seg(t, DAY_IN[0], DAY_IN[0] + .3) : 1) : t < NOTE_UP ? 0 : seg(t, NOTE_UP, NOTE_UP + .08) * (1 - seg(t, NOTE_END, NOTE_END + .25));
  N.style.transform = t > back ? `scale(${pop(seg(t, back, back + .35))})` : film ? `translate(${160 * (1 - fly)}px,${-285 * (1 - fly) - (HIGH - LOW) * fold}px) scale(${mix(.2, 1, pop(seg(t, NOTE_UP, NOTE_UP + .3)))})` : '';
  N.style.marginTop = 14 + on * 6 + 'px'; N.style.zIndex = 5;
  // Its time runs out on a small red dial beside the words: the film's alone, like the count.
  let K = $('.dial'); if (!K) { N.insertAdjacentHTML('beforeend', '<svg class="dial" viewBox="-50 -50 100 100" width="52" height="52" style="position:absolute;right:26px;top:14px"></svg>'); K = $('.dial'); }
  const A = 2 * Math.PI * (1 - left);
  const T = N.querySelector('.t'), own = N._own || (N._own = [T.offsetHeight, parseFloat(getComputedStyle(T).marginTop)]);
  Object.assign(T.style, { width: '460px', overflow: 'hidden', height: own[0] * (1 - fold) + 'px', marginTop: own[1] * (1 - fold) + 'px', opacity: 1 - seg(fold, .3, .8) });
  K.style.transform = `scale(${film ? pop(seg(t, NOTE[1] - .1, NOTE[1] + .2)) : 0})`;
  K.innerHTML = `<circle r="45" fill="#f3f2ee" stroke="${RED}" stroke-width="7"/>` + (left > .999 ? `<circle r="35" fill="${RED}"/>` : left > .001 ? `<path d="M0 0L${35 * Math.sin(A)} ${-35 * Math.cos(A)}A35 35 0 ${left > .5 ? 1 : 0} 1 0 -35Z" fill="${RED}"/>` : '');
  B.style.display = on > 0 ? '' : 'none';
  if (on <= 0) { if ($('.kb')) $('.kb').innerHTML = ''; return; }
  const a = [100, 64, 440, 446], b = [100, 64, 880, 655], q = a.map((v, k) => mix(v, b[k], on));
  if (on === 1) q[3] = mix(mix(HIGH, TALL, ease(seg(t, 2.65, 3))), LOW, fly) + (HIGH - LOW) * (fly - fold);
  Object.assign(B.style, { left: q[0] + 'px', top: q[1] + 'px', width: q[2] + 'px', height: q[3] + 'px' });
  const LAST = ACTS.length - 1; let n = 0; while (n < LAST && t >= ACTS[n + 1][0]) n++;
  const turn = n ? seg(t, ACTS[n][0], ACTS[n][0] + .2) : 1, end = n < LAST ? 1 - seg(t, ACTS[n + 1][0] - .15, ACTS[n + 1][0]) : 1;
  // The acts are drawn 906 wide; the window stands on the note's own two edges.
  B.innerHTML = `<div class="act" style="left:0;top:0;width:906px;height:667px;transform:scale(${874 / 906});transform-origin:0 0">${ACTS[n][1](t - ACTS[n][0], seg(on, .6, 1) * turn * end)}</div>`;
  let KB = $('.kb'); if (!KB) { $('.scene').insertAdjacentHTML('beforeend', '<div class="kb" style="left:100px;top:812px;width:880px"></div>'); KB = $('.kb'); }
  KB.innerHTML = t > ACTS[1][0] - .5 && t < ACTS[2][0] ? keyboard(t - ACTS[1][0]) : '';
}
// Sözcel's own keyboard (sozcel.html KEYBOARD_LAYOUT, THE KEYBOARD): paper keys
// that rise in a wave, sink when pressed, and flip into what the guess said.
const GUESSES = [['KAVUN', '.krk.'], ['SABUR', '.k.kk'], ['VAPUR', 'kkkkk']], STEP = 1.6;
const ROWS = [['Q','W','E','R','T','Y','U','I','O','P','Ğ','Ü'], ['A','S','D','F','G','H','J','K','L','Ş','İ'], ['GİR','Z','X','C','V','B','N','M','Ö','Ç','←']];
function keyboard(t) {
  const g = Math.max(0, Math.min(2, Math.floor(t / STEP))), u = t - g * STEP, state = {}, down = {}, flip = {};
  GUESSES.slice(0, g + 1).forEach(([w, said], r) => {
    let k = 0;
    [...w].forEach((c, j) => {
      const keep = GUESSES.slice(0, r).some(x => x[1][j] === 'k'), i = keep ? 0 : k++;
      if (r === g && !keep) down[c] = Math.max(down[c] || 0, seg(u, .06 + i * .1, .12 + i * .1) - seg(u, .15 + i * .1, .23 + i * .1));
      const f = r < g ? 1 : seg(u, 1.02 + i * .07, 1.2 + i * .07), old = state[c];
      if (f > .5 && old !== 'k' && !(old === 'r' && said[j] === '.')) state[c] = said[j];
      if (old !== said[j] && old !== 'k' && f > 0 && f < 1) flip[c] = f;
    });
    if (r === g) { const all = .12 + (k - 1) * .1 + .06; if (u > all && u < .74) state['GİR'] = 'r'; down['GİR'] = seg(u, .64, .7) - seg(u, .74, .84); }
  });
  const K = 65, G = 9, H = 92;
  const sheet = out(seg(t, -.5, -.15)) * (1 - ease(seg(t, 4.8, 5.08)));
  return `<div style="position:absolute;left:-104px;top:-20px;width:1088px;height:700px;background:#f3f2ee;border:4px solid ${INK};transform:translateY(${(1 - sheet) * 620}px)"></div>` + ROWS.map((row, r) => {
    const w = (c) => c.length > 1 || c === '←' ? 102.5 : K; let x = (880 - row.reduce((a, c) => a + w(c) + G, -G)) / 2;
    return row.map((c, i) => {
      const s = state[c], off = 'QWX'.includes(c), d = down[c] || 0, flat = s === '.' || off, foot = flat ? 3 : 9 - 6 * d;
      const up = pop(seg(t, -.45 + i * .018 + r * .04, -.1 + i * .018 + r * .04)), gone = seg(t, 4.75 + r * .03, 4.98 + r * .03), land = flip[c] ? Math.abs(Math.cos(Math.PI * flip[c])) : 1;
      const h = `<div style="position:absolute;left:${x}px;top:${r * (H + 12) + (flat ? 6 : 6 * d)}px;width:${w(c)}px;height:${H - (flat ? 6 : 6 * d)}px;display:flex;align-items:center;justify-content:center;font-size:${c.length > 1 ? 30 : 38}px;font-weight:800;`
        + `background:${s === 'k' ? INK : s === 'r' ? RED : flat ? 'transparent' : '#f3f2ee'};color:${s === 'k' || s === 'r' ? '#f3f2ee' : off ? '#d3cfc6' : s === '.' ? '#b9b5ab' : INK};border:3px ${off ? 'dashed' : 'solid'} ${flat ? '#d3cfc6' : INK};border-bottom-width:${foot}px;`
        + `transform:translateY(${(1 - up) * 760 + gone * gone * 760}px) scaleY(${land})">${c}</div>`;
      x += w(c) + G; return h;
    }).join('');
  }).join('');
}
// As the game plays (sozcel.html submitGuess, renderGuessLog): a letter in its
// place stays on the board and only the others are typed again; they turn over
// 100ms apart, and the guess drops into the list beside the board as words.
function sozcel(t, op) {
  const G = GUESSES, W = 180, H = W * 2 / Math.sqrt(3);
  const g = Math.max(0, Math.min(2, Math.floor(t / STEP))), u = Math.max(0, t - g * STEP), won = g === 2 && u > 1.1;
  const fill = { k: INK, r: RED, '.': GONE }, at = (j) => [132 + (j > 1 ? j - 1.5 : j) * W, 284 + (j > 1 ? H * .75 : 0)];
  const locked = (j) => G.slice(0, g).some(x => x[1][j] === 'k');
  let s = '', n = 0;
  for (let j = 0; j < 5; j++) {
    const [x, y] = at(j), keep = locked(j), k = keep ? 0 : n++, when = .12 + k * .1, typed = keep || u > when;
    const flip = keep ? 1 : seg(u, .74 + k * .1, .96 + k * .1), told = flip > .5, c = G[g][1][j];
    const sq = Math.abs(Math.cos(Math.PI * flip)) || .01, sc = won ? 1 + .07 * Math.sin(Math.PI * seg(u, 1.12 + j * .05, 1.42 + j * .05)) : typed && !keep ? mix(.9, 1, seg(u, when, when + .1)) : 1;
    // What was not in its place clears away for the next guess.
    const clear = g < 2 && c !== 'k' ? seg(u, 1.45, 1.58) : 0, bg = clear > .5 || !told ? '#f3f2ee' : fill[c];
    s += `<g transform="translate(${x} ${y}) scale(${sc} ${sc * sq})"><polygon points="${pts(0, 0, W - 11)}" fill="${bg}" stroke="${bg === '#f3f2ee' ? INK : bg}" stroke-width="5"/>`
      + (typed && !clear ? `<text y="33" font-size="92" font-weight="900" text-anchor="middle" fill="${told && c !== '.' ? '#f3f2ee' : INK}">${G[g][0][j]}</text>` : '') + '</g>';
  }
  for (let r = 0; r <= g; r++) {
    const e = r < g ? 1 : out(seg(u, 1.22, 1.42));
    if (e) for (let j = 0; j < 5; j++) s += `<text x="${716 + j * 37}" y="${276 + r * 74 - (1 - e) * 14}" opacity="${e}" font-size="42" font-weight="900" text-anchor="middle" fill="${{ k: INK, r: RED, '.': '#a9a49a' }[G[r][1][j]]}">${G[r][0][j]}</text>`;
  }
  return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">SÖZCEL</div><div class="t" style="position:absolute;left:28px;top:54px;margin:0">Günün sözcüğünü bul.</div>
    <svg width="906" height="664" style="position:absolute;left:0;top:0;font-family:Inter">${s}</svg></div>`;
}
// Tümcel's own moves (tumcel.html hopChosen, clearTopRow, gather): four are
// picked, hop one after another, fly together in the sentence's order, and
// become one box on the first free row. Nobody else moves but whoever stood there.
const SAYS = [['HAYATTA', 'EN HAKİKİ', 'MÜRŞİT', 'İLİMDİR'], ['DAMLAYA', 'DAMLAYA', 'GÖL', 'OLUR'], ['ÜSKÜDAR’A', 'GİDER İKEN', 'ALDI DA BİR', 'YAĞMUR'], ['OLMAK MI', 'OLMAMAK MI', 'BÜTÜN', 'MESELE BU']];
const SOLVED = [['SÖZLÜ', '“HAYATTA EN HAKİKİ MÜRŞİT İLİMDİR”', 'MUSTAFA KEMAL ATATÜRK', '#B93631', '#f3f2ee'], ['HALK AĞZI', 'DAMLAYA DAMLAYA GÖL OLUR', '', '#8F8A92', '#161616']];
const DEALT = ['2,1', '0,3', '1,0', '3,2', '0,1', '3,0', '2,3', '1,3', '3,3', '1,2', '0,0', '2,0', '1,1', '2,2', '3,1', '0,2'];
function tumcel(t, op) {
  const STEP = 2.05, n = Math.max(0, Math.min(1, Math.floor(t / STEP))), u = Math.max(0, t - n * STEP), W = 205, H = 122, G = 10;
  const xy = (k) => [28 + (k % 4) * (W + G), 116 + Math.floor(k / 4) * (H + G)];
  // The board before this answer, and after it.
  let was = DEALT.slice(), now;
  for (let q = 0; q <= n; q++) {
    const mine = (id) => id[0] === String(q), next = was.slice(), holes = was.map((_, k) => k).filter(k => k > 3 && mine(was[k]));
    was.slice(0, 4).forEach(id => { if (!mine(id)) next[holes.shift()] = id; });
    now = next.slice(4); if (q < n) was = now;
  }
  const FLY = 1.12, DONE = FLY + .52, move = out(seg(u, FLY, FLY + .38));
  let s = '';
  was.forEach((id, k) => {
    const [q, f] = id.split(',').map(Number), a = xy(k + n * 4), mine = q === n; let x = a[0], y = a[1], z = 1, sc = 1, on = false;
    if (mine) {
      if (u >= DONE) return;
      const at = .15 + f * .13; on = u > at; sc = u > at ? 1 + .06 * Math.sin(Math.PI * seg(u, at, at + .2)) : 1;
      const go = ease(seg(u, FLY + f * .045, FLY + .34 + f * .045)), to = xy(n * 4 + f);
      x = mix(x, to[0], go); y = mix(y, to[1], go) - 12 * Math.sin(Math.PI * seg(u, .72 + f * .08, .92 + f * .08)); z = 3;
    } else { const b = xy(now.indexOf(id) + (n + 1) * 4); x = mix(x, b[0], move); y = mix(y, b[1], move); }
    s += `<div style="position:absolute;left:${x}px;top:${y}px;width:${W}px;height:${H}px;background:${on ? INK : '#f3f2ee'};color:${on ? '#f3f2ee' : INK};border:3px solid ${INK};border-bottom-width:8px;z-index:${z};display:flex;align-items:center;justify-content:center;font-size:25px;font-weight:800;white-space:nowrap;transform:scale(${sc})">${SAYS[q][f]}</div>`;
  });
  for (let q = 0; q <= n; q++) {
    if (q === n && u < DONE) continue;
    const [k, words, who, bg, fg] = SOLVED[q], v = q < n ? 1 : seg(u, DONE, DONE + .3), sc = v < .5 ? mix(.94, 1.035, v * 2) : mix(1.035, 1, v * 2 - 1);
    s += `<div style="position:absolute;left:28px;top:${xy(q * 4)[1]}px;width:850px;height:${H}px;background:${bg};color:${fg};z-index:4;transform:scale(${sc});border:3px solid ${INK};padding-left:18px"><div style="position:absolute;left:18px;top:9px;font-size:17px;line-height:20px;font-weight:800;letter-spacing:3px">${k}</div>
      <div style="margin-top:${who ? 33 : 42}px;font-size:33px;line-height:40px;font-weight:800;letter-spacing:-.01em;white-space:nowrap">${words}</div>${who ? `<div style="font-size:18px;line-height:26px;font-weight:700;letter-spacing:2px">— ${who}</div>` : ''}</div>`;
  }
  return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">TÜMCEL</div>
    <div class="t" style="position:absolute;left:28px;top:54px;margin:0">Parçalardan cümle kur.</div>${s}</div>`;
}
function guncel(t, op) {
  const C = [['Boğaz’da vapur seferleri sis yüzünden durdu.', 1], ['Galata Kulesi yeniden ziyarete açıldı.', 0], ['Kadıköy’e yılın ilk karı yağdı.', 1], ['Adalar’da son fayton seferi yapıldı.', 0]];
  const STEP = 1.17, n = Math.min(2, Math.floor(t / STEP)), u = t - n * STEP;
  let s = '';
  for (let k = 3; k >= n; k--) {
    const throwing = k === n, p = throwing ? seg(u, .5, 1) : 0, m = Math.pow(p, 1.6), dir = C[k][1] ? 1 : -1;
    const depth = Math.max(0, k - n - seg(u, .7, 1));
    if (depth > 2.01) continue;
    s += `<div class="card" style="left:80px;top:${176 - depth * 22}px;width:740px;height:384px;padding:44px 46px;transform:translateX(${dir * m * 900}px) rotate(${dir * m * 13}deg) scale(${1 - depth * .045})">
      <div class="t" style="font-size:56px;line-height:64px;margin:0;font-weight:800">${C[k][0]}</div>
      <div class="stamp" style="position:absolute;bottom:34px;${dir > 0 ? 'left' : 'right'}:40px;transform:rotate(${dir * -5}deg);opacity:${throwing ? seg(u, .32, .5) : 0};${dir > 0 ? '' : 'color:#6b6b6b;border-color:#6b6b6b'}">${dir > 0 ? 'DÜN' : 'GEÇMİŞ HABER'}</div></div>`;
  }
  return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">GÜNCEL</div>
    <div class="t" style="position:absolute;left:28px;top:54px;margin:0">Hangileri dün oldu?</div>${s.replace(/class="card" style="/g, 'class="card" style="position:absolute;')}</div>`;
}

// The end screen of every game (petek-rings.js/.css): the people round the
// reader, each with their name and the board they played as colours, never the
// letters. Ink: all of it. Outlined: played. Faint: not yet. Red frame: the reader.
const CATS = { 1: '#B93631', 2: '#695F79', 3: '#171616', 4: '#8F8A92' };
const PLAYED = [
  ['SÖZCEL', [['SEN', '3/6', ['.krk.', '.k.kk', 'kkkkk']], ['BİHTER', '2/6', ['.kr..', 'kkkkk']], ['MERT', '4/6', ['r....', '.k..r', '.kk.k', 'kkkkk']], ['DENİZ', '3/6', ['..r.k', '.k.kk', 'kkkkk']], ['AYŞE', '4/6', ['..r..', 'r..k.', '.k.kk', 'kkkkk']], ['SERAP', '', []], ['ALİ', '3/6', ['.k...', 'kk.r.', 'kkkkk']]]],
  ['TÜMCEL', [['SEN', '4/4', ['1111', '4444', '2222', '3333']], ['BİHTER', '4/4', ['4444', '1121', '1111', '2222', '3333']], ['MERT', '4/4', ['2222', '4444', '1111', '3333']], ['DENİZ', '2/4', ['1141', '4444', '2232', '1111', '3323']], ['AYŞE', '4/4', ['4444', '2222', '3333', '1111']], ['SERAP', '4/4', ['1131', '1111', '3333', '4444', '2222']], ['ALİ', '', []]]],
  ['GÜNCEL', [['SEN', '4/4', ['kkkk']], ['BİHTER', '3/4', ['kkk.']], ['MERT', '4/4', ['kkkk']], ['DENİZ', '2/4', ['kk..']], ['AYŞE', '4/4', ['kkkk']], ['SERAP', '3/4', ['kkk.']], ['ALİ', '4/4', ['kkkk']]]]
];
function skorlar(t, op) {
  const EACH = 1.4, W = 180, S = 188, cx = 453, cy = 394, g = Math.max(0, Math.min(2, Math.floor((t - .15) / EACH)));
  let s = '';
  RING.forEach(([x, y], n) => {
    // They come in from the reader outward; from one game to the next each hexagon turns over.
    const at = .15 + g * EACH + n * .05, turn = seg(t, at, at + .3), show = g && turn < .5 ? g - 1 : g, [name, score, rows] = PLAYED[show][1][n];
    const sc = t < .15 + EACH ? pop(seg(t, .1 + n * .06, .4 + n * .06)) : 1, sx = g ? Math.max(.01, Math.abs(Math.cos(Math.PI * turn))) : 1;
    const me = !n, full = score && score[0] === score[2] || show === 0 && score, none = !score, ink = full && !me, w = W - (me ? 12 : ink || none ? 6 : 10);
    const base = ink ? '#f3f2ee' : INK, fill = { k: base, r: RED, '.': ink ? '#57554f' : '#d3cfc6', ...CATS }, sq = show > 0, c = show === 2 ? 25 : rows.length > 4 ? 12.5 : 16, step = c + 3, vy = sq ? step : step * .866;
    const board = rows.map((row, j) => [...row].map((v, i) => { const X = (i - (row.length - 1) / 2) * step, Y = 4 + (j - (rows.length - 1) / 2) * vy;
      const f = ink && v === '3' ? '#f3f2ee' : fill[v]; return sq ? `<rect x="${X - c / 2}" y="${Y - c / 2}" width="${c}" height="${c}" fill="${f}"/>` : `<polygon points="${pts(X + (j % 2 ? step / 4 : -step / 4), Y, c + 1)}" fill="${f}"/>`; }).join('')).join('');
    s += `<g transform="translate(${cx + x * S} ${cy + y * S}) scale(${sc * sx} ${sc})"><polygon points="${pts(0, 0, w)}" fill="${ink ? INK : none ? '#dedbd4' : '#f3f2ee'}" ${me ? `stroke="${RED}" stroke-width="9"` : ink || none ? '' : `stroke="${INK}" stroke-width="6"`}/>
      <text y="${none ? 8 : -44}" font-size="25" font-weight="800" text-anchor="middle" fill="${me ? RED : none ? '#8b877e' : base}">${name}</text>${board}<text y="69" font-size="27" font-weight="900" text-anchor="middle" fill="${me ? RED : base}">${score}</text></g>`;
  });
  const chips = PLAYED.map(([k], n) => `<span style="display:inline-block;border:3px solid ${INK};margin-left:-3px;padding:0 15px;font-size:20px;line-height:42px;font-weight:800;letter-spacing:2px;background:${n === g ? INK : '#f3f2ee'};color:${n === g ? '#f3f2ee' : INK}">${k}</span>`).join('');
  return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">PETEĞİN</div><div class="t" style="position:absolute;left:28px;top:54px;margin:0">Arkadaşların ne yaptı?</div>
    <div style="position:absolute;right:28px;top:30px;white-space:nowrap">${chips}</div><svg width="906" height="664" style="position:absolute;left:0;top:0;font-family:Inter">${s}</svg></div>`;
}

// A note is written, put on the petek, and stands over whoever wrote it.
// The note's own mark in the app (project.html noteBubbleHTML), red until it is read.
const bubble = (w, c = RED, n = 1) => `<svg viewBox="0 0 34 30" width="${w}" style="display:block;overflow:visible"><path d="M2 2H32V22H21L17 28L13 22H2Z" fill="#f3f2ee" stroke="${c}" stroke-width="2.4"/>${n > 1 ? `<text x="17" y="17.6" font-size="15" font-weight="900" text-anchor="middle" fill="${c}">${n}</text>` : `<path d="M8 10h4v4h-4zM15 10h4v4h-4zM22 10h4v4h-4z" fill="${c}"/>`}</svg>`;
// The whole petek's top floor (project.html paintWholeNotes, .fb-notepop): a bubble over
// everybody with a note, red until it is read, and a press on the hexagon opens it.
// Each: where they stand, when they are pressed and put away, how many notes, the window.
const NOTES = [{ at: [0, 0] },
  { at: [-1.5, 1], open: [3.15, 4.6], who: 'KADIKÖY’DEN AYŞE', says: 'Yeldeğirmeni’nde yeni bir sahaf açılmış.', re: 'YANITLAR · 2 ›', ago: '3 sa önce', f: 4 },
  { at: [1, 0], open: [4.75, 6.1], who: 'BEŞİKTAŞ’TAN BİHTER', says: 'Bu akşam boza içmeye gelen var mı?', re: 'YANITLAR · 5 ›', ago: '1 sa önce', f: 3 },
  { at: [-1, -2], n: 2 }, { at: [1.5, 1] }, { at: [0, 2] }, { at: [-.5, -1] }];
function birak(t, op) {
  const T = 'Moda sahili bu akşam çok güzel.', n = Math.round(T.length * seg(t, .2, 1.15)), hit = seg(t, 1.25, 1.33) - seg(t, 1.4, 1.5), away = seg(t, 1.5, 1.68);
  const form = `<div style="position:absolute;inset:0;opacity:${1 - away}"><div class="t" style="position:absolute;left:28px;top:54px;margin:0">Peteğe bir not bırak.</div><div style="position:absolute;right:28px;top:28px">${bubble(88)}</div>
    <div style="position:absolute;left:28px;top:140px;width:850px;height:330px;border:3px solid ${INK};padding:30px 34px;font-size:66px;line-height:78px;font-weight:700;letter-spacing:-.02em">${T.slice(0, n)}<span style="color:${RED};font-weight:400">${n < T.length || t < 1.2 ? '|' : ''}</span></div>
    <div class="btn" style="position:absolute;left:28px;top:${500 + hit * 5}px;width:850px;height:${104 - hit * 5}px;border-bottom-width:${8 - hit * 5}px;border-color:#000;background:${INK};color:#f3f2ee;font-size:30px">PETEĞE KOY</div></div>`;
  if (away <= 0) return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">NOTLAR</div>${form}</div>`;
  const W = 190, G = 202, cx = 453, cy = 560, R = G * .866; let cells = '', marks = '', open = '';
  for (let r = -2, n = 0; r <= 2; r++) for (let x = r % 2 ? -2.5 : -2; x <= 2.5; x++, n++) {
    const me = !x && !r, ring = Math.max(Math.abs(r), Math.abs(x) + Math.abs(r) / 2), p = pop(seg(t, 1.62 + ring * .1, 1.9 + ring * .1)), X = cx + x * G, Y = cy + r * R;
    const N = NOTES.findIndex(o => o.at[0] === x && o.at[1] === r), o = NOTES[N], hit = o && o.open ? seg(t, o.open[0] - .1, o.open[0] - .03) - seg(t, o.open[0], o.open[0] + .1) : 0;
    cells += hexBox(X, Y, W, me ? RED : '#cdc9c0', face(me ? 2 : o && o.f || n * 3 + 1), `transform:scale(${p * (1 - .06 * hit)})`);
    if (!o) continue;
    const on = o.open && t > o.open[0] && t < o.open[1], read = o.open && t >= o.open[1], came = N ? 2.3 + N * .07 : 2.1;
    marks += `<div style="position:absolute;left:${X - 50}px;top:${Y - 140}px;transform:scale(${pop(seg(t, came, came + .26)) * (on || me && t > NOTE_UP - ACTS[0][0] + .1 ? 0 : 1)});transform-origin:50% 100%">${bubble(100, read ? INK : RED, o.n)}</div>`;
    if (on) { const w = 590, left = Math.min(Math.max(X - w / 2, 20), 886 - w), z = pop(seg(t, o.open[0], o.open[0] + .22)) * (1 - seg(t, o.open[1] - .12, o.open[1]));
      open = `<div class="card" style="position:absolute;left:${left}px;bottom:${1047 - (Y - 84)}px;width:${w}px;padding:24px 30px 20px;transform:scale(${z});transform-origin:${X - left}px 108%;z-index:9">
        <div class="k">${o.who}</div><div class="t" style="margin:8px 0 0;font-size:44px;line-height:52px">${o.says}</div>
        <div style="display:flex;justify-content:space-between;margin-top:18px;font-size:24px;line-height:30px;font-weight:800;letter-spacing:2px"><span>${o.re}</span><span style="color:#8b877e;letter-spacing:.5px;font-weight:700">${o.ago}</span></div>
        <svg width="60" height="40" style="position:absolute;left:${X - left - 33}px;top:100%"><path d="M4 0L30 34L56 0" fill="#f3f2ee" stroke="${INK}" stroke-width="7"/></svg></div>`; }
  }
  return `<div style="inset:0;height:1047px;opacity:${op}">${away < 1 ? form : ''}${cells}${marks}${open}<div class="k" style="position:absolute;left:28px;top:24px">NOTLAR</div></div>`;
}

// HAFTALIK: Bihter puts an evening up, it lands on its day, and the week walks
// past: four evenings with their guest lists on the kefil's petek, the board
// moving every day, and then the week is won. The days between only turn.
const EVENTS = { 0: ['PAZARTESİ 19:30 · ŞİŞLİ', 'Kitap kulübü', 'ŞİŞLİ’DEN MERT', [1,1,0,1,1,0]], 2: ['ÇARŞAMBA 20:30 · BEYOĞLU', 'Açık mikrofon', 'FATİH’TEN DENİZ', [0,1,1,1,0,1]],
  4: ['CUMA 20:00 · KADIKÖY', 'Masa oyunu gecesi', 'BEŞİKTAŞ’TAN BİHTER', [1,1,1,1,1,1]], 6: ['PAZAR 11:00 · SARIYER', 'Uzun kahvaltı', 'KADIKÖY’DEN AYŞE', [1,1,0,1,1,1]] };
const DAYS = [2.05, .5, 2.05, .5, 2.4, .5, 2.15], BIHTER = 3;
function weekFilm(S, $, t) {
  const A = .6, FORM = 1.05, SEND = 3.55, WS = 4.95, STARTS = DAYS.map((_, k) => WS + DAYS.slice(0, k).reduce((q, x) => q + x, 0));
  const Z = STARTS[6] + DAYS[6], WIN = Z + .25, END = WIN + 2.6, HOME = END + .6;
  let i = 0; while (i < 6 && t >= STARTS[i + 1]) i++;
  const D = DAYS[i], u = Math.max(0, t - STARTS[i]), walk = t >= WS && t < Z, day = EVENTS[i];
  if (!$('.guests')) {
    $('.c-etkinlik').insertAdjacentHTML('beforeend', '<div class="k kef" style="color:#161616;font-size:22px;letter-spacing:3px;margin-top:10px"></div><div class="rsvp"></div>');
    $('.c-ilce').insertAdjacentHTML('beforeend', '<div class="oyuncu" style="overflow:hidden"></div>');
    $('.scene').insertAdjacentHTML('beforeend', '<div class="guests" style="left:0;top:0"></div><div class="card form-card" style="left:1164px;top:366px;width:912px;height:590px;padding:36px 44px"></div><div class="card win-card" style="left:1164px;top:366px;width:912px;height:590px;padding:44px 48px"></div>');
  }
  count($, t < A || t >= Z ? 52 : Math.max(1, Math.round(52 * seg(t, A, Z))));
  let at = 3;
  if (t > SEND + .65 && t < WS) at = mix(3, 0, ease(seg(t, SEND + .75, WS)));
  else if (walk) at = i + (i < 6 ? ease(seg(u, D - .3, D)) : 0);
  else if (t >= Z) at = mix(6, 3, ease(seg(t, END, HOME)));
  $('.leaves').style.transform = `translateX(${(3 - at) * 236}px)`;
  const landed = t >= SEND + .55, lit = t < A || t > END + .3 ? 4 : t < WS - .1 ? (landed ? 4 : -1) : Math.min(6, Math.round(at));
  S.querySelectorAll('.leaf').forEach((l, k) => { l.classList.toggle('on', k === lit); l.style.transform = k === 4 ? `scale(${1 + .12 * Math.sin(Math.PI * seg(t, SEND + .55, SEND + .85))})` : ''; });
  $('.petek').style.transform = `translateX(${(ease(seg(t, A, FORM)) - ease(seg(t, END, HOME))) * 500}px)`;
  const mid = t >= A + .3 && t < END + .1 ? 1 : 0, still = 1 - seg(t, A, A + .3) + ease(seg(t, END + .25, HOME));
  // Bihter's form: who, what, when and where, and it goes up onto Friday.
  const F = $('.form-card'), up = ease(seg(t, SEND, SEND + .55));
  F.style.display = t > FORM - .1 && up < 1 ? '' : 'none';
  if (F.style.display === '') {
    const T = 'Masa oyunu gecesi', f = t - FORM, hit = seg(t, SEND - .3, SEND - .22) - seg(t, SEND - .12, SEND), k = pop(seg(t, FORM - .1, FORM + .2));
    const n = Math.round(T.length * seg(f, .45, 1.35)), box = (txt, on) => `<div style="border:3px solid ${INK};height:74px;flex:1;display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:800;background:${on ? INK : '#f3f2ee'};color:${on ? '#f3f2ee' : INK}">${txt}</div>`;
    F.style.transform = `translate(${up * 236}px,${up * -470}px) scale(${k * mix(1, .16, up)})`;
    F.innerHTML = `<div style="display:flex;align-items:center;gap:26px"><div class="hex" style="position:relative;flex:none;width:118px;height:136px;background:${RED}">${face(BIHTER)}</div><div><div class="k">ETKİNLİK EKLE</div><div style="font-size:50px;line-height:58px;font-weight:900;letter-spacing:-.03em;margin-top:6px">Beşiktaş’tan Bihter</div></div></div>
      <div style="border:3px solid ${INK};height:100px;margin-top:28px;padding:0 26px;display:flex;align-items:center;font-size:50px;font-weight:700;letter-spacing:-.02em">${T.slice(0, n)}<span style="color:${RED};font-weight:400">${n < T.length ? '|' : ''}</span></div>
      <div style="display:flex;gap:16px;margin-top:18px">${box('CUMA', f > 1.55)}${box('20:00', f > 1.75)}${box('KADIKÖY', f > 1.95)}</div>
      <div class="btn" style="width:100%;height:${96 - hit * 5}px;margin-top:${24 + hit * 5}px;border-bottom-width:${8 - hit * 5}px;border-color:#000;background:${INK};color:#f3f2ee;font-size:30px">PETEĞİME DUYUR</div>`;
  }
  // The day's evening.
  const c = $('.c-etkinlik'), ev = mid ? day || EVENTS[4] : EVENTS[4], inn = walk && day ? pop(seg(u, 0, .26)) * (i < 6 ? 1 - seg(u, D - .22, D - .04) : 1 - seg(u, D - .1, D)) : 0;
  c.querySelector('.k').textContent = ev[0]; c.querySelector('.t').textContent = ev[1];
  Object.assign(c.style, { left: (mid ? 1164 : 1298) + 'px', top: (mid ? 350 : 366) + 'px', width: (mid ? 912 : 540) + 'px', transform: mid ? `scale(${inn})` : '', transformOrigin: '50% 0', opacity: mid ? 1 : still });
  $('.kef').style.display = mid ? '' : 'none'; $('.kef').textContent = 'ETKİNLİK KEFİLİ: ' + ev[2];
  const press = seg(u, .62, .7), mine = ev[3][0];
  const b = (txt, hit) => `<div class="btn" style="width:415px;height:66px;border-bottom-width:${mix(8, 3, hit)}px;transform:translateY(${hit * 3}px);${hit ? `background:${RED};border-color:${RED};color:#f3f2ee` : press ? 'opacity:.4' : ''}">${txt}</div>`;
  $('.rsvp').innerHTML = mid ? `<div style="display:flex;gap:20px;margin-top:14px">${b('GİDİYORUM', mine ? press : 0)}${b('GİTMİYORUM', mine ? 0 : press)}</div>` : '';
  // The guest list: the kefil in the middle, everybody answering in turn.
  $('.guests').innerHTML = walk && day ? RING.map(([x, y], n) => {
    const w = 130, cx = 1372 + x * (w + 8), cy = 850 + y * (w + 8), a = .66 + (n - 1) * .13, said = n && u > a, go = n && ev[3][n - 1];
    const s = Math.min(1.1, inn ? pop(seg(u, .1 + (n ? .08 : 0), .36 + (n ? .08 : 0))) * (i < 6 ? 1 - seg(u, D - .22, D - .04) : 1 - seg(u, D - .1, D)) : 0) * (1 + .12 * Math.sin(Math.PI * (said ? seg(u, a, a + .24) : 0)));
    return hexBox(cx, cy, w, !n ? INK : said && go ? RED : '#cdc9c0', face(n ? i * 7 + n * 3 + 1 : i === 4 ? BIHTER : i + 6), `transform:scale(${s});opacity:${said && !go ? .35 : 1}`)
      + (n ? '' : `<div style="position:absolute;left:${cx - 50}px;top:${cy + 42}px;width:100px;text-align:center;background:#f3f2ee;border:3px solid ${INK};font-size:17px;line-height:24px;font-weight:800;letter-spacing:2px;transform:scale(${s});z-index:2">KEFİL</div>`);
  }).join('') : '';
  // The board: districts, and under them the players.
  const L = $('.c-ilce');
  Object.assign(L.style, { left: (mid ? 1596 : 1180) + 'px', top: (mid ? 650 : 600) + 'px', paddingBottom: (mid ? 12 : 24) + 'px', width: (mid ? 480 : 596) + 'px', opacity: mid ? seg(t, WS - .3, WS) - seg(t, Z, Z + .25) : still });
  L.querySelector('.k').textContent = mid ? 'HAFTANIN İLÇELERİ' : 'HAFTANIN İLÇESİ';
  const O = $('.oyuncu'); O.style.height = mid * 178 + 'px';
  if (!O.innerHTML) O.innerHTML = `<div class="k" style="margin-top:12px">HAFTANIN OYUNCULARI</div><div class="rank" style="margin-top:12px">${['BİHTER', 'MERT', 'DENİZ'].map(n => `<div><u></u>${n}<s></s></div>`).join('')}</div>`;
  const board = (rows, P) => {
    const d = !mid || t >= Z ? 6 : t < WS ? 0 : (i + ease(clamp(u / Math.min(D, 1.3)))) * 6 / 7, j = Math.floor(d), v = P.map(r => mix(r[j], r[Math.min(6, j + 1)], d - j));
    rows.forEach((r, n) => {
      const soft = v.reduce((q, o, m) => m === n ? q : q + clamp((o - v[n]) / 2.4 + .5), 0), rank = Math.max(...v) < 3 ? n : soft;
      r.style.top = rank * 48 + 'px'; r.querySelector('u').textContent = Math.round(rank) + 1;
      r.querySelector('s').style.cssText = `width:${v[n]}%;background:${Math.round(rank) === 0 ? RED : INK}`;
    });
  };
  const rows = [...S.querySelectorAll('.rank > div')];
  board(rows.slice(0, 3), [[0, 12, 22, 34, 50, 74, 100], [0, 20, 26, 52, 60, 78, 84], [0, 27, 40, 46, 55, 58, 66]]);
  board(rows.slice(3), [[0, 10, 30, 38, 62, 70, 100], [0, 24, 36, 58, 66, 84, 90], [0, 16, 20, 44, 48, 60, 72]]);
  // The week is over.
  const X = $('.win-card'), bye = 1 - seg(t, END, END + .25);
  X.style.display = t >= WIN && bye ? '' : 'none'; X.style.opacity = bye; X.style.transform = `scale(${pop(seg(t, WIN, WIN + .35))})`;
  const line = (a) => { const e = out(seg(t, WIN + a, WIN + a + .4)); return `opacity:${e};transform:translateY(${(1 - e) * 60}px)`; };
  if (t >= WIN) X.innerHTML = `<div class="k">HAFTAYI KAZANAN İLÇE</div><div style="font-size:158px;line-height:176px;font-weight:900;letter-spacing:-.05em;color:${RED};${line(.25)}">KADIKÖY</div>
    <div class="k" style="margin-top:48px;${line(.8)}">HAFTANIN OYUNCUSU</div><div style="display:flex;align-items:center;gap:28px;margin-top:20px;${line(.9)}"><div class="hex" style="position:relative;width:150px;height:173px;background:${INK}">${face(BIHTER)}</div><div style="font-size:66px;line-height:74px;font-weight:900;letter-spacing:-.03em">Beşiktaş’tan<br>Bihter</div></div>`;
}

// AYLIK: the days of January are crossed out one by one, and when the month is
// over the petek is cleared: it empties from the outside in, down to the reader,
// and the leaf comes off the calendar. Then February fills with the app's own two
// moves (profile-card.js, THE CALL): a link goes out and whoever pressed it slides
// in with their petek (runFilm), and the next peteks appear outside, wait, and
// knock into place (callArrive), while its days are crossed out. It ends the same
// way, the rest of the year goes by leaf by leaf, and January fills again.
const DOCKS = [
  { by: '1,0',  who: ['1,0', '2,0', '1,1', '2,1', '1,-1', '2,-1'] },
  { by: '-1,0', who: ['-1,0', '-2,0', '-1,1', '-2,1', '-3,1'], at: 5.2, k: 1 },
  { by: '0,1',  who: ['0,1', '0,2', '1,2', '2,2', '1,3', '2,3', '0,4', '1,4', '2,4', '0,5', '1,5', '2,5'], at: 7, k: .8 },
  { by: '0,-1', who: ['0,-1'], at: 8.1, k: .7 },
  { by: '-1,2', who: ['-1,2', '-2,2', '-3,2', '-4,3', '-3,3', '-2,3', '-1,3', '0,3', '-5,4', '-4,4', '-3,4', '-2,4', '-1,4', '-5,5', '-4,5', '-3,5', '-2,5', '-1,5'], at: 8.7, k: .75 }
];
const IN = 3.75, FAR = 236, keys = (t, K) => { let k = 0; while (k < K.length - 2 && t > K[k + 1][0]) k++; return mix(K[k][1], K[k + 1][1], out(seg(t, K[k][0], K[k + 1][0]))); };
DOCKS.forEach((d, k) => { d.land = k ? d.at + 1.75 * d.k : IN + .45; });
// The petek standing, the reader puts an evening up and pulls the form's slider
// (ui.css .ui-stops): it reaches the people beside them, the two rings, the colony.
// Everything between the two clearings is counted from LATE.
const LATE = 2.4, CLEAR = 3.15, FEB = 4, ALONE = 4.4, REACH = 12.95, CLEAR2 = 17.45, LEAVES = 18.35, LEAF = .15, FILL = 19.95;
let STILL = null;
function month(S, $, t) {
  const cells = [...S.querySelectorAll('.cell')], seats = [...S.querySelectorAll('.seat')], X = 2703, Y = 680, v = t - LATE;
  if (!STILL) { STILL = cells.map(c => c.innerHTML); $('.scene').insertAdjacentHTML('beforeend', '<svg class="ek" width="3240" height="1700" style="left:0;top:0;z-index:9;pointer-events:none"></svg>'); }
  const pos = {}; cells.forEach(c => { pos[c.dataset.c] = [+c.dataset.x, +c.dataset.y]; });
  // The still has the end of the week in this corner. It leaves the way the
  // daily film's cards do, the wall calendar comes into its place, and at the
  // end they change places again.
  const gone = ease(seg(t, .5, .95)) - ease(seg(t, DUR[2] - .65, DUR[2] - .2)), up = pop(seg(t, .8, 1.1)) * (1 - ease(seg(t, DUR[2] - .85, DUR[2] - .6)));
  $('.leaves').style.transform = `translateX(${gone * -420}px)`;
  Object.assign($('.c-ay').style, { left: mix(2520, 2724, gone) + 'px', width: mix(620, 416, gone) + 'px' });
  Object.assign($('.cal').style, { display: up > 0 ? '' : 'none', transform: `scale(${up})`, transformOrigin: '50% 0' });
  // The calendar: which leaf, which day, and the one coming off over it.
  const m = t < FEB ? 0 : t < LEAVES ? 1 : Math.min(12, 2 + Math.floor((t - LEAVES) / LEAF));
  const now = m === 0 ? mix(1, 32.9, seg(t, 1.15, 3)) : m === 1 ? mix(1, 29.9, seg(t, ALONE + .3, CLEAR2 - .2)) : m === 12 ? mix(1, 15.9, seg(t, FILL + .1, FILL + 1.5)) : 1;
  $('.cal-page').innerHTML = calPage(m % 12, now);
  const since = m === 1 ? t - FEB : m > 1 ? t - LEAVES - (m - 2) * LEAF : 9, off = seg(since, 0, m === 1 ? .5 : LEAF), R = $('.cal-rip');
  R.style.display = m && off < 1 ? '' : 'none';
  if (m && off < 1) { R.innerHTML = calPage(m - 1, m < 3 ? 40 : 1); const e = off * off; R.style.transform = `translate(${e * -70}px,${e * 420}px) rotate(${e * 13}deg)`; R.style.opacity = 1 - seg(off, .55, 1); }
  // What the month's card says; red while the petek is being cleared.
  const over = t > CLEAR - .05 && t < ALONE + .2 ? 0 : t > CLEAR2 - .05 && t < LEAVES ? 1 : -1, C = $('.c-ay');
  C.querySelector('.k').textContent = over < 0 ? AYLAR[m % 12] + ' PETEĞİ' : AYLAR[over] + ' BİTTİ'; C.querySelector('.t').textContent = over < 0 ? 'Ayın birinde sıfırdan kurulur.' : 'Bütün petekler sıfırlandı.';
  const w = t - REACH, reach = w > 0 && w < 4.2, stop = w < 1.55 ? 0 : w < 2.75 ? 1 : 2, knob = ease(seg(w, 1.4, 1.7)) + ease(seg(w, 2.6, 2.9));
  if (reach) { C.querySelector('.k').textContent = 'KİM GÖRSÜN?'; C.querySelector('.t').textContent = ['Peteğim', 'Peteğimin peteği', 'Koloni'][stop]; }
  let U = $('.stops'); if (!U) { C.insertAdjacentHTML('beforeend', '<div class="stops"></div>'); $('.scene').insertAdjacentHTML('beforeend', `<div class="card says" style="left:2684px;top:448px;width:380px;padding:14px 20px 12px;z-index:8;transform-origin:20px 125%"><div class="k" style="font-size:18px;line-height:22px;letter-spacing:2.6px">CUMA 20:00 · KADIKÖY</div><div class="t" style="font-size:34px;line-height:40px;margin-top:4px">Masa oyunu gecesi</div>
    <svg width="44" height="30" style="position:absolute;left:6px;top:100%"><path d="M3 0L16 26L38 0" fill="#f3f2ee" stroke="${INK}" stroke-width="6"/></svg></div>`); U = $('.stops'); }
  U.style.display = reach ? '' : 'none';
  if (reach) { const box = (x, d, on) => `<div style="position:absolute;left:${x - d / 2}px;top:${24 - d / 2}px;width:${d}px;height:${d}px;border:3px solid ${INK};background:${on ? INK : '#f3f2ee'}"></div>`, X0 = 22, X1 = 332, x = mix(X0, X1, knob / 2);
    U.innerHTML = `<div style="position:absolute;left:${X0}px;width:${X1 - X0}px;top:18px;height:12px;border:3px solid ${INK};background:linear-gradient(90deg,${INK} ${knob * 50}%,#f3f2ee ${knob * 50}%)"></div>${[0, 1, 2].map(k => box(X0 + k * (X1 - X0) / 2, 20, knob >= k)).join('')}<div style="position:absolute;left:${x - 22}px;top:1px;width:44px;height:47px;border:3px solid ${INK};border-bottom-width:8px;background:#f3f2ee"><i style="position:absolute;left:13px;top:12px;width:12px;height:12px;background:${INK}"></i></div>`; }
  $('.says').style.display = w > .1 && w < 4.2 ? '' : 'none'; $('.says').style.transform = `scale(${pop(seg(w, .1, .4)) * (1 - seg(w, 4, 4.2))})`;
  // How red a hexagon is: its ring, from the reader outward, once its stop is reached.
  const lit = (d) => { const a = d < 2 ? .6 : d < 3 ? 1.65 : 2.85 + (d - 3) * .14; return [seg(w, a, a + .22) * (1 - seg(w, 3.95, 4.2)), Math.sin(Math.PI * seg(w, a, a + .34))]; };
  C.style.background = over < 0 ? '' : RED; C.style.color = over < 0 ? '' : '#f3f2ee'; C.querySelector('.k').style.color = over < 0 ? '' : '#f3f2ee';
  count($, Math.min(12, m + 1));
  const live = t > CLEAR && t < CLEAR2, hit = (d) => v < d.land ? 0 : Math.sin(Math.PI * seg(v, d.land, d.land + .42));
  // Everybody already standing is nudged by whoever knocks.
  const nudge = [0, 0]; if (live) DOCKS.forEach(d => { const h = hit(d) * .07; nudge[0] -= (pos[d.by][0] - X) * h; nudge[1] -= (pos[d.by][1] - Y) * h; });
  cells.forEach((c, n) => {
    const id = c.dataset.c, [x, y] = pos[id], far = Math.min(4, Math.round(Math.hypot(x - X, y - Y) / 178));
    const want = t < ALONE || t >= FILL ? STILL[n] : face(n * 7 + 4);
    if (id !== '0,0' && c._f !== want) { c.innerHTML = want; c._f = want; }
    c.style.background = id === '0,0' ? RED : '#cdc9c0'; c.style.zIndex = id === '0,0' ? 5 : 3; c.style.opacity = 1;
    if (id === '0,0') { if (reach) c.style.background = `color-mix(in srgb, ${INK} ${100 * seg(w, .05, .2) * (1 - seg(w, 3.95, 4.2))}%, ${RED})`; c.style.transform = `translate(${nudge[0]}px,${nudge[1]}px)`; return; }
    if (reach) {
      const rr = +id.split(',')[1], q = Math.round((x - X) / 206 - rr / 2), [red, hop] = lit(Math.max(Math.abs(q), Math.abs(rr), Math.abs(q + rr)));
      c.style.background = `color-mix(in srgb, ${RED} ${red * 100}%, #cdc9c0)`; c.style.transform = `scale(${1 + .07 * hop})`; return;
    }
    if (t < ALONE) { const a = CLEAR + (4 - far) * .24 + (n % 3) * .05; c.style.transform = `scale(${1 - ease(seg(t, a, a + .3))})`; return; }
    if (t >= FILL) { const a = FILL + .1 + (far - 1) * .3 + (n % 3) * .05; c.style.transform = `scale(${pop(seg(t, a, a + .32))})`; return; }
    if (t >= CLEAR2) { const a = CLEAR2 + (4 - far) * .14 + (n % 3) * .03; c.style.transform = `scale(${1 - ease(seg(t, a, a + .24))})`; return; }
    const k = DOCKS.findIndex(d => d.who.includes(id)), d = DOCKS[k], ux = pos[d.by][0] - X, uy = pos[d.by][1] - Y;
    let f, o = 1;
    if (!k) { f = keys(v, [[IN, FAR / 206], [IN + .45, -.03], [IN + .65, 0]]); o = seg(v, 2.1, 2.45); if (id === d.by && v > IN - .45 && v < IN + .5) c.style.background = RED; }
    else { const s = d.k; f = keys(v, [[d.at, 2.4], [d.at + 1.1 * s, .7], [d.at + 1.45 * s, .7], [d.at + 1.75 * s, -.06], [d.at + 1.97 * s, 0]]); o = seg(v, d.at, d.at + .28 * s); }
    if (v < d.land) c.style.zIndex = 6;
    const own = v > d.land + .01 ? hit(d) * .07 : 0, in_ = v > d.land + .01 ? 1 : 0;
    c.style.opacity = o; c.style.transform = `translate(${ux * (f + own) + in_ * nudge[0]}px,${uy * (f + own) + in_ * nudge[1]}px)`;
  });
  // The free places round the reader; the one given away is red until it is taken.
  const BESIDE = ['-1,0', '1,0', '-1,1', '0,1', '0,-1'], next = live && DOCKS.find(d => v < d.land), free = t > ALONE - .2 && t < FILL + .7;
  seats.forEach(s => {
    const id = s.dataset.c, plus = free && BESIDE.includes(id), hot = plus && next && next.by === id && v > (next.at ? next.at + .3 : 2.45), press = id === '1,0' ? Math.sin(Math.PI * seg(v, 2.42, 2.66)) : 0;
    s.textContent = plus ? '+' : ''; s.style.background = hot ? RED : '#e3e0d8'; s.style.color = hot ? '#f3f2ee' : ''; s.style.transform = `scale(${1 - .1 * press})`;
    s.style.opacity = plus || t <= CLEAR || t > FILL + 1.6 ? 1 : 0;
  });
  // The link on its way, and the ring that runs out where somebody lands.
  let e = ''; const p = seg(v, 2.6, IN - .4);
  if (p > 0 && p < 1) { const q = ease(p), x = mix(X, X + 206 + FAR, q), y = Y - 24 - Math.sin(Math.PI * q) * 210, s = 3.1 * (.4 + .8 * Math.sin(Math.PI * mix(.12, .72, q))); e += `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><rect x="-14" y="-10" width="28" height="20" fill="#f3f2ee"/><path d="M-14-10L0 3L14-10" fill="none"/></g>`; }
  if (live) DOCKS.forEach(d => { const r = seg(v, d.land, d.land + .8); if (r > 0 && r < 1) e += `<polygon points="${pts(...pos[d.by], 200 * (1 + 1.4 * out(r)))}" fill="none" stroke="${RED}" stroke-width="7" opacity="${1 - r}"/>`; });
  $('.ek').innerHTML = e;
}
