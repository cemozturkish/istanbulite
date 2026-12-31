# Sabit üçlü: sıradaki video için notlar

**Sıra:** önce görüntüler (PNG) kesinleşecek, video ondan sonra. Sahibi istemeden video üretilmez.
Üretmeden önce `main` alınır: avatarlar ve oyun ekranları değişiyor. Animasyon uydurulmaz,
uygulamadakinin aynısı çizilir.

## Günlük
- **Sözcel:** önceki tahminin arkada soluk ikinci petek olarak durması ESKİ sürüm, kalkacak. Şimdiki
  oyunda (sozcel.html `submitGuess`, `renderGuessLog`): açık kalan harfler 100 ms arayla döner, doğru
  harfler yerine kilitlenir, tahmin yandaki listeye YAZI olarak düşer (en eski üstte; her harf kendi
  renginde). Altıgenli küçük satırlar da yok.
- **Tümcel:** olmadı. Şimdiki oyunda (tumcel.html `checkGuess`): ayaklı kutular, seçilen siyah olur,
  Gönder'e basılır, dört parça ızgaradan çıkar, tam cümle kaynağıyla birlikte üstte tek kutu olarak
  belirir (`slideIn`, yukarıdan 8px, 0,3 sn). Parçalar uçup birleşmez. Sahibinin aklında başka bir
  fikir de olabilir: SORULACAK.
- Güncel ve not bırakma beğenildi.

## Haftalık
- Fazla hızlı, ne olduğu anlaşılmıyor. Şu an gün başına 1,12 sn (hareket.js `D`): yavaşlayacak.
- Örnek kişi **Beşiktaş'tan Bihter** (şimdi "Üsküdar'dan Ayşe").
- Kalacaklar: gün gün etkinlik, RSVP ve petek, ilçe ve oyuncu puanları, haftanın kazananı.

## Aylık
- Eklemlenme uygulamanın kendi animasyonu olacak (profile-card.js "THE CALL"):
  - `runFilm`: + kırmızı olur, zarf karşıya uçar, karşıdaki basar, peteğiyle birlikte kayıp yanına oturur (0,65 sn).
  - `callArrive`: yeni gelen, yanındakilerle tek parça halinde dışarıdan belirir (1,1 sn), kısa bekler
    (0,35 sn), yerine vurur (0,52 sn), kırmızı bir halka yayılır, herkes vuruşla hafifçe itilip döner.
  - Bizim çizdiğimiz dönerek gelme ve büyüme kalkacak.

## Üçünde de
- Zemin #f3f2ee; görüntünün son hali neyse video onunla başlar ve biter.
- Kapakta başlıklar Instagram'ın pin sembolüne yer bırakır (AYLIK sağdan 218px içeride, başlıklar
  134px). Videoda sembol yok: yarım saniye sonra AYLIK bloğu sağa kayıp kenara oturabilir, başlıklar
  büyüyebilir; loop biterken kapaktaki yerlerine dönerler.
- Kartların yerleri değişti; hareket.js'teki koordinatlar (pencere 84,92 / etkinlik 394 / ilçe 1210,640)
  yeni yerlere göre güncellenecek.
- "2027'DE 365 / 52 / 12 DEFA" kapakta YOK, yalnız videoda çıkar (başlığın üstündeki boşlukta belirir, loop biterken gider).
- Son hal: siyah bant, başlıklar yukarıda pin'in yanında (`ciz.cjs "siyah&ust&alcak"`). Videoda pin yok: AYLIK sağ kenara kayabilir, HAFTALIK tam ortaya gelebilir.
- Haritanın Silivri'den batısı ve Şile'den doğusu bizim çizimimiz (kaynak.html, EK): gerçek sınır değil, kıtalar bitmesin diye.

- Başlık rengi seçildi: her post kendi kolonunun renginde (kırmızı, kâğıt, koyu), günlük postların açık tonuyla.
