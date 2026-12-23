# App Store photos

- `iphone/`: iPhone 6.9" (1290 × 2796), nine photos. App Store Connect scales them down for smaller phones.
- `ipad/`: iPad 13" (2064 × 2752), seven photos. Needed because the app ships for both devices.
- `_overview-*.png`: each set side by side.

Drag each folder's files into App Store Connect in the order of their numbers (it takes ten at most).

## Making them again

The screens are the real app, running on an invented city (`kaynak/veri.cjs`): made-up members,
evenings, notes and results. Nothing reads or writes the live database. The colours published
from admin.html's Renkler are a copy in `kaynak/palet.json` (23 December 2026); take a fresh one first:

```bash
curl "https://fgxispjoiynnoqitwpks.supabase.co/rest/v1/site_palette?select=id,overrides" \
  -H "apikey: <the public key in router.js>" -o appstore-screenshots/kaynak/palet.json
```

Needs Node with Playwright and its Chromium.

```bash
cd appstore-screenshots/kaynak
curl -L -o /tmp/supabase.js https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js
export SUPABASE_JS=/tmp/supabase.js GUN=2026-12-23      # the day the photos are taken on
node cek.cjs iphone /tmp/ekran/iphone                   # the app's own screens
node cek.cjs ipad /tmp/ekran/ipad harita bulusma not guncel sozcel profil gece
node afis.cjs /tmp/ekran ..                             # the photos, with their words
```

- `ekranlar.cjs`: what each screen shows and how the app is walked there.
- `afis.cjs`: the words, colours and order of the photos.
