# `db/` — Supabase migrasyonları

Bu klasör, siteyi çalıştıran Supabase şemasının **migrasyon geçmişi**. Her dosya
Supabase SQL editöründe elle çalıştırılıyor; hepsi **idempotent** (yanlışlıkla
ikinci kez çalıştırmak bir şeyi bozmaz).

**Önce şunu bilin:** klasör baştan sona bir veritabanı kuramaz. Kuruluş şeması —
`profiles`, `neighborhoods`, `articles`, `neighborhood_comments`,
`article_comments` ve `is_admin()`, `handle_new_user()`, `verify_kefil_code()`
gibi çekirdek fonksiyonlar — hiçbir zaman buraya yazılmadı, yalnızca Supabase'de
duruyor. Buradaki dosyalar o temelin **üstüne** gelenler.

## Ne nerede

```
db/
├── README.md                 ← bu dosya
├── check_migrations.sql      ← "hangisi çalıştırıldı?" — hiçbir şeyi değiştirmez
├── *.sql                     ← şema: tablolar, kolonlar, RLS, fonksiyonlar
└── seed/                     ← tek seferlik veri: importlar ve düzeltmeler
```

`seed/` altındakiler şema değil, **veri**: bir kez çalıştırılır, sonra bir daha
dokunulmaz. Şema dosyalarından ayrı durmalarının sebebi de bu — biri neyin nasıl
kurulduğunu okumak için açılır, diğeri bir kere koşturulup unutulur.

## Ne çalıştırılmış, ne eksik

`check_migrations.sql`'i Supabase SQL editöründe çalıştırın: her dosyanın geride
bıraktığı ana nesneye bakıp dosya dosya `✓ VAR` / `✗ EKSİK` basar, hem de
çalıştırılmaları gereken sırayla. Hiçbir şey oluşturmaz, değiştirmez, silmez.

## Aileler ve sıra

Aynı ailedeki dosyalar **numara sırasıyla** çalıştırılır: sonrakiler öncekinin
tablosunu `alter` eder, politikasını değiştirir ya da fonksiyonunu değiştirir.
Kalın yazılmış olan, o ailenin **bugünkü** hâlidir; öncekiler tarihtir ama sıfırdan
kurarken yine de sırayla gerekir.

