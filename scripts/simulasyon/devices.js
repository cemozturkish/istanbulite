// The phones people hold. Sizes are CSS pixels, which is what the app and the
// website are laid out in: [width, height, top inset, bottom inset] for the
// app, and `web` is the height a browser leaves the page with its bars showing.
// iPhones: every size iOS still draws, Display Zoom ("Larger Text") included,
// because to the app a zoomed phone IS a smaller phone. Android has no app, so
// those are the website only.
(function (root) {
  const old = (h) => h - 114, notch = (h) => h - 177, island = (h) => h - 193;
  const P = (id, name, also, group, w, h, top, bottom, web, cut) => ({ id, name, also, group, w, h, top, bottom, web, cut });
  const PHONES = [
    P('se1', 'iPhone SE (2016), 5s', 'SE 2 ve SE 3, “Büyük Yazı” açıkken de bu', 'Küçük', 320, 568, 20, 0, old(568), ''),
    P('zoom', 'iPhone 13 mini, “Büyük Yazı” açık', 'X ve 11 Pro büyük yazıda, 12, 14, 15 de çok yakın', 'Küçük', 320, 693, 38, 29, 693 - 151, 'notch'),
    P('se3', 'iPhone SE 2 ve SE 3', '6, 6s, 7, 8', 'Küçük', 375, 667, 20, 0, old(667), ''),
    P('mini', 'iPhone 12 mini, 13 mini', 'X, XS, 11 Pro', 'Küçük', 375, 812, 50, 34, notch(812), 'notch'),
    P('ip14', 'iPhone 12, 13, 14', '16e, 17e', 'Orta', 390, 844, 47, 34, 664, 'notch'),
    P('ip15', 'iPhone 15, 16', '14 Pro, 15 Pro', 'Orta', 393, 852, 59, 34, island(852), 'island'),
    P('ip17', 'iPhone 17', '16 Pro, 17 Pro, 18 Pro', 'Orta', 402, 874, 62, 34, island(874), 'island'),
    P('air', 'iPhone Air', '', 'Orta', 420, 912, 68, 34, island(912), 'island'),
    P('plus8', 'iPhone 7 Plus, 8 Plus', '6 Plus, 6s Plus', 'Büyük', 414, 736, 20, 0, old(736), ''),
    P('ip11', 'iPhone 11, XR', 'XS Max, 11 Pro Max', 'Büyük', 414, 896, 48, 34, notch(896), 'notch'),
    P('pm13', 'iPhone 13 Pro Max, 14 Plus', '12 Pro Max', 'Büyük', 428, 926, 47, 34, 746, 'notch'),
    P('pm15', 'iPhone 15 Pro Max, 16 Plus', '14 Pro Max, 15 Plus', 'Büyük', 430, 932, 59, 34, island(932), 'island'),
    P('pm17', 'iPhone 17 Pro Max', '16 Pro Max, 18 Pro Max', 'Büyük', 440, 956, 62, 34, island(956), 'island'),
    P('a640', 'Eski, küçük Android', '360 × 640', 'Android', 360, 640, 24, 48, 512, 'web'),
    P('a800', 'Samsung A ve S serisi', 'Türkiye’de en yaygın Android boyu', 'Android', 360, 800, 24, 24, 696, 'web'),
    P('a873', 'Xiaomi Redmi, Poco', '', 'Android', 393, 873, 24, 24, 769, 'web'),
    P('a915', 'Samsung Ultra, Pixel', '', 'Android', 412, 915, 24, 24, 811, 'web'),
    P('fold', 'Galaxy Z Fold, kapağı', 'Çok dar ve uzun', 'Android', 344, 882, 24, 24, 778, 'web'),
  ];
  const DAY = ['sozcel', 'guncel'];
  // Where the app is taken. `go` is a way there in telefonlar.js.
  const SCREENS = [
    ['kapi', 'Giriş'], ['kayit', 'Kayıt formu'],
    ['petek', 'Petek (ana ekran)'], ['sehir', 'Şehir'], ['etkinlik', 'Etkinlik kartı'], ['ajanda', 'Haftalık ajanda'], ['ay', 'Bu ay'],
    ['not', 'Not ekle'], ['plan', 'Etkinlik ekle'], ['butun', 'Bütün petek'], ['cagri', 'Peteğe çağır'],
    ['profil', 'Kendi profilin'], ['kisisel', 'Kişiselleştir'], ['ayar', 'Ayarlar'], ['uye', 'Başka bir üye'],
    ['oyunlar', 'Oyunlar'], ['sozcel-giris', 'Sözcel, giriş'], ['sozcel', 'Sözcel, oynarken'], ['sozcel-son', 'Sözcel, sonuç'],
    ['guncel-giris', 'Güncel, giriş'], ['guncel', 'Güncel, oynarken'], ['guncel-son', 'Güncel, sonuç'],
    ['ikilem', 'İkilem', ['sozcel', 'ikilem']], ['tumcel-giris', 'Tümcel, giriş', ['sozcel', 'tumcel']], ['tumcel', 'Tümcel', ['sozcel', 'tumcel']], ['cengel-giris', 'Çengel, giriş', ['sozcel', 'bulmaca']], ['cengel', 'Çengel', ['sozcel', 'bulmaca']],
  ].map(([id, t, games]) => ({ id, t, games: games || DAY }));
  const api = { PHONES, SCREENS };
  if (typeof module !== 'undefined') module.exports = api; else root.SimPhones = api;
})(this);
