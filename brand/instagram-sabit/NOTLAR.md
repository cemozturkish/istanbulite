# Sabit üçlü: notlar

Fotoğraflar `ciz.cjs`, videolar `ciz-video.cjs <klasör>` ile çizilir (videolar repoya konmaz). Instagram her videoyu Reels'e çeviriyor, o yüzden film 1080×1920'dir (`?reels`): fotoğrafın 1080×1440'ı tam ortada durur, profil orayı gösterir; üstte başlık bandı, altta harita ve petek 240'ar piksel uzar. Paylaşılacak olan `BEST=1` ile çekilir. Görünüm:
`renkli&koyu&ust&alcak`: her başlık kendi kolonunun renginde, koyu tonlarla (kırmızı #a3302c, kâğıt #ebe9e3,
koyu #1e1e1e). Sahne zemini #f3f2ee.

**Animasyon uydurulmaz, uygulamadakinin aynısı çizilir.** Yeniden çekmeden önce `main` alınır: avatarlar ve
oyun ekranları değişiyor. Her film fotoğrafla başlar ve biter (`seek(i, 0)` = `seek(i, DUR[i])`).
"2027'DE 365 / 52 / 12 DEFA" yalnız filmde çıkar, OYUNLAR / PLANLAR / PETEKLER satırının öbür ucunda.

- **Günlük** (hareket.js `day`): önce not bırakılır (`birak`; bütün petek ve balonları project.html `paintWholeNotes`, başkasının notu `.fb-notepop`; `NOTES`), not yerine iner, süresi dolarken oyunlar oynanır: Sözcel (sozcel.html `submitGuess`, `renderGuessLog`), Tümcel (tumcel.html
  `hopChosen`, `clearTopRow`, `gather`), Güncel, peteğin üç oyundaki skorları (`skorlar`; petek-rings.js/.css). Reels'in altta açtığı boşlukta bütün petek ve Sözcel'in klavyesi (`keyboard`) durur; klavye varken not tek satıra iner. Oyun penceresi ile not aynı sol kenarda durur; notun süresi kırmızı bir saatte azalır (`.dial`), fotoğrafta saat yoktur.
- **Haftalık** (`weekFilm`): Beşiktaş'tan Bihter cumaya etkinlik ekler; dört etkinlik kendi günlerinde açılır
  (`EVENTS`, süreler `DAYS`), aradaki günler hızlı geçer; haftanın ilçesi ve oyuncusu.
- **Aylık** (`month`): fotoğrafta köşede haftanın son yaprakları durur, takvim YOK. Film başlayınca onlar çıkar, yerlerine
  uygulamanın duvar takvimi (`calPage`, project.html `.fb-cal`) gelir, sonda yer değiştirirler. Günler çarpılanır; ay
  bitince kart kızarır ("Bütün petekler sıfırlandı"), petek dıştan içe boşalır, yaprak kopar. Şubatta link gider
  (profile-card.js `runFilm`), sonraki petekler yanaşıp yerine vurur (`callArrive`); petek kurulunca etkinlik
  Peteğim → Peteğimin peteği → Koloni diye yayılır (`REACH`, ui.css `.ui-stops`); sonra yılın kalanı yaprak yaprak geçer.
- Haritanın Silivri'den batısı ve Şile'den doğusu bizim çizimimiz (kaynak.html, EK), gerçek sınır değil.
- Üç post aynı sayfada durur: SVG id'leri post başına ayrıdır (`bati0`, `bati1`…), yoksa gizli posttaki kırpma
  yolu çalışmaz ve boğaz kapanır.
