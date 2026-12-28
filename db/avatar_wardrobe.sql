-- Avatar dolabı: 9 yeni saç, 5 yeni aksesuar, 6 yeni kıyafet.
--
-- Her kolonun check kısıtı izin verilen değerleri tek tek sayar; bu dosya
-- çalışmadan seçilen yeni bir parça kaydedilmez. Çizimler avatar.js'te,
-- seçenekler profile-card.js'te. Tekrar çalıştırmak zararsızdır.
--
-- Kısıtlar silinip yeniden kurulur: adları veritabanından okunur, çünkü ilk
-- dosyalar onları isimsiz oluşturmuştu.

begin;

do $$
declare
  c record;
begin
  for c in
    select distinct con.conname
      from pg_constraint con
      join pg_attribute att on att.attrelid = con.conrelid and att.attnum = any (con.conkey)
     where con.conrelid = 'public.profiles'::regclass
       and con.contype = 'c'
       and att.attname in ('avatar_hair', 'avatar_accessory', 'avatar_shirt')
  loop
    execute format('alter table public.profiles drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.profiles
  add constraint profiles_avatar_hair_check check (avatar_hair in
    ('buzz', 'short', 'side', 'curly', 'afro', 'long', 'bob', 'bangs', 'curly-long', 'ponytail', 'bun', 'braids', 'headscarf')),
  add constraint profiles_avatar_accessory_check check (avatar_accessory in
    ('glasses', 'round', 'sunglasses', 'headphones', 'earrings', 'scarf')),
  add constraint profiles_avatar_shirt_check check (avatar_shirt in
    ('white', 'black', 'striped', 'collar', 'turtleneck', 'hoodie', 'jacket', 'dungarees'));

commit;
