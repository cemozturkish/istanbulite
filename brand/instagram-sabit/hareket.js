// The three films. seek(i, t) puts post i at second t; nothing runs on a
// clock, so ciz-video.cjs can take every frame exactly. t = 0 and t = DUR[i]
// are the still, which is what makes the loop (and the grid's cover) seamless.
const DUR = [15.6, 13.2, 12.6];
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
}
const count = ($, n) => { $('h3').textContent = `2027’de ${n} defa`; };

const HAIR = [null, 'buzz', 'short', 'long', 'curly-long'];
const faces = {};
const face = (n) => faces[n] || (faces[n] = IstAvatar.html(null, HAIR[n % 5], null, n % 4 === 1 ? 'glasses' : null, n % 3 ? null : 'black').match(/<svg[\s\S]*<\/svg>/)[0]);
const hexBox = (cx, cy, w, bg, inner, more = '') => { const h = w * 2 / Math.sqrt(3); return `<div class="hex" style="left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;background:${bg};${more}">${inner}</div>`; };
const RING = [[0, 0], [1, 0], [.5, .866], [-.5, .866], [-1, 0], [-.5, -.866], [.5, -.866]];

// GÜNLÜK: the four things of a day, one after the other in one window.
const ACTS = [[1.15, sozcel], [5.45, tumcel], [8.35, guncel], [11.5, birak]], DAY_IN = [.6, 1.15], DAY_OUT = [14.3, 14.9];
function day(S, $, t) {
  let B = $('.big');
  if (!B) { $('.scene').insertAdjacentHTML('beforeend', '<div class="card big"></div>'); B = $('.big'); }
  const on = ease(seg(t, ...DAY_IN)) * (1 - ease(seg(t, ...DAY_OUT)));
  count($, t < DAY_IN[0] ? 365 : Math.max(1, Math.round(365 * seg(t, DAY_IN[0], DAY_OUT[1]))));
  $('.leaves').style.transform = `translateX(${on * 420}px)`;
  $('.c-guncel').style.transform = `translateX(${on * 700}px)`;
  $('.c-sozcel').style.opacity = on > 0 ? 0 : 1;
  // Yesterday's note runs out its 24 hours; the one just written takes its place.
  const N = $('.c-not'), gone = 11.2, back = DAY_OUT[1];
  N.querySelector('.k').textContent = `NOT · ${t < DAY_IN[0] || t > gone + .3 ? 24 : Math.max(1, 24 - Math.floor(24 * seg(t, DAY_IN[0], gone)))} SAAT`;
  N.style.opacity = t > back ? 1 : 1 - seg(t, gone, gone + .3);
  N.style.transform = t > back ? `scale(${pop(seg(t, back, back + .35))})` : '';
  B.style.display = on > 0 ? '' : 'none';
  if (on <= 0) return;
  const a = [84, 92, 440, 446], b = [84, 92, 912, 676], q = a.map((v, k) => mix(v, b[k], on));
  Object.assign(B.style, { left: q[0] + 'px', top: q[1] + 'px', width: q[2] + 'px', height: q[3] + 'px' });
  let n = 0; while (n < 3 && t >= ACTS[n + 1][0]) n++;
  const turn = n ? seg(t, ACTS[n][0], ACTS[n][0] + .2) : 1, end = n < 3 ? 1 - seg(t, ACTS[n + 1][0] - .15, ACTS[n + 1][0]) : 1;
  B.innerHTML = ACTS[n][1](t - ACTS[n][0], seg(on, .6, 1) * turn * end);
}
// As the game plays: a letter in its place STAYS on the board, only the others
// are typed again, and the last guess stands behind as the faint second comb.
function sozcel(t, op) {
  const G = [['KAVUN', '.krk.'], ['SABUR', '.k.kk'], ['VAPUR', 'kkkkk']], STEP = 1.36, W = 150, H = W * 2 / Math.sqrt(3);
  const g = Math.max(0, Math.min(2, Math.floor(t / STEP))), u = Math.max(0, t - g * STEP), won = g === 2 && u > .95;
  const fill = { k: INK, r: RED, '.': GONE }, at = (j) => [378 + (j > 1 ? j - 1.5 : j) * W, 176 + (j > 1 ? H * .75 : 0)];
  const locked = (j) => G.slice(0, g).some(x => x[1][j] === 'k');
  let s = '', typedAt = 0;
  if (g) for (let j = 0; j < 5; j++) {
    const [x, y] = at(j);
    s += `<g opacity="${.26 * seg(u, 0, .2)}" transform="translate(${x - 1.5 * W} ${y + H * .75})"><polygon points="${pts(0, 0, W - 9)}" fill="${fill[G[g - 1][1][j]]}"/><text y="26" font-size="72" font-weight="900" text-anchor="middle" fill="${G[g - 1][1][j] === '.' ? INK : '#f3f2ee'}">${G[g - 1][0][j]}</text></g>`;
  }
  for (let j = 0; j < 5; j++) {
    const [x, y] = at(j), keep = locked(j), when = .14 + (keep ? 0 : typedAt++) * .1, typed = keep || u > when;
    const flip = keep ? 1 : seg(u, .62 + j * .05, .8 + j * .05), told = flip > .5, c = G[g][1][j];
    const sq = Math.abs(Math.cos(Math.PI * flip)) || .01, sc = won ? 1 + .06 * Math.sin(Math.PI * seg(u, .98 + j * .04, 1.24 + j * .04)) : typed && !keep ? mix(.9, 1, seg(u, when, when + .1)) : 1;
    s += `<g transform="translate(${x} ${y}) scale(${sc} ${sc * sq})"><polygon points="${pts(0, 0, W - 9)}" fill="${told ? fill[c] : '#f3f2ee'}" stroke="${told ? fill[c] : INK}" stroke-width="5"/>`
      + (typed ? `<text y="27" font-size="76" font-weight="900" text-anchor="middle" fill="${told ? (c === '.' ? INK : '#f3f2ee') : INK}">${G[g][0][j]}</text>` : '') + '</g>';
  }
  for (let r = 0; r <= g; r++) for (let j = 0; j < 5; j++) if (r < g || u > .98)
    s += `<polygon points="${pts(192 + r * 268 - 101 + j * 47, 600, 43)}" fill="${fill[G[r][1][j]]}"/>`;
  return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">SÖZCEL</div>
    <svg width="906" height="664" style="position:absolute;left:0;top:0;font-family:Inter">${s}</svg></div>`;
}
// Sixteen pieces, four sentences: four are picked, and they come together.
function tumcel(t, op) {
  const Q = [['BİR FİNCAN', 'KAHVENİN', 'KIRK YIL', 'HATIRI VARDIR'], ['DAMLAYA', 'DAMLAYA', 'GÖL', 'OLUR'], ['SAKLA', 'SAMANI', 'GELİR', 'ZAMANI'], ['GÜLÜ SEVEN', 'DİKENİNE', 'DE', 'KATLANIR']];
  const MIXED = [[2,1],[0,3],[1,0],[3,2],[0,1],[3,0],[2,3],[1,3],[3,3],[1,2],[0,0],[2,0],[1,1],[2,2],[3,1],[0,2]];
  const STEP = 1.3, n = Math.max(0, Math.min(1, Math.floor(t / STEP))), u = Math.max(0, t - n * STEP), W = 205, H = 118, G = 10;
  const place = (solved, q, f) => {
    if (q < solved) return [f, q];
    const left = MIXED.filter(m => m[0] >= solved), k = left.findIndex(m => m[0] === q && m[1] === f);
    return [k % 4, solved + Math.floor(k / 4)];
  };
  const go = ease(seg(u, .62, .95));
  let s = '';
  MIXED.forEach(([q, f]) => {
    const a = place(n, q, f), b = place(n + 1, q, f), x = 28 + mix(a[0], b[0], go) * (W + G), y = 116 + mix(a[1], b[1], go) * (H + G);
    const done = q < n, sel = q === n && u > .15 + f * .1, col = q ? RED : INK, dark = done || sel;
    // The gaps close once the four stand in line.
    const shut = done ? 1 : q === n ? seg(u, .95, 1.05) : 0;
    s += `<div style="position:absolute;left:${x}px;top:${y}px;width:${W + (f < 3 ? G * shut + (shut ? 1 : 0) : 0)}px;height:${H}px;background:${dark ? col : '#f3f2ee'};color:${dark ? '#f3f2ee' : INK};border:${done || shut === 1 ? 0 : 3}px solid ${dark ? col : INK};z-index:${q === n ? 2 : 1};display:flex;align-items:center;justify-content:center;font-size:23px;font-weight:800;white-space:nowrap;transform:scale(${sel && !go ? .96 : 1})">${Q[q][f]}</div>`;
  });
  return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">TÜMCEL</div>
    <div class="t" style="position:absolute;left:28px;top:54px;margin:0">Parçalardan cümle kur.</div>${s}</div>`;
}
function guncel(t, op) {
  const C = [['Boğaz’da vapur seferleri sis yüzünden durdu.', 1], ['Galata Kulesi yeniden ziyarete açıldı.', 0], ['Kadıköy’e yılın ilk karı yağdı.', 1], ['Adalar’da son fayton seferi yapıldı.', 0]];
  const STEP = 1.05, n = Math.min(2, Math.floor(t / STEP)), u = t - n * STEP;
  let s = '';
  for (let k = 3; k >= n; k--) {
    const throwing = k === n, p = throwing ? seg(u, .5, 1) : 0, m = Math.pow(p, 1.6), dir = C[k][1] ? 1 : -1;
    const depth = Math.max(0, k - n - seg(u, .7, 1));
    if (depth > 2.01) continue;
    s += `<div class="card" style="left:80px;top:${176 - depth * 22}px;width:740px;height:384px;padding:44px 46px;transform:translateX(${dir * m * 900}px) rotate(${dir * m * 13}deg) scale(${1 - depth * .045})">
      <div class="t" style="font-size:62px;line-height:72px;margin:0;font-weight:800">${C[k][0]}</div>
      <div class="stamp" style="position:absolute;bottom:34px;${dir > 0 ? 'left' : 'right'}:40px;transform:rotate(${dir * -5}deg);opacity:${throwing ? seg(u, .32, .5) : 0};${dir > 0 ? '' : 'color:#6b6b6b;border-color:#6b6b6b'}">${dir > 0 ? 'DÜN' : 'GEÇMİŞ HABER'}</div></div>`;
  }
  return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">GÜNCEL</div>
    <div class="t" style="position:absolute;left:28px;top:54px;margin:0">Hangileri dün oldu?</div>${s.replace(/class="card" style="/g, 'class="card" style="position:absolute;')}</div>`;
}

// A note is written, put on the petek, and stands over whoever wrote it.
function birak(t, op) {
  const T = 'Moda sahili bu akşam çok güzel.', n = Math.round(T.length * seg(t, .2, 1.15)), hit = seg(t, 1.25, 1.33) - seg(t, 1.4, 1.5), away = seg(t, 1.5, 1.68);
  const form = `<div style="position:absolute;inset:0;opacity:${1 - away}"><div class="t" style="position:absolute;left:28px;top:54px;margin:0">Peteğe bir not bırak.</div>
    <div style="position:absolute;left:28px;top:140px;width:850px;height:330px;border:3px solid ${INK};padding:30px 34px;font-size:66px;line-height:78px;font-weight:700;letter-spacing:-.02em">${T.slice(0, n)}<span style="color:${RED};font-weight:400">${n < T.length || t < 1.2 ? '|' : ''}</span></div>
    <div class="btn" style="position:absolute;left:28px;top:${500 + hit * 5}px;width:850px;height:${104 - hit * 5}px;border-bottom-width:${8 - hit * 5}px;border-color:#000;background:${INK};color:#f3f2ee;font-size:30px">PETEĞE KOY</div></div>`;
  if (away <= 0) return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">NOTLAR</div>${form}</div>`;
  const W = 148, cx = 453, cy = 432, b = pop(seg(t, 2.05, 2.35));
  const ring = RING.map(([x, y], k) => { const p = pop(seg(t, 1.6 + (k ? .1 : 0), 1.85 + (k ? .1 + k * .02 : 0))); return hexBox(cx + x * (W + 10), cy + y * (W + 10), W, k ? '#cdc9c0' : RED, face(k ? k * 3 + 2 : 2), `transform:scale(${p})`); }).join('');
  return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">NOTLAR</div>${away < 1 ? form : ''}${ring}
    <div class="card" style="position:absolute;left:113px;top:86px;width:680px;padding:22px 30px 26px;transform:scale(${b});transform-origin:50% 112%"><div class="t" style="margin:0;font-size:37px;text-align:center;white-space:nowrap">“${T}”</div>
    <svg width="60" height="40" style="position:absolute;left:307px;top:100%"><path d="M4 0L30 34L56 0" fill="#f3f2ee" stroke="${INK}" stroke-width="7"/></svg></div></div>`;
}

// HAFTALIK: the week walks past. Each day an evening, its guest list on the
// kefil's petek, and the week's board moving; then the week is won.
function weekFilm(S, $, t) {
  const E = [['PAZARTESİ 19:30 · BEŞİKTAŞ', 'Kitap kulübü'], ['SALI 18:00 · ÜSKÜDAR', 'Sahilde yürüyüş'], ['ÇARŞAMBA 20:30 · BEYOĞLU', 'Açık mikrofon'],
    ['PERŞEMBE 19:00 · ŞİŞLİ', 'Kahve ve satranç'], ['CUMA 20:00 · KADIKÖY', 'Masa oyunu gecesi'], ['CUMARTESİ 14:00 · FATİH', 'Balat’ta fotoğraf turu'], ['PAZAR 11:00 · SARIYER', 'Uzun kahvaltı']];
  // Who answers how, round the kefil (1 going, 0 not); place 1 is the reader.
  const GO = [[1,1,0,1,1,0], [0,1,1,1,0,1], [1,1,1,0,1,1], [1,0,1,1,0,1], [1,1,1,1,1,1], [0,1,0,1,1,1], [1,1,1,1,0,1]];
  const A = .6, B = 1.2, D = 1.12, Z = B + 7 * D, WIN = Z + .3, END = WIN + 2.3, HOME = END + .6;
  const f = (t - B) / D, i = Math.max(0, Math.min(6, Math.floor(f))), u = clamp(f - i) * D, walk = t >= B && t < Z;
  if (!$('.guests')) {
    $('.c-etkinlik').insertAdjacentHTML('beforeend', '<div class="rsvp" style="overflow:hidden"></div>');
    $('.c-ilce').insertAdjacentHTML('beforeend', '<div class="oyuncu" style="overflow:hidden"></div>');
    $('.scene').insertAdjacentHTML('beforeend', '<div class="guests" style="left:0;top:0"></div><div class="card win-card" style="left:1164px;top:394px;width:912px;height:560px;padding:40px 48px"></div>');
  }
  count($, t < A || t >= Z ? 52 : Math.max(1, Math.round(52 * seg(t, A, Z))));
  let at = 3;
  if (t > A && t < B) at = mix(3, 0, ease(seg(t, A, B)));
  else if (walk) at = i + (i < 6 ? ease(seg(u, D - .28, D)) : 0);
  else if (t >= Z) at = mix(6, 3, ease(seg(t, END, HOME)));
  $('.leaves').style.transform = `translateX(${(3 - at) * 236}px)`;
  const lit = t >= B - .1 && t < END + .3 ? Math.min(6, Math.round(at)) : 4;
  S.querySelectorAll('.leaf').forEach((l, k) => l.classList.toggle('on', k === lit));
  // The layout of the walk, and what gives way to the winner.
  const mid = ease(seg(t, A, B)) * (t >= END ? 0 : 1), show = 1 - seg(t, Z, Z + .25) + ease(seg(t, END + .25, HOME)), d = Math.min(6, lit);
  $('.petek').style.transform = `translateX(${(ease(seg(t, A, B)) - ease(seg(t, END, HOME))) * 380}px)`;
  const c = $('.c-etkinlik'), ev = t >= B - .1 && t < END ? E[walk ? i : 6] : E[4];
  c.querySelector('.k').textContent = ev[0]; c.querySelector('.t').textContent = ev[1];
  c.style.left = mix(1424, 1164, mid) + 'px'; c.style.width = mix(540, 912, mid) + 'px';
  let k = 1; if (walk) { k = pop(seg(u, 0, .24)); if (i < 6) k *= 1 - seg(u, D - .24, D - .1); } else if (t > B - .15 && t < B) k = 0;
  c.style.transform = `scale(${k})`; c.style.transformOrigin = '50% 0'; c.style.opacity = show;
  const press = walk ? seg(u, .34, .4) : 1, mine = GO[walk ? i : 6][0];
  const b = (txt, hit) => `<div class="btn" style="width:415px;height:76px;border-bottom-width:${mix(8, 3, hit)}px;transform:translateY(${hit * 3}px);${hit ? `background:${RED};border-color:${RED};color:#f3f2ee` : press ? 'opacity:.4' : ''}">${txt}</div>`;
  const R = $('.rsvp'); R.style.height = mid * 98 + 'px';
  R.innerHTML = mid ? `<div style="display:flex;gap:20px;margin-top:20px">${b('GİDİYORUM', mine ? press : 0)}${b('GİTMİYORUM', mine ? 0 : press)}</div>` : '';
  // The guest list: the kefil in the middle, everybody answering in turn.
  const g = $('.guests'); g.style.opacity = t < Z ? 1 : 1 - seg(t, Z, Z + .25);
  g.innerHTML = walk || (t >= Z && t < Z + .25) ? RING.map(([x, y], n) => {
    const w = 126, cx = 1364 + x * (w + 8), cy = 868 + y * (w + 8), v = t >= Z ? 9 : u, said = n && v > .36 + (n - 1) * .055, go = n && GO[i][n - 1];
    const s = (walk ? pop(seg(u, .06 + (n ? .07 : 0), .3 + (n ? .07 : 0))) * (i < 6 ? 1 - seg(u, D - .24, D - .1) : 1) : 1) * (1 + .1 * Math.sin(Math.PI * (said ? seg(v, .36 + (n - 1) * .055, .56 + (n - 1) * .055) : 0)));
    return hexBox(cx, cy, w, !n ? INK : said && go ? RED : '#cdc9c0', face(i * 7 + n * 3 + 1), `transform:scale(${s});opacity:${said && !go ? .35 : 1}`)
      + (n ? '' : `<div style="position:absolute;left:${cx - 50}px;top:${cy + 40}px;width:100px;text-align:center;background:#f3f2ee;border:3px solid ${INK};font-size:17px;line-height:24px;font-weight:800;letter-spacing:2px;transform:scale(${s});z-index:2">KEFİL</div>`);
  }).join('') : '';
  // The board: districts, and under them the players.
  const L = $('.c-ilce'); L.style.left = mix(1210, 1596, mid) + 'px'; L.style.width = mix(660, 480, mid) + 'px'; L.style.opacity = show;
  L.querySelector('.k').textContent = mid ? 'HAFTANIN İLÇELERİ' : 'HAFTANIN İLÇESİ';
  const O = $('.oyuncu'); O.style.height = mid * 186 + 'px';
  if (!O.innerHTML) O.innerHTML = `<div class="k" style="margin-top:14px">HAFTANIN OYUNCULARI</div><div class="rank" style="margin-top:16px">${['AYŞE', 'MERT', 'DENİZ'].map(n => `<div><u></u>${n}<s></s></div>`).join('')}</div>`;
  const board = (rows, P) => {
    const day = t < A || t >= Z ? 6 : t < B ? 0 : (i + ease(clamp(u / (D - .2)))) * 6 / 7, j = Math.floor(day);
    let v = P.map(r => mix(r[j], r[Math.min(6, j + 1)], day - j));
    if (t >= A && t < B) v = P.map(r => r[6] * (1 - ease(seg(t, A, B))));
    rows.forEach((r, n) => {
      const soft = v.reduce((q, o, m) => m === n ? q : q + clamp((o - v[n]) / 5 + .5), 0), rank = Math.max(...v) < 3 ? n : soft;
      r.style.top = rank * 48 + 'px'; r.querySelector('u').textContent = Math.round(rank) + 1;
      r.querySelector('s').style.cssText = `width:${v[n]}%;background:${Math.round(rank) === 0 ? RED : INK}`;
    });
  };
  const rows = [...S.querySelectorAll('.rank > div')];
  board(rows.slice(0, 3), [[0, 12, 22, 34, 50, 74, 100], [0, 20, 26, 52, 60, 78, 84], [0, 27, 40, 46, 55, 58, 66]]);
  board(rows.slice(3), [[0, 10, 30, 38, 62, 70, 100], [0, 24, 36, 58, 66, 84, 90], [0, 16, 20, 44, 48, 60, 72]]);
  // The week is over.
  const X = $('.win-card'), q = seg(t, WIN, WIN + .35), bye = 1 - seg(t, END, END + .25);
  X.style.display = t >= WIN && bye ? '' : 'none'; X.style.opacity = bye; X.style.transform = `scale(${pop(q)})`;
  const line = (a) => { const e = out(seg(t, WIN + a, WIN + a + .35)); return `opacity:${e};transform:translateY(${(1 - e) * 40}px)`; };
  if (t >= WIN) X.innerHTML = `<div class="k">HAFTANIN KAZANANI</div><div style="font-size:158px;line-height:176px;font-weight:900;letter-spacing:-.05em;color:${RED};${line(.25)}">KADIKÖY</div>
    <div class="k" style="margin-top:44px;${line(.7)}">HAFTANIN OYUNCUSU</div><div style="display:flex;align-items:center;gap:28px;margin-top:20px;${line(.8)}"><div class="hex" style="position:relative;width:150px;height:173px;background:${INK}">${face(3)}</div><div style="font-size:66px;line-height:74px;font-weight:900;letter-spacing:-.03em">Üsküdar’dan<br>Ayşe</div></div>`;
}

// AYLIK: the month turns, the reader is left alone, and peteks come and dock
// beside them whole, turned to fit, the way an invite link brings them.
const DOCK = { one: ['1,0'], left: ['-1,0', '-2,0', '-1,1', '-2,1', '-3,1'], top: ['2,0', '0,-1', '1,-1', '2,-1'],
  low: ['0,1', '1,1', '2,1', '0,2', '1,2', '2,2'], foot: ['-3,2', '-2,2', '-1,2', '-4,3', '-3,3', '-2,3', '-1,3', '0,3', '1,3', '2,3'], few: ['-1,1', '-2,1', '-2,2'], pair: ['0,-1', '1,-1'] };
const FROM = { one: [560, -60, 0], left: [-760, 120, 60], top: [620, -260, -60], low: [620, 420, 60], foot: [-200, 640, -60], few: [-640, 380, -60], pair: [480, -300, 60] };
// [starts, seconds between peteks, who comes, in order]
const MONTHS = [[1.1, .82, ['one', 'left', 'pair']], [4.55, .68, ['few', 'one', 'top', 'low']], [8.55, .52, ['one', 'left', 'top', 'low', 'foot']]], FLIGHT = .72;
let STILL = null;
function month(S, $, t) {
  const M = ['OCAK','ŞUBAT','MART','NİSAN','MAYIS','HAZİRAN','TEMMUZ','AĞUSTOS','EYLÜL','EKİM','KASIM','ARALIK'];
  const cells = [...S.querySelectorAll('.cell')], seats = [...S.querySelectorAll('.seat')], CUT = [.95, 4.4, 7.35];
  if (!STILL) STILL = cells.map(c => c.innerHTML);
  let p = 0; while (p < 3 && t >= CUT[p]) p++;
  // March to the new January: the months between go by on the label alone.
  const fly = Math.min(9, Math.floor((t - CUT[2]) / .13)), m = p === 0 ? 0 : p < 3 ? p : fly < 9 ? 3 + fly : 12;
  $('.c-ay .k').textContent = M[m % 12] + ' PETEĞİ';
  count($, t < .5 || m === 12 ? 12 : m + 1);
  const leave = p < 3 ? 1 - ease(seg(t, CUT[p] - .25, CUT[p])) : 1, plan = p ? MONTHS[p - 1] : null;
  const land = plan ? plan[2].map((_, k) => plan[0] + k * plan[1] + FLIGHT) : [], hits = land.map(a => t < a ? 0 : Math.sin(Math.PI * seg(t, a, a + .24)));
  const by = {}; if (plan) plan[2].forEach((g, k) => DOCK[g].forEach(c => { by[c] = k; }));
  const alone = p > 0 && t < DUR[2] - .5;
  cells.forEach((c, n) => {
    const id = c.dataset.c, me = id === '0,0', k = by[id];
    if (me) { c.style.zIndex = 5; c.style.transform = `scale(${1 + .07 * Math.max(0, ...hits)})`; return; }
    if (!p) { c.style.transform = leave < 1 ? `scale(${leave})` : ''; c.style.zIndex = ''; return; }
    if (k === undefined) { c.style.transform = 'scale(0)'; return; }
    const want = p === 3 ? STILL[n] : face(n * 7 + p * 11); if (c._f !== want) { c.innerHTML = want; c._f = want; }
    // The whole petek moves as one: turned about its own middle, then in.
    const g = plan[2][k], G = cells.filter(x => DOCK[g].includes(x.dataset.c)), mx = G.reduce((q, x) => q + +x.dataset.x, 0) / G.length, my = G.reduce((q, x) => q + +x.dataset.y, 0) / G.length;
    const u = seg(t, land[k] - FLIGHT, land[k]), far = 1 - (u < 1 ? 1 - Math.pow(1 - u, 2.6) : 1), turn = 1 - ease(seg(u, .1, .72)), a = FROM[g][2] * turn * Math.PI / 180;
    const x = c.dataset.x - mx, y = c.dataset.y - my, dx = x * Math.cos(a) - y * Math.sin(a) - x + FROM[g][0] * far, dy = x * Math.sin(a) + y * Math.cos(a) - y + FROM[g][1] * far;
    const s = u <= 0 ? 0 : leave * (1 + .06 * hits[k]);
    c.style.zIndex = u < 1 ? 6 : 3; c.style.transform = `translate(${dx}px,${dy}px) scale(${s})`;
  });
  // The free places round the reader; the one being pressed goes red.
  const next = plan ? land.findIndex(a => t < a) : -1, BESIDE = ['-1,0', '1,0', '-1,1', '0,1', '-1,-1', '0,-1'];
  const hot = next < 0 ? null : DOCK[plan[2][next]].find(c => BESIDE.includes(c));
  seats.forEach(s => { const id = s.dataset.c, plus = alone && BESIDE.includes(id); s.textContent = plus ? '+' : ''; const h = plus && id === hot; s.style.background = h ? RED : '#e3e0d8'; s.style.color = h ? '#f3f2ee' : ''; });
}
