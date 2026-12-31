// The colour directions, and how a dozen base colours become every token
// the app reads. What derive() returns is the shape site_palette holds
// ({ tokens, rules }), so a settled scheme can go straight into palette.css
// or into admin.html's Renkler.
(function (global) {
  const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = (a) => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
  const lum = (h) => { const c = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  // sea, land: the map. side: the drawn edge under the coast. line: every
  // border, and the hexagons' own outline. card: what is pressed or read.
  // sheet: a whole page. ink, soft: words on them. street: words straight on
  // the sea. red: words and buttons. fire: red on the map and the petek.
  // bar: the two bars. lamp (only where the cards are dark): what is pressed,
  // the one lit thing on the screen.
  // me, others: the petek, from the reader outwards.
  const FIELDS = [
    ['sea', 'Deniz'], ['land', 'Kara'], ['side', 'Kıyının yanı'], ['line', 'Çizgiler'],
    ['card', 'Kartlar'], ['sheet', 'Sayfalar'], ['ink', 'Yazı'], ['soft', 'Silik yazı'], ['street', 'Denizin üstündeki yazı'],
    ['red', 'Kırmızı (yazı)'], ['fire', 'Kırmızı (harita, petek)'], ['bar', 'Üst ve alt bar'], ['lamp', 'Yanan düğmeler'], ['me', 'Senin altıgenin'], ['others', 'Uzak altıgenler'],
  ];
  const T = (id, name, says, c) => Object.assign({ id, name, says }, c);
  // Today's: `face` is only for its thumbnail, December 2026.
  const NOW = (face) => ({ id: 'simdi', name: 'Şimdiki', says: 'Uygulamada bugün olan.', face });

  // Today's with only the map's land darker. `map` is laid over what is live
  // and only the pages' paper moves with it (PAPER); land and side start the colour pickers.
  const LAND = (id, name, says, face, map) => ({ id, name, says, map, face: Object.assign({}, face, { land: map.land, side: map.side }) });
  const landTokens = (m) => ({ '--map-land': m.land, '--map-turkiye': mix(m.land, m.side, 0.35), '--map-edge': m.side, '--home-fill-home': m.home || mix(m.land, '#000000', 0.2), '--home-fill-pick': m.pick || mix(m.land, '#000000', 0.32), '--home-fill-friend': mix(m.land, '#000000', 0.1) });
  // One rule for every page of the app: the paper is the darker tone, and what
  // stands on it (a box, a field, the dashed "nothing here") is the lit one.
  // Words straight on that paper go down with it, or they would not read.
  const DRAWER = '.fb.fb-layers .fbl-drawer', EMPTY = '.ui-empty, .fb-ag .ui-empty, .fbl-evlist .ui-empty, .po-tag-off, .po-pl-empty, .gr-tab:not([aria-selected="true"]), .ui-chip:not(.on):not([aria-checked="true"]):not([aria-pressed="true"])', LABELS = '.po .ui-label:not(.ui-quiet)', WEEK = '#ist-edn-root.ist-edn-week', NEWS = '#ist-whatsnew', PAPERS = ['.ist-sheet', '.po-page', DRAWER, WEEK, NEWS];
  // A finished game is a page too: its results stand on the paper, not on the sea.
  const DONE = 'html.ist-inline.ist-inline body:has(:is(.sz-results, .gn-results, .ik-results):not([hidden]))';
  const paperRules = (paper, lit) => [DRAWER, '#ist-edn-root', WEEK, NEWS, '.ist-wn-foot', DONE].map(sel => ({ sel, prop: 'background', val: paper })).concat(EMPTY.split(', ').map(sel => ({ sel, prop: 'background', val: lit })), { sel: 'html.ist-inline .sz-results', prop: 'background', val: 'transparent' });
  const PAPER = { mono: { paper: '#c5c5c5', lit: '#f4f4f4', soft: '#565656', red: '#96231e' }, earth: { paper: '#c9b6aa', lit: '#eddbd0', soft: '#65503f', red: '#8c3506' } };
  const pageTokens = (state) => { const p = PAPER[state.split('-')[0]]; return { '--frame-bg': p.paper, '--page-bg': p.paper }; };
  const pageRules = (state) => { const p = PAPER[state.split('-')[0]]; return paperRules(p.paper, p.lit).concat(PAPERS.map(sel => ({ sel, prop: '--muted', val: p.soft })), { sel: LABELS, prop: 'color', val: p.red }, { sel: WEEK + ' p.ui-label', prop: 'color', val: p.red }, { sel: DONE, prop: '--muted', val: p.soft }); };
  // The hexagons take their grey from the coast's side: they keep today's.
  const landRules = (state, side) => [{ sel: 'html.ist-inline body', prop: '--map-edge', val: side }, ...(/^mono/.test(state) ? ['.ist-hive-page', '.hc-overlay'].map(sel => ({ sel, prop: '--hive-dim', val: side })) : []), ...pageRules(state)];
  const DAY = {
    mono: { sea: '#ebebeb', land: '#e3e3e3', side: '#d4d4d4', line: '#3d3d3d', card: '#ffffff', ink: '#000000', fire: '#b93631', bar: '#404040', me: '#f3f2ee', others: '#d4d4d4' },
    earth: { sea: '#d7c4b7', land: '#ead5c8', side: '#ceb7a6', line: '#6d503c', card: '#eddbd0', ink: '#4c382a', fire: '#cb5a16', bar: '#634936', me: '#fcf0e8', others: '#b88a62' },
  };

  const SCHEMES = {
    'mono-light': [
      NOW(DAY.mono),
      LAND('kara1', 'Şimdiki, kara bir tık koyu', 'Haritada kara denizden biraz daha koyu. Bütün sayfaların kâğıdı koyu, üstündeki kutular açık.', DAY.mono, { land: '#d2d2d2', side: '#b9b9b9', home: '#8c8c8c', pick: '#747474' }),
      LAND('kara2', 'Şimdiki, kara iki tık koyu', 'Aynısı, kara daha da koyu.', DAY.mono, { land: '#c1c1c1', side: '#a3a3a3', home: '#828282', pick: '#6c6c6c' }),
      T('gazete', 'Gazete', 'Kara bembeyaz, deniz gri, yazı simsiyah.', { sea: '#d6d6d4', land: '#ffffff', side: '#a9a9a6', line: '#1c1c1c', card: '#ffffff', sheet: '#f4f4f2', ink: '#111111', soft: '#626260', street: '#111111', red: '#c0261c', fire: '#cf2a1f', bar: '#161616', me: '#ffffff', others: '#a6a6a3' }),
      T('sis', 'Beyaz bar', 'Her yer açık. Barlar da beyaz, siyah olan yalnız yazı ve çizgi.', { sea: '#f1f1ef', land: '#dcdbd8', side: '#b3b1ad', line: '#2b2a28', card: '#ffffff', sheet: '#fafaf8', ink: '#171716', soft: '#666461', street: '#171716', red: '#b8281f', fire: '#c93128', bar: '#ffffff', me: '#ffffff', others: '#b5b3ae' }),
      T('bogaz', 'Boğaz', 'Siyah beyaz bir harita, ama deniz mavi.', { sea: '#b4cad4', land: '#f8f8f6', side: '#8ba3ae', line: '#15242c', card: '#ffffff', sheet: '#f1f5f6', ink: '#101c22', soft: '#53656e', street: '#101c22', red: '#bf3019', fire: '#d43c22', bar: '#15303d', me: '#ffffff', others: '#8fa6b1' }),
    ],
    'mono-dark': [
      NOW({ sea: '#b3b3b3', land: '#949494', side: '#8c8c8c', line: '#2b2b2b', card: '#c8c8c8', ink: '#101010', fire: '#9e2e2a', bar: '#333333', me: '#f3f2ee', others: '#8c8c8c' }),
      T('lamba', 'Yanan düğmeler', 'Yeni. Deniz, kartlar ve sayfalar koyu, yalnız basılacak şey yanıyor.', { sea: '#141414', land: '#444443', side: '#080808', line: '#020202', card: '#2f2f2e', sheet: '#212120', ink: '#ecebe6', soft: '#aeada8', street: '#ecebe6', red: '#ff7d6e', fire: '#d8362b', bar: '#050505', lamp: '#eceae2', me: '#f4f2ec', others: '#6c6c6a' }),
      T('vitrin', 'Vitrin', 'Sokak karanlık, basılan her şey ışığı yanan bir dükkân.', { sea: '#191919', land: '#3d3d3d', side: '#0c0c0c', line: '#050505', card: '#efefed', sheet: '#dededb', ink: '#121212', soft: '#54534f', street: '#efefed', red: '#b3241b', fire: '#d8362b', bar: '#000000', me: '#ffffff', others: '#6c6c6a' }),
      T('karanlik', 'Karanlık oda', 'Kartlar ve sayfalar da siyah, yazı beyaz.', { sea: '#121212', land: '#343434', side: '#070707', line: '#000000', card: '#2a2a2a', sheet: '#1d1d1d', ink: '#f2f2f0', soft: '#a9a9a5', street: '#f2f2f0', red: '#ff6a5c', fire: '#d8362b', bar: '#000000', me: '#ffffff', others: '#6c6c6a' }),
      T('bogaz', 'Boğaz gecesi', 'Lacivert deniz, beyaz ışıklar.', { sea: '#0e2230', land: '#38505e', side: '#081720', line: '#040d13', card: '#eef2f2', sheet: '#dce4e6', ink: '#0f1d25', soft: '#4a5d67', street: '#eef2f2', red: '#b32c17', fire: '#de4429', bar: '#071219', me: '#ffffff', others: '#6d8492' }),
      T('aksam', 'Akşam üstü', 'Tam kararmamış. Deniz koyu gri, kartlar yine açık.', { sea: '#55575a', land: '#8d8f92', side: '#393b3e', line: '#17181a', card: '#ececeb', sheet: '#d8d8d7', ink: '#131415', soft: '#505154', street: '#ffffff', red: '#a8241c', fire: '#d0352b', bar: '#1e1f21', me: '#ffffff', others: '#8a8b8d' }),
    ],
    'earth-light': [
      NOW(DAY.earth),
      LAND('kara1', 'Şimdiki, kara bir tık koyu', 'Kara denizden biraz daha koyu (bugün daha açık). Bütün sayfaların kâğıdı koyu, üstündeki kutular açık.', DAY.earth, { land: '#c5a995', side: '#a98a73', home: '#a08069', pick: '#8c6c55' }),
      LAND('kara2', 'Şimdiki, kara iki tık koyu', 'Aynısı, kara daha da koyu.', DAY.earth, { land: '#b5957e', side: '#96765e', home: '#91705a', pick: '#7e5e48' }),
      T('gazete', 'Eski harita', 'Pembesi gitti, yerine sarı kâğıt ve koyu kahve geldi.', { sea: '#d8c7a3', land: '#f8f0dd', side: '#ab9468', line: '#3b2817', card: '#fff9ea', sheet: '#f5ecd6', ink: '#2f1e10', soft: '#725b41', street: '#2f1e10', red: '#b03f0b', fire: '#c94f0c', bar: '#432c1a', me: '#fffaee', others: '#bf9a66' }),
      T('sis', 'Süt', 'Neredeyse beyaz. Barlar da açık, kahverengi yalnız çizgide.', { sea: '#f6efe1', land: '#e4d5ba', side: '#bda580', line: '#4a331f', card: '#fffcf4', sheet: '#fbf5e8', ink: '#382413', soft: '#7a634a', street: '#382413', red: '#b0420f', fire: '#c95212', bar: '#fffcf4', me: '#fffcf4', others: '#cba877' }),
      T('bogaz', 'Boğaz', 'Kahverengi kara, yeşile çalan deniz.', { sea: '#a5c3c1', land: '#f6ead2', side: '#7b9b99', line: '#33241a', card: '#fff8e8', sheet: '#f4ead5', ink: '#2c1d11', soft: '#6b5743', street: '#22190f', red: '#ad3f0d', fire: '#c94e12', bar: '#3d2a1b', me: '#fff8e8', others: '#c09c6c' }),
    ],
    'earth-dark': [
      NOW({ sea: '#a88e72', land: '#8c7158', side: '#6c513b', line: '#241a12', card: '#e4cba8', ink: '#1e150e', fire: '#ad4c13', bar: '#2d2219', me: '#f7e7d3', others: '#96683f' }),
      T('lamba', 'Yanan düğmeler', 'Yeni. Her yer koyu kahve, yalnız basılacak şey sarı lamba gibi yanıyor.', { sea: '#1c130b', land: '#573e27', side: '#0f0905', line: '#070402', card: '#3d2b1d', sheet: '#2b1e13', ink: '#f3e3c9', soft: '#c3a988', street: '#f3e3c9', red: '#f8934f', fire: '#d8581a', bar: '#100904', lamp: '#f3d59c', me: '#ffedcf', others: '#8f6438' }),
      T('vitrin', 'Vitrin', 'Sokak koyu kahve, kartlar sarı lamba ışığında.', { sea: '#21160d', land: '#503822', side: '#120b05', line: '#0b0603', card: '#f6e0b9', sheet: '#ecd1a3', ink: '#25170b', soft: '#664a2c', street: '#f6e0b9', red: '#a33a08', fire: '#c94f10', bar: '#110a05', me: '#fff0d4', others: '#8f6438' }),
      T('karanlik', 'Türk kahvesi', 'Kartlar ve sayfalar da koyu kahve, yazı krem.', { sea: '#1a110a', land: '#473220', side: '#0e0804', line: '#070402', card: '#38271a', sheet: '#281b11', ink: '#f7e8d0', soft: '#bfa483', street: '#f7e8d0', red: '#f58a45', fire: '#d8581a', bar: '#0e0804', me: '#fff0d4', others: '#8f6438' }),
      T('bogaz', 'Boğaz gecesi', 'Koyu petrol deniz, kahverengi kara, sarı pencereler.', { sea: '#0d2a30', land: '#5a432d', side: '#07191d', line: '#040f12', card: '#f7e4c1', sheet: '#ecd4aa', ink: '#1f160d', soft: '#5f492f', street: '#f7e4c1', red: '#a33a08', fire: '#cc5012', bar: '#07181c', me: '#fff0d4', others: '#967044' }),
      T('aksam', 'Akşam üstü', 'Tam kararmamış. Kızıl kahve deniz, kartlar açık.', { sea: '#6a4730', land: '#a67e58', side: '#472d1c', line: '#1f120a', card: '#f8e5c5', sheet: '#e9cfa6', ink: '#25160b', soft: '#644628', street: '#fff1da', red: '#983508', fire: '#cf5212', bar: '#2b1a0f', me: '#fff3de', others: '#a97a48' }),
    ],
  };

  // What is printed straight on the sea, with no paper of its own.
  const STREET = ['.fbl-gcap:not(.fbl-gcap-whole)', '.fb-evpager', '.fb-gbtn.off'];

  const HEADS = ['.po-head'], HEAD_GROUND = ['.ist-sheet.po-sheet.ist-sheet-head::before', '.fb-plan-sheet:has(.po-page).ist-sheet-head::before', '.fb-plan-sheet > .ist-sheet-body:has(.po-page)', '.po-sheet > .ist-sheet-body:has(> .po-page)', '.fbl-drawer:has(:is(.fbl-fmfile, .fbl-evlist):not([hidden]))::before'];
  const WHITE_ON_RED = ['.key.present', '.hit .gr-v', '.hit .gm-v', '.hit .ik-chip', '.hit .ik-opt.mine'];

  // With a lamp: what is pressed. Each one's own paper, words and red are
  // turned to the lit paper's; a chosen answer keeps the red it has.
  const LAMPS = ['.fb-home-games .fb-gbtn:not(.off):not(.done)', '.fbl-addbox', '.gn-act:not(.yes):not(.pass)'];
  const LAMP_INKED = ['.ui-btn:not(.ui-ghost):not(.ui-danger):not(:disabled)', '.fb-evcard-btns button:first-child:not(.on):not(.dim)', '.gn-act.yes', '.fbl-lv.on'];

  // Around them the frames step back, or every white line on the screen
  // shines as much as the lamp: a card's most, a quiet button's less.
  const FRAMES = ['.fb-evcard', '.fb-evcard-tail', '.fb-evcard-leaf', '.fb-evcard-leaf .h', '.fb-evcard-btns', '.fb-evcard-btns button + button', '.fb-notepop', '.fb-np-tail', '.fb-note-replab', '.fb-note-reply', '.fb-reset', '.fb-ag-box', '.fb-score-list', '.fb-score-list .scoreboard-item', '.fb.fb-layers .fbl-drawer', '.fbl-gcap.fbl-gcap-whole',
    '.ist-sheet-overlay.hc-overlay .ist-sheet.hc-card', '.ist-sheet', '.ui-box', '.ui-row', '.szw-card', '.sr-score', '.sr-row', '.sr-sz-card', '.result-card', 'html.ist-inline .ib-box', 'html.ist-inline .keyboard::before', '.szi-card', '.szi-legend',
    '.gn-hud', '.gn-dcard', '.gr-score', '.gr-item', '.gm-page', '.gm-head', '.gi-card', '.gi-q', '.gi-legend', '.gi-mini', '.ik-card', '.ik-hud', '.ik-two', '.ik-opt + .ik-opt', '.il-poll', '.ist-wk-hole', '.ist-wk-card', '.ist-wk-you'];
  const QUIET = ['.fb-gbtn.off', '.fb-gbtn.done', '.fb-planbtn', '.ui-field', '.ui-btn.ui-ghost:not(.ui-danger)', '.ui-chip:not(.on):not([aria-checked="true"])', '.ui-step-btn', '.po-tag', '.game-ctrl-btn', '.sr-sz-open:not(.on)', '.sr-sz-btn.ghost', '.game-back-btn', 'html.ist-inline body.embedded-game .game-back-btn', 'html.ist-inline .game-ctrl-btn', 'html .keyboard button.key:not(.present):not(.correct):not(.absent):not(.key-disabled):not(.kb-ready)', '.gn-act.pass', '.gm-opt', '.gn-ctrl', '.ik-ctrl', '.ist-gswitch', '.fb-evcard-poke'];

  function derive(c, state) {
    const night = /dark$/.test(state), inv = lum(c.card) < 0.18, w = '#ffffff', k = '#000000';
    const darkInk = inv ? c.line : c.ink, litBar = lum(c.bar) > 0.4;
    const card2 = mix(c.card, c.sheet, 0.6), glow = night && !inv ? '0 0 20px -4px ' + mix(c.card, c.sea, 0.35) + '66' : '0 0 0 0 #00000000';
    const face = night ? mix(c.me, darkInk, 0.05) : c.me;
    const tokens = {
      '--map-page': c.sea, '--map-sea': c.sea, '--map-land': c.land, '--map-turkiye': mix(c.land, c.side, 0.35), '--map-edge': c.side, '--map-ink': c.line, '--map-red': c.fire,
      '--hive-bg': c.sea, '--hive-lite': c.me,
      '--home-fill-home': mix(c.land, night ? w : c.line, night ? 0.16 : 0.24), '--home-fill-friend': mix(c.land, c.line, 0.12), '--home-fill-pick': mix(c.land, night ? w : c.line, night ? 0.3 : 0.42),
      '--ink': c.ink, '--ink-deep': c.ink, '--ink-rgb': rgb(c.ink).join(', '), '--muted': c.soft, '--ink-red': c.red, '--lit-red': c.red,
      '--paper': c.card, '--paper-warm': c.card, '--paper-card': card2, '--paper-warm-rgb': rgb(c.card).join(', '),
      '--paper-dark': mix(c.sheet, c.ink, 0.06), '--paper-banner': mix(c.sheet, c.ink, 0.12), '--paper-navbar': mix(c.sheet, c.ink, 0.25), '--hover': mix(c.sheet, c.ink, 0.1), '--field-bg': c.card,
      '--rule': mix(c.sheet, c.ink, 0.28), '--hairline': mix(c.sheet, c.ink, 0.22), '--whisper': mix(c.sheet, c.ink, 0.12),
      '--accent': mix(c.ink, c.sheet, 0.2), '--accent-2': mix(c.ink, c.sheet, 0.32),
      '--brown-1': mix(c.ink, c.sheet, 0.55), '--brown-2': mix(c.ink, c.sheet, 0.4), '--brown-3': mix(c.ink, c.sheet, 0.28), '--brown-4': mix(c.ink, c.sheet, 0.12),
      '--lit': card2, '--lit-hi': c.card, '--lit-glow': glow, '--lit-lo': mix(c.card, c.sea, 0.4),
      '--page-bg': c.sheet, '--frame-bg': c.sheet,
      '--navbar-ink': c.bar, '--navbar-stroke': litBar ? c.ink : mix(c.bar, night ? w : k, night ? 0.14 : 0.4),
      '--navbar-ink-label-active': litBar ? c.ink : mix(c.me, c.bar, 0.04), '--navbar-ink-label': litBar ? c.soft : mix(c.me, c.bar, 0.36),
      '--av-paper': face, '--av-ink': darkInk, '--av-jail': mix(face, darkInk, 0.6), '--av-ground': mix(face, c.others, 0.3), '--av-backdrop': mix(face, c.others, 0.22),
      '--frame-hi': mix(c.line, c.others, 0.4), '--frame-lo': c.line,
      '--ist-sheet-dim-ink': night ? '#00000080' : '#00000047',
    };
    const rules = [
      { sel: '.ist-hive-page', prop: '--hive-dim', val: c.others }, { sel: '.hc-overlay', prop: '--hive-dim', val: c.others },
      { sel: LABELS, prop: 'color', val: c.red },
      ...paperRules(c.sheet, c.card),
    ];
    // The bars are red while the whole petek is open: white on both.
    rules.push({ sel: 'html.fb-bar-lit #ist-pc-mount', prop: '--navbar-ink-label', val: w }, { sel: 'html.fb-bar-lit #ist-pc-mount', prop: '--navbar-ink-label-active', val: w });
    // Red words on the sea step toward white (or black) until they read.
    let streetRed = night ? c.fire : c.red;
    for (let i = 0; i < 12 && contrast(streetRed, c.sea) < 4.2; i++) streetRed = mix(streetRed, night ? w : k, 0.12);
    for (const sel of STREET) rules.push({ sel, prop: '--ink', val: c.street }, { sel, prop: '--muted', val: mix(c.street, c.sea, night ? 0.26 : 0.3) }, { sel, prop: '--ink-red', val: streetRed }, { sel, prop: '--lit-red', val: streetRed });
    rules.push({ sel: 'html.ist-inline #syl-board', prop: '--map-edge', val: c.others });
    if (night) {
      // Black frames and feet are lost on a black sea, so on it a button's
      // foot is the lit block's own shadow side, and the open tab is grey.
      const foot = inv ? c.ink : mix(c.card, c.sea, 0.5), seat = '.ist-hive-page .ist-hive-cell.ist-hive-empty', none = '.ist-hive-page .ist-hive-cell[data-member-id][data-ev="none"]';
      if (!inv) for (const sel of ['.fb-home-games .fb-gbtn:not(.off):not(.done)', '.fbl-addbox:not(.on)']) rules.push({ sel, prop: 'border-color', val: foot });
      rules.push({ sel: 'html.ist-inline .gn-head .ui-h', prop: 'color', val: c.street }, { sel: DONE + ' .gn-head .ui-h', prop: 'color', val: c.ink });
      if (!inv) rules.push({ sel: '.gn-act.yes', prop: 'border-color', val: foot }, { sel: '.fbl-lv.on::before', prop: 'background', val: mix(c.sea, c.card, 0.36) });
      // A free place is where the next friend sits: it has to be seen.
      rules.push({ sel: seat, prop: '--hive-tone', val: mix(c.sea, c.street, 0.07) }, { sel: seat, prop: '--hive-edge', val: mix(c.sea, c.street, 0.6) }, { sel: seat, prop: '--hive-on', val: c.street },
        { sel: none, prop: '--hive-fade', val: '0.3' }, { sel: none, prop: '--hive-on', val: c.street }, { sel: none + ' > .ist-hive-name-in', prop: 'opacity', val: '0.8' },
        { sel: '.ist-hive-page .ist-hive-cell[data-ev="no"]', prop: '--hive-edge', val: mix(c.sea, c.street, 0.5) });
    }
    if (inv) {
      // Light ink turns the ink blocks white: the heads go back to dark, and
      // white words stand on the deep red, not on the one for words.
      for (const sel of HEADS) rules.push({ sel, prop: '--ink', val: c.bar }, { sel, prop: '--lit-hi', val: c.ink }, { sel, prop: '--po-on', val: c.ink });
      for (const sel of HEAD_GROUND) rules.push({ sel, prop: 'background', val: c.bar });
      rules.push({ sel: '.fbl-drawer:has(:is(.fbl-fmfile, .fbl-evlist):not([hidden])) .fbl-grip', prop: 'background', val: c.ink });
      for (const sel of ['.game-back-btn img', '#help-btn img', '.gm-back img', '.game-ctrl-btn img', 'input::-webkit-calendar-picker-indicator']) rules.push({ sel, prop: 'filter', val: 'invert(1)' });
      rules.push({ sel: '.fb-evlt', prop: 'background', val: c.me });
      if (c.lamp) {
        const dark = c.sheet, spill = '0 0 22px -3px ' + mix(c.lamp, c.sea, 0.25) + '80';
        for (const sel of LAMPS) rules.push({ sel, prop: '--lit-hi', val: c.lamp }, { sel, prop: '--ink', val: dark }, { sel, prop: 'background', val: c.lamp }, { sel, prop: 'color', val: dark }, { sel, prop: 'border-color', val: mix(c.lamp, c.sea, 0.42) }, { sel, prop: 'box-shadow', val: spill });
        for (const sel of FRAMES) rules.push({ sel, prop: 'border-color', val: mix(c.card, c.ink, 0.24) });
        for (const sel of QUIET) rules.push({ sel, prop: 'border-color', val: mix(c.card, c.ink, 0.46) });
        rules.push({ sel: '.ui-btn:not(.ui-ghost):not(.ui-danger):not(:disabled)', prop: 'border-bottom-color', val: mix(c.lamp, c.sea, 0.42) }, { sel: '.po-band', prop: 'color', val: c.bar });
        rules.push({ sel: '.fbl-addbox.on', prop: 'background', val: mix(c.lamp, c.sea, 0.35) });
        for (const sel of LAMP_INKED) rules.push({ sel, prop: '--ink', val: c.lamp }, { sel, prop: '--lit-hi', val: dark });
        rules.push({ sel: '.gn-act.yes', prop: 'border-color', val: mix(c.lamp, c.sea, 0.42) }, { sel: '.gn-act.yes', prop: 'box-shadow', val: spill });
      }
      for (const sel of WHITE_ON_RED) rules.push({ sel, prop: '--ink-red', val: c.fire });
    }
    return { tokens, rules };
  }

  // The words a member has to read, and the least they need.
  function checks(c) {
    return [
      ['Yazı, kartın üstünde', c.ink, c.card, 7], ['Silik yazı, sayfanın üstünde', c.soft, c.sheet, 4.5], ['Kırmızı yazı, kartın üstünde', c.red, c.card, 4.5],
      ['Yazı, denizin üstünde', c.street, c.sea, 4.5], ['Beyaz yazı, kırmızı altıgende', '#ffffff', c.fire, 3], ['Kart, denizin üstünde', c.card, c.sea, 1.15], ...(c.lamp ? [['Yazı, yanan düğmede', c.sheet, c.lamp, 7]] : []), ['Kara, denizin yanında', c.land, c.sea, 1.15],
    ].map(([t, a, b, need]) => ({ t, v: contrast(a, b), need }));
  }
  // Today's own colours in the same words, so they can be started from.
  function readNow(token) {
    const g = (n) => token(n);
    return { sea: g('--map-sea'), land: g('--map-land'), side: g('--map-edge'), line: g('--map-ink'), card: g('--lit-hi'), sheet: g('--frame-bg'), ink: g('--ink'), soft: g('--muted'), street: g('--ink'), red: g('--lit-red'), fire: g('--map-red'), bar: g('--navbar-ink'), me: g('--hive-lite'), others: g('--map-edge') };
  }
  global.IstRenk = { SCHEMES, landTokens, pageTokens, landRules, FIELDS, derive, checks, readNow, contrast };
})(window);
