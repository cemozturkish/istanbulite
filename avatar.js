// THE AVATAR, CUT WITH STRAIGHT EDGES.
//
// The logo's own hand: flat shapes with sharp corners, one thin white line
// round the whole figure and a heavier black one outside it, standing
// straight and facing you. There are no picture files. A figure is a pile
// of polygons on the petek's hexagon (100 wide, 115.5 tall, x counted from
// the middle, y from the top):
//
//     the two lines → hair behind → neck → shirt → scarf → head → hair →
//     face → what is worn over it → jail
//
// The lines are the outline of everything under them (`outline` below), so
// any hair goes with any shirt. A new hair, shirt or accessory is one more
// entry here, its option in profile-card.js, and a value the column's
// check constraint accepts (db/avatar_*.sql).
//
// The tones are in frames.css ("THE AVATAR IS DRAWN"), all mixed out of
// --av-paper and --av-ink, so the figure follows both palettes and the
// night by itself: on (the white line, the white shirt), skin, shade (the
// neck), ink.
//
// profiles.avatar_hair / avatar_shirt / avatar_accessory / avatar_hat hold
// what is worn. avatar_url is an old whole-picture override nothing writes
// any more; html() still honours it.
//
// Dependency-free (no Supabase, no i18n), so any page can load just this.
(function (global) {
  const GRID = '-50 0 100 115.5';
  // How much of the hexagon the figure takes, and the height it is held by.
  const POSE = 'translate(0 60) scale(.88) translate(0 -56.5)';
  const WHITE_LINE = 1.8, BLACK_LINE = 3.5;

  const HEAD = [[-8, 17], [8, 17], [17, 22], [21, 30], [22, 51], [18, 65], [9, 77], [-9, 77], [-18, 65], [-22, 51], [-21, 30], [-17, 22]];
  const NECK = [[-10, 66], [10, 66], [11, 90], [0, 98], [-11, 90]];
  const NECK_SHADE = [[-10, 74], [10, 74], [11, 87], [0, 91], [-11, 87]];
  const TORSO = [[-11, 84], [0, 97], [11, 84], [31, 90], [42, 101], [47, 125], [-47, 125], [-42, 101], [-31, 90]];

  // THE FACE IS TWO EYES and nothing else: two tall bars, a little below the
  // middle. No brows, nose or mouth: every one that was drawn gave the
  // figure a look of its own that nobody had chosen. Behind glasses the
  // bars are shorter, so they stand clear of the rim.
  const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const eyes = (y, h) => [['ink', box(-11.2, y, 3.8, h)], ['ink', box(7.4, y, 3.8, h)]];
  const EYES = eyes(51.2, 9.4), EYES_BEHIND = eyes(52.7, 6.6);

  // NOBODY IS BARE-CHESTED: a member with no shirt recorded (null) wears the
  // white one. The picker stores white as null, so every row is dressed.
  const DEFAULT_SHIRT = 'white';
  // Most of the shirt is cut away by the foot of the hexagon: at y 100 only
  // x -33…33 is left, at y 110 -16…16. What tells one from another has to
  // stand near the neck.
  const mirror = pts => pts.map(([x, y]) => [-x, y]);
  const both = (tone, pts) => [[tone, pts], [tone, mirror(pts)]];
  const SHIRTS = {
    white: [
      ['on', TORSO],
      ['ink', [[-14.5, 85.5], [-11, 83.5], [0, 96.5], [11, 83.5], [14.5, 85.5], [1.6, 100], [1.6, 125], [-1.6, 125], [-1.6, 100]]],
    ],
    black: [
      ['ink', TORSO],
      ['on', [[-16, 87.4], [-11, 84], [0, 97], [11, 84], [16, 87.4], [0, 102.4]]],
    ],
    // The stripes end on the shoulders' own slope.
    striped: [
      ['on', TORSO],
      ['ink', [[-31, 90], [-22, 87.3], [-17.5, 92.5], [-36.4, 95]]], ['ink', [[31, 90], [22, 87.3], [17.5, 92.5], [36.4, 95]]],
      ['ink', [[-42, 101], [-39, 98], [39, 98], [42, 101], [42.7, 103.5], [-42.7, 103.5]]],
      ['ink', [[-44, 109], [44, 109], [45, 114.5], [-45, 114.5]]],
      ['ink', [[-14.5, 85.5], [-11, 83.5], [0, 96.5], [11, 83.5], [14.5, 85.5], [0, 100]]],
    ],
    // A collar, the placket and its buttons.
    collar: [
      ['on', TORSO],
      ['ink', box(-0.9, 98, 1.8, 27)],
      ...both('ink', [[-12.5, 81], [0, 97], [-8.6, 108.6], [-21, 90]]),
      ...both('on', [[-12.8, 85], [-2.8, 97.2], [-8.7, 104.4], [-18, 90.2]]),
      ['ink', box(3.6, 103, 2.6, 2.6)], ['ink', box(3.6, 110.4, 2.6, 2.6)],
    ],
    turtleneck: [
      ['ink', TORSO],
      ['ink', [[-13, 77], [0, 84], [13, 77], [15, 94], [-15, 94]]],
      ['on', [[-14.6, 90.4], [0, 97.6], [14.6, 90.4], [14.8, 92.6], [0, 99.9], [-14.8, 92.6]]],
    ],
    // The hood lies round the neck, two cords hang from it.
    hoodie: [
      ['shade', TORSO],
      ...both('ink', [[-14, 77], [-26, 84], [-28, 93], [-10, 106], [0, 108], [0, 97], [-10, 88]]),
      ...both('shade', [[-15.4, 80.6], [-23.4, 85.4], [-24.8, 91.8], [-9, 103], [-1, 104.8], [-1, 99.6], [-12, 89.6]]),
      ...both('ink', [[-8, 103], [-5.4, 103.6], [-5.4, 114], [-8, 114]]),
    ],
    // Open over a white tee.
    jacket: [
      ['ink', TORSO],
      ['on', [[-9.4, 86], [0, 97], [9.4, 86], [7, 125], [-7, 125]]],
      ['ink', [[-11, 84], [0, 97], [11, 84], [11, 87.4], [0, 100.4], [-11, 87.4]]],
      ...both('on', [[-15.5, 87], [-28, 92.4], [-22.4, 97], [-26, 100.4], [-9, 118], [-8.6, 114.4], [-21, 100.4], [-17.4, 97], [-23.4, 92.8], [-14.6, 89.4]]),
    ],
    // Overalls over a white tee.
    dungarees: [
      ['on', TORSO],
      ['ink', [[-14.5, 85.5], [-11, 83.5], [0, 96.5], [11, 83.5], [14.5, 85.5], [0, 100]]],
      ...both('ink', [[-27, 88.8], [-19, 86.4], [-13, 106], [-20, 106]]),
      ['ink', [[-21, 104], [21, 104], [27, 125], [-27, 125]]],
      ...both('on', box(-17.6, 106, 3.4, 3.4)),
    ],
  };

  // A curly edge: `n` bumps along an ellipse, from angle `a` to `b`
  // (degrees, 0 to the right, 90 down).
  const curls = (cx, cy, rx, ry, a, b, n, dip) => Array.from({ length: 2 * n + 1 }, (_, i) => {
    const t = (a + (b - a) * i / (2 * n)) * Math.PI / 180, k = i % 2 ? 1 : dip;
    return [+(cx + rx * k * Math.cos(t)).toFixed(1), +(cy + ry * k * Math.sin(t)).toFixed(1)];
  });

  // `back` hangs behind the head, `front` lies over it, `marks` are drawn
  // on it, `line` is its outer edge where `front` has a hole. No entry is kel. The hexagon's own point leaves room up to y -6
  // over the middle of the head and less to either side.
  const HAIRS = {
    buzz: { front: [[-24, 47], [-24, 31], [-17, 19], [-7, 14], [8, 14], [18, 19], [24, 31], [24, 47], [16, 41], [14, 31], [6, 29], [-6, 29], [-14, 31], [-16, 41]] },
    short: { front: [[-23, 51], [-26, 33], [-20, 19], [-9, 13], [0, 15], [7, 10], [16, 11], [14, 16], [22, 18], [27, 27], [25, 38], [23, 51], [18, 43], [17, 34], [5, 38], [9, 30], [-7, 36], [-3, 30], [-16, 36], [-19, 44]] },
    long: {
      back: [[-26, 30], [26, 30], [34, 88], [-34, 88]],
      front: [[1, 9], [18, 14], [27, 29], [29, 58], [38, 95], [24, 99], [19, 80], [20, 50], [12, 36], [1, 21], [-9, 37], [-20, 48], [-19, 80], [-24, 99], [-38, 95], [-29, 58], [-27, 28], [-16, 13]],
    },
    'curly-long': {
      back: [[-27, 30], [27, 30], [29, 92], [-29, 92]],
      front: [[-27.8, 51.8], [-33.9, 44.5], [-29, 36.3], [-30.3, 26.9], [-21.7, 22.5], [-17.7, 13.8], [-8, 14.4], [-0, 9], [8, 14.4], [17.7, 13.8], [21.7, 22.5], [30.3, 26.9], [29, 36.3], [33.9, 44.5], [27.8, 51.8], [35, 64], [29, 71], [33, 82], [20, 84], [19, 62], [20, 46], [14, 41], [11, 34], [4, 38], [0, 32], [-6, 38], [-10, 33], [-14, 41], [-20, 46], [-19, 62], [-20, 84], [-33, 82], [-29, 71], [-35, 64]],
    },
    side: { front: [[-23, 50], [-26, 33], [-23, 22], [-14, 16], [-17, 9], [-4, 5], [12, 6], [23, 13], [28, 24], [25, 37], [23, 50], [18.5, 43], [17, 31], [4, 32], [-8, 28], [-14, 22], [-17, 33], [-18.5, 43]] },
    curly: { front: [...curls(0, 31, 30, 24, 160, 380, 8, 0.88), [23, 50], [18, 44], [16, 36], [11, 38], [7, 32], [2, 37], [-3, 31], [-8, 37], [-13, 33], [-17, 38], [-18, 44], [-23, 50]] },
    afro: {
      back: curls(0, 35, 39, 35, 125, 415, 13, 0.92),
      front: [[-22, 50], [-26, 30], [-15, 12], [15, 12], [26, 30], [22, 50], [18, 42], [14, 34], [6, 30], [-6, 30], [-14, 34], [-18, 42]],
    },
    bob: {
      back: [[-27, 30], [27, 30], [32, 78], [-32, 78]],
      front: [[-6, 10], [10, 10], [22, 17], [28, 30], [30, 54], [34, 80], [19, 82], [20, 54], [15, 40], [4, 33], [-8, 21], [-13, 36], [-20, 50], [-19, 82], [-34, 80], [-30, 54], [-28, 30], [-20, 16]],
    },
    bangs: {
      back: [[-27, 30], [27, 30], [32, 96], [-32, 96]],
      front: [[-9, 10], [9, 10], [21, 16], [28, 29], [29, 58], [35, 98], [21, 100], [20, 60], [20, 43], [-20, 43], [-20, 60], [-21, 100], [-35, 98], [-29, 58], [-28, 29], [-21, 16]],
    },
    ponytail: {
      back: [[10, 14], [22, 6], [33, 10], [40, 26], [39, 48], [44, 68], [33, 90], [32, 68], [27, 50], [26, 28]],
      front: [[-23, 49], [-26, 32], [-20, 19], [-8, 13], [8, 13], [20, 19], [26, 32], [23, 49], [18.5, 41], [13, 31], [2, 26], [-10, 31], [-18.5, 41]],
      marks: [['on', [[18, 14.4], [20.6, 12], [27, 21], [25, 24]]]],
    },
    bun: {
      back: [[-7, -2], [7, -2], [13, 4], [12, 11], [6, 16], [-6, 16], [-12, 11], [-13, 4]],
      front: [[-23, 49], [-26, 32], [-20, 19], [-8, 13.5], [8, 13.5], [20, 19], [26, 32], [23, 49], [18.5, 41], [13, 31], [0, 25], [-13, 31], [-18.5, 41]],
      marks: [['on', [[-8.5, 12.6], [0, 11], [8.5, 12.6], [8.5, 14.8], [0, 13.2], [-8.5, 14.8]]]],
    },
    braids: {
      front: [[0, 14], [9, 11], [20, 17], [27, 30], [26, 52], [34, 61], [29, 69], [36, 77], [30, 85], [35, 93], [28, 101], [22, 93], [25, 85], [20, 77], [23, 69], [19, 60], [19, 44], [13, 34], [0, 21], [-13, 34], [-19, 44], [-19, 60], [-23, 69], [-20, 77], [-25, 85], [-22, 93], [-28, 101], [-35, 93], [-30, 85], [-36, 77], [-29, 69], [-34, 61], [-26, 52], [-27, 30], [-20, 17], [-9, 11]],
      marks: [60, 68, 76, 84].flatMap((y, i) => both('on', i % 2 ? [[23, y + 6], [32.4, y], [32.4, y + 2], [23, y + 8]] : [[22.4, y], [32, y + 6], [32, y + 8], [22.4, y + 2]])),
    },
    // Stands in the hair's place: it covers the hair and the neck.
    headscarf: {
      line: [[0, 9], [14, 12], [25, 23], [28, 42], [25, 66], [31, 86], [20, 99], [2, 106], [-20, 99], [-31, 86], [-25, 66], [-28, 42], [-25, 23], [-14, 12]],
      front: [[0, 9], [14, 12], [25, 23], [28, 42], [25, 66], [31, 86], [20, 99], [2, 106], [-20, 99], [-31, 86], [-25, 66], [-28, 42], [-25, 23], [-14, 12], [0, 9],
        [0, 24], [-12, 28], [-18, 39], [-18.5, 52], [-15, 64], [-7, 73.5], [7, 73.5], [15, 64], [18.5, 52], [18, 39], [12, 28], [0, 24]],
      marks: [['shade', [[23.6, 63], [15, 76], [0, 84], [-22, 87], [-22, 89.4], [1, 86.4], [16.6, 78], [24.4, 66]]]],
    },
  };

  const lens = x => [[x - 6.8, 49.8], [x + 6.8, 49.8], [x + 5.6, 62.2], [x - 5.6, 62.2]];
  const rim = x => [[x - 8.2, 48.4], [x + 8.2, 48.4], [x + 6.8, 63.6], [x - 6.8, 63.6]];
  const inner = x => lens(x).map(([a, b]) => [x + (a - x) * 0.84, 56 + (b - 56) * 0.81]);
  // `over` lies over everything, `under` goes between the shirt and the head,
  // `lines` are the shapes that can stand outside the figure and so belong in
  // its outline, `eyes` replaces the eyes behind it.
  const TEMPLES = both('ink', [[-21.5, 50.2], [-16.5, 51.4], [-16.5, 54.2], [-21.5, 53]]);
  const oct = (x, y, r) => [[-1, -0.42], [-0.42, -1], [0.42, -1], [1, -0.42], [1, 0.42], [0.42, 1], [-0.42, 1], [-1, 0.42]].map(([a, b]) => [+(x + a * r).toFixed(2), +(y + b * r).toFixed(2)]);
  const CUP = [[21, 40], [28, 38], [32, 42], [32, 59], [28, 63], [21, 61]];
  const BAND = [[-30, 44], [-31, 27], [-22, 11], [-9, 4.6], [9, 4.6], [22, 11], [31, 27], [30, 44], [25.6, 44], [26.4, 28.4], [19, 15], [7.6, 9.4], [-7.6, 9.4], [-19, 15], [-26.4, 28.4], [-25.6, 44]];
  const SCARF = [[-14, 74], [0, 82], [14, 74], [21, 82], [22, 93], [0, 102], [-22, 93], [-21, 82]];
  const SCARF_END = [[5, 94], [17, 91], [19, 125], [6, 125]];
  const ACCESSORIES = {
    glasses: { eyes: EYES_BEHIND, over: [
      ['ink', rim(-9.9)], ['ink', rim(9.9)], ['ink', box(-3, 52, 6, 2.6)],
      ...TEMPLES,
      ['on', inner(-9.9)], ['on', inner(9.9)],
    ] },
    round: { eyes: EYES_BEHIND, over: [
      ...TEMPLES, ['ink', box(-3, 53, 6, 2.4)],
      ['ink', oct(-9.9, 56, 8.6)], ['ink', oct(9.9, 56, 8.6)], ['on', oct(-9.9, 56, 6.4)], ['on', oct(9.9, 56, 6.4)],
    ] },
    sunglasses: { eyes: [], over: [
      ...TEMPLES, ['ink', box(-20, 48.6, 40, 4)],
      ...both('ink', [[-20, 48.6], [-1.6, 48.6], [-3, 60], [-7, 64.6], [-14.6, 64.6], [-18.6, 60]]),
      ['on', [[-14.6, 51.6], [-11.6, 51.6], [-15, 59], [-16.6, 57]]], ['on', [[5.2, 51.6], [8.2, 51.6], [4.8, 59], [3.9, 55]]],
    ] },
    headphones: { lines: [BAND, CUP, mirror(CUP)], over: [
      ['on', [[-31.8, 45], [-32.8, 26.4], [-23, 9.4], [-9.4, 2.8], [9.4, 2.8], [23, 9.4], [32.8, 26.4], [31.8, 45], [24, 45], [24.6, 29], [17.8, 16.6], [7.2, 11.2], [-7.2, 11.2], [-17.8, 16.6], [-24.6, 29], [-24, 45]]],
      ['ink', BAND],
      ...both('on', [[19.2, 38.4], [28.6, 36], [33.8, 41.4], [33.8, 59.6], [28.6, 65], [19.2, 62.6]]), ...both('ink', CUP),
    ] },
    earrings: { over: [
      ...both('ink', oct(-22.4, 65, 4.6)), ...both('on', oct(-22.4, 65, 2.9)),
    ] },
    scarf: { lines: [SCARF], under: [
      ['ink', SCARF.map(([x, y]) => [x * 1.09, y + (y > 90 ? 1.8 : 0)])], ['ink', [[3.2, 94], [18.8, 91], [20.8, 125], [4.2, 125]]],
      ['shade', SCARF_END], ['ink', [[5.4, 106], [18, 104], [18.2, 107], [5.6, 109]]],
      ['shade', SCARF],
      ['ink', [[-21.6, 86], [0, 94], [21.6, 86], [21.8, 88.6], [0, 96.6], [-21.8, 88.6]]],
    ] },
  };

  // The Sözcü's crown (avatar_hat = 'crown') is parked in profile-card.js
  // and not drawn, so a hat draws nothing yet.
  const HATS = {};
  const SOZCU_REQUIRED_COUNT = 10;

  // Admin-only (politicians.in_jail), never something a member can wear.
  // Over everything, and outside the lines.
  const JAIL = [-36, -19, -2, 15, 32].map(x => ['jail', box(x, 0, 5, 116)]);

  const path = pts => 'M' + pts.map(p => p.join(' ')).join('L') + 'Z';
  const fill = ([tone, pts]) => `<path class="av-${tone}" d="${path(pts)}"/>`;
  // Every shape of the figure grown by `by` and filled as one: what the
  // shapes over it leave showing is a line of that width round them all.
  // Fill and stroke are the same tone (frames.css), the corners stay sharp.
  const outline = (tone, by, shapes) =>
    `<path class="av-${tone} av-line" stroke-width="${2 * by}" stroke-miterlimit="3" d="${shapes.map(path).join('')}"/>`;

  // The same few figures are drawn over and over, so they are kept.
  const drawn = {};
  function paint(key, figure, bars) {
    if (drawn[key]) return drawn[key];
    return (drawn[key] = `<svg class="ist-avatar-px" viewBox="${GRID}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${
      figure ? `<g transform="${POSE}">${figure()}</g>` : ''}${bars.map(fill).join('')}</svg>`);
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
      return inJail ? `<span class="ist-avatar-stack">${img}${paint('|jail', null, bars)}</span>` : img;
    }
    const hair = own(HAIRS, avatarHair), hat = own(HATS, avatarHat);
    const acc = own(ACCESSORIES, avatarAccessory), shirt = own(SHIRTS, avatarShirt) || DEFAULT_SHIRT;
    const a = ACCESSORIES[acc] || {}, h = HAIRS[hair] || {}, back = h.back ? [h.back] : [], front = h.front ? [h.front] : [];
    const figure = () => {
      const all = [...back, HEAD, NECK, TORSO, ...(h.line ? [h.line] : front), ...(a.lines || [])];
      return outline('ink', WHITE_LINE + BLACK_LINE, all) + outline('on', WHITE_LINE, all) + [
        ...back.map(p => ['ink', p]), ['skin', NECK], ['shade', NECK_SHADE], ...SHIRTS[shirt],
        ...(a.under || []), ['skin', HEAD], ...front.map(p => ['ink', p]), ...(h.marks || []),
        ...(a.over || []), ...(a.eyes || EYES), ...(HATS[hat] || []),
      ].map(fill).join('');
    };
    return `<span class="ist-avatar-stack">${paint([hair, hat, acc, shirt, inJail ? 1 : 0].join('|'), figure, bars)}</span>`;
  }

  global.IstAvatar = { SOZCU_REQUIRED_COUNT, DEFAULT_SHIRT, html };
})(window);
