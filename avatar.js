// THE AVATAR, DRAWN SQUARE BY SQUARE.
//
// The same hand as the badges (BADGE_ART in profile-card.js): flat blocks
// on a 32-wide grid, a few tones, a dark outline round the whole figure.
// There are no picture files. A figure is a pile of layers, each a list of
// blocks [tone, x, y, w, h] with x counted from the middle and y from the
// top of the grid:
//
//     hair behind the head → head → shirt → accessory → hair → jail
//
// Later layers cover earlier ones, then everything drawn gets a one-square
// outline (paint()), so any hair goes with any shirt. Glasses lie UNDER
// the hair, whose sides hide the temples. A new hair, shirt or accessory is
// one more entry below, its option in profile-card.js, and a value the
// column's check constraint accepts (db/avatar_*.sql).
//
// The tones are fills in frames.css ("THE AVATAR IS DRAWN"), all mixed out
// of --av-paper and --av-ink, so the figure follows both palettes and the
// night by itself: on (skin, white shirt), shade, mid (the black shirt,
// the shine on hair), ink.
//
// profiles.avatar_hair / avatar_shirt / avatar_accessory / avatar_hat hold
// what is worn. avatar_url is an old whole-picture override nothing writes
// any more; html() still honours it.
//
// Dependency-free (no Supabase, no i18n), so any page can load just this.
(function (global) {
  const GRID = '-16 -3.6 32 36.96';   // the hexagon's own 1000 : 1155

  const HEAD = [
    ['shade', -3, 20, 6, 5],
    ['on', -5, 8, 10, 1], ['on', -6, 9, 12, 9], ['on', -5, 18, 10, 1], ['on', -4, 19, 8, 1], ['on', -3, 20, 6, 1],
    ['on', -7, 13, 1, 3], ['shade', 6, 13, 1, 3],
    ['shade', 4, 9, 2, 9], ['shade', 4, 18, 1, 1], ['shade', 3, 19, 1, 1],
    // eyes, nose, a small smile
    ['ink', -4, 13, 1, 2], ['ink', 3, 13, 1, 2], ['shade', -1, 15, 2, 1],
    ['ink', -2, 18, 4, 1], ['ink', -3, 17, 1, 1], ['ink', 2, 17, 1, 1],
  ];
  // Hidden behind glasses, which would otherwise swallow the eyes.
  const BROWS = [['ink', -5, 11, 3, 1], ['ink', 2, 11, 3, 1]];

  // NOBODY IS BARE-CHESTED: a member with no shirt recorded (null) wears the
  // white one. The picker stores white as null, so every row is dressed.
  const DEFAULT_SHIRT = 'white';
  const SHIRTS = {
    white: [
      ['on', -6, 24, 12, 1], ['on', -9, 25, 18, 1], ['on', -11, 26, 22, 9],
      ['shade', 6, 25, 3, 1], ['shade', 7, 26, 4, 9],
      ['shade', -3, 23, 6, 2], ['ink', -4, 24, 1, 1], ['ink', 3, 24, 1, 1], ['ink', -3, 25, 6, 1],
    ],
    black: [
      ['mid', -6, 24, 12, 1], ['mid', -9, 25, 18, 1], ['mid', -11, 26, 22, 9],
      ['ink', 6, 25, 3, 1], ['ink', 7, 26, 4, 9],
      ['shade', -3, 23, 6, 2], ['ink', -4, 24, 1, 1], ['ink', 3, 24, 1, 1], ['ink', -3, 25, 6, 1],
    ],
  };

  // `back` hangs behind the head, `front` lies over it. No entry is kel.
  const HAIRS = {
    buzz: { front: [
      ['ink', -4, 6, 8, 1], ['ink', -6, 7, 12, 2], ['ink', -7, 9, 2, 2], ['ink', 5, 9, 2, 2],
      ['ink', -7, 11, 1, 2], ['ink', 6, 11, 1, 2],
    ] },
    short: { front: [
      ['ink', -4, 4, 9, 1], ['ink', -6, 5, 13, 1], ['ink', -7, 6, 14, 3], ['ink', -7, 9, 5, 1], ['ink', 1, 9, 6, 1],
      ['ink', -7, 10, 2, 1], ['ink', 4, 10, 3, 1], ['ink', -7, 11, 1, 2], ['ink', 6, 11, 1, 2],
      ['mid', -4, 6, 4, 1], ['mid', -5, 7, 1, 1],
    ] },
    long: {
      back: [['ink', -8, 8, 16, 17], ['ink', -9, 12, 18, 13]],
      front: [
        ['ink', -4, 4, 8, 1], ['ink', -6, 5, 12, 1], ['ink', -7, 6, 14, 3], ['ink', -8, 8, 3, 3], ['ink', -7, 9, 5, 1],
        ['ink', 1, 9, 6, 1], ['ink', 4, 10, 4, 1], ['ink', -8, 11, 2, 14], ['ink', 6, 11, 2, 14],
        ['ink', -9, 14, 2, 12], ['ink', 7, 14, 2, 12],
        ['mid', -4, 6, 4, 1], ['mid', -5, 7, 1, 1], ['mid', -8, 13, 1, 7], ['mid', 7, 15, 1, 6],
      ],
    },
    'curly-long': {
      back: [['ink', -8, 8, 16, 15]],
      front: [
        ['ink', -3, 3, 6, 1], ['ink', -6, 4, 13, 1], ['ink', -7, 5, 14, 3], ['ink', -9, 7, 18, 2],
        ['ink', -8, 9, 4, 1], ['ink', -2, 9, 3, 1], ['ink', 3, 9, 6, 1],
        ['ink', -10, 10, 4, 3], ['ink', 6, 10, 4, 3], ['ink', -9, 13, 3, 1], ['ink', 6, 13, 3, 1],
        ['ink', -10, 14, 4, 3], ['ink', 6, 14, 4, 3], ['ink', -9, 17, 3, 1], ['ink', 6, 17, 3, 1],
        ['ink', -10, 18, 5, 3], ['ink', 5, 18, 5, 3], ['ink', -9, 21, 4, 3], ['ink', 5, 21, 4, 3],
        ['mid', -4, 5, 2, 1], ['mid', -5, 6, 1, 1], ['mid', 1, 6, 2, 1], ['mid', 3, 7, 1, 1],
        ['mid', -8, 11, 1, 1], ['mid', -9, 15, 2, 1], ['mid', -8, 19, 2, 1],
        ['mid', 7, 11, 2, 1], ['mid', 8, 15, 1, 1], ['mid', 6, 19, 2, 1],
      ],
    },
  };

  const ACCESSORIES = {
    glasses: [
      ['ink', -6, 12, 5, 1], ['ink', -6, 15, 5, 1], ['ink', -6, 12, 1, 4], ['ink', -2, 12, 1, 4],
      ['ink', 1, 12, 5, 1], ['ink', 1, 15, 5, 1], ['ink', 1, 12, 1, 4], ['ink', 5, 12, 1, 4],
      ['ink', -1, 13, 2, 1], ['ink', -7, 13, 1, 1], ['ink', 6, 13, 1, 1],
    ],
  };

  // The Sözcü's crown (avatar_hat = 'crown') is parked in profile-card.js
  // and not drawn, so a hat draws nothing yet.
  const HATS = {};
  const SOZCU_REQUIRED_COUNT = 10;

  // Admin-only (politicians.in_jail), never something a member can wear.
  // Over everything, and outside the outline.
  const JAIL = [-12, -7, -1, 5, 10].map(x => ['jail', x, -4, 2, 38]);

  // The layers flattened onto the grid, outlined, and written as one path
  // per tone. The same few figures are drawn over and over, so they are kept.
  const drawn = {};
  function paint(key, layers, bars) {
    if (drawn[key]) return drawn[key];
    const at = new Map();
    layers.forEach(([tone, x, y, w, h]) => {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) at.set(i + ',' + j, tone);
    });
    [...at.keys()].forEach(k => {
      const [x, y] = k.split(',').map(Number);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([i, j]) => {
        const n = (x + i) + ',' + (y + j);
        if (!at.has(n)) at.set(n, 'ink');
      });
    });
    const paths = {};
    for (let y = -4; y < 37; y++) {
      for (let x = -16; x < 16;) {
        const tone = at.get(x + ',' + y);
        let w = 1;
        while (x + w < 16 && at.get((x + w) + ',' + y) === tone) w++;
        if (tone) paths[tone] = (paths[tone] || '') + `M${x} ${y}h${w}v1h-${w}z`;
        x += w;
      }
    }
    const body = Object.keys(paths).map(t => `<path class="av-${t}" d="${paths[t]}"/>`).join('')
      + bars.map(([t, x, y, w, h]) => `<path class="av-${t}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`).join('');
    return (drawn[key] = svg(body));
  }
  function svg(body) {
    return `<svg class="ist-avatar-px" viewBox="${GRID}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // The markup for what a member (or, with `inJail`, a politician) wears.
  // A value nobody has drawn is simply not drawn; an unknown shirt is the
  // white one.
  function html(avatarUrl, avatarHair, avatarHat, avatarAccessory, avatarShirt, inJail) {
    const own = (map, k) => (k && Object.prototype.hasOwnProperty.call(map, k) ? k : '');
    const bars = inJail ? JAIL : [];
    if (avatarUrl) {
      const src = (global.Palette && global.Palette.avatarSrc) ? global.Palette.avatarSrc(avatarUrl) : avatarUrl;
      const img = `<img src="${esc(src)}" alt="">`;
      return inJail ? `<span class="ist-avatar-stack">${img}${paint('|jail', [], bars)}</span>` : img;
    }
    const hair = own(HAIRS, avatarHair), hat = own(HATS, avatarHat);
    const acc = own(ACCESSORIES, avatarAccessory), shirt = own(SHIRTS, avatarShirt) || DEFAULT_SHIRT;
    const h = HAIRS[hair] || {};
    const layers = [
      ...(h.back || []), ...HEAD, ...(acc === 'glasses' ? [] : BROWS), ...SHIRTS[shirt],
      ...(ACCESSORIES[acc] || []), ...(h.front || []), ...(HATS[hat] || []),
    ];
    return `<span class="ist-avatar-stack">${paint([hair, hat, acc, shirt, inJail ? 1 : 0].join('|'), layers, bars)}</span>`;
  }

  global.IstAvatar = { SOZCU_REQUIRED_COUNT, DEFAULT_SHIRT, html };
})(window);
