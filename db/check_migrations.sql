-- =====================================================================
-- Hangi migration çalıştırılmış, hangisi eksik?
--
-- READ ONLY. Bu dosya hiçbir şey oluşturmaz, değiştirmez, silmez — tek
-- yaptığı, db/ altındaki her migration'ın oluşturduğu ana nesneye bakıp
-- "VAR" ya da "EKSİK" demek. Supabase SQL editöründe çalıştırın ve
-- EKSİK yazan satırların dosyasını sırasıyla çalıştırın.
--
-- (Tek geçici istisna: sadece bu oturum boyunca yaşayan bir pg_temp
-- fonksiyonu tanımlar. Seed dosyaları için satır saymak gerekiyor ve
-- olmayan bir tabloyu düz SQL içinde saymak sorgunun tamamını
-- derlenemez hâle getirir — dinamik çalıştırmanın sebebi bu.)
--
-- Sıra önemli: bir dosya kendinden öncekinin bıraktığı tabloya
-- dokunuyorsa, önce onu çalıştırın. Aşağıdaki liste zaten o sırada —
-- ailelerin tamamı ve hangi dosyanın hangisinden sonra geldiği için
-- db/README.md'ye bakın.
-- =====================================================================

-- Satır sayar; tablo (ya da kolon) yoksa -1 döner. Dinamik olmasının
-- sebebi: olmayan bir tabloya düz SQL içinde yapılan atıf, sorgunun
-- tamamını daha çalışmadan derlenemez hâle getiriyor.
create or replace function pg_temp.rows_or_missing(rel text, cond text default 'true')
returns bigint
language plpgsql
as $$
declare n bigint;
begin
  if to_regclass(rel) is null then return -1; end if;
  execute format('select count(*) from %s where %s', rel, cond) into n;
  return n;
exception when others then
  return -1;
end;
$$;

create or replace function pg_temp.has_fn(fname text)
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = fname
  );
$$;

create or replace function pg_temp.has_col(tbl text, col text)
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = tbl and column_name = col
  );
$$;

