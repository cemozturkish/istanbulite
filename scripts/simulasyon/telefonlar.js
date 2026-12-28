// The phones' simulation: a wall of pictures (shoot.cjs) and, on a press,
// the app itself at that phone's size. devices.js holds the phones and the
// screens; how each screen is reached is GO, below.
(function () {
  const S = window.IstSim, { PHONES, SCREENS } = window.SimPhones, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let win = null, run = 0;
  const { DRIVE, openGame, until, q, tap, settled, wait } = SimDrive(() => win, () => run);
  const frame = () => (q('#fb-inline-frame').src ? q('#fb-inline-frame') : q('#fb-game-frame'));
  const inGame = (sel) => { const f = frame(); return f.contentDocument && f.contentDocument.querySelector(sel); };
  const games = async (key) => { win.__fb.homeStop(1); await settled(); await openGame(key); };
  const DOOR = { kapi: 1, kayit: 1 };
  const GO = {
    petek: async () => {}, sehir: DRIVE.city, etkinlik: DRIVE.event, ajanda: DRIVE.agenda, ay: DRIVE.month, not: DRIVE.note, plan: DRIVE.plan,
    butun: DRIVE.whole, profil: DRIVE.profile, kisisel: DRIVE.customize, ayar: DRIVE.settings, oyunlar: DRIVE.games,
    cagri: async () => tap(await until(() => q('#fb-petek .ist-hive-cell[data-dir]'))),
    uye: async () => { await DRIVE.member(); await wait(700); tap(await until(() => q('#ist-pc-me'))); await until(() => q('#member-sheet.open')); },
    'sozcel-giris': async () => { await games('sozcel'); await until(() => inGame('#sz-intro.szi-in')); await wait(1200); }, 'guncel-giris': async () => { await games('guncel'); await until(() => inGame('#gn-intro-ov.gi-in')); await wait(1200); },
    sozcel: async () => { win.__fb.homeStop(1); await settled(); await DRIVE.game('sozcel', 'black'); },
    'sozcel-son': async () => { await games('sozcel'); await until(() => inGame('#sz-results.sr-in'), 12000); await wait(1500); },
    guncel: async () => { win.__fb.homeStop(1); await settled(); await DRIVE.game('guncel'); },
    'guncel-son': async () => { win.__fb.homeStop(1); await settled(); await DRIVE.game('guncel', 'early'); await until(() => inGame('#gn-results:not([hidden])'), 12000); await wait(3500); },
    ikilem: async () => { await games('ikilem'); await until(() => inGame('#ik-intro.in')); for (let i = 0; i < 6 && inGame('.ik-intro-on'); i++) { await wait(700); inGame('#ii-go').click(); } await wait(900); (await until(() => inGame('#ik-polls button'))).click(); await wait(1500); },
    tumcel: async () => { await games('tumcel'); await wait(2500); },
    cengel: async () => { await games('bulmaca'); await wait(2500); },
  };
  const FILLED = {
    cover_badges: [{ id: 'boga', slot: 0 }], profile_tags: ['kahve', 'eski plaklar', 'balıkçı', 'yürüyüş'],
    profile_prompts: [{ q: 'pazar', a: 'Kadıköy’den vapura binip karşıda kahvaltı.' }],
  };

  // ── The app on one phone ──
  // `pick(phone, mode)`: where the page stands inside the glass.
  const glass = (p, mode) => (mode === 'app' ? { y: 0, h: p.h } : { y: p.top + (p.cut && p.cut !== 'web' ? 0 : 50) + (p.cut === 'web' ? 6 : 0), h: p.web });
  async function start(p, mode, screen, host) {
    const mine = ++run, door = !!DOOR[screen.id];
    win = null;
    S.phone = mode === 'app' ? { app: true, top: p.top, bottom: p.bottom } : { app: false, top: 0, bottom: 0 };
    const at = '2027-01-05T13:00:00+03:00', me = 'a0000000-0000-4000-8000-000000000001';
    await S.start({
      at, fast: true, door, petek: 'friends', games: screen.games, played: screen.id === 'sozcel-son', lang: 'tr', palette: 'mono', noCards: true, filled: FILLED,
      hair: [null, 'short', 'long', 'curly-long', 'buzz', 'side', 'bob', 'bun', 'afro'], shirt: [null, 'black', 'striped', 'hoodie'],
      league: { from: '2026-12-14', to: '2027-01-04', me: [0.75, 0.85] },
      local: { istanbulite_palette: 'mono', istanbulite_lang_pref: 'default', istanbulite_week_seen: '2027-01-04', istanbulite_month_seen: '2027-01-01', ['ist_ikilem_learned_' + me]: '1' },
    });
    if (mine !== run) return;
    const g = glass(p, mode), f = document.createElement('iframe');
    // The gate does not ask for the whole glass (no viewport-fit=cover), so
    // iOS lays it out between the notch and the home indicator.
    const top = door && mode === 'app' ? p.top : 0, foot = door && mode === 'app' ? p.bottom : 0;
    if (door) S.phone.top = S.phone.bottom = 0;
    f.id = 'app'; f.title = 'İstanbulite';
    host.style.background = door ? '#000' : '';
    f.style.cssText = `top:${g.y + top}px;width:${p.w}px;height:${g.h - top - foot}px`;
    f.src = 'app/' + (door ? 'index.html' : 'project.html');
    host.querySelectorAll('iframe').forEach(x => x.remove());
    host.appendChild(f);
    if (door) {
      await new Promise(r => { f.onload = r; });
      win = f.contentWindow; await wait(900);
      if (screen.id === 'kayit') win.document.getElementById('show-kefil').click();
      await wait(900); return;
    }
    if (!(await until(() => win && win.__fb && win.__fb.ready && q('#fb-petek .ist-hive-cell[data-me]'), 20000))) throw new Error('the app did not open');
    await wait(900);
    if (mine !== run) return;
    await GO[screen.id]();
    await wait(1700);
  }
  S.events.addEventListener('app', (e) => { win = e.detail; });
  const errors = []; S.log = (m) => errors.push(m);

  // For shoot.cjs: the bare page, no phone round it.
  window.simShot = async (pid, mode, sid) => {
    const p = PHONES.find(x => x.id === pid), g = glass(p, mode);
    document.body.innerHTML = '<div id="shot" style="position:fixed;inset:0;overflow:hidden"></div>';
    errors.length = 0;
    await start(p, mode, SCREENS.find(x => x.id === sid), $('shot'));
    $('app').style.top = parseFloat($('app').style.top) - g.y + 'px';
    return errors.slice();
  };
  if (location.hash === '#shoot') return;

  // ── What was found broken, looking at every picture (28 December 2026) ──
  // Screen, what is wrong, the phones it is on, and one it is right on.
  // Take a line out once it is fixed.
  const BAD = [
    ['cengel', 'Çengel oynanamıyor', 'Klavye ekranın altında kalıyor. Harf yazmak için her seferinde kaydırmak gerekiyor.', [['se1', 'web'], ['se3', 'web'], ['se1', 'app'], ['zoom', 'web'], ['plus8', 'web']], ['ip15', 'app']],
    ['guncel', 'Güncel’in kartı okunmuyor', 'Kart pul kadar kalıyor, yazının yarısı kesiliyor.', [['se1', 'web']], ['ip15', 'app']],
    ['etkinlik', 'Etkinlik kartı peteğin üstünü örtüyor', 'Kimin geldiği görünmüyor, basılacak kimse kalmıyor.', [['se1', 'web'], ['se1', 'app'], ['se3', 'web']], ['ip15', 'app']],
    ['oyunlar', 'Oyunlarda yazı altıgenlerin üstüne biniyor', '“Oynamayan birine bas” satırı isimlerin üstünde duruyor.', [['se1', 'web']], ['ip15', 'app']],
    ['butun', 'Bütün petekte sayaç insanları örtüyor', 'En üst sıradaki üyelerin yüzü sayacın altında kalıyor.', [['se1', 'web'], ['se3', 'web']], ['ip15', 'app']],
    ['sehir', 'Haritanın yarısı ajandanın altında', 'Etkinlik işaretlerinin çoğu görünmüyor.', [['se1', 'web']], ['ip15', 'app']],
    ['guncel-son', 'Güncel’de Paylaş düğmesi kayboluyor', 'Sonuçlar ekrana sığınca düğmeye yer kalmıyor.', [['se1', 'web'], ['se1', 'app'], ['se3', 'web']], ['ip15', 'app']],
    ['sozcel-giris', 'Sözcel’in BAŞLA düğmesi ekranda yok', 'Kart uzun, düğme aşağıda kalıyor.', [['se1', 'web'], ['se1', 'app']], ['ip15', 'app']],
    ['tumcel', 'Tümcel’de GÖNDER ekranda yok, kelimeler bölünüyor', '“komşunun” iki satıra düşüyor: “komşunu / n”.', [['se1', 'web'], ['se1', 'app']], ['ip15', 'app']],
    ['sozcel', 'Sözcel’in harfleri çok küçülüyor', 'Altta boş yer varken kelimenin altıgenleri ufacık.', [['se1', 'web']], ['ip15', 'app']],
  ];

  // ── The wall ──
  const KEEP = 'sim_phones_v2';
  let st = { mode: 'app', by: 'bad', screen: 'petek', phone: 'se3' };
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEEP) || '{}')); } catch (e) { /* a fresh one */ }
  const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(st)); } catch (e) { /* this visit only */ } };
  const phone = (id) => PHONES.find(p => p.id === id) || PHONES[0], screen = (id) => SCREENS.find(s => s.id === id) || SCREENS[2];
  const modeFor = (p) => (p.group === 'Android' ? 'web' : st.mode);
  const pc = (a, b) => (100 * a / b).toFixed(3) + '%';
  function cardHTML(p, s, title, sub, how) {
    const mode = how || modeFor(p), g = glass(p, mode), wide = Math.round(100 * p.w / 440);
    return `<button type="button" class="card" data-p="${p.id}" data-s="${s.id}" data-m="${mode}">
      <span class="ph${p.cut ? '' : ' sq'}" style="width:${wide}%"><span class="scr" style="aspect-ratio:${p.w}/${p.h}">
        ${p.cut ? `<span class="cut ${p.cut}"></span>` : ''}${mode === 'web' && !(p.cut && p.cut !== 'web') ? `<span class="url" style="top:0;height:${pc(g.y, p.h)}">istanbulite.net</span>` : ''}
        <img alt="${esc(s.t + ', ' + p.name)}" data-pack="${s.id}-${mode}" data-id="${p.id}" style="top:${pc(g.y, p.h)}">
        ${mode === 'web' && p.cut && p.cut !== 'web' ? `<span class="url" style="bottom:0;height:${pc(p.h - g.y - g.h, p.h)}">istanbulite.net</span>` : ''}
      </span></span><b>${esc(title)}</b><small>${esc(sub)}</small></button>`;
  }
  // A picture comes when its phone is near the screen.
  const packs = {};
  const near = new IntersectionObserver((es) => es.forEach(async (e) => {
    if (!e.isIntersecting) return;
    const im = e.target, k = im.dataset.pack; near.unobserve(im);
    try {
      const all = await (packs[k] = packs[k] || fetch('packs/' + k + '.json').then(r => r.json()));
      im.src = 'data:image/webp;base64,' + all[im.dataset.id];
    } catch (err) { delete packs[k]; im.style.opacity = 1; }
  }), { rootMargin: '500px' });
  function paint() { draw(); near.disconnect(); document.querySelectorAll('img[data-pack]').forEach(i => near.observe(i)); }
  function draw() {
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === st.mode));
    $('by').value = st.by;
    $('mode').hidden = $('pick').hidden = st.by === 'bad';
    if (st.by === 'bad') {
      $('wall').innerHTML = `<p class="lead">Yeni iPhone’larda ekranlar yerinde duruyor. Sorunlar küçük ve eski iPhone’larda, en çok da internetten açınca, çünkü Safari’nin çubukları da yer yiyor. Her satırın sonundaki telefon, olması gerekeni gösteriyor. Bir telefona bas, uygulama o boyda canlı açılsın.</p>`
        + BAD.map(([sid, t, why, bad, good]) => `<h2>${esc(t)}</h2><p class="lead">${esc(why)}</p><div class="wall">${[...bad, good].map((x, i, a) => cardHTML(phone(x[0]), screen(sid), phone(x[0]).name, (x[1] === 'app' ? 'Uygulama' : 'İnternet') + (i === a.length - 1 ? ', olması gereken' : ''), x[1])).join('')}</div>`).join('');
      return;
    }
    const list = (st.by === 'screen' ? SCREENS.map(s => [s.id, s.t]) : PHONES.map(p => [p.id, p.name]));
    $('pick').innerHTML = list.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
    $('pick').value = st[st.by];
    if (st.by === 'phone') {
      const p = phone(st.phone);
      $('wall').innerHTML = `<h2>${esc(p.name)}</h2><p class="lead">${p.w} × ${p.h}${p.also ? '. ' + esc(p.also) : ''}${p.group === 'Android' ? '. Android’de uygulama yok, o yüzden internetten açılıyor.' : ''}</p>
        <div class="wall">${SCREENS.map(s => cardHTML(p, s, s.t, 'Canlı aç')).join('')}</div>`;
    } else {
      const s = screen(st.screen);
      $('wall').innerHTML = ['Küçük', 'Orta', 'Büyük', 'Android'].map(g => `<h2>${g === 'Android' ? 'Android (yalnız internet)' : g + ' iPhone’lar'}</h2>
        <div class="wall">${PHONES.filter(p => p.group === g).map(p => cardHTML(p, s, p.name, p.w + ' × ' + p.h + (p.also ? ' · ' + p.also : ''))).join('')}</div>`).join('');
    }
  }

  // ── One phone, live ──
  let at = null;
  function open(p, s, mode) {
    at = { p, s, mode };
    $('live').hidden = false; document.body.style.overflow = 'hidden';
    $('lname').textContent = p.name; $('lsub').textContent = `${p.w} × ${p.h}, ${mode === 'app' ? 'uygulama' : 'internet'}. Parmağınla ya da fareyle kullan.`;
    $('lscreen').innerHTML = SCREENS.map(x => `<option value="${x.id}">${esc(x.t)}</option>`).join(''); $('lscreen').value = s.id;
    const top = mode === 'web' && !(p.cut && p.cut !== 'web'), g = glass(p, mode);
    $('stage').innerHTML = `<div id="dev" class="${p.cut ? '' : 'sq'}" style="width:${p.w}px;height:${p.h}px">${p.cut ? `<span class="cut ${p.cut}" style="pointer-events:none"></span>` : ''}${mode === 'web' ? `<span class="url" style="${top ? `top:0;height:${g.y}px` : `bottom:0;height:${p.h - g.y - g.h}px`}">istanbulite.net</span>` : ''}</div>`;
    fit();
    start(p, mode, s, $('dev')).catch(e => console.error('simulation:', e));
  }
  function fit() {
    const d = $('dev'); if (!d) return;
    const r = $('stage').getBoundingClientRect(), k = Math.min(1, (r.width - 12) / d.offsetWidth, (r.height - 12) / d.offsetHeight);
    d.style.transform = `scale(${k}) translate(-50%,-50%)`;
  }
  const ro = new ResizeObserver(fit); ro.observe($('stage'));
  function shut() { run++; $('live').hidden = true; $('stage').innerHTML = ''; document.body.style.overflow = ''; }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mode) { st.mode = b.dataset.mode; keep(); paint(); }
    else if (b.dataset.p) open(phone(b.dataset.p), screen(b.dataset.s), b.dataset.m);
    else if (b.id === 'shut') shut();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('live').hidden) shut(); });
  $('by').addEventListener('change', () => { st.by = $('by').value; keep(); paint(); });
  $('pick').addEventListener('change', () => { st[st.by] = $('pick').value; keep(); paint(); scrollTo(0, 0); });
  $('lscreen').addEventListener('change', () => open(at.p, screen($('lscreen').value), at.mode));
  paint();
})();
