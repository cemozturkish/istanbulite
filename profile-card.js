// ══════════════════════════════════════════════════════════════
// Shared profile UI: a compact mobile card (avatar + name + neighborhood +
// "Profil" button) plus a shared bottom-sheet overlay — the same slide-up
// card used for news/event details (anahane), games (kahvehane), and
// articles (kutuphane) — that houses the member's own profile and its
// faces (see settingsPageHTML).
//
// Included by anahane.html, kahvehane.html, and kutuphane.html.
//
// Usage:
//   IstProfileCard.mount({ sb, I18N, page });           // mobile compact card
//   IstProfileCard.mountLibraryCard({ sb, I18N });       // desktop identity card
//   IstProfileCard.openProfileOverlay({ sb, I18N, user, profile, ... });
// ══════════════════════════════════════════════════════════════
(function (global) {
  const NB_NAMES = {
    bakirkoy:'Bakırköy', bayrampasa:'Bayrampaşa', bahcelievler:'Bahçelievler',
    sisli:'Şişli', eyupsultan:'Eyüpsultan', gop:'Gaziosmanpaşa',
    esenler:'Esenler', bagcilar:'Bağcılar', basaksehir:'Başakşehir',
    kucukcekmece:'Küçükçekmece', sultangazi:'Sultangazi', uskudar:'Üsküdar',
    kadikoy:'Kadıköy', maltepe:'Maltepe', umraniye:'Ümraniye',
    cekmekoy:'Çekmeköy', beykoz:'Beykoz', sariyer:'Sarıyer',
    besiktas:'Beşiktaş', beyoglu:'Beyoğlu', gungoren:'Güngören',
    kagithane:'Kağıthane', atasehir:'Ataşehir', zeytinburnu:'Zeytinburnu',
    fatih:'Fatih', istanbul_disi:'İstanbul Dışı'
  };

  // ── What your profile page shows, per page ──
  // Your profile is one page opened from three places, and where you
  // opened it from decides what it is *for* there: the week's games
  // belong to Kahvehane, where the games are; your account and your
  // settings to Kütüphane. The cover — frame, avatar, name, district —
  // shows on all three, because that is who you are rather than what
  // you are doing.
  //
  // The Kişiselleştir/Kaydet button and Çıkış Yap travel with the blocks
  // they act on (the settings sliders and the account), so they live
  // with them on Kütüphane.
  //
  // The petek used to be Anahane's profile page, then a sheet opened
  // from a button over Anahane's map. It is the middle page *itself*
  // now (see mountHivePage below) — the petek is who you keep close,
  // which is a destination of its own, not a page of your account.
  // Anahane's own profile is therefore the cover alone: who you are,
  // nothing else.
  //
  // The sheet is set in the house type (ui.css) at its real size and
  // scrolls inside itself like every other sheet when a page's blocks
  // run past the window -- it used to shrink every line until the whole
  // of it fitted, which is how it came to be set in 8px type.
  const PROFILE_SECTIONS = {
    anahane:   { hive: false, line: false, account: false, settings: false },
    kahvehane: { hive: false, line: true,  account: false, settings: false },
    kutuphane: { hive: false, line: false, account: true,  settings: true },
    // The innermost zoom level. Cover only, like Hane: the week's games
    // belong to İstanbul's own level and the account to Türkiye's.
    mahalle:   { hive: false, line: false, account: false, settings: false },
    // ── project is SEN ──
    // The app, and the one page a member actually reaches. Pressing your
    // own name on the top bar is where the petek's innermost depth went
    // when the depths were dropped (see the ONE DEPTH note), so this
    // sheet carries what that depth carried: the avatar arrows (the
    // cover's own, so it opens ready to change rather than behind a
    // Kişiselleştir press -- see `sen` in openProfileOverlay), the three
    // preferences, the kefil code, Çıkış Yap and Hesabımı Sil. It also
    // carries the account's read-only half, which Sen deliberately left
    // in the sheet -- there is no longer a second surface for it to be
    // left in.
    project:   { hive: false, line: true,  account: true, settings: true, sen: true },
  };
  const DEFAULT_PAGE = 'anahane';

  // ── Where the two names stand on the top bar, per page ──
  // The bar over the three carousel pages says where you are standing by
  // where the names on it are standing: the seat at one edge and you at
  // the other on the two pages that name a seat, and you alone in the
  // middle on Hane, which names none (the petek is the people; there is
  // no map on that page for a seat to be true of). Swiping walks your own
  // name between those three positions, so the bar makes the same move
  // the pages under it make.
  //
  // See "THE TOP BAR" in profile-card.css for the classes themselves.
  const BAR_LAYOUT = {
    kutuphane: 'ist-pc-seat-left',
    anahane:   'ist-pc-seat-none',
    kahvehane: 'ist-pc-seat-right',
    // No seat: this level carries no map, and the district's own
    // Belediye Başkanı is already named one level out on Kahvehane.
    mahalle:   'ist-pc-seat-none',
    // The app: you at the left edge, today's date at the right (see
    // paintBarDate below). The seat is not named here either.
    project:   'ist-pc-seat-date',
  };
  const BAR_LAYOUT_CLASSES = ['ist-pc-seat-left', 'ist-pc-seat-none', 'ist-pc-seat-right', 'ist-pc-seat-date'];

  // ── Today, at the right end of the app's bar ──
  // Set in the same two lines as the name at the other end: the date
  // ("19 KASIM") where a name stands, the weekday where a district
  // stands. Always the İstanbul calendar day (IstDate), turning over at
  // its midnight. Uppercased here rather than by CSS: the document is
  // lang="tr", so text-transform would print English with dotted İs.
  const BAR_MONTHS = {
    tr: ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ',
         'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'],
    en: ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY',
         'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'],
  };
  const BAR_WEEKDAYS = {
    tr: ['PAZAR', 'PAZARTESİ', 'SALI', 'ÇARŞAMBA', 'PERŞEMBE', 'CUMA', 'CUMARTESİ'],
    en: ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
  };
  let _barDateTimer = null;
  let _barDateWired = false;

  function paintBarDate() {
    const el = document.getElementById('ist-pc-date');
    if (!el) return;
    const d = global.IstDate ? global.IstDate.now() : new Date();
    const lang = (global.I18N && global.I18N.lang === 'en') ? 'en' : 'tr';
    const nameEl = el.querySelector('.ist-pc-name');
    const metaEl = el.querySelector('.ist-pc-meta');
    if (nameEl) nameEl.textContent = `${d.getDate()} ${BAR_MONTHS[lang][d.getMonth()]}`;
    if (metaEl) metaEl.textContent = BAR_WEEKDAYS[lang][d.getDay()];
    el.setAttribute('aria-label', lang === 'en' ? 'This month' : 'Bu ay');
    el.setAttribute('lang', lang);

    // Repaint just after the next İstanbul midnight.
    clearTimeout(_barDateTimer);
    if (global.IstDate) {
      const ms = Math.max(1000, global.IstDate.nextMidnight() - global.IstDate.now() + 1000);
      _barDateTimer = setTimeout(paintBarDate, Math.min(ms, 6 * 3600 * 1000));
    }
    if (!_barDateWired) {
      _barDateWired = true;
      // A phone asleep across midnight does not run the timer on time.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') paintBarDate();
      });
      if (global.I18N && global.I18N.onChange) global.I18N.onChange(() => paintBarDate());
    }
  }

  // Moves the bar into `page`'s layout, sliding whichever names are
  // already on it into their new positions (a FLIP: measure, re-lay out,
  // put each block back where it was with a transform, then release it —
  // there is nothing about a flex row changing ends that CSS can
  // transition on its own).
  //
  // Called by renderPage when the row is first built (nothing to slide
  // yet), by setPage, and by router.js at the exact moment a virtual
  // navigation swaps the page under the bar — that timing is the whole
  // point: the names have to travel *with* the page, not after it.
  function setBarLayout(page, opts) {
    const row = document.querySelector('#ist-pc-mount .ist-pc-row');
    const cls = BAR_LAYOUT[page];
    if (!row || !cls || row.classList.contains(cls)) return;

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = !(opts && opts.animate === false) && !reduced && window.innerWidth <= 768;
    // Only what carries words moves; an empty seat slot has nothing to
    // slide (it is emptied on every navigation, see politician-card.js).
    const movers = animate
      ? Array.from(row.querySelectorAll('.ist-pc-id')).filter(el => el.textContent.trim())
      : [];
    const before = movers.map(el => el.getBoundingClientRect().left);

    BAR_LAYOUT_CLASSES.forEach(c => row.classList.remove(c));
    row.classList.add(cls);

    movers.forEach((el, i) => {
      const dx = before[i] - el.getBoundingClientRect().left;
      if (!dx) return;
      el.style.transition = 'none';
      el.style.transform = `translateX(${dx}px)`;
    });
    // Force the offset positions above to be committed as the transition's
    // starting point before it is handed back to the stylesheet's own
    // transform transition on the next line.
    void row.offsetWidth;
    movers.forEach(el => {
      if (!el.style.transform) return;
      el.style.transition = '';
      el.style.transform = '';
    });
  }

  // ── Your own meta line reads the flip book's DEPTH, not its lane ──
  // The name used to also walk sideways with project.html's lane drag
  // (setBarSlide/paintBarSlide, now removed) — the block travelled toward
  // whichever edge the reader was pulling the strip. It reads better held
  // dead centre, always, on every page: nothing about where you are
  // standing needs the words themselves to move.
  //
  // What DOES change with the flip book is which zoom level you are
  // standing at, and that is said by the second line instead — the same
  // slot your own district normally sits in. project.html calls
  // setBarLevelLabel(text) on every frame of the book's own depth as the
  // reader scrubs through it: "TÜRKİYE" at the outermost stop, "İSTANBUL"
  // at the middle one, and (once drawn) the reader's own ilçe at the
  // innermost. clearBarLevelLabel() hands the line back to the real
  // district the moment the page is left, so every other page keeps
  // printing what it always has.
  let _barLevelLabel = null;

  function setBarLevelLabel(text) {
    const next = text == null ? null : String(text);
    if (next === _barLevelLabel) return;
    _barLevelLabel = next;
    paintBarMe();
  }

  function clearBarLevelLabel() {
    if (_barLevelLabel === null) return;
    _barLevelLabel = null;
    paintBarMe();
  }

  // ── Somebody else's name, where your own name stands ──
  // Hane names no seat (see BAR_LAYOUT): the bar over the petek carries
  // you alone, in the middle. Pressing a member on the petek puts *them*
  // there instead — the one place on the screen that is already a name
  // with a district under it, and already a thing you press to read
  // about somebody. So the petek says who, the bar says their name, and
  // the bar's own gesture — press a person, open their profile — is what
  // opens them. Nothing new had to be invented for the second step: it
  // is the gesture the bar has always had, aimed at somebody else.
  //
  // Kept at module scope rather than on the row, because the row is
  // rebuilt (renderPage) and swapped between layouts (setBarLayout)
  // under it, and a name that survived neither would be lost to a
  // re-render nobody asked for. It IS cleared by anything that means the
  // reader has left them behind: another depth of the petek, another
  // page (router.js), a fresh mount of the page itself.
  let _barMember = null;   // { id, name, meta }

  // opts.prefix puts a title in front of the name ("Sözcü: Berk" while
  // project.html plays Sözcel on the home screen); opts.quiet skips the
  // ist-hive-pick announcement, since a name the GAME put on the bar is
  // not a member picked off the petek and lights no district.
  function setBarMember(member, opts) {
    opts = opts || {};
    const name = member ? hiveMemberName(member) : '';
    // A role (the night's Sözcü) is said the way the app names anybody,
    // by where they are from -- "Beykoz'dan Sude" -- with the role under it.
    const nb = member ? hiveMemberDistrict(member) : '';
    const first = member ? hiveMemberFirstName(member) : '';
    const I18N = (_hive && _hive.I18N) || global.I18N;
    const en = !!(I18N && I18N.isEnglish && I18N.isEnglish());
    _barMember = member ? (opts.role ? {
      id: String(member.member_id),
      name: nb ? (en ? `${first} from ${nb}` : `${trAblative(nb)} ${first}`) : first,
      meta: opts.role,
    } : {
      id: String(member.member_id),
      name: opts.prefix ? `${opts.prefix}: ${name}` : name,
      meta: nb || '—',
    }) : null;
    paintBarMe();
    if (opts.quiet) return;
    // Said out loud for whoever draws the city: project.html's home screen
    // lights the district a named member lives in, and puts it out again
    // when the name comes down (every clear goes through here).
    document.dispatchEvent(new CustomEvent('ist-hive-pick', {
      detail: member ? { id: String(member.member_id), neighborhood: member.neighborhood || null } : null,
    }));
  }

  // Turkish ablative: "Beykoz" -> "Beykoz'dan", "Bakırköy" -> "Bakırköy'den",
  // "Beşiktaş" -> "Beşiktaş'tan" (project.html's trFrom, the same rule).
  function trAblative(word) {
    const w = String(word || '');
    const lower = w.toLocaleLowerCase('tr-TR');
    const vowels = lower.match(/[aeıioöuü]/g);
    const last = vowels ? vowels[vowels.length - 1] : 'e';
    const back = 'aıou'.includes(last);
    const hard = /[fstkçşhp]$/.test(lower);
    return w + "'" + (hard ? 't' : 'd') + (back ? 'an' : 'en');
  }

  // Turkish locative: "Bakırköy'de", "Üsküdar'da", "Fatih'te", and
  // "Beyoğlu'nda", whose own ending takes an n.
  function trLocative(word) {
    const w = String(word || '');
    return /oğlu$/.test(w) ? w + "'nda" : trAblative(w).slice(0, -1);
  }

  function clearBarMember() {
    if (!_barMember) return;
    setBarMember(null);
  }

  function barMemberId() {
    return _barMember ? _barMember.id : null;
  }

  // Paints whichever of the two the bar is currently carrying into the
  // one block. Your own name is kept on the element rather than read
  // back out of the module's state, so this stays true after a
  // renderPage that this module did not drive.
  function paintBarMe() {
    const me = document.getElementById('ist-pc-me');
    if (!me) return;
    const nameEl = me.querySelector('.ist-pc-name');
    const metaEl = me.querySelector('.ist-pc-meta');
    if (!nameEl || !metaEl) return;
    nameEl.textContent = _barMember ? _barMember.name : (me.dataset.selfName || '');
    // Someone else's name always carries their own district; yours reads
    // the flip book's depth when project.html has set one (see
    // setBarLevelLabel above), and otherwise your real district.
    metaEl.textContent = _barMember ? _barMember.meta
      : (_barLevelLabel != null ? _barLevelLabel : (me.dataset.selfMeta || ''));
    me.classList.toggle('ist-pc-me-other', !!_barMember);
    const label = _barMember ? _barMember.name : (me.dataset.selfLabel || '');
    me.setAttribute('aria-label', label);
    me.setAttribute('title', label);
  }

  // Which of the three carousel pages we're on. router.js stamps
  // body.dataset.page on every virtual navigation; on a real page load
  // the filename is the source of truth.
  function currentPageSlug() {
    const stamped = document.body && document.body.dataset ? document.body.dataset.page : '';
    if (PROFILE_SECTIONS[stamped]) return stamped;
    const file = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
    return PROFILE_SECTIONS[file] ? file : DEFAULT_PAGE;
  }

  function sectionsFor(page) {
    return PROFILE_SECTIONS[page] || PROFILE_SECTIONS[DEFAULT_PAGE];
  }

  // Two-option toggle. Legacy `system` values are remapped via normalize*
  // below to their nearest neighbour. palette_pref reuses the column
  // written by onboarding.js: 'mono' = siyah-beyaz, 'earth' = kahverengi.
  // Language is no longer set from this page — see "Hold the logo and the
  // app changes language" in project.html.
  const PALETTE_VALUES = ['mono', 'earth'];             // 0: Siyah-Beyaz,    1: Kahverengi
  const ADMIN_EMAIL = 'cemwozturk@gmail.com';

  function normalizePalette(v) { return v === 'earth' ? 'earth' : 'mono'; }

  // Every game a member can have a result in, by the name it is printed under.
  const GAME_LABELS = {
    sozcel:  'Sözcel',
    tumcel:  'Tümcel',
    bulmaca: 'Çengel',
    guncel:  'Güncel',
    ikilem:  'İkilem',
  };

  // Shirt overlays — the base clothing layer (see avatar.js), stacked
  // directly on the bald base before hair/hat/accessory. Both are fully
  // open to everyone — no lock, just like the hair options.
  //
  // THERE IS NO "YOK" HERE, and that is the point rather than an omission:
  // nobody is bare-chested on this site. Hair has a kel and a hat has an
  // absence because those are real ways to look; a missing shirt is not a
  // style, it is a member the app never dressed.
  //
  // Beyaz is `null` rather than `'white'` because null IS the default shirt
  // (avatar.js's DEFAULT_SHIRT) — so a member who has never touched this
  // picker already reads as white, switching back from black writes the
  // default rather than a second spelling of it, and this list needs no
  // migration to be usable. An explicit 'white' row still lands on this
  // option: shirtOptionIndex falls back to index 0 for any value not named
  // here, and index 0 renders white either way.
  //
  // A new shirt, hair or accessory needs a migration as well as a row here:
  // each column carries a check constraint naming every allowed value, so an
  // option added here alone is offered in the picker and then refused on
  // save (db/avatar_wardrobe.sql names them all). admin.html's PP_AVATAR_*
  // lists are the same ones for the politicians.
  const AVATAR_SHIRT_OPTIONS = [
    { value: null,    label: 'Beyaz Tişört', short: 'Beyaz', en: 'White' },
    { value: 'black', label: 'Siyah Tişört', short: 'Siyah', en: 'Black' },
    { value: 'striped', label: 'Çizgili Tişört', short: 'Çizgili', en: 'Striped' },
    { value: 'collar', label: 'Gömlek', short: 'Gömlek', en: 'Collared' },
    { value: 'hoodie', label: 'Kapüşonlu', short: 'Kapüşonlu', en: 'Hoodie' },
  ];

  // Hair overlays for the layered avatar (bald base + optional transparent
  // hair PNG on top — see avatar.js). `null` is kel (bald, no overlay).
  const AVATAR_HAIR_OPTIONS = [
    { value: null,        label: 'Kel',               short: 'Kel',      en: 'Bald' },
    { value: 'buzz',      label: 'Çok kısa saç',      short: 'Çok kısa', en: 'Buzz' },
    { value: 'short',     label: 'Kısa saç',          short: 'Kısa',     en: 'Short' },
    { value: 'side', label: 'Yana taranmış saç', short: 'Yana taralı', en: 'Side-swept' },
    { value: 'curly', label: 'Kıvırcık kısa saç', short: 'Kısa kıvırcık', en: 'Short curls' },
    { value: 'afro', label: 'Afro', short: 'Afro', en: 'Afro' },
    { value: 'long',      label: 'Uzun saç',          short: 'Uzun',     en: 'Long' },
    { value: 'bob', label: 'Küt saç', short: 'Küt', en: 'Bob' },
    { value: 'bangs', label: 'Kahküllü saç', short: 'Kahküllü', en: 'Bangs' },
    { value: 'curly-long', label: 'Kıvırcık uzun saç', short: 'Uzun kıvırcık', en: 'Long curls' },
    { value: 'ponytail', label: 'At kuyruğu', short: 'At kuyruğu', en: 'Ponytail' },
    { value: 'bun', label: 'Topuz', short: 'Topuz', en: 'Bun' },
    { value: 'braids', label: 'Örgülü saç', short: 'Örgülü', en: 'Braids' },
  ];

  // Hat overlays — a second, independent layer stacked on top of hair (see
  // avatar.js), so any hat can be worn over any hair. The locked Sözcü
  // reward is the 'crown' hat (used to be a single full-image override
  // before profiles.avatar_hat existed — see db/avatar_hat.sql).
  const AVATAR_HAT_OPTIONS = [
    { value: null,    label: 'Yok', short: 'Yok', en: 'None' },
    // 'crown' is parked, not deleted: it was never drawn, so offering it
    // would let a member "unlock" a hat that shows as nothing. Draw it in
    // avatar.js's HATS and put this line back to turn it on.
    // { value: 'crown', label: 'Sözcü Tacı', requiresSozcuCount: IstAvatar.SOZCU_REQUIRED_COUNT },
  ];

  // Accessory overlays — a third independent layer, stacked above hat (see
  // avatar.js). EVERY ONE IS LOCKED until the member has earned the badge
  // named in `badge` (its id in BADGES, badgeOpen's rule): the arrows still
  // show it, under a lock, and a line below the rows says which badge opens
  // it and how that one is earned. The badge need not be worn. Checked in the
  // client only, as the badges are.
  const AVATAR_ACCESSORY_OPTIONS = [
    { value: null,       label: 'Yok',    short: 'Yok',    en: 'None' },
    { value: 'glasses',  label: 'Gözlük', short: 'Gözlük', en: 'Glasses', badge: 'sozluk' },
    { value: 'sunglasses', label: 'Güneş gözlüğü', short: 'Güneş gözlüğü', en: 'Sunglasses', badge: 'haftabirincisi' },
    { value: 'headphones', label: 'Kulaklık', short: 'Kulaklık', en: 'Headphones', badge: 'oyuncu' },
    { value: 'earrings', label: 'Küpe', short: 'Küpe', en: 'Earrings', badge: 'binpuan' },
  ];

  // ── ROZETLER ──
  // A member wears up to four, each in a place of its own in the head of
  // their profile. Which ones they may wear is the badge's own rule
  // (badgeOpen): living in the district it names in `lives`, being
  // born in the one it names in `born`, or, for
  // `week`, having topped the city's board in that many finished weeks (with
  // `game`, having been that game's best player in them), or, for
  // `year`, a full year as a member, or, for `sozcu`, that many nights as
  // the Sözcü, or, for `points`, that many points in all, or, for `kefil`,
  // that many members vouched for.
  // `art` is one of our own drawings (BADGE_ART).
  // A newly drawn badge is one more line here.
  // Our own drawings: flat blocks [tone, x, y, w, h] on a 28-wide grid, one
  // square of it being 2px at the badge's 56px (the house's own line). x is
  // counted from the badge's middle, y from its top. Tones are the sheet's
  // (.po-bdg-draw in profile-card.css): on, shade, ink. The drawing comes up
  // from the foot of the hexagon, which cuts it.
  // A figure too irregular for blocks is drawn square by square (badgeRows):
  // o ink, = on, + shade, a dot nothing, each row centred on the middle.
  const badgeRows = (top, rows) => rows.flatMap((row, i) =>
    [...row.matchAll(/o+|=+|\++/g)].map(m =>
      [{ o: 'ink', '=': 'on', '+': 'shade' }[m[0][0]], m.index - row.length / 2, top + i, m[0].length, 1]));
  const ONE_K = [
    '..===...===....===.',
    '.====...===...===..',
    '=====...===..===...',
    '..===...===.===....',
    '..===...======.....',
    '..===...=====......',
    '..===...======.....',
    '..===...===.===....',
    '..===...===..===...',
    '..===...===...===..',
    '======..===....===.',
  ];
  const ONE = [
    '...===..',
    '..====..',
    '.=====..',
    '======..',
    '======..',
    '..====..',
    '..====..',
    '..====..',
    '..====..',
    '..====..',
    '..====..',
    '========',
    '========',
  ];
  const DAYS_365 = [
    '====...====.=====',
    '=====.=====.=====',
    '...==.==....==...',
    '...==.====..====.',
    '.====.=====.=====',
    '...==.==.==....==',
    '...==.==.==....==',
    '=====.=====.=====',
    '====...===..====.',
  ];
  const TEN = [
    '.==...====.',
    '===..==..==',
    '.==..==..==',
    '.==..==..==',
    '.==..==..==',
    '.==..==..==',
    '====..====.',
  ];
  // A number, square by square, with its shadow in ink a square down and right.
  const badgeText = (top, rows) => [
    ...badgeRows(top + 1, rows.map(r => '..' + r.replace(/=/g, 'o'))),
    ...badgeRows(top, rows),
  ];
  // The twelve signs, each its own symbol.
  const SIGN_ROWS = {
    koc: [
      '..=====....=====..',
      '.=======..=======.',
      '.==...======...==.',
      '.==....====....==.',
      '.==.....==.....==.',
      '.===....==....===.',
      '..==....==....==..',
      '........==........',
      '........==........',
      '........==........',
      '........==........',
      '........==........',
      '........==........',
      '........==........',
    ],
    boga: [
      '..==..........==..',
      '..==..........==..',
      '..===........===..',
      '...===......===...',
      '....==========....',
      '.....========.....',
      '.....========.....',
      '....===....===....',
      '....==......==....',
      '....==......==....',
      '....==......==....',
      '....===....===....',
      '.....===..===.....',
      '......======......',
      '........==........',
    ],
    ikizler: [
      '..=====....=====..',
      '..==============..',
      '.....========.....',
      '.....==....==.....',
      '.....==....==.....',
      '.....==....==.....',
      '.....==....==.....',
      '.....==....==.....',
      '.....==....==.....',
      '.....==....==.....',
      '.....==....==.....',
      '.....========.....',
      '..==============..',
      '..=====....=====..',
    ],
    yengec: [
      '....===========...',
      '..==============..',
      '.======.......===.',
      '.==..==...........',
      '.==..==...........',
      '.======...........',
      '..====......====..',
      '...........======.',
      '...........==..==.',
      '...........==..==.',
      '.===.......======.',
      '..==============..',
      '...===========....',
    ],
    aslan: [
      '......======......',
      '....==========....',
      '....==......==....',
      '....==......==....',
      '....===.....==....',
      '.....==....===....',
      '.======....==.....',
      '.==..==....==.....',
      '.==..==...===.....',
      '.==..==...==......',
      '.======...==...==.',
      '..====....=======.',
      '...........=====..',
    ],
    basak: [
      '.======.===.......',
      '.===========......',
      '..==..===.===.....',
      '..==..==...=====..',
      '..==..==...==.===.',
      '..==..==...==..==.',
      '..==..==...==..==.',
      '..==..==...==.===.',
      '..==..==...==.==..',
      '..==..==...=====..',
      '..==..==...====...',
      '..==..==...===....',
      '..........=====...',
      '.........=======..',
      '........==...===..',
    ],
    terazi: [
      '.....========.....',
      '....==========....',
      '...===......===...',
      '...==........==...',
      '...==........==...',
      '...==........==...',
      '...===......===...',
      '.======....======.',
      '.======....======.',
      '..................',
      '..................',
      '.================.',
      '.================.',
    ],
    akrep: [
      '.======.===.......',
      '.===========......',
      '..==..===.===.....',
      '..==..==...==.....',
      '..==..==...==.....',
      '..==..==...==.....',
      '..==..==...==.....',
      '..==..==...==.....',
      '..==..==...==.....',
      '..==..==...==.=...',
      '..==..==...==.==..',
      '..==..==...==..==.',
      '...........=======',
      '............======',
      '...............==.',
      '..............==..',
    ],
    yay: [
      '........=========.',
      '........=========.',
      '.............====.',
      '............=====.',
      '...........===.==.',
      '..........===..==.',
      '...==....===...==.',
      '...===..===....==.',
      '....======.....==.',
      '.....====.........',
      '....======........',
      '...===.===........',
      '..===...==........',
      '..==..............',
    ],
    oglak: [
      '.==..===..........',
      '.========.........',
      '..====.===........',
      '...==...==........',
      '...==...==........',
      '...==...======....',
      '...==...========..',
      '...==...===...==..',
      '...==...==....==..',
      '...==...===...==..',
      '...==...===...==..',
      '........========..',
      '.......=======....',
      '.....====.........',
      '.....===..........',
    ],
    kova: [
      '...===...===...==.',
      '..=====.=====.===.',
      '.===.=====.=====..',
      '.==...===...===...',
      '..................',
      '..................',
      '...===...===...==.',
      '..=====.=====.===.',
      '.===.=====.=====..',
      '.==...===...===...',
    ],
    balik: [
      '...==........==...',
      '...===......===...',
      '....==......==....',
      '.....==....==.....',
      '.....==....==.....',
      '.....==....==.....',
      '..==============..',
      '..==============..',
      '.....==....==.....',
      '.....==....==.....',
      '.....==....==.....',
      '....==......==....',
      '...===......===...',
      '...==........==...',
    ],
  };
  const BADGE_ART = {
    haftabirincisi: badgeText(9, ONE),
    biryil: badgeText(11, DAYS_365),
    galata: [
      // the cone and its finial
      ['ink', -0.5, 4, 1, 1], ['ink', -1, 5, 2, 2], ['ink', -2, 7, 4, 2], ['ink', -3, 9, 6, 2],
      // the lookout: eave, windows, balcony
      ['on', -4, 11, 8, 1], ['on', -3, 12, 6, 2], ['on', -5, 14, 10, 1],
      ['ink', -2, 12, 1, 2], ['ink', 0, 12, 1, 2],
      ['shade', 3, 11, 1, 1], ['shade', 2, 12, 1, 2], ['shade', 3, 14, 2, 1],
      // the arcade
      ['ink', -4, 15, 8, 1], ['on', -4, 16, 8, 3], ['on', -5, 19, 10, 1], ['ink', -4, 20, 8, 1],
      ['ink', -3, 16, 1, 2], ['ink', -1, 16, 1, 2], ['ink', 1, 16, 1, 2],
      ['shade', 3, 16, 1, 3], ['shade', 3, 19, 2, 1],
      // the shaft
      ['on', -4, 21, 8, 11], ['shade', 2, 21, 2, 11],
      ['ink', -2, 22, 1, 2], ['ink', 0, 25, 1, 2],
    ],
    kizkulesi: [
      // the pole and the dome
      ['ink', -0.5, 4, 1, 3], ['ink', -1, 7, 2, 1], ['ink', -2, 8, 4, 1], ['ink', -3, 9, 6, 1],
      // the lantern and its balcony
      ['on', -2, 10, 4, 3], ['shade', 1, 10, 1, 3], ['ink', -1, 11, 1, 2],
      ['on', -4, 13, 8, 1], ['shade', 2, 13, 2, 1], ['ink', -3, 14, 6, 1],
      // the tower
      ['on', -3, 15, 6, 6], ['shade', 1, 15, 2, 6], ['ink', -1, 16, 1, 2],
      // the low house around its foot
      ['ink', -8, 19, 5, 1], ['ink', 3, 19, 5, 1], ['ink', -9, 20, 18, 1],
      ['on', -8, 21, 16, 4], ['shade', 5, 21, 3, 4],
      ['ink', -6, 22, 1, 2], ['ink', -3, 22, 1, 2], ['ink', 0, 22, 1, 2], ['ink', 3, 22, 1, 2],
      // the rock, and the sea it stands in
      ['shade', -10, 25, 20, 1], ['ink', -14, 26, 28, 6],
      ['on', -4, 27, 3, 1], ['on', 1, 27, 3, 1], ['on', -1, 28, 2, 1],
    ],
    // ten nights as the Sözcü: the megaphone, and how many
    sozcu: [
      ...badgeRows(6, [
        '............oo......',
        '..........oooo...=..',
        '.......===oooo..=...',
        '....======oooo......',
        'ooo=======oooo.===..',
        'ooo=======oooo......',
        'ooo=======oooo.===..',
        'ooo+++++++oooo......',
        '...+++++++oooo..=...',
        '...oo..+++oooo...=..',
        '...oo.....oooo......',
        '...ooo......oo......',
      ]),
      ...badgeRows(19, TEN),
    ],
    // ten weeks as the best player, each coming up from the foot with its 10
    // on it: the console (every game), the dictionary (Sözcel), the newspaper (Güncel)
    oyuncu: badgeRows(8, [
      '=================..',
      '=ooooooooooooooo=++',
      '=oo===ooo=====oo=++',
      '=o====oo=======o=++',
      '=o====oo===o===o=++',
      '=oo===oo===o===o=++',
      '=oo===oo===o===o=++',
      '=oo===oo===o===o=++',
      '=oo===oo===o===o=++',
      '=o=====o=======o=++',
      '=o=====oo=====oo=++',
      '=ooooooooooooooo=++',
      '=================++',
      '====o=======oo===++',
      '====o=======oo===++',
      '==ooooo==oo======++',
      '====o====oo======++',
      '====o============++',
      '=================++',
      '=================++',
      '=================++',
      '=================++',
      '=================++',
      '=================++',
    ]),
    sozluk: badgeRows(7, [
      '.==================.',
      '++oooooooooooooooo==',
      '++==================',
      '++ooooooooooooooooo=',
      '++ooo===ooo=====ooo=',
      '++oo====oo=======oo=',
      '++oo====oo===o===oo=',
      '++ooo===oo===o===oo=',
      '++ooo===oo===o===oo=',
      '++ooo===oo===o===oo=',
      '++ooo===oo===o===oo=',
      '++oo=====o=======oo=',
      '++oo=====oo=====ooo=',
      '++ooooooooooooooooo=',
      '++ooo==ooooo====ooo=',
      '++oo=oo=ooooooo=ooo=',
      '++oo====o==oo==oooo=',
      '++oo=oo=oooo=oooooo=',
      '++oo=oo=oooo====ooo=',
      '++ooooooooooooooooo=',
      '++ooooooooooooooooo=',
      '++ooooooooooooooooo=',
      '++ooooooooooooooooo=',
      '++ooooooooooooooooo=',
      '++ooooooooooooooooo=',
    ]),
    gazete: badgeRows(8, [
      '..=================....',
      '..=================....',
      '..==ooooooooooooo==....',
      '..==ooooooooooooo==....',
      '..=================++..',
      '..=================++..',
      '..===ooo===ooooo===++..',
      '..==oooo==ooooooo==++..',
      '..==oooo==ooo=ooo==++..',
      '..===ooo==ooo=ooo==++..',
      '..===ooo==ooo=ooo==++..',
      '..===ooo==ooo=ooo==++..',
      '..===ooo==ooo=ooo==++..',
      '..==ooooo=ooooooo==++..',
      '..==ooooo==ooooo===++..',
      '..=================++..',
      '..=================++..',
      '..==oooooo=oooooo==++..',
      '..=================++..',
      '..==oooooo=oooooo==++..',
      '..=================++..',
      '..==oooooo=oooooo==++..',
      '..=================++..',
      '..=================++..',
    ]),
    // a thousand points: the figure, on its own shadow, a square down
    // and across (each dot in front moves a row half a square)
    binpuan: [
      ...badgeRows(12, ONE_K.map(r => '...' + r.replace(/=/g, 'o'))),
      ...badgeRows(11, ONE_K.map(r => '.' + r)),
    ],
    // Kadıköy's bull from the side: head down, one foreleg raised
    boga: [
      ...badgeRows(8, [
        '..ooo.......oooo......',
        '.oo.oo...oooooooooo...',
        'oo..ooooooooooo+oooo..',
        'o..oooooooooooo+oooo..',
        'oo.ooooooooooooo+oooo.',
        '.ooooo+ooooooooo+ooo.=',
        '..oooo+oooooooooo+oo==',
        '..ooooo+ooooooooo+===.',
        '..ooooo+oooooooo+ooooo',
        '..oooo+o++++oooooo=ooo',
        '..ooo.ooo...oooo.ooooo',
        '.ooo..ooo.ooo.oo.ooooo',
        '.oo....oo.oo...oo.ooo.',
        '.oo....oo.o....oo.oo..',
        '.oo....oo.......oo....',
        '.ooo...ooo......ooo...',
      ]),
      ['on', -10, 24, 20, 1], ['ink', -9, 25, 18, 1], ['on', -9, 26, 18, 6],
      ['shade', 3, 26, 6, 6],
    ],
    // Beşiktaş's eagle from the side: the beak, the sheer breast, the wing's corner
    kartal: [
      ...badgeRows(7, [
        '....oooooooo........',
        '..ooo=ooooooo.......',
        'oooooooooooooo......',
        'o.....oooooooo......',
        '......+oooooooo.....',
        '......+ooooooooo....',
        '......+ooooooooooo..',
        '......+oooo+++++ooo.',
        '......+ooooooooooooo',
        '......+ooooo+++++ooo',
        '......+oooooooooooo.',
        '......+oooooo+++ooo.',
        '......+ooooooooooo..',
        '......+ooooooooooo..',
        '......+ooooooo====..',
        '......+ooooooo====..',
        '......+oooooo====...',
        '......+ooooo====....',
        '......+ooooo====....',
        '....ooooooo====.....',
      ]),
      ['on', -9, 27, 18, 5],
    ],
    // Ayasofya: the low dome, the great arch, a minaret either side
    ayasofya: [
      ['ink', -0.5, 6, 1, 2], ['ink', -2.5, 8, 5, 1], ['ink', -4.5, 9, 9, 1],
      ['ink', -5.5, 10, 11, 1], ['ink', -6.5, 11, 13, 1], ['on', -6.5, 12, 13, 2],
      ['shade', 4.5, 12, 2, 2], ['ink', -5.5, 12, 1, 2], ['ink', -3.5, 12, 1, 2],
      ['ink', -1.5, 12, 1, 2], ['ink', 0.5, 12, 1, 2], ['ink', 2.5, 12, 1, 2],
      ['ink', 4.5, 12, 1, 2], ['ink', -7.5, 14, 15, 1], ['on', -8.5, 15, 17, 7],
      ['shade', 5.5, 15, 3, 7], ['ink', -2.5, 16, 5, 1], ['ink', -3.5, 17, 7, 1],
      ['ink', -4.5, 18, 9, 4], ['on', -1.5, 18, 1, 1], ['on', 0.5, 18, 1, 1],
      ['on', -3.5, 20, 1, 1], ['on', -1.5, 20, 1, 1], ['on', 0.5, 20, 1, 1],
      ['on', 2.5, 20, 1, 1], ['ink', -9.5, 22, 19, 1], ['on', -9.5, 23, 19, 11],
      ['shade', 5.5, 23, 4, 11], ['ink', -6.5, 24, 1, 2], ['ink', -4.5, 24, 1, 2],
      ['ink', 3.5, 24, 1, 2], ['ink', 5.5, 24, 1, 2], ['ink', -0.5, 24, 1, 1],
      ['ink', -1.5, 25, 3, 9], ['ink', -11, 10, 1, 2], ['ink', -11.5, 12, 2, 2],
      ['on', -11.5, 14, 2, 14], ['on', -12, 17, 3, 1], ['ink', -11.5, 18, 2, 1],
      ['shade', -10.5, 14, 1, 3], ['shade', -10.5, 19, 1, 9], ['ink', 10, 10, 1, 2],
      ['ink', 9.5, 12, 2, 2], ['on', 9.5, 14, 2, 14], ['on', 9, 17, 3, 1], ['ink', 9.5, 18, 2, 1],
      ['shade', 10.5, 14, 1, 3], ['shade', 10.5, 19, 1, 9],
    ],
    // Haydarpaşa station from the sea: gable and clock, a turret either side, the quay
    haydarpasa: [
      ...badgeRows(6, [
        '..........oo..........',
        '.........oooo.........',
        '.........oooo.........',
        '...o....======....o...',
        '..ooo...==oo==...ooo..',
        '..ooo..o=oooo=o..ooo..',
        '.ooooooo=oooo=ooooooo.',
        '.oooooooo=oo=oooooooo.',
        'ooooooooo====ooooooooo',
        'ooooo============ooooo',
        '===++===============++',
        '=o=++=oo=oooo=oo==o=++',
        '=o=++=oo=oooo=oo==o=++',
        '===++===============++',
        'oooooooooooooooooooooo',
        '===++===============++',
        '=o=++=oo==oo==oo==o=++',
        '=o=++=oo=oooo=oo==o=++',
        '=o=++=oo=oooo=oo==o=++',
        '===++====oooo=======++',
      ]),
      ['on', -12, 26, 24, 1], ['ink', -13, 27, 26, 1], ['on', -14, 28, 28, 5],
    ],
    // Boğaziçi's south campus: the stone hall and its clock tower, on the lawn
    bogazici: [
      ...badgeRows(7, [
        '.....ooo................',
        '.....ooo................',
        '....ooooo...............',
        '...ooooooo..............',
        '..ooooooooo.............',
        '...=====++.......o......',
        '...=ooo=++......ooo.....',
        '...=o=o=++.....ooooo....',
        '...=ooo=++....ooooooo...',
        '...=====++ooooooooooooo.',
        '..ooooooooooooooooooooo.',
        '...=====++===========++.',
        '...==o==++=oo=oo=oo==++.',
        '...==o==++=oo=oo=oo==++.',
        '...==o==++===========++.',
        '...=====++===========++.',
        '..ooooooooooooooooooooo.',
        '...=====++==o==o==o==++.',
        '...==o==++=oo=oo=oo==++.',
        '...=ooo=++=oo=oo=oo==++.',
        '...=ooo=++=oo=oo=oo==++.',
      ]),
      ['on', -13, 28, 26, 5],
    ],
    // the Atatürk Museum on Halaskargazi: the pink house (its walls are the
    // middle tone, the trim light), a bay up the middle, a balcony over the door
    ataturk: [
      ...badgeRows(6, [
        '......oooooo......',
        '....oooooooooo....',
        '..oooooooooooooo..',
        '.================.',
        '..++++======++++..',
        '..+==+=o==o=+==+..',
        '..+oo+=o==o=+oo+..',
        '..+oo+=o==o=+oo+..',
        '..+oo+=o==o=+oo+..',
        '..++++======++++..',
        '.================.',
        '..++++======++++..',
        '..+==+=o==o=+==+..',
        '..+oo+=o==o=+oo+..',
        '..+oo+=o==o=+oo+..',
        '..+oo+=o==o=+oo+..',
        '.================.',
        '.oooooooooooooooo.',
        '..+==++====++==+..',
        '..+oo++=oo=++oo+..',
        '..+oo++=oo=++oo+..',
        '..+oo++=oo=++oo+..',
      ]),
      ['on', -12, 28, 24, 5],
    ],
    // the old Bomonti factory: a gabled hall, a low wing and the tall chimney
    bomonti: [
      ...badgeRows(6, [
        '.............oooo.....',
        '............oooooo....',
        '.............==++.....',
        '.............oooo.....',
        '.............==++.....',
        '....ooo......==++.....',
        '...ooooo.....==++.....',
        '..ooooooo....==++.....',
        'ooooooooooo..==++.....',
        '.=========+..==++.....',
        '.===ooo===+..==++.....',
        '.==ooooo==+oooooooooo.',
        '.==o=o=o==+oooooooooo.',
        '.==ooooo==+========++.',
        '.==o=o=o==+=oo=oo==++.',
        '.==ooooo==+=oo=oo==++.',
        '.=========+=oo=oo==++.',
        'oooooooooooooooooooooo',
        '.==oo=oo==+========++.',
        '.==oo=oo==+==oooo==++.',
        '.==oo=oo==+==oooo==++.',
        '.==oo=oo==+==oooo==++.',
      ]),
      ['on', -12, 28, 24, 5],
    ],
    // Yeşilköy's lighthouse, lit, the keeper's house at its foot
    fener: [
      ...badgeRows(4, [
        '...........oo...........',
        '..........oooo..........',
        '.........oooooo.........',
        '....===..o====o..===....',
        '.........o====o.........',
        '..=====..o====o..=====..',
        '.........o====o.........',
        '....===.oooooooo.===....',
        '.........====++.........',
        '.........=oo=++.........',
        '.........=oo=++.........',
        '.........====++.........',
        '........oooooooo........',
        '........======++........',
        '........======++........',
        '........==oo==++oo......',
        '........==oo==oooooo....',
        '........======ooooooooo.',
        '........======+=======+.',
        '.......=======+=oo=oo=+.',
        '.......==oo===+=oo=oo=+.',
        '.......==oo===+=======+.',
        'oooooooooooooooooooooooo',
        'oooooooooooooooooooooooo',
      ]),
      ['on', -12, 28, 24, 1], ['ink', -12, 29, 24, 1], ['on', -12, 30, 24, 3],
    ],
    // Atatürk airport: the control tower, the terminal and a plane going over
    havalimani: [
      ...badgeRows(7, [
        '...................oo.....',
        '...................oo.....',
        '..................oooo....',
        '..==............oooooooo..',
        '..===...........o==o==oo..',
        '..====..........o==o==oo..',
        '..============..oooooooo..',
        '..==o=o=o=o=oo=..====++...',
        '...============...==++....',
        '......+++++.......==++....',
        '.....++++.........==++....',
        '....+++...........==++....',
        '..................==++....',
        '..................==++....',
        '..................==++....',
        '..................==++....',
        'oooooooooooooooooooooooooo',
        '.====================++++.',
        '.=oo=oo=oo=oo=oo=oo==++++.',
        '.=oo=oo=oo=oo=oo=oo==++++.',
      ]),
      ['on', -13, 27, 26, 1], ['ink', -13, 28, 26, 5], ['on', -4, 29, 3, 1], ['on', 1, 29, 3, 1],
    ],
    // vouched for ten: a kefil, the people they brought in behind them, and how many
    kefil: [
      ...badgeRows(6, [
        '......oooooo......',
        '.....oo====oo.....',
        '..++.o======o.++..',
        '.++++o======o++++.',
        '.++++o======o++++.',
        '.++++oo====oo++++.',
        '..++..oo==oo..++..',
        '.....ooo==ooo.....',
        '....oo=====+oo....',
        '.+++o======++o+++.',
        '++++o======++o++++',
        '++++o======++o++++',
      ]),
      ...badgeRows(20, [
        '.==...====.',
        '===..==..==',
        '.==..==..==',
        '.==..==..==',
        '.==..==..==',
        '.==..==..==',
        '====..====.',
      ]),
    ],
    // the Valens aqueduct, two tiers running off both sides
    valens: [
      ...badgeRows(11, [
        '============================',
        'oooooooooooooooooooooooooooo',
        '============================',
        '=..====..====..====..====..=',
        '+...==+...==+...==+...==+...',
        '+...==+...==+...==+...==+...',
        '+...==+...==+...==+...==+...',
        '============================',
        'oooooooooooooooooooooooooooo',
        '============================',
        '=..====..====..====..====..=',
        '+...==+...==+...==+...==+...',
        '+...==+...==+...==+...==+...',
        '+...==+...==+...==+...==+...',
        '+...==+...==+...==+...==+...',
        '+...==+...==+...==+...==+...',
        '+...==+...==+...==+...==+...',
        '+...==+...==+...==+...==+...',
        '+...==+...==+...==+...==+...',
        '+...==+...==+...==+...==+...',
        'oooooooooooooooooooooooooooo',
        'oooooooooooooooooooooooooooo',
        'oooooooooooooooooooooooooooo',
      ]),
    ],
  };
  // Each sign is centred on the hexagon by its light squares alone, never the
  // shadow: half way between the middle of its edges and where its weight
  // lies, or a top-heavy one (Koç) looks too high. Set a touch smaller than the grid.
  const SIGN_SCALE = 0.95, HEX_MID_Y = 16.01;
  Object.keys(SIGN_ROWS).forEach(k => {
    const art = badgeText(0, SIGN_ROWS[k]);
    const lit = art.filter(b => b[0] === 'on');
    const area = lit.reduce((sum, b) => sum + b[3] * b[4], 0);
    const mid = (at, size) => {
      const edges = (Math.min(...lit.map(b => b[at])) + Math.max(...lit.map(b => b[at] + b[size]))) / 2;
      const weight = lit.reduce((sum, b) => sum + (b[at] + b[size] / 2) * b[3] * b[4], 0) / area;
      return (edges + weight) / 2;
    };
    const mx = mid(1, 3), my = mid(2, 4), n = v => +(v * SIGN_SCALE).toFixed(3);
    BADGE_ART['burc-' + k] = art.map(([tone, x, y, w, h]) =>
      [tone, n(x - mx), +(n(y - my) + HEX_MID_Y).toFixed(3), n(w), n(h)]);
  });
  // THE SQUARES ARE CUT BEFORE THEY ARE DRAWN. A badge is still written in
  // squares above; on the way to the screen every staircase in it becomes
  // one straight slope, so it has the avatar's sharp edges and keeps its own
  // shape. A step is an edge of one square whose two corners turn opposite
  // ways, and it is cut only between short neighbours: a ledge on a long
  // wall is a ledge, not a slope. Three layers, each under the next: the
  // whole figure in ink, the shade, the lit part.
  const badgeCuts = {};
  function badgeCutHTML(art) {
    if (badgeCuts[art]) return badgeCuts[art];
    const blocks = BADGE_ART[art];
    // Half a square is the finest a drawing is placed by; the star signs
    // are drawn at a scale of their own (SIGN_SCALE).
    const half = (art.startsWith('burc-') ? SIGN_SCALE : 1) / 2;
    const left = Math.min(...blocks.map(b => b[1])), top = Math.min(...blocks.map(b => b[2]));
    const cells = new Map(), key = (x, y) => x + ',' + y, at = k => k.split(',').map(Number);
    blocks.forEach(([tone, x, y, w, h]) => {
      const [i, j, n, m] = [x - left, y - top, w, h].map(v => Math.round(v / half));
      for (let b = j; b < j + m; b++) for (let a = i; a < i + n; a++) cells.set(key(a, b), tone);
    });
    // The outlines of a set of cells, as corners in order, inside on the right.
    // Two cells touching only at a corner: `join` runs them on as one line
    // (a strand of light), otherwise they stay two shapes (the figure).
    const outlines = (set, join) => {
      const from = new Map();
      const edge = (a, b) => { const k = key(...a); if (!from.has(k)) from.set(k, []); from.get(k).push(b); };
      set.forEach(k => {
        const [x, y] = at(k), free = (i, j) => !set.has(key(x + i, y + j));
        if (free(0, -1)) edge([x, y], [x + 1, y]);
        if (free(1, 0)) edge([x + 1, y], [x + 1, y + 1]);
        if (free(0, 1)) edge([x + 1, y + 1], [x, y + 1]);
        if (free(-1, 0)) edge([x, y + 1], [x, y]);
      });
      const loops = [];
      while (from.size) {
        const start = from.keys().next().value, pts = [];
        let cur = at(start), dir = [0, 0];
        do {
          const k = key(...cur), next = from.get(k);
          const n = Math.max(0, next.length > 1 ? next.findIndex(b => (dir[0] * (b[1] - cur[1]) - dir[1] * (b[0] - cur[0]) < 0) === join) : 0);
          const to = next.splice(n, 1)[0];
          if (!next.length) from.delete(k);
          pts.push(cur);
          dir = [to[0] - cur[0], to[1] - cur[1]];
          cur = to;
        } while (key(...cur) !== start);
        loops.push(pts.filter((p, i) => {
          const a = pts[(i + pts.length - 1) % pts.length], c = pts[(i + 1) % pts.length];
          return (p[0] - a[0]) * (c[1] - p[1]) !== (p[1] - a[1]) * (c[0] - p[0]);
        }));
      }
      return loops;
    };
    const slope = p => {
      const n = p.length;
      if (n <= 4) return p;
      const go = i => (i + n) % n;
      const len = i => Math.abs(p[go(i + 1)][0] - p[go(i)][0]) + Math.abs(p[go(i + 1)][1] - p[go(i)][1]);
      const turn = i => {
        const a = p[go(i - 1)], b = p[go(i)], c = p[go(i + 1)];
        return Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]));
      };
      const step = i => turn(i) !== turn(i + 1) && len(i) <= 2 && len(i - 1) <= 6 && len(i + 1) <= 6;
      return p.flatMap((a, i) => {
        const b = p[go(i + 1)];
        if (step(i)) return [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]];
        return step(i - 1) ? [] : [a];
      });
    };
    const layer = (cls, set, join) => {
      const d = outlines(set, join).map(slope).map(p =>
        'M' + p.map(([x, y]) => +(x * half + left).toFixed(2) + ' ' + +(y * half + top).toFixed(2)).join('L') + 'Z').join('');
      return d ? `<path class="${cls}" fill-rule="evenodd" d="${d}"/>` : '';
    };
    const of = tone => new Set([...cells.keys()].filter(k => cells.get(k) === tone));
    // The figure: the ink and every part touching it, so no gap can open
    // between two cuts. What stands apart from the ink (a "10") is not in it.
    const figure = of('ink'), queue = [...figure];
    while (queue.length) {
      const [x, y] = at(queue.pop());
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([i, j]) => {
        const k = key(x + i, y + j);
        if (cells.has(k) && !figure.has(k)) { figure.add(k); queue.push(k); }
      });
    }
    return (badgeCuts[art] = layer('ink', figure, false) + layer('shade', of('shade'), true) + layer('on', of('on'), true));
  }
  const BADGE_PLACES = 4;
  const BADGES = [
    { id: 'haftabirincisi', art: 'haftabirincisi', label: 'Hafta Birincisi', en: 'Week Winner', week: 1 },
    { id: 'oyuncu', art: 'oyuncu', label: 'Oyuncu', en: 'Player', week: 10 },
    { id: 'sozluk', art: 'sozluk', label: 'Sözlük', en: 'Dictionary', week: 10, game: 'sozcel' },
    { id: 'gazete', art: 'gazete', label: 'Gazete', en: 'Newspaper', week: 10, game: 'guncel' },
    { id: 'biryil', art: 'biryil', label: 'Bir Yıllık Üye', en: 'One-Year Member', year: true },
    { id: 'onsozcu',   art: 'sozcu', label: '10 Kez Sözcü', en: 'Sözcü 10 Times', sozcu: 10 },
    { id: 'onkefil',   art: 'kefil', label: '10 Kişiye Kefil', en: 'Vouched for 10', kefil: 10 },
    { id: 'binpuan',   art: 'binpuan', label: '1000 Puan', en: '1000 Points', points: 1000 },
    { id: 'galata',    art: 'galata', label: 'Galata Kulesi', born: 'beyoglu' },
    { id: 'kizkulesi', art: 'kizkulesi', label: 'Kız Kulesi', born: 'uskudar' },
    { id: 'boga',      art: 'boga', label: 'Boğa Heykeli', lives: 'kadikoy' },
    { id: 'kartal',    art: 'kartal', label: 'Kartal Heykeli', lives: 'besiktas' },
    { id: 'bogazici',  art: 'bogazici', label: 'Boğaziçi Üniversitesi', en: 'Boğaziçi University', lives: 'sariyer' },
    { id: 'bomonti',   art: 'bomonti', label: 'Bomonti Fabrikası', en: 'Bomonti Factory', lives: 'sisli' },
    { id: 'havalimani', art: 'havalimani', label: 'Atatürk Havalimanı', en: 'Atatürk Airport', lives: 'bakirkoy' },
    { id: 'ayasofya',  art: 'ayasofya', label: 'Ayasofya', lives: 'fatih' },
    { id: 'valens',    art: 'valens', label: 'Valens Kemeri', born: 'fatih' },
    { id: 'ataturk',   art: 'ataturk', label: 'Atatürk Müzesi', en: 'Atatürk Museum', born: 'sisli' },
    { id: 'fener',     art: 'fener', label: 'Yeşilköy Feneri', en: 'Yeşilköy Lighthouse', born: 'bakirkoy' },
    { id: 'haydarpasa', art: 'haydarpasa', label: 'Haydarpaşa Garı', en: 'Haydarpaşa Station', born: 'istanbul_disi' },
    // The one a member may wear comes from their birthday (signOf), asked
    // the first time they press any of the twelve.
    ...[
      ['koc', 'Koç', 'Aries'],
      ['boga', 'Boğa', 'Taurus'],
      ['ikizler', 'İkizler', 'Gemini'],
      ['yengec', 'Yengeç', 'Cancer'],
      ['aslan', 'Aslan', 'Leo'],
      ['basak', 'Başak', 'Virgo'],
      ['terazi', 'Terazi', 'Libra'],
      ['akrep', 'Akrep', 'Scorpio'],
      ['yay', 'Yay', 'Sagittarius'],
      ['oglak', 'Oğlak', 'Capricorn'],
      ['kova', 'Kova', 'Aquarius'],
      ['balik', 'Balık', 'Pisces'],
    ].map(([k, tr, en]) => ({ id: 'burc-' + k, art: 'burc-' + k, label: `${tr} Burcu`, en, short: [tr, en], sign: true })),
  ];
  // The day each sign begins, by month: [first day, the sign from that day on].
  // Before that day it is still the sign the month before began.
  const SIGN_STARTS = [
    [22, 'kova'], [20, 'balik'], [21, 'koc'], [21, 'boga'], [22, 'ikizler'], [23, 'yengec'],
    [23, 'aslan'], [23, 'basak'], [23, 'terazi'], [23, 'akrep'], [22, 'yay'], [22, 'oglak'],
  ];
  function signOf(iso) {
    const [, m, d] = String(iso).split('-').map(Number);
    return 'burc-' + (d >= SIGN_STARTS[m - 1][0] ? SIGN_STARTS[m - 1] : SIGN_STARTS[(m + 10) % 12])[1];
  }
  // Which heading of the list a badge stands under.
  const badgeKind = b => b.born ? 'born' : b.lives ? 'lives' : b.sign ? 'sign' : 'other';
  const BADGE_GAMES = { sozcel: 'Sözcel', guncel: 'Güncel' };
  // How many finished weeks count toward a `week` badge.
  const badgeWeeks = (b, { weeksWon, gameWeeksWon }) => (b.game ? (gameWeeksWon || {})[b.game] : weeksWon) || 0;
  // `weeksWon` and `points` are numbers once the board has answered, null when it could
  // not be read, undefined while it is still being asked.
  // `birth` likewise: 'YYYY-MM-DD', null when none has been given yet, false when it
  // could not be read, undefined while it is being asked.
  function badgeOpen(badge, state) {
    const { profile, user, points, sozcuCount, kefaletCount, birth } = state;
    if (badge.sign) return !!birth && signOf(birth) === badge.id;
    if (badge.points) return points >= badge.points;
    if (badge.sozcu) return (sozcuCount || 0) >= badge.sozcu;
    if (badge.kefil) return (kefaletCount || 0) >= badge.kefil;
    if (badge.week) return badgeWeeks(badge, state) >= badge.week;
    if (badge.year) { const y = memberYear(profile, user); return !!y && y.done; }
    if (!profile) return false;
    return badge.born ? profile.birth_place === badge.born : profile.neighborhood === badge.lives;
  }
  // Where a member stands on their first year, in İstanbul calendar days:
  // { done, on, months, days }, the last two what is left until `on` (the
  // anniversary, a UTC midnight). Null without a joining date.
  function memberYear(profile, user) {
    const at = new Date((profile && profile.joined_at) || (user && user.created_at) || NaN);
    if (isNaN(at) || !window.IstDate) return null;
    const j = IstDate.parts(at), t = IstDate.parts();
    // A date n months on; the 31st (or 29 February) stops at the month's end.
    const plus = (p, n) => {
      const last = new Date(Date.UTC(p.year, p.month - 1 + n + 1, 0)).getUTCDate();
      return Date.UTC(p.year, p.month - 1 + n, Math.min(p.day, last));
    };
    const on = plus(j, 12), today = plus(t, 0);
    if (today >= on) return { done: true, on };
    let months = 0;
    while (plus(t, months + 1) <= on) months++;
    return { done: false, on, months, days: Math.round((on - plus(t, months)) / 864e5) };
  }
  function yearLeftText(y, en) {
    const date = new Date(y.on).toLocaleDateString(en ? 'en-GB' : 'tr-TR',
      { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const n = (v, tr, one) => v ? `${v} ${en ? one + (v === 1 ? '' : 's') : tr}` : '';
    const left = [n(y.months, 'ay', 'month'), n(y.days, 'gün', 'day')].filter(Boolean).join(' ');
    return en ? `${left} left until your first year (${date}).`
      : `1 yılını doldurmana ${left} kaldı (${date}).`;
  }
  function badgeName(badge, en) { return (en && badge.en) || badge.label; }

  // The four places, each a badge or null. profiles.cover_badges holds
  // [{ id, slot }]; an entry from when badges were dragged about ({ id, x, y },
  // or a bare id) has no place, and takes the first free one.
  function badgePlaces(profile) {
    const out = new Array(BADGE_PLACES).fill(null);
    const list = Array.isArray(profile && profile.cover_badges) ? profile.cover_badges : [];
    const loose = [];
    list.forEach(e => {
      const badge = BADGES.find(b => b.id === (typeof e === 'string' ? e : e && e.id));
      if (!badge || out.includes(badge) || loose.includes(badge)) return;
      const slot = e.slot;
      if (Number.isInteger(slot) && slot >= 0 && slot < BADGE_PLACES && !out[slot]) out[slot] = badge;
      else loose.push(badge);
    });
    loose.forEach(b => { const i = out.indexOf(null); if (i >= 0 && !out.includes(b)) out[i] = b; });
    return out;
  }

  const AVATAR_LOCK_SVG = '<span class="ist-avatar-lock" aria-hidden="true">'
    + '<svg viewBox="0 0 12 12" fill="currentColor">'
    + '<path d="M6 1.5a2.5 2.5 0 0 0-2.5 2.5V5.5h-.5a.5.5 0 0 0-.5.5v4a.5.5 0 0 0 .5.5h6a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 0-.5-.5H8.5V4A2.5 2.5 0 0 0 6 1.5zm-1.5 4V4a1.5 1.5 0 1 1 3 0v1.5h-3z"/>'
    + '</svg></span>';

  // Gear icon for the profile/settings toggle — icon-only so the button
  // stays a small square regardless of the current language's label
  // length, and sits inline next to the avatar/name instead of pushing
  // onto its own line below them.
  const GEAR_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<circle cx="12" cy="12" r="3"></circle>'
    + '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>'
    + '</svg>';

  // Kahvehane's library-card button icon -- opens the same settings
  // overlay as the gear icon elsewhere, just with a coffee cup instead.
  const COFFEE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M18 8h1a4 4 0 0 1 0 8h-1"></path>'
    + '<path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z"></path>'
    + '<line x1="6" y1="1" x2="6" y2="4"></line>'
    + '<line x1="10" y1="1" x2="10" y2="4"></line>'
    + '<line x1="14" y1="1" x2="14" y2="4"></line>'
    + '</svg>';

  // Hane's library-card button icon -- not wired to anything yet.
  const HOME_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"></path>'
    + '<polyline points="9 22 9 12 15 12 15 22"></polyline>'
    + '</svg>';

  // Index into AVATAR_SHIRT_OPTIONS / AVATAR_HAIR_OPTIONS / AVATAR_HAT_
  // OPTIONS / AVATAR_ACCESSORY_OPTIONS matching the currently-saved value
  // (defaulting to each list's first/"none" entry).
  function shirtOptionIndex(avatarShirt) {
    const i = AVATAR_SHIRT_OPTIONS.findIndex(o => o.value === avatarShirt);
    return i === -1 ? 0 : i;
  }
  function hairOptionIndex(avatarHair) {
    const i = AVATAR_HAIR_OPTIONS.findIndex(o => o.value === avatarHair);
    return i === -1 ? 0 : i;
  }
  function hatOptionIndex(avatarHat) {
    const i = AVATAR_HAT_OPTIONS.findIndex(o => o.value === avatarHat);
    return i === -1 ? 0 : i;
  }
  function accessoryOptionIndex(avatarAccessory) {
    const i = AVATAR_ACCESSORY_OPTIONS.findIndex(o => o.value === avatarAccessory);
    return i === -1 ? 0 : i;
  }

  // One badge in its hexagon, on the red ground; no badge is the dashed
  // place with a +.
  function badgeHexHTML(badge) {
    const kind = !badge ? ' po-bdg-free' : ' po-bdg-mark';
    const inside = !badge ? '<b>+</b>'
      : `<svg class="po-bdg-draw" viewBox="-14 0 28 32.02">${badgeCutHTML(badge.art)}</svg>`;
    return `
            <span class="po-bdg${kind}" aria-hidden="true">
              <svg class="po-bdg-hex" viewBox="-40 -40 1080 1235"><path d="${HIVE_FLAT_PATH}"/></svg>
              ${inside}
            </span>`;
  }

  // What a worn badge says about whoever wears it, as a sentence.
  function badgeSays(b, profile, en) {
    const who = capitalizeName((profile && profile.first_name) || '') || (en ? 'This member' : 'Bu üye');
    if (b.sign) return en ? `${who}'s star sign is ${b.short[1]}.` : `${who} ${b.short[0]} burcundan.`;
    if (b.game) return en ? `${who} was the week's best ${BADGE_GAMES[b.game]} player at least ${b.week} times.` : `${who} en az ${b.week} kez haftanın en iyi ${BADGE_GAMES[b.game]} oyuncusu oldu.`;
    if (b.week > 1) return en ? `${who} finished at least ${b.week} weeks first in İstanbul.` : `${who} en az ${b.week} haftayı İstanbul birincisi bitirdi.`;
    if (b.week) return en ? `${who} finished a week first in İstanbul.` : `${who} bir haftayı İstanbul birincisi bitirdi.`;
    if (b.year) return en ? `${who} has been a member for over a year.` : `${who} bir yıldan uzun süredir üye.`;
    if (b.points) return en ? `${who} has reached ${b.points} points.` : `${who} ${b.points} puana ulaştı.`;
    if (b.sozcu) return en ? `${who} has been the Sözcü at least ${b.sozcu} times.` : `${who} en az ${b.sozcu} kez Sözcü oldu.`;
    if (b.kefil) return en ? `${who} has vouched for at least ${b.kefil} people.` : `${who} en az ${b.kefil} kişiye kefil oldu.`;
    if (b.born === 'istanbul_disi') return en ? `${who} was born outside İstanbul.` : `${who} İstanbul dışında doğdu.`;
    const nb = NB_NAMES[b.lives || b.born] || b.lives || b.born;
    if (b.born) return en ? `${who} was born in ${nb}.` : `${who} ${trLocative(nb)} doğdu.`;
    return en ? `${who} lives in ${nb}.` : `${who} ${trLocative(nb)} yaşıyor.`;
  }
  // One listener for both sheets: they are redrawn whole, over and over.
  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('[data-badge-tell]');
    if (!btn) return;
    const box = btn.closest('.po-badges-show');
    const say = box.querySelector('.po-badge-say');
    const on = btn.getAttribute('aria-expanded') !== 'true';
    box.querySelectorAll('[data-badge-tell]').forEach(x => x.setAttribute('aria-expanded', String(on && x === btn)));
    const badge = BADGES.find(b => b.id === btn.dataset.badgeTell);
    say.innerHTML = on && badge
      ? `<div class="ui-title" lang="${say.dataset.en && badge.en ? 'en' : 'tr'}">${esc(badgeName(badge, !!say.dataset.en))}</div><div class="ui-body">${esc(btn.dataset.say)}</div>` : '';
  });

  // The row in the head. On your own sheet every place is a button (the
  // empty ones say +); on anybody else's, and your own Profil face, only
  // what they wear is drawn, and pressing one says what it is.
  function badgesRowHTML(profile, I18N, editable, openSlot) {
    const en = profileIsEn(I18N);
    const places = badgePlaces(profile);
    if (!editable) {
      const worn = places.filter(Boolean);
      return worn.length ? `
          <div class="po-badges-show">
            <ul class="po-badges">${worn.map(b => `<li><button type="button" data-badge-tell="${b.id}" data-say="${esc(badgeSays(b, profile, en))}" aria-expanded="false" aria-label="${esc(badgeName(b, en))}">${badgeHexHTML(b)}</button></li>`).join('')}</ul>
            <div class="po-badge-say" aria-live="polite" data-en="${en ? 1 : ''}"></div>
          </div>` : '';
    }
    return `
          <div class="po-badges" id="po-badges" role="group" aria-label="${en ? 'Badges' : 'Rozetler'}">${places.map((b, i) => `
            <button type="button" data-badge-slot="${i}" aria-expanded="${openSlot === i}" aria-label="${
              b ? esc(badgeName(b, en)) : (en ? 'Add a badge' : 'Rozet ekle')}">${badgeHexHTML(b)}</button>`).join('')}
          </div>`;
  }

  // How a badge read off the scoreboard is earned, and how far this member is.
  function badgeBoardSay(b, state, en) {
    return state.weeksWon === undefined ? (en ? 'Checking the board…' : 'Skor tahtasına bakılıyor…')
      : state.weeksWon === null ? (en ? 'The board could not be read. Open your profile again.' : 'Skor tahtası okunamadı. Profilini yeniden aç.')
      : b.game ? (en ? `For those who were the week's best ${BADGE_GAMES[b.game]} player ${b.week} times. You: ${badgeWeeks(b, state)}.` : `${b.week} kez haftanın en iyi ${BADGE_GAMES[b.game]} oyuncusu olanlar takabilir. Sen ${badgeWeeks(b, state)} kez oldun.`)
      : b.week > 1 ? (en ? `For those who finished ${b.week} weeks first. You: ${badgeWeeks(b, state)}.` : `${b.week} haftayı birinci bitirenler takabilir. Sen ${badgeWeeks(b, state)} kez bitirdin.`)
      : b.week ? (en ? 'For those who finished a week first.' : 'Bir haftayı birinci bitirenler takabilir.')
      : (en ? `For those with ${b.points} points in all. You: ${state.points}.` : `Toplam ${b.points} puana ulaşanlar takabilir. Senin puanın: ${state.points}.`);
  }

  // What a pressed place opens: every badge there is, the ones this
  // member may wear first, the locked ones saying who they are for.
  function badgePickerHTML(state) {
    const { profile, I18N } = state;
    const en = profileIsEn(I18N);
    const worn = badgePlaces(profile);
    const year = memberYear(profile, state.user);
    const list = BADGES.map(b => ({ b, open: badgeOpen(b, state), on: worn.includes(b) }));
    const groups = [
      ['born', en ? 'Birthplace' : 'Doğum Yeri'],
      ['lives', en ? 'Residence' : 'İkametgah'],
      ['sign', en ? 'Star Sign' : 'Burç'],
      ['other', en ? 'Other' : 'Diğer'],
    ];
    // One kind at a time, or the list is a very long scroll.
    const tab = state.badgeTab || 'born';
    const shown = list.filter(x => badgeKind(x.b) === tab);
    // The twelve signs, four across: nothing to say about any of them but its
    // name. Until the birthday is known any of them asks for it; after that
    // only the member's own can be pressed and the rest stand faded.
    const signOption = ({ b, open, on }) => `
              <button type="button" class="po-sign${on ? ' on' : open || state.birth === null ? '' : ' locked'}" data-badge="${b.id}" aria-pressed="${on}"${on || open || state.birth === null ? '' : ' disabled'}>
                ${badgeHexHTML(b)}
                <span lang="${en ? 'en' : 'tr'}">${esc(en ? b.short[1] : b.short[0])}</span>
              </button>`;
    const option = ({ b, open, on }) => {
      const nb = `<span lang="tr">${esc(NB_NAMES[b.lives || b.born] || b.lives || b.born)}</span>`;
      const say = on ? (en ? 'On your profile. Press to take it off.' : 'Profilinde. Çıkarmak için bas.')
        : open ? (en ? 'Press to add it.' : 'Eklemek için bas.')
        : b.week || b.points ? badgeBoardSay(b, state, en)
        : b.sozcu ? (en ? `For those who have been the Sözcü ${b.sozcu} times. You: ${state.sozcuCount || 0}.` : `${b.sozcu} kez Sözcü olanlar takabilir. Sen ${state.sozcuCount || 0} kez oldun.`)
        : b.kefil ? (en ? `For those who have vouched for at least ${b.kefil} people. You: ${state.kefaletCount || 0}.` : `En az ${b.kefil} kişiye kefil olanlar takabilir. Sen ${state.kefaletCount || 0} kişiye kefilsin.`)
        : b.year && year && state.badgeTell === b.id ? yearLeftText(year, en)
        : b.year ? (en ? 'For members of at least 1 year.' : 'En az 1 yıldır üye olanlar takabilir.')
          + (year ? (en ? ' Press to see how long you have left.' : ' Ne kadar kaldığını görmek için bas.') : '')
        : b.born === 'istanbul_disi' ? (en ? 'For people born outside İstanbul.' : 'İstanbul dışında doğanlar takabilir.')
        : b.born ? (en ? `For people born in ${nb}.` : `${nb} doğumlular takabilir.`)
        : (en ? `For people living in ${nb}.` : `${nb} ilçesinde yaşayanlar takabilir.`);
      return `
      <button type="button" class="po-badge-opt${on ? ' on' : open ? '' : ' locked'}" data-badge="${b.id}"${open || on || (b.year && year) ? '' : ' disabled'}>
        ${badgeHexHTML(b)}
        <span class="po-badge-w"><span class="ui-title" lang="${en && b.en ? 'en' : 'tr'}">${esc(badgeName(b, en))}</span><span class="ui-sub">${window.I18N && I18N.lines ? I18N.lines(say) : say}</span></span>
        ${on ? '<span class="po-badge-m" aria-hidden="true">✓</span>' : open ? '<span class="po-badge-m" aria-hidden="true">+</span>' : `<span class="po-badge-m" aria-hidden="true">${AVATAR_LOCK_SVG}</span>`}
      </button>`;
    };
    return `
        <section class="po-sec">
          <div class="ui-chips po-badge-tabs" role="group" aria-label="${en ? 'Badge kinds' : 'Rozet türleri'}" lang="${en ? 'en' : 'tr'}">${groups.map(([key, label]) => `
            <button type="button" class="ui-chip" data-badge-tab="${key}" aria-pressed="${key === tab}">${label}</button>`).join('')}
          </div>
          ${tab === 'sign' && state.birthFor ? birthFormHTML(state, en) : tab === 'sign' ? `
          <div class="ui-sub po-sign-say">${window.I18N && I18N.lines ? I18N.lines(signSay(state, en)) : signSay(state, en)}</div>
          <div class="ui-box po-sign-grid">${shown.map(signOption).join('')}</div>`
          : `
          <div class="ui-box po-badge-list">${shown
            .sort((x, y) => (y.open || y.on) - (x.open || x.on)).map(option).join('')}</div>`}
          <div class="ui-note ui-err po-msg" id="po-badge-msg" role="status"></div>
        </section>`;
  }

  // The line over the twelve signs.
  function signSay(state, en) {
    const { birth } = state;
    if (birth === undefined) return en ? 'Checking…' : 'Bakılıyor…';
    if (birth === false) return en ? 'Your birthday could not be read. Open your profile again.' : 'Doğum günün okunamadı. Profilini yeniden aç.';
    if (birth === null) return en ? 'Press one: we will ask your birthday and open your own sign.' : 'Birine bas: doğum gününü soralım, kendi burcun açılsın.';
    const [tr, name] = BADGES.find(b => b.id === signOf(birth)).short;
    return en ? `You are ${name}. You can wear only your own sign.` : `Senin burcun ${tr}. Yalnız kendi burcunu takabilirsin.`;
  }

  const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const MONTHS_EN = ['Jan', 'Feb', 'March', 'April', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
  const BIRTH_MIN_AGE = 13; // member_birthdays' insert policy says the same

  // What is chosen in the form: { iso } once it is a real day somebody of
  // BIRTH_MIN_AGE can have been born on, { bad } for one that is not, {} while
  // something is still missing.
  function birthPicked({ d, m, y } = {}) {
    if (!d || !m || !y) return {};
    const at = new Date(Date.UTC(+y, +m - 1, +d));
    if (at.getUTCDate() !== +d) return { bad: 'day' };
    const t = IstDate.parts();
    if (Date.UTC(+y + BIRTH_MIN_AGE, +m - 1, +d) > Date.UTC(t.year, t.month - 1, t.day)) return { bad: 'young' };
    return { iso: at.toISOString().slice(0, 10) };
  }
  function birthSay(state, en) {
    const { iso, bad } = birthPicked(state.birthDraft);
    if (bad === 'day') return en ? 'There is no such day.' : 'Böyle bir gün yok.';
    if (bad) return en ? `You have to be at least ${BIRTH_MIN_AGE}.` : `En az ${BIRTH_MIN_AGE} yaşında olman gerekiyor.`;
    const once = en ? 'You enter it once and cannot change it later.' : 'Bir kez girilir, sonra değiştirilemez.';
    if (!iso) return once;
    const [tr, name] = BADGES.find(b => b.id === signOf(iso)).short;
    return `${en ? `Your sign: ${name}.` : `Burcun: ${tr}.`} ${once}`;
  }
  // Asked once, before the first sign is worn (db/member_birthdays.sql).
  function birthFormHTML(state, en) {
    const v = state.birthDraft || {};
    const year = IstDate.parts().year - BIRTH_MIN_AGE;
    const pick = (key, label, opts) => `
              <select class="ui-field" data-birth="${key}" aria-label="${label}">
                <option value="">${label}</option>${opts.map(([val, text]) => `<option value="${val}"${String(v[key]) === String(val) ? ' selected' : ''}>${text}</option>`).join('')}
              </select>`;
    const upTo = (n, from) => Array.from({ length: n }, (_, i) => [from(i), from(i)]);
    return `
          <form class="ui-box po-birth" id="po-birth" lang="${en ? 'en' : 'tr'}">
            <div class="ui-title">${en ? 'When is your birthday?' : 'Doğum günün ne zaman?'}</div>
            <div class="ui-sub">${en ? 'We need it to know your sign. Other members do not see the date.' : 'Burcunu bilmemiz için gerekiyor. Tarihi öbür üyeler görmez.'}</div>
            <div class="po-birth-row">${
              pick('d', en ? 'Day' : 'Gün', upTo(31, i => i + 1))}${
              pick('m', en ? 'Month' : 'Ay', (en ? MONTHS_EN : MONTHS_TR).map((t, i) => [i + 1, t]))}${
              pick('y', en ? 'Year' : 'Yıl', upTo(year - 1919, i => year - i))}
            </div>
            <div class="ui-note" id="po-birth-say" role="status">${birthSay(state, en)}</div>
            <div class="po-birth-act">
              <button type="submit" class="ui-btn ui-small"${birthPicked(v).iso ? '' : ' disabled'}>${en ? 'Save' : 'Kaydet'}</button>
              <button type="button" class="ui-link" data-birth-cancel>${en ? 'Cancel' : 'Vazgeç'}</button>
            </div>
          </form>`;
  }

  // The member's birthday as recorded: the date, null for none, false when it
  // could not be read (or the table is not there yet).
  async function readBirth({ sb, user }) {
    try {
      const { data, error } = await sb.from('member_birthdays').select('birth_date').eq('user_id', user.id).maybeSingle();
      return error ? false : data ? data.birth_date : null;
    } catch (err) { return false; }
  }

  async function saveBirth(state) {
    const { iso } = birthPicked(state.birthDraft);
    if (!iso || state.badgeBusy) return;
    state.badgeBusy = true;
    let error = null;
    try {
      ({ error } = await state.sb.from('member_birthdays').insert({ user_id: state.user.id, birth_date: iso }));
    } catch (err) { error = err; }
    // Already given on another device: that one stands.
    const birth = !error ? iso : error.code === '23505' ? await readBirth(state) : null;
    state.badgeBusy = false;
    if (!birth) {
      const msg = document.getElementById('po-badge-msg');
      if (msg) msg.textContent = profileIsEn(state.I18N) ? 'Could not save. Try again.' : 'Kaydedilemedi. Tekrar dene.';
      return;
    }
    const pressed = state.birthFor, mine = signOf(birth);
    state.birth = birth;
    state.birthFor = state.birthDraft = null;
    // A sign put on before birthdays were asked comes off if it is not theirs.
    const places = badgePlaces(state.profile);
    if (places.some(b => b && b.sign && b.id !== mine)) {
      await saveBadges(places.map(b => (b && b.sign && b.id !== mine ? null : b)), state);
    }
    // Pressed their own: that press is what they came for.
    if (pressed === mine && !badgePlaces(state.profile).some(b => b && b.id === mine)) await pressBadge(mine, state);
    else paintBadges(state);
  }

  // Only the row and the list are redrawn, so nothing else on the sheet
  // moves or is read again.
  function paintBadges(state) {
    const row = document.getElementById('po-badges');
    const pick = document.getElementById('po-badge-pick');
    if (_ov !== state || !row || !pick) return;
    row.outerHTML = badgesRowHTML(state.profile, state.I18N, true, state.badgeSlot);
    pick.innerHTML = badgePickerHTML(state);
  }

  // What the badges and the accessories ask about this member: the board's
  // record and their birthday, each read once per opening.
  function askBadgeFacts(state) {
    // The band asks for the same record; scoreboard.js answers both once.
    if (state.weeksWon === undefined && !state.weeksAsk) {
      const board = window.IstScoreboard;
      state.weeksAsk = (board && board.memberRecord ? board.memberRecord(state.sb, state.user.id) : Promise.resolve(null))
        .catch(() => null)
        .then(rec => {
          state.weeksWon = rec ? rec.weeksWon : null;
          state.gameWeeksWon = rec ? rec.gameWeeksWon : null;
          state.points = rec ? rec.points : null;
          paintBadges(state);
          paintAvatarFace(state);
        });
    }
    if (state.birth === undefined && !state.birthAsk) {
      state.birthAsk = readBirth(state).then(birth => {
        if (state.birth === undefined) state.birth = birth;
        paintBadges(state);
      });
    }
  }

  function wireBadges(state) {
    const pick = document.getElementById('po-badge-pick');
    const head = document.querySelector('#profile-overlay-body .po-head');
    if (!pick || !head) return;
    pick.addEventListener('change', (e) => {
      const key = e.target.dataset.birth;
      if (!key) return;
      state.birthDraft = { ...state.birthDraft, [key]: e.target.value };
      document.getElementById('po-birth-say').textContent = birthSay(state, profileIsEn(state.I18N));
      pick.querySelector('#po-birth [type="submit"]').disabled = !birthPicked(state.birthDraft).iso;
    });
    pick.addEventListener('submit', (e) => { e.preventDefault(); saveBirth(state); });
    // On the head, not the row: the row is redrawn after every press.
    head.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-badge-slot]');
      if (!btn) return;
      const slot = Number(btn.dataset.badgeSlot);
      state.badgeSlot = slot;
      // A place with a badge in it opens on that badge's own kind.
      const there = badgePlaces(state.profile)[slot];
      if (there) state.badgeTab = badgeKind(there);
      paintBadges(state);
      const again = document.querySelector(`#po-badges [data-badge-slot="${slot}"]`);
      if (again) again.focus({ preventScroll: true });
    });
    pick.addEventListener('click', (e) => {
      if (e.target.closest('[data-birth-cancel]')) { state.birthFor = null; paintBadges(state); return; }
      const tab = e.target.closest('[data-badge-tab]');
      if (tab) {
        state.badgeTab = tab.dataset.badgeTab;
        paintBadges(state);
        const again = pick.querySelector(`[data-badge-tab="${state.badgeTab}"]`);
        if (again) again.focus({ preventScroll: true });
        return;
      }
      const opt = e.target.closest('[data-badge]');
      if (opt) pressBadge(opt.dataset.badge, state);
    });
  }

  // A worn badge comes off; any other goes to the place that was pressed,
  // in place of whatever stood there. Saved at once, like the avatar.
  // `state.profile` is mutated, never replaced: the bar holds the same object.
  async function pressBadge(id, state) {
    const { profile } = state;
    const badge = BADGES.find(b => b.id === id);
    if (!badge || !profile || state.badgeBusy || state.badgeSlot == null) return;
    const places = badgePlaces(profile);
    const at = places.indexOf(badge);
    if (at >= 0) places[at] = null;
    else if (badgeOpen(badge, state)) {
      // Nobody has two signs: a new one takes the old one off.
      if (badge.sign) places.forEach((b, i) => { if (b && b.sign) places[i] = null; });
      places[state.badgeSlot] = badge;
    } else if (badge.sign) {
      if (state.birth !== null) return;
      state.birthFor = id;
      paintBadges(state);
      const first = document.querySelector('#po-birth select');
      if (first) first.focus({ preventScroll: true });
      return;
    } else {
      // A locked year badge answers a press with what is left of the year;
      // pressed again it says its rule.
      if (!badge.year) return;
      state.badgeTell = state.badgeTell === id ? null : id;
      paintBadges(state);
      const row = document.querySelector(`#po-badge-pick [data-badge="${id}"]`);
      if (row) row.focus({ preventScroll: true });
      return;
    }
    if (!await writing(state, saveBadges(places, state))) return;
    // Put on: the next empty place is the one the next press fills.
    if (at < 0) {
      const free = badgePlaces(profile).findIndex(b => !b);
      if (free >= 0) state.badgeSlot = free;
    }
    paintBadges(state);
  }

  // Writes the four places; true once they are in the database.
  async function saveBadges(places, state) {
    const { sb, user, profile, I18N } = state;
    const next = places.map((b, slot) => b && { id: b.id, slot }).filter(Boolean);
    state.badgeBusy = true;
    let error = null, data = null;
    try {
      ({ data, error } = await sb.from('profiles').update({ cover_badges: next }).eq('id', user.id).select('id'));
    } catch (err) { error = err; }
    state.badgeBusy = false;
    if (error || !data || !data.length) {
      const msg = document.getElementById('po-badge-msg');
      if (msg) msg.textContent = profileIsEn(I18N) ? 'Could not save. Try again.' : 'Kaydedilemedi. Tekrar dene.';
      return false;
    }
    profile.cover_badges = next;
    return true;
  }

  function capitalizeName(s) {
    if (!s) return '';
    return s.trim().split(/\s+/).map(w =>
      w ? w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1).toLocaleLowerCase('tr-TR') : ''
    ).join(' ');
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    }[c]));
  }

  // The "Kefil Olduğu" account row -- when this user has sponsored anyone
  // (profiles.referred_by = this user's id), wraps the row in a <details>
  // so the list of names is one tap away instead of always taking up
  // vertical space in the settings page's already-tight account column.
  // No JS wiring needed: <details>/<summary> handles the open/close state
  // natively.
  function sponsoredListHTML(sponsoredList, t) {
    const count = (sponsoredList || []).length;
    if (count === 0) {
      return `
        <div class="ui-row">
          <div class="ui-row-k">${esc(t('profile.sponsoredcount'))}</div>
          <div class="ui-row-v">0 ${esc(t('profile.people'))}</div>
        </div>
      `;
    }
    const items = sponsoredList.map(p => {
      const name = capitalizeName(`${p.first_name || ''} ${p.last_name || ''}`.trim()) || t('profile.unnamed');
      const nb = p.neighborhood ? (NB_NAMES[p.neighborhood] || p.neighborhood) : '';
      return `<li class="ist-pc-sponsored-item"><span>${esc(name)}</span>${nb ? `<span class="ist-pc-sponsored-nb">${esc(nb)}</span>` : ''}</li>`;
    }).join('');
    return `
      <details class="ist-pc-sponsored-row">
        <summary class="ui-row">
          <span class="ui-row-k">${esc(t('profile.sponsoredcount'))}</span>
          <span class="ui-row-v">${count} ${esc(t('profile.people'))}</span>
        </summary>
        <ul class="ist-pc-sponsored-list">${items}</ul>
      </details>
    `;
  }

  // Read game scores from Supabase, aggregated per game. Currently unused —
  // the Oyun Skorları cards were pulled from the Profil tab (kept for now
  // in case they come back in some form).
  async function getGameScores(sb, userId) {
    function currentStreakFor(winDates) {
      function seedForOffset(off) {
        // Unpadded "Y-M-D", matching game_results.date.
        const [y, m, d] = IstDate.iso(-off).split('-').map(Number);
        return `${y}-${m}-${d}`;
      }
      let streak = 0;
      let offset = winDates.has(seedForOffset(0)) ? 0 : 1;
      while (winDates.has(seedForOffset(offset))) { streak++; offset++; }
      return streak;
    }
    const empty = {
      bulmacaWins: 0, bulmacaPlayed: 0, bulmacaStreak: 0,
      sozcelWins: 0, sozcelPlayed: 0, sozcelStreak: 0,
      tumcelWins: 0, tumcelPlayed: 0, tumcelStreak: 0,
    };
    try {
      const { data, error } = await sb
        .from('game_results')
        .select('game, won, date')
        .eq('user_id', userId);
      if (error) throw error;
      const byGameDate = {};
      (data || []).forEach(r => {
        const key = r.game + '|' + r.date;
        if (!byGameDate[key]) byGameDate[key] = { game: r.game, date: r.date, won: false };
        if (r.won) byGameDate[key].won = true;
      });
      const agg = { ...empty };
      const winDatesByGame = { bulmaca: new Set(), sozcel: new Set(), tumcel: new Set() };
      Object.values(byGameDate).forEach(entry => {
        const g = entry.game;
        if (!(g in winDatesByGame)) return;
        agg[g + 'Played']++;
        if (entry.won) { agg[g + 'Wins']++; winDatesByGame[g].add(entry.date); }
      });
      agg.sozcelStreak = currentStreakFor(winDatesByGame.sozcel);
      agg.bulmacaStreak = currentStreakFor(winDatesByGame.bulmaca);
      agg.tumcelStreak = currentStreakFor(winDatesByGame.tumcel);
      return agg;
    } catch (e) {
      return empty;
    }
  }

  function scoresHTML(scores) {
    function detail(played, streak) {
      if (played === 0) return 'Henüz oynanmadı';
      if (streak && streak > 0) return streak + ' seri';
      return played + ' oyun';
    }
    return `
      <div class="ist-pc-scores">
        <div class="ist-pc-score-card">
          <div class="ist-pc-score-game">Çengel</div>
          <div class="ist-pc-score-value">${scores.bulmacaWins || 0}</div>
          <div class="ist-pc-score-detail">${detail(scores.bulmacaPlayed||0, scores.bulmacaStreak||0)}</div>
        </div>
        <div class="ist-pc-score-card">
          <div class="ist-pc-score-game">Sözcel</div>
          <div class="ist-pc-score-value">${scores.sozcelWins || 0}</div>
          <div class="ist-pc-score-detail">${detail(scores.sozcelPlayed||0, scores.sozcelStreak||0)}</div>
        </div>
        <div class="ist-pc-score-card">
          <div class="ist-pc-score-game">Tümcel</div>
          <div class="ist-pc-score-value">${scores.tumcelWins || 0}</div>
          <div class="ist-pc-score-detail">${detail(scores.tumcelPlayed||0, scores.tumcelStreak||0)}</div>
        </div>
      </div>
    `;
  }

  // Module-level state so a page can call setPage() to re-render the card
  // for a new page context (e.g. after a client-side navigation) without
  // re-fetching from Supabase. `_state` holds everything fetched once;
  // `_resizeListener` is tracked so unmount() can remove it instead of
  // leaking one more registration per mount() call.
  let _mounted = false;
  let _mounting = false;   // a doMount is fetching (see mount)
  let _state = null;
  let _resizeListener = null;
  // The page the bar is currently standing over — read when you press
  // yourself (which blocks your profile shows is the page's call, see
  // PROFILE_SECTIONS) so the row itself never has to be rebuilt for it.
  let _page = DEFAULT_PAGE;

  async function mount(opts) {
    const sb = opts.sb;
    const I18N = opts.I18N;
    const page = opts.page || DEFAULT_PAGE; // 'anahane' | 'kahvehane' | 'kutuphane'
    const container = document.getElementById('ist-pc-mount');
    if (!container || !sb) return;
    _page = page;

    // Already mounted this session (e.g. a router re-invoking mount on a
    // virtual navigation) — just re-render for the new page, no re-fetch.
    if (_mounted) { setPage(page); return; }
    // A mount already fetching: _page above is all the second call adds.
    // project.html can ask twice on one load (its registered mount() on a
    // virtual entry, its DOMContentLoaded on a real one), and two fetches
    // would race to build the same row.
    if (_mounting) return;

    // Only show on mobile — bail early on desktop to save Supabase calls.
    // Unless the page carries the bar at EVERY width: project.html is the
    // app, its desktop layout wears the same bar a phone does (it links
    // profile-bar.css with no media query), and a desktop with no bar
    // has no way to reach its own profile at all.
    if (!opts.everyWidth && window.innerWidth > 768) {
      let resolved = false;
      _resizeListener = () => {
        if (!resolved && window.innerWidth <= 768) {
          resolved = true;
          window.removeEventListener('resize', _resizeListener);
          _resizeListener = null;
          doMount();
        }
      };
      window.addEventListener('resize', _resizeListener);
      return;
    }
    // A desktop that started on a parts-bin page bailed above and is still
    // waiting for a phone-sized window; a page that carries the bar at
    // every width mounts it now, so that wait is over.
    if (_resizeListener) {
      window.removeEventListener('resize', _resizeListener);
      _resizeListener = null;
    }
    doMount();

    async function doMount() {
      _mounting = true;
      let session = null;
      try { ({ data: { session } } = await sb.auth.getSession()); }
      finally { if (!session) _mounting = false; }
      if (!session) return;
      const user = session.user;
      container.innerHTML =
        `<div class="ist-pc"><div class="ist-pc-loading"><span>Yükleniyor…</span></div></div>`;
      try { _state = await fetchProfileData(sb, I18N, user); }
      finally { _mounting = false; }
      _mounted = true;
      // _page rather than `page`: the reader may have swiped on while this
      // fetch was in flight, and the row has to arrive standing over the
      // page that is actually on screen.
      renderPage(container, _page, _state);
    }
  }

  // A navigation does not rebuild this row. The two lines of type on it —
  // your name and your district — are the same on all three pages; what
  // the page decides is which blocks your profile opens with
  // (PROFILE_SECTIONS, read off _page when it is opened) and where on the
  // bar the names stand. Rebuilding it would also take the seat's markup
  // and, mid-navigation, the very transform the layout move is riding on.
  function setPage(page) {
    // Recorded first, before either guard: a navigation during the bar's
    // own first fetch has nothing to move yet, but it is still the page
    // the row about to be built belongs to (see doMount).
    _page = page;
    const container = document.getElementById('ist-pc-mount');
    if (!container || !_state) return;
    if (!container.querySelector('.ist-pc-row')) { renderPage(container, page, _state); return; }
    setBarLayout(page);
  }

  function unmount() {
    if (_resizeListener) { window.removeEventListener('resize', _resizeListener); _resizeListener = null; }
    _mounted = false;
    _state = null;
  }

  function istanbulTodayISO() {
    return IstDate.iso();
  }

  // Fetches everything the card/overlay needs exactly once per session.
  // `avatarUrl` is carried on the returned object (not recomputed on later
  // renders) because avatar picks mutate it in place so a later setPage()
  // call still reflects a just-picked avatar without re-fetching.
  async function fetchProfileData(sb, I18N, user) {
    const today = istanbulTodayISO();

    const [{ data: profile }, { data: sponsoredRows }, { count: sozcuCount }, { count: eventKefilCount }] = await Promise.all([
      sb.from('profiles').select('*').eq('id', user.id).single(),
      sb.from('profiles').select('id, first_name, last_name, neighborhood, joined_at').eq('referred_by', user.id).order('joined_at', { ascending: true }),
      sb.from('sozcel_sozcul_assignments').select('*', { count: 'exact', head: true }).eq('user_id', user.id).lte('game_date', today),
      // How many events this member is ETKİNLİK KEFİLİ of (events.kefil_id,
      // db/events_kefil.sql) -- counted beside the people they vouched
      // for. A database without the column answers an error, read as 0.
      sb.from('events').select('id', { count: 'exact', head: true }).eq('kefil_id', user.id),
    ]);
    const sponsoredList = sponsoredRows || [];
    const kefaletCount = sponsoredList.length;

    let kefilOfUser = null;
    if (profile && profile.referred_by) {
      const { data: kp } = await sb
        .from('profiles')
        .select('id, first_name, last_name')
        .eq('id', profile.referred_by)
        .maybeSingle();
      if (kp) kefilOfUser = kp;
    }

    const palettePref = normalizePalette(profile?.palette_pref);
    // Apply the freshly-fetched DB value now, synchronously, so the
    // avatar (and everything else gated on Palette.current) renders in
    // the right colors immediately instead of racing the slower
    // Palette.syncFromSupabase call some pages also make on load.
    if (global.Palette) {
      global.Palette.setPalette(palettePref);
    }

    return {
      sb, I18N, user, profile, kefaletCount, sponsoredList, sozcuCount, kefilOfUser,
      eventKefilCount: eventKefilCount || 0,
      avatarUrl: profile?.avatar_url || null,
      avatarHair: profile?.avatar_hair || null,
      avatarHat: profile?.avatar_hat || null,
      avatarAccessory: profile?.avatar_accessory || null,
      avatarShirt: profile?.avatar_shirt || null,
    };
  }

  // Renders the compact card into `container` for the given `page` context,
  // using already-fetched `state`. Callable repeatedly (via setPage) without
  // hitting Supabase again — only mount()'s first call ever fetches.
  // Every page gets the same single "Profil" button, opening the shared
  // bottom-sheet overlay (see openProfileOverlay below) — the actual
  // editing/settings/badges UI no longer lives in this compact card.
  function renderPage(container, page, state) {
    const { I18N, user, profile, kefaletCount, sponsoredList, sozcuCount, kefilOfUser } = state;
    const firstName = profile?.first_name || '';
    const lastName = profile?.last_name || '';
    const displayName = `${firstName} ${lastName}`.trim() || user.email.split('@')[0];
    const yasadigi = profile?.neighborhood || '';
    const yasadigiDisplay = yasadigi ? (NB_NAMES[yasadigi] || yasadigi) : '—';
    const t = (k) => (I18N && I18N.t) ? I18N.t(k) : k;
    const toggleLabel = t('profile.toggle') || 'Profil';
    _page = page;

    container.innerHTML = `
      <div class="ist-pc" id="ist-pc-root">
        <div class="ist-pc-row">
          <!-- Whoever holds power over what this page is showing. Filled
               by politician-card.js (see its paintBar), never by this
               module -- the bar only keeps the slot. Which end of the row
               it stands at, and whether the page names a seat at all, is
               setBarLayout's (Kütüphane left, Kahvehane right, Hane
               none). -->
          <div class="ist-pc-seat" id="ist-pc-seat"></div>
          <!-- You. The whole block is the button that opens your profile --
               there is no gear beside it any more: on a bar where the other
               end is a person you press to read about them, pressing a
               person is already the gesture, and a gear would be a second
               way to do what pressing yourself does. -->
          <div class="ist-pc-me" id="ist-pc-me" role="button" tabindex="0"
               data-self-name="${esc(displayName)}" data-self-meta="${esc(yasadigiDisplay)}"
               data-self-label="${esc(toggleLabel)}"
               aria-label="${esc(toggleLabel)}" title="${esc(toggleLabel)}">
            <div class="ist-pc-id">
              <div class="ist-pc-name">${esc(displayName)}</div>
              <div class="ist-pc-meta">${esc(yasadigiDisplay)}</div>
            </div>
          </div>
          <!-- Today's date over its weekday. Shown only by the app's own
               layout (.ist-pc-seat-date); painted by paintBarDate. Pressed,
               it asks the page for the month (an 'ist-bar-date' event --
               project.html answers it with its calendar sheet). -->
          <div class="ist-pc-date" id="ist-pc-date" role="button" tabindex="0">
            <div class="ist-pc-id">
              <div class="ist-pc-name"></div>
              <div class="ist-pc-meta"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    // The chain of rings under the bar's edge, with the sun (or the moon)
    // standing on one of them. Started here rather than at mount(),
    // because the markup it paints has only just been rebuilt.

    // The row above was just rebuilt from scratch, which empties the seat
    // slot; the seat's own module knows what belonged there.
    if (global.IstPoliticianCard) global.IstPoliticianCard.paintBar();
    // Where the two names stand is the page's (see setBarLayout). Nothing
    // to slide on a row that has only just appeared.
    setBarLayout(page, { animate: false });
    paintBarDate();
    // The row above was built with your own name in it; if the petek had
    // put somebody else's there, it goes back.
    paintBarMe();

    const meEl = document.getElementById('ist-pc-me');
    const openMine = () => {
      // Whoever the bar is naming is who it opens. Read live: the petek
      // can have swapped the name under this handler at any point since
      // the row was built (see setBarMember).
      const other = barMemberId();
      if (other) { openMemberSheet(other); return; }
      openProfileOverlay({
        sb: state.sb, I18N, user, profile,
        sozcuCount, kefaletCount, sponsoredList, kefilOfUser,
        eventKefilCount: state.eventKefilCount || 0,
        // Which blocks this profile page shows is the page's call, not
        // this card's (see PROFILE_SECTIONS). Read live rather than closed
        // over: the row outlives a navigation now (see setPage), so the
        // page it was built for is not necessarily the page it is standing
        // over when it is finally pressed.
        page: _page,
        avatarUrl: state.avatarUrl,
        avatarHair: state.avatarHair,
        avatarHat: state.avatarHat,
        avatarAccessory: state.avatarAccessory,
        avatarShirt: state.avatarShirt,
        // The bar prints no portrait (see the row's markup above), so a new
        // avatar is recorded for the next time this sheet is opened, and
        // repainted on the reader's own hexagon.
        onAvatarChange(hair, hat, accessory, shirt) {
          state.avatarHair = hair;
          state.avatarHat = hat;
          state.avatarAccessory = accessory;
          state.avatarShirt = shirt;
          if (_hive) {
            Object.assign(_hive, { avatarHair: hair, avatarHat: hat, avatarAccessory: accessory, avatarShirt: shirt });
            const face = document.querySelector('#po-hive-mount .ist-hive-me .ist-hive-face');
            if (face) face.outerHTML = hiveFaceHTML(_hive.avatarUrl, hair, hat, accessory, shirt);
          }
        },
      });
    };
    // The date at the other end opens the month. What the month IS is the
    // page's (its evenings), so the bar only says it was pressed.
    const dateEl = document.getElementById('ist-pc-date');
    if (dateEl) {
      const openMonth = () => document.dispatchEvent(new CustomEvent('ist-bar-date'));
      dateEl.addEventListener('click', openMonth);
      dateEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMonth(); }
      });
    }
    meEl.addEventListener('click', openMine);
    // It is a div wearing role="button" (a real <button> around a portrait
    // and two lines of type fights the bar's own type rules), so the keys a
    // button would answer have to be answered by hand.
    meEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMine(); }
    });
  }

  // ══════════════════════════════════════════════════════════════
  // Shared bottom-sheet profile overlay: the combined settings page (see
  // settingsPageHTML). Mirrors the game-overlay (kahvehane) / reader-overlay
  // (kutuphane) / detail-overlay (anahane) bottom sheets — same markup
  // shape, same slide-up transition, same shared frames.css card treatment
  // — so opening your profile reads as the same kind of surface as opening
  // a news item, an event, an article, or a game.
  //
  // Injected into <body> lazily (once) so every page that loads this
  // script gets it without needing its own overlay markup.
  // ══════════════════════════════════════════════════════════════
  let _ov = null; // { sb, I18N, user, profile, sozcuCount, kefaletCount, kefilOfUser, avatarUrl, activeTab, onAvatarChange }

  function ensureProfileOverlay() {
    if (document.getElementById('profile-overlay')) return;
    const el = document.createElement('div');
    el.className = 'ist-sheet-overlay ist-sheet-under-bars ist-sheet-dim profile-overlay';
    el.id = 'profile-overlay';
    el.hidden = true;
    el.innerHTML = `
      <div class="ist-sheet-backdrop" id="profile-overlay-backdrop"></div>
      <div class="ist-sheet ist-sheet-head po-sheet profile-overlay-sheet" id="profile-overlay-sheet">
        <button type="button" class="ist-sheet-close" id="profile-overlay-close" aria-label="Kapat" title="Kapat"><img class="close-icon" src="assets/cross.png" alt=""></button>
        <div class="po-bar" id="po-bar"></div>
        <div class="ist-sheet-body profile-overlay-body" id="profile-overlay-body"></div>
      </div>
    `;
    document.body.appendChild(el);

    document.getElementById('profile-overlay-backdrop').addEventListener('click', closeProfileOverlay);
    document.getElementById('profile-overlay-close').addEventListener('click', closeProfileOverlay);
    // A downward swipe throws it back too, not only the cross.
    if (IstSheet.swipeDown) IstSheet.swipeDown(el, { onDismiss: closeProfileOverlay });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.classList.contains('open')) closeProfileOverlay();
    });
  }

  function openProfileOverlay(opts) {
    ensureProfileOverlay();
    _ov = Object.assign({ sozcuCount: 0, kefaletCount: 0, sponsoredList: [], kefilOfUser: null, page: currentPageSlug() }, opts);
    if (!PROFILE_SECTIONS[_ov.page]) _ov.page = currentPageSlug();
    if (_ov.avatarUrl === undefined) _ov.avatarUrl = _ov.profile?.avatar_url || null;
    if (_ov.avatarHair === undefined) _ov.avatarHair = _ov.profile?.avatar_hair || null;
    if (_ov.avatarHat === undefined) _ov.avatarHat = _ov.profile?.avatar_hat || null;
    if (_ov.avatarAccessory === undefined) _ov.avatarAccessory = _ov.profile?.avatar_accessory || null;
    if (_ov.avatarShirt === undefined) _ov.avatarShirt = _ov.profile?.avatar_shirt || null;
    // Always on the page everybody sees; everything else is a press away.
    _ov.face = 'account';
    renderOverlayBody();
    document.getElementById('profile-overlay-body').scrollTop = 0;
    IstSheet.open('profile-overlay');
  }

  function closeProfileOverlay() {
    IstSheet.close('profile-overlay');
  }

  function renderOverlayBody() {
    const body = document.getElementById('profile-overlay-body');
    if (!body || !_ov) return;
    renderBar(_ov);
    body.innerHTML = settingsPageHTML(_ov);
    wireSettingsEvents(_ov);
  }

  // ── The faces of your own sheet ──
  // Profil is your page as everybody sees it, with two buttons on the strip
  // over it: Kişiselleştir and Ayarlar. Everything past it is one step
  // further in, its name on that same strip and "Geri" where the buttons
  // stood. On Kişiselleştir the page is the same page with everything on it
  // pressable, and a press opens a face for that one thing alone. Nothing
  // unfolds in place, nothing is saved by hand.
  // The avatar can be reached from Profil too, and goes back to where it was
  // opened from.
  const faceUp = (state) => (state.face === 'avatar' && state.avatarFrom) || FACE_UP[state.face] || 'account';
  const FACE_UP = { customize: 'account', settings: 'account', avatar: 'customize', badges: 'customize', tags: 'customize', piece: 'customize' };

  function goFace(state, face) {
    const body = document.getElementById('profile-overlay-body');
    if (_ov !== state || !body) return;
    const from = state.face;
    state.scrolls = state.scrolls || {};
    state.scrolls[from] = body.scrollTop;
    const back = faceUp(state) === face;
    if (face === 'avatar') state.avatarFrom = from;
    state.face = face;
    if (face !== 'piece' && state.pieces) {
      // A question picked and nothing written for it is nothing to keep.
      const d = state.pieceDrafts.get('new');
      if (d && !d.a.trim()) state.pieceDrafts.delete('new');
      state.pieceOpen = state.pieceKind = null;
      state.pieceAsks = false;
    }
    renderOverlayBody();
    // Back is back to where they were standing.
    body.scrollTop = back ? state.scrolls[face] || 0 : 0;
    const page = body.querySelector('.po-page');
    if (page) page.classList.add(back ? 'po-from-l' : 'po-from-r');
  }

  // Kaydet. What is pressed on these faces is written as it is pressed; this
  // waits for those writes, writes what was only typed (a tag, an answer),
  // and leaves only when all of it is in. What failed is said on the face.
  const SAVE_FACES = ['customize', 'avatar', 'badges', 'tags'];
  function writing(state, p) {
    const all = state.writes || (state.writes = new Set());
    all.add(p);
    const done = () => all.delete(p);
    p.then(done, done);
    return p;
  }
  async function saveFace(state, btn) {
    const face = state.face;
    btn.disabled = true;
    const tag = document.getElementById('po-tag-in');
    if (tag && tag.value.trim()) {
      tag.form.requestSubmit();
      const left = document.getElementById('po-tag-in');
      if (left && left.value.trim()) { btn.disabled = false; return; }
    }
    const ok = (await Promise.allSettled(state.writes || [])).every(x => x.status === 'fulfilled' && x.value !== false)
      && (face !== 'customize' || await saveDrafts(state));
    btn.disabled = false;
    if (ok && _ov === state && state.face === face) goFace(state, faceUp(state));
  }

  function barTitle(state, en) {
    if (state.face === 'piece') return pieceTitle(state, en);
    if (state.face === 'customize') return state.I18N.t('profile.customize');
    if (state.face === 'settings') return state.I18N.t('profile.tab.ayarlar');
    return { avatar: 'Avatar', badges: en ? 'Badges' : 'Rozetler', tags: en ? 'Tags' : 'Etiketler' }[state.face] || '';
  }

  const barIcon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  function renderBar(state) {
    const bar = document.getElementById('po-bar');
    if (!bar) return;
    const show = sectionsFor(state.page), en = profileIsEn(state.I18N);
    document.getElementById('profile-overlay-sheet').dataset.face = state.face;
    bar.lang = en ? 'en' : 'tr';
    if (state.face === 'account') {
      bar.innerHTML = [['customize', 'profile.customize', show.settings, LINE_ICONS.write],
        ['settings', 'profile.tab.ayarlar', show.settings || show.account, '<path d="M3 7h9M18 7h3M3 17h3M12 17h9"/><circle cx="15" cy="7" r="2.6"/><circle cx="9" cy="17" r="2.6"/>']]
        .filter(x => x[2]).map(([face, label, , icon]) =>
          `<button type="button" class="po-bar-b" data-face="${face}">${barIcon(icon)}<span>${esc(state.I18N.t(label))}</span></button>`).join('');
    } else {
      const keep = SAVE_FACES.includes(state.face);
      bar.innerHTML = `<button type="button" class="po-bar-b ${keep ? 'po-bar-save' : 'po-bar-back'}" data-face-back>${barIcon(keep ? '<path d="M4 12.5l5.5 5.5L20 6.5"/>' : '<path d="M15 5l-7 7 7 7"/>')}<span>${keep ? (en ? 'Save' : 'Kaydet') : (en ? 'Back' : 'Geri')}</span></button>
        <h2 class="po-bar-t">${esc(barTitle(state, en))}</h2>`;
    }
    bar.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.face) goFace(state, b.dataset.face);
      else if (SAVE_FACES.includes(state.face)) saveFace(state, b);
      else if (!(state.face === 'piece' && pieceStepBack(state))) goFace(state, faceUp(state));
    };
  }

  // ── THE PETEK PAGE ──
  // Hane *is* the petek. The middle page is the shared grid itself —
  // there is no map on it any more and no button to open anything: you
  // arrive on the page and you are standing in the honeycomb, which is
  // what the middle page was always about (the self and the city, and
  // the city's other half — the map — is one swipe away on Kahvehane).
  //
  // So this mounts into a node the page owns rather than into an overlay.
  // Everything below (hiveHTML, renderHive, loadHive) only ever looks up
  // #po-hive-mount by id, so none of it cares what wraps it.
  //
  // It fetches the profile itself: the compact card doesn't mount on
  // desktop (see mount), so there is no fetched state to borrow there,
  // and the page has to draw either way.
  let _sharedState = null;
  let _hive = null; // { sb, I18N, user, profile, ..., hive, hiveOpen, hiveLoaded }
  let _hiveMountSeq = 0; // bumped by every mountHivePage; see there

  async function ensureProfileState(sb, I18N) {
    if (_state) return _state;
    if (_sharedState) return _sharedState;
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return null;
    _sharedState = await fetchProfileData(sb, I18N, session.user);
    return _sharedState;
  }

  // Called by anahane on every entry — including a virtual one, which
  // swaps #ist-content and takes the previous mount with it. The map is
  // re-fetched each time on purpose: somebody else's attachment may have
  // carried this whole petek somewhere since it was last drawn (see
  // hive_claim_slot in db/hive_slot_codes_v5.sql).
  async function mountHivePage(opts) {
    const sb = opts && opts.sb;
    const I18N = opts && opts.I18N;
    const mountId = (opts && opts.mountId) || 'hive-page';
    const host = document.getElementById(mountId);
    if (!sb || !host) return;
    // A fresh mount replaces every node this page had, so the previous
    // mount's observer is watching elements that are about to be
    // detached, and the cached probes were taken inside a page that no
    // longer exists.
    if (_hive && _hive.hiveBoxObserver) { _hive.hiveBoxObserver.disconnect(); _hive.hiveBoxObserver = null; }
    bustHiveMeasureCache();
    // Every mount supersedes the one before it: a swipe away and back
    // starts a second one while the first is still inside its await, and
    // the loser must not carry on drawing into the winner's page.
    const seq = ++_hiveMountSeq;
    host.innerHTML = `<div class="ist-hive-page" id="po-hive-page">${hiveMountHTML()}</div>`;
    // The reader arrives at the middle depth, so the classes that say so
    // are set now rather than after the await below. They live on <html>
    // and outlive this page (anahane.html's events column is hidden by
    // ist-hive-offmid): left over from the depth the reader was standing
    // at when they swiped away, they hide that column for the whole of
    // the round trip -- and for good if this mount takes an early return.
    paintHiveDepthClasses(true);
    const st = await ensureProfileState(sb, I18N);
    // The page can be swapped out from under the fetch (a swipe away
    // while it is in flight), and then there is nothing to draw into --
    // or a newer mount has already drawn into it, which is the same
    // thing seen from the other side.
    if (!st || seq !== _hiveMountSeq || !document.getElementById('po-hive-mount')) return;
    // The reader arrives at the middle depth every time, including after
    // a swipe away and back — the same rule the three carousel pages
    // follow (see "Always in the middle" in CLAUDE.md).
    _hive = Object.assign({}, st, {
      sb, I18N, hiveOpen: null, hiveLoaded: false, hiveSelected: null,
      hivePan: { x: 0, y: 0 },
      // ── The map this page was standing on last time ──
      // Every entry re-fetches it (somebody else's attachment may have
      // carried the whole petek somewhere), but the fetch takes a beat
      // and the grid is drawn before it lands. Drawn from nothing, that
      // first frame is the reader alone in six empty sides -- a shape
      // three times the size of the real one, since fitHive quite
      // correctly fills the window with what it was given -- and the
      // page visibly collapses into itself when the map arrives. So a
      // re-entry starts from what was on the screen when it left, and
      // the fetch only ever moves it.
      hive: _hiveMap,
    });
    // Arriving at the middle depth means arriving with nobody picked, so
    // the bar carries you again — a name left on it from the last time
    // this page was standing would be naming a hexagon that is no longer
    // even drawn.
    clearBarMember();
    _hive.hiveDisplayName = `${_hive.profile?.first_name || ''} ${_hive.profile?.last_name || ''}`.trim() || _hive.user.email;
    // The page carries the drawing and nothing else now: the block that
    // used to stand under it is the profile sheet's (see the ONE DEPTH
    // note), and the rail that said which of three depths you were at
    // has nothing left to count.
    const page = document.getElementById('po-hive-page');
    // A first load has no last time to start from: rather than draw the
    // wrong shape and correct it, the drawing is held back until the map
    // lands (a beat, and blank paper is not a lie). Cleared by loadHive
    // whatever the answer -- including no answer at all, since a member
    // standing alone on their own petek is a real state and must draw.
    const waiting = !(_hiveMap && _hiveMap.cells);
    if (waiting) page.classList.add('ist-hive-waiting');
    renderHive(_hive);
    // The petek arrives the same way every time the reader walks onto
    // Hane, not only the first time in a session: you first, then the
    // people touching you, then their names (see hiveRevealFirst). A
    // mount with a cached map draws it here; a mount with nothing to
    // start from has nothing to reveal yet and is revealed by loadHive
    // when the map lands.
    if (!waiting) hiveRevealFirst(_hive, page);
    wireHiveGestures(_hive);
    loadHive(_hive);
  }

  // Called by anahane.html's own unmount() when the router swaps this
  // page out. Two things have to be unwound, and both of them because
  // they live OUTSIDE the swapped content and would otherwise be the
  // last word on a page that is no longer there:
  //
  //  - the depth classes on <html>, which quiet the events column at
  //    every depth but the middle one. Left behind at level 0 or 2 they
  //    hide that column on the way back in, before the next mount has
  //    reached its own applyHiveLevel -- and for good if that mount
  //    takes an early return.
  //  - _hive itself, which is what every in-flight fetch checks itself
  //    against before drawing.
  // Thrown by the page (project.html's logo).
  //
  // ── NOTHING ALREADY ON SCREEN MOVES ──
  // Opening does not zoom: the scale and the reader's own place on the
  // SCREEN are pinned (_hiveAnchor) for as long as the whole shape is up,
  // so the window growing round the drawing moves none of it, and what
  // changes is only that the cells further out come into being -- ring by
  // ring outward, a chain reaction off the petek that was already there
  // (the delays are the stylesheet's, keyed on --ring). Closing plays the
  // same chain inward and returns how long it takes, so the page can
  // shrink the window back only once the field has gone (releaseHiveAnchor).
  let _hiveAnchor = null;
  let _hiveOutTimer = 0;
  const HIVE_WHOLE_OUT_MS = 620;   // the inward wave: see .ist-hive-whole-out

  function hiveAnchorNow(state) {
    const me = document.querySelector('#po-hive-plane .ist-hive-me');
    if (!me || !state || !state.hiveFit) return null;
    const r = me.getBoundingClientRect();
    if (!r.width) return null;
    // The cell's own box, not its pressed transform: the press scales
    // about its centre, so the centre is the same either way.
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, scale: state.hiveFit.scale };
  }

  function setHiveWhole(on) {
    on = !!on;
    if (on === _hiveWhole) return 0;
    const page = document.getElementById('po-hive-page');
    clearTimeout(_hiveOutTimer);
    if (page) page.classList.remove('ist-hive-whole-out');
    if (on) {
      // Pinned while the window is still its resting size -- the one
      // moment the reader's place on the screen is the place to keep.
      if (!_hiveAnchor && _hive) _hiveAnchor = hiveAnchorNow(_hive);
      if (_hive) _hive.hivePan = { x: 0, y: 0 };
    } else {
      // A whole shape the reader dragged around comes back to rest by
      // GLIDING home, not in one frame: the closing fit is anchored, and an
      // anchored fit is placed outright -- which snapped a panned drawing
      // straight back to the middle on the first frame of the way out.
      // The window does not change on this frame (it shrinks only once the
      // field has gone), so the plane's own transition can carry it.
      if (_hive && _hive.hivePan && (_hive.hivePan.x || _hive.hivePan.y)) {
        _hive.hivePan = { x: 0, y: 0 };
        _hive.hiveFitGlide = true;
      }
    }
    if (!on && page) {
      page.classList.add('ist-hive-whole-out');
      _hiveOutTimer = setTimeout(() => page.classList.remove('ist-hive-whole-out'), HIVE_WHOLE_OUT_MS + 60);
    }
    _hiveWhole = on;
    if (on) startHiveChain(); else stopHiveChain();
    if (!_hive) { if (!on) _hiveAnchor = null; return on ? 0 : HIVE_WHOLE_OUT_MS; }
    applyHiveLevel(_hive);
    if (document.getElementById('po-hive-view')) fitHive(_hive);
    return on ? 0 : HIVE_WHOLE_OUT_MS;
  }

  // A drawing dragged up or down glides back to the reader's own line. One
  // dragged sideways stays where it was put.
  function centerHive() {
    if (!_hive || !_hive.hivePan || !_hive.hivePan.y) return;
    _hive.hivePan = { x: _hive.hivePan.x, y: 0 };
    _hive.hiveFitGlide = true;
    refitHive();
  }

  // Re-fit against whatever size the window is NOW -- the page calls this
  // in the same frame it changes the window, so the anchored drawing never
  // paints a frame in the old place.
  function refitHive() {
    if (_hive && document.getElementById('po-hive-view')) fitHive(_hive);
  }

  // The page has put the window back: unpin, and fit the ordinary way.
  // The drawing is where an ordinary fit puts it already (it never moved),
  // so this is a no-op on screen.
  function releaseHiveAnchor() {
    if (_hiveWhole) return;
    _hiveAnchor = null;
    // Placed, not animated, for the same reason an anchored fit is: the
    // window has just changed under it in this same frame, and animating
    // the transform from the anchored value would swing the drawing away
    // and back.
    if (_hive) _hive.hiveFitPlace = true;
    refitHive();
  }

  function unmountHivePage() {
    closeHiveCall();
    if (_hive && _hive.hiveBoxObserver) { _hive.hiveBoxObserver.disconnect(); _hive.hiveBoxObserver = null; }
    _hive = null;
    paintHiveDepthClasses(false);
  }

  // The window onto the grid is the page now, so it changes size with the
  // window — a phone rotating, a desktop window dragged narrower. The
  // drawing is re-fitted into it rather than left at the scale it was
  // measured for (see fitHive).
  window.addEventListener('resize', () => {
    // The two cached probes are functions of the viewport, so this is the
    // one thing that can invalidate them (see bustHiveMeasureCache).
    bustHiveMeasureCache();
    if (_hive && document.getElementById('po-hive-view')) fitHive(_hive);
  });

  // ══════════════════════════════════════════════════════════════
  // ANOTHER MEMBER'S PROFILE
  //
  // The read-only profile: the head, the band and the line. Opens from any .author-link / .kefil-link anywhere on
  // the site — a comment byline, a scoreboard row, the kefil line inside
  // this very sheet (which is how the chain is walked: clicking a kefil
  // re-fills the same sheet rather than stacking a second one).
  //
  // One implementation for the whole site. Every page called
  // IstProfileCard.initMemberSheet({ sb, I18N }) once; it used to be a
  // centred modal copy-pasted into five pages, each with its own CSS.
  // ══════════════════════════════════════════════════════════════
  // ── THE LINE ──
  // An ink head with the member on it (their name, then their district
  // under it), a red band with what they have scored, and under it a red
  // rail with what the member PUT there, in the order they put it
  // (profilePieces): an answer to a question, an evening they put on, a
  // place they finished in, the last day they played. Nothing stands on
  // it by itself. The rail is only drawn: the words never talk about
  // lines or stops. One implementation for your own sheet and anybody
  // else's.
  //
  // Which evenings a member GOES to is not said anywhere on a profile: the
  // ones they put on are offered to them, and only those.

  // Everything the line asks the database for, in one promise. Each part
  // fails on its own (null = could not look, which prints nothing).
  async function fetchLineData(sb, userId, wantDay) {
    // The band's points read the whole board's history, the slowest thing on
    // the sheet: asked for now (scoreboard.js keeps the answer), so fillBand
    // does not start it only once the line has landed.
    if (window.IstScoreboard && IstScoreboard.memberRecord) IstScoreboard.memberRecord(sb, userId).catch(() => {});
    const [day, sozcu] = await Promise.all([
      wantDay ? fetchLastDay(sb, userId).catch(() => null) : null,
      sb.from('sozcel_sozcul_assignments').select('*', { count: 'exact', head: true })
        .eq('user_id', userId).lte('game_date', IstDate.iso())
        .then(r => (r.error ? 0 : r.count || 0), () => 0),
    ]);
    return { day, sozcu };
  }

  // The last day this member finished a game on: { iso, games } with each
  // game's row and what the board gave it, or { iso: null } for somebody
  // who has never played. The points are the board's own (first-solver
  // bonuses included), so a day here adds up to that day on the week's
  // board; without scoreboard.js no points are printed.
  async function fetchLastDay(sb, userId) {
    const { data, error } = await sb.from('game_results')
      .select('game, date, won, attempts, guesses, created_at')
      .eq('user_id', userId).gte('attempts', 1)
      .order('created_at', { ascending: false }).limit(16);
    if (error) throw error;
    const today = IstDate.iso();
    // game_results.date is unpadded text ("2026-12-3"); older rows are not.
    const isoOf = (d) => {
      const x = IstDate.parseYMD(d);
      return x ? `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` : '';
    };
    const rows = (data || []).filter(r => GAME_LABELS[r.game])
      .map(r => Object.assign({}, r, { iso: isoOf(r.date) }))
      .filter(r => r.iso && r.iso <= today);
    if (!rows.length) return { iso: null, games: [] };
    const iso = rows.reduce((m, r) => (r.iso > m ? r.iso : m), '');
    const byGame = new Map();
    rows.forEach(r => { if (r.iso === iso && !byGame.has(r.game)) byGame.set(r.game, r); });
    const games = Object.keys(GAME_LABELS).filter(g => byGame.has(g)).map(g => byGame.get(g));
    await Promise.all(games.map(async (r) => {
      if (!window.IstScoreboard) return;
      const t = await IstScoreboard.totals(sb, [iso], { game: r.game });
      const mine = t.scores && t.scores.get(userId);
      if (mine) r.pts = mine.score;
    }));
    return { iso, games };
  }

  // "Bugün" / "Dün" / "19 Aralık", off an İstanbul day.
  function lineDayText(iso, en) {
    if (iso === IstDate.iso(0)) return en ? 'Today' : 'Bugün';
    if (iso === IstDate.iso(-1)) return en ? 'Yesterday' : 'Dün';
    return new Date(iso + 'T12:00:00Z').toLocaleDateString(en ? 'en-US' : 'tr-TR',
      { day: 'numeric', month: 'long', timeZone: 'UTC' });
  }

  // One stop: a hexagon on the rail, and what stands beside it.
  // `on` (an İstanbul day) is the day it belongs to (the month's, project.html).
  // What a stop is, drawn in its hexagon. 24x24, line work, one idea each:
  // the games, an evening they put on (a calendar leaf), a week or a month
  // won (a cup, a crown), second to fifth (a medal), a year as a member (a
  // cake), an answer (a speech bubble), and a place with nothing in it yet.
  const LINE_ICONS = {
    games: '<path d="M7 7h10a5 5 0 0 1 5 5.5c0 3-1 5.5-3 5.5-1.8 0-2.5-3-4-3H9c-1.5 0-2.2 3-4 3-2 0-3-2.5-3-5.5A5 5 0 0 1 7 7z"/><path d="M8 9.5v3.6M6.2 11.3h3.6M15.8 11.3h.01"/>',
    event: '<path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7"/>',
    week: '<path d="M7.5 4h9v6a4.5 4.5 0 0 1-9 0zM7.5 6H4c0 3.5 1.2 5 3.8 5M16.5 6H20c0 3.5-1.2 5-3.8 5M12 14.5V19M8 20h8"/>',
    month: '<path d="M4 18V7.5l4.5 4L12 5l3.5 6.5 4.5-4V18z"/>',
    medal: '<path d="M7.5 3l3 6M16.5 3l-3 6M12 20.5a5.7 5.7 0 1 0 0-11.4 5.7 5.7 0 0 0 0 11.4z"/>',
    year: '<path d="M4 20v-8h16v8zM4 15.5c2.7 2 5.3 2 8 0 2.7 2 5.3 2 8 0M12 12V8M12 4.5h.01"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    // An answer; and the stops of the note and plan forms (project.html).
    say: '<path d="M4 5h16v11h-8l-4.5 4v-4H4z"/>',
    write: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/>',
    place: '<path d="M12 21c-4.5-5-6.5-8-6.5-11a6.5 6.5 0 0 1 13 0c0 3-2 6-6.5 11zM12 10.2h.01"/>',
    clock: '<path d="M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 7.5V12l3 2"/>',
    see: '<path d="M2.5 12C5 8 8.5 6 12 6s7 2 9.5 6c-2.5 4-6 6-9.5 6s-7-2-9.5-6zM12 12h.01"/>'
  };
  function lineNodeHTML(icon) {
    return `<svg class="po-node" viewBox="${HIVE_FLAT_VB}" aria-hidden="true"><path class="po-node-hex" d="${HIVE_FLAT_PATH}"/><svg class="po-node-i" x="165" y="242.5" width="670" height="670" viewBox="0 0 24 24">${LINE_ICONS[icon]}</svg></svg>`;
  }
  // A day as its hexagon: the day's number where a stop's icon stands (the
  // agenda and the month, project.html).
  function dayHexHTML(n) {
    return `<svg class="po-node po-node-day" viewBox="${HIVE_FLAT_VB}" aria-hidden="true"><path class="po-node-hex" d="${HIVE_FLAT_PATH}"/><text class="po-node-n" x="500" y="577.5" dy="0.36em" text-anchor="middle">${Number(n)}</text></svg>`;
  }
  function stopHTML(icon, body, cls, on) {
    return `
          <li class="po-stop${cls ? ' ' + cls : ''}"${on ? ` data-on="${on}"` : ''}>
            ${typeof icon === 'number' ? dayHexHTML(icon) : lineNodeHTML(icon)}
            ${body}
          </li>`;
  }
  // What a piece says stands on a tint of its own, like the games' boards.
  const tileHTML = (inner) => `<div class="po-tile">${inner}</div>`;
  function stopWordsHTML(label, title, sub, lang) {
    return `
            <div class="ui-label">${esc(label)}</div>
            <div class="po-stop-t"${lang ? ` lang="${lang}"` : ''}>${title}</div>
            ${sub ? `<div class="ui-sub">${sub}</div>` : ''}`;
  }

  // One game of that day: the score, and the board as its colours only --
  // never a letter: Sözcel's and Tümcel's guesses, Güncel's four squares.
  // Çengel says how it went.
  function lineGameHTML(r, en) {
    const cls = { correct: 'c', present: 'p', ...CAT_CLASS };
    const gridOf = (rows, sq) => `<div class="po-gg${sq ? ' po-gg-sq' : ''}" aria-hidden="true">${rows.map(row =>
      `<span>${(Array.isArray(row) ? row : []).map(x => `<i class="${cls[x] || 'a'}"></i>`).join('')}</span>`).join('')}</div>`;
    const a = Number(r.attempts) || 0;
    let score = r.won ? '✓' : '✗', grid = '';
    if (r.game === 'sozcel') {
      score = `${r.won ? a : 'X'}/6`;
      if (Array.isArray(r.guesses) && r.guesses.length) grid = gridOf(r.guesses);
    } else if (r.game === 'guncel') {
      const g = hiveGuncelRows(r);
      if (g) {
        score = `${guncelFound(r)}/4`;
        grid = gridOf(g, true);
      }
    } else if (r.game === 'ikilem') {
      score = `${a % 10}/${Math.floor(a / 10)}`;
    } else if (r.game === 'tumcel' && Array.isArray(r.guesses)) {
      score = `${tumcelFound(r)}/4`;
      grid = gridOf(r.guesses);
    } else if (r.game === 'tumcel' && r.won && a < 4) {
      score = `✓ ${4 - a}✗`;
    }
    const pts = r.pts == null ? '' : `<div class="po-game-p">${r.pts} ${en ? 'pts' : 'puan'}</div>`;
    return `
              <div class="po-game">
                <div class="po-game-n" lang="tr">${esc(GAME_LABELS[r.game])}</div>
                <div class="po-game-b"><div><div class="po-game-s">${score}</div>${pts}</div>${grid}</div>
              </div>`;
  }

  function lineDayStopHTML(day, en) {
    if (!day || !day.iso) return '';
    const pts = day.games.every(g => g.pts != null) ? day.games.reduce((n, g) => n + g.pts, 0) : null;
    return stopHTML('games', `
            <div class="ui-label po-stop-h"><span>${esc(lineDayText(day.iso, en))}</span>${pts == null ? '' : `<span class="po-stop-p">${pts} ${en ? 'points' : 'puan'}</span>`}</div>
            <div class="po-games">${day.games.map(g => lineGameHTML(g, en)).join('')}</div>`);
  }

  // ── Milestones ──
  // What a member may put on their page once it has happened: where they
  // finished in a week or a month (IstScoreboard.memberRecord: the city's
  // first five, or first in their own district) and the last year they
  // completed as a member. Each says how long ago it was, so the same stop
  // reads "Geçen hafta" now and "3 ay önce" three months on. `key` is what
  // is stored; a key the board does not bear out prints nothing.
  function milestonesOf(rec, profile) {
    const out = [];
    const day = (ms) => new Date(ms).toISOString().slice(0, 10);
    ((rec && rec.weeks) || []).forEach(w => {
      const from = Date.parse(w.key + 'T00:00:00Z');
      out.push({ kind: 'week', key: 'week:' + w.key, from: w.key, on: day(from + 6 * 864e5), place: w.place, nb: w.nb });
    });
    ((rec && rec.months) || []).forEach(m => {
      const [y, n] = m.key.split('-').map(Number);
      out.push({ kind: 'month', key: 'month:' + m.key, on: day(Date.UTC(y, n, 0)), place: m.place, nb: m.nb });
    });
    const at = new Date((profile && profile.joined_at) || NaN);
    if (!isNaN(at)) {
      const j = IstDate.parts(at), today = IstDate.iso();
      for (let n = IstDate.parts().year - j.year; n >= 1; n--) {
        const last = new Date(Date.UTC(j.year + n, j.month, 0)).getUTCDate();
        const on = day(Date.UTC(j.year + n, j.month - 1, Math.min(j.day, last)));
        if (on <= today) { out.push({ kind: 'year', key: 'year', years: n, on }); break; }
      }
    }
    return out.sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0));
  }
  // Counted the way it is said: a week in weeks, a month in months, and
  // anything older in whole months, then years.
  function milestoneAgo(m, en) {
    const say = (n, last, tr, one) => n === 1 ? last : en ? `${n} ${one}s ago` : `${n} ${tr} önce`;
    const t = IstDate.parts(), today = Date.UTC(t.year, t.month - 1, t.day);
    const [y, mo, d] = m.on.split('-').map(Number);
    if (m.kind === 'month') {
      const n = (t.year - y) * 12 + (t.month - mo);
      if (n < 12) return say(n, en ? 'Last month' : 'Geçen ay', 'ay', 'month');
    }
    // Weeks are the calendar's (Monday), for a day as for a won week, so the
    // labels down the line never run backwards.
    const monday = (ms) => ms - (new Date(ms).getUTCDay() + 6) % 7 * 864e5;
    const weeks = Math.round((monday(today) - monday(Date.UTC(y, mo - 1, d))) / (7 * 864e5));
    const inWeeks = () => say(weeks, en ? 'Last week' : 'Geçen hafta', 'hafta', 'week');
    if (m.kind === 'week' && weeks <= 4) return inWeeks();
    const days = Math.round((today - Date.UTC(y, mo - 1, d)) / 864e5);
    if (days === 0) return en ? 'Today' : 'Bugün';
    if (days === 1) return en ? 'Yesterday' : 'Dün';
    if (days < 7) return en ? `${days} days ago` : `${days} gün önce`;
    const months = (t.year - y) * 12 + (t.month - mo) - (t.day < d ? 1 : 0);
    if (months < 1) return inWeeks();
    if (months < 12) return en ? `${months} month${months === 1 ? '' : 's'} ago` : `${months} ay önce`;
    const years = Math.floor(months / 12);
    return en ? `${years} year${years === 1 ? '' : 's'} ago` : `${years} yıl önce`;
  }
  function milestoneWords(m, en) {
    const fmt = (iso, o) => new Date(iso + 'T12:00:00Z').toLocaleDateString(en ? 'en-GB' : 'tr-TR', Object.assign({ timeZone: 'UTC' }, o));
    const dm = { day: 'numeric', month: 'long' };
    let title, sub;
    // "İstanbul ikincisi oldu", or the district they came first in.
    const where = m.nb ? (NB_NAMES[m.nb] || m.nb) : 'İstanbul';
    const nth = m.place && (en ? ['first', 'second', 'third', 'fourth', 'fifth']
      : ['birincisi', 'ikincisi', 'üçüncüsü', 'dördüncüsü', 'beşincisi'])[m.place - 1];
    if (m.kind === 'week') {
      title = en ? `Came ${nth} in ${where}` : `${where} ${nth} oldu`;
      const one = m.from.slice(0, 7) === m.on.slice(0, 7);
      sub = `${one ? Number(m.from.slice(8)) : fmt(m.from, dm)}${one ? '–' : ' – '}${fmt(m.on, dm)}`;
    } else if (m.kind === 'month') {
      title = en ? `Came ${nth} in ${where} for the month` : `Ayın ${where} ${nth} oldu`;
      sub = fmt(m.on, { month: 'long', year: 'numeric' });
    } else {
      title = en ? `${m.years} year${m.years === 1 ? '' : 's'} an Istanbulite` : `Üyelikte ${m.years}. yılını doldurdu`;
      sub = fmt(m.on, Object.assign({ year: 'numeric' }, dm));
    }
    return { icon: m.place > 1 ? 'medal' : m.kind, label: milestoneAgo(m, en), title: esc(title), sub: esc(sub) };
  }

  // One piece of a member's page as a stop on the rail. One that cannot be
  // shown (an evening taken back or out of this reader's reach) prints
  // nothing. A place they finished in waits for the board (fillWon), the
  // slowest thing on the sheet.
  function pieceStopHTML(p, { events, day, en }) {
    if (p.t === 'prompt') {
      const q = profilePromptById(p.q);
      return stopHTML('say', `<div class="po-tile po-ask"><div class="po-prompt-q">${esc(en ? q.en : q.tr)}</div><p class="po-prompt-a" lang="${tagLang(p.a)}">${esc(p.a)}</p></div>`, 'po-stop-ask');
    }
    if (p.t === 'games') return lineDayStopHTML(day, en);
    if (p.t === 'won') return `<li class="po-stop po-stop-won" data-won="${esc(p.k)}">${lineNodeHTML('medal')}<div class="po-stop-t">…</div></li>`;
    const e = (events || []).find(x => x.id === p.id);
    return e ? eventStopHTML(e, en) : '';
  }
  function fillWon(root, rec, profile, en) {
    const wait = root.querySelectorAll('.po-line [data-won]');
    if (!wait.length) return;
    const all = milestonesOf(rec, profile);
    wait.forEach(li => {
      const m = all.find(x => x.key === li.dataset.won);
      if (!m) { li.remove(); return; }
      const w = milestoneWords(m, en);
      li.outerHTML = stopHTML(w.icon, tileHTML(stopWordsHTML(w.label, w.title, w.sub)), 'po-stop-won');
    });
  }

  // ── The band ──
  // Every point they have ever scored, how many weeks they finished first
  // on the city's board (IstScoreboard.history -- the board's own model)
  // and how many days they were the Sözcü. A zero is not printed, and a
  // member with none of the three (or a board that could not be read) has
  // no band. Drawn with three dots first and
  // filled when the history lands; a page without scoreboard.js prints the
  // Sözcü count alone.
  function bandHTML(uid) {
    return `<div class="po-band" data-uid="${esc(uid)}"><div class="po-in"><span>…</span></div></div>`;
  }
  // The places they finished in come out of the same answer (fillWon).
  async function fillBand(sb, uid, I18N, root, sozcu, profile) {
    const find = () => root && root.querySelector('.po-band');
    if (!find()) return;
    const rec = (window.IstScoreboard && IstScoreboard.memberRecord)
      ? await IstScoreboard.memberRecord(sb, uid).catch(() => null) : null;
    const band = find();
    if (!band || band.getAttribute('data-uid') !== uid) return;
    const en = profileIsEn(I18N);
    fillWon(root, rec, profile, en);
    const n = (v) => v.toLocaleString(en ? 'en-US' : 'tr-TR');
    const out = [];
    if (rec && rec.points) out.push([rec.points, en ? 'POINTS' : 'PUAN']);
    if (rec && rec.weeksWon) out.push([rec.weeksWon, en ? (rec.weeksWon === 1 ? 'WEEK WON' : 'WEEKS WON') : 'HAFTA BİRİNCİLİĞİ']);
    if (sozcu) out.push([sozcu, en ? (sozcu === 1 ? 'TIME SÖZCÜ' : 'TIMES SÖZCÜ') : 'KEZ SÖZCÜ']);
    if (!out.length) { band.remove(); return; }
    band.firstElementChild.innerHTML = out.map(([v, w]) => `<span><b>${n(v)}</b> ${esc(w)}</span>`).join('');
  }

  let _member = null;          // { sb, I18N } — set by initMemberSheet
  let _memberDelegated = false;
  let _memberSeq = 0;

  function ensureMemberSheet() {
    if (document.getElementById('member-sheet')) return;
    const el = document.createElement('div');
    el.className = 'ist-sheet-overlay ist-sheet-under-bars ist-sheet-dim';
    el.id = 'member-sheet';
    // Created up front and left in the DOM for the rest of the session:
    // a virtual navigation (see router.js) disables the page's own
    // stylesheet, so an element relying on a page class alone would end
    // up unstyled. The `hidden` attribute's display:none comes from the
    // browser's own stylesheet, so it stays correct regardless.
    el.hidden = true;
    el.innerHTML = `
      <div class="ist-sheet-backdrop" id="member-sheet-backdrop"></div>
      <div class="ist-sheet ist-sheet-head po-sheet" id="member-sheet-sheet" role="dialog" aria-modal="true">
        <button type="button" class="ist-sheet-close" id="member-sheet-close" aria-label="Kapat" title="Kapat"><img class="close-icon" src="assets/cross.png" alt=""></button>
        <div class="ist-sheet-body ist-member-body" id="member-sheet-body"></div>
      </div>
    `;
    document.body.appendChild(el);

    document.getElementById('member-sheet-backdrop').addEventListener('click', closeMemberSheet);
    document.getElementById('member-sheet-close').addEventListener('click', closeMemberSheet);
    if (IstSheet.swipeDown) IstSheet.swipeDown(el, { onDismiss: closeMemberSheet });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.classList.contains('open')) closeMemberSheet();
    });
  }

  function closeMemberSheet() {
    IstSheet.close('member-sheet');
  }

  // Everything under the band that other people see. One implementation:
  // another member's sheet and your own Profil face print the same thing,
  // which is the whole point of that face.
  function publicBodyHTML({ line, profile, kefil, events, I18N }) {
    const en = profileIsEn(I18N);
    const stops = profilePieces(profile).map(p => pieceStopHTML(p, { events, day: line.day, en })).join('');
    return `
          ${stops ? `<ol class="po-line">${stops}</ol>` : ''}
          ${kefil ? `<p class="po-kefil"><span class="ui-label ui-quiet">${esc(I18N.t('profile.kefil'))}</span> ${kefil}</p>` : ''}`;
  }

  async function openMemberSheet(userId) {
    if (!_member || !userId) return;
    const { sb, I18N } = _member;
    ensureMemberSheet();
    const body = document.getElementById('member-sheet-body');
    body.scrollTop = 0;
    IstSheet.open('member-sheet');
    body.innerHTML = '<div class="ist-member-loading">Yükleniyor…</div>';

    // Which opening this is: a kefil link pressed while the last member is
    // still on their way must not be overwritten when they land.
    const seq = ++_memberSeq;
    // What they put on their page says what else has to be asked for. Asked
    // on its own, so a database without db/profile_items.sql (or without
    // db/profile_prompts.sql) still opens the sheet.
    const extra = (cols) => sb.from('profiles').select(cols).eq('id', userId).maybeSingle();
    const page = (async () => {
      let r = await extra('profile_tags, profile_prompts, profile_items');
      if (r.error) r = await extra('profile_tags, profile_prompts');
      const extras = r.error ? null : r.data;
      const has = (t) => profilePieces(extras).some(p => p.t === t);
      const [line, events] = await Promise.all([
        fetchLineData(sb, userId, has('games')),
        has('event') ? memberKefilEvents(sb, userId) : null,
      ]);
      return { extras, line, events };
    })();
    const [{ data, error }, { extras, line, events: memberEvents }] = await Promise.all([
      sb.from('profiles')
        .select('id, first_name, last_name, neighborhood, avatar_url, avatar_hair, avatar_hat, avatar_accessory, avatar_shirt, cover_badges, joined_at, referred_by')
        .eq('id', userId)
        .maybeSingle(),
      page,
    ]);
    if (seq !== _memberSeq) return;
    if (error || !data) {
      body.innerHTML = '<div class="ist-member-error">Profil yüklenemedi.</div>';
      return;
    }

    let kefilName = null, kefilId = null;
    if (data.referred_by) {
      const { data: kp } = await sb
        .from('profiles')
        .select('id, first_name, last_name')
        .eq('id', data.referred_by)
        .maybeSingle();
      if (kp) {
        kefilName = capitalizeName(`${kp.first_name || ''} ${kp.last_name || ''}`.trim()) || 'İsimsiz Üye';
        kefilId = kp.id;
      }
      if (seq !== _memberSeq) return;
    }

    const fullName = capitalizeName(`${data.first_name || ''} ${data.last_name || ''}`.trim()) || 'İsimsiz Üye';
    const nb = data.neighborhood ? (NB_NAMES[data.neighborhood] || data.neighborhood) : '—';
    const en = profileIsEn(I18N);
    if (extras) Object.assign(data, extras);
    // The kefil's name is how the chain is walked: pressing it re-fills
    // this same sheet.
    const kefil = kefilName
      ? `<button type="button" class="kefil-link" data-user-id="${esc(kefilId)}">${esc(kefilName.toLocaleUpperCase('tr-TR'))}</button>` : '';
    body.innerHTML = `
      <div class="po-page" lang="${en ? 'en' : 'tr'}">
        ${headHTML({ profile: data, avatarUrl: data.avatar_url, avatarHair: data.avatar_hair, avatarHat: data.avatar_hat, avatarAccessory: data.avatar_accessory, avatarShirt: data.avatar_shirt, displayName: fullName, place: nb, since: data.joined_at, I18N, badges: 'show' })}
        ${bandHTML(userId)}
        <div class="po">
          ${profileTagsHTML(data)}
          ${publicBodyHTML({ line, profile: data, kefil, events: memberEvents, I18N })}
        </div>
      </div>
    `;
    fillBand(sb, userId, I18N, body, line.sozcu, data);
    mountMemberFlag(sb, I18N, userId, body.querySelector('.po'));
  }

  // ── Şikayet et · Engelle, at the foot of another member's profile ──
  // (db/member_reports.sql). They used to stand under every friend's plan
  // on the map's card; the card is for answering, the profile is where a
  // member is looked at. Never on your own sheet. Each asks once.
  async function mountMemberFlag(sb, I18N, userId, po) {
    if (!po) return;
    let me = null;
    try { const { data } = await sb.auth.getSession(); me = data && data.session && data.session.user && data.session.user.id; } catch (_) {}
    if (!me || me === userId || !document.body.contains(po)) return;
    let blocked = false;
    try {
      const { data } = await sb.from('member_blocks').select('blocked').eq('blocker', me).eq('blocked', userId).maybeSingle();
      blocked = !!data;
    } catch (_) {}
    if (!document.body.contains(po)) return;
    const sec = document.createElement('section');
    sec.className = 'po-sec po-flag';
    po.appendChild(sec);
    const st = { ask: null, done: null, blocked, busy: false };
    const t = (k) => I18N.t(k);
    const paint = () => {
      if (st.done) { sec.innerHTML = '<p class="ui-note">' + esc(st.done) + '</p>'; return; }
      if (st.blocked) {
        sec.innerHTML = '<p class="ui-note">' + esc(t('member.blocked')) + '</p>' +
          '<button type="button" class="ui-link" data-mf="unblock">' + esc(t('member.unblock')) + '</button>';
      } else if (st.ask) {
        const block = st.ask === 'block';
        sec.innerHTML = '<p class="ui-note">' + esc(t(block ? 'plan.block.sure' : 'member.report.sure')) + '</p>' +
          '<div class="po-flag-btns">' +
            '<button type="button" class="ui-btn ui-small ui-danger" data-mf="send">' + esc(t(block ? 'plan.block' : 'plan.report')) + '</button>' +
            '<button type="button" class="ui-btn ui-small ui-ghost" data-mf="cancel">' + esc(t('plan.flag.cancel')) + '</button>' +
          '</div>';
      } else {
        sec.innerHTML = '<div class="po-flag-links">' +
          '<button type="button" class="ui-link" data-mf="report">' + esc(t('plan.report')) + '</button>' +
          '<span aria-hidden="true">·</span>' +
          '<button type="button" class="ui-link" data-mf="block">' + esc(t('plan.block')) + '</button>' +
        '</div>';
      }
    };
    sec.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-mf]');
      if (!b || st.busy) return;
      const what = b.dataset.mf;
      if (what === 'report' || what === 'block') { st.ask = what; paint(); return; }
      if (what === 'cancel') { st.ask = null; paint(); return; }
      st.busy = true;
      sec.querySelectorAll('button').forEach(x => { x.disabled = true; });
      try {
        if (what === 'unblock') {
          const { error } = await sb.rpc('unblock_member', { p_member: userId });
          if (error) throw error;
          st.blocked = false;
          st.done = t('member.unblocked');
          document.dispatchEvent(new CustomEvent('ist-member-blocked', { detail: { id: userId, unblocked: true } }));
        } else if (what === 'send') {
          const block = st.ask === 'block';
          const { error } = await sb.rpc('report_member', { p_member: userId, p_block: block });
          if (error) throw error;
          st.ask = null;
          if (block) {
            st.blocked = true;
            document.dispatchEvent(new CustomEvent('ist-member-blocked', { detail: { id: userId } }));
          } else {
            st.done = t('plan.flag.thanks');
          }
        }
      } catch (err) {
        console.error('[üye şikayet]', err);
        alert(err && err.code === 'PGRST202' ? t('member.flag.missing') : t('plan.flag.err'));
      }
      st.busy = false;
      paint();
    });
    paint();
  }

  // Every evening a member has put on: the city evenings the admin made
  // them kefil of, and their own plans. What is still ahead (or running)
  // first, soonest first, then what is over, newest first. Asked through
  // the reader's own session, so RLS (event_readable) decides what comes
  // back -- a plan that does not reach the reader is simply not in the
  // answer. A city evening is shown only once it is in a baskı that is
  // already out (edition_date at or before today): written is not published.
  // null: could not look.
  async function memberKefilEvents(sb, userId) {
    const today = IstDate.iso(0);
    const ask = (filter) => sb.from('events').select('*')
      .or(filter)
      .order('event_date', { ascending: false })
      .limit(200);
    try {
      let { data, error } = await ask(`kefil_id.eq.${userId},created_by.eq.${userId}`);
      // A database without the plans migration has no created_by.
      if (error) ({ data, error } = await ask(`kefil_id.eq.${userId}`));
      if (error) return null;
      const all = (data || []).filter(e => e.event_date && (e.audience === 'petek'
        ? e.created_by === userId
        : (e.kefil_id === userId && e.edition_date && e.edition_date <= today)));
      // The day an evening is over on is its LAST one (events.end_date).
      const over = (e) => eventDayIso(e.end_date || e.event_date) < today;
      return all.filter(e => !over(e)).reverse()
        .concat(all.filter(over).map(e => Object.assign({}, e, { past: true })));
    } catch (_) { return null; }
  }
  function eventDayIso(at) {
    const p = IstDate.parts(new Date(at));
    return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
  }

  // An evening they put on. One ahead is a button that opens its card on
  // the map; one that is over has no card there and says how long ago it
  // was, the way a milestone does.
  function eventWords(e, en) {
    const p = IstDate.parts(new Date(e.event_date)), key = eventDayIso(e.event_date);
    const say = (o) => new Date(key + 'T12:00:00Z').toLocaleDateString(en ? 'en-GB' : 'tr-TR', Object.assign({ timeZone: 'UTC', day: 'numeric', month: 'long' }, o));
    const title = esc((en && e.title_en) || e.title || '');
    const nb = `<span lang="tr">${esc((e.neighborhood ? (NB_NAMES[e.neighborhood] || e.neighborhood) : 'İstanbul').toLocaleUpperCase('tr-TR'))}</span>`;
    // A plan of their own says nothing more; a city evening, that they vouched for it.
    const who = e.audience === 'petek' ? '' : (en ? ' · sponsored it' : ' · etkinlik kefili');
    if (e.past) {
      const day = say(p.year === IstDate.parts().year ? {} : { year: 'numeric' });
      return { label: milestoneAgo({ on: eventDayIso(e.end_date || e.event_date) }, en), title, sub: `${esc(day)} · ${nb}${who}` };
    }
    const day = key === IstDate.iso(0) ? (en ? 'Today' : 'Bugün')
      : key === IstDate.iso(1) ? (en ? 'Tomorrow' : 'Yarın') : say({ weekday: 'long' });
    return { label: `${day} · ${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`, title, sub: `${nb}${who}` };
  }
  function eventStopHTML(e, en) {
    const w = eventWords(e, en);
    if (e.past) return stopHTML('event', tileHTML(stopWordsHTML(w.label, w.title, w.sub)), 'po-stop-ev');
    return stopHTML('event', `<button type="button" class="po-tile po-ev" data-ev-id="${esc(e.id)}">${
      stopWordsHTML(w.label, `${w.title} <span class="po-ev-go" aria-hidden="true">›</span>`, w.sub)}
            </button>`, 'po-stop-ev');
  }

  // Called once per page. The click delegation is registered on the
  // document, so it keeps working across virtual navigations and covers
  // links rendered long after this ran.
  function initMemberSheet(opts) {
    _member = { sb: opts.sb, I18N: opts.I18N };
    ensureMemberSheet();
    if (_memberDelegated) return;
    _memberDelegated = true;
    document.addEventListener('click', (e) => {
      // An evening on a member's sheet: the sheet steps aside and the page
      // (project.html) opens that evening's card where it stands.
      const ev = e.target.closest(':is(#member-sheet, #profile-overlay) .po-ev[data-ev-id]');
      if (ev) {
        const id = ev.getAttribute('data-ev-id');
        if (e.target.closest('#profile-overlay')) closeProfileOverlay();
        else closeMemberSheet();
        document.dispatchEvent(new CustomEvent('ist-open-event', { detail: { id } }));
        return;
      }
      const link = e.target.closest('.author-link, .kefil-link');
      if (!link) return;
      const id = link.getAttribute('data-user-id');
      if (id) openMemberSheet(id);
    });
  }

  function coverAvatarHTML(avatarUrl, avatarHair, avatarHat, avatarAccessory, avatarShirt) {
    return IstAvatar.html(avatarUrl, avatarHair, avatarHat, avatarAccessory, avatarShirt);
  }

  // THE HEAD: the hexagon, the member's name, under it the district they
  // live in and how long they have been here, their badges (`badges`: 'edit'
  // while you are changing them, 'show' otherwise). `edit`: the hexagon is
  // the way to the avatar.
  function headHTML(opts) {
    const { profile, avatarUrl, avatarHair, avatarHat, avatarAccessory, avatarShirt, displayName, place, since, I18N, badges, edit } = opts;
    const name = String(displayName || '').toLocaleUpperCase('tr-TR');
    // The type steps down for a long word rather than breaking it
    // (.ist-pc-cover-name divides the room by this).
    const longest = Math.max(5, ...name.split(/\s+/).map(w => w.length));
    const placeUp = place && place !== '—' ? String(place).toLocaleUpperCase('tr-TR') : '';
    const sinceText = since && I18N && I18N.formatMemberSince ? I18N.formatMemberSince(since) : '';
    const artHTML = `
              <div class="ist-pc-cover-avatar">
                <div class="ist-pc-cover-art">${coverAvatarHTML(avatarUrl, avatarHair, avatarHat, avatarAccessory, avatarShirt)}</div>
              </div>`;
    // A <div>, never a <header>: project.html pins every header to the
    // bottom bar.
    return `
      <div class="po-head">
        <div class="po-in">
          <div class="ist-pc-cover">
            ${edit ? `<button type="button" class="ist-pc-cover-picker po-av-edit" id="po-avatar-edit" aria-label="${profileIsEn(I18N) ? 'Change your avatar' : 'Avatarını değiştir'}">${artHTML}
              <span class="po-pen" aria-hidden="true">${profileIsEn(I18N) ? 'Change' : 'Değiştir'}</span>
            </button>` : `<div class="ist-pc-cover-picker">${artHTML}
            </div>`}
            <div class="ist-pc-cover-words">
              <h2 class="ist-pc-cover-name ui-h" lang="tr" style="--w:${longest}">${esc(name)}</h2>
              ${placeUp ? `<div class="ist-pc-cover-place" lang="tr">${esc(placeUp)}</div>` : ''}
              ${sinceText ? `<div class="ist-pc-cover-since">${esc(sinceText)}</div>` : ''}
            </div>
          </div>
          ${badges ? badgesRowHTML(profile, I18N, badges === 'edit', null) : ''}
        </div>
      </div>
    `;
  }

  // The same head over a form the reader puts something up with (a note, a
  // plan), their agenda and the month: their own hexagon (or `day`, that
  // day's), and what the page is where the name stands.
  function formHeadHTML(title, sub, en, before, day) {
    const text = String(title || '').toLocaleUpperCase(en ? 'en-US' : 'tr-TR');
    const longest = Math.max(5, ...text.split(/\s+/).map(w => w.length));
    const me = _hive || {};
    return `
      <div class="po-head">
        <div class="po-in">
          ${before || ''}
          <div class="ist-pc-cover">
            ${day ? dayHexHTML(day) : `<div class="ist-pc-cover-picker" aria-hidden="true">
              <div class="ist-pc-cover-avatar">
                <div class="ist-pc-cover-art">${coverAvatarHTML(me.avatarUrl, me.avatarHair, me.avatarHat, me.avatarAccessory, me.avatarShirt)}</div>
              </div>
            </div>`}
            <div class="ist-pc-cover-words">
              <h2 class="ist-pc-cover-name ui-h" style="--w:${longest}">${esc(text)}</h2>
              ${sub ? `<div class="fb-fm-sub">${esc(sub)}</div>` : ''}
            </div>
          </div>
        </div>
      </div>`;
  }

  // ══════════════════════════════════════════════════════════════
  // THE PETEK (anahane's map, the PETEK button)
  //
  // One shared honeycomb, not six slots each. A member is a single
  // hexagon; attaching to somebody makes you their neighbour on a grid
  // everybody is standing on, and a third member who attaches to either
  // of you arrives into the shape the two of you have already made. What
  // you see here is that grid, drawn from where you happen to be
  // standing in it — you in the middle (always), everyone else exactly
  // where they are relative to you.
  //
  // This replaced a design where every member had a comb of their own:
  // six numbered slots, mirrored pairwise into the other person's six.
  // Two people who were both in your comb had no relation to each other
  // in it, so the drawing was a diagram of your contacts rather than a
  // thing being built — and a petek that is redrawn per viewer is not
  // one object, it is a picture of one. See db/hive_lattice_v4.sql.
  //
  // A cell is filled hand-to-hand, by code (db/hive_slots.sql): every
  // member holds one code per Istanbul week, tapping a free side of your
  // own hexagon asks for someone else's, and from then on they are
  // standing there. There is no member search and no follow button on
  // purpose — to attach to someone you have to have been told their
  // code, which means you saw them. It is a record of contact, not a
  // follower list.
  //
  // Attaching is mutual, and locked for the week it was made in: you
  // cannot unpick it until the week turns over. What is *shown* of a
  // member is the undesigned half — name and district, no more — and it
  // lands in the dock below when their hexagon is tapped, never beside
  // it, so the grid itself never moves for a tap.
  // ══════════════════════════════════════════════════════════════
  const HIVE_CODE_LENGTH = 6;

  // The six sides of a hexagon in axial coordinates, in the order the
  // drawing reads them (two above, one either side, two below). This is
  // the same numbering hive_dir() uses in db/hive_lattice_v4.sql — the
  // server decides where a member lands, and it says so in these terms,
  // so renumbering here silently mis-aims every tap.
  //
  //     0 (0,-1)   1 (+1,-1)
  //   2 (-1, 0)  ME  3 (+1, 0)
  //     4 (-1,+1)  5 ( 0,+1)
  const HIVE_DIRS = [[0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]];
  // How far a cell scales down before the grid is panned instead. A
  // petek keeps growing and the page it is drawn on does not (see
  // .ist-hive-page in profile-card.css), so past a point shrinking it
  // further would make the members unreadable to fit a shape nobody can
  // make out anyway.
  const HIVE_MIN_SCALE = 0.45;
  // The air left after a name when the grid is fitted (see fitHive).
  const HIVE_NAME_BREATH = 5;

  // ── The petek's three depths ──
  // One drawing, three levels, and the reader swipes up and down through
  // them. The middle page zooms rather than paginating: what changes is
  // how far out the reader is standing in the same honeycomb, not which
  // page they are on — which is the whole difference between a level and
  // a tab.
  //
  //   0 — SEN         your own hexagon alone, drawn large, with what is
  //                   yours to change printed under it. Nobody else.
  //   1 — YANINDAKİLER you and the six places touching you. Whoever
  //                   stands in one is named; a place nobody stands in is
  //                   left empty and says nothing — there is no "+" at
  //                   this depth, because handing a seat out is a thing
  //                   you do to the petek and this level is about who is
  //                   already beside you.
  //   2 — PETEK       all of it: their neighbours too, the field around
  //                   the whole thing, and the six seats you can offer
  //                   with the code that fills them. No names here — at
  //                   the size the whole shape is drawn at, the names
  //                   would be the only thing on the page, and the shape
  //                   is what this level is for.
  //
  // A level is simply the ring (hex distance from the reader) a cell is
  // allowed to stand at, so changing level is one comparison per cell and
  // never a re-render: cells fade, the plane rescales, and both
  // transitions are the stylesheet's.
  // ── ONE DEPTH ──
  // The petek used to have three, pulled through with a finger: you
  // alone (Sen), you and the six touching you, and the whole shape. The
  // depths are gone, and the two that left went in different directions.
  //
  //   * **Sen is the profile sheet now**, opened by pressing your own
  //     name on the top bar -- which is where the avatar carousel, the
  //     three preferences, the kefil code and the way out already live
  //     (see PROFILE_SECTIONS). A depth of the drawing that was really a
  //     settings page is a settings page.
  //   * **The whole shape is parked** until it is worth drawing again.
  //
  // What stands in Hane is the middle one and nothing else: you, the six
  // places touching you, and their names.
  //
  // THE SEATS CAME BACK WITH IT. Offering a free side and claiming a
  // code belonged to the outermost depth alone, and that depth is
  // parked -- so they live on the one depth there is, or the app would
  // have no way left to attach one member to another, which is the whole
  // growth model (see db/hive_slot_codes_v5.sql).
  //
  // So the ring a cell may stand at is a CONSTANT rather than a level:
  // you (0) and the six touching you (1). The page carries no level
  // class at all any more -- there is one depth, so nothing is keyed to
  // which one it is.
  const HIVE_RING_CEILING = 1;
  // ── THE WHOLE SHAPE, behind the logo ──
  // The depth the petek used to reach by pulling down, brought back as a
  // switch the page throws (project.html's İstanbulite logo): every
  // member on the reader's map, their neighbours' neighbours, and the
  // field of empty places around all of it. Off, the drawing is the one
  // depth above and nothing else changes. While it is on, the ceiling is
  // lifted entirely (hiveCeiling), the names are not drawn -- at the size
  // the whole shape is drawn at they would be the only thing on the page,
  // and pressing a hexagon still names that member on the top bar -- and
  // the reader stands in the MIDDLE of the window rather than on its
  // floor, since the shape grows out in every direction.
  let _hiveWhole = false;
  // What the fit measures. A guest list drawn further out than one ring
  // (a plan for Peteğimin peteği or İstanbul) is still FITTED to one
  // ring: the hexagons keep the size they have on every other card and
  // the outer rings run on past the window's edges instead of shrinking
  // the whole drawing to fit them.
  function hiveFitCeiling() {
    if (_hiveWhole) return Infinity;
    return Math.min(hiveCeiling(), HIVE_RING_CEILING);
  }
  function hiveCeiling() {
    if (_hiveWhole) return Infinity;
    return (_hive && hiveFocusCell(_hive)) ? hiveFocusRings(_hive) : HIVE_RING_CEILING;
  }

  // ── The whole shape comes in as a CHAIN, ring by ring outward ──
  // Each ring outside the petek that was already standing is let in one
  // step after the ring inside it, so the honeycomb visibly grows out of
  // the reader's own hexagon rather than appearing as one sheet. Timed
  // HERE, off the first frame after the press, and not as CSS
  // transition-delays: the press frame is the heavy one (the window
  // grows, the plane is re-fitted), and on WebKit a delay counted from
  // the style change is already half spent by the time that frame is
  // painted, so a short chain arrived as one. Each ring keeps its own
  // plain fade (.ist-hive-field's transition); all this decides is when
  // its .ist-hive-away comes off. A ring is due (ring - 2) steps in;
  // the far edge, HIVE_FIELD_RING_LAST, is the last step, and the few
  // members standing further out go with it. Closing is untouched -- the
  // inward chain is the stylesheet's (.ist-hive-whole-out).
  //
  // ── And it starts WITH the shores, not after them ──
  // The chain is counted from the first frame after the press, the same
  // frame the map starts parting, so the field grows in while the two
  // shores and the buttons are still on their way out rather than once
  // they have gone. (It used to wait for two frames in a row to arrive on
  // time, up to 600ms, which on an iPhone meant waiting for the whole
  // 0.34s exit to finish first.) A ring not yet let in is primed at
  // opacity 0.01 on a layer of its own (.ist-hive-whole, profile-card.css),
  // so its fade only moves an opacity the compositor already holds.
  const HIVE_CHAIN_STEP = 95;
  let _hiveChain = null;   // { t0 } while the chain runs
  let _hiveChainRaf = 0;
  function hiveChainEnd() { return (HIVE_FIELD_RING_LAST - HIVE_RING_CEILING - 1) * HIVE_CHAIN_STEP; }
  function hiveRingDue(ring) {
    if (!_hiveChain || ring <= HIVE_RING_CEILING) return true;
    const step = Math.min(ring, HIVE_FIELD_RING_LAST) - HIVE_RING_CEILING - 1;
    return performance.now() - _hiveChain.t0 >= step * HIVE_CHAIN_STEP;
  }
  function stopHiveChain() {
    cancelAnimationFrame(_hiveChainRaf);
    _hiveChainRaf = 0;
    _hiveChain = null;
  }
  function startHiveChain() {
    stopHiveChain();
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    _hiveChain = { t0: performance.now() };
    const tick = () => {
      _hiveChainRaf = 0;
      if (!_hiveChain || !_hiveWhole) { _hiveChain = null; return; }
      const done = performance.now() - _hiveChain.t0 >= hiveChainEnd();
      if (done) _hiveChain = null;
      if (_hive) applyHiveLevel(_hive);
      if (!done) _hiveChainRaf = requestAnimationFrame(tick);
    };
    _hiveChainRaf = requestAnimationFrame(tick);
  }
  // How far the drawing may grow. fitHive still shrinks below this to
  // fit the window; it is a ceiling, not a size.
  const HIVE_ZOOM = 1.5;
  // How far the tallest caption over the whole shape reaches down from its
  // top edge (project.html's .fbl-gcap-whole): somebody under it is hidden.
  const HIVE_CAPTION_H = 84;
  // How far a finger has to travel before the gesture is a drag rather
  // than a tap.
  const HIVE_GESTURE_SLOP = 8;
  const HIVE_CARD_GAP = 38;

  // How far from the reader a cell is standing, in hexagons. This is the
  // level filter, and also what the level-2 wave-in stagger and the
  // ring-1 slide-out key off (see hiveGridHTML, .ist-hive-wave-in).
  function hiveRing(q, r) {
    return (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
  }

  // A sanity cap on the field's reach, in cells either side of the
  // reader. Nothing sane needs more than this many to outrun a screen,
  // and a miscomputed step must not be allowed to ask for thousands of
  // hexagons.
  const HIVE_FIELD_MAX = 24;
  // The outermost ring the field gives a wrapper of its own (see
  // hiveGridHTML); everything further out shares it.
  const HIVE_FIELD_RING_LAST = 7;

  // The drawn hexagon, as geometry rather than as a picture.
  // Traced from assets/frame.png -- a 1024x1536 canvas carrying a
  // ring silhouette roughly 775x1162, which is why the <svg> using it
  // carries a 1024x1536 viewBox. Two contours, outer then inner, filled
  // evenodd: the ring itself as a shape, not a line down the middle of it.
  //
  // It is a fill and not a stroke because the drawn ring is not a
  // constant width. A single stroked centreline would only approximate
  // it; two contours (found by tracing the alpha channel's 0.5 level set
  // and simplifying with Douglas-Peucker) land the outline at ~98% of the
  // artwork's own pixels, the rest being antialiasing. A fill is also the
  // cheaper of the two to rasterise.
  //
  // Re-trace this if frame.png is ever redrawn. Like --ist-hive-step-x/y
  // in profile-card.css, it is the drawing's number and not the box's.
  const HIVE_HEX_PATH = 'M 513 1348 L 507 1348 L 307 1230 L 144 1138 L 127 1128 L 124 1122 L 124 876 L 126 796 L 124 492 L 124 410 L 132 404 L 328 294 L 510 186 L 514 188 L 738 320 L 889 404 L 894 408 L 898 414 L 898 659 L 896 747 L 898 1043 L 898 1125 L 878 1138 L 795 1184 L 622 1284 Z M 516 1311 L 527 1306 L 542 1296 L 710 1176 L 737 1156 L 802 1110 L 828 1087 L 838 1069 L 842 1054 L 844 985 L 842 967 L 844 862 L 844 674 L 842 569 L 844 551 L 842 476 L 834 456 L 815 436 L 541 238 L 519 226 L 505 224 L 495 228 L 483 236 L 376 312 L 281 382 L 220 424 L 194 447 L 184 466 L 180 481 L 178 569 L 178 697 L 178 862 L 180 967 L 178 985 L 180 1060 L 190 1081 L 204 1098 L 249 1132 L 278 1150 L 312 1176 L 480 1296 L 495 1306 L 504 1310 Z';
  // Its outer contour alone, for a hexagon drawn solid (hiveHiddenCellHTML).
  const HIVE_HEX_SOLID = HIVE_HEX_PATH.slice(0, HIVE_HEX_PATH.indexOf(' M ', 1));

  // ── THE PETEK IS FLAT HEXAGONS NOW ──
  // Not the drawn frame with an avatar in it: a plain, REGULAR pointy-top
  // hexagon, filled solid, with the member's name printed on it. The
  // paper left between two of them is the petek's own ground
  // (--hive-bg), and how bright a hexagon is says how far it stands from
  // the reader -- you the brightest, the field fading into the ground
  // (see profile-card.css, "THE FLAT PETEK"). The hexagon fills its
  // cell's box exactly (1 : 2/sqrt(3)), so what fitHive measures is
  // what is drawn. HIVE_HEX_PATH above is still frame.png's outline and is
  // kept for the drawn frames elsewhere; the petek no longer uses it.
  const HIVE_FLAT_VB = '0 0 1000 1155';
  const HIVE_FLAT_PATH = 'M 500 0 L 1000 288.7 L 1000 866.3 L 500 1155 L 0 866.3 L 0 288.7 Z';
  function hiveHexSVG(extra) {
    return `<svg class="ist-hive-hex${extra ? ' ' + extra : ''}" viewBox="${HIVE_FLAT_VB}" aria-hidden="true" focusable="false"><use href="#ist-hive-flat"/></svg>`;
  }

  // How far the field has to reach, in cells, for the honeycomb to run
  // off every edge of the screen rather than stopping in mid-air with
  // bare paper past it. Two things about the measurement:
  //
  // The steps are measured off a real .ist-hive-page box, and one is
  // built for the measurement when the page is not on screen yet — this
  // runs while the page's own markup is still being *built* (renderHive
  // calls hiveGridHTML before anything is in the document), so looking
  // the page up and giving up when it isn't there is how the field ended
  // up three rings wide on a first paint and stayed that way.
  //
  // And what has to be covered is the SCREEN, not the box the page
  // happens to occupy: the outermost depth lets the drawing run under
  // the events column and past the tab bar (see .ist-hive's overflow at
  // that level), so a field cut to the page's own row is cut exactly
  // where the reader can still see it. The scale is assumed to be the
  // smallest a cell is ever drawn at (HIVE_MIN_SCALE) rather than the
  // one fitHive will land on, on purpose: too far is a few extra hidden
  // outlines, too short is bare paper at an edge.
  // ── Two probes that were being taken on every render ──
  // hiveFieldReach and hiveBandReserve each insert an element, read
  // getBoundingClientRect off it -- a forced synchronous layout -- and
  // remove it again. Neither answer can change between two presses: both
  // are functions of the viewport and of CSS values that only move when
  // the window does. So they are taken once and kept until something
  // that could actually change them happens.
  //
  // Cleared on resize and on every mount of the page (see mountHivePage);
  // a stale value here would size the ghost field or the reserved band
  // for a screen the reader is no longer holding.
  let _hiveMeasure = {};
  function bustHiveMeasureCache() { _hiveMeasure = {}; }

  // ── The field is built for the scale the petek STANDS at ──
  // It used to be built for the smallest scale a cell is ever drawn at
  // (HIVE_MIN_SCALE), which on a phone whose petek stands at ~1.0 is
  // three times as many hexagons as the screen can show -- ~330 against
  // ~100 -- and every one of them is a node the whole shape fades in.
  // On WebKit that was enough work on the press to swallow the wash's own
  // fade whole (it painted already finished). The whole shape is pinned
  // at the scale it opened at (setHiveWhole), so the scale of the last
  // fit is the one the field has to cover, less some slack for a pan.
  // Before any fit the old floor is used, and a scale that moves by more
  // than a tenth asks again.
  function hiveFieldScale() {
    const s = _hive && _hive.hiveFit && _hive.hiveFit.scale;
    return s > 0 ? Math.max(HIVE_MIN_SCALE, s * 0.85) : HIVE_MIN_SCALE;
  }
  function hiveFieldReach() {
    const scale = hiveFieldScale();
    const c = _hiveMeasure.reach;
    if (c && Math.abs(c.scale - scale) <= c.scale * 0.1) return c;
    const r = measureHiveFieldReach(scale);
    // Only cache a real answer: before anything has laid out this returns
    // the 4x4 floor, and caching that would freeze the field at the size
    // it had before the page existed.
    if (r.measured) _hiveMeasure.reach = r;
    return r;
  }

  function measureHiveFieldReach(scale) {
    scale = scale || HIVE_MIN_SCALE;
    const page = document.getElementById('po-hive-page');
    const host = page || document.createElement('div');
    if (!page) {
      host.className = 'ist-hive-page';
      host.style.cssText = 'position:absolute; left:-9999px; top:0; visibility:hidden;';
      document.body.appendChild(host);
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute; visibility:hidden; width:var(--ist-hive-step-x); height:var(--ist-hive-step-y);';
    host.appendChild(probe);
    const rect = probe.getBoundingClientRect();
    probe.remove();
    if (!page) host.remove();
    const stepX = rect.width * scale;
    const stepY = rect.height * scale;
    if (!(stepX > 0) || !(stepY > 0)) return { cols: 4, rows: 4, measured: false }; // before anything has ever laid out
    // On a phone the clip is lifted at the outermost depth, so what has
    // to be covered is the screen itself; on a desktop the drawing is
    // still clipped to the middle column, and reaching past it would be
    // a few hundred outlines nobody can ever see.
    const phone = !!(window.matchMedia && window.matchMedia('(max-width: 768px)').matches);
    const boxW = (page && page.clientWidth) || 0;
    const boxH = (page && page.clientHeight) || 0;
    // ── The screen, not the page's own box ──
    // On a phone the clip is lifted at the outermost depth, so
    // #po-hive-page's box is free to grow with the plane inside it -- and
    // the plane's size is decided by how many cells this function asks
    // for. Feeding that box back in here closed the loop: a re-render at
    // that depth measured a page the previous field had already enlarged
    // and asked for a bigger field again. Measured on a 390x844 phone,
    // one press at the outermost depth took the field from 306 cells to
    // 1692 and the next to 2182, all of the growth off-screen where
    // nobody could see any of it.
    //
    // What the field has to cover is the SCREEN, which is a fixed thing,
    // so that is what is measured. The desktop branch still measures the
    // page: the drawing is clipped to the middle column there, and
    // reaching past it would be a few hundred outlines nobody can see.
    //
    // And the screen is read off documentElement, never window.innerWidth
    // -- innerWidth is the other half of the same loop. With the clip
    // lifted the field overflows horizontally, and a mobile viewport set
    // to width=device-width answers that by shrinking to fit, so
    // innerWidth ITSELF doubles (390x844 -> 782x1693 on the phone this
    // was measured on) while documentElement.clientWidth and
    // visualViewport both stay put. Feeding innerWidth back in asked for
    // a field twice as wide as the screen, which overflowed further.
    const vpW = document.documentElement.clientWidth || window.innerWidth || 0;
    const vpH = document.documentElement.clientHeight || window.innerHeight || 0;
    // ── The app's home screen covers the SCREEN at every width ──
    // project.html's whole petek (the logo) takes the whole band between
    // the two bars on a desktop too, with the reader standing where the
    // resting petek left them -- low in the window, not in its middle.
    // Cut to the resting column, the field ended in mid-screen with bare
    // ground either side of it. So there the screen is what is covered,
    // and the whole height either way up from the reader.
    const home = !phone && !!(page && page.closest && page.closest('.fb-home-on'));
    const halfW = (phone || home || !boxW ? Math.max(vpW, 360) : boxW) / 2;
    const halfH = (phone || !boxH ? Math.max(vpH, 640) : boxH) / 2;
    const clamp = (n) => Math.min(HIVE_FIELD_MAX, Math.max(2, Math.ceil(n) + 1));
    // The reader is not always the middle of the screen (the home screen
    // stands them on the floor of a window), so a little more up and down.
    const rows = home ? Math.max(vpH, 640) / stepY : halfH * 1.1 / stepY;
    return { cols: clamp(halfW / stepX), rows: clamp(rows), measured: true, scale };
  }

  // How much of the window's foot belongs to the page rather than to the
  // drawing, in px. Written in the stylesheet (--ist-hive-reserve, see
  // profile-card.css) because it is the phone's number, and MEASURED
  // rather than read: the value is a min() of a viewport unit and a cap,
  // which getPropertyValue hands back as its own unresolved text.
  // The paper the drawing's foot stands above. HIVE_CARD_GAP is Hane's:
  // the gap a card opening upward out of the events strip needs. A page
  // with nothing rising from under the petek says so with
  // --ist-hive-foot-gap on the window (project.html's home screen, where
  // the games stand still below it), and gets that room back.
  function hiveFootGap(view) {
    const v = parseFloat(getComputedStyle(view).getPropertyValue('--ist-hive-foot-gap'));
    return Number.isFinite(v) && v >= 0 ? v : HIVE_CARD_GAP;
  }

  function hiveBandReserve(varName) {
    if (_hiveMeasure[varName] != null) return _hiveMeasure[varName];
    const h = measureHiveBandReserve(varName);
    // 0 is both "this page reserves nothing" and "there is no page yet",
    // and only the first is worth keeping.
    if (h > 0) _hiveMeasure[varName] = h;
    return h;
  }

  function measureHiveBandReserve(varName) {
    const page = document.getElementById('po-hive-page');
    if (!page) return 0;
    const probe = document.createElement('div');
    probe.style.cssText = `position:absolute; visibility:hidden; width:0; height:var(${varName}, 0px);`;
    page.appendChild(probe);
    const h = probe.getBoundingClientRect().height;
    probe.remove();
    return h > 0 ? h : 0;
  }


  function hiveMemberName(member) {
    return capitalizeName(`${member.first_name || ''} ${member.last_name || ''}`.trim()) || 'İsimsiz Üye';
  }

  // What a hexagon itself prints: the first name alone. The surname is
  // kept for the bar and the profile sheet, which a press opens.
  function hiveMemberFirstName(member) {
    return capitalizeName(String(member && member.first_name || '').trim()) || hiveMemberName(member || {});
  }

  function hiveMemberDistrict(member) {
    return member.neighborhood ? (NB_NAMES[member.neighborhood] || member.neighborhood) : '';
  }

  // Axial (q, r) → the cell's place on the drawing. Rows step down by
  // --ist-hive-step-y and each row is offset half a step across, which
  // is what interlocks the hexagons; both steps are written in CSS
  // against the cell width, so the whole grid is laid out in calc() and
  // holds at whatever size the cells are drawn at.
  function hivePos(q, r, minX, minY) {
    return {
      x: (q + r / 2) - minX,
      y: r - minY,
    };
  }

  // ── One cell ──
  // A member's hexagon, a free side of your own, you, or an empty place
  // in the field. Every one of them is absolutely placed on the plane and
  // none of them resizes for a press — what a press changes happens
  // *inside* the frame (the seat's code, your own code field), so no
  // neighbour ever moves.

  // ── The three account actions, one implementation ──
  // They were printed in two places while the petek had a Sen depth of
  // its own; that depth is the profile sheet now (see the ONE DEPTH
  // note), so the sheet's account block is the one surface that carries
  // them — and it is the surface a member actually reaches, since
  // `project` is the app and pressing your own name on the bar is what
  // opens it.
  //
  // They stay three functions of their own rather than being typed out
  // inside the block that prints the buttons. Deleting the petek's copy
  // of Sen took these with it, and the sheet — the surviving caller —
  // threw on every open with nothing but a dead press to show for it.
  // Each takes the elements it acts on rather than looking them up, which
  // is what let the two surfaces carry different ids while they existed
  // and is what will let a second one exist again without a rename.
  function wireCopyCode(btn, state) {
    if (!btn) return;
    const t = (k) => (state.I18N && state.I18N.t) ? state.I18N.t(k) : k;
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(state.profile?.referral_code || '');
      const orig = btn.textContent;
      btn.textContent = t('profile.copied');
      setTimeout(() => { btn.textContent = orig; }, 1500);
    });
  }

  async function doSignOut(sb) {
    // This phone stops receiving the last member's pushes (push.js).
    if (window.IstPush) await IstPush.unregister(sb);
    await sb.auth.signOut();
    window.location.href = 'index.html';
  }

  // Deleting the auth.users row — and, by cascade, profiles and
  // everything FK'd to it — runs entirely inside Postgres via the
  // public.delete_own_account() SECURITY DEFINER function (see
  // db/delete_own_account.sql): it executes with the function owner's
  // privileges, so no service role key ever needs to reach client code or
  // a separately-deployed Edge Function.
  async function doDeleteAccount(state, btn, msgEl) {
    const t = (k) => (state.I18N && state.I18N.t) ? state.I18N.t(k) : k;
    if (!confirm(t('profile.deleteaccount.confirm'))) return;
    btn.disabled = true;
    const orig = btn.textContent;
    btn.textContent = t('profile.deleteaccount.deleting');
    const { error } = await state.sb.rpc('delete_own_account');
    if (error) {
      btn.disabled = false;
      btn.textContent = orig;
      if (msgEl) msgEl.textContent = t('profile.deleteaccount.error');
      return;
    }
    await state.sb.auth.signOut();
    window.location.href = 'index.html';
  }

  // ── The name beside a hexagon ──
  // A member is named in the paper *outside* their own frame, on
  // whichever side of the reader they are standing: everyone to the left
  // of you is named to the left of their hexagon, ranged right against
  // it, and everyone to the right is named to the right, ranged left —
  // so the names read outward from the middle the way the old comb's
  // readouts did, and the middle of the drawing stays the people.
  //
  // The label is only printed when the cell just outside it is empty. It
  // lives in the drawing's own gaps, so a name can never be laid over
  // somebody's frame; a member walled in on their outer side is named by
  // the dock when they are tapped, which is where the district is
  // anyway. It is absolutely placed and never in flow — a name is a
  // caption on the drawing, and nothing about the packing may depend on
  // how long somebody's name happens to be.
  //
  // Under the name, where the member stands in their own day — drawn as
  // the app's own two screens rather than said in words. This is the
  // app's own formula (people → their ideas → our opinions on those
  // ideas) written on the drawing itself: a name says somebody is beside
  // you, this says they are in the middle of the same day you are, which
  // is the thing actually worth walking up to them about.
  // ── THE DAY GLYPH IS PARKED ──
  // For the launch a neighbour's caption is where they live, not where
  // they stand in their day: the home screen draws the petek as the guest
  // list of whatever evening is open, and a second set of marks under
  // every name (the glyph below, with its news half) would be two
  // languages on one drawing. Off, the caption is the district, nothing
  // asks hive_member_status, and the glyph is still written for when it
  // comes back.
  const HIVE_DAY_GLYPH = false;

  // ── A word that does not fit is set SMALLER, never cut and never given room ──
  // Each word of a name stands in its own box (.ist-hive-w), so it can be
  // measured and, if it is wider than the name's track, set in a smaller
  // size of its own (fitHiveWords). The track and the petek stay exactly
  // the size they were: a long surname is the one word that gets quieter.
  // It used to be `overflow-wrap: anywhere`, which printed KURTULUŞ as
  // KURTULU / Ş.
  function hiveWordsHTML(text) {
    return String(text || '').split(/\s+/).filter(Boolean)
      .map(w => `<span class="ist-hive-w">${esc(w)}</span>`).join(' ');
  }

  // A name is never more than two lines: the given names on the first
  // (one unbreakable run, shrunk by fitHiveWords if it is wider than the
  // track), the surname on the second. Three words on three lines stood
  // the label so tall that, centred on its hexagon, its top reached up
  // into the cell above it.
  function hiveNameLinesHTML(text) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    if (words.length <= 2) return hiveWordsHTML(words.join(' '));
    return `<span class="ist-hive-w">${esc(words.slice(0, -1).join(' '))}</span> `
      + `<span class="ist-hive-w">${esc(words[words.length - 1])}</span>`;
  }

  // Shrinks every word wider than its name's track to exactly fit it. In
  // em, against the name's own size, so the answer holds at any scale the
  // plane is drawn at (the plane is one transform; layout px are untouched
  // by it). Three passes -- reset, read, write -- so the whole petek costs
  // one layout, not one per word.
  function fitHiveWords(root) {
    const words = [...root.querySelectorAll('.ist-hive-name .ist-hive-w')];
    if (!words.length) return;
    words.forEach(w => { w.style.fontSize = ''; w.style.letterSpacing = ''; });
    const fits = words.map(w => {
      const track = w.closest('.ist-hive-name').clientWidth;
      const width = w.offsetWidth;
      if (!(track > 0) || width <= track) return null;
      // A hair under the exact ratio: a word landing exactly on the edge
      // reads as clipped.
      const k = (track / width) * 0.97;
      // letter-spacing is stated in px, so it does not shrink with the font
      // on its own -- left alone, a 17-letter surname came out ~5px over.
      // Scaled by the same factor, the whole word is exactly k as wide.
      const ls = parseFloat(getComputedStyle(w).letterSpacing) || 0;
      return { k, ls: ls * k };
    });
    words.forEach((w, i) => {
      const f = fits[i];
      if (!f) return;
      w.style.fontSize = f.k.toFixed(3) + 'em';
      w.style.letterSpacing = f.ls.toFixed(3) + 'px';
    });
  }

  function hiveNameHTML(member, side, status, t, poke) {
    if (!side) return '';
    // A poke today (db/hive_pokes.sql) takes the district's place: "SENİ
    // DÜRTTÜ" when they nudged the reader, "DÜRTTÜN" when the reader
    // nudged them. Their district is one press away on the bar anyway.
    const pokeWord = poke && poke.in_at ? t('profile.poke.in')
      : poke && poke.out_at ? t('profile.poke.out') : '';
    const sub = pokeWord
      ? `<span class="ist-hive-name-sub ist-hive-poke-word">${hiveWordsHTML(pokeWord)}</span>`
      : HIVE_DAY_GLYPH
      ? hiveStatHTML(status, t)
      : `<span class="ist-hive-name-sub">${hiveWordsHTML(hiveMemberDistrict(member))}</span>`;
    // .ist-hive-name-ev stays empty until an evening is open; then it
    // carries where this member stands on it (see applyHiveEventStates)
    // and the district steps aside for it.
    return `
      <span class="ist-hive-name ist-hive-name-${side}">
        <span class="ist-hive-name-label">${hiveNameLinesHTML(hiveMemberFirstName(member))}</span>
        ${sub}<span class="ist-hive-name-ev"></span>
      </span>`;
  }

  // Above this the count stops being a number and becomes "a stack" —
  // the deck itself only ever draws three cards, so there is nothing
  // past the third for the count to be true of anyway. It is also, by
  // construction, the number of slots a column on either screen has.
  const HIVE_NEWS_MAX = 3;
  // How many slots each column of a screen actually has: three in the
  // wide one, TWO in the narrow one -- Oyunlar is Sözcel and Tümcel and
  // Anket is two positions (see stackActors' own `count` in
  // project.html). The caption is a picture of the real screen, so it
  // is counted the same way; a third box in the narrow column would be
  // a picture of a screen nobody has.
  const HIVE_DAY_SLOTS = { wide: 3, narrow: 2 };

  // ── Their day, drawn ──
  // It used to be two lines of type ("3+ HABER", "0/1 OYUN"), which said
  // the numbers and nothing about where in the app they stood. Every
  // screen in this app is the same object — a wider column and a
  // narrower one, three rectangles each, mirrored between the two lanes
  // (see "What each screen carries") — so the caption is that shape at
  // caption size, twice: Kütüphane on the left with its wide Haberler
  // column ranged outward, Kahvehane on the right with its own wide
  // column (Etkinlikler) out at ITS edge and the games in the narrow one
  // beside the channel. A reader who has used the app for a day knows
  // those two rectangles on sight, and an inked box under somebody's
  // name is a box they have actually stood in front of.
  //
  // THREE RECTANGLES AND TWO SQUARES, because that is what the screens
  // are. Both columns stand the same height, so the narrow one's two
  // boxes are each as tall as one and a half of the wide one's -- which
  // at two units across comes out square. The shapes are measured off
  // the real thing rather than chosen, and they are the whole of what
  // makes the miniature readable at this size.
  //
  // THREE STATES, not two: a slot is blank when there is nothing there
  // (or nothing this petek can know about), DARK GRAY while it is still
  // standing — there but not yet interacted with — and RED once it has
  // been. It used to draw only the gray half, on the reasoning that
  // "ink is what is still standing, never what they have got through" —
  // but a neighbour's hexagon is exactly where "have they actually
  // engaged with this" is worth reading at a glance, and a done slot
  // and an empty one used to be the same blank outline.
  //
  // Filled from the bottom of the column, done first, so it reads the
  // same way the day meter's own rising sea does (see "Gece is the
  // lights coming ON" / the day meter in CLAUDE.md): what is DONE is
  // the foundation, and what is still standing stacks above it. Past
  // both counts, whatever room is left in the column stays blank.
  //
  // The two columns with no ink in them are not a gap in the drawing,
  // they are the other half of each screen: Anket and Etkinlikler. An
  // evening is deliberately not completable (an evening is somewhere to
  // be, not content to get through) and a member's votes are their own
  // (neighborhood_poll_votes is readable by its own voter alone), so
  // neither is a number hive_member_status could hand back today. They
  // are drawn because the shape IS the app's screen and half of one is
  // not recognisable as it.
  function hiveDayColHTML(width, done, standing) {
    const n = HIVE_DAY_SLOTS[width];
    const doneN = Math.max(0, Math.min(n, done | 0));
    const standingN = Math.max(0, Math.min(n - doneN, standing | 0));
    let slots = '';
    for (let i = 0; i < n; i++) {
      // Slots are numbered from the dock up, exactly as the app's own
      // are (.fb-slot-N in project.html), so both counts fill from the
      // bottom of the column.
      const fromBottom = n - i;
      let cls = '';
      if (fromBottom <= doneN) cls = ' ist-hive-day-done';
      else if (fromBottom <= doneN + standingN) cls = ' ist-hive-day-standing';
      slots += `<span class="ist-hive-day-slot${cls}"></span>`;
    }
    return `<span class="ist-hive-day-col ist-hive-day-${width}">${slots}</span>`;
  }

  // Are the games on at all right now? NIGHT_GAMES_ENABLED in
  // project.html is false, so the games column is playable around the
  // clock -- only the night's word/puzzle rotates at sunset, the column
  // itself never swaps for the offer boxes. So the petek inks this
  // column at any hour; the flag flipping back on is what would make
  // this ask IstDate.edition() again.
  function hiveGamesTonight() {
    return true;
  }

  function hiveStatHTML(status, t) {
    if (!status) return '';
    const newsLeft = Math.max(0, status.news_stacked | 0);
    const newsDone = Math.max(0, status.news_done | 0);
    const total = hiveGamesTonight() ? Math.max(0, status.games_total | 0) : 0;
    const played = Math.min(total, Math.max(0, status.games_played | 0));
    const left = total - played;
    // Nothing standing and nothing done is not a score of zero, it is
    // an empty day — and an empty deck says so on its own page ("Hepsi
    // bu kadar"). On somebody else's hexagon it is simply not a
    // caption: twelve blank rectangles under a name say less than
    // nothing.
    if (!newsLeft && !newsDone && !left && !played) return '';
    // The words the drawing replaced are what a screen reader is given,
    // and what a pointer gets on hover: the picture is the caption, not
    // the whole of the fact. The fraction is printed whether or not they
    // have started (0/3 is the point of it) and disappears only on a day
    // the admin left with no games at all (`0/2` on an ordinary night).
    const words = [];
    if (newsLeft > 0 || newsDone > 0) {
      const n = newsLeft > HIVE_NEWS_MAX ? `${HIVE_NEWS_MAX}+` : String(newsLeft);
      words.push(`${n} ${t('profile.hive.stat.news')}`);
    }
    if (total > 0) words.push(`${played}/${total} ${t('profile.hive.stat.games')}`);
    const label = esc(words.join(' · '));
    return `
      <span class="ist-hive-stats ist-hive-day" role="img" aria-label="${label}" title="${label}">
        <span class="ist-hive-day-screen">
          ${hiveDayColHTML('wide', newsDone, newsLeft)}${hiveDayColHTML('narrow', 0, 0)}
        </span>
        <span class="ist-hive-day-screen">
          ${hiveDayColHTML('narrow', played, left)}${hiveDayColHTML('wide', 0, 0)}
        </span>
      </span>`;
  }

  // THE FACE, on the whole petek (the logo; .ist-hive-whole) and on the
  // layered home's petek stop: the member's own drawn avatar, in place of
  // their name. It is in every
  // cell from the start and only faded in there, so opening the whole
  // petek builds nothing in the press frame (see "THE FACES" in
  // profile-card.css). Anywhere else a hexagon is a name.
  function hiveFaceHTML(url, hair, hat, accessory, shirt) {
    return window.IstAvatar
      ? `<span class="ist-hive-face" aria-hidden="true">${IstAvatar.html(url, hair, hat, accessory, shirt)}</span>` : '';
  }

  // A member on the grid. Pressing one **names them on the bar** — their
  // name takes the place your own name holds at the top of the screen —
  // and pressing that name opens their profile (see setBarMember). The
  // petek itself stays the drawing: nothing rises over it, nothing on it
  // moves, and the whole of what a press changes here is the one hexagon
  // going red. Two steps rather than one because the petek at its
  // outermost depth prints no names at all — the shape is what that
  // level is for — so a press has to be able to say *who* before it can
  // offer to say anything more about them.
  //
  // Pressing them again puts your own name back: every hexagon on this
  // page is its own close button (see hiveEmptyCellHTML, hiveMeCellHTML).
  function hiveMemberCellHTML(member, meta, nameSide, status, t, picked, poke, shake) {
    const name = hiveMemberName(member);
    const cls = `ist-hive-filled${member.bonded ? ' ist-hive-bonded' : ''}${picked ? ' ist-hive-picked' : ''}`
      + `${poke && poke.in_at ? ' ist-hive-poked' : ''}${shake ? ' ist-hive-poke-shake' : ''}`;
    return `
      <button type="button" class="ist-hive-cell ${cls}" ${meta}
              data-member-id="${esc(member.member_id)}" aria-pressed="${picked ? 'true' : 'false'}"
              title="${esc(name)}" aria-label="${esc(name)}">
        ${hiveHexSVG('ist-hive-frame')}
        ${hiveFaceHTML(member.avatar_url, member.avatar_hair, member.avatar_hat, member.avatar_accessory, member.avatar_shirt)}
        ${hiveNameHTML(member, nameSide, status, t, poke)}
      </button>
    `;
  }

  // A free side of your own hexagon. Pressing it opens THE CALL (see
  // openHiveCall): the one sheet both halves of attaching are on. The seat
  // itself only inks, so the reader can see which place they are giving.
  function hiveEmptyCellHTML(dir, meta, open, t) {
    const label = t('profile.hive.empty');
    return `
      <button type="button" class="ist-hive-cell ist-hive-empty${open ? ' ist-hive-cell-open' : ''}" ${meta}
              data-dir="${dir}" aria-haspopup="dialog"
              title="${esc(label)}" aria-label="${esc(label)}">
        ${hiveHexSVG('ist-hive-frame')}
        <div class="ist-hive-slot"><span class="ist-hive-plus" aria-hidden="true">+</span></div>
      </button>
    `;
  }

  // The room the petek has left to grow into: every free cell touching
  // somebody, drawn as an empty outline and nothing more. It is not a
  // control — these places are not yours to give away, and only the six
  // sides of your own hexagon are (see hiveEmptyCellHTML). What it is for
  // is the drawing: a honeycomb is a shape that continues, and a member
  // standing in the middle of six openings with white paper past them
  // reads as the end of the world rather than as the middle of one.
  // ── The empty field is drawn, not masked ──
  // Every other cell on the plane is a .hexframe: two PNG-masked layers
  // (avatar-background.png through -webkit-mask, then frame.png again on
  // ::after, see frames.css). That is the right primitive for a cell that
  // holds avatar art -- the mask is what the art is cut out by.
  //
  // A ghost holds nothing. It is one hexagon outline, and it was paying
  // for two image masks anyway. On a phone the field runs off all four
  // edges of the screen at the outermost depth (hiveFieldReach), which is
  // ~190 of these, so the drawing nobody interacts with was costing
  // ~380 masked compositing surfaces -- inside a plane that is being
  // scaled by fitHive and dragged by the reader's own finger. Image
  // masks are the most expensive thing a mobile compositor is asked to
  // do here, and this was the one place asking for hundreds of them to
  // draw nothing at all.
  //
  // So a ghost's frame is an <svg> filling HIVE_HEX_PATH instead: no
  // mask, no ::after. The path is traced from frame.png itself (see
  // HIVE_HEX_PATH), so the empty places are the same drawn hexagon as the
  // occupied ones rather than a geometric stand-in -- the frame is
  // hand-drawn, and a machine-perfect polygon beside it reads as a
  // different object on a page whose whole subject is one drawing.
  //
  // The wrapping <div> stays, and deliberately. Making the cell itself
  // the <svg> looks like it should save an element, but it does not --
  // the <use> is an element too, so the count is identical -- and an
  // <svg> root carrying a viewBox has an intrinsic ratio with no
  // intrinsic size, so .ist-hive-cell's own `width` does not resolve on
  // it the way it does on the <div>/<button> every other cell is. Keeping
  // the div means the box, data-ring, --ring and every rule that reads
  // them behave exactly as they did before this change; only what is
  // drawn inside the box is different.
  // A place somebody stands in whom the reader is not shown (a block):
  // the drawn ring over its own outer shape filled dark, so it reads as
  // taken rather than as a free seat. Not a control -- no press, no name.
  function hiveHiddenCellHTML(meta) {
    return `<div class="ist-hive-cell ist-hive-ghost ist-hive-hidden" ${meta} aria-hidden="true">`
      + hiveHexSVG() + `</div>`;
  }

  function hiveGhostCellHTML(meta) {
    return `<div class="ist-hive-cell ist-hive-ghost" ${meta} aria-hidden="true">`
      + hiveHexSVG() + `</div>`;
  }

  // You, in the middle. Pressing yourself opens the same sheet a "+" does
  // (openHiveCall). It used to be the ONLY door to the field that takes a
  // code, and nobody found it: what you give was on the "+", what you take
  // was on you, and nothing said the two were one exchange.
  function hiveMeCellHTML(opts, meta, t) {
    const { displayName } = opts;
    const hexName = (opts.profile && opts.profile.first_name)
      ? capitalizeName(String(opts.profile.first_name).trim()) : displayName;
    return `
      <button type="button" class="ist-hive-cell ist-hive-me" ${meta}
              data-me="1" aria-haspopup="dialog" title="${esc(displayName)}">
        ${hiveHexSVG('ist-hive-frame')}
        ${hiveFaceHTML(opts.avatarUrl, opts.avatarHair, opts.avatarHat, opts.avatarAccessory, opts.avatarShirt)}
        <span class="ist-hive-name ist-hive-name-in"><span class="ist-hive-name-label">${hiveNameLinesHTML(hexName)}</span><span class="ist-hive-name-ev"></span></span>
      </button>
    `;
  }

  // ── The grid ──
  // Everyone on the caller's map, the six free sides of the caller's own
  // hexagon (the only seats they can offer — somebody else's free sides
  // are theirs to give away, not yours), and a transparent field of
  // further empty cells around the whole thing, which is drawing rather
  // than interface.
  function hiveGridHTML(opts) {
    const t = opts.t;
    const cells = (opts.hive && opts.hive.cells) || [];
    // Somebody stands here and the reader is not shown who (a block, see
    // fetchHiveMap). Taken like any member's cell -- never a free seat --
    // and drawn as a dark hexagon that takes no press.
    const hidden = (opts.hive && opts.hive.hidden) || [];
    const open = opts.open || null;
    const status_ = (opts.hive && opts.hive.status) || new Map();
    const pokes_ = (opts.hive && opts.hive.pokes) || new Map();
    // A hexagon that poked the reader shakes once, the first time it is
    // drawn with the poke -- not on every re-render after it.
    const shaken_ = opts.pokeShaken || null;
    const taken = new Set(cells.map(c => `${c.q},${c.r}`));
    hidden.forEach(c => taken.add(`${c.q},${c.r}`));
    // The caller stands at (0,0) too — a name must not be printed over
    // their frame either.
    const occupied = new Set(taken); occupied.add('0,0');

    // ── Drawn around somebody else ──
    // An evening's guest list is THEIR petek -- the kefil's -- not the
    // reader's (setHiveFocus): the rings, the fit and what is drawn count
    // from the kefil's cell, the reader stays drawn wherever they stand
    // beside them, and the reader's own free seats are not drawn at all.
    const focus = opts.focus || null;
    const F = focus ? { q: focus.q, r: focus.r } : { q: 0, r: 0 };

    const items = [{ q: 0, r: 0, kind: 'me' }];
    cells.forEach(c => items.push({ q: c.q, r: c.r, kind: 'member', member: c }));
    hidden.forEach(c => items.push({ q: c.q, r: c.r, kind: 'hidden' }));
    // Your own free sides: the six seats you can offer.
    const mine = new Set();
    HIVE_DIRS.forEach((v, dir) => {
      if (!taken.has(`${v[0]},${v[1]}`)) {
        items.push({ q: v[0], r: v[1], kind: 'empty', dir });
        mine.add(`${v[0]},${v[1]}`);
      }
    });
    // The transparent field around it: a honeycomb is a shape that
    // continues, so it is drawn as one — every free cell touching
    // anybody on the map, and past them a field reaching far enough to
    // run off all four edges of the screen (see hiveFieldReach). It is
    // laid out as the rectangle the screen actually is rather than as
    // hexagonal rings around the reader: rings that reach the top of a
    // phone reach only half as far across it at that height, so the
    // corners came out bare, and rings wide enough to cover them draw
    // hundreds of hexagons nobody can see.
    //
    // Nothing here is skipped for a name. A member's name is printed in
    // the cell just outside them (see hiveNameHTML) and that cell is
    // always at ring 2, which the middle depth — the only one that
    // prints names at all — does not draw; leaving it out of the field
    // punched a hole in the honeycomb beside every neighbour at the
    // outermost depth, which is the one depth the shape itself is for.
    //
    // Every cell here stands past every level's own ceiling by
    // construction, so the existing away rule (applyHiveLevel) hides
    // them at levels 0/1 and shows them at 2 with no change there.
    const ghosts = new Set();
    const addGhost = (q, r) => {
      const key = `${q},${r}`;
      if (occupied.has(key) || mine.has(key) || ghosts.has(key)) return;
      ghosts.add(key);
      items.push({ q, r, kind: 'ghost' });
    };
    const reach = hiveFieldReach();
    for (let r = -reach.rows; r <= reach.rows; r++) {
      // x = q + r/2 (see hivePos), so each row's own q range is shifted
      // half a step against the one above it — which is what interlocks
      // the rows into a comb rather than a grid of columns.
      const off = r / 2;
      for (let q = Math.ceil(-reach.cols - off); q <= Math.floor(reach.cols - off); q++) addGhost(q, r);
    }
    // And a ring of paper around anybody standing outside that
    // rectangle: a petek that has grown further than the screen is wide
    // still has to read as continuing, not as ending at whoever is
    // furthest out.
    cells.forEach(c => HIVE_DIRS.forEach(v => addGhost(c.q + v[0], c.r + v[1])));

    // The plane is sized to what is actually on it, then centred on the
    // caller's own cell by renderHive — so the reader is in the middle
    // whatever shape has grown around them.
    const xs = items.map(i => i.q + i.r / 2);
    const ys = items.map(i => i.r);
    const minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    const minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);

    // ── The field is drawn in RINGS, one wrapper per ring ──
    // so the whole shape's chain fades a handful of layers rather than
    // every hexagon on its own (see .ist-hive-field). The wrappers are
    // static boxes: each ghost is still placed on the plane, and the plane
    // is still its offsetParent. Rings past HIVE_FIELD_RING_LAST share the
    // last wrapper -- they are the far edge, and go together.
    const field = {};
    // The backing layer: one enlarged solid hexagon behind every place that
    // is a person or a seat, drawn BEFORE every cell so it is under all of
    // them. Overlapping, the copies merge into one straight-edged slab the
    // shape of the whole petek. It is its own layer rather than a pseudo on
    // each cell because a neighbour's backing would otherwise paint over
    // the previous cell's hexagon.
    let back = '';
    // The same shapes again, darker and stroked, all drawn before every fill:
    // what shows past the fills' outer edge is the slab's stroke, with no
    // lines inside it where two hexagons meet.
    let edge = '';
    const html = items.map(item => {
      const p = hivePos(item.q, item.r, minX, minY);
      // Where it stands on the plane, and how far out it stands from the
      // reader — the second is the whole of what decides whether a cell
      // is drawn (see HIVE_RING_CEILING), so it is written into the cell
      // rather than recomputed from a coordinate the DOM never carried.
      // --ring mirrors data-ring as a CSS custom property, since calc()
      // cannot read a data-* attribute.
      let ring = hiveRing(item.q - F.q, item.r - F.r);
      if (focus && item.kind === 'me') ring = Math.min(ring, focus.rings || HIVE_RING_CEILING);
      if (focus && item.kind === 'empty') ring = HIVE_FIELD_MAX;
      // A guest list is people: the empty field around them is not drawn.
      if (focus && item.kind === 'ghost') ring = HIVE_FIELD_MAX;
      // Which side of the reader a ring-1 cell stands on: used for the
      // name (member cells only, see nameSide below) and for the
      // direction a cell standing past the ceiling slides away in (see
      // .ist-hive-away[data-side] in profile-card.css).
      const side = ((item.q - F.q) + (item.r - F.r) / 2) < 0 ? 'left' : 'right';
      const isFocus = focus && item.kind === 'member' && String(item.member.member_id) === String(focus.id);
      const meta = `style="left: calc(var(--ist-hive-step-x) * ${p.x}); top: calc(var(--ist-hive-step-y) * ${p.y}); --ring: ${ring};" `
        + `data-ring="${ring}"` + (ring === 1 ? ` data-side="${side}"` : '') + (isFocus ? ' data-focus="1"' : '');
      if (item.kind !== 'ghost') {
        back += `<svg class="ist-hive-back" ${meta} viewBox="${HIVE_FLAT_VB}" aria-hidden="true">`
          + `<use href="#ist-hive-flat"/></svg>`;
      }
      if (item.kind === 'me') return hiveMeCellHTML(opts, meta, t);
      if (item.kind === 'member') {
        // Named only if they are touching the reader — see nameCells above.
        // Every member is named ON their hexagon, at any distance: the whole
        // petek (the logo) shows everybody, and a hexagon with no name on it
        // there was a shape nobody could read.
        const nameSide = 'in';
        // Where they stand in their own day, printed under the name. It
        // lands a moment after the map does (see loadHiveStatus) and the
        // grid is simply re-rendered — the label is out of flow, so
        // nothing on the plane moves when it arrives.
        const status = status_.get(String(item.member.member_id)) || null;
        const picked = opts.selected && opts.selected === String(item.member.member_id);
        const mid = String(item.member.member_id);
        const poke = pokes_.get(mid) || null;
        let shake = false;
        if (poke && poke.in_at && shaken_ && !shaken_.has(mid)) { shaken_.add(mid); shake = true; }
        return hiveMemberCellHTML(item.member, meta, nameSide, status, t, picked, poke, shake);
      }
      if (item.kind === 'hidden') return hiveHiddenCellHTML(meta);
      if (item.kind === 'ghost') {
        const band = Math.min(ring, HIVE_FIELD_RING_LAST);
        field[band] = (field[band] || '') + hiveGhostCellHTML(meta);
        return '';
      }
      return hiveEmptyCellHTML(item.dir, meta, (open && open.dir === item.dir) ? open : null, t);
    }).join('') + Object.keys(field).map(band =>
      `<div class="ist-hive-field" data-ring="${band}" style="--ring: ${band};">${field[band]}</div>`).join('');

    const w = `calc(var(--ist-hive-step-x) * ${maxX - minX} + var(--ist-hive-cell-w))`;
    const h = `calc(var(--ist-hive-step-y) * ${maxY - minY} + var(--ist-hive-cell-h))`;
    // One copy of the drawn hexagon for the whole plane; every ghost is a
    // <use> of it (see hiveGhostCellHTML). Inside the plane rather than
    // the document so it leaves with the mount -- Hane is re-mounted on
    // every entry, and a <defs> left behind in the body would be a second
    // element claiming the same id.
    const defs = `<svg class="ist-hive-defs" width="0" height="0" aria-hidden="true" focusable="false">`
      + `<defs><path id="ist-hive-hex" d="${HIVE_HEX_PATH}" fill-rule="evenodd"/>`
      + `<path id="ist-hive-hex-solid" d="${HIVE_HEX_SOLID}"/>`
      + `<path id="ist-hive-flat" d="${HIVE_FLAT_PATH}"/></defs></svg>`;
    return `
      <div class="ist-hive" id="po-hive-view">
        <div class="ist-hive-plane" id="po-hive-plane" style="width: ${w}; height: ${h};">${defs}<div class="ist-hive-backing">${edge}${back}</div>${html}</div>
      </div>
    `;
  }

  // ── What the current depth says on <html> ──
  // Three classes, written on the root rather than on the page, because
  // what reacts to them is not this file's: the kept-events column
  // beside the petek (anahane.html's own #events-panel) only belongs to
  // the middle depth -- the reader's six neighbours are the ones a kept
  // event's verdict is even about. A class rather than a DOM reference
  // across the script boundary: the petek page never needs to know the
  // column exists.
  //
  // Two classes for that one fact rather than one, and the rule that
  // quiets the column is written on the OFF state (see anahane.html): a
  // class that never lands -- profile-card.js still loading, a page
  // entered by a route that never mounted the petek, an exception in the
  // middle of a render -- must leave the column READABLE, not blank.
  // `:not(mid)` failed the other way round, and a column that has
  // quietly gone invisible looks exactly like one with nothing in it.
  // Passing a null level here is that state said out loud: neither class
  // on, column readable (see unmountHivePage).
  //
  // And the outermost depth, for the same reason the other way round:
  // that depth is the whole shape, so the drawing is let out of its
  // window there and runs off every edge of the screen -- under the
  // events column, past the tab bar -- instead of stopping in mid-air
  // with bare paper past it (see .ist-hive's overflow in
  // profile-card.css and anahane.html's own main). The window itself is
  // unchanged, so what the drawing is scaled to and where the reader
  // stands in it are exactly what they were: only the clip is lifted.
  //
  // They outlive the page they were set on -- <html> is not swapped by a
  // virtual navigation -- so the mount sets them up front and the
  // unmount clears them, neither of which has a state to read a level
  // off. That is why this is a function of a level and not of a state.
  function paintHiveDepthClasses(standing) {
    const root = document.documentElement;
    // With one depth these say only whether a petek is standing at all:
    // mid while it is, neither while it is not. `ist-hive-offmid` is
    // kept and never set -- anahane.html quiets its events column on
    // that class precisely so a class that never lands leaves the
    // column READABLE (see the note that follows), and a rule written
    // the other way round would blank it for good now that nothing
    // ever sets it. `ist-hive-all` was the whole shape's and is parked
    // with it.
    root.classList.toggle('ist-hive-mid', !!standing);
    root.classList.remove('ist-hive-offmid');
    root.classList.remove('ist-hive-all');
  }

  // Puts the page into the one depth there is: which cells are drawn
  // (a cell may stand no further out than HIVE_RING_CEILING) and which
  // of them answer a press. It never rebuilds anything -- the drawing
  // is one set of nodes, and this is a fade rather than a re-render.
  //
  // THE SEATS ARE LIVE HERE. They used to be the outermost depth's
  // alone, and below it every cell was `disabled` -- a hexagon that
  // answers a press by doing nothing being worse than one that plainly
  // does not answer. That depth is parked, so the rule is simply gone:
  // the only cells that do not answer are the ones standing further out
  // than the drawing reaches.
  function applyHiveLevel(state) {
    const mount = document.getElementById('po-hive-mount');
    const page = document.getElementById('po-hive-page');
    if (page) page.classList.toggle('ist-hive-whole', _hiveWhole);
    const ceiling = hiveCeiling();
    // A ring is drawn when it is inside the ceiling AND, while the whole
    // shape's chain is still running, its turn has come (hiveRingDue).
    const away = (ring) => ring > ceiling || !hiveRingDue(ring);
    if (mount) mount.querySelectorAll('.ist-hive-field').forEach(band => {
      band.classList.toggle('ist-hive-away', away(parseInt(band.dataset.ring, 10) || 0));
    });
    if (mount) mount.querySelectorAll('.ist-hive-back').forEach(b => {
      b.classList.toggle('ist-hive-away', away(parseInt(b.dataset.ring, 10) || 0));
    });
    if (mount) mount.querySelectorAll('.ist-hive-cell:not(.ist-hive-ghost)').forEach(cell => {
      const ring = parseInt(cell.dataset.ring, 10) || 0;
      const isAway = away(ring);
      cell.classList.toggle('ist-hive-away', isAway);
      if (cell.tagName === 'BUTTON') cell.disabled = isAway;
    });
  }

  // ── The petek arrives in three beats ──
  // Rather than the whole grid fading in as one rectangle: the reader's
  // own hexagon first, then the ring touching them, then their names.
  // The stages are three classes stepped in JS rather than one class
  // with per-cell transition-delays, because the delays have to survive
  // being armed while the layer carrying the petek is itself still
  // fading in (Proje's slide-12 lane walk does exactly that) -- and a
  // delay that runs out under a layer nobody can see yet is a beat the
  // reader never sees.
  //
  // Arming and playing are separate for the same reason: the walk onto
  // Hane asks for the reveal when it *starts* (so the cells are held
  // back for the whole of it and nothing has to be flashed out) and
  // plays it when it lands. Everything else does both at once.
  // The two gaps are not the same length: the reader's own hexagon is one
  // shape and the ring is six, so waiting as long for the ring as for the
  // names reads as a pause rather than as a beat.
  const HIVE_REVEAL_BEAT = 80;    // you -> the ring touching you
  const HIVE_REVEAL_BEAT_2 = 160; // the ring -> their names
  const HIVE_REVEAL_HOLD = 1600;  // an armed reveal nobody played is played anyway
  const HIVE_WALK_HOLD = 6000;    // the same, for a hold a lane walk owns (holdHivePage)

  function armHiveReveal(state, page, holdMs) {
    if (!page || page.classList.contains('ist-hive-reveal')) return;
    // ── The hold is SNAPPED, never transitioned into ──
    // The cells are standing at full strength when a reveal is armed, so
    // holding them back through the same 260ms transition the beats use
    // fades the whole petek OUT -- and on Proje that fade-out runs while
    // the layer carrying it is fading IN, which is the entire shape
    // showing itself faintly before the reader's own hexagon has even
    // arrived. So the held state lands with no transition at all and the
    // transition is put back on the next frame, in time for the beats.
    page.classList.add('ist-hive-reveal', 'ist-hive-reveal-arm');
    // Committed now, so the first beat has something to interpolate
    // from: adding the held state and the first stage in one style pass
    // leaves nothing for the transition -- the same reason IstSheet.open
    // reads a style back before its own .open class lands.
    void page.offsetWidth;
    requestAnimationFrame(() => page.classList.remove('ist-hive-reveal-arm'));
    state.hiveRevealPlayed = false;
    clearTimeout(state.hiveRevealHoldTimer);
    // A reveal that was armed and never played would hold the petek
    // hidden for good -- an interrupted walk must not cost the reader
    // the drawing. A caller that holds it for the length of a walk
    // (holdHivePage) owns the release and passes a much longer fallback:
    // the usual one running out under a slow drag would play the reveal
    // half way through the fade-in, and the landing's own reveal would
    // then play it a second time.
    state.hiveRevealHoldTimer = setTimeout(() => playHiveReveal(), holdMs || HIVE_REVEAL_HOLD);
  }

  function clearHiveReveal(state, page) {
    clearTimeout(state.hiveRevealHoldTimer);
    clearTimeout(state.hiveRevealTimer);
    (state.hiveRevealTimers || []).forEach(clearTimeout);
    state.hiveRevealTimers = [];
    page.classList.remove('ist-hive-reveal', 'ist-hive-reveal-arm',
                          'ist-hive-reveal-0', 'ist-hive-reveal-1',
                          'ist-hive-reveal-2');
  }

  // ── Held for the length of a walk onto the petek ──
  // Proje's middle lane fades the petek in as the reader walks onto it
  // and remounts it on landing, and the remount plays the reveal. Without
  // a hold the cells stood at full strength for the whole fade-in (they
  // were left that way by the last reveal) and were then snapped out and
  // revealed again: the grid showed itself, vanished to the reader's own
  // hexagon, and came back -- the entrance played twice. So the walk
  // holds the drawing back the moment the lane starts to appear, and the
  // landing's reveal is the only one. Whatever was left of a previous
  // reveal is cleared first, since a walk back inside its tail would
  // otherwise find the class on and hold nothing.
  function holdHivePage() {
    const page = document.getElementById('po-hive-page');
    if (!page || !_hive) return;
    if (page.classList.contains('ist-hive-waiting')) return;
    clearHiveReveal(_hive, page);
    armHiveReveal(_hive, page, HIVE_WALK_HOLD);
  }

  // The walk was abandoned before it landed: put the drawing back. Only
  // ever called with the lane out of sight, so nothing is seen to snap.
  function releaseHivePage() {
    const page = document.getElementById('po-hive-page');
    if (!page || !_hive) return;
    if (_hive.hiveRevealPlayed) return;
    clearHiveReveal(_hive, page);
  }

  function playHiveReveal() {
    const page = document.getElementById('po-hive-page');
    const state = _hive;
    if (!page || !state) return;
    if (!page.classList.contains('ist-hive-reveal')) return;
    if (state.hiveRevealPlayed) return;
    state.hiveRevealPlayed = true;
    clearTimeout(state.hiveRevealHoldTimer);
    const beat = (n, ms) => setTimeout(() => {
      if (document.getElementById('po-hive-page') === page) page.classList.add('ist-hive-reveal-' + n);
    }, ms);
    // Two frames, not one: an arm in this same tick (hiveRevealFirst does
    // exactly that) still has its no-transition class on for the frame
    // after it, and a first beat landing inside that frame would snap on
    // instead of fading.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (document.getElementById('po-hive-page') !== page) return;
      page.classList.add('ist-hive-reveal-0');           // you
      state.hiveRevealTimers = [
        beat(1, HIVE_REVEAL_BEAT),                        // the people touching you
        beat(2, HIVE_REVEAL_BEAT + HIVE_REVEAL_BEAT_2),   // who they are
      ];
    }));
    clearTimeout(state.hiveRevealTimer);
    state.hiveRevealTimer = setTimeout(() => {
      page.classList.remove('ist-hive-reveal', 'ist-hive-reveal-arm',
                            'ist-hive-reveal-0', 'ist-hive-reveal-1',
                            'ist-hive-reveal-2');
    }, HIVE_REVEAL_BEAT + HIVE_REVEAL_BEAT_2 + 500);
  }

  // Both at once: the drawing is already on the screen and there is
  // nothing to wait for (see loadHive's first draw).
  function hiveRevealFirst(state, page) {
    armHiveReveal(state, page);
    playHiveReveal();
  }

  // ── Arriving on the petek without remounting it ──
  // The petek is mounted once and then kept: Proje's own mountPetek
  // refuses to REmount a standing one, because that would pull the
  // drawing out from under a reader who is already in it. But arriving on
  // it is arriving whether or not anything was rebuilt, and the reveal
  // belongs to the arrival rather than to the mount -- so a page that owns
  // a walk onto it asks for it here. A reveal already running is left
  // alone, and a page that isn't there is not an error: the caller has no
  // way to know the petek's state and shouldn't have to.
  //
  // On project.html nothing calls this any more: the petek is behind the
  // logo there and every OPENING remounts, so the mount's own
  // hiveRevealFirst is the arrival. anahane.html (a parts-bin page) still
  // walks onto it as a lane, which is what this is for.
  function revealHivePage() {
    const page = document.getElementById('po-hive-page');
    if (!page || !_hive) return;
    // Nothing has landed yet: this mount is still holding the drawing
    // back (see ist-hive-waiting), and loadHive reveals it when it does.
    if (page.classList.contains('ist-hive-waiting')) return;
    armHiveReveal(_hive, page);
  }

  // ── Pressing a member ──
  // One member is named on the bar at a time, and pressing the one that
  // is already named puts your own name back — the same toggle every
  // other hexagon on this page answers a press with. The name is read
  // off the map row rather than the DOM: the caption beside a hexagon is
  // only printed at the middle depth, and this is the outermost.
  function pickHiveMember(state, id) {
    const cells = (state.hive && state.hive.cells) || [];
    const member = cells.find(c => String(c.member_id) === id) || null;
    // A window with no top bar (a parts-bin page on a desktop, see mount;
    // project.html carries the bar at every width) has nowhere to put
    // their name, so the press does the second step's work straight away
    // rather than turning a hexagon red and leading nowhere. One press
    // instead of two, because the step in between has no home here.
    if (!document.getElementById('ist-pc-me')) {
      if (member) openMemberSheet(id);
      return;
    }
    const next = state.hiveSelected === id ? null : id;
    state.hiveSelected = next;
    setBarMember(next ? member : null);
    paintHivePicked(state);
  }

  // ── Pressing anywhere else puts your own name back ──
  // Picking a member used to be undone only by pressing that same hexagon
  // again, which nobody finds. A press on anything that is not another
  // member's hexagon, nor the bar carrying their name (that press opens
  // their profile), steps back out. One listener for the module, guarded
  // by the live state, so it is inert on every page that has no petek
  // standing and needs no unbinding when a page is swapped.
  document.addEventListener('click', (e) => {
    const st = _hive;
    if (!st || !st.hiveSelected) return;
    if (!document.getElementById('po-hive-mount')) return;
    const t = e.target;
    if (!t || !t.closest) return;
    // Another member is pickHiveMember's to toggle; the bar is the second
    // step of the gesture; the profile sheet opened from it is a surface.
    if (t.closest('.ist-hive-cell[data-member-id]')) return;
    if (t.closest('#ist-pc-me, #ist-pc-mount, .ist-sheet-overlay, #member-sheet')) return;
    st.hiveSelected = null;
    setBarMember(null);
    paintHivePicked(st);
  }, true);

  // The page is the drawing, and nothing else. There was a dock along the
  // foot carrying whatever was tapped; both halves of the exchange live
  // inside the hexagons they belong to now (the seat's code in the seat,
  // the field that takes a code in you), so the bar had nothing left to
  // hold and the petek gets the whole page back.
  function hiveHTML(opts) {
    return hiveGridHTML(opts);
  }

  // ── The petek's own little render/fetch loop ──
  // It re-renders in place (into #po-hive-mount) rather than through
  // renderOverlayBody, so opening a hexagon or closing it again doesn't
  // rebuild the rest of the profile page under it.
  function hiveMountHTML() {
    return `<div id="po-hive-mount"></div>`;
  }

  // ── Fitting the grid into a page that never resizes ──
  // The window is whatever room the page has (see .ist-hive-page in
  // profile-card.css) and the petek grows without asking it. So the
  // drawing is scaled to fit that room, centred on the caller's own cell
  // — and when it would have to shrink past legibility it is left at
  // that floor and dragged instead.
  function fitHive(state) {
    const view = document.getElementById('po-hive-view');
    const plane = document.getElementById('po-hive-plane');
    if (!view || !plane) return;
    // The point the drawing is centred and scaled about: the reader, or
    // the member it is drawn around (setHiveFocus).
    const me = plane.querySelector('.ist-hive-cell[data-focus]') || plane.querySelector('.ist-hive-me');
    if (!me) return;

    const vw = view.clientWidth;
    // ── And the room the page keeps at the foot of the window ──
    // On a phone the foot of this band carries Hane's events strip, laid
    // over the drawing rather than standing in a row of its own (see
    // .col-left in anahane.html), and a card opened in it grows upward.
    // That room is reserved here, so the drawing is fitted to what is
    // left above it AND stands on top of it: an open card can never come
    // up over the people, whatever size the honeycomb happens to be
    // drawn at on this screen. It replaces a flat lift, which was a
    // guess at one screen's fit and stopped clearing the card the moment
    // the drawing resolved a little larger than the screen it was
    // guessed on. It is the OPEN height that is reserved, since that is
    // the one the drawing has to clear; the resting height
    // (--ist-hive-reserve-rest) was what the old centred pose was taken
    // against and is not read any more -- the petek stands on the floor
    // of the band now rather than being centred in what the shut strip
    // leaves (see offsetY).
    const openReserve = hiveBandReserve('--ist-hive-reserve');
    const reserve = openReserve;
    const vhFull = view.clientHeight;
    const vh = vhFull - reserve;
    // The grid is drawn before the page is unhidden, so the first
    // measurement is a screenful of zeroes. Wait for a frame that has
    // real numbers in it rather than leaving the plane hanging off the
    // middle of a window it was never measured against — bounded, so a
    // page swiped away before it ever laid out doesn't leave a frame loop
    // behind.
    if (!vw || !vh || !plane.offsetWidth || !plane.offsetHeight) {
      // Nothing has laid out yet. This used to re-ask on the next frame,
      // up to 30 times -- half a second of blank paper on the app's
      // landing page, and on a slow first load it could run out of tries
      // and simply give up. The observer below is told when the boxes
      // become real, so there is nothing to poll for: return, and be
      // called back.
      watchHiveBox(state);
      return;
    }

    const cx = me.offsetLeft + me.offsetWidth / 2;
    const cy = me.offsetTop + me.offsetHeight / 2;
    // Before the names are measured below, so they are measured at the
    // size they will actually be drawn at.
    fitHiveWords(plane);

    // What has to fit is what is actually *drawn* at this level, not the
    // plane's own box: the plane is sized for the whole map at every
    // depth (the cells never move, they only fade), so measuring it would
    // hand level 0 the room a hundred-member petek needs and draw the one
    // hexagon on it the size of a stamp. So the visible cells are
    // measured, and the names with them where they are printed — a name
    // hangs outside the plane's box, and the outermost one is exactly
    // what a window fitted to the cells alone would clip.
    //
    // Filtered by each cell's own data-ring rather than by
    // .ist-hive-away: a plain ring comparison is what tells "the six
    // touching the reader" apart from the whole transparent field drawn
    // around them, and the field is most of the nodes on the plane.
    let minL = cx, maxR = cx, minT = cy, maxB = cy;
    // The foot of everything DRAWN, which can be further down than the
    // fitted box when a guest list runs past one ring (hiveFitCeiling):
    // the drawing still stands on its floor with nobody cut off below.
    let footB = cy;
    // Whatever hangs outside a cell's own box on this level and still has
    // to be on the paper: a member's name, and the avatar arrows at the
    // depth that shows them. A capital with letter-spacing after it
    // paints a little past its own box, so the track is not quite the
    // ink: fit the wider of the two, and leave a breath after it —
    // anything whose far edge lands exactly on the window's edge reads
    // as clipped rather than fitted.
    // No names are drawn on the whole shape, so none are fitted.
    const outriders = (cell) => (_hiveWhole ? [] : [...cell.querySelectorAll('.ist-hive-name')]);
    // The ceiling caps this at 7 cells (the
    // ghost field's hundreds of cells all sit well past it), so this
    // never becomes the offsetLeft/offsetTop reflow storm a real
    // "measure the whole filled field" pass would be.
    plane.querySelectorAll('.ist-hive-cell, .ist-hive-picker').forEach(cell => {
      const ring = parseInt(cell.dataset.ring, 10) || 0;
      // On the whole shape everybody is measured and none of the field:
      // the scale is pinned (setHiveWhole), so what is measured decides
      // only whether the drawing can be panned -- and the field runs off
      // every edge by design. Measured, it made every whole shape
      // pannable, and that class flips `cursor`, an INHERITED property:
      // the toggle re-styled every hexagon on the plane (~1000 nodes) on
      // the very frame the shape opened and again when it closed.
      if (_hiveWhole) {
        if (cell.classList.contains('ist-hive-ghost')) return;
      } else if (ring > hiveCeiling()) return;
      // A box with no size reports its offsets as zero — measured, it
      // would drag the required box out to the plane's own origin and
      // shrink the drawing to fit something nobody can see.
      if (!cell.offsetWidth) return;
      const l = cell.offsetLeft, t = cell.offsetTop;
      if (t + cell.offsetHeight > footB) footB = t + cell.offsetHeight;
      if (!_hiveWhole && ring > hiveFitCeiling()) return;
      if (l < minL) minL = l;
      if (l + cell.offsetWidth > maxR) maxR = l + cell.offsetWidth;
      if (t < minT) minT = t;
      if (t + cell.offsetHeight > maxB) maxB = t + cell.offsetHeight;
      outriders(cell).forEach(el => {
        const left = l + el.offsetLeft;
        const w = Math.max(el.offsetWidth, el.scrollWidth) + HIVE_NAME_BREATH;
        if (left - HIVE_NAME_BREATH < minL) minL = left - HIVE_NAME_BREATH;
        if (left + w > maxR) maxR = left + w;
      });
    });

    // And what has to fit is not that box either, but the box it needs
    // *around the reader*: they stay in the middle of the window, so a
    // petek that has grown out to one side only is still asking for that
    // much room on both. Fitting the raw box instead leaves the far side
    // clipped by a window the arithmetic had just called roomy.
    const reqW = 2 * Math.max(cx - minL, maxR - cx);
    const reqH = 2 * Math.max(cy - minT, maxB - cy);
    // Each level has a ceiling of its own: the drawing grows as the
    // reader comes in toward themselves, which is what makes the three
    // depths read as one zoom rather than as three filters. The
    // outermost level shares the middle depth's ceiling AND its box
    // (ringCeiling above), so it always resolves to the exact number the
    // middle depth is actually drawn at on this window — not the ceiling
    // itself, which the middle depth often can't reach at all (six
    // names routinely leave a phone clamped well under 1.5x) and the
    // outermost level has to match rather than re-decide on its own.
    // The height it is fitted to is the window LESS the gap the drawing's
    // foot stands above (HIVE_CARD_GAP, see offsetY below): fitted to the
    // whole window and then lifted by that gap, a drawing bound by height
    // ran off the top by exactly that much -- invisible on a phone, where
    // the width binds first, and the top row clipped in half on a short
    // window like the desktop's band.
    const gap = hiveFootGap(view);
    let scale = Math.max(HIVE_MIN_SCALE, Math.min(HIVE_ZOOM, vw / reqW, (vh - gap) / reqH));
    // Pinned while the whole shape is up or going (see setHiveWhole).
    const anchor = _hiveAnchor;
    if (anchor) scale = anchor.scale;

    // Scaling about the caller's own cell and then hanging that point off
    // the middle of the window keeps them in the middle at any scale —
    // and the pan, when there is one, is a plain offset from there.
    const pan = state.hivePan || { x: 0, y: 0 };
    // Where the reader stands in the window: centred in what the strip
    // leaves when it is shut -- and no lower than the point at which the
    // foot of the drawing would meet a card standing open (the strip's
    // opened height, plus a little paper). The first is where the petek
    // wants to be; the second is the promise that nothing lands on it.
    const belowMe = (Math.max(maxB, footB) - cy) * scale;
    // ── The petek stands at the FOOT of its window ──
    // It used to be centred in the band the strip leaves when it is
    // shut, clamped to whatever kept an open card off it. A drawing
    // that is mostly empty paper above the reader, centred, put the
    // people in the middle of the screen with a screenful of nothing
    // over them; standing the whole shape on the floor of the band puts
    // it where a thumb is, under the reading. So the clamp IS the
    // resting place now: the foot of the drawing comes to rest exactly
    // on top of whatever the page has reserved at the bottom of the
    // window (Hane's events strip), with a card's
    // gap of paper between. The reader is still the fixed point
    // horizontally and still the point everything is scaled about; only
    // the line they stand on has moved.
    // The whole shape grows out in every direction, so there the reader
    // stands in the middle of the window instead (see _hiveWhole).
    let offsetX = 0;
    let offsetY = _hiveWhole ? 0 : (vhFull - reserve - gap) - vhFull / 2 - belowMe;
    if (anchor) {
      // Wherever the window now is, put the reader back on the exact
      // screen point they were on when the whole shape was opened.
      const vr = view.getBoundingClientRect();
      offsetX = anchor.x - (vr.left + vw / 2);
      offsetY = anchor.y - (vr.top + vhFull / 2);
    }
    // ── How far the whole shape can be dragged up and down ──
    // Only as far as there is somebody to bring in: a row standing past the
    // window's top or foot. A petek that shows everybody has no give at all,
    // so a pull over it is a change of floor and nothing moves (it used to
    // slide with the finger and spring back). A row only grazing an edge is
    // seen well enough and does not count.
    let panUp = Math.max(0, (reqH * scale - vh) / 2), panDown = panUp;
    if (_hiveWhole) {
      const meY = vhFull / 2 + offsetY;
      const graze = me.offsetHeight * scale * 0.3;
      const above = HIVE_CAPTION_H - (meY - (cy - minT) * scale);
      const below = meY + belowMe - vhFull;
      panDown = above > graze ? above + 12 : 0;
      panUp = below > graze ? below + 12 : 0;
    }
    state.hiveFit = { panUp, panDown, scale, cx, cy, vw, vh, reqW, reqH, offsetX, offsetY, vwFull: view.clientWidth, vhFull: view.clientHeight };
    plane.style.transformOrigin = `${cx}px ${cy}px`;
    // ── A fresh plane is placed, not animated into place ──
    // The plane carries the zoom between depths (a 520ms transform
    // transition, see profile-card.css), and that is right when the
    // drawing that is already on screen is being re-fitted: a level
    // change, a drag settling, the window resizing.
    //
    // But renderHive rebuilds the mount's markup, so after every
    // re-render this is a **brand-new node** whose transform is still
    // `none` — and the measurements above have already resolved its
    // style, so the transition has a start value and animates the whole
    // petek from full size down to its fitted scale. Every press of a
    // hexagon re-renders, so every press made the entire drawing zoom:
    // one hexagon was pressed and all of them appeared to answer.
    //
    // A node this has never fitted has nothing to animate *from* — not
    // even on a level change, where the old scale belonged to a node
    // that no longer exists — so it is placed outright.
    // An anchored fit is placed, never animated: it lands in the same
    // frame as the window change it answers, and the two cancel out.
    // A glide (the whole shape closing over a pan, see setHiveWhole) is the
    // one anchored fit that animates: the window is not moving under it.
    const glide = !!state.hiveFitGlide && state.hiveFitNode === plane;
    state.hiveFitGlide = false;
    const fresh = !glide && (state.hiveFitNode !== plane || !!anchor || !!state.hiveFitPlace);
    state.hiveFitPlace = false;
    state.hiveFitNode = plane;
    // Cleared here rather than never set: the drag below turns the
    // transition off so the plane keeps up with the finger, and this is
    // the one place that knows the drag is over.
    plane.style.transition = fresh ? 'none' : '';
    plane.style.transform = `translate(${pan.x + offsetX}px, ${pan.y + offsetY}px) scale(${scale})`;
    plane.style.marginLeft = `${-cx}px`;
    plane.style.marginTop = `${-cy}px`;
    // Panning is only offered when the fit had to give up: a grid that
    // fits has nowhere to go, and a page that slides under the finger
    // for no reason reads as broken. The outermost level never offers
    // it even though it always overflows by design (see the scale
    // comment above) — it is meant to be looked at, filled edge to edge
    // and cut off at them, not dragged around inside.
    const pannable = (reqW * scale > vw + 1) || (_hiveWhole ? !!(panUp || panDown) : reqH * scale > vh + 1);
    view.classList.toggle('ist-hive-pannable', pannable);
    if (!pannable && (pan.x || pan.y)) {
      state.hivePan = { x: 0, y: 0 };
      plane.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
    }
    // Commit the placement above as this node's starting point before
    // handing the transition back to the stylesheet, so the next fit of
    // this same plane — a level change, a drag — does animate.
    if (fresh) {
      void plane.offsetWidth;
      plane.style.transition = '';
    }
    watchHiveBox(state);
    // Said out loud, for a page that shapes the WINDOW around the drawing
    // (project.html's home screen starts it under the coast, and needs the
    // drawing's own outline to know how high that can be). Only ever says
    // a fit happened; the page decides whether that moves anything.
    document.dispatchEvent(new CustomEvent('ist-hive-fit'));
  }

  // ── Being told the window has a size, instead of asking every frame ──
  // One observer for the life of a mount, watching both boxes fitHive
  // measures. It covers three things that used to need three mechanisms:
  // the first layout arriving (the retry loop above), the window changing
  // size, and the page's own box changing for reasons the window knows
  // nothing about -- Hane's events strip opening, the level clip lifting.
  //
  // Guarded against re-fitting for a size it has already fitted, because
  // fitHive writes to the plane and an observer that reacted to its own
  // output would spin.
  function watchHiveBox(state) {
    if (typeof ResizeObserver !== 'function') {
      // No observer to lean on: fall back to the old frame poll, bounded
      // exactly as it was.
      const tries = (state.hiveFitTries || 0) + 1;
      state.hiveFitTries = tries;
      if (tries < 30) requestAnimationFrame(() => fitHive(state));
      return;
    }
    const view = document.getElementById('po-hive-view');
    const plane = document.getElementById('po-hive-plane');
    if (!view || !plane) return;
    // renderHive replaces the mount's markup, so these are NEW nodes every
    // time it runs and whatever was being watched before is detached --
    // and a detached node never resizes again. A plain "am I already
    // observing?" guard therefore leaves the observer watching a node
    // nobody can see, which is silent: nothing throws, the petek simply
    // never fits. So the nodes are compared, not the observer's existence.
    if (state.hiveBoxObserver && state.hiveBoxNode === view) return;
    if (state.hiveBoxObserver) state.hiveBoxObserver.disconnect();
    const ro = new ResizeObserver(() => {
      if (state !== _hive) { ro.disconnect(); return; }
      const v = document.getElementById('po-hive-view');
      if (!v) { ro.disconnect(); state.hiveBoxObserver = null; return; }
      const fit = state.hiveFit;
      if (fit && fit.vwFull === v.clientWidth && fit.vhFull === v.clientHeight) return;
      fitHive(state);
    });
    ro.observe(view);
    ro.observe(plane);
    state.hiveBoxObserver = ro;
    state.hiveBoxNode = view;
  }

  // ── Whose petek is drawn ──
  // By default the reader's own. An evening's card asks for its kefil's
  // instead (project.html, renderHomeCard): the guest list of an evening
  // is the people around whoever stands behind it. Only a member standing
  // on the reader's own map, or the reader themselves (their own plan),
  // can be drawn around -- anybody else (a city evening's kefil on another
  // petek) leaves the petek as it was. Never on the whole shape.
  //
  // ── And as far out as the evening travels ──
  // A plan put up for "Peteğimin peteği" reaches two bonds out, so its
  // guest list draws two rings around the kefil; one put up for İstanbul
  // (the big petek) draws everybody on the map. Anything else (a plan
  // for the kefil's own petek, a city evening) stays the six touching
  // them. Rings on the grid ARE the reach (db/petek_no_bonds.sql): it is a drawing of
  // who is around the kefil, and the RSVP colours on it are still only
  // the ones the reader is allowed to see.
  let _hiveFocusId = null;
  let _hiveFocusReach = 1;   // 1, 2, or Infinity (the whole map)
  function hiveFocusCell(state) {
    if (!_hiveFocusId || _hiveWhole || !state || !state.hive) return null;
    // The reader is never in hive_map()'s cells: they stand at (0,0). A
    // plan of their own has THEM as its kefil, and its reach still counts.
    if (hiveFocusIsMe(state)) return { q: 0, r: 0, id: _hiveFocusId, rings: hiveFocusRings(state) };
    const c = (state.hive.cells || []).find(x => String(x.member_id) === String(_hiveFocusId));
    return c ? { q: c.q, r: c.r, id: c.member_id, rings: hiveFocusRings(state) } : null;
  }
  function hiveFocusIsMe(state) {
    return !!(state && state.user && _hiveFocusId && String(state.user.id) === String(_hiveFocusId));
  }
  // How many rings the guest list draws. "The whole map" is resolved to
  // the ring of the furthest member from the kefil, so the field of empty
  // places beyond them is never what the drawing is fitted to.
  function hiveFocusRings(state) {
    if (_hiveFocusReach !== Infinity) return Math.max(HIVE_RING_CEILING, _hiveFocusReach);
    const cells = (state && state.hive && state.hive.cells) || [];
    const f = hiveFocusIsMe(state) ? { q: 0, r: 0 }
      : cells.find(x => String(x.member_id) === String(_hiveFocusId));
    if (!f) return HIVE_RING_CEILING;
    let max = hiveRing(-f.q, -f.r);   // the reader, at (0,0)
    cells.forEach(c => { max = Math.max(max, hiveRing(c.q - f.q, c.r - f.r)); });
    return Math.max(HIVE_RING_CEILING, max);
  }
  // Answers whether the petek is now drawn around them. opts.reach is a
  // plan's own reach ('petek' | 'petek2' | 'istanbul'); absent, one ring.
  function setHiveFocus(memberId, opts) {
    const id = memberId ? String(memberId) : null;
    const r = opts && opts.reach;
    const reach = r === 'istanbul' ? Infinity : r === 'petek2' ? 2 : 1;
    if (id === _hiveFocusId && reach === _hiveFocusReach) return !!(_hive && hiveFocusCell(_hive));
    const was = !!(_hive && hiveFocusCell(_hive));
    _hiveFocusId = id;
    _hiveFocusReach = id ? reach : 1;
    const now = !!(_hive && hiveFocusCell(_hive));
    if (_hive && (was || now)) renderHive(_hive);
    return now;
  }

  function renderHive(state) {
    const mount = document.getElementById('po-hive-mount');
    if (!mount) return;
    const t = (k) => (state.I18N && state.I18N.t) ? state.I18N.t(k) : k;
    mount.innerHTML = hiveHTML({
      profile: state.profile,
      avatarUrl: state.avatarUrl, avatarHair: state.avatarHair, avatarHat: state.avatarHat,
      avatarAccessory: state.avatarAccessory, avatarShirt: state.avatarShirt,
      displayName: state.hiveDisplayName || '',
      hive: state.hive, open: state.hiveOpen, selected: state.hiveSelected || null, t,
      pokeShaken: _pokeShaken,
      focus: hiveFocusCell(state),
    });
    applyHiveLevel(state);
    fitHive(state);
    wireHiveEvents(state);
    // A render rebuilds every cell, so an evening's guest list painted on
    // the old ones has to be put back on the new ones.
    applyHiveEventStates();
  }

  // ── The map has landed ──
  // The page under the petek may want to know where everybody on it
  // lives (project.html lights its friends' districts on the map), and it
  // must not reach into this module's state for it. So every time a map
  // arrives it is announced, and hiveMapCells() answers for one that
  // arrived before the page was listening.
  function announceHiveMap(state) {
    const cells = (state && state.hive && state.hive.cells) || [];
    const me = state && state.user ? state.user.id : null;
    // hive_map() leaves the caller out (it is everybody else, relative to
    // them), so where the reader lives comes from their own profile.
    const meNb = state && state.profile ? state.profile.neighborhood || null : null;
    try {
      document.dispatchEvent(new CustomEvent('ist-hive-map', { detail: { cells, me, meNb, loaded: true } }));
    } catch (e) {}
  }
  function hiveMapCells() {
    const st = _hive || null;
    return {
      cells: (_hiveMap && _hiveMap.cells) || [],
      me: st && st.user ? st.user.id : null,
      meNb: st && st.profile ? st.profile.neighborhood || null : null,
      // Whether a map has landed at all: no cells can mean "not fetched
      // yet" or "attached to nobody", and a reader of this cannot tell
      // which from the cells alone.
      loaded: !!_hiveMap,
    };
  }

  // Both calls are best-effort: before db/hive_lattice_v4.sql has been
  // run the RPCs simply aren't there, and the petek should still draw
  // (your own hexagon with six free sides, no code) rather than the page
  // failing to open.
  // The last map any mount of this page fetched, kept across virtual
  // navigations (mountHivePage seeds the next mount from it).
  let _hiveMap = null;

  // The map, and the places on it the reader is not shown who stands in
  // (members either side has blocked, db/plan_reports_blocks_v2_petek.sql).
  // The second is best-effort: a database without the migration has no
  // such function and simply has nothing hidden.
  async function fetchHiveMap(sb) {
    const [map, hid] = await Promise.all([
      sb.rpc('hive_map'),
      sb.rpc('hive_hidden_cells').then(r => r, () => ({ data: null })),
    ]);
    return { data: map.data, hidden: (hid && !hid.error && hid.data) || [] };
  }

  async function loadHive(state) {
    state.hiveLoaded = true;
    const { data, hidden } = await fetchHiveMap(state.sb);
    // Not this page any more: a swipe away and back mounts a fresh state
    // while this call is still in flight, and the loser must not paint
    // its own (captionless, differently-levelled) petek into the winner's
    // page -- which is what left neighbours uncaptioned and, where the
    // reader had left this page at another depth, the events column
    // hidden with it. renderHive draws by id, so nothing about the swap
    // stops it.
    if (state !== _hive) return;
    state.hive = Object.assign({}, state.hive, { cells: data || [], hidden });
    // Kept for the next mount of this page, so a swipe back to Hane
    // draws the petek it left rather than the reader alone for a beat.
    _hiveMap = state.hive;
    // ist-hive-waiting is only ever on when this mount had nothing
    // cached to start from (see mountHivePage) -- that is the one draw
    // that is arriving from genuinely nothing, and the one that gets the
    // staggered reveal below rather than the plain instant redraw every
    // other render of this grid has always had.
    const page = document.getElementById('po-hive-page');
    const firstDraw = !!(page && page.classList.contains('ist-hive-waiting'));
    renderHive(state);
    // Whatever came back -- rows, an empty map, or nothing at all
    // because the migration hasn't been run -- the drawing is what the
    // reader is here for, so it is shown now.
    if (page) {
      page.classList.remove('ist-hive-waiting');
      if (firstDraw) hiveRevealFirst(state, page);
    }
    // The drawing does not wait for it: the grid is the page, and where
    // everybody stands in their day is a caption on it. It lands on its
    // own and re-renders (see loadHiveStatus).
    announceHiveMap(state);
    loadHiveStatus(state);
    loadHivePokes(state);
  }

  // ── Today's pokes (DÜRT, db/hive_pokes.sql) ──
  // Who of the reader's own bonds poked them today, and whom they poked.
  // A caption on the drawing like the status above: it lands on its own
  // and re-renders, and a database without the migration simply has no
  // pokes to show.
  const _pokeShaken = new Set();
  async function fetchHivePokes(sb) {
    try {
      const { data, error } = await sb.rpc('hive_pokes_today');
      if (error || !data) return null;
      return new Map(data.map(r => [String(r.member_id), r]));
    } catch (e) { return null; }
  }
  async function loadHivePokes(state) {
    const pokes = await fetchHivePokes(state.sb);
    if (!pokes || state !== _hive) return;
    state.hive = Object.assign({}, state.hive, { pokes });
    _hiveMap = state.hive;
    if (document.getElementById('po-hive-mount')) renderHive(state);
  }

  async function reloadHiveMap(state) {
    const { data, hidden } = await fetchHiveMap(state.sb);
    if (state !== _hive) return;
    state.hive = Object.assign({}, state.hive, { cells: data || [], hidden });
    _hiveMap = state.hive;
    announceHiveMap(state);
    loadHivePokes(state);
    // With the day glyph parked nothing comes back to re-render the new
    // cells (loadHiveStatus used to), so this does.
    if (!HIVE_DAY_GLYPH) {
      if (document.getElementById('po-hive-mount')) renderHive(state);
      return;
    }
    loadHiveStatus(state);
  }

  // ── Where everybody on the petek stands in their own day ──
  // One call, for the whole map at once: how much of the news is still
  // stacked in each member's Kütüphane and how far into the day's games
  // they have got (db/hive_member_status.sql). The two Istanbul dates
  // are the client's, because the Istanbul day is (coding convention
  // 10) — the RPC keys game_day_toggles by the first and matches
  // game_results.date, which has always been unpadded, with the second.
  //
  // Best-effort like every other call on this page: before the migration
  // has been run the function isn't there, and the petek must still draw
  // — a member simply goes uncaptioned, which is exactly how the page
  // read before this existed.
  // The games the app is actually casting tonight, which is the list
  // the RPC counts against (db/hive_member_status_v2_games.sql). It is
  // the night's own lineup -- whichever games the admin stood in the
  // Oyunlar column's two slots (db/game_night_slots.sql) -- falling back
  // to the default the column itself falls back to (GAME_DEFAULT_LINEUP
  // in project.html). It is passed rather than hardcoded server-side
  // precisely because a hardcoded copy drifts.
  const HIVE_GAMES = ['sozcel', 'tumcel'];
  // At most this many games stand on one night's board (db/game_night_slots_v2_three.sql).
  const HIVE_BOARD_MAX = 3;
  async function hiveGamesFor(sb, night) {
    try {
      const { data, error } = await sb.from('game_night_slots')
        .select('game').eq('game_date', night);
      if (error || !data || !data.length) return HIVE_GAMES;
      return data.map(r => r.game).filter(Boolean);
    } catch (e) { return HIVE_GAMES; }
  }

  async function loadHiveStatus(state) {
    // Nothing reads the status while the glyph is parked.
    if (!HIVE_DAY_GLYPH) return;
    try {
      // ── Keyed to the NIGHT, not to the calendar date ──
      // Everything about a night's games is (see CLAUDE.md's own rule):
      // game_day_toggles.game_date is the padded ISO night and
      // game_results.date the unpadded seed for the same night. Asked
      // with today's calendar date instead, every caption on the petek
      // went wrong at midnight -- the half of the night after it counted
      // against a night nobody was playing.
      const night = IstDate.gameNight ? IstDate.gameNight() : IstDate.iso();
      const seed = IstDate.gameNightSeed
        ? IstDate.gameNightSeed()
        : night.split('-').map(Number).join('-');
      let { data, error } = await state.sb.rpc('hive_member_status', {
        p_game_date: night, p_game_key: seed, p_games: await hiveGamesFor(state.sb, night),
      });
      // A database that has only ever run v1 has no three-argument
      // function to call, and PostgREST says so in a CODE rather than in
      // a message. Falling back keeps every caption on a petek whose SQL
      // has not been run by hand yet -- the games half is simply counted
      // against that version's own hardcoded list.
      if (error && error.code === 'PGRST202') {
        ({ data, error } = await state.sb.rpc('hive_member_status', {
          p_game_date: night, p_game_key: seed,
        }));
      }
      if (error || !data) return;
      if (state !== _hive) return;
      const status = new Map(data.map(r => [String(r.member_id), r]));
      state.hive = Object.assign({}, state.hive, { status });
      // Kept for the next mount of this page along with the cells, and
      // for the same reason: a re-entry starts from the petek it left,
      // and a petek whose captions have been dropped on the way is one
      // whose neighbours go blank under their names for the length of a
      // round trip -- or for good, if that round trip fails.
      _hiveMap = state.hive;
      // Only while there is something to draw into: painting a page a
      // swipe has already taken away draws nothing anyway.
      if (document.getElementById('po-hive-mount')) renderHive(state);
    } catch (e) { /* no captions this time; the drawing is unchanged */ }
  }

  // ── Dragging the grid, and swiping between its depths ──
  // Both are the same gesture until it has an axis, so they are one
  // handler: the drawing follows the finger while there is drawing left
  // to reach, and once the finger runs *past* the end of it — or there
  // was never anywhere to go, which is every level but the outermost —
  // the same pull changes the level instead. Nothing has a mode: you
  // drag the petek, and when the petek has no more to show you, the pull
  // keeps meaning something.
  //
  // Bound to the page, which is built once per mount, rather than to the
  // window inside it, which is rebuilt on every render.
  //
  // Direction is the page's, not the drawing's: a pull up is a scroll
  // down, and down the levels is outward — you, then the people beside
  // you, then the whole petek.
  function wireHiveGestures(state) {
    const page = document.getElementById('po-hive-page');
    if (!page) return;
    let g = null;

    const plane = () => document.getElementById('po-hive-plane');
    const slack = () => {
      const fit = state.hiveFit || { scale: 1, reqW: 0, reqH: 0, vw: 0, vh: 0 };
      return {
        x: Math.max(0, (fit.reqW * fit.scale - fit.vw) / 2),
        up: fit.panUp || 0,
        down: fit.panDown || 0,
        offsetX: fit.offsetX || 0,
        offsetY: fit.offsetY || 0,
        scale: fit.scale,
      };
    };

    // A vertical pull past the end of the drawing is said to the page
    // (ist-hive-over): over the whole petek, project.html walks to another
    // floor with it. `panned` is a pull that moved the drawing first.
    const sayOver = (gst, phase, t) => page.dispatchEvent(new CustomEvent('ist-hive-over', {
      bubbles: true, detail: { over: gst.over, panned: !!gst.panned, phase, t, t0: gst.t0 },
    }));

    page.addEventListener('pointerdown', (e) => {
      state.hiveSwiped = false;
      g = {
        id: e.pointerId, x: e.clientX, y: e.clientY, t0: e.timeStamp,
        pan: Object.assign({ x: 0, y: 0 }, state.hivePan),
        axis: null, over: 0,
        // The hexagon under the finger gives way while it is held (see
        // .ist-hive-cell-pressing). Driven by pointer events rather than
        // :active because :active sticks after a tap on iOS, and a
        // hexagon left shrunken behind whatever the press opened is
        // exactly the kind of thing nobody can take back.
        //
        // Only what can be pressed presses: a cell standing further out
        // than the drawing reaches is `disabled` and a ghost is not a
        // control, and both are
        // pointer-events: none, so neither is ever the target here.
        // A free seat is not a key: it is the ground where a hexagon
        // would stand, so it takes the press without going down.
        pressed: e.target.closest('.ist-hive-cell:not(.ist-hive-empty)'),
      };
      if (g.pressed) g.pressed.classList.add('ist-hive-cell-pressing');
    });

    page.addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.axis) {
        if (Math.abs(dx) < HIVE_GESTURE_SLOP && Math.abs(dy) < HIVE_GESTURE_SLOP) return;
        // A horizontal pull belongs to the carousel underneath (see
        // router.js, which ignores anything vertical-dominant) — this
        // page only ever claims the pointer for its own axis.
        g.axis = Math.abs(dy) > Math.abs(dx) * 1.2 ? 'y' : 'x';
        state.hiveSwiped = true;
        // It turned out to be a pull, so it was never a press.
        if (g.pressed) { g.pressed.classList.remove('ist-hive-cell-pressing'); g.pressed = null; }
        if (g.axis === 'y') { try { page.setPointerCapture(e.pointerId); } catch (err) {} }
      }
      const sl = slack();
      if (g.axis === 'x' && !sl.x) return;
      const wantX = g.pan.x + dx, wantY = g.pan.y + dy;
      // A pull up or down with nobody left to bring in is a change of
      // floor, and the drawing stands still for it, sideways too.
      const still = g.axis === 'y' && !sl.up && !sl.down;
      const x = still ? g.pan.x : Math.max(-sl.x, Math.min(sl.x, wantX));
      const y = Math.max(-sl.up, Math.min(sl.down, wantY));
      // How far the finger has gone past the end of the drawing. This is
      // the whole of the level gesture: at every level but the outermost
      // there is no slack at all, so the first pixel of a vertical pull
      // is already overshoot.
      if (g.axis === 'y') {
        g.over = wantY - y;
        if (y !== g.pan.y) g.panned = true;
        sayOver(g, 'move', e.timeStamp);
      }
      state.hivePan = { x, y };
      // ── One write per frame, not one per event ──
      // iOS delivers pointermove faster than it paints, so several of
      // these landed inside a single frame: every one of them invalidated
      // the plane and all but the last was thrown away. The position is
      // recorded here and written inside a rAF, so the drawing keeps up
      // with the finger on exactly the frames that are drawn.
      g.want = { x, y, offsetX: sl.offsetX, offsetY: sl.offsetY, scale: sl.scale };
      if (!g.raf) g.raf = requestAnimationFrame(() => {
        if (!g) return;
        g.raf = 0;
        const el = plane();
        if (!el) return;
        el.style.transition = 'none';
        el.style.transform = `translate(${g.want.x + g.want.offsetX}px, ${g.want.y + g.want.offsetY}px) scale(${g.want.scale})`;
      });
    });

    const settle = (e) => {
      if (!g) return;
      const gesture = g;
      if (gesture.axis === 'y') sayOver(gesture, e && e.type === 'pointerup' ? 'up' : 'cancel', e ? e.timeStamp : 0);
      // A frame still queued would run after this and re-apply the drag's
      // last position, undoing whatever settles below.
      if (gesture.raf) cancelAnimationFrame(gesture.raf);
      g = null;
      // Released: the hexagon springs back to its own size, on the
      // frame's own transition.
      if (gesture.pressed) gesture.pressed.classList.remove('ist-hive-cell-pressing');
      // A drag inside the drawing: fitHive puts the transition back and
      // leaves the pan where the finger left it. A pull PAST the end of
      // the drawing used to change depth; with one depth there is
      // nowhere for it to go, so it springs back the same way.
      fitHive(state);
    };
    ['pointerup', 'pointercancel'].forEach(ev => page.addEventListener(ev, settle));

    // A pull that turned into a swipe must not also count as a press on
    // whatever hexagon it started on.
    page.addEventListener('click', (e) => {
      if (!state.hiveSwiped) return;
      state.hiveSwiped = false;
      e.stopPropagation();
      e.preventDefault();
    }, true);


  }

  // ── Where the petek stands on a kept event ──
  // Anahane's own #events-panel column owns the card and its grow
  // animation (event-interest-cards.js, IstSheet.grow -- same primitive
  // Kahvehane's own event page and Kütüphane's news cards already use);
  // this file only owns the honeycomb, so it exposes just the two calls
  // that touch it (IstProfileCard.paintHiveEventMarks/
  // clearHiveEventMarks) rather than reaching into anahane's DOM to wire
  // the card itself.
  //
  // Two different facts, and the drawing keeps them apart. The VERDICT
  // is what somebody said about the event on Kahvehane's deck -- ilgimi
  // çekti or çekmedi, a dot in the hexagon's corner. The RSVP is whether
  // they are actually going, which is the one thing the open page asks,
  // so it is the louder mark: the hexagon's own ring goes red and it
  // carries a tick. An interested member who has not said yes yet and a
  // member who has are the difference between "there is somebody to go
  // with" and "somebody is going" -- the page is worth nothing if it
  // prints those as the same thing.
  //
  // Painted straight onto the hexagons rather than listed as names,
  // since the hexagon already printing that person's name says whose
  // answer it is. The reader's own hexagon is painted from what the
  // calling page already knows (opts.mine) -- both RPCs deliberately
  // answer only for everybody else.
  //
  // Best-effort, same convention as loadHiveStatus: before the migration
  // has been run the RPC isn't there, and the card still opens with no
  // marks rather than failing to open.
  function hiveCellFor(memberId) {
    return document.querySelector(
      `#po-hive-mount .ist-hive-cell[data-member-id="${CSS.escape(String(memberId))}"]`);
  }

  async function paintHiveEventMarks(sb, eventId, opts) {
    clearHiveEventMarks();
    const mine = !!(opts && opts.mine);
    const meCell = document.querySelector('#po-hive-mount .ist-hive-cell[data-me]');
    if (meCell) meCell.classList.toggle('ist-hive-cell-rsvp', mine);
    // Both questions in flight at once: they paint different marks on
    // the same drawing, and asking them one after the other would show
    // the verdict dots land a beat before the ring turns.
    const ask = (fn) => sb.rpc(fn, { p_event_ids: [eventId] })
      .then(r => (r && !r.error && r.data) ? r.data : [])
      .catch(() => []);
    let verdicts = [], going = [];
    try {
      [verdicts, going] = await Promise.all([
        ask('hive_event_interest_status'),
        ask('hive_event_rsvp_status'),
      ]);
    } catch (e) { return; /* no marks this time; the drawing is unchanged */ }
    verdicts.forEach(row => {
      const cell = hiveCellFor(row.member_id);
      if (cell) cell.classList.add(row.verdict === 'yes' ? 'ist-hive-cell-verdict-yes' : 'ist-hive-cell-verdict-no');
    });
    going.forEach(row => {
      const cell = hiveCellFor(row.member_id);
      if (cell) cell.classList.add('ist-hive-cell-rsvp');
    });
  }

  // ── An evening's guest list, on the hexagons ──
  // The home screen's own reading of an open evening (project.html), and
  // a different object from the marks above: those are two small badges
  // for anahane's kept-events column; this recolours each hexagon by
  // where that member stands on the ONE evening that is open --
  //   kefil  whoever put it up (events.kefil_id): red ring, a glow, a tag
  //   go     going (event_rsvps): red ring
  //   no     said no (event_interest 'no'): faded
  //   none   hasn't answered: a plain gray ring
  // and prints the same word under their name in place of the district.
  // The reader's own hexagon comes from what the page already knows
  // (opts.mine), because both RPCs answer only for everybody else.
  //
  // Kept in the module and re-applied after every renderHive, since a
  // press on a hexagon or a map that reloads rebuilds every cell. Same
  // best-effort convention as the marks above: without the RPCs the
  // kefil and the reader still paint, everyone else reads "no answer".
  let _hiveEv = null;

  // Guest-list answers per event, kept a minute: a card turned to the
  // next evening paints its guests at once instead of waiting a round trip
  // with the petek hidden (prefetchHiveEventStates asks for a whole week
  // in one call when a card opens). Both RPCs answer only for everybody
  // else on the caller's map; the reader's own hexagon is the page's.
  const HIVE_EV_TTL = 60000;
  const _hiveEvCache = new Map();
  function hiveEvStatesFrom(verdicts, going, ids) {
    const out = new Map();
    ids.forEach(id => out.set(String(id), new Map()));
    verdicts.forEach(row => {
      const m = out.get(String(row.event_id));
      if (m && row.verdict === 'no') m.set(String(row.member_id), 'no');
    });
    // Going wins over a stale "no": the RSVP is the later, louder fact.
    going.forEach(row => {
      const m = out.get(String(row.event_id));
      if (m) m.set(String(row.member_id), 'go');
    });
    return out;
  }
  async function fetchHiveEventStates(sb, ids) {
    const ask = (fn) => sb.rpc(fn, { p_event_ids: ids })
      .then(r => (r && !r.error && r.data) ? r.data : null)
      .catch(() => null);
    const [verdicts, going] = await Promise.all([
      ask('hive_event_interest_status'),
      ask('hive_event_rsvp_status'),
    ]);
    // A failed ask is not "nobody is going": nothing is cached for it.
    if (!verdicts || !going) return null;
    const by = hiveEvStatesFrom(verdicts, going, ids);
    const at = Date.now();
    by.forEach((states, id) => _hiveEvCache.set(id, { at, states }));
    return by;
  }
  function hiveEvCached(eventId) {
    const c = _hiveEvCache.get(String(eventId));
    return c && Date.now() - c.at < HIVE_EV_TTL ? c.states : null;
  }
  function prefetchHiveEventStates(sb, eventIds) {
    const ids = [...new Set((eventIds || []).filter(Boolean).map(String))].filter(id => !hiveEvCached(id));
    if (!sb || !ids.length) return Promise.resolve();
    return fetchHiveEventStates(sb, ids).catch(() => null);
  }
  async function paintHiveEventStates(sb, eventId, opts) {
    const o = opts || {};
    const token = {};
    const cached = hiveEvCached(eventId);
    _hiveEv = { eventId, kefilId: o.kefilId || null, mine: o.mine || null, states: new Map(cached || []), token };
    applyHiveEventStates();
    if (cached) return;
    let by = null;
    try { by = await fetchHiveEventStates(sb, [eventId]); } catch (e) { return; }
    if (!by || !_hiveEv || _hiveEv.token !== token) return;   // failed, closed or replaced meanwhile
    _hiveEv.states = new Map(by.get(String(eventId)) || []);
    applyHiveEventStates();
  }

  // ── Who has played tonight's game, on the hexagons ──
  // The same recolouring as an evening's guest list, asked a different
  // question (sozcel.html's scoreboard button): 'go' is a member who has
  // FINISHED the night's game (attempts >= 1, the reading every other
  // surface uses), 'none' one who has not. A member who has finished
  // also has their result drawn where their name was (hiveGameResultHTML):
  // the score and the colours of each guess, never the letters. The words
  // are the caller's (labels: { go, none }), and the reader's own hexagon
  // is read off the same rows as everybody else's.
  async function paintHiveGameStates(sb, game, seed, labels) {
    return paintHiveGamesStates(sb, [game || 'sozcel'], seed, labels);
  }

  // ── Tonight's games, ALL of them, on the hexagons ──
  // The home screen's games stop (project.html, THE LAYERED HOME) asks the
  // same question as paintHiveGameStates for every game in tonight's
  // lineup at once. One game reads exactly as that does. Two cut every
  // hexagon down the middle: its left half answers for the first game and
  // its right half for the second, each with its own red edge
  // (.ist-hive-half) and its own result printed on it (hiveGamesResultHTML)
  // -- the same left/right order the games stand in on the drawer under
  // the petek, so "Sözcel done, Tümcel not" reads off one hexagon.
  async function paintHiveGamesStates(sb, games, seed, labels) {
    const list = (games || []).filter(Boolean).slice(0, HIVE_BOARD_MAX);
    if (!list.length) list.push('sozcel');
    const token = {};
    _hiveEv = list.length > 1
      ? { game: list[0], games: list, kefilId: null, mine: null, states: new Map(),
          results: new Map(), byGame: new Map(list.map(g => [g, new Map()])),
          labels: labels || {}, token }
      : { game: list[0], kefilId: null, mine: null, states: new Map(), results: new Map(),
          labels: labels || {}, token };
    const ev = _hiveEv;
    const fill = (rows) => {
      if (ev.byGame) ev.byGame.forEach(m => m.clear());
      else { ev.states.clear(); ev.results.clear(); }
      (rows || []).forEach(r => {
        if (ev.byGame) {
          const m = ev.byGame.get(r.game);
          if (m) m.set(String(r.user_id), r);
        } else if (r.game === list[0]) {
          ev.states.set(String(r.user_id), 'go');
          ev.results.set(String(r.user_id), r);
        }
      });
    };
    // What was fetched a moment ago is drawn at once; the board only
    // waits on the network when it has nothing at all to show.
    const hit = _hiveGameRows.get(hiveGameRowsKey(list, seed));
    if (hit && hit.rows) fill(hit.rows);
    applyHiveEventStates();
    // Tonight's Sözcü picked the word and so cannot play it: their
    // Sözcel is said as SÖZCÜ rather than left looking unplayed.
    if (list.includes('sozcel')) {
      ev.sozcuId = _hiveSozcu.get(seed) || null;
      hiveSozcuOf(sb, seed).then(id => {
        if (_hiveEv !== ev || !id || ev.sozcuId === id) return;
        ev.sozcuId = id;
        applyHiveEventStates();
      });
    }
    let rows;
    try { rows = await hiveGameRows(sb, list, seed, 4000); } catch (e) { return; }
    if (!_hiveEv || _hiveEv.token !== token) return;   // closed or replaced meanwhile
    fill(rows);
    applyHiveEventStates();
    await hiveTxtSettled();
  }

  // Who is the Sözcü of the night a seed names (the YYYY-M-D shape the
  // games write): the word's own row first, the assignment if the word
  // has not been recorded yet -- the same order sozcel.html reads it in.
  const _hiveSozcu = new Map();
  async function hiveSozcuOf(sb, seed) {
    if (_hiveSozcu.has(seed)) return _hiveSozcu.get(seed);
    const p = String(seed).split('-').map(Number);
    if (p.length !== 3 || p.some(n => !n)) return null;
    const iso = p[0] + '-' + String(p[1]).padStart(2, '0') + '-' + String(p[2]).padStart(2, '0');
    try {
      const { data } = await sb.from('sozcel_used_answers')
        .select('sozcul_id').eq('used_on', iso).maybeSingle();
      let id = data && data.sozcul_id;
      if (!id) {
        const { data: a } = await sb.from('sozcel_sozcul_assignments')
          .select('user_id').eq('game_date', iso).maybeSingle();
        id = a && a.user_id;
      }
      id = id ? String(id) : null;
      _hiveSozcu.set(seed, id);
      return id;
    } catch (e) { return null; }
  }
  // The role's name is the same word in both languages.
  function hiveSozcuLabel() { return 'Sözcü'; }

  // Tonight's results, kept a moment: the board is asked for as the reader
  // starts toward it (prefetchHiveGames), so it is drawn whole on the way
  // in rather than empty first and filled a beat later. A hit is drawn at
  // once and asked again behind it once it is a few seconds old --
  // somebody may have just finished.
  const _hiveGameRows = new Map();   // key -> { at, promise, rows }
  const HIVE_GAME_ROWS_FRESH = 15000;
  function hiveGameRowsKey(list, seed) { return list.join(',') + '|' + seed; }
  function hiveGameRows(sb, list, seed, maxAge) {
    const key = hiveGameRowsKey(list, seed);
    const hit = _hiveGameRows.get(key);
    if (hit && Date.now() - hit.at < maxAge) return hit.promise;
    const entry = { at: Date.now(), rows: hit ? hit.rows : null, promise: null };
    entry.promise = Promise.resolve(sb.from('game_results')
      .select('user_id, game, won, attempts, guesses').in('game', list).eq('date', seed).gte('attempts', 1))
      .then(({ data, error }) => {
        if (error || !data) throw error || new Error('no rows');
        entry.rows = data;
        return data;
      })
      .catch((e) => {
        // A failed ask is not kept: the next one goes to the network, and
        // whatever was drawn before it still stands.
        if (_hiveGameRows.get(key) === entry) {
          if (hit && hit.rows) _hiveGameRows.set(key, hit); else _hiveGameRows.delete(key);
        }
        throw e;
      });
    _hiveGameRows.set(key, entry);
    return entry.promise;
  }
  function prefetchHiveGames(sb, games, seed) {
    const list = (games || []).filter(Boolean).slice(0, HIVE_BOARD_MAX);
    if (!sb || !list.length) return;
    hiveGameRows(sb, list, seed, HIVE_GAME_ROWS_FRESH).catch(() => {});
  }

  // One game's result, in as little room as half a hexagon: Sözcel draws
  // its guesses (hiveGameResultHTML); the others say how it went in marks
  // that need no language -- ✓ and the mistakes it took, or ✗.
  // Their `attempts` mean different things per game (tumcel.html: 4 less
  // the mistakes; guncel.html: 1 plus the mistakes; bulmaca.html: presses
  // of the check button), so each is read the way its own page writes it.
  function hiveGameScoreHTML(game, r) {
    if (game === 'sozcel') return hiveGameResultHTML(r);
    if (game === 'guncel' && hiveGuncelRows(r)) return hiveGuncelHTML(r);
    if (game === 'tumcel' && Array.isArray(r.guesses)) return hiveSquaresHTML(tumcelFound(r) + '/4', r.guesses);
    const a = Number(r.attempts) || 0;
    // İkilem: with the majority, out of the polls answered (db/ikilem.sql).
    if (game === 'ikilem') return `<span class="ist-hive-gg-score">${a % 10}/${Math.floor(a / 10)}</span>`;
    if (!r.won) return '<span class="ist-hive-gg-score">✗</span>';
    const miss = game === 'tumcel' ? Math.max(0, 4 - a) : game === 'guncel' ? Math.max(0, a - 1) : 0;
    return `<span class="ist-hive-gg-score">✓${miss ? ' ' + miss + '✗' : ''}</span>`;
  }

  // The reader answered: their own hexagon follows at once.
  function setHiveEventMine(mine) {
    if (!_hiveEv) return;
    _hiveEv.mine = mine || null;
    applyHiveEventStates();
  }

  function clearHiveEventStates() {
    _hiveEv = null;
    applyHiveEventStates();
  }

  const HIVE_EV_LABELS = {
    kefil: ['hive.ev.kefil', 'Kefil'],
    go:    ['hive.ev.go', 'Gidiyor ✓'],
    no:    ['hive.ev.no', 'Gitmiyor'],
    none:  ['hive.ev.none', 'Cevap yok'],
  };
  function hiveEvLabel(st) {
    const [key, fallback] = HIVE_EV_LABELS[st] || ['', ''];
    const I18N = (_hive && _hive.I18N) || global.I18N;
    const v = I18N && I18N.t ? I18N.t(key) : '';
    return v && v !== key ? v : fallback;
  }

  // A finished Sözcel, drawn in the game's own terms: the score, then one
  // row of small hexagons per guess -- ink for a letter in its place, the
  // house red for a right letter in the wrong place, a pale one for a
  // miss (profile-card.css, .ist-hive-gg). The statuses are the fixed
  // words sozcel.html records, so they are safe as class names. Rows from
  // before the guesses column existed print the score alone.
  function hiveGameResultHTML(r) {
    const head = `<span class="ist-hive-gg-score">${r.won ? Number(r.attempts) || '' : 'X'}/6</span>`;
    if (!Array.isArray(r.guesses)) return head;
    const cls = { correct: 'c', present: 'p' };
    const rows = r.guesses.map(row => '<span class="ist-hive-gg-row">' +
      (Array.isArray(row) ? row : []).map(x => `<i class="${cls[x] || 'a'}"></i>`).join('') +
      '</span>').join('');
    return `${head}<span class="ist-hive-gg">${rows}</span>`;
  }

  // A finished Güncel, drawn the way its share is: four squares, as many
  // inked as were found. The row keeps the whole board (guncel.html,
  // pickGrid; before that a flat list of presses), and only the count is
  // read off it. A row with no list answers null and keeps the ✓/✗ marks.
  const guncelFound = (r) => Math.min(4, r.guesses.flat().filter(x => x === 'correct').length);
  function hiveGuncelRows(r) {
    if (!r || !Array.isArray(r.guesses) || !r.guesses.length) return null;
    return [[0, 1, 2, 3].map(k => (k < guncelFound(r) ? 'correct' : 'absent'))];
  }
  const hiveGuncelHTML = (r) => hiveSquaresHTML(guncelFound(r) + '/4', hiveGuncelRows(r));
  // Tümcel: a row of four per guess, each part in its own saying's colour
  // (tumcel.html, triedRow). Four of one colour is a saying found.
  const tumcelFound = (r) => r.guesses.filter(row => Array.isArray(row) && row.every(x => x === row[0])).length;
  const CAT_CLASS = { cat1: 'cat1', cat2: 'cat2', cat3: 'cat3', cat4: 'cat4' };
  function hiveSquaresHTML(score, rows) {
    const cls = { correct: 'c', ...CAT_CLASS };
    const cats = rows.some(row => row[0] in CAT_CLASS);
    return `<span class="ist-hive-gg-score">${score}</span><span class="ist-hive-gg ist-hive-gg-sq${cats ? ' ist-hive-gg-cat' : ''}">` +
      rows.map(row => '<span class="ist-hive-gg-row">' +
        (Array.isArray(row) ? row : []).map(x => `<i class="${cls[x] || 'a'}"></i>`).join('') + '</span>').join('') + '</span>';
  }

  // ── Swapping what is written on the hexagons, smoothly ──
  // Turning a board on or off changes what every hexagon SAYS (a name and
  // a district, a guest-list word, a game's result) and that is a swap of
  // text, which no transition can interpolate. So a change of mode
  // CROSSFADES: a copy of each hexagon's words as they stand is laid over
  // them (.ist-hive-name-old) and fades out, while the new state is
  // written at once underneath and fades in (.ist-hive-txt-fresh) -- the
  // two at the same time, so no hexagon is ever blank in between. (It was
  // out, write, in: ~250ms with nothing on the hexagons, mid-move.) The
  // hexagons' own colours, edges and dimming run on their transitions
  // (profile-card.css). Within one mode (results landing, the reader's
  // own answer) nothing is held back: what changed fades in by itself.
  const HIVE_TXT_FADE_MS = 260;
  const HIVE_TXT_FREEZE = ['display', 'opacity', 'color', 'font-size', 'font-weight', 'letter-spacing',
    'line-height', 'margin-top', 'white-space', '--hive-on', '--gg-w'];
  let _hiveTxt = { page: null, mode: null, timer: 0 };
  // Kept for callers that read the cells back: the new state is written
  // in the same call now, so there is never anything to wait for.
  function hiveTxtSettled() { return Promise.resolve(); }
  function hiveEvMode() {
    return !_hiveEv ? '' : _hiveEv.games ? 'g2' : _hiveEv.game ? 'g' : 'e';
  }
  function hiveTxtCrossfade(page) {
    // A swap landing on one still under way starts from what is on the
    // hexagons now: the older copies go at once.
    page.querySelectorAll('.ist-hive-name-old').forEach(n => n.remove());
    page.querySelectorAll('.ist-hive-cell[data-member-id] > .ist-hive-name-in, .ist-hive-cell[data-me] > .ist-hive-name-in').forEach(n => {
      const old = n.cloneNode(true);
      // The copy stands in the same cell under the NEW mode's rules
      // (a game board hides the name, a cell with data-ev hides the
      // district...), so each line keeps the look it has now, inline.
      const src = n.children, dst = old.children;
      for (let i = 0; i < src.length; i++) {
        const cs = getComputedStyle(src[i]);
        HIVE_TXT_FREEZE.forEach(k => dst[i].style.setProperty(k, cs.getPropertyValue(k)));
        dst[i].style.animation = 'none';
      }
      old.classList.add('ist-hive-name-old');
      old.setAttribute('aria-hidden', 'true');
      old.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
      n.after(old);
    });
    page.classList.remove('ist-hive-txt-fresh');
    void page.offsetWidth;   // restart the fade-in on every swap
    page.classList.add('ist-hive-txt-fresh');
    clearTimeout(_hiveTxt.timer);
    _hiveTxt.timer = setTimeout(() => {
      _hiveTxt.timer = 0;
      const live = document.getElementById('po-hive-page');
      if (!live) return;
      live.querySelectorAll('.ist-hive-name-old').forEach(n => n.remove());
      live.classList.remove('ist-hive-txt-fresh');
    }, HIVE_TXT_FADE_MS + 40);
  }
  function applyHiveEventStates() {
    const page = document.getElementById('po-hive-page');
    const mode = hiveEvMode();
    const calm = !page || _hiveTxt.page !== page || _hiveTxt.mode === null ||
      (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!calm && mode !== _hiveTxt.mode) hiveTxtCrossfade(page);
    _hiveTxt.page = page; _hiveTxt.mode = mode;
    applyHiveEventStatesNow();
  }
  // What a hexagon says, written only when it changed: a rewrite re-runs
  // the fade-in on the new nodes, which is what a change should do and
  // what a repaint of the same thing must not.
  function setHiveEvHTML(el, html) {
    if (el.dataset.h === html) return;
    el.dataset.h = html;
    el.innerHTML = html;
  }

  function applyHiveEventStatesNow() {
    const mount = document.getElementById('po-hive-mount');
    if (!mount) return;
    const page = document.getElementById('po-hive-page');
    if (page) {
      page.classList.toggle('ist-hive-ev-on', !!_hiveEv);
      // A game's petek prints the shared result grid where the name was.
      page.classList.toggle('ist-hive-game-on', !!(_hiveEv && _hiveEv.game));
      page.classList.toggle('ist-hive-game2-on', !!(_hiveEv && _hiveEv.games));
    }
    const meId = _hive && _hive.user ? String(_hive.user.id) : null;
    // Two games: each half of each hexagon answers for its own game (see
    // paintHiveGamesStates). The halves are two more copies of the
    // hexagon, cut down the middle by the stylesheet, laid over it; they
    // are put in on the way in and taken out on the way out, and put back
    // after every renderHive, which rebuilds the cells.
    if (_hiveEv && _hiveEv.games) {
      // Two or three games: the hexagon is cut into that many upright
      // slices, left to right in the order the games stand on the drawer.
      const games = _hiveEv.games;
      const n = games.length;
      mount.querySelectorAll('.ist-hive-cell[data-member-id], .ist-hive-cell[data-me]').forEach(cell => {
        const id = cell.dataset.me ? meId : String(cell.dataset.memberId || '');
        // Tonight's Sözcü has no Sözcel to play: that part says SÖZCÜ and
        // counts as dealt with, never as "not played".
        const isSozcu = !!(id && _hiveEv.sozcuId && id === _hiveEv.sozcuId);
        const parts = games.map(g => {
          const r = id ? _hiveEv.byGame.get(g).get(id) : null;
          const sz = isSozcu && g === 'sozcel' && !r;
          return { g, r, sz, done: !!(r || sz) };
        });
        const doneN = parts.filter(p => p.done).length;
        cell.dataset.ev = doneN === n ? 'go' : doneN ? 'half' : 'none';
        if (isSozcu && parts.every(p => !p.r)) cell.dataset.sozcuOnly = '1'; else delete cell.dataset.sozcuOnly;
        let cuts = cell.querySelectorAll(':scope > .ist-hive-half');
        if (cuts.length !== n) {
          cuts.forEach(h => h.remove());
          const hex = cell.querySelector(':scope > .ist-hive-hex');
          if (hex) hex.insertAdjacentHTML('afterend', games.map(() => hiveHexSVG('ist-hive-half')).join(''));
          cuts = cell.querySelectorAll(':scope > .ist-hive-half');
          cuts.forEach((h, i) => {
            // -10% beyond the outer edges so the stroke is not clipped there.
            const l = i === 0 ? -10 : (i / n) * 100;
            const r = i === n - 1 ? -10 : ((n - 1 - i) / n) * 100;
            h.style.clipPath = `inset(-10% ${r}% -10% ${l}%)`;
          });
        }
        cuts.forEach((h, i) => h.classList.toggle('on', doneN > 0 && doneN < n && parts[i].done));
        const ev = cell.querySelector('.ist-hive-name-ev');
        if (ev) {
          const none = _hiveEv.labels.none || '';
          const part = (p) => p.sz
            ? `<span class="ist-hive-gg-half ist-hive-gg-sozcu">${esc(hiveSozcuLabel())}</span>`
            : `<span class="ist-hive-gg-half${p.r ? '' : ' none'}">${p.r ? hiveGameScoreHTML(p.g, p.r) : esc(none)}</span>`;
          setHiveEvHTML(ev, `<span class="ist-hive-gg2${n > 2 ? ' ist-hive-gg3' : ''}">${parts.map(part).join('')}</span>`);
        }
        const pill = cell.querySelector('.ist-hive-kefil-pill');
        if (pill) pill.remove();
      });
      return;
    }
    mount.querySelectorAll('.ist-hive-half').forEach(h => h.remove());
    mount.querySelectorAll('.ist-hive-cell[data-member-id], .ist-hive-cell[data-me]').forEach(cell => {
      let st = null;
      if (_hiveEv) {
        const id = cell.dataset.me ? meId : String(cell.dataset.memberId || '');
        if (id && _hiveEv.kefilId && id === String(_hiveEv.kefilId)) st = 'kefil';
        else if (cell.dataset.me && !_hiveEv.labels) st = _hiveEv.mine || 'none';
        else st = _hiveEv.states.get(id) || 'none';
        if (st === 'none' && _hiveEv.game === 'sozcel' && _hiveEv.sozcuId && id === _hiveEv.sozcuId) st = 'sozcu';
      }
      if (st) cell.dataset.ev = st; else delete cell.dataset.ev;
      const ev = cell.querySelector('.ist-hive-name-ev');
      if (ev) {
        const res = (st && _hiveEv.results && cell.dataset.memberId)
          ? _hiveEv.results.get(String(cell.dataset.memberId)) : null;
        if (res) setHiveEvHTML(ev, hiveGameResultHTML(res));
        else if (st === 'sozcu') setHiveEvHTML(ev, `<span class="ist-hive-gg-sozcu">${esc(hiveSozcuLabel())}</span>`);
        else setHiveEvHTML(ev, esc(!st ? '' : (_hiveEv.labels ? (_hiveEv.labels[st] || '') : hiveEvLabel(st))));
      }
      // No KEFİL tag: the red ring says whose evening it is.
      const pill = cell.querySelector('.ist-hive-kefil-pill');
      if (pill) pill.remove();
    });
  }

  function clearHiveEventMarks() {
    document.querySelectorAll(
      '#po-hive-mount .ist-hive-cell-verdict-yes, #po-hive-mount .ist-hive-cell-verdict-no, #po-hive-mount .ist-hive-cell-rsvp'
    ).forEach(cell => cell.classList.remove(
      'ist-hive-cell-verdict-yes', 'ist-hive-cell-verdict-no', 'ist-hive-cell-rsvp'));
  }

  // ── One cell, repainted where it stands ──
  // Opening a seat changes what is drawn INSIDE one
  // hexagon and nothing else: CLAUDE.md's rule for this page is that a
  // cell's box never changes for a press, precisely so no neighbour ever
  // moves. So the press does not have to go through renderHive, which
  // rebuilds every cell on the plane -- ~300 of them at the outermost
  // depth -- re-runs applyHiveLevel over all of them and re-fits the
  // whole drawing, to change two.
  //
  // The meta is read back off the live node rather than recomputed: it is
  // exactly what hiveGridHTML wrote there (the calc()-ed left/top and
  // --ring in the style attribute, data-ring, and data-side on ring 1),
  // and reading it means the packing arithmetic stays stated in one place.
  function hiveCellMeta(el) {
    let meta = `style="${esc(el.getAttribute('style') || '')}" data-ring="${esc(el.dataset.ring || '0')}"`;
    if (el.dataset.side) meta += ` data-side="${esc(el.dataset.side)}"`;
    return meta;
  }

  // Rebuilds one cell in place and rewires just that one. Returns the new
  // node, or null if this is not a cell that a press can change.
  function repaintHiveCell(state, el) {
    if (!el || !el.isConnected) return null;
    const t = (k) => (state.I18N && state.I18N.t) ? state.I18N.t(k) : k;
    const meta = hiveCellMeta(el);
    const open = state.hiveOpen;
    let html = null;
    if (el.dataset.dir != null) {
      const dir = parseInt(el.dataset.dir, 10);
      html = hiveEmptyCellHTML(dir, meta, (open && open.dir === dir) ? open : null, t);
    }
    if (!html) return null;
    const wrap = document.createElement('div');
    wrap.innerHTML = html.trim();
    const next = wrap.firstElementChild;
    if (!next) return null;
    // applyHiveLevel's own marks are the level's, not the press's -- a
    // freshly built cell has never been through it, so they are carried
    // over rather than left for the next level change to restore.
    if (el.classList.contains('ist-hive-away')) next.classList.add('ist-hive-away');
    if (el.disabled) next.disabled = true;
    el.replaceWith(next);
    wireHiveCell(state, next);
    return next;
  }

  // Opening one hexagon closes whichever was open, and those are the only
  // two cells on the plane that can have changed.
  function setHiveOpen(state, next, target) {
    const mount = document.getElementById('po-hive-mount');
    const prev = mount ? mount.querySelector('.ist-hive-cell-open') : null;
    state.hiveOpen = next;
    if (prev && prev !== target) repaintHiveCell(state, prev);
    return target ? repaintHiveCell(state, target) : null;
  }

  // Which member is named on the bar is a class and an aria state, and
  // nothing else in the markup (see hiveMemberCellHTML) -- so it is
  // painted onto the cells that are already there rather than rebuilt.
  function paintHivePicked(state) {
    const mount = document.getElementById('po-hive-mount');
    if (!mount) return;
    const id = state.hiveSelected || null;
    mount.querySelectorAll('.ist-hive-cell[data-member-id]').forEach(cell => {
      const on = id != null && cell.dataset.memberId === id;
      cell.classList.toggle('ist-hive-picked', on);
      cell.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // The listeners one cell needs, so a repainted cell can be rewired on
  // its own without touching the other ~300.
  function wireHiveCell(state, cell) {
    if (cell.dataset.dir != null) {
      cell.addEventListener('click', () => openHiveCall(state, parseInt(cell.dataset.dir, 10)));
      return;
    }
    if (cell.dataset.memberId != null) {
      // ── Pressing somebody ──
      // Their name goes up onto the bar, in the place your own name
      // holds, and the hexagon goes red so the drawing says which of them
      // the bar is talking about. Pressing them again puts your own name
      // back. Nothing opens here: the profile is one more press, on the
      // name itself (see setBarMember).
      cell.addEventListener('click', () => pickHiveMember(state, cell.dataset.memberId));
      return;
    }
    if (cell.dataset.me) {
      // Not where the petek is standing as something else: a game's board,
      // or a stop of the home screen that draws no free seats.
      cell.addEventListener('click', () => {
        if (cell.closest('.ist-hive-game-on, .fbl-seats-off')) return;
        openHiveCall(state, null);
      });
    }
  }

  function wireHiveEvents(state) {
    const mount = document.getElementById('po-hive-mount');
    if (!mount) return;

    // Bound to each cell, never to `document`: all three carousel pages
    // share one document (see router.js), so a document-level handler
    // would keep firing after navigating away from Anahane.
    // Only the cells that answer a press. The ghost field is the bulk of
    // what is on the plane at the outermost depth and none of it is a
    // control, so it is never walked here.
    mount.querySelectorAll('.ist-hive-cell[data-dir], .ist-hive-cell[data-member-id], .ist-hive-cell[data-me]')
      .forEach(cell => wireHiveCell(state, cell));

  }

  // ══════════════════════════════════════════════════════════════
  // THE CALL — how two members come to stand side by side
  //
  // A free "+" (or your own hexagon) opens a CARD at the foot of the
  // screen, and the petek stays above it: it moves a little closer and
  // slides AWAY from the pressed side (press the lower right, it goes up
  // and to the left), so the place being given and the room round it are
  // what the reader is looking at. The map steps back behind it all.
  //
  // The card carries a short film of what is about to happen: the link
  // goes out, they press it, and they land -- WITH everybody beside them.
  // Every other run the film shows the one thing that stops it: no room
  // for you around them. Nobody is ever left behind (hive_claim_slot
  // carries a petek over whole or not at all).
  //
  // Then the same movement for real. While the card is open it asks
  // whether the seat has been taken, and whoever took it arrives on the
  // stage with their own neighbours, a step fainter than yours. The other
  // half -- "they called me, I have a code" -- is one press on the card.
  //
  // THE STAGE is its own SVG over the petek, drawn from the same cells and
  // started exactly on the real one, which is hidden while it is up. The
  // real petek's window is cut to the coast and fitted by fitHive, and
  // nothing here has to argue with either.
  // ══════════════════════════════════════════════════════════════
  const HIVE_CALL_ID = 'hive-call-overlay';
  const HIVE_CALL_POLL_MS = 4000;
  let _call = null;       // the card that is open: { sb, dir, offer, error, sent, claiming, stage }
  let _callSent = null;   // { sb, code } of a link sent and not yet answered
  let _callTimer = 0;
  let _callChecking = false;

  function callT(k) { return (global.I18N && I18N.t) ? I18N.t(k) : k; }
  function callStill() { return global.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function callWait(ms) { return new Promise(r => setTimeout(r, ms)); }

  function ensureHiveCall() {
    let el = document.getElementById(HIVE_CALL_ID);
    if (el) return el;
    el = document.createElement('div');
    el.className = 'ist-sheet-overlay ist-sheet-under-bars hc-overlay';
    el.id = HIVE_CALL_ID;
    el.hidden = true;
    el.innerHTML = `
      <div class="ist-sheet-backdrop"></div>
      <svg class="hc-stage" id="hc-stage" aria-hidden="true" focusable="false"></svg>
      <div class="ist-sheet hc-card" role="dialog" aria-modal="true" aria-labelledby="hive-call-title">
        <button type="button" class="ist-sheet-close" aria-label="Kapat" title="Kapat"><img class="close-icon" src="assets/cross.png" alt=""></button>
        <div class="ist-sheet-body hc-body" id="hive-call-body"></div>
      </div>
    `;
    document.body.appendChild(el);
    el.querySelector('.ist-sheet-backdrop').addEventListener('click', closeHiveCall);
    el.querySelector('.ist-sheet-close').addEventListener('click', closeHiveCall);
    if (IstSheet.swipeDown) IstSheet.swipeDown(el, { onDismiss: closeHiveCall });
    // Capture, and stopped: the page under it has Escapes of its own (the
    // whole petek, an evening's card) that this press is not for.
    global.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !_call) return;
      e.stopPropagation();
      closeHiveCall();
    }, true);
    global.addEventListener('resize', () => { if (_call) poseCallStage(_call); });
    // Back from the share sheet, or from the chat the link was sent in.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkHiveCall(); });
    return el;
  }

  // ── The stage ──
  // Drawn in units of a hexagon 100 wide; the camera (.hc-cam) is one
  // transform, so a move is the compositor's and never a redraw.
  const CALL_CARD_GAP = 22;    // .hc-card's own gap over the bar: the logo stands out of it
  const CALL_STEP_X = 109;
  const CALL_STEP_Y = 99.1;    // the flat petek's own packing (--ist-hive-step-y)
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function callXY(q, r) { return [(q + r / 2) * CALL_STEP_X, r * CALL_STEP_Y]; }
  function svgEl(name, attrs, parent) {
    const n = document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach(k => n.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(n);
    return n;
  }
  // One hexagon. The outer <g> holds its place, the inner one is what moves.
  function callHex(parent, x, y, label, cls, w, sub) {
    w = w || 100;
    const at = svgEl('g', { class: 'hc-h ' + cls }, parent);
    at.style.transform = `translate(${x}px, ${y}px)`;
    const g = svgEl('g', {}, at);
    const pts = [[0, -0.5774], [0.5, -0.2887], [0.5, 0.2887], [0, 0.5774], [-0.5, 0.2887], [-0.5, -0.2887]]
      .map(p => p.map(v => (v * w).toFixed(2)).join(',')).join(' ');
    svgEl('polygon', { points: pts, class: 'hc-foot', transform: `translate(0 ${w * 0.047})` }, g);
    const face = svgEl('polygon', { points: pts, class: 'hc-face' }, g);
    const text = svgEl('text', { y: w * 0.06, class: 'hc-name' }, g);
    const h = { at, g, face, text, x, y, w };
    if (sub) {
      const t = svgEl('text', { y: 15, class: 'hc-name hc-sub' }, g);
      t.textContent = sub.toLocaleUpperCase('tr-TR');
      t.style.fontSize = Math.min(9.5, 80 / (sub.length * 0.78)).toFixed(2) + 'px';
      text.setAttribute('y', 0);
    }
    callLabel(h, label);
    return h;
  }
  function callLabel(h, label) {
    // A name is set in capitals, as it is on the petek itself.
    label = String(label || '').toLocaleUpperCase('tr-TR');
    h.text.textContent = label;
    h.text.style.fontSize = (Math.min(0.17, 0.8 / (Math.max(1, label.length) * 0.7)) * h.w).toFixed(2) + 'px';
  }
  // The avatar in place of the name, when that is what the petek under the
  // stage is showing (asked of the petek itself, so the two always agree).
  function callFace(h, avatar) {
    const st = _call && _call.stage;
    if (!st || !st.faces || !global.IstAvatar || avatar[0]) return h;
    const box = document.createElement('div');
    box.innerHTML = IstAvatar.html(...avatar);
    const art = box.querySelector('svg');
    if (!art) return h;
    // The tones are the class's; its width and height are not wanted here.
    const g = svgEl('g', { class: 'ist-avatar-px', 'clip-path': 'url(#hc-face-clip)' }, h.g);
    art.removeAttribute('class');
    const [w, t] = [96.6, 111.54];
    Object.entries({ x: -w / 2, y: -t / 2, width: w, height: t }).forEach(([k, v]) => art.setAttribute(k, v));
    g.appendChild(art);
    h.at.classList.add('hc-faced');
    return h;
  }
  const memberAvatar = (c) => [c.avatar_url, c.avatar_hair, c.avatar_hat, c.avatar_accessory, c.avatar_shirt];
  function callAnim(node, frames, ms, easing) {
    const a = node.animate(frames, { duration: callStill() ? 1 : ms, easing: easing || 'cubic-bezier(.2,.8,.25,1)', fill: 'forwards' });
    return a.finished.catch(() => {});
  }
  function callMove(x, y, s) { return `translate(${x}px, ${y}px) scale(${s == null ? 1 : s})`; }

  // Where the real petek's own hexagon stands right now.
  function callHome() {
    const me = document.querySelector('#po-hive-plane .ist-hive-me');
    const r = me && me.getBoundingClientRect();
    if (!r || !r.width) return { x: global.innerWidth / 2, y: global.innerHeight * 0.6, w: 80 };
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
  }

  function buildCallStage(call) {
    const svg = document.getElementById('hc-stage');
    svg.innerHTML = '';
    const cam = svgEl('g', { class: 'hc-cam' }, svg);
    const stage = call.stage = { svg, cam, known: new Map(), seats: [], hot: null };
    const worn = document.querySelector('#po-hive-plane .ist-hive-me .ist-hive-face');
    stage.faces = !!worn && Number(getComputedStyle(worn).opacity) > 0.5;
    svgEl('polygon', { points: '0,-55.77 48.3,-27.89 48.3,27.89 0,55.77 -48.3,27.89 -48.3,-27.89' },
      svgEl('clipPath', { id: 'hc-face-clip' }, svg));
    const p = (_hive && _hive.profile) || {};
    const taken = new Set();
    const put = (q, r, label, cls, sub) => { const [x, y] = callXY(q, r); return callHex(cam, x, y, label, cls, 100, sub); };
    ((_hive && _hive.hive && _hive.hive.hidden) || []).forEach(c => {
      if (hiveRing(c.q, c.r) !== 1) return;
      taken.add(c.q + ',' + c.r);
      put(c.q, c.r, '', 'hc-hid');
    });
    hiveCellsNow().forEach(c => {
      if (hiveRing(c.q, c.r) !== 1) return;
      taken.add(c.q + ',' + c.r);
      stage.known.set(String(c.member_id), callFace(put(c.q, c.r, hiveMemberFirstName(c), 'hc-near', hiveMemberDistrict(c)), memberAvatar(c)));
    });
    HIVE_DIRS.forEach(([q, r], d) => {
      if (taken.has(q + ',' + r)) return;
      const h = put(q, r, '', 'hc-seat');
      callLabel(h, '+');
      h.text.style.fontSize = '22px';
      h.text.setAttribute('y', 12);
      h.key = q + ',' + r;
      stage.seats.push(h);
      if (d === call.dir) h.at.classList.add('hc-given');
    });
    stage.me = put(0, 0, capitalizeName(String(p.first_name || '').trim()) || callT('profile.hive.level.self'), 'hc-me');
    callFace(stage.me, [_hive && _hive.avatarUrl, _hive && _hive.avatarHair, _hive && _hive.avatarHat, _hive && _hive.avatarAccessory, _hive && _hive.avatarShirt]);
    if (call.dir != null) {
      const [q, r] = HIVE_DIRS[call.dir];
      stage.u = callXY(q, r);
      stage.hot = put(q, r, '?', 'hc-hot');
      if (!callStill()) callAnim(stage.hot.g, [{ transform: 'scale(.2)' }, { transform: 'scale(1)' }], 520, 'cubic-bezier(.3,1.5,.5,1)');
    }
    // On the real petek first, then the camera moves: no hand-over to see.
    const home = callHome();
    cam.style.transition = 'none';
    cam.style.transform = callMove(home.x, home.y, home.w / 100);
    stage.home = home;
    svg.classList.remove('hc-open');
    void cam.getBoundingClientRect();
    cam.style.transition = '';
    svg.classList.add('hc-open');
    document.documentElement.classList.add('ist-hive-calling');
  }

  // The camera, and the room the card and the two bars leave it.
  function poseCallStage(call) {
    const el = document.getElementById(HIVE_CALL_ID);
    const st = call.stage;
    if (!el || !st) return;
    const top = document.getElementById('ist-pc-mount');
    const foot = document.querySelector('.section-rule > header');
    const topH = top && top.offsetHeight ? Math.max(0, top.getBoundingClientRect().bottom) : 0;
    const footH = foot && foot.offsetHeight && getComputedStyle(foot).position === 'fixed'
      ? Math.max(0, global.innerHeight - foot.getBoundingClientRect().top) : 0;
    el.style.setProperty('--hc-top', topH + 'px');
    el.style.setProperty('--hc-foot', footH + 'px');
    const card = el.querySelector('.hc-card');
    const wide = global.matchMedia('(min-width: 769px)').matches;
    const cx = wide ? st.home.x : global.innerWidth / 2;
    el.style.setProperty('--hc-x', cx + 'px');
    const floor = global.innerHeight - footH - CALL_CARD_GAP - card.offsetHeight;
    const room = Math.max(90, floor - topH);
    const w = Math.max(38, Math.min(st.home.w * 1.14, room / 3.2, global.innerWidth * 0.3));
    const u = st.u || [0, 0], k = 0.62 * w / 100;
    st.cam.style.transform = callMove(cx - u[0] * k, topH + room / 2 - u[1] * k, w / 100);
  }

  // ── The film ── two peteks at the size of the card. `turn` counts the
  // runs: they come, then they cannot, then they come.
  const FILM_W = 42, FILM_X = 100, FILM_Y = 66, FILM_FAR = 104;
  function filmStep(i) {
    document.querySelectorAll('#hc-steps > span').forEach((s, j) => s.classList.toggle('on', i === j));
  }
  function drawFilm(svg, full) {
    svg.innerHTML = '';
    const m = FILM_W * 1.09, y = FILM_W * 0.991;
    callHex(svg, FILM_X - m, FILM_Y, '', 'hc-near', FILM_W);
    callHex(svg, FILM_X + m, FILM_Y, '', 'hc-seat', FILM_W);
    const me = callHex(svg, FILM_X, FILM_Y, callT('profile.hive.level.self'), 'hc-me', FILM_W);
    const them = svgEl('g', {}, svg);
    const spots = [[1, 0], [0.5, -1], [0.5, 1]].concat(full ? [[-0.5, -1], [-0.5, 1], [-1, 0]] : []);
    const cells = spots.map(([a, b]) => callHex(them, FILM_X + m + a * m, FILM_Y + b * y, '', 'hc-far', FILM_W));
    const o = callHex(them, FILM_X + m, FILM_Y, callT('profile.hive.call.they'), 'hc-near', FILM_W);
    [me, o].forEach(h => { h.text.style.fontSize = '12px'; h.text.setAttribute('y', 4); });
    return { me, them, o, block: cells[5] };
  }
  async function runFilm(call) {
    const svg = document.getElementById('hc-film');
    const line = document.getElementById('hc-line');
    if (!svg || !line) return;
    if (callStill()) { drawFilm(svg, false); return; }
    // Played only while this card is the one on the screen and still
    // showing its film; every wait asks again.
    const on = () => _call === call && !call.sent && svg.isConnected;
    const slide = (x) => ({ transform: `translate(${x}px, 0)` });
    for (let turn = 0; on(); turn++) {
      const full = turn % 2 === 1;
      const f = drawFilm(svg, full);
      line.textContent = callT(full ? 'profile.hive.call.film.full' : 'profile.hive.call.film.with');
      f.them.style.transform = slide(FILM_FAR).transform;
      filmStep(0);
      await callWait(500); if (!on()) return;
      const mail = svgEl('g', { class: 'hc-mail' }, svg);
      svgEl('rect', { x: -14, y: -10, width: 28, height: 20 }, mail);
      svgEl('path', { d: 'M-14-10L0 3L14-10' }, mail);
      const to = FILM_X + FILM_W * 1.09 + FILM_FAR;
      await callAnim(mail, [{ transform: callMove(FILM_X, FILM_Y - 14, 0.4) },
        { transform: callMove((FILM_X + to) / 2, 16, 1.1) }, { transform: callMove(to, FILM_Y - 8, 0.9) }], 900, 'ease-in-out');
      mail.remove(); if (!on()) return;
      filmStep(1);
      f.o.at.classList.add('hc-hot');
      await callWait(500); if (!on()) return;
      if (full) {
        await callAnim(f.them, [slide(FILM_FAR), slide(24)], 480, 'cubic-bezier(.5,0,.9,.5)'); if (!on()) return;
        f.block.at.classList.add('hc-hot');
        f.block.text.textContent = '✕';
        f.block.text.style.fontSize = '24px';
        f.block.text.setAttribute('y', 8);
        f.them.appendChild(f.block.at);
        f.me.at.classList.add('hc-hit');
        await callAnim(f.them, [24, 31, 24, 31, 24].map(slide), 380, 'linear');
        await callWait(1100); if (!on()) return;
        await callAnim(f.them, [Object.assign({ opacity: 1 }, slide(24)), Object.assign({ opacity: 0 }, slide(150))], 520, 'ease-in');
        await callWait(300);
      } else {
        await callAnim(f.them, [slide(FILM_FAR), slide(-4), slide(0)], 650); if (!on()) return;
        filmStep(2);
        await callWait(1500);
      }
    }
  }

  function openHiveCall(state, dir) {
    if (state !== _hive || !global.IstSheet) return;
    const el = ensureHiveCall();
    // Your own hexagon names no place: the first free one beside you is
    // the one on offer. With none left there is still a code to take.
    const mount = document.getElementById('po-hive-mount');
    if (dir == null) {
      const free = mount && mount.querySelector('.ist-hive-cell[data-dir]');
      dir = free ? parseInt(free.dataset.dir, 10) : null;
    }
    const cell = dir == null ? null : mount && mount.querySelector(`.ist-hive-cell[data-dir="${dir}"]`);
    setHiveOpen(state, dir == null ? null : { dir }, cell);
    const call = _call = { sb: state.sb, dir, offer: null, error: '', sent: '', claiming: false, coding: dir == null };
    paintHiveCall();
    IstSheet.open(el);
    buildCallStage(call);
    poseCallStage(call);
    clearInterval(_callTimer);
    _callTimer = setInterval(checkHiveCall, HIVE_CALL_POLL_MS);
    if (dir != null) mintHiveCall();
  }

  function closeHiveCall() {
    if (!_call) return;
    const st = _call.stage;
    _call = null;
    clearInterval(_callTimer);
    const el = document.getElementById(HIVE_CALL_ID);
    const active = document.activeElement;
    if (el && active && el.contains(active)) active.blur();
    if (_hive && _hive.hiveOpen) setHiveOpen(_hive, null, null);
    // Back onto the real petek, wherever it now stands (somebody may have
    // arrived, which re-fits it), and the two change places there.
    if (st) {
      const home = callHome();
      st.cam.style.transform = callMove(home.x, home.y, home.w / 100);
      st.svg.classList.remove('hc-open');
      if (st.hot) st.hot.at.classList.add('hc-gone');
      // The petek at rest draws one ring, so the rest leave on the way.
      (st.past || []).forEach(h => h.at.classList.add('hc-gone'));
    }
    const done = () => {
      if (_call) return;
      document.documentElement.classList.remove('ist-hive-calling');
      const svg = document.getElementById('hc-stage');
      if (svg) svg.innerHTML = '';
    };
    if (el) IstSheet.close(el, done); else done();
  }

  // What the card says. Three faces: the call (film, button), the link on
  // its way, and the field for somebody who was called themselves.
  function paintHiveCall() {
    const call = _call;
    const body = document.getElementById('hive-call-body');
    if (!call || !body) return;
    const en = !!(global.I18N && I18N.isEnglish && I18N.isEnglish());
    const T = (k) => esc(callT('profile.hive.call.' + k));
    const card = body.closest('.hc-card');
    card.classList.toggle('hc-coding', !!call.coding);
    const steps = `<div class="hc-steps" id="hc-steps"><span>${T('step1')}</span><span>${T('step2')}</span><span>${T('step3')}</span></div>`;
    const err = call.error ? `<p class="ui-note ui-err" role="alert">${esc(call.error)}</p>` : '';
    const code = `
      <div class="hc-code">
        <p class="ui-note">${T('code')}</p>
        <span class="ui-code">${call.offer ? esc(call.offer.code) : '••••••'}</span>
      </div>`;
    let html;
    if (call.coding) {
      html = `
        <h2 class="ui-h" id="hive-call-title">${T('take')}</h2>
        ${call.dir == null ? `<p class="ui-body">${T('full')}</p>` : ''}
        <form class="hc-form" id="hc-take" novalidate>
          <p class="ui-body">${T('take.how')}</p>
          <input class="ui-field" id="hc-code" type="text" autocomplete="off" autocapitalize="characters"
                 autocorrect="off" spellcheck="false" enterkeyhint="go"
                 placeholder="${T('take.field')}" aria-label="${T('take.field')}">
          <p class="ui-note ui-err" id="hc-take-err" role="alert" hidden></p>
          <button type="submit" class="ui-btn ui-block" id="hc-take-btn">${T('take.do')}</button>
        </form>
        ${call.dir == null ? '' : `<button type="button" class="ui-link" id="hc-swap">${T('back')}</button>`}`;
    } else if (call.sent) {
      html = `
        <h2 class="ui-h" id="hive-call-title">${esc(callT(call.sent === 'copied' ? 'profile.hive.link.copied' : 'profile.hive.call.way'))}</h2>
        ${steps}
        <p class="ui-body" role="status">${T('way.how')}</p>
        ${err}${code}
        <button type="button" class="ui-btn ui-ghost ui-block" id="hc-send">${T('again')}</button>`;
    } else {
      // Only a page that loads invite.js can send a link; the code is
      // enough everywhere else.
      html = `
        <h2 class="ui-h" id="hive-call-title">${T('title')}</h2>
        <svg class="hc-film" id="hc-film" viewBox="0 0 330 134" aria-hidden="true" focusable="false"></svg>
        ${steps}
        <p class="ui-body" id="hc-line">${T('film.with')}</p>
        ${err}
        ${global.IstInvite ? `<button type="button" class="ui-btn ui-block" id="hc-send" ${call.offer || call.error ? '' : 'disabled'}>${T('give.do')}</button>` : code}
        <button type="button" class="ui-link" id="hc-swap">${T('have')}</button>`;
    }
    body.scrollTop = 0;
    body.innerHTML = `<div class="hc" lang="${en ? 'en' : 'tr'}">${html}</div>`;
    const by = (id) => document.getElementById(id);
    if (by('hc-send')) by('hc-send').addEventListener('click', sendHiveCall);
    if (by('hc-swap')) by('hc-swap').addEventListener('click', () => {
      call.coding = !call.coding;
      paintHiveCall();
      if (call.coding) by('hc-code').focus();
    });
    if (by('hc-take')) by('hc-take').addEventListener('submit', (e) => { e.preventDefault(); claimHiveCall(); });
    if (by('hc-film')) runFilm(call);
    if (call.sent) filmStep(1);
    if (call.stage) {
      const hot = call.stage.hot;
      if (hot) {
        callLabel(hot, call.sent ? callT('profile.hive.call.onway') : '?');
        hot.at.classList.toggle('hc-waiting', !!call.sent);
      }
      poseCallStage(call);
    }
  }

  // The place's own code. It stands until somebody takes the place
  // (db/hive_invite_links_v2_standing.sql), so asking twice answers the
  // same one.
  async function mintHiveCall() {
    const call = _call;
    if (!call) return;
    let row = null;
    try {
      const { data, error } = await call.sb.rpc('hive_offer_slot', { p_dir: call.dir });
      if (!error) row = Array.isArray(data) ? data[0] : data;
    } catch (e) { row = null; }
    if (_call !== call) return;
    call.offer = row && row.code ? row : null;
    call.error = call.offer ? '' : callT('profile.hive.err.failed');
    // Under a film that is playing, or a code being typed, only the button
    // wakes up: a repaint would restart the one and empty the other.
    const send = document.getElementById('hc-send');
    if (call.offer && !call.sent && (call.coding || send)) { if (send) send.disabled = false; return; }
    if (!call.coding) paintHiveCall();
  }

  // The link, through the phone's own share sheet (invite.js). The code is
  // already here, so the share is asked for inside the press itself --
  // which is what Safari insists on.
  async function sendHiveCall() {
    const call = _call;
    if (!call) return;
    if (!call.offer || new Date(call.offer.expires_at).getTime() <= Date.now()) {
      call.offer = null; call.error = ''; call.sent = '';
      paintHiveCall();
      mintHiveCall();
      return;
    }
    const code = call.offer.code;
    const p = (_hive && _hive.profile) || {};
    const res = await IstInvite.share(code, p.first_name || '');
    const went = res === 'shared' || res === 'copied';
    if (went) _callSent = { sb: call.sb, code };
    if (_call !== call) return;
    if (res === 'cancelled') return;
    if (went) call.sent = res;
    call.error = went ? '' : callT('profile.hive.err.failed');
    paintHiveCall();
  }

  // What was typed or pasted: a bare code, the link, or the whole message
  // the link came in. Null when there is no code in it.
  function readHiveCode(raw) {
    const text = String(raw || '').trim();
    const link = /(?:^|[/.\s])p\/?[?/]([a-z0-9]{6})(?![a-z0-9])/i.exec(text);
    const code = (link ? link[1] : text).toUpperCase().replace(/[^A-Z0-9]/g, '');
    return code.length === HIVE_CODE_LENGTH ? code : null;
  }

  // Taking a place somebody offered you. The direction is the offer's, not
  // yours, and every outcome is a status the server hands back (see
  // hive_claim_slot), so nothing here guesses before asking.
  async function claimHiveCall() {
    const call = _call;
    const input = document.getElementById('hc-code');
    const err = document.getElementById('hc-take-err');
    const btn = document.getElementById('hc-take-btn');
    if (!call || !input || call.claiming) return;
    const say = (key) => { err.textContent = key ? callT(key) : ''; err.hidden = !key; };
    const code = readHiveCode(input.value);
    if (!code) { say('profile.hive.err.short'); return; }
    call.claiming = true;
    btn.disabled = true;
    say('');
    let status = 'failed', memberId = null;
    try {
      const { data, error } = await call.sb.rpc('hive_claim_slot', { p_code: code });
      const row = Array.isArray(data) ? data[0] : data;
      if (!error && row && row.status) { status = row.status; memberId = row.member_id; }
    } catch (e) { /* said below */ }
    call.claiming = false;
    if (status !== 'ok') {
      if (_call === call) { btn.disabled = false; say('profile.hive.err.' + status); }
      return;
    }
    // In: the whole map is re-fetched rather than one cell patched in,
    // because taking this seat may have carried an entire petek over to
    // meet another -- everybody's coordinates can have changed.
    const st = _hive;
    const before = hiveCellIds();
    if (st) { st.hivePan = { x: 0, y: 0 }; await reloadHiveMap(st); }
    const them = hiveCellsNow().find(c => String(c.member_id) === String(memberId));
    hiveCallDone(them, before, call);
  }

  function hiveCellIds() { return new Set(hiveCellsNow().map(c => String(c.member_id))); }
  function hiveCellsNow() { return (_hive && _hive.hive && _hive.hive.cells) || []; }

  // Has somebody taken the place yet? Asked about the open sheet's code,
  // or about the last link sent once the reader is back in the app.
  async function checkHiveCall() {
    const call = _call;
    const ask = call && call.offer ? { sb: call.sb, code: call.offer.code } : (!call && _callSent);
    if (!ask || _callChecking || document.hidden || !global.IstInvite || !_hive) return;
    _callChecking = true;
    try {
      const who = await IstInvite.info(ask.sb, ask.code);
      if (!who || who.status !== 'spent' || !_hive || _call !== call) return;
      if (_callSent && _callSent.code === ask.code) _callSent = null;
      const before = hiveCellIds();
      await reloadHiveMap(_hive);
      // Whoever is beside the reader now and was not before. Their own
      // neighbours can land beside the reader too, so the one standing in
      // the place that was given is the one who came.
      const near = hiveCellsNow().filter(c => !before.has(String(c.member_id)) && hiveRing(c.q, c.r) === 1);
      const [q, r] = (call && HIVE_DIRS[call.dir]) || [];
      hiveCallDone(near.find(c => c.q === q && c.r === r) || (near.length === 1 ? near[0] : null), before, call);
    } finally {
      _callChecking = false;
    }
  }

  // Side by side. Played on the stage where the card is open, and said by
  // the page (ist-hive-joined) where the reader has already put it away.
  async function hiveCallDone(them, before, call) {
    const name = them ? hiveMemberFirstName(them) : '';
    if (!call) {
      try { document.dispatchEvent(new CustomEvent('ist-hive-joined', { detail: { name } })); } catch (e) {}
      return;
    }
    if (_call !== call) return;
    clearInterval(_callTimer);
    call.offer = null;
    call.sent = call.sent || 'shared';
    if (_hive && _hive.hiveOpen) setHiveOpen(_hive, null, null);
    const active = document.activeElement;
    if (active && active.id === 'hc-code') active.blur();
    const came = hiveCellsNow().filter(c => !before.has(String(c.member_id)) && c !== them);
    const names = came.slice().sort((a, b) => hiveRing(a.q, a.r) - hiveRing(b.q, b.r)).map(hiveMemberFirstName);
    const card = document.querySelector('#' + HIVE_CALL_ID + ' .hc-card');
    card.classList.remove('hc-coding');
    const body = document.getElementById('hive-call-body');
    const T = (k) => esc(callT('profile.hive.call.' + k));
    body.scrollTop = 0;
    body.querySelector('.hc').innerHTML = `
      <h2 class="ui-h" id="hive-call-title" role="status">${esc(name
        ? callT('invite.joined').replace('{name}', name) : callT('profile.hive.call.joined'))}</h2>
      <div class="hc-steps" id="hc-steps"><span>${T('step1')}</span><span>${T('step2')}</span><span>${T('step3')}</span></div>
      <p class="ui-body">${names.length
        ? esc(callT('profile.hive.call.came').replace('{names}', callNames(names))) : T('done')}</p>
      <button type="button" class="ui-btn ui-block" id="hc-ok">${T('ok')}</button>`;
    document.getElementById('hc-ok').addEventListener('click', closeHiveCall);
    filmStep(1);
    poseCallStage(call);
    await callArrive(call, them, before);
    if (_call === call) filmStep(2);
  }

  // "Ali, Deniz ve Can" -- at most three by name, the rest counted: a
  // petek of forty can land beside somebody at once.
  function callNames(names) {
    const and = ' ' + callT('profile.hive.call.and') + ' ';
    if (names.length > 4) return names.slice(0, 3).join(', ') + and + callT('profile.hive.call.more').replace('{n}', names.length - 3);
    return names.length > 1 ? names.slice(0, -1).join(', ') + and + names[names.length - 1] : names[0];
  }

  // They land, and everybody beside them with them. Drawn from the map as
  // it now stands: members already here glide to wherever they are now
  // (the smaller petek is the one that turns when two meet, and that can
  // be the reader's own), the new ones come in as one piece from outside.
  async function callArrive(call, them, before) {
    const st = call.stage;
    if (!st) return;
    const cells = hiveCellsNow();
    st.known.forEach((h, id) => {
      const c = cells.find(x => String(x.member_id) === id);
      if (!c) { h.at.classList.add('hc-gone'); return; }
      [h.x, h.y] = callXY(c.q, c.r);
      h.at.style.transform = `translate(${h.x}px, ${h.y}px)`;
    });
    const now = new Set(cells.map(c => c.q + ',' + c.r));
    st.seats.forEach(h => { h.at.classList.remove('hc-given'); if (now.has(h.key)) h.at.classList.add('hc-gone'); });
    if (st.hot) st.hot.at.classList.add('hc-gone');
    if (them) { st.u = callXY(them.q, them.r); poseCallStage(call); }
    const u = st.u || [0, CALL_STEP_Y];
    const g = svgEl('g', {}, st.cam);
    st.past = [];
    ((_hive && _hive.hive && _hive.hive.hidden) || []).forEach(c => {
      if (hiveRing(c.q, c.r) > 1 && hiveRing(c.q, c.r) < 4) st.past.push(callHex(g, ...callXY(c.q, c.r), '', 'hc-hid'));
    });
    cells.filter(c => !before.has(String(c.member_id)) && c !== them && hiveRing(c.q, c.r) < 4)
      .forEach(c => {
        const h = callFace(callHex(g, ...callXY(c.q, c.r), hiveMemberFirstName(c), 'hc-far', 100, hiveMemberDistrict(c)), memberAvatar(c));
        if (hiveRing(c.q, c.r) > 1) st.past.push(h);
      });
    if (them) callFace(callHex(g, u[0], u[1], hiveMemberFirstName(them), 'hc-near', 100, hiveMemberDistrict(them)), memberAvatar(them));
    const at = (f) => `translate(${u[0] * f}px, ${u[1] * f}px)`;
    await callAnim(g, [{ transform: at(2.4), opacity: 0 }, { transform: at(1.9), opacity: 1, offset: 0.25 }, { transform: at(0.7), opacity: 1 }], 1100);
    await callWait(callStill() ? 0 : 350);
    if (_call !== call) return;
    await callAnim(g, [{ transform: at(0.7) }, { transform: at(-0.06) }, { transform: at(0) }], 520, 'cubic-bezier(.5,0,.4,1)');
    if (_call !== call || callStill()) return;
    const rip = callHex(st.cam, u[0], u[1], '', 'hc-ripple');
    callAnim(rip.g, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.4)', opacity: 0 }], 800).then(() => rip.at.remove());
    [st.me, ...st.known.values()].forEach(h => callAnim(h.g, [{ transform: 'translate(0, 0)' },
      { transform: `translate(${-u[0] * 0.07}px, ${-u[1] * 0.07}px)` }, { transform: 'translate(0, 0)' }], 420));
  }

  // Çıkar — detaching from a member — is parked, not deleted: the panel
  // it lived in is gone (a member's hexagon opens nothing now), and where
  // a detach belongs on a page that is only the drawing is an open
  // question. hive_unbond() is untouched in the database and still
  // refuses a bond inside the week it was made in (see
  // db/hive_lattice_v4.sql); nothing calls it from here for the moment.

  // ── The avatar's face ──
  // Themselves large, and under them every option of one part at a time,
  // each drawn on their own figure: you press the picture of what you want.
  // A part with nothing to choose between has no tab. A locked one is tried
  // on without being worn, and the line says what opens it.
  const AVATAR_PARTS = [
    { col: 'avatarHair',      label: 'profile.avatar.hair',      options: AVATAR_HAIR_OPTIONS,      at: hairOptionIndex },
    { col: 'avatarShirt',     label: 'profile.avatar.shirt',     options: AVATAR_SHIRT_OPTIONS,     at: shirtOptionIndex },
    { col: 'avatarAccessory', label: 'profile.avatar.accessory', options: AVATAR_ACCESSORY_OPTIONS, at: accessoryOptionIndex },
    { col: 'avatarHat',       label: 'profile.avatar.hat',       options: AVATAR_HAT_OPTIONS,       at: hatOptionIndex },
  ];
  const avatarPart = (state) => AVATAR_PARTS.find(p => p.col === state.avatarPart) || AVATAR_PARTS[0];
  const avatarLocked = (opt, state) => accessoryLocked(opt, state)
    || (!!opt.requiresSozcuCount && (state.sozcuCount || 0) < opt.requiresSozcuCount);
  // This member's figure with one part of it swapped.
  function avatarWithHTML(state, col, value) {
    const v = (k) => (k === col ? value : worn(state, k));
    return IstAvatar.html(null, v('avatarHair'), v('avatarHat'), v('avatarAccessory'), v('avatarShirt'));
  }
  const avatarHexHTML = (art, id) => `<span class="ist-pc-cover-picker"><span class="ist-pc-cover-avatar"><span class="ist-pc-cover-art"${id ? ` id="${id}"` : ''}>${art}</span></span></span>`;

  // The way in on Kişiselleştir, said in words: their own figure in three
  // other hairs.
  function avatarRowHTML(state) {
    const en = profileIsEn(state.I18N), hair = AVATAR_PARTS[0];
    const now = hair.at(worn(state, hair.col)), n = hair.options.length;
    const looks = [3, 7, 11].map(by => hair.options[(now + by) % n]);
    return `
        <section class="po-sec">
          <div class="ui-label">Avatar</div>
          <button type="button" class="ui-box po-av-row" id="po-avatar-row">
            <span class="po-av-looks" aria-hidden="true">${looks.map(o => avatarHexHTML(avatarWithHTML(state, hair.col, o.value))).join('')}</span>
            <span class="po-opt-w"><span class="ui-title">${en ? 'Change your avatar' : 'Avatarını değiştir'}</span><span class="ui-sub">${en ? 'Hair, clothes, accessories' : 'Saç, kıyafet, aksesuar'}</span></span>
            <b class="po-opt-go" aria-hidden="true">›</b>
          </button>
        </section>`;
  }

  function avatarStageHTML(state) {
    const part = avatarPart(state), look = state.avatarTry;
    return avatarWithHTML(state, look ? part.col : null, look && look.value) + (look ? AVATAR_LOCK_SVG : '');
  }
  function avatarOptionsHTML(state) {
    const en = profileIsEn(state.I18N), part = avatarPart(state);
    const on = part.at(worn(state, part.col)), look = state.avatarTry;
    return `
          <div class="po-wear" role="group">${part.options.map((o, i) => {
            const locked = avatarLocked(o, state);
            return `
            <button type="button" class="po-wear-o${locked ? ' locked' : ''}${look === o ? ' look' : ''}" data-wear="${i}" aria-pressed="${i === on}">
              ${avatarHexHTML(avatarWithHTML(state, part.col, o.value))}
              <span class="po-wear-n">${locked ? `<span class="po-wear-lock">${LOCK_ICON}</span>` : ''}${esc(en ? o.en : o.short)}</span>
            </button>`;
          }).join('')}</div>`;
  }
  const avatarLockSay = (state) => (!state.avatarTry
    ? (avatarPart(state).options.some(o => avatarLocked(o, state))
      ? (profileIsEn(state.I18N) ? 'The locked ones open with a badge. Press one to see which.' : 'Kilitli olanlar rozetle açılır. Hangisiyle açıldığını görmek için bas.') : '')
    : state.avatarTry.badge ? accessoryLockSay(state.avatarTry, state)
    : `Bunun için ${state.avatarTry.requiresSozcuCount} kez Sözcü olmak gerekiyor. Sen ${state.sozcuCount || 0} kez oldun.`);
  function avatarFaceHTML(state) {
    const parts = AVATAR_PARTS.filter(p => p.options.length > 1), now = avatarPart(state);
    return `
        <div class="po-head po-stage"><div class="po-in">${avatarHexHTML(avatarStageHTML(state), 'po-avatar-preview')}
          <div class="po-stage-say" id="po-wear-say" role="status" aria-live="polite">${esc(avatarLockSay(state))}</div>
        </div></div>
        <div class="po">
          <div class="ui-chips ui-fill po-tabs" role="group" aria-label="${esc(state.I18N.t('profile.avatar'))}">${parts.map(p =>
            `<button type="button" class="ui-chip" data-wear-part="${p.col}" aria-pressed="${p === now}">${esc(state.I18N.t(p.label))}</button>`).join('')}</div>
          <div class="ui-note ui-err po-msg" id="po-avatar-msg" role="status" aria-live="polite"></div>
          <div id="po-wear">${avatarOptionsHTML(state)}</div>
        </div>`;
  }
  function paintAvatarFace(state) {
    const box = document.getElementById('po-wear');
    if (_ov !== state || !box) return;
    // The board may have answered while a locked one was tried on.
    if (state.avatarTry && !avatarLocked(state.avatarTry, state)) state.avatarTry = null;
    const held = document.activeElement && document.activeElement.dataset.wear;
    box.innerHTML = avatarOptionsHTML(state);
    document.getElementById('po-avatar-preview').innerHTML = avatarStageHTML(state);
    document.getElementById('po-wear-say').textContent = avatarLockSay(state);
    document.querySelectorAll('[data-wear-part]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wearPart === avatarPart(state).col)));
    const again = held != null && box.querySelector(`[data-wear="${held}"]`);
    if (again) again.focus({ preventScroll: true });
  }
  function wireAvatarFace(state) {
    const box = document.getElementById('po-wear');
    if (!box) return;
    box.parentElement.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-wear-part]'), opt = e.target.closest('[data-wear]');
      if (tab) { state.avatarPart = tab.dataset.wearPart; state.avatarTry = null; paintAvatarFace(state); return; }
      if (!opt) return;
      const part = avatarPart(state), o = part.options[Number(opt.dataset.wear)];
      state.avatarTry = avatarLocked(o, state) ? o : null;
      // Asked for before it is drawn: `worn` answers with the wish.
      if (!state.avatarTry) writing(state, saveAvatar(state, part.col, o.value));
      paintAvatarFace(state);
    });
  }
  const LOCK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10"></rect>'
    + '<path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';

  // ══════════════════════════════════════════════════════════════
  // TAGS AND PROMPTS (db/profile_prompts.sql)
  //
  // A profile reads like a card you could walk up to somebody about:
  // up to eight short tags and, among the pieces they put on their page
  // (THE PIECES, below), questions from this list answered in their own
  // words.
  //
  // Every question points OUTWARD (a place, an evening, something to
  // teach or argue about): the answer should be a reason to go and meet
  // the person, never a reason to stay and scroll.
  //
  // Gated on the database: a row without profile_prompts is a database
  // that has not run the migration, so nothing is drawn and no editor is
  // offered (profileExtrasOn).
  // ══════════════════════════════════════════════════════════════
  const PROFILE_TAG_MAX = 8;
  const PROFILE_TAG_LEN = 24;
  const PROFILE_PROMPT_COUNT = 3;   // what profile_prompts holds, see profilePieces
  const PROFILE_ANSWER_LEN = 160;
  // A prompt's id is what is stored; never renumber or reuse one, or
  // every answer written to it is suddenly the answer to another question.
  const PROFILE_PROMPTS = [
    { id: 'kahve',     tr: 'Kahve siparişim',                          en: 'My coffee order' },
    { id: 'kose',      tr: 'Semtimin en iyi saklı köşesi',             en: 'The best hidden corner of my neighbourhood' },
    { id: 'pazar',     tr: 'Mükemmel bir İstanbul pazarı',             en: 'A perfect Istanbul Sunday' },
    { id: 'kahvalti',  tr: 'Kahvaltı için gideceğim yer',              en: 'Where I go for breakfast' },
    { id: 'cay',       tr: 'Benimle çay içmek için bir sebep',         en: 'A reason to have tea with me' },
    { id: 'tartisma',  tr: 'Bu konuda seninle tartışırım',             en: "I'll argue with you about" },
    { id: 'ogretirim', tr: 'Sana öğretebileceğim bir şey',             en: 'Something I could teach you' },
    { id: 'kaybol',    tr: 'Kaybolmaya değer bir yer',                 en: 'A place worth getting lost in' },
    { id: 'ogretti',   tr: 'İstanbul bana en çok şunu öğretti',        en: 'What Istanbul taught me most' },
    { id: 'dahacok',   tr: 'Dışarıda daha çok yapmak istediğim şey',   en: "What I'd like to do more of, out there" },
    { id: 'yokus',     tr: 'En sevdiğim yokuş',                        en: 'My favourite hill' },
    { id: 'gece',      tr: 'Gece yarısından sonra beni şurada bulursun', en: "After midnight you'll find me at" },
    { id: 'misafir',   tr: 'Şehre gelen bir misafiri ilk götürdüğüm yer', en: 'Where I take a visitor first' },
    { id: 'semtim',    tr: 'Semtimi tek cümleyle anlatırsam',          en: 'My neighbourhood in one sentence' },
  ];
  const PROFILE_TAG_SUGGEST = ['vapur', 'çay', 'kahve', 'kitap', 'yürüyüş', 'koşu', 'bisiklet', 'kedi',
    'köpek', 'futbol', 'basketbol', 'tavla', 'satranç', 'sinema', 'tiyatro', 'konser', 'fotoğraf',
    'balık', 'yemek', 'müzik', 'sergi', 'dans'];

  function profileExtrasOn(profile) {
    return !!profile && Object.prototype.hasOwnProperty.call(profile, 'profile_prompts');
  }
  function profilePromptById(id) { return PROFILE_PROMPTS.find(p => p.id === id) || null; }
  function profileTags(profile) {
    const a = profile && Array.isArray(profile.profile_tags) ? profile.profile_tags : [];
    return a.filter(t => typeof t === 'string' && t.trim()).slice(0, PROFILE_TAG_MAX);
  }
  function profilePrompts(profile) {
    const a = profile && Array.isArray(profile.profile_prompts) ? profile.profile_prompts : [];
    return a.filter(x => x && typeof x.a === 'string' && x.a.trim() && profilePromptById(x.q))
      .slice(0, PROFILE_PROMPT_COUNT);
  }
  function profileIsEn(I18N) { return !!(I18N && I18N.isEnglish && I18N.isEnglish()); }

  // Tags are printed in capitals (CSS), so each says which language it is
  // cut in: Turkish, unless it is spelled with a letter Turkish lacks.
  function tagLang(t) { return /[qwx]/i.test(t) && !/[çğıöşüİ]/i.test(t) ? 'en' : 'tr'; }

  // The tag row under the cover. Where they were born is a badge's to say.
  function profileTagsHTML(profile) {
    if (!profileExtrasOn(profile)) return '';
    const tags = profileTags(profile);
    if (!tags.length) return '';
    return `
          <ul class="po-tags">
            ${tags.map(t => `<li class="po-tag" lang="${tagLang(t)}">${esc(t)}</li>`).join('')}
          </ul>`;
  }

  // ── The tags, on Kişiselleştir and on their own face ──
  // On Kişiselleştir they are the row of tags a profile shows, each a way
  // into the face where they are added and taken off. Dashed with a "+"
  // always means "press to add".
  function profileTagsEditorHTML(state) {
    const { profile, I18N } = state;
    const en = profileIsEn(I18N);
    const open = state.face === 'tags';
    const tags = profileTags(profile);
    const lower = tags.map(t => t.toLocaleLowerCase('tr-TR'));
    const sugg = PROFILE_TAG_SUGGEST.filter(s => !lower.includes(s)).slice(0, 10);
    const full = tags.length >= PROFILE_TAG_MAX;
    // A tag in the row: pressing it at rest opens the editor, where each
    // one carries its own × to take it off.
    const tag = (text, attr) => open
      ? `<li class="po-tag"><span lang="${tagLang(text)}">${esc(text)}</span><button type="button" class="po-tag-x" ${attr} aria-label="${esc((en ? 'Remove: ' : 'Kaldır: ') + text)}">×</button></li>`
      : `<li><button type="button" class="po-tag" lang="${tagLang(text)}" data-tags-open>${esc(text)}</button></li>`;
    return `
        <section class="po-sec" id="po-tags-ed">
          ${open ? `<p class="ui-body">${en ? 'A word or two about you.<br>They stand at the top of your page.' : 'Seni anlatan bir iki kelime.<br>Sayfanın en üstünde durur.'}</p>` : ''}
          <div class="ui-label">${esc(en ? 'Tags' : 'Etiketler')} · ${tags.length}/${PROFILE_TAG_MAX}</div>
          <ul class="po-tags po-tags-ed">
            ${tags.map((t, i) => tag(t, `data-tag-del="${i}"`)).join('')}
            ${!open && !full ? `<li><button type="button" class="po-tag po-tag-off" data-tags-open="add">+ ${esc(en ? 'Add a tag' : 'Etiket ekle')}</button></li>` : ''}
          </ul>
          ${!open ? '' : full ? `<p class="ui-note">${esc(en ? 'Eight is the most. Remove one to add another.' : 'En fazla sekiz. Yenisini eklemek için birini kaldır.')}</p>` : `
          <form class="po-tag-add" id="po-tag-form" autocomplete="off">
            <input class="ui-field" id="po-tag-in" maxlength="${PROFILE_TAG_LEN}" placeholder="${esc(en ? 'Add a tag' : 'Etiket ekle')}" enterkeyhint="done">
            <button type="submit" class="ui-btn ui-small">${esc(en ? 'Add' : 'Ekle')}</button>
          </form>
          ${sugg.length ? `<div class="ui-chips po-tag-sugg">${sugg.map(s => `<button type="button" class="ui-chip" data-tag-add="${esc(s)}" lang="tr">+ ${esc(s)}</button>`).join('')}</div>` : ''}`}
          <div class="ui-note ui-err po-msg" id="po-tags-msg" role="status"></div>
        </section>`;
  }

  // ── THE PIECES (db/profile_items.sql) ──
  // What stands on a member's page is what they put there, in their own
  // order, up to PIECE_MAX of them, every one optional:
  //   { t: 'prompt', q, a }  a question answered
  //   { t: 'event', id }     an evening they put on
  //   { t: 'won', k }        a place they finished in (milestonesOf's key)
  //   { t: 'games' }         the last day they played, whichever it is
  // An evening and a place are only pointed at: whoever opens the page
  // looks them up again, so one that was taken back, that does not reach
  // them, or that never was, is not drawn.
  //
  // profile_items null is a member who has not arranged anything: the
  // answers they gave when there were three fixed questions stand there
  // and nothing else. profile_prompts goes on being written with the first
  // three answers, for an app that has not been updated. A database without
  // the column offers questions alone and keeps them where they always were.
  const PIECE_MAX = 6;
  function piecesOn(profile) {
    return !!profile && Object.prototype.hasOwnProperty.call(profile, 'profile_items');
  }
  function pieceMax(profile) { return piecesOn(profile) ? PIECE_MAX : PROFILE_PROMPT_COUNT; }
  function profilePieces(profile) {
    const own = profile && Array.isArray(profile.profile_items) ? profile.profile_items : null;
    if (!own) return profilePrompts(profile).map(p => ({ t: 'prompt', q: p.q, a: p.a }));
    return own.filter(p => p && (p.t === 'games'
      || (p.t === 'prompt' && profilePromptById(p.q) && typeof p.a === 'string' && p.a.trim())
      || (p.t === 'event' && typeof p.id === 'string')
      || (p.t === 'won' && typeof p.k === 'string'))).slice(0, PIECE_MAX);
  }
  // The pieces as they stand while the sheet is open. What is typed and not
  // saved is kept per piece ('new' for the one being added).
  function ensurePieces(state) {
    if (state.pieces) return;
    state.pieces = profilePieces(state.profile).map(p => Object.assign({}, p));
    state.pieceDrafts = new Map();
    state.pieceOpen = null;      // an index, or 'new'
    state.pieceKind = null;      // what 'new' is going to be
  }
  // Where they finished, for the list to choose from. state.won: undefined
  // while it is being read, null when it could not be.
  function askWon(state) {
    if (!document.getElementById('po-pieces') || state.wonAsk) return;
    const board = window.IstScoreboard && IstScoreboard.memberRecord;
    state.wonAsk = (board ? IstScoreboard.memberRecord(state.sb, state.user.id).catch(() => null) : Promise.resolve(null))
      .then(rec => {
        state.won = rec ? milestonesOf(rec, state.profile) : null;
        if (!rec) state.wonAsk = null;
        if (_ov === state) repaintPieces(state);
      });
  }
  // A piece in two lines of words: { icon, label, title (HTML), won }.
  // null: it is not there any more. undefined: not known (yet).
  function pieceWords(p, state) {
    const en = profileIsEn(state.I18N);
    if (p.t === 'prompt') { const q = profilePromptById(p.q); return { icon: 'say', label: en ? q.en : q.tr, title: `<span lang="${tagLang(p.a)}">${esc(p.a)}</span>`, caps: true }; }
    if (p.t === 'games') {
      const day = state.line && state.line.day;
      return { icon: 'games', label: en ? 'Games' : 'Oyunlar', title: esc((en ? 'The last day you played' : 'Son oynadığın gün') + (day && day.iso ? ` · ${lineDayText(day.iso, en)}` : '')) };
    }
    if (p.t === 'event') {
      if (!state.ownEvents) return undefined;
      const e = state.ownEvents.find(x => x.id === p.id);
      return e ? Object.assign(eventWords(e, en), { icon: 'event', plan: e.audience === 'petek' }) : null;
    }
    if (!state.won) return undefined;
    const m = state.won.find(x => x.key === p.k);
    return m ? Object.assign(milestoneWords(m, en), { won: true }) : null;
  }
  const PIECE_ICON = { event: 'event', won: 'medal' };

  // #po-pieces: on Kişiselleştir the page itself, a row per piece, and on
  // the 'piece' face the one that was pressed (or what to put in an empty
  // place): what is it, then which one, one question a screen.
  function piecesEditorHTML(state) {
    return state.pieceOpen == null ? piecesListHTML(state) : pieceFaceHTML(state);
  }
  const PIECE_MSG = '<div class="ui-note ui-err po-msg" id="po-piece-msg" role="status"></div>';
  function pieceWordsNow(p, state) {
    const en = profileIsEn(state.I18N), w = pieceWords(p, state);
    return w || { icon: PIECE_ICON[p.t], label: p.t === 'event' ? (en ? 'Event' : 'Etkinlik') : (en ? 'Achievement' : 'Başarı'),
      title: w === null ? (en ? 'Gone, it does not show on your page' : 'Artık yok, sayfanda görünmüyor') : '…' };
  }
  const pieceUnsaved = (state, key) => (state.pieceDrafts.has(key) ? `<span class="po-pl-draft">${profileIsEn(state.I18N) ? 'Not saved' : 'Kaydedilmedi'}</span>` : '');
  function piecesListHTML(state) {
    const en = profileIsEn(state.I18N);
    const { pieces, profile } = state;
    const max = pieceMax(profile);
    const rows = pieces.map((p, i) => {
      const w = pieceWordsNow(p, state);
      return stopHTML(w.icon, `<button type="button" class="ui-box po-pl po-pl-held${w.caps ? ' po-pl-caps' : ''}" data-piece-open="${i}">
              <span class="po-pl-q">${esc(w.label)}${pieceUnsaved(state, p)}</span><span class="po-pl-a">${w.title}</span>
              ${pieces.length > 1 ? '<span class="po-grip" aria-hidden="true"></span>' : ''}
            </button>`, w.won ? 'po-stop-won' : '');
    });
    // One empty place at a time, until the page is full.
    if (pieces.length < max) {
      rows.push(stopHTML('plus', `<button type="button" class="po-pl po-pl-empty" data-piece-open="new">${piecesOn(profile) ? (en ? 'Put something here' : 'Bir şey koy') : (en ? 'Pick a question' : 'Bir soru seç')}${pieceUnsaved(state, 'new')}</button>`, 'po-stop-off'));
    }
    return `
        <section class="po-sec" id="po-pieces">
          <div class="ui-label">${en ? 'Your page' : 'Sayfan'} · ${pieces.length}/${max}</div>
          <ol class="po-line po-line-ed">${rows.join('')}</ol>
          ${pieces.length > 1 ? `<p class="ui-note">${en ? 'Press and hold one to move it.' : 'Yerini değiştirmek için basılı tut, sürükle.'}</p>` : ''}
          ${PIECE_MSG}
        </section>`;
  }

  // What the 'piece' face is asking: 'kinds' (what will you put here?),
  // 'asks' (which question?), 'answer', 'event', 'won', or 'up' for one
  // that is on the page and has nothing to write.
  function pieceStep(state) {
    const { pieces, pieceOpen, pieceDrafts } = state;
    if (pieceOpen !== 'new') {
      const p = pieces[pieceOpen];
      return p.t !== 'prompt' ? 'up' : state.pieceAsks ? 'asks' : 'answer';
    }
    const kind = piecesOn(state.profile) ? state.pieceKind : 'prompt';
    if (!kind) return 'kinds';
    if (kind !== 'prompt') return kind;
    return state.pieceAsks || !(pieceDrafts.get('new') || {}).q ? 'asks' : 'answer';
  }
  function pieceTitle(state, en) {
    const w = { kinds: ['Bir şey koy', 'Put something'], asks: ['Soru seç', 'Pick a question'], answer: ['Cevabın', 'Your answer'],
      event: ['Etkinliklerin', 'Your events'], won: ['Başarıların', 'Achievements'], up: ['Sayfanda', 'On your page'] }[pieceStep(state)];
    return w[en ? 1 : 0];
  }
  // "Geri" on this face is one question back; false when it leaves the face.
  function pieceStepBack(state) {
    const step = pieceStep(state), isNew = state.pieceOpen === 'new';
    if (step === 'answer' && isNew) state.pieceAsks = true;
    else if (step === 'asks' && !isNew) state.pieceAsks = false;
    else if (isNew && step !== 'kinds' && piecesOn(state.profile)) { state.pieceKind = null; state.pieceAsks = false; }
    else return false;
    repaintPieces(state, true);
    return true;
  }
  function pieceFaceHTML(state) {
    const en = profileIsEn(state.I18N);
    const T = (tr, eng) => esc(en ? eng : tr);
    const { pieces, pieceOpen } = state;
    const step = pieceStep(state);
    const p = pieceOpen === 'new' ? null : pieces[pieceOpen];
    const opt = (icon, attr, title, sub, off, won) => `<button type="button" class="po-opt${won ? ' po-stop-won' : ''}" ${attr}${off ? ' disabled' : ''}>
              ${icon ? lineNodeHTML(icon) : ''}<span class="po-opt-w"><span class="ui-title">${title}</span>${sub ? `<span class="ui-sub">${sub}</span>` : ''}</span><b class="po-opt-go" aria-hidden="true">›</b>
            </button>`;
    const off = p ? `<button type="button" class="ui-link po-delete po-off" data-piece-del>${T('Sayfandan kaldır', 'Take it off your page')}</button>` : '';
    let inner;
    if (step === 'kinds') {
      const games = pieces.some(x => x.t === 'games'), day = state.line && state.line.day;
      inner = `<div class="ui-box po-opts">
            ${opt('say', 'data-piece-kind="prompt"', T('Bir sorunun cevabı', 'An answer'), T('Seni anlatan bir soru seç, cevapla.', 'Pick a question about you and answer it.'))}
            ${opt('event', 'data-piece-kind="event"', T('Bir etkinliğin', 'An event of yours'), T('Düzenlediğin etkinliklerden biri.', 'One you put on.'))}
            ${opt('medal', 'data-piece-kind="won"', T('Bir başarın', 'An achievement'), T('Haftanın, ayın dereceleri.', 'Where you finished in a week or a month.'))}
            ${opt('games', `data-piece-put="${esc(JSON.stringify({ t: 'games' }))}"`, T('Oyunların', 'Your games'),
              games ? T('Sayfanda.', 'On your page.') : day && !day.iso ? T('Daha oynamadın.', 'You have not played yet.') : T('Son oynadığın günün sonuçları.', 'How your last day went.'), games || !(day && day.iso))}
          </div>`;
    } else if (step === 'asks') {
      const cur = state.pieceDrafts.get(p || 'new') || p || {};
      const taken = pieces.filter(x => x !== p && x.t === 'prompt').map(x => x.q);
      inner = `<div class="ui-box po-opts">${PROFILE_PROMPTS.map(q =>
        opt('', `data-piece-ask="${q.id}"${q.id === cur.q ? ' aria-current="true"' : ''}`, esc(en ? q.en : q.tr), taken.includes(q.id) ? T('Sayfanda.', 'On your page.') : '', taken.includes(q.id))).join('')}</div>`;
    } else if (step === 'answer') {
      const d = state.pieceDrafts.get(p || 'new') || p, q = profilePromptById(d.q);
      inner = `<div class="po-answer">
            <h3 class="ui-h po-caps">${q ? esc(en ? q.en : q.tr) : ''}</h3>
            <textarea class="ui-field" id="po-prompt-in" rows="4" maxlength="${PROFILE_ANSWER_LEN}" aria-label="${T('Cevabın', 'Your answer')}" placeholder="${T('Kendi sözünle yaz', 'In your own words')}">${esc(d.a)}</textarea>
            <div class="po-prompt-foot">
              <button type="button" class="ui-link" data-piece-asks>${T('Başka soru seç', 'Another question')}</button>
              <span class="po-prompt-count" id="po-prompt-count">${d.a.length}/${PROFILE_ANSWER_LEN}</span>
            </div>
            <button type="button" class="ui-btn ui-block" data-piece-save>${p ? T('Kaydet', 'Save') : T('Sayfama koy', 'Put it on my page')}</button>
          </div>${off}`;
    } else if (step === 'up') {
      const w = pieceWordsNow(p, state);
      inner = `<ol class="po-line">${stopHTML(w.icon, tileHTML(stopWordsHTML(w.label, w.title, w.sub)), w.won ? 'po-stop-won' : '')}</ol>
          ${w.plan ? `<p class="ui-note">${T('Bunu, etkinliği kime açtıysan onlar görür.', 'Whoever you opened the event to sees this.')}</p>` : ''}
          ${off.replace('ui-link po-delete', 'ui-btn ui-ghost ui-danger ui-block')}`;
    } else {
      // What there is to choose from, less what is already up.
      const LIST = 12, key = step === 'event' ? 'id' : 'k';
      const up = pieces.filter(x => x.t === step).map(x => x[key]);
      const from = step === 'event' ? (state.line ? state.ownEvents : undefined) : state.won;
      const list = from && from.map(x => (step === 'event' ? { t: 'event', id: x.id } : { t: 'won', k: x.key })).filter(x => !up.includes(x[key]));
      const none = step === 'event'
        ? (up.length ? T('Düzenlediğin başka etkinlik yok.', 'You have put on no other events.') : T('Henüz bir etkinlik düzenlemedin.', 'You have not put on an event yet.'))
        : (up.length ? T('Başka başarın yok.', 'You have no other achievements.') : `${T('Henüz bir başarın yok.', 'No achievements yet.')}<br>${T('Haftayı ilk beşte bitirirsen burada çıkar.', 'Finish a week in the top five and it turns up here.')}`);
      const shown = list && (state.pieceAll ? list : list.slice(0, LIST));
      inner = from === undefined ? `<p class="ui-note">${T('Bakılıyor…', 'Looking…')}</p>`
        : !from ? `<p class="ui-note">${T('Şu an bakılamadı, sonra tekrar dene.', 'Could not look just now, try again later.')}</p>`
        : !list.length ? `<div class="ui-empty">${none}</div>`
        : `<div class="ui-box po-opts">${shown.map(x => { const w = pieceWordsNow(x, state);
            return opt(w.icon, `data-piece-put="${esc(JSON.stringify(x))}"`, w.title, esc(w.label), false, w.won); }).join('')}</div>${
            list.length > shown.length ? `<button type="button" class="ui-link" data-piece-all>${T(`${list.length - shown.length} tane daha`, `Show ${list.length - shown.length} more`)}</button>` : ''}`;
    }
    return `
        <section class="po-sec po-piece" id="po-pieces">
          ${inner}
          ${PIECE_MSG}
        </section>`;
  }
  // Something it was waiting for has landed. Never under somebody typing.
  function repaintPieces(state, pressed) {
    const cur = document.getElementById('po-pieces');
    // Nor under a piece in the hand: the drop repaints.
    if (!cur || state.pieceDrag || (!pressed && cur.querySelector('#po-prompt-in'))) return;
    cur.outerHTML = piecesEditorHTML(state);
    wirePieces(state);
    if (!pressed) return;
    // The next question of the same face.
    renderBar(state);
    document.getElementById('profile-overlay-body').scrollTop = 0;
  }

  async function saveProfileFields(state, patch) {
    const { sb, user } = state;
    const { data, error } = await sb.from('profiles').update(patch).eq('id', user.id).select('id');
    if (error) throw error;
    if (!data || !data.length) throw new Error('no_row');
  }
  function profileSaveError(err, en) {
    if (err && (err.code === '42703' || err.code === 'PGRST204'))
      return en ? 'The database is missing a file from db/ (profile_prompts, profile_items).' : 'Veritabanında db/ dosyalarından biri eksik (profile_prompts, profile_items).';
    return en ? 'Could not save. Try again.' : 'Kaydedilemedi, tekrar dene.';
  }

  function wireProfileTagsEditor(state) {
    const sec = document.getElementById('po-tags-ed');
    if (!sec) return;
    const en = profileIsEn(state.I18N);
    const msg = () => document.getElementById('po-tags-msg');
    const rerender = (focusInput) => {
      const cur = document.getElementById('po-tags-ed');
      if (!cur) return;
      cur.outerHTML = profileTagsEditorHTML(state);
      wireProfileTagsEditor(state);
      if (focusInput) { const i = document.getElementById('po-tag-in'); if (i) i.focus(); }
    };
    // Every change is written at once, like the avatar's rows; a write
    // that fails puts the old list back and says so.
    const commit = async (patch, focusInput) => {
      const prev = {};
      Object.keys(patch).forEach(k => { prev[k] = state.profile[k]; state.profile[k] = patch[k]; });
      rerender(focusInput);
      try { await saveProfileFields(state, patch); return true; }
      catch (err) {
        console.error('[profil etiket]', err);
        Object.assign(state.profile, prev);
        rerender(false);
        const m = msg(); if (m) m.textContent = profileSaveError(err, en);
        return false;
      }
    };
    const addTag = (raw, focusInput) => {
      const t = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, PROFILE_TAG_LEN);
      const m = msg();
      if (!t) return;
      const tags = profileTags(state.profile);
      if (tags.length >= PROFILE_TAG_MAX) return;
      const lower = t.toLocaleLowerCase('tr-TR');
      if (tags.some(x => x.toLocaleLowerCase('tr-TR') === lower)) {
        if (m) m.textContent = en ? 'You already have that tag.' : 'Bu etiket zaten var.';
        return;
      }
      writing(state, commit({ profile_tags: tags.concat(t) }, focusInput));
    };
    const form = document.getElementById('po-tag-form');
    if (form) form.addEventListener('submit', (e) => {
      e.preventDefault();
      addTag(document.getElementById('po-tag-in').value, true);
    });
    sec.addEventListener('click', (e) => {
      if (e.target.closest('[data-tags-open]')) { goFace(state, 'tags'); return; }
      const del = e.target.closest('[data-tag-del]');
      if (del) {
        const tags = profileTags(state.profile).slice();
        tags.splice(Number(del.dataset.tagDel), 1);
        writing(state, commit({ profile_tags: tags }, false));
        return;
      }
      const add = e.target.closest('[data-tag-add]');
      if (add) addTag(add.dataset.tagAdd, false);
    });
  }

  async function writePieces(state, next) {
    const out = next.map(p => Object.assign({}, p));
    const asked = out.filter(p => p.t === 'prompt').slice(0, PROFILE_PROMPT_COUNT).map(p => ({ q: p.q, a: p.a }));
    const patch = piecesOn(state.profile) ? { profile_items: out, profile_prompts: asked } : { profile_prompts: asked };
    await saveProfileFields(state, patch);
    Object.assign(state.profile, patch);
    state.pieces = next;
  }
  const answerOf = (text) => String(text || '').replace(/\s+/g, ' ').trim().slice(0, PROFILE_ANSWER_LEN);
  // The answers typed and left without their own Kaydet. An emptied one is
  // no answer: what was up stays.
  async function saveDrafts(state) {
    const drafts = state.pieceDrafts;
    if (!state.pieces || !drafts || !drafts.size) return true;
    const next = state.pieces.map(p => {
      const d = drafts.get(p), a = d && answerOf(d.a);
      return a ? { t: 'prompt', q: d.q, a } : p;
    });
    const add = drafts.get('new');
    if (add && add.q && answerOf(add.a) && next.length < pieceMax(state.profile)) next.push({ t: 'prompt', q: add.q, a: answerOf(add.a) });
    try {
      if (next.length !== state.pieces.length || next.some((p, i) => p !== state.pieces[i])) await writePieces(state, next);
      drafts.clear();
      return true;
    } catch (err) {
      console.error('[profil sayfası]', err);
      const m = document.getElementById('po-piece-msg');
      if (m) { m.textContent = profileSaveError(err, profileIsEn(state.I18N)); m.scrollIntoView({ block: 'nearest' }); }
      return false;
    }
  }

  function wirePieces(state) {
    const sec = document.getElementById('po-pieces');
    if (!sec) return;
    const en = profileIsEn(state.I18N);
    const ta = document.getElementById('po-prompt-in');
    const say = (text) => { const m = document.getElementById('po-piece-msg'); if (m) m.textContent = text; };
    const at = state.pieceOpen;
    const key = at === 'new' ? 'new' : state.pieces[at];
    const paint = () => {
      const cur = document.getElementById('po-pieces');
      if (!cur) return;
      cur.outerHTML = piecesEditorHTML(state);
      wirePieces(state);
    };
    // An index, 'new', or null for the page itself.
    const show = (next) => {
      state.pieceKind = null;
      state.pieceAll = state.pieceAsks = false;
      if (next == null) { if (state.face === 'piece') goFace(state, 'customize'); else paint(); return; }
      state.pieceOpen = next;
      // What was half written there is what it opens on again.
      if (next === 'new' && state.pieceDrafts.has('new')) state.pieceKind = 'prompt';
      goFace(state, 'piece');
    };
    // Written the moment something is put, moved or taken off.
    const commit = async (next) => {
      const were = Array.from(sec.querySelectorAll('button, textarea')).filter(x => !x.disabled);
      were.forEach(x => { x.disabled = true; });
      try {
        await writePieces(state, next);
        show(null);
        return true;
      } catch (err) {
        console.error('[profil sayfası]', err);
        were.forEach(x => { x.disabled = false; });
        say(profileSaveError(err, en));
        return false;
      }
    };
    const draft = () => state.pieceDrafts.get(key) || (at === 'new' ? { q: '', a: '' } : { q: key.q, a: key.a });
    const keep = (d) => {
      if (at !== 'new' && d.q === key.q && d.a === key.a) state.pieceDrafts.delete(key);
      else state.pieceDrafts.set(key, d);
      say('');
    };
    if (ta) ta.addEventListener('input', () => {
      keep({ q: draft().q, a: ta.value });
      document.getElementById('po-prompt-count').textContent = `${ta.value.length}/${PROFILE_ANSWER_LEN}`;
    });
    // The arrow keys move the row they are on, for whoever cannot drag.
    sec.addEventListener('keydown', async (e) => {
      const b = e.target.closest('.po-pl-held'), by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      if (!b || !by) return;
      e.preventDefault();
      const from = Number(b.dataset.pieceOpen), to = from + by;
      if (state.pieceDrag || to < 0 || to >= state.pieces.length) return;
      const next = state.pieces.slice();
      next.splice(to, 0, next.splice(from, 1)[0]);
      if (!await writing(state, commit(next))) return;
      const row = document.querySelector(`#po-pieces [data-piece-open="${to}"]`);
      if (row) row.focus();
    });
    wirePieceDrag(state, sec, async (from, to) => {
      if (from === to) { state.pieceDrag = false; paint(); return; }
      const next = state.pieces.slice();
      next.splice(to, 0, next.splice(from, 1)[0]);
      const ok = await writing(state, commit(next));
      state.pieceDrag = false;
      if (ok) return;
      // Not saved: everything back where it was, and the reason under it.
      const said = document.getElementById('po-piece-msg');
      const why = said ? said.textContent : '';
      paint(); say(why);
    });
    sec.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b || state.pieceDrag) return;
      const d = b.dataset, pieces = state.pieces;
      if (d.pieceOpen != null) {
        show(d.pieceOpen === 'new' ? 'new' : Number(d.pieceOpen));
      } else if (d.pieceKind) {
        state.pieceKind = d.pieceKind; repaintPieces(state, true);
      } else if (d.pieceAsks != null) {
        state.pieceAsks = true; repaintPieces(state, true);
      } else if (d.pieceAsk) {
        keep({ q: d.pieceAsk, a: draft().a });
        state.pieceAsks = false;
        repaintPieces(state, true);
        const box = document.getElementById('po-prompt-in');
        if (box) box.focus({ preventScroll: true });
      } else if (d.pieceAll != null) {
        state.pieceAll = true; paint();
      } else if (d.piecePut) {
        commit(pieces.concat(JSON.parse(d.piecePut)));
      } else if (d.pieceDel != null) {
        if (await commit(pieces.filter((_, i) => i !== at))) state.pieceDrafts.delete(key);
      } else if (d.pieceSave != null) {
        const a = answerOf(ta.value), was = draft();
        if (!a) { say(en ? 'Write an answer first.' : 'Önce bir cevap yaz.'); ta.focus(); return; }
        const p = { t: 'prompt', q: was.q, a };
        const next = at === 'new' ? pieces.concat(p) : pieces.map((x, i) => (i === at ? p : x));
        state.pieceDrafts.delete(key);
        if (!(await commit(next)) && was.a) state.pieceDrafts.set(key, was);
      }
    });
  }

  // A piece is held until it lifts, then carried up or down the rail; the
  // others make room as it passes and it drops into the gap. A finger that
  // moves before the lift is scrolling. By its grip, or with a mouse, a piece
  // may simply be dragged.
  const PIECE_HOLD_MS = 260;
  function wirePieceDrag(state, sec, drop) {
    let g = null;   // the press, and once lifted the drag
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const forget = () => {
      if (!g) return;
      clearTimeout(g.timer);
      cancelAnimationFrame(g.raf);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', cancel);
      g = null;
    };
    const lift = () => {
      clearTimeout(g.timer);
      const ol = sec.querySelector('.po-line-ed');
      g.rows = Array.from(ol.children).slice(0, state.pieces.length);
      g.box = g.rows.map(li => ({ top: li.offsetTop, h: li.offsetHeight }));
      g.scroller = sec.closest('.ist-sheet-body');
      g.scroll0 = g.scroller ? g.scroller.scrollTop : 0;
      g.y0 = g.y;
      g.to = g.from;
      g.up = true;
      state.pieceDrag = true;
      // The rail stands still while its stops move.
      const last = ol.lastElementChild;
      ol.style.setProperty('--rail', `${last.offsetTop - ol.firstElementChild.offsetTop}px`);
      ol.classList.add('po-dragging');
      g.rows[g.from].classList.add('po-lifted');
      if (typeof global.buzz === 'function') global.buzz('pick');
      g.raf = requestAnimationFrame(tick);
    };
    const place = () => {
      const { rows, box, from } = g;
      const min = box[0].top - box[from].top;
      const end = box[box.length - 1];
      const max = end.top + end.h - box[from].top - box[from].h;
      const dy = Math.max(min - 10, Math.min(max + 10,
        g.y - g.y0 + (g.scroller ? g.scroller.scrollTop - g.scroll0 : 0)));
      rows[from].style.transform = `translateY(${dy}px)`;
      // It has passed a neighbour once its leading edge is over their middle.
      let to = from;
      for (let i = from + 1; i < rows.length; i++) if (box[from].top + box[from].h + dy > box[i].top + box[i].h / 2) to = i;
      for (let i = from - 1; i >= 0; i--) if (box[from].top + dy < box[i].top + box[i].h / 2) to = i;
      if (to === g.to) return;
      g.to = to;
      if (typeof global.buzz === 'function') global.buzz('tick');
      rows.forEach((li, i) => {
        if (i === from) return;
        const by = i > from && i <= to ? -box[from].h : i < from && i >= to ? box[from].h : 0;
        li.style.transform = by ? `translateY(${by}px)` : '';
      });
    };
    // Held near an end of the sheet, the sheet comes along.
    const tick = () => {
      if (!g || !g.up) return;
      if (!sec.isConnected) { state.pieceDrag = false; forget(); return; }
      if (g.scroller) {
        const r = g.scroller.getBoundingClientRect();
        const top = r.top + (parseFloat(getComputedStyle(g.scroller).paddingTop) || 0) + 56;
        const foot = Math.min(r.bottom, innerHeight) - 72;
        const past = g.y < top ? g.y - top : g.y > foot ? g.y - foot : 0;
        // No further than the pieces themselves go.
        const line = g.rows[0].parentElement.getBoundingClientRect().top;   // the box tops are counted from it
        const end = g.box[g.box.length - 1];
        const more = past < 0 ? line + g.box[0].top < top - 40 : line + end.top + end.h > foot + 40;
        if (past && more) g.scroller.scrollTop += Math.max(-12, Math.min(12, past / 5));
      }
      place();
      g.raf = requestAnimationFrame(tick);
    };
    const move = (e) => {
      if (!g || e.pointerId !== g.id) return;
      g.y = e.clientY;
      if (g.up) return;
      const far = Math.hypot(e.clientX - g.x1, e.clientY - g.y1);
      const now = g.grip || e.pointerType === 'mouse';
      if (now ? far > 5 : far > 9) { if (now) lift(); else forget(); }
    };
    const land = (to) => {
      const { rows, box, from } = g;
      const li = rows[from];
      li.classList.add('po-landing');
      const y = to > from ? box[to].top + box[to].h - box[from].top - box[from].h : box[to].top - box[from].top;
      if (to === from) rows.forEach((x, i) => { if (i !== from) x.style.transform = ''; });
      li.style.transform = y ? `translateY(${y}px)` : 'translateY(0)';
      forget();
      // The click this press ends in has gone by before anything is redrawn.
      setTimeout(() => {
        if (sec.isConnected) drop(from, to); else state.pieceDrag = false;
      }, still ? 40 : 190);
    };
    const up = (e) => {
      if (!g || e.pointerId !== g.id) return;
      if (!g.up) { forget(); return; }
      place();
      land(g.to);
    };
    const cancel = (e) => {
      if (!g || e.pointerId !== g.id) return;
      if (g.up) land(g.from); else forget();
    };
    sec.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.po-pl-held');
      if (g || state.pieceDrag || !b || b.disabled || e.button || !e.isPrimary || state.pieces.length < 2) return;
      g = { id: e.pointerId, from: Number(b.dataset.pieceOpen), x1: e.clientX, y1: e.clientY, y: e.clientY, grip: !!e.target.closest('.po-grip') };
      if (e.pointerType !== 'mouse') g.timer = setTimeout(lift, PIECE_HOLD_MS);
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      addEventListener('pointercancel', cancel);
    });
    // Once lifted, neither the page scrolls nor the sheet is thrown down.
    sec.addEventListener('touchmove', (e) => {
      if (!g || !g.up) return;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    }, { passive: false });
    sec.addEventListener('contextmenu', (e) => { if (e.target.closest('.po-pl-held') && g) e.preventDefault(); });
  }

  // ── Kefalet, on the Ayarlar face ──
  // The code this member hands to somebody they vouch for, and everybody
  // who has signed up with it.
  function kefaletHTML(referralCode, sponsoredList, t) {
    const list = sponsoredList || [];
    const items = list.map(p => {
      const name = capitalizeName(`${p.first_name || ''} ${p.last_name || ''}`.trim()) || t('profile.unnamed');
      const nb = p.neighborhood ? (NB_NAMES[p.neighborhood] || p.neighborhood) : '';
      return `<li class="ist-pc-sponsored-item"><span>${esc(name)}</span>${nb ? `<span class="ist-pc-sponsored-nb" lang="tr">${esc(nb)}</span>` : ''}</li>`;
    }).join('');
    return `
        ${referralCode ? `
        <section class="po-sec">
          <div class="ui-label">${esc(t('profile.referralcode'))}</div>
          <div class="ui-box po-code">
            <span class="ui-code">${esc(referralCode)}</span>
            <button type="button" class="ui-btn ui-ghost ui-small" id="po-copy">${esc(t('profile.copy'))}</button>
          </div>
          <p class="ui-note">${esc(t('profile.referralcode.hint'))}</p>
        </section>` : ''}

        <section class="po-sec">
          <div class="ui-label">${esc(t('profile.sponsoredcount'))} · ${list.length} ${esc(t('profile.people'))}</div>
          ${list.length
            ? `<div class="ui-box"><ul class="ist-pc-sponsored-list po-sponsored">${items}</ul></div>`
            : `<div class="ui-empty">${esc(t('profile.sponsored.none'))}</div>`}
        </section>`;
  }

  // ── YOUR OWN PROFILE ──
  // The same head, band and line anybody else sees (see THE LINE), with
  // the three faces' buttons over the line and the account under it: the
  // facts first, the two ways out last. Which blocks a page shows is
  // PROFILE_SECTIONS'.
  function settingsPageHTML(state) {
    const { I18N, user, profile, sponsoredList, kefilOfUser, avatarUrl, avatarHair, avatarHat, avatarAccessory, avatarShirt } = state;
    // One face at a time (see goFace): Profil ('account') is this member's
    // page as everybody else sees it; Kişiselleştir the same page with
    // everything on it pressable, and a face per thing under it; Ayarlar is
    // theirs alone (the app's colours, the kefil code and the people vouched
    // for, the account, the way out).
    const face = state.face;
    const onAccount = face === 'account', editing = face === 'customize';
    const show = sectionsFor(state.page);
    const t = (k) => (I18N && I18N.t) ? I18N.t(k) : k;
    const firstName = profile?.first_name || '';
    const lastName = profile?.last_name || '';
    const displayName = capitalizeName(`${firstName} ${lastName}`.trim()) || user.email.split('@')[0];
    const yasadigiIlce = profile?.neighborhood || '';
    const dogumYeri = profile?.birth_place || '';
    const phone = profile?.phone || '';
    const referralCode = profile?.referral_code || '';
    const palettePref = normalizePalette(profile?.palette_pref);

    const yasadigiDisplay = yasadigiIlce ? (NB_NAMES[yasadigiIlce] || yasadigiIlce) : '—';
    const dogumDisplay = dogumYeri ? (NB_NAMES[dogumYeri] || dogumYeri) : '—';
    const row = (k, v) => `
            <div class="ui-row">
              <div class="ui-row-k">${esc(k)}</div>
              <div class="ui-row-v">${v}</div>
            </div>`;
    const chip = (value, key) => `<button type="button" class="ui-chip" role="radio" data-palette="${value}" aria-checked="${palettePref === value}">${esc(t(key))}</button>`;

    // CSS uppercases by the element's language and the document is
    // lang="tr" whatever the reader chose, so the sheet says which it is
    // in ("Sign out" would otherwise print "SİGN OUT").
    const lang = (I18N.isEnglish && I18N.isEnglish()) ? 'en' : 'tr';
    const extras = show.settings && profileExtrasOn(profile);
    if (extras) ensurePieces(state);
    const en = lang === 'en';
    if (face === 'avatar') return `<div class="po-page" lang="${lang}">${avatarFaceHTML(state)}</div>`;
    if (face === 'badges') return `
      <div class="po-page" lang="${lang}">
        <div class="po-head po-stage"><div class="po-in">${badgesRowHTML(profile, I18N, true, state.badgeSlot)}</div></div>
        <div class="po"><div id="po-badge-pick">${badgePickerHTML(state)}</div></div>
      </div>`;
    if (face === 'tags' || face === 'piece') return `
      <div class="po-page" lang="${lang}"><div class="po">${face === 'tags' ? profileTagsEditorHTML(state) : piecesEditorHTML(state)}</div></div>`;
    return `
      <div class="po-page" lang="${lang}">
        ${face === 'settings' ? '' : headHTML({ profile, avatarUrl, avatarHair, avatarHat, avatarAccessory, avatarShirt, displayName, place: yasadigiDisplay, since: profile?.joined_at || user.created_at, I18N, badges: editing ? 'edit' : 'show', edit: show.settings })}
        ${onAccount && show.line ? bandHTML(user.id) : ''}
      <div class="po">
        ${editing ? `<p class="ui-body po-how">${en ? 'Press what you want to change.<br>Press Save when you are done.' : 'Değiştirmek istediğine bas.<br>Bitince Kaydet\'e bas.'}</p>` : ''}
        ${editing ? avatarRowHTML(state) : ''}
        ${editing && extras ? profileTagsEditorHTML(state) + piecesEditorHTML(state) : ''}
        ${onAccount && show.line ? profileTagsHTML(profile) : ''}

        ${face === 'settings' && show.settings ? `
        <section class="po-sec">
          <div class="ui-label" id="po-palette-lab">${esc(t('profile.colortheme'))}</div>
          <div class="ui-chips ui-fill" id="po-palette" role="radiogroup" aria-labelledby="po-palette-lab">
            ${chip('mono', 'profile.palette.mono')}
            ${chip('earth', 'profile.palette.earth')}
          </div>
          <div class="ui-note ui-err po-msg" id="po-palette-msg" role="status"></div>
        </section>` : ''}

        ${face === 'settings' && show.account ? `
        ${kefaletHTML(referralCode, sponsoredList, t)}
        <section class="po-sec">
          <div class="ui-label">${esc(t('profile.account'))}</div>
          <div class="ui-box ui-rows">
            ${row(t('profile.email'), esc(user.email))}
            ${phone ? row(t('profile.phone'), esc(phone)) : ''}
            ${row(t('profile.birthplace'), esc(dogumDisplay))}
            ${kefilOfUser ? row(t('profile.kefil'), esc((`${kefilOfUser.first_name || ''} ${kefilOfUser.last_name || ''}`.trim() || t('profile.unnamed')).toLocaleUpperCase('tr-TR'))) : ''}
            ${row(t('profile.eventkefilcount'), `${state.eventKefilCount ?? 0} ${esc(t('profile.times'))}`)}
          </div>
        </section>

        <section class="po-sec po-out">
          <button type="button" class="ui-btn ui-ghost ui-block" id="po-signout">${esc(t('profile.signout'))}</button>
          <button type="button" class="ui-link po-delete" id="po-delete-account">${esc(t('profile.deleteaccount'))}</button>
          <div class="ui-note ui-err po-msg" id="po-save-msg" role="status"></div>
        </section>` : ''}

        ${onAccount && show.line ? `<div id="po-public">${ownPublicHTML(state)}</div>` : ''}
      </div>
      </div>
    `;
  }

  // Your own Profil face: what everybody else sees, and nothing on it to
  // change. It lands with state.line. With nothing put on it yet there is
  // one dashed line instead, which leads to the face it is made on.
  function ownPublicHTML(state) {
    const { I18N, line, profile, kefilOfUser: k } = state;
    const en = profileIsEn(I18N);
    if (!line) return profilePieces(profile).length ? '<div class="po-games-wait"></div>' : '';
    const kefil = k ? esc((`${k.first_name || ''} ${k.last_name || ''}`.trim() || I18N.t('profile.unnamed')).toLocaleUpperCase('tr-TR')) : '';
    const bare = profileExtrasOn(profile) && !profilePieces(profile).length
      ? `<button type="button" class="po-pl po-pl-empty" data-go-customize>${esc(en ? 'Put something on your page' : 'Sayfana bir şey koy')}</button>` : '';
    return bare + publicBodyHTML({ line, profile, kefil, events: state.ownEvents, I18N });
  }

  function wireSettingsEvents(state) {
    const { sb, I18N, user } = state;
    const t = (k) => (I18N && I18N.t) ? I18N.t(k) : k;

    if (state.face !== 'account' && state.face !== 'settings') askBadgeFacts(state);
    if (state.face === 'badges') wireBadges(state);
    wireAvatarFace(state);
    document.querySelectorAll('#po-avatar-edit, #po-avatar-row').forEach(b => b.addEventListener('click', () => goFace(state, 'avatar')));
    // On Kişiselleştir a place under the name opens the face it is filled on.
    if (state.face === 'customize') document.querySelectorAll('#po-badges [data-badge-slot]').forEach(b => b.addEventListener('click', () => {
      state.badgeSlot = Number(b.dataset.badgeSlot);
      const there = badgePlaces(state.profile)[state.badgeSlot];
      if (there) state.badgeTab = badgeKind(there);
      goFace(state, 'badges');
    }));
    // Every block below is optional: which ones exist depends on the page
    // this was opened from (see PROFILE_SECTIONS). The petek is no
    // longer one of them — it is a page of its own now (Hane), with its
    // own render path (see mountHivePage).
    if (document.getElementById('po-public') || document.getElementById('po-pieces')) {
      const paint = () => {
        // Closed and opened again, or another face up by now.
        const box = document.getElementById('po-public');
        if (_ov !== state) return;
        repaintPieces(state);
        if (!box) return;
        box.innerHTML = ownPublicHTML(state);
        const go = box.querySelector('[data-go-customize]');
        if (go) go.addEventListener('click', () => goFace(state, 'customize'));
        fillBand(sb, user.id, I18N, document.getElementById('profile-overlay-body'), state.line.sozcu, state.profile);
      };
      if (state.line) paint();
      else {
        if (!state.lineAsk) state.lineAsk = Promise.all([fetchLineData(sb, user.id, true), memberKefilEvents(sb, user.id)]);
        state.lineAsk.then(([line, events]) => { state.line = line; state.ownEvents = events; paint(); });
      }
    }
    wireProfileTagsEditor(state);
    wirePieces(state);
    askWon(state);
    wirePaletteChips(state);
    // The same three actions the petek's Sen depth carries — see
    // wireCopyCode/doSignOut/doDeleteAccount above for why the behaviour
    // is shared and the ids are not.
    wireCopyCode(document.getElementById('po-copy'), state);
    const signoutBtn = document.getElementById('po-signout');
    if (signoutBtn) signoutBtn.addEventListener('click', () => doSignOut(sb));
    const deleteBtn = document.getElementById('po-delete-account');
    if (deleteBtn) deleteBtn.addEventListener('click',
      () => doDeleteAccount(state, deleteBtn, document.getElementById('po-save-msg')));
  }

  // ── The palette is chosen by pressing it ──
  // Two chips, and the one pressed is the app's colours from that
  // instant: Palette.setPalette repaints the page, the maps and the
  // avatars in the same frame (it is the same call a sunset makes), and
  // the choice is written to the profile behind it. It used to be a
  // two-stop slider, a Kaydet button and a page reload -- three steps and
  // a blank screen for a choice between two things. A write that fails
  // puts the old colours back and says so.
  // Language is set by holding the logo (see "Hold the logo and the app
  // changes language" in project.html), not from this page.
  function wirePaletteChips(state) {
    const group = document.getElementById('po-palette');
    if (!group) return;
    const { sb, user } = state;
    const msgEl = document.getElementById('po-palette-msg');
    const paint = (v) => group.querySelectorAll('.ui-chip').forEach(c =>
      c.setAttribute('aria-checked', String(c.dataset.palette === v)));
    group.addEventListener('click', async (e) => {
      const chip = e.target.closest('.ui-chip');
      if (!chip) return;
      const next = normalizePalette(chip.dataset.palette);
      const prev = normalizePalette(state.profile?.palette_pref);
      if (next === prev) return;
      paint(next);
      if (global.Palette) global.Palette.setPalette(next);
      if (state.profile) state.profile.palette_pref = next;
      if (msgEl) msgEl.textContent = '';
      try {
        const { data, error } = await sb.from('profiles').update({ palette_pref: next }).eq('id', user.id).select('id');
        if (error) throw error;
        if (!data || data.length === 0) throw new Error('Profil kaydı bulunamadı. Yönetici ile iletişime geçin.');
      } catch (err) {
        // Only if the reader has not already pressed something else.
        if (normalizePalette(state.profile?.palette_pref) !== next) return;
        paint(prev);
        if (global.Palette) global.Palette.setPalette(prev);
        if (state.profile) state.profile.palette_pref = prev;
        if (msgEl) msgEl.textContent = (err && err.message) || 'Kaydedilemedi.';
      }
    });
  }

  let _ovAvatarMsgTimer = null;
  function showOverlayAvatarMsg(text) {
    const el = document.getElementById('po-avatar-msg');
    if (!el) return;
    el.textContent = text;
    clearTimeout(_ovAvatarMsgTimer);
    _ovAvatarMsgTimer = setTimeout(() => { el.textContent = ''; }, 5000);
  }

  const accessoryBadge = (opt) => BADGES.find(b => b.id === opt.badge);
  const accessoryLocked = (opt, state) => !!opt.badge && !badgeOpen(accessoryBadge(opt), state);
  // "Gözlük takabilmen için Sözlük rozetini alman lazım. …"
  function accessoryLockSay(opt, state) {
    const en = profileIsEn(state.I18N), b = accessoryBadge(opt);
    return (en ? `To wear ${opt.en.toLowerCase()} you need the ${badgeName(b, en)} badge. `
      : `${opt.label} takabilmen için ${badgeName(b, en)} rozetini alman lazım. `) + badgeBoardSay(b, state, en);
  }

  // WHAT IS WORN IS SAVED ONE WRITE AT A TIME. With a dozen options the
  // pictures are pressed faster than a write comes back, and writes let loose
  // together can land out of order. So a press only says what is wanted
  // (`avatarWant`), and one loop per column writes the newest wish until the
  // row holds it. `worn` is what the previews draw: the wish, else the row.
  const AVATAR_COLS = { avatarHair: 'avatar_hair', avatarHat: 'avatar_hat', avatarAccessory: 'avatar_accessory', avatarShirt: 'avatar_shirt' };
  const worn = (state, key) => (state.avatarWant && key in state.avatarWant ? state.avatarWant[key] : state[key]);
  async function saveAvatar(state, key, value) {
    const { sb, user } = state;
    const want = state.avatarWant || (state.avatarWant = {});
    const busy = key in want;
    want[key] = value;
    if (busy) return;
    while (state[key] !== want[key]) {
      const v = want[key];
      const { data, error } = await sb.from('profiles').update({ [AVATAR_COLS[key]]: v }).eq('id', user.id).select('id');
      if (want[key] !== v) { if (!error && data && data.length) state[key] = v; continue; }
      if (error) { delete want[key]; paintAvatarFace(state); showOverlayAvatarMsg('Avatar kaydedilemedi: ' + error.message); return false; }
      if (!data || data.length === 0) { delete want[key]; paintAvatarFace(state); showOverlayAvatarMsg('Profil kaydı bulunamadı. Yönetici ile iletişime geçin.'); return false; }
      state[key] = v;
    }
    delete want[key];
    if (typeof state.onAvatarChange === 'function') state.onAvatarChange(state.avatarHair, state.avatarHat, state.avatarAccessory, state.avatarShirt);
  }

  // ══════════════════════════════════════════════════════════════
  // Shared desktop identity card: avatar, name, neighborhood, top-right
  // button. Mirrors kütüphane.html's own top-of-col-left `.library-card`
  // (kept local there — see the comment above .library-card in
  // profile-card.css). Desktop-only; each page hides #library-card on
  // mobile in its own <768px query since #ist-pc-mount already covers that.
  //
  // Each page that calls this wants a different button: kütüphane's own
  // local card (not this shared one) keeps the settings gear; anahane and
  // kahvehane call this and pass their own `icon` + `onEdit` so the same
  // card markup can open a different (or no) overlay per page.
  //
  // Usage: IstProfileCard.mountLibraryCard({ sb, I18N, icon, onEdit }).
  //   icon: button SVG string (defaults to GEAR_SVG, which opens the
  //     settings overlay by default too).
  //   onEdit({ sb, I18N, user, profile, sozcuCount, kefaletCount,
  //     kefilOfUser, state }): called on click instead of the default
  //     settings overlay. Pass a no-op to leave the button inert for now.
  // Assumes a <div id="library-card"> exists in the page.
  // ══════════════════════════════════════════════════════════════
  async function mountLibraryCard(opts) {
    const sb = opts.sb;
    const I18N = opts.I18N;
    const icon = opts.icon || GEAR_SVG;
    const cardEl = opts.mountEl || document.getElementById('library-card');
    if (!cardEl || !sb) return;

    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    const user = session.user;
    const t = (k) => (I18N && I18N.t) ? I18N.t(k) : k;

    const state = await fetchProfileData(sb, I18N, user);
    const { profile, kefaletCount, sponsoredList, sozcuCount, kefilOfUser } = state;

    const firstName = profile?.first_name || '';
    const lastName = profile?.last_name || '';
    const displayName = `${firstName} ${lastName}`.trim() || user.email.split('@')[0];
    const yasadigiIlce = profile?.neighborhood || '';

    function avatarDisplayHTML() {
      return IstAvatar.html(state.avatarUrl, state.avatarHair, state.avatarHat, state.avatarAccessory, state.avatarShirt);
    }

    const yasadigiDisplay = yasadigiIlce ? (NB_NAMES[yasadigiIlce] || yasadigiIlce) : '—';

    function renderView() {
      cardEl.innerHTML = `
        <div class="card-top">
          <div class="avatar" id="lc-avatar-display">${avatarDisplayHTML()}</div>
          <div class="card-id">
            <div class="card-name">${esc(displayName)}</div>
            <div class="card-meta">${esc(yasadigiDisplay)}</div>
          </div>
          <button type="button" class="edit-btn" id="lc-edit-btn" aria-label="${esc(t('profile.toggle'))}" title="${esc(t('profile.toggle'))}">${icon}</button>
        </div>
      `;
      document.getElementById('lc-edit-btn').addEventListener('click', () => {
        if (opts.onEdit) {
          opts.onEdit({ sb, I18N, user, profile, sozcuCount, kefaletCount, sponsoredList, kefilOfUser, state });
          return;
        }
        openProfileOverlay({
          sb, I18N, user, profile, page: opts.page || currentPageSlug(),
          sozcuCount, kefaletCount, sponsoredList, kefilOfUser,
          eventKefilCount: state.eventKefilCount || 0,
          avatarUrl: state.avatarUrl,
          avatarHair: state.avatarHair,
          avatarHat: state.avatarHat,
          avatarAccessory: state.avatarAccessory,
          avatarShirt: state.avatarShirt,
          onAvatarChange(hair, hat, accessory, shirt) {
            state.avatarHair = hair;
            state.avatarHat = hat;
            state.avatarAccessory = accessory;
            state.avatarShirt = shirt;
            const av = document.getElementById('lc-avatar-display');
            if (av) av.innerHTML = avatarDisplayHTML();
          },
        });
      });
    }

    renderView();
  }

  // Re-reads the petek after something outside this file changed who is
  // on it -- a block from a plan card (db/plan_reports_blocks_v2_petek.sql).
  // Not mounted: the cached map is dropped, so the next mount does not
  // draw the old petek for a beat before the fetch lands.
  function refreshHive() {
    if (_hive && _hive.hiveLoaded) return reloadHiveMap(_hive);
    _hiveMap = null;
    return Promise.resolve();
  }

  global.IstProfileCard = {
    mount,
    refreshHive,
    setPage,
    setBarLayout,
    setBarLevelLabel,
    clearBarLevelLabel,
    clearBarMember,
    setBarMember,
    unmount,
    mountLibraryCard,
    openProfileOverlay,
    closeProfileOverlay,
    mountHivePage,
    unmountHivePage,
    setHiveWhole,
    setHiveFocus,
    refitHive,
    centerHive,
    releaseHiveAnchor,
    revealHivePage,
    playHiveReveal,
    holdHivePage,
    releaseHivePage,
    paintHiveEventMarks,
    clearHiveEventMarks,
    paintHiveEventStates,
    prefetchHiveEventStates,
    setHiveEventMine,
    formHeadHTML,
    dayHexHTML,
    stopHTML,
    clearHiveEventStates,
    paintHiveGameStates,
    paintHiveGamesStates,
    // OYUNA DÜRT: re-read today's pokes after one is given (project.html).
    reloadHivePokes: () => { if (_hive) loadHivePokes(_hive); },
    prefetchHiveGames,
    hiveMapCells,
    initMemberSheet,
    openMemberSheet,
    closeMemberSheet,
    AVATAR_SHIRT_OPTIONS,
    AVATAR_HAIR_OPTIONS,
    AVATAR_HAT_OPTIONS,
    AVATAR_ACCESSORY_OPTIONS,
    AVATAR_LOCK_SVG,
    GEAR_SVG,
    COFFEE_SVG,
    HOME_SVG,
  };
}(window));