with checks(sira, dosya, aranan, var) as (
  values
    -- ── Ağustos 11–13 ──
    (19, 'db/coffee_comments.sql',                    'coffee_comments tablosu',
         to_regclass('public.coffee_comments') is not null),
    -- v3'ün eklediği kolonlar: hours + happy_* beşlisi. (Burada bir ara
    -- 'discount' aranıyordu; öyle bir kolon hiç olmadı, dolayısıyla bu
    -- satır migration çalıştırılmış olsa bile EKSİK diyordu.)
    (12, 'db/coffee_prices_v3_live.sql',              'coffee_prices.hours + happy_* kolonları',
         pg_temp.has_col('coffee_prices', 'hours')
         and pg_temp.has_col('coffee_prices', 'happy_price')
         and pg_temp.has_col('coffee_prices', 'happy_days')
         and pg_temp.has_col('coffee_prices', 'happy_start')
         and pg_temp.has_col('coffee_prices', 'happy_end')
         and pg_temp.has_col('coffee_prices', 'happy_label')),
    (13, 'db/sozcel_used_answers_v5_server_pick.sql', 'sozcel_daily_word() fonksiyonu',
         pg_temp.has_fn('sozcel_daily_word')),
    (14, 'db/game_day_toggles.sql',                   'game_day_toggles tablosu',
         to_regclass('public.game_day_toggles') is not null),

    -- ── Ağustos 14–17: Kütüphane'nin ülkeleri ──
    (20, 'db/country_entries.sql',                    'country_entries tablosu',
         to_regclass('public.country_entries') is not null),
    (21, 'db/breaking_news_countries.sql',            'breaking_news_countries tablosu',
         to_regclass('public.breaking_news_countries') is not null),
    (22, 'db/country_entry_events.sql',               'country_entry_events tablosu',
         to_regclass('public.country_entry_events') is not null),
    (23, 'db/library_letter_reads.sql',               'library_letter_reads tablosu',
         to_regclass('public.library_letter_reads') is not null),
    (24, 'db/seed/country_entries_seed.sql',               'country_entries içinde satır',
         pg_temp.rows_or_missing('public.country_entries') > 0),

    -- ── Ağustos 19–20: koltuklar ve hikâyeler ──
    (30, 'db/political_seats_v2_countries.sql',       'political_seats.country kolonu',
         pg_temp.has_col('political_seats', 'country')),
    (31, 'db/seed/political_seats_countries_seed.sql',     'ülke koltuğu satırları',
         pg_temp.rows_or_missing('public.political_seats', 'country is not null') > 0),
    (32, 'db/country_stories.sql',                    'country_stories tablosu',
         to_regclass('public.country_stories') is not null),
    (33, 'db/seed/country_stories_seed.sql',               'hikâyelerin girdileri (country_entries)',
         pg_temp.rows_or_missing('public.country_entries') > 5),

    -- ── Profil eklentileri, uygulama ayarları, mahalleler ──
    (1,  'db/avatar_hair.sql (+ v2)',                 'profiles.avatar_hair kolonu',
         pg_temp.has_col('profiles', 'avatar_hair')),
    (2,  'db/avatar_hat.sql / _accessory / _shirt',   'profiles.avatar_hat + avatar_shirt kolonları',
         pg_temp.has_col('profiles', 'avatar_hat') and pg_temp.has_col('profiles', 'avatar_shirt')),
    (3,  'db/profile_badges.sql',                     'profiles.cover_badges kolonu',
         pg_temp.has_col('profiles', 'cover_badges')),
    (4,  'db/onboarding.sql',                         'profiles.onboarded_at kolonu',
         pg_temp.has_col('profiles', 'onboarded_at')),
    (5,  'db/app_settings.sql',                       'app_settings tablosu',
         to_regclass('public.app_settings') is not null),
    (6,  'db/admin_notifications.sql (+ _reads)',     'admin_notifications + admin_notification_reads',
         to_regclass('public.admin_notifications') is not null
         and to_regclass('public.admin_notification_reads') is not null),
    (7,  'db/mahalles.sql',                           'mahalles tablosunda satır',
         pg_temp.rows_or_missing('public.mahalles') > 0),

    -- ── Etkinlikler, haberler, kütüphane ──
    (8,  'db/events.sql (+ event_rsvps)',             'events + event_rsvps',
         to_regclass('public.events') is not null and to_regclass('public.event_rsvps') is not null),
    (9,  'db/breaking_news.sql (+ sources/updates/series/archive)', 'breaking_news + breaking_news_updates',
         to_regclass('public.breaking_news') is not null
         and to_regclass('public.breaking_news_updates') is not null),
    (10, 'db/breaking_news_polls.sql',                'breaking_news_polls + poll_votes',
         to_regclass('public.breaking_news_polls') is not null
         and to_regclass('public.breaking_news_poll_votes') is not null),
    -- v2 çok seçenekli anketi getirir ve oyları kendi tablosuna taşır;
    -- v1'in tablosu yerinde kaldığı için ayrı satır olmak zorunda.
    (11, 'db/breaking_news_polls_v2.sql',             'breaking_news_poll_option_votes tablosu',
         to_regclass('public.breaking_news_poll_option_votes') is not null),
    (15, 'db/library_articles.sql (+ v2, v3, v6-v8)', 'library_articles.image_url kolonu',
         pg_temp.has_col('library_articles', 'image_url')),
    (16, 'db/library_categories_v4.sql',              'library_categories tablosu',
         to_regclass('public.library_categories') is not null),
    (17, 'db/library_shelves_v5.sql (+ v6)',          'library_shelves tablosu',
         to_regclass('public.library_shelves') is not null),
    (18, 'db/library_letters.sql (+ letter_reads)',   'library_letters tablosu',
         to_regclass('public.library_letters') is not null),

    -- ── Siyasetçiler, TBMM ──
    (25, 'db/politicians.sql',                        'politicians + political_seats',
         to_regclass('public.politicians') is not null
         and to_regclass('public.political_seats') is not null),
    (26, 'db/seed/istanbul_mayors_import.sql',        'ilçe koltuğu satırları',
         pg_temp.rows_or_missing('public.political_seats', 'neighborhood is not null') > 0),
    (27, 'db/tbmm_parties.sql (+ tbmm_seats)',        'tbmm_parties + tbmm_seats',
         to_regclass('public.tbmm_parties') is not null and to_regclass('public.tbmm_seats') is not null),
    (28, 'db/seed/tbmm_28_donem_import.sql',          'tbmm_seats içinde satır',
         pg_temp.rows_or_missing('public.tbmm_seats') > 0),

    -- ── Oyunlar ──
    (34, 'db/game_results.sql (+ v2_guesses)',        'game_results.guesses kolonu',
         pg_temp.has_col('game_results', 'guesses')),
    (35, 'db/sozcel_sozcul_assignments.sql',          'sozcel_sozcul_assignments tablosu',
         to_regclass('public.sozcel_sozcul_assignments') is not null),
    (36, 'db/sozcel_used_answers_v4_syllables.sql',   'sozcel_used_answers.syllables kolonu',
         pg_temp.has_col('sozcel_used_answers', 'syllables')),
    (37, 'db/tumcel_puzzles.sql (+ quote_suggestions)', 'tumcel_puzzles + tumcel_quote_suggestions',
         to_regclass('public.tumcel_puzzles') is not null
         and to_regclass('public.tumcel_quote_suggestions') is not null),
    (38, 'db/quotes.sql',                             'quotes tablosu',
         to_regclass('public.quotes') is not null),
    (39, 'db/sozcel_word_suggestions.sql (+ v2_standing_pool)',
         'sozcel_word_suggestions havuzu (for_night opsiyonel)',
         to_regclass('public.sozcel_word_suggestions') is not null
         and exists (select 1 from information_schema.columns
                     where table_schema = 'public'
                       and table_name = 'sozcel_word_suggestions'
                       and column_name = 'for_night'
                       and is_nullable = 'YES')),

    -- ── Ağustos 20–21: petek ve oyun soruları ──
    (40, 'db/hive_slots.sql (+ v2, v3)',              'hive_codes tablosu (eski, v5 ile emekli)',
         to_regclass('public.hive_codes') is not null),
    (41, 'db/hive_lattice_v4.sql',                    'hive_cells + hive_bonds + hive_map()',
         to_regclass('public.hive_cells') is not null
         and to_regclass('public.hive_bonds') is not null
         and pg_temp.has_fn('hive_map')),
    -- db/daily_questions.sql (the question between two games, and the
    -- lock that came with it) was run, then reversed: superseded by
    -- db/daily_questions_v2_drop.sql, which is what #47 below checks.
    (42, 'db/daily_questions_v2_drop.sql',            'daily_questions + question_answers + question_tally() kaldırıldı mı',
         to_regclass('public.daily_questions') is null
         and to_regclass('public.question_answers') is null
         and not pg_temp.has_fn('question_tally')),
    (43, 'db/hive_slot_codes_v5.sql',                 'hive_slot_offers + hive_claim_slot()',
         to_regclass('public.hive_slot_offers') is not null and pg_temp.has_fn('hive_claim_slot')),
    (44, 'db/onboarding_copy.sql',                    'onboarding_copy tablosunda satır',
         pg_temp.rows_or_missing('public.onboarding_copy') > 0),

    -- ── Eylül: eksik ilçeler ──
    (45, 'db/neighborhoods_v2_missing_districts.sql', 'neighborhoods tablosunda 40 satır (39 ilçe + istanbul_disi)',
         pg_temp.rows_or_missing('public.neighborhoods') >= 40),

    -- ── Eylül: baskı ──
    (46, 'db/baski_v1.sql',                           'events/neighborhood_polls edition kolonları + mektup adresi',
         pg_temp.has_col('events', 'edition_date')
         and pg_temp.has_col('events', 'title_en')
         and pg_temp.has_col('neighborhood_polls', 'edition_date')
         and pg_temp.has_col('library_letters', 'audience')
         and to_regclass('public.library_letter_neighborhoods') is not null
         and pg_temp.has_fn('events_current_edition')),
    (47, 'db/admin_game_transactions.sql', 'Atomik yönetici oyun kayıtları',
         to_regprocedure('public.admin_set_game_lineup(date,text[])') is not null
         and to_regprocedure('public.admin_pick_sozcel_suggestion(uuid,date,text,text,text[])') is not null),
    (48, 'db/events_kefil.sql',                       'events.kefil_id (etkinlik kefili)',
         pg_temp.has_col('events', 'kefil_id')),
    (49, 'db/hive_event_interest.sql + hive_event_rsvp.sql', 'peteğin etkinlik misafir listesi',
         to_regclass('public.event_interest') is not null
         and pg_temp.has_fn('hive_event_interest_status')
         and pg_temp.has_fn('hive_event_rsvp_status')),
    (50, 'db/events_v2_plans.sql',                    'üyelerin planları (events.audience / created_by)',
         pg_temp.has_col('events', 'audience')
         and pg_temp.has_col('events', 'created_by')
         and pg_temp.has_fn('event_readable')),
    (52, 'db/plan_reports_blocks.sql',                'plan şikayeti ve engelleme (content_reports / member_blocks)',
         to_regclass('public.content_reports') is not null
         and to_regclass('public.member_blocks') is not null
         and to_regprocedure('public.report_plan(uuid,boolean)') is not null
         and to_regprocedure('public.admin_remove_plan(uuid)') is not null),
    (53, 'db/plan_reports_blocks_v2_petek.sql',      'engelleme petekten de çıkarır (hive_break_for_block)',
         to_regprocedure('public.hive_break_for_block(uuid,uuid)') is not null
         and pg_temp.has_fn('hive_hidden_cells')),
    (54, 'db/events_v4_plan_reach.sql',              'planın erişimi: peteğim / peteğimin peteği / İstanbul (events.reach)',
         pg_temp.has_col('events', 'reach')
         and to_regprocedure('public.event_readable(text,uuid,text)') is not null
         and to_regprocedure('public.plan_reach_counts()') is not null),

    -- ── Kasım: yöneticinin renkleri ──
    (51, 'db/site_palette.sql',                       'site_palette tablosu (Renkler)',
         to_regclass('public.site_palette') is not null),

    -- ── Kasım: yöneticinin peteği ──
    (55, 'db/admin_hive.sql',                         'yönetici peteği okur/düzenler (admin_hive_*)',
         pg_temp.has_fn('admin_hive_cells')
         and to_regprocedure('public.admin_hive_unbond(uuid,uuid)') is not null),
    (56, 'db/admin_hive_v2_move.sql',                 'yönetici petekte üyeyi sürükleyip taşır (admin_hive_move)',
         to_regprocedure('public.admin_hive_move(uuid,integer,integer)') is not null),

    -- ── Kasım: bildirimler ──
    (57, 'db/push_notifications.sql',                 'iOS push: cihazlar, ayarlar, kuyruk, tetikleyiciler (push_*)',
         to_regclass('public.push_outbox') is not null
         and to_regclass('public.push_kinds') is not null
         and to_regprocedure('public.push_claim(integer)') is not null
         and to_regprocedure('public.admin_push_log(integer)') is not null),
    -- pg_cron yoksa cron.job'a dokunan bir sorgu bütün listeyi bozar; bu
    -- yüzden yalnızca uzantıya bakılır. İşler: select jobname from cron.job;
    (58, 'db/push_notifications_cron.sql',            'pg_cron kurulu (push-reminders, push-send işleri için)',
         to_regclass('cron.job') is not null),

    -- ── Kasım: ilk kez tanıtımlar ──
    (59, 'db/onboarding_v2_intros.sql',               'profiles.intro_seen kolonu (ilk kez tanıtım kartları)',
         pg_temp.has_col('profiles', 'intro_seen')),

    -- ── Aralık: Güncel'in haber bankası ──
    (60, 'db/guncel_bank.sql',                        'guncel_bank tablosu + admin_guncel_bank() (haber bankası)',
         to_regclass('public.guncel_bank') is not null
         and to_regprocedure('public.admin_guncel_bank()') is not null),

    -- ── Aralık: bütün peteklerin tarihli kopyaları ──
    (61, 'db/hive_snapshots.sql',                     'hive_snapshots tabloları + silmeden önce kopya alan tetikleyici',
         to_regclass('public.hive_snapshot_cells') is not null
         and exists (select 1 from pg_trigger where tgname = 'hive_snapshot_before_delete')),

    -- ── Aralık: beşinci oyun, İkilem ──
    (62, 'db/ikilem.sql',                             'İkilem: sorular, günler, oylar (ikilem_*) + oyun listesinde ikilem',
         to_regclass('public.ikilem_votes') is not null
         and to_regprocedure('public.ikilem_vote(date,integer,integer)') is not null
         and to_regprocedure('public.admin_ikilem_save(date,text,text,jsonb)') is not null),

    -- ── Aralık: avatar dolabı ──
    (63, 'db/avatar_wardrobe.sql',                    'yeni saç, aksesuar ve kıyafetler (profiles_avatar_hair_check)',
         exists (select 1 from pg_constraint
                  where conname = 'profiles_avatar_hair_check'
                    and pg_get_constraintdef(oid) like '%braids%')),

    -- ── Ocak: petek her ayın birinde kendiliğinden sıfırlanır ──
    (64, 'db/hive_month_reset.sql',                   'hive_month_reset() (aylık sıfırlama) + hive_last_month()',
         to_regclass('public.hive_month_resets') is not null
         and to_regprocedure('public.hive_month_reset(timestamptz)') is not null
         and to_regprocedure('public.hive_last_month()') is not null),

    -- ── Ocak: yönetici bütün kolonileri, üye etkinliklerini ve notlarını görür ──
    (65, 'db/admin_watch.sql',                        'admin_watch_members/plans/notes() + admin_colony_history()',
         to_regprocedure('public.admin_watch_members()') is not null
         and to_regprocedure('public.admin_watch_plans(integer)') is not null
         and to_regprocedure('public.admin_watch_notes(integer)') is not null
         and to_regprocedure('public.admin_colony_history()') is not null)
)
select
  case when var then '✓ VAR' else '✗ EKSİK' end as durum,
  dosya,
  aranan
from checks
order by var, sira;

