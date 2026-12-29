// The three films. seek(i, t) puts post i at second t; nothing runs on a
// clock, so ciz-video.cjs can take every frame exactly. t = 0 and t = DUR[i]
// are the still, which is what makes the loop (and the grid's cover) seamless.
const DUR = [11, 8.4, 9.9];
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const out = (x) => 1 - Math.pow(1 - x, 3);
const pop = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
const mix = (a, b, x) => a + (b - a) * x;
const INK = '#161616', RED = '#B93631', GONE = '#d6d6d6';

function seek(i, t) {
  const S = document.querySelectorAll('.p')[i], $ = (q) => S.querySelector(q);
  if (t >= DUR[i]) t = 0;
  [day, weekFilm, month][i](S, $, t);
}
const count = ($, n) => { $('h3').textContent = `2027’de ${n} defa`; };

// GÜNLÜK: Sözcel is played, then Güncel, while a day runs out of the note.
function day(S, $, t) {
  let B = $('.big');
  if (!B) {
    $('.scene').insertAdjacentHTML('beforeend', '<div class="card big"></div>');
    B = $('.big');
  }
  const IN = [.7, 1.25], SWAP = 5.35, OUT = [9.3, 9.9];
  const on = ease(seg(t, ...IN)) * (1 - ease(seg(t, ...OUT)));
  count($, t < IN[0] ? 365 : Math.max(1, Math.round(365 * seg(t, IN[0], OUT[1]))));
  // What stands beside the games steps off to the right while they are played.
  $('.leaves').style.transform = `translateX(${on * 420}px)`;
  $('.c-guncel').style.transform = `translateX(${on * 700}px)`;
  $('.c-sozcel').style.opacity = on > 0 ? 0 : 1;
  // The note's own day: 24 hours, then it is gone and a new one is put up.
  const N = $('.c-not'), h = 24 - Math.floor(24 * seg(t, IN[0], 9)), fresh = t > 9.9;
  N.querySelector('.k').textContent = `NOT · ${fresh || t < IN[0] ? 24 : h} SAAT`;
  N.style.opacity = fresh ? 1 : 1 - seg(t, 8.8, 9.1);
  N.style.transform = fresh ? `scale(${pop(seg(t, 9.95, 10.3))})` : '';
  B.style.display = on > 0 ? '' : 'none';
  if (on <= 0) return;
  // The window grows out of the small Sözcel card and goes back into it.
  const a = [84, 92, 440, 446], b = [84, 92, 912, 676], q = a.map((v, k) => mix(v, b[k], on));
  Object.assign(B.style, { left: q[0] + 'px', top: q[1] + 'px', width: q[2] + 'px', height: q[3] + 'px' });
  B.innerHTML = t < SWAP ? sozcel(t - IN[1], seg(on, .6, 1)) : guncel(t - SWAP, seg(on, .6, 1));
}
function sozcel(t, op) {
  const G = [['KAVUN', '.krk.'], ['SABUR', '.k.kk'], ['VAPUR', 'kkkkk']], STEP = 1.3, W = 186, H = W * 2 / Math.sqrt(3);
  const g = Math.max(0, Math.min(2, Math.floor(t / STEP))), u = Math.max(0, t - g * STEP), won = g === 2 && u > .95;
  const fill = { k: INK, r: RED, '.': GONE };
  let s = '';
  for (let j = 0; j < 5; j++) {
    // VA / PUR: the second syllable a step down and half a hexagon right.
    const low = j > 1, x = 221 + (low ? j - 2 + .5 : j) * W, y = 208 + (low ? H * .75 : 0);
    const typed = u > .06 + j * .085, flip = seg(u, .55 + j * .06, .73 + j * .06), told = flip > .5, c = G[g][1][j];
    const sq = Math.abs(Math.cos(Math.PI * flip)) || .01, sc = won ? 1 + .07 * Math.sin(Math.PI * seg(u, .95 + j * .05, 1.25 + j * .05)) : typed ? mix(.9, 1, seg(u, .06 + j * .085, .16 + j * .085)) : 1;
    s += `<g transform="translate(${x} ${y}) scale(${sc} ${sc * sq})"><polygon points="${pts(0, 0, W - 10)}" fill="${told ? fill[c] : '#fff'}" stroke="${told ? fill[c] : INK}" stroke-width="5"/>`
      + (typed ? `<text y="33" font-size="92" font-weight="900" text-anchor="middle" fill="${told ? (c === '.' ? INK : '#fff') : INK}">${G[g][0][j]}</text>` : '') + '</g>';
  }
  // Every guess stays as colours at the foot.
  for (let r = 0; r <= g; r++) for (let j = 0; j < 5; j++) if (r < g || u > .95)
    s += `<polygon points="${pts(192 + r * 268 - 101 + j * 47, 560, 43)}" fill="${fill[G[r][1][j]]}"/>`;
  return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">SÖZCEL</div>
    <svg width="906" height="664" style="position:absolute;left:0;top:0;font-family:Inter">${s}</svg></div>`;
}
function guncel(t, op) {
  const C = [['Boğaz’da vapur seferleri sis yüzünden durdu.', 1], ['Galata Kulesi yeniden ziyarete açıldı.', 0], ['Kadıköy’e yılın ilk karı yağdı.', 1], ['Adalar’da son fayton seferi yapıldı.', 0]];
  const STEP = 1.2, n = Math.min(3, Math.floor(t / STEP)), u = t - n * STEP;
  let s = '';
  for (let k = 3; k >= n; k--) {
    const throwing = k === n && n < 3, p = throwing ? seg(u, .5, 1.05) : 0, m = Math.pow(p, 1.6), dir = C[k][1] ? 1 : -1;
    const depth = Math.max(0, k - n - (n < 3 ? seg(u, .75, 1.05) : 0));
    if (depth > 2.01) continue;
    s += `<div class="card" style="left:80px;top:${176 - depth * 22}px;width:740px;height:384px;padding:44px 46px;transform:translateX(${dir * m * 900}px) rotate(${dir * m * 13}deg) scale(${1 - depth * .045})">
      <div class="t" style="font-size:62px;line-height:72px;margin:0;font-weight:800">${C[k][0]}</div>
      <div class="stamp" style="position:absolute;bottom:34px;${dir > 0 ? 'left' : 'right'}:40px;transform:rotate(${dir * -5}deg);opacity:${throwing ? seg(u, .32, .5) : 0};${dir > 0 ? '' : 'color:#6b6b6b;border-color:#6b6b6b'}">${dir > 0 ? 'DÜN' : 'GEÇMİŞ HABER'}</div></div>`;
  }
  return `<div style="inset:0;opacity:${op}"><div class="k" style="position:absolute;left:28px;top:24px">GÜNCEL</div>
    <div class="t" style="position:absolute;left:28px;top:54px;margin:0">Hangileri dün oldu?</div>${s.replace(/class="card" style="/g, 'class="card" style="position:absolute;')}</div>`;
}

// HAFTALIK: the week walks past, an evening for each day, and the districts race under it.
function weekFilm(S, $, t) {
  const E = [['PAZARTESİ 19:30 · BEŞİKTAŞ', 'Kitap kulübü'], ['SALI 18:00 · ÜSKÜDAR', 'Sahilde yürüyüş'], ['ÇARŞAMBA 20:30 · BEYOĞLU', 'Açık mikrofon'],
    ['PERŞEMBE 19:00 · ŞİŞLİ', 'Kahve ve satranç'], ['CUMA 20:00 · KADIKÖY', 'Masa oyunu gecesi'], ['CUMARTESİ 14:00 · FATİH', 'Balat’ta fotoğraf turu'], ['PAZAR 11:00 · SARIYER', 'Uzun kahvaltı']];
  const A = .7, B = 1.3, D = .78, Z = B + 7 * D, END = Z + .6;
  const f = (t - B) / D, i = Math.max(0, Math.min(6, Math.floor(f))), u = clamp(f - i), live = t > A && t < Z + .15;
  count($, t < A || t >= END ? 52 : Math.max(1, Math.round(52 * seg(t, A, Z))));
  // Where the strip stands, as the day under the middle of the post (3 at rest).
  let at = 3;
  if (t > A && t < B) at = mix(3, 0, ease(seg(t, A, B)));
  else if (t >= B && t < Z) at = i + (i < 6 ? ease(seg(u, .72, 1)) : 0);
  else if (t >= Z && t < END) at = mix(6, 3, ease(seg(t, Z, END)));
  $('.leaves').style.transform = `translateX(${(3 - at) * 236}px)`;
  const lit = live && t >= B - .1 ? Math.min(6, Math.round(at)) : 4;
  S.querySelectorAll('.leaf').forEach((l, k) => l.classList.toggle('on', k === lit));
  const c = $('.c-etkinlik'), ev = live && t >= B - .1 ? E[lit] : E[4];
  c.querySelector('.k').textContent = ev[0]; c.querySelector('.t').textContent = ev[1];
  // Under the lit day while the week walks; back under Friday at rest.
  const mid = ease(seg(t, A, B)) * (1 - ease(seg(t, Z, END)));
  c.style.width = mix(540, 640, mid) + 'px'; c.style.left = mix(1424, 1300, mid) + 'px';
  let k = 1;
  if (t >= B && t < Z) { k = pop(seg(u, 0, .28)); if (i < 6) k *= 1 - seg(u, .74, .92); }
  c.style.transform = `scale(${k})`; c.style.transformOrigin = '50% 0';
  // Points at the end of each day; the last one is the board as the still has it.
  const P = [[0, 12, 22, 30, 47, 70, 100], [0, 20, 26, 52, 60, 78, 84], [0, 27, 40, 46, 55, 58, 66]].map(r => r.concat(r[6]));
  const day = t < A || t >= Z ? 6 : t < B ? 0 : i + ease(u), j = Math.floor(day);
  let v = P.map(r => mix(r[j], r[Math.min(7, j + 1)], day - j));
  if (t >= A && t < B) v = [100, 84, 66].map(x => x * (1 - ease(seg(t, A, B))));
  const rows = [...S.querySelectorAll('.rank > div')];
  rows.forEach((r, n) => {
    // A soft rank: each rival ahead is a place down, sliding as they pass.
    const y = v.reduce((q, o, m) => m === n ? q : q + clamp((o - v[n]) / 5 + .5), 0);
    const tie = Math.max(...v) < 3, rank = tie ? n : y;
    r.style.top = rank * 48 + 'px'; r.querySelector('u').textContent = Math.round(rank) + 1;
    r.querySelector('s').style.cssText = `width:${v[n]}%;background:${Math.round(rank) === 0 ? RED : INK}`;
  });
}

// AYLIK: twelve months, twelve peteks. The reader stays; everybody else is somebody new.
let CAST = null;
function month(S, $, t) {
  const M = ['OCAK','ŞUBAT','MART','NİSAN','MAYIS','HAZİRAN','TEMMUZ','AĞUSTOS','EYLÜL','EKİM','KASIM','ARALIK'];
  const cells = [...S.querySelectorAll('.cell')];
  if (!CAST) {
    let seed = 2027; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)];
    const still = cells.map(c => c.innerHTML);
    CAST = M.map((_, m) => cells.map((c, k) => m === 0 || +c.dataset.me ? still[k] : rnd() < .3 ? '' :
      IstAvatar.html(null, pick([null, 'buzz', 'short', 'long', 'curly-long']), null, rnd() < .25 ? 'glasses' : null, rnd() < .35 ? 'black' : null).match(/<svg[\s\S]*<\/svg>/)[0]));
    CAST.push(CAST[0]);
  }
  // January clears at .8; the first months are given time, the rest run.
  const cut = [.8]; for (let m = 1; m < 12; m++) cut.push(cut[m - 1] + (m < 3 ? 1 : .68));
  let m = 0; while (m < 12 && t >= cut[m]) m++;
  count($, t < cut[0] - .3 || m === 12 ? 12 : m + 1);
  $('.c-ay .k').textContent = M[m % 12] + ' PETEĞİ';
  cells.forEach((c, k) => {
    if (+c.dataset.me) { c.style.zIndex = 2; return; }
    const lag = (+c.dataset.d) * .03;
    // Going, just before the month turns; coming, just after it.
    const goes = m < 12 ? 1 - seg(t, cut[m] - .16, cut[m]) : 1, comes = m ? pop(seg(t, cut[m - 1] + lag, cut[m - 1] + lag + .22)) : 1;
    if (c.dataset.m !== String(m)) { c.innerHTML = CAST[m][k]; c.dataset.m = m; }
    c.style.transform = `scale(${CAST[m][k] ? Math.max(0, Math.min(goes, comes)) : 0})`;
  });
}
