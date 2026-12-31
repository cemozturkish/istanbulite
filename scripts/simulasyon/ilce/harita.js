// Draws one ilçe out of ilceler.json (scripts/make-ilce-maps.py) in the hand
// of the İstanbul map: the dark side under the land, flat faces, and the
// double line between two mahalles as three strokes laid on each other.
// The colours are classes, so the page's palette paints it.
(function (root) {
  const d = (rings) => rings.map(r => { let s = 'M' + r[0] + ' ' + r[1]; for (let i = 2; i < r.length; i += 2) s += 'L' + r[i] + ' ' + r[i + 1]; return s + 'Z'; }).join('');
  // A crowded ilçe (Fatih, 57) needs a finer line than a roomy one (Adalar, 5).
  const line = (il) => Math.max(8, Math.min(15, 76 / Math.sqrt(il.m.length)));

  // The parts an ilçe is cut into: its semts where a list of them has been
  // written and is asked for, its official mahalles otherwise.
  const areas = (il, semt) => ((semt && il.semt) || il.m);

  function svg(il, semt, weight) {
    const as = areas(il, semt), w = weight || line({ m: as }), all = as.map(a => d(a.d)).join('');
    const strokes = (cls, k) => '<path class="' + cls + '" d="' + all + '" stroke-width="' + (w * k).toFixed(1) + '"/>';
    return '<path class="im-side" d="' + d(il.yan) + '"/>' +
      '<path class="im-rim" d="' + d(il.kara) + '" stroke-width="' + (w * 1.5).toFixed(1) + '"/>' +
      as.map(a => '<path class="im-face" data-m="' + a.id + '" d="' + d(a.d) + '"/>').join('') +
      '<g class="im-lines">' + strokes('im-ink', 1) + strokes('im-edge', 0.62) + strokes('im-ink', 0.26) + '</g>';
  }
  root.IlceHarita = { d, line, areas, svg };
})(this);
