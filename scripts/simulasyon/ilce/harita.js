// Draws one ilçe out of ilceler.json (scripts/make-ilce-maps.py) in the hand
// of the İstanbul map: the dark side under the land, flat faces, and the
// double line between two mahalles as three strokes laid on each other.
// The colours are classes, so the page's palette paints it.
(function (root) {
  const d = (rings) => rings.map(r => { let s = 'M' + r[0] + ' ' + r[1]; for (let i = 2; i < r.length; i += 2) s += 'L' + r[i] + ' ' + r[i + 1]; return s + 'Z'; }).join('');
  // A crowded ilçe (Fatih, 57) needs a finer line than a roomy one (Adalar, 5).
  const line = (il) => Math.max(8, Math.min(15, 76 / Math.sqrt(il.m.length)));

  function svg(il, weight) {
    const as = il.m, w = weight || line(il), all = as.map(a => d(a.d)).join('');
    const strokes = (cls, k) => '<path class="' + cls + '" d="' + all + '" stroke-width="' + (w * k).toFixed(1) + '"/>';
    return '<path class="im-side" d="' + d(il.yan) + '"/>' +
      '<path class="im-rim" d="' + d(il.kara) + '" stroke-width="' + (w * 1.5).toFixed(1) + '"/>' +
      as.map(a => '<path class="im-face" data-m="' + a.id + '" d="' + d(a.d) + '"/>').join('') +
      '<g class="im-lines">' + strokes('im-ink', 1) + strokes('im-edge', 0.62) + strokes('im-ink', 0.26) + '</g>';
  }
  // The place that is the reader's, or the one pressed: its own half of every
  // border goes a step darker with it. `cls` is own or sel, `uid` names the clip.
  function rim(il, id, cls, uid) {
    const a = il.m.find(q => q.id === id); if (!a) return '';
    const w = line(il), p = d(a.d), s = (c, k) => '<path class="' + c + '" d="' + p + '" stroke-width="' + (w * k).toFixed(1) + '"/>';
    return '<clipPath id="' + uid + '"><path clip-rule="evenodd" d="' + p + '"/></clipPath><g class="im-lines" clip-path="url(#' + uid + ')">' + s('im-edge ' + cls, 0.62) + s('im-ink', 0.26) + '</g>';
  }
  root.IlceHarita = { d, line, svg, rim };
})(this);