| Aile | Sıra |
|---|---|
| Profil eklentileri | `avatar_hair` → `avatar_hair_v2`, `avatar_hat`, `avatar_accessory`, `avatar_shirt` → `avatar_shirt_v2_white`, `avatar_wardrobe` (saç, aksesuar ve kıyafetlerin bütün listesi), `profile_badges`, `member_birthdays` (burç rozeti için bir kez sorulan doğum günü; yalnız üyenin kendisi ve yönetici okur) |
| Uygulama ayarları | `onboarding` → `onboarding_v2_intros`, `app_settings`, `admin_notifications` → `admin_notification_reads`; ayrıca **`site_palette`** (yöneticinin Renkler'de yayınladığı renkler — dört hâlin her biri için ayrı) |
| İlçeler | `neighborhoods_v2_missing_districts` (kuruluş şeması dışında kalan 14 ilçeyi ekler) |
| Mahalleler | `mahalles` |
| Bildirimler | **`push_notifications`** (iOS push: cihaz kayıtları, yöneticinin anahtarları ve metinleri, kuyruk; yeni plan ve plana katılım tetikleyicileri) → `push_notifications_cron` (pg_cron + pg_net; `send-push` Edge Function'ı deploy edildikten ve kasaya `push_cron_secret` konduktan sonra bir kez) — kurulum: `supabase/functions/send-push/README.md` |
| Etkinlikler | `events` → `event_rsvps` → `baski_v1` → `events_kefil` → `hive_event_interest`, `hive_event_rsvp` → **`events_v2_plans`** (üyenin kendi planı: yalnızca peteğinde ona bağlı olanlar görür) → `events_v3_plan_edit` (üye planını düzenleyebilir; günü, saati ya da ilçesi değişen planın cevapları sıfırlanır) → `plan_reports_blocks` (plan şikayeti ve üye engelleme; engellenen üyenin planları iki yönde de gizlenir) → `plan_reports_blocks_v2_petek` (engelleme bağı haftalık kilide bakmadan koparır ve iki üyeyi birbirinin peteğinden gizler) → `events_v4_plan_reach` (planın ne kadar uzağa gideceği: Peteğim · Peteğimin peteği · İstanbul — bağ sayısıyla; İstanbul, bir yoldan bağlı olunan büyük petek demek, bütün üyeler değil) → **`map_notes`** (haritaya bırakılan not ve yanıtları: işaret görünür, yazı basınca açılır; planın erişim çiti, şikayet/engelleme ve yöneticinin kaldırması dahil) → `member_reports` (Şikayet et / Engelle artık üyenin profilinde: `report_member`, `unblock_member`) → `events_v5_ranges` (çok günlü etkinlik: `end_date`; sergi gibi, aralıktaki herhangi bir gün gidilir) |
| Haberler | `breaking_news` → `breaking_news_sources`, `breaking_news_updates`, `breaking_news_series` → **`breaking_news_series_v2_world_slot`**, `breaking_news_archive`, `breaking_news_polls` → **`breaking_news_polls_v2`**, `breaking_news_countries` |
| Baskı | **`baski_v1`** — `events`, `neighborhood_polls` ve `library_letters`'ı bir sayıya bağlar; `breaking_news` bunu zaten `breaking_news_v3_edition` ile yapıyordu |
| Kütüphane | `library_articles` → `library_articles_v2` → `library_articles_v3` → `library_categories_v4` → `library_shelves_v5` → `library_shelves_v6_unlimited` → `library_articles_v6_image` → `library_articles_v7_inline_images` → **`library_articles_v8_source_nullable`**; ayrıca `library_letters` → `library_letter_reads` → **`baski_v1`** |
| Ülkeler | `country_entries` → `country_entry_events` → `country_stories` (+ `seed/country_entries_seed`, `seed/country_stories_seed`) |
| Siyasetçiler | `politicians` → **`political_seats_v2_countries`** (+ `seed/istanbul_mayors_import`, `seed/tbmm_28_donem_import`, `seed/politicians_birth_info`, `seed/politicians_dedupe_and_uppercase`, `seed/political_seats_countries_seed`) |
| TBMM | `tbmm_parties`, `tbmm_seats` |
| Kahve Endeksi | `coffee_prices` → `coffee_prices_v2_admin_only` → **`coffee_prices_v3_live`**; ayrıca `coffee_comments` |
| Oyunlar | `game_results` → **`game_results_v2_guesses`**; `game_day_toggles`, `sozcel_sozcul_assignments`, `tumcel_puzzles`, `tumcel_quote_suggestions` → `tumcel_quote_suggestions_v2_category`, `tumcel_bank`, `guncel_bank`, `quotes`; ayrıca `daily_questions` → **`daily_questions_v2_drop`** (oyunlar arası soru/kilit kaldırıldı — bkz. `neighborhood_polls`) |
| Öneri havuzu | `sozcel_word_suggestions` → **`sozcel_word_suggestions_v2_standing_pool`** (öneri bir geceye değil havuza yapılır: seçilene ya da üye geri alana kadar durur) |
| Sözcel'in günün kelimesi | `sozcel_used_answers` → `_v2` → `_v3_fix_insert_rls` → `_v4_syllables` → `_v5_server_pick` → **`_v6_admin_override`** |
| Petek | `hive_slots` → `hive_slots_v2_sunday_week` → `hive_slots_v3_mutual_permanent` → `hive_lattice_v4` → **`hive_slot_codes_v5`**; yönetici için `admin_hive` → `admin_hive_v2_move` (admin.html → Petek'te üyeyi basılı tutup sürükleyerek taşımak/yer değiştirmek; taşınan üye yeni yanındakilere bağlanır, yanında olmadığı kişilerle bağı kopar); kopyalar için **`hive_snapshots`**, aylık sıfırlama için **`hive_month_reset`** |

## Petek zinciri hakkında bir not

Bu ailede "eski" dosyalar tümüyle ölü değil, o yüzden silinmediler:

- `hive_slots.sql` altı slotlu tasarımı kurar (v4 emekli etti) **ama**
  `hive_week_start()` fonksiyonunu da o tanımlar ve o fonksiyon hâlâ canlı —
  bir bağın hangi haftaya kilitlendiğini v5 onunla hesaplıyor.
- `hive_slots_v2_sunday_week.sql` o haftayı pazara çeker; hâlâ geçerli.
- `hive_lattice_v4.sql`'in en altındaki migration bloğu eski `hive_slots`
  satırlarını yeni ızgaraya yerleştirir — yani sıfırdan kurarken v1'in tablosu
  var olmalı, boş olsa bile.

Aynı mantık `coffee_prices` ve `library_articles` zincirleri için de geçerli:
sonraki dosyalar öncekinin tablosunu `alter` eder, tek başına çalışmazlar.

## Yeni bir migration yazarken

- **Idempotent olsun.** `create table if not exists`, `add column if not exists`,
  `drop policy if exists` + `create policy`, `create or replace function`.
- **Başına ne yaptığını ve neden yaptığını yazın.** Buradaki dosyalar aynı zamanda
  o kararın gerekçesinin durduğu yer; şemanın nasıl olduğu kadar neden öyle
  olduğu da burada okunuyor.
- **Gerçekten gerekmiyorsa `$$` kullanmayın.** Supabase SQL editörü scripti
  istemci tarafında ifadelere böler ve bölücüsü dolar tırnağının izini
  kaybedebiliyor: `baski_v1`in ilk hâli `42601: unterminated dollar-quoted
  string` ile reddedildi, hâlbuki SQL doğruydu (editör fonksiyonu ortadan
  kesmişti). `language sql` bir gövde tek tırnakla da yazılır, bir check
  constraint de `drop constraint if exists` + `add constraint` ile DO bloğu
  kadar idempotenttir. Prosedürel gövde gerçekten gerekiyorsa (`plpgsql`)
  `$$` şart — o zaman da o ifadeyi editörde tek başına çalıştırmaya hazır
  olun.
- **Bir aileye ekliyorsanız numarayı sürdürün** (`_v7_...`), yeni bir şeyse düz
  isim verin.
- **`check_migrations.sql`'e bir satır ekleyin**, yoksa çalıştırılıp
  çalıştırılmadığı bir daha anlaşılmaz.
- RLS'i kapatmayın, servis anahtarını istemciye koymayın (bkz. CLAUDE.md →
  Security Notes).


## Atomik yönetici oyun kayıtları

`admin_game_transactions.sql`, oyun sıralamasını ve aç/kapat durumunu tek işlemde; seçilen kelimeyi ve öneri durumlarını tek işlemde kaydeder. Önce `game_night_slots`, `game_day_toggles`, `sozcel_used_answers` ailesi (v6/v7 dahil), `sozcel_word_suggestions_v2_standing_pool` uygulanmış olmalı.

**Önce SQL dosyasını Supabase SQL editöründe çalıştırın, sonra ilgili admin.html değişikliğini yayınlayın.** Eski yönetici ekranı bu migrasyondan sonra çalışmaya devam eder. Migrasyon olmadan yeni ekranda bu iki kayıt işlemi hata gösterir; eski çok adımlı kayda geri dönmez. `check_migrations.sql` yeni işlevleri denetler.

SQL testleri, çekirdek şema bu depoda olmadığından küçük bir test şeması üzerinde çalışır; canlı veritabanına bağlanmaz. Test komutu `scripts/check-admin-transactions.cjs` başında açıklanır.


## Baskı migrasyonu ve ilk yayın

`baski_v1.sql` yalnızca şemayı kurar; etkinlik ve anketlere otomatik baskı tarihi atamaz. Mevcut baskı tarihleri ve taslakların boş (`NULL`) tarihleri korunur. Dosyayı yeniden çalıştırmak yayından kaldırılmış içerikleri tekrar yayınlamaz.

İlk kurulumda, okuyucu tarafında baskı filtresini devreye almadan önce yönetici Baskı ekranından yayınlanacak etkinlik ve anketleri seçip ilk baskıyı kaydedin. Bu adım yapılmazsa bu sütunlar boş kalabilir. Daha önce kurulmuş veritabanlarında bu düzeltme için SQL çalıştırmanız gerekmez; değişiklik gelecekteki tekrar çalıştırmaları güvenli kılar. Eski sürümün yanlışlıkla yayınladığı içerikler varsa yönetici ekranından kontrol edip baskıdan çıkarın.

## Güncel kart anketleri

`guncel_card_polls.sql`, Güncel'in bitiş ekranında açılan kart sayfasındaki ankete verilen cevapları tutar (`guncel_card_poll_votes`) ve sayar (`guncel_card_poll_results`). Sorunun kendisi kartın içinde durur (`cards[i].poll`), yeni sütun gerekmez. Dosya çalıştırılmadan kart sayfası açılır, anket sorusu da görünür; yalnızca cevap kaydedilemez ve bunu söyler.

## Güncel haber bankası

`guncel_bank.sql`, Güncel'in haber bankasını kurar (`guncel_bank`): her haber bir satır, gerçek tarihi, devamı, kaynakları ve etiketleriyle. `guncel_puzzles_v5_tema.sql`'den sonra çalıştırın. Dosya çalışınca bugüne kadarki bütün tarihli tahtaların haberleri bankaya girer; bundan sonra kaydedilen her tahta da kendi haberlerini kendisi ekler (temalı tahtalar hariç). Nerede kullanıldığı ayrıca tutulmaz, `guncel_puzzles`'tan okunur. Yalnızca yönetici görür.

## Peteklerin kopyaları

`hive_snapshots.sql`, bütün peteklerin tarihli kopyasını tutar: hangi petekte kim, tam olarak nerede duruyordu. `petek_no_bonds.sql`'den sonra çalıştırın; ilk kopyayı kendisi alır. Sonrasında her gece 23:50'de ve `hive_cells`'ten bir şey silinmeden hemen önce kopya alınır, yani aylık sıfırlamadan önce ayrıca bir şey yapmak gerekmez. Bir şey değişmediyse yeni kopya alınmaz. Hesabını silen üye bütün kopyalardan da silinir. Kopyayı geri yükleme komutu dosyanın başında yazar.

## Peteklerin aylık sıfırlanması

`hive_month_reset.sql`, petekleri her ayın birinde İstanbul saatiyle 00:00'da kendiliğinden sıfırlar. `hive_snapshots.sql`'den sonra çalıştırın. **Dosyayı çalıştırmak hiçbir şeyi silmez**; ilk sıfırlama bir sonraki ayın biridir. Silmeden önce kopya alınır, ay başına bir kez çalışır, saat 01:00'den sonra çalışmaz. Bir ayı atlamak ya da tamamen durdurmak için komutlar dosyanın başında yazar. Bu dosya çalışmadıysa petekler elle sıfırlanmalıdır.

## Yöneticinin genel bakışı

`admin_watch.sql`, admin.html'in Genel bakış, Koloniler ve Üyeler bölümlerini besler: yöneticinin kendi peteğinde olmayan üyeler, son 14 günde koydukları etkinlik, not ve yanıtlar ve geçmiş ayların kolonileri. `events_v4_plan_reach.sql`, `petek_no_bonds.sql`, `map_notes.sql`, `hive_snapshots.sql` ve `hive_month_reset.sql`'den sonra çalıştırın. **Üyelerin gördüğü hiçbir şey değişmez**: tabloların kurallarına dokunmaz, yalnızca yöneticiye cevap veren işlevler ekler. `admin_remove_plan` ve `admin_remove_map_note` da burada yenilenir (şikayet edilmemiş bir şey de kaldırılabilir); `plan_reports_blocks.sql` ya da `map_notes.sql` tekrar çalıştırılırsa bu dosya da tekrar çalıştırılmalıdır. Çalışmadıysa admin.html üyeleri ve kolonileri yine gösterir, etkinlik ve notların okunamadığını söyler.

## İkilem

`ikilem.sql`, beşinci oyunu kurar: soru bankası, günün dört anketi, oylar ve oyunun okuduğu işlevler. `game_night_slots_v2_three.sql` ve `petek_no_bonds.sql`'den sonra çalıştırın. **Dosya çalışmadan İkilem hiçbir günün oyunlarına konamaz**; yönetici ekranı bunu söyler, diğer oyunlar etkilenmez. Tablolar üyelere tamamen kapalıdır: üye yalnızca cevapladığı anketin sonucunu, bir de kendi peteğindekilerin aynı ankete verdiği cevabı görür.

## Üyenin kendi kurduğu sayfa

`profile_items.sql`, profilde duracak şeyleri üyenin seçmesini sağlar: en fazla altı parça (soru, düzenlediği etkinlik, başarı, son oynadığı gün), kendi sırasıyla. `profile_prompts.sql`'den sonra çalıştırın. **Dosya çalışmadan Kişiselleştir'de yalnızca sorular konabilir.** Daha önce cevaplanmış sorular olduğu yerde durur, taşımak gerekmez.
