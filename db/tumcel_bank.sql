-- =====================================================================
-- tumcel_bank -- the Tümcel sentence bank, and when each was last used.
-- Run in the Supabase SQL Editor. Idempotent.
--
-- One row per sentence, already cut into its four fragments, so a puzzle
-- is made by picking four. Admin-only, reads included: these are future
-- answers.
--
-- "Last used" is never typed in or stored here. It is read off
-- tumcel_puzzles itself (admin_tumcel_bank() below), so it cannot
-- disagree with what was really played: delete a puzzle and its four
-- sentences are free again.
--
-- A trigger on tumcel_puzzles files every sentence a puzzle carries into
-- the bank and stamps its bank_id onto the quote, so sentences typed by
-- hand (or offered by a member) are counted too.
-- =====================================================================

-- One spelling of a sentence: Turkish lowercase, letters and digits only,
-- so punctuation or a capital never makes a second row.
create or replace function public.tumcel_norm(t text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(
    lower(translate(coalesce(t, ''), 'IİĞÜŞÖÇÂÎÛâîû', 'ıiğüşöçaiuaiu')),
    '[^a-z0-9ığüşöç]', '', 'g')
$$;

create table if not exists public.tumcel_bank (
  id         uuid        primary key default gen_random_uuid(),
  body       text        not null check (char_length(btrim(body)) > 0),
  source     text        not null check (char_length(btrim(source)) > 0),
  category   text        not null check (category in ('cat1', 'cat2', 'cat3', 'cat4')),
  fragments  text[]      not null check (cardinality(fragments) = 4 and array_position(fragments, null) is null),
  note       text,                     -- for the desk only, never shown in the game
  tumcul_id  uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists tumcel_bank_norm_key
  on public.tumcel_bank (public.tumcel_norm(body));

alter table public.tumcel_bank enable row level security;

drop policy if exists "tumcel_bank admin only" on public.tumcel_bank;
create policy "tumcel_bank admin only" on public.tumcel_bank
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ── Every saved puzzle files its sentences ──
create or replace function public.tumcel_puzzle_to_bank()
returns trigger language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  q     jsonb;
  frags text[];
  txt   text;
  bid   uuid;
  out_q jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(new.quotes) is distinct from 'array' then return new; end if;

  for q in select e from jsonb_array_elements(new.quotes) with ordinality x(e, n) order by n loop
    bid := null;
    if jsonb_typeof(q -> 'fragments') = 'array' then
      select array_agg(f order by n) into frags
        from jsonb_array_elements_text(q -> 'fragments') with ordinality y(f, n);
      txt := coalesce(nullif(btrim(q ->> 'full_quote'), ''), array_to_string(frags, ' '));

      if tumcel_norm(txt) <> '' then
        select id into bid from tumcel_bank where tumcel_norm(body) = tumcel_norm(txt);
        if bid is null and cardinality(frags) = 4 and array_position(frags, null) is null then
          insert into tumcel_bank (body, source, category, fragments, tumcul_id)
          values (
            txt,
            coalesce(nullif(btrim(q ->> 'source'), ''), '—'),
            case when q ->> 'color' in ('cat1', 'cat2', 'cat3', 'cat4') then q ->> 'color' else 'cat3' end,
            frags,
            (select p.id from profiles p where p.id::text = q ->> 'tumcul_id'))
          returning id into bid;
        end if;
      end if;
    end if;
    q := q - 'bank_id';
    if bid is not null then q := q || jsonb_build_object('bank_id', bid); end if;
    out_q := out_q || jsonb_build_array(q);
  end loop;

  new.quotes := out_q;
  return new;
end $$;

drop trigger if exists tumcel_puzzle_to_bank on public.tumcel_puzzles;
create trigger tumcel_puzzle_to_bank
  before insert or update of quotes on public.tumcel_puzzles
  for each row execute function public.tumcel_puzzle_to_bank();

-- ── The bank with its history ──
-- used_on: every date it stands in a puzzle, newest first, future ones
-- included (a sentence already set for tomorrow is not a free one).
create or replace function public.admin_tumcel_bank()
returns table (id uuid, body text, source text, category text, fragments text[],
               note text, tumcul_id uuid, used_on date[])
language sql stable security invoker set search_path = public, pg_temp as $$
  select b.id, b.body, b.source, b.category, b.fragments, b.note, b.tumcul_id,
         coalesce(u.days, '{}')
  from tumcel_bank b
  left join (
    select e ->> 'bank_id' as bank_id,
           array_agg(distinct p.puzzle_date order by p.puzzle_date desc) as days
    from tumcel_puzzles p
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(p.quotes) = 'array' then p.quotes else '[]'::jsonb end) e
    where e ->> 'bank_id' is not null
    group by 1
  ) u on u.bank_id = b.id::text
  order by u.days[1] asc nulls first, b.created_at, b.body
$$;
revoke all on function public.admin_tumcel_bank() from public, anon;
grant execute on function public.admin_tumcel_bank() to authenticated;

-- File everything already played (the trigger does the work).
update public.tumcel_puzzles set quotes = quotes;

-- ── The starting set ──
-- A note marks wording that should be read against a printed copy before
-- it is played. A sentence already filed above is skipped.
insert into public.tumcel_bank (category, body, source, fragments, note) values
  -- Sözlü
  ('cat1', 'Sevgi neydi? Sevgi iyilikti, dostluktu, sevgi emekti.', 'Selvi Boylum Al Yazmalım, 1977', array['sevgi neydi','sevgi iyilikti','dostluktu','sevgi emekti'], 'Replik kaynaklarda farklı sözcük sırasıyla geçiyor; filmden kontrol et.'),
  ('cat1', 'Dün dündür, bugün bugündür.', 'Süleyman Demirel', array['dün','dündür','bugün','bugündür'], null),
  ('cat1', 'Benzin vardı da biz mi içtik?', 'Süleyman Demirel', array['benzin','vardı da','biz mi','içtik'], 'Kaynaklarda "petrol vardı da ben mi içtim" biçimi de var.'),
  ('cat1', 'Ordular, ilk hedefiniz Akdeniz''dir, ileri!', 'Mustafa Kemal Atatürk, 1922', array['ordular','ilk hedefiniz','Akdeniz''dir','ileri'], 'Metni kontrol et.'),
  ('cat1', 'Benim naçiz vücudum elbet bir gün toprak olacaktır, ancak Türkiye Cumhuriyeti ilelebet payidar kalacaktır.', 'Mustafa Kemal Atatürk, 1926', array['benim naçiz vücudum','elbet bir gün toprak olacaktır','ancak Türkiye Cumhuriyeti','ilelebet payidar kalacaktır'], 'Sözcük sırası kaynaklarda değişiyor; kontrol et.'),
  -- Ezgi
  ('cat2', 'Gelin tanış olalım, işi kolay kılalım, sevelim sevilelim, dünya kimseye kalmaz.', 'Yunus Emre', array['gelin tanış olalım','işi kolay kılalım','sevelim sevilelim','dünya kimseye kalmaz'], null),
  ('cat2', 'Üsküdar''a gider iken aldı da bir yağmur, kâtibimin setresi uzun, eteği çamur.', 'Kâtibim — İstanbul türküsü', array['Üsküdar''a gider iken','aldı da bir yağmur','kâtibimin setresi uzun','eteği çamur'], 'Metni kontrol et.'),
  ('cat2', 'Kadifeden kesesi, kahveden gelir sesi, oturmuş kumar oynar, ciğerimin köşesi.', 'Kadifeden Kesesi — anonim', array['kadifeden kesesi','kahveden gelir sesi','oturmuş kumar oynar','ciğerimin köşesi'], 'Metni kontrol et.'),
  ('cat2', 'Çanakkale içinde Aynalı Çarşı, ana ben gidiyom düşmana karşı.', 'Çanakkale Türküsü', array['Çanakkale içinde','Aynalı Çarşı','ana ben gidiyom','düşmana karşı'], 'Metni kontrol et.'),
  ('cat2', 'Dışarda deli dalgalar gelip duvarları yalar, seni bu sesler oyalar, aldırma gönül aldırma.', 'Sabahattin Ali — Hapishane Şarkısı V, 1933', array['dışarda deli dalgalar','gelip duvarları yalar','seni bu sesler oyalar','aldırma gönül aldırma'], 'Metni kontrol et.'),
  ('cat2', 'Uzun ince bir yoldayım, gidiyorum gündüz gece.', 'Âşık Veysel', array['uzun ince','bir yoldayım','gidiyorum','gündüz gece'], 'Metni kontrol et.'),
  -- Yazılı
  ('cat3', 'Sevmek, bir insanı sevmekle başlar her şey.', 'Sait Faik Abasıyanık — Alemdağ''da Var Bir Yılan, 1954', array['sevmek','bir insanı','sevmekle başlar','her şey'], null),
  ('cat3', 'Dünyanın en basit, en zavallı, hatta en ahmak adamı bile, insanı hayretten hayrete düşürecek ne müthiş ve karışık bir ruha maliktir!', 'Sabahattin Ali — Kürk Mantolu Madonna, 1943', array['dünyanın en basit, en zavallı','hatta en ahmak adamı bile','insanı hayretten hayrete düşürecek','ne müthiş ve karışık bir ruha maliktir'], 'Son yarısını kitaptan kontrol et.'),
  ('cat3', 'Ağlarım, ağlatamam; hissederim, söyleyemem; dili yok kalbimin, ondan ne kadar bîzârım!', 'Mehmet Akif Ersoy — Safahat', array['ağlarım, ağlatamam','hissederim, söyleyemem','dili yok kalbimin','ondan ne kadar bîzârım'], null),
  ('cat3', 'Ağır ağır çıkacaksın bu merdivenlerden, eteklerinde güneş rengi bir yığın yaprak.', 'Ahmet Haşim — Merdiven', array['ağır ağır çıkacaksın','bu merdivenlerden','eteklerinde güneş rengi','bir yığın yaprak'], 'Metni kontrol et.'),
  ('cat3', 'İstanbul''u dinliyorum, gözlerim kapalı; önce hafiften bir rüzgâr esiyor.', 'Orhan Veli — İstanbul''u Dinliyorum, 1947', array['İstanbul''u dinliyorum','gözlerim kapalı','önce hafiften','bir rüzgâr esiyor'], 'Metni kontrol et.'),
  ('cat3', 'Beni bu güzel havalar mahvetti, böyle havada istifa ettim evkaftaki memuriyetimden.', 'Orhan Veli — Güzel Havalar', array['beni bu güzel havalar','mahvetti','böyle havada istifa ettim','evkaftaki memuriyetimden'], null),
  ('cat3', 'Korkma, sönmez bu şafaklarda yüzen al sancak.', 'Mehmet Akif Ersoy — İstiklal Marşı, 1921', array['korkma','sönmez bu şafaklarda','yüzen','al sancak'], null),
  -- Halk Ağzı
  ('cat4', 'Gülü seven dikenine katlanır.', 'Atasözü', array['gülü','seven','dikenine','katlanır'], null),
  ('cat4', 'Mart kapıdan baktırır, kazma kürek yaktırır.', 'Atasözü', array['mart','kapıdan baktırır','kazma kürek','yaktırır'], null),
  ('cat4', 'Bir fincan kahvenin kırk yıl hatırı vardır.', 'Atasözü', array['bir fincan','kahvenin','kırk yıl','hatırı vardır'], null),
  ('cat4', 'İğneyi kendine, çuvaldızı başkasına batır.', 'Atasözü', array['iğneyi','kendine','çuvaldızı','başkasına batır'], null),
  ('cat4', 'Bakarsan bağ olur, bakmazsan dağ olur.', 'Atasözü', array['bakarsan','bağ olur','bakmazsan','dağ olur'], null),
  ('cat4', 'Tatlı dil yılanı deliğinden çıkarır.', 'Atasözü', array['tatlı dil','yılanı','deliğinden','çıkarır'], null),
  ('cat4', 'Sakla samanı, gelir zamanı.', 'Atasözü', array['sakla','samanı','gelir','zamanı'], null),
  ('cat4', 'Görünen köy kılavuz istemez.', 'Atasözü', array['görünen','köy','kılavuz','istemez'], null),
  ('cat4', 'Damlaya damlaya göl olur.', 'Atasözü', array['damlaya','damlaya','göl','olur'], null),
  ('cat4', 'Gülme komşuna, gelir başına.', 'Atasözü', array['gülme','komşuna','gelir','başına'], null),
  ('cat4', 'Bin bilsen de bir bilene danış.', 'Atasözü', array['bin','bilsen de','bir bilene','danış'], null),
  ('cat4', 'Parayı veren düdüğü çalar.', 'Nasreddin Hoca', array['parayı','veren','düdüğü','çalar'], null)
on conflict do nothing;

notify pgrst, 'reload schema';

-- Verify:
--   select category, count(*) from public.tumcel_bank group by 1 order by 1;
