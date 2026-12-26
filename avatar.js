// THE AVATAR, CUT WITH STRAIGHT EDGES.
//
// The logo's own hand: flat shapes with sharp corners, one thin white line
// round the whole figure and a heavier black one outside it, standing
// straight and facing you. There are no picture files. A figure is a pile
// of polygons on the petek's hexagon (100 wide, 115.5 tall, x counted from
// the middle, y from the top):
//
//     the two lines → hair behind → neck → shirt → head → hair → face → jail
//
// The lines are the outline of everything under them (`outline` below), so
// any hair goes with any shirt. A new hair, shirt or accessory is one more
// entry here, its option in profile-card.js, and a value the column's
// check constraint accepts (db/avatar_*.sql).
//
// The tones are in frames.css ("THE AVATAR IS DRAWN"), all mixed out of
// --av-paper and --av-ink, so the figure follows both palettes and the
// night by itself: on (the white line, the white shirt), skin, shade (the
// neck), nose, ink.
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

  // The face is quiet on purpose: level brows, upright eyes, a small mouth
  // and a nose that is only a shade. Slanted or sharpened, it turned sly.
  const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const EYES = [['ink', box(-12.6, 50.1, 4, 6.6)], ['ink', box(8.6, 50.1, 4, 6.6)]];
  const NOSE = [['nose', [[0.4, 54], [3, 61.6], [-1.4, 61.6]]]];
  const MOUTH = [['ink', [[-7.4, 66.5], [-5.6, 64.7], [-3.1, 67.3], [3.1, 67.3], [5.6, 64.7], [7.4, 66.5], [4.1, 69.9], [-4.1, 69.9]]]];
  // Hidden behind glasses.
  const BROWS = [['ink', box(-15, 43, 8.6, 2.5)], ['ink', box(6.4, 43, 8.6, 2.5)]];

  // NOBODY IS BARE-CHESTED: a member with no shirt recorded (null) wears the
  // white one. The picker stores white as null, so every row is dressed.
  const DEFAULT_SHIRT = 'white';
  const SHIRTS = {
    white: [
      ['on', TORSO],
      ['ink', [[-14.5, 85.5], [-11, 83.5], [0, 96.5], [11, 83.5], [14.5, 85.5], [1.6, 100], [1.6, 125], [-1.6, 125], [-1.6, 100]]],
    ],
    black: [
      ['ink', TORSO],
      ['on', [[-16, 87.4], [-11, 84], [0, 97], [11, 84], [16, 87.4], [0, 102.4]]],
    ],
  };

  // `back` hangs behind the head, `front` lies over it. No entry is kel.
  const HAIRS = {
    buzz: { front: [[-24, 47], [-24, 31], [-17, 19], [-7, 14], [8, 14], [18, 19], [24, 31], [24, 47], [16, 41], [14, 31], [6, 29], [-6, 29], [-14, 31], [-16, 41]] },
    short: { front: [[-23, 51], [-26, 33], [-20, 19], [-9, 13], [0, 15], [7, 10], [16, 11], [14, 16], [22, 18], [27, 27], [25, 38], [23, 51], [18, 43], [17, 34], [5, 38], [9, 30], [-7, 36], [-3, 30], [-16, 36], [-19, 44]] },
    long: {
      back: [[-26, 30], [26, 30], [36, 90], [30, 101], [-30, 101], [-36, 90]],
      front: [[1, 9], [18, 14], [27, 29], [29, 58], [37, 92], [27, 86], [25, 98], [19, 80], [20, 50], [12, 36], [1, 21], [-9, 37], [-20, 48], [-19, 80], [-25, 98], [-27, 86], [-37, 92], [-29, 58], [-27, 28], [-16, 13]],
    },
    'curly-long': {
      back: [[-27, 30], [27, 30], [29, 92], [-29, 92]],
      front: [[-27.8, 51.8], [-33.9, 44.5], [-29, 36.3], [-30.3, 26.9], [-21.7, 22.5], [-17.7, 13.8], [-8, 14.4], [-0, 9], [8, 14.4], [17.7, 13.8], [21.7, 22.5], [30.3, 26.9], [29, 36.3], [33.9, 44.5], [27.8, 51.8], [35, 64], [29, 71], [33, 82], [20, 84], [19, 62], [20, 46], [14, 41], [11, 34], [4, 38], [0, 32], [-6, 38], [-10, 33], [-14, 41], [-20, 46], [-19, 62], [-20, 84], [-33, 82], [-29, 71], [-35, 64]],
    },
  };

  const lens = x => [[x - 7.2, 46.6], [x + 7.2, 46.6], [x + 6, 59], [x - 6, 59]];
  const rim = x => [[x - 8.7, 45.2], [x + 8.7, 45.2], [x + 7.2, 60.4], [x - 7.2, 60.4]];
  const inner = x => lens(x).map(([a, b]) => [x + (a - x) * 0.82, 52.8 + (b - 52.8) * 0.79]);
  const ACCESSORIES = {
    glasses: [
      ['ink', rim(-10.6)], ['ink', rim(10.6)], ['ink', box(-3, 48.7, 6, 2.7)],
      ['ink', [[-22, 47], [-18, 48.2], [-18, 51], [-22, 49.8]]], ['ink', [[22, 47], [18, 48.2], [18, 51], [22, 49.8]]],
      ['on', inner(-10.6)], ['on', inner(10.6)],
    ],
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
    const h = HAIRS[hair] || {}, back = h.back ? [h.back] : [], front = h.front ? [h.front] : [];
    const figure = () => {
      const all = [...back, HEAD, NECK, TORSO, ...front];
      return outline('ink', WHITE_LINE + BLACK_LINE, all) + outline('on', WHITE_LINE, all) + [
        ...back.map(p => ['ink', p]), ['skin', NECK], ['shade', NECK_SHADE], ...SHIRTS[shirt],
        ['skin', HEAD], ...front.map(p => ['ink', p]),
        ...(ACCESSORIES[acc] || BROWS), ...EYES, ...NOSE, ...MOUTH, ...(HATS[hat] || []),
      ].map(fill).join('');
    };
    return `<span class="ist-avatar-stack">${paint([hair, hat, acc, shirt, inJail ? 1 : 0].join('|'), figure, bars)}</span>`;
  }

  global.IstAvatar = { SOZCU_REQUIRED_COUNT, DEFAULT_SHIRT, html };
})(window);
