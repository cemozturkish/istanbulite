# CLAUDE.md — ISTANBULITE Codebase Guide

This file provides context for AI assistants working in this repository.

---

## Project Overview

**Istanbulite** (istanbulite.net) is a private, referral-gated community platform for people that live in Istanbul. Accounts are created either by the admin directly or via referral self-signup, where a prospective user must enter the unique kefil code of an existing member while signing up. Each account is tied to a specific Istanbul neighborhood (current residence), and also records the user's birth neighborhood — both customize their experience across the site. The platform lets members connect with each other but not directly DM, because this app essentially tries to reduce users' screen time and not increase it. The news, discussions, and events posted up on this website are supposed to remind the users that there is a life outside that they have to go get it, it's not supposed to create a life inside the internet. This is why users can not DM each other, but can see each others' profiles and acknowledge such people with such opinions exist. Users can maintain customizable profile pages and engage with neighborhood-specific content including news and discussion. While the site includes news and political content, it is not a newspaper — it is fundamentally a social/community platform. However, it draws from newspaper aesthetic.

**Live site:** https://istanbulite.net
**Hosting:** GitHub Pages with custom domain (CNAME)
**Backend:** Supabase (auth + PostgreSQL database)
**iOS app:** Capacitor wrapper around the same static site (`ios/`, `capacitor.config.json`) — see README.md

---

## Launch state — what is parked right now

For the first launch the app is about four things: **signing up, filling the petek, the daily
games, and RSVPing to evenings.** Several things the rest of this file describes are switched off
for it. Each is parked the house way: one flag or one pair of values, with everything it gates
still written, so turning it back on is a one-line change. Read the sections below with this list
in mind.

| What | Switch | What "off" means |
|---|---|---|
| **Content follows the sun** | `CONTENT_FOLLOWS_SUN = false` in `ist-date.js` | `kutuphaneDay()`, `kahvehaneDay()`, `gameNight()`/`gameNightSeed()` are all the İstanbul **calendar day**; every game, evening and caption turns over at **midnight**. `nextGameNight()`/`nextSunrise()` return the next midnight (so every "new word in…" countdown counts to it), and `nextEdition()` returns one `'gunluk'` edition with `side: 'both'` at midnight. **The palette still follows the sun** — `palette.js` reads `isDaytime()` directly and never this flag. The edition notice ("Güneş bugün… doğdu") does not show. |
| **The news and the Anket** | `NEWS_ENABLED = false` in `project.html` | The Haberler and Anket actors are left out of `CAST` (absent, not idle). The strip stops at the middle lane (`LANE_MIN`), the bar's KÜTÜPHANE word is hidden (`#fb-nav.fb-news-parked`), the day meter stops counting them. In `admin.html` their sections are parked with the rest (`ADMIN_PARKED`, below): no formes, no board columns; the sections still open and work from the park. |
| **The bars' hexagon shoulders** | `--navbar-top-keep: 100%` and `--navbar-arc: 0px` in `frames.css` | Both bars are plain straight bands. The polygons are unchanged; the shoulder is `34%` / `12px`. Every "clear the raised corners" allowance goes to zero with `--navbar-arc`. |
| **The sun meter** | *(removed, not parked)* | The ring chain under the top bar (`skyChartHTML`, `startSky`, `.ist-sky`) and its tour beat are deleted. The sections describing it are history. |
| **The three-lane strip** | `HOME_SCREEN = true` in `project.html` | The app is ONE screen — see "The home screen" under project.html. The Kahvehane columns are left out of `CAST`, `LANE_MAX` caps the strip at the middle (with `LANE_MIN`, nothing to walk to either side), the wash over the map is off, the book's own drag bails (`onDown`), and both bottom-bar words are hidden (`#fb-nav.fb-home-nav`). |
| **The petek's day glyph** | `HIVE_DAY_GLYPH = false` in `profile-card.js` | A neighbour's caption is their district, not the two-screen glyph, and nothing asks `hive_member_status`. |
| **Friends' districts lit** | `FRIEND_DISTRICTS_LIT = false` in `project.html` | OFF. The petek neighbours' districts are no longer tinted on the map at rest (the reader's own district still is, darker gray); on the vector map and the PNG alike. The member named on the bar still darkens their district, and the open evening's is still red. |
| **The layered home** | `HOME_LAYERS = true` in `project.html` | ON (phones only). The home screen is three stops on one vertical axis -- the map, the petek, the games -- drawn on the vector map. See "The layered home" under "The home screen". Off, a phone is the one screen described there, on the PNG and its tracing, exactly as a desktop still is. |
| **The kefil gate** | `KEFIL_REQUIRED = false` in `index.html` + the `kefil_default_admin` trigger (`db/kefil_parked.sql`) | Kayıt Ol opens the sign-up form directly, no code is sent, and a BEFORE INSERT trigger on `auth.users` fills in the admin's own `referral_code` so `handle_new_user` makes the admin every new member's kefil. The kefil form and `verify_kefil_code` are untouched. |
| **The admin's sections** | `ADMIN_PARKED` in `admin.html` | Haber, Olay, Anket, Mektup, Raflar, Ülkeler, Alıntılar, Kahve Endeksi, Kişiler, Koltuklar, TBMM and Balon (the old login mascot bubble, `admin_notifications`) are folded into the "Parktakiler" list at the foot of the rail (`railPark`); their formes leave the press bar and their columns leave the baskı board. The desk opens on Genel bakış (`ADMIN_DEFAULT_TAB`). Every parked section still opens and works. |

**Morning and evening editions are retired, not parked.** There is one paper a day: it goes out
whole at the midnight its İstanbul day begins and stands for 24 hours. The admin desk no longer
knows any other model (`deskToday` / `deskNextPaper` in admin.html, never `IstDate.nextEdition()`).
The database keeps everything the two-edition model wrote (`edition_half` and friends stay, and the
desk still writes `'gun'` into it for a cached old reader). `CONTENT_FOLLOWS_SUN` stays `false` in
`ist-date.js`; the sun decides the **colours** (gündüz / gece) and nothing else.

**The results: last week and last month** (`IstEditionNotice.showWeek` / `showMonth`,
edition-notice.js + .css) play the first time a member opens the app in a new İstanbul week (Monday
00:00, `IstScoreboard.weekCutoff()`) or a new month. Scenes, one press apart: the **districts**, the
**players**, then each game's best and a dashed **Sen** box saying where the reader finished.
**Everybody rises into their place** (`climb`): the ladder stands empty, each one comes up from under
the screen, is held large in the middle while the points count up, and drops into their own row — the
reader (or their district) first if they are below the top five, then fifth to first, and the headline
becomes "Geçen haftayı <ilçe> kazandı." / "Aralık ayını … kazandı." only once the first has landed. A
press while they climb runs the rest in within a second, never a jump (`hurry`, **Atla**), the next moves on; Escape leaves; reduced motion
seats them at once. The numbers are the board's own (`IstScoreboard.totals` over the period's days,
asked one game at a time so each game's best can be named; a district is the sum of its members, as
instagram.html adds them; ties share a rank). Kept per browser (`istanbulite_week_seen`,
`istanbulite_month_seen`) and **owed for the whole of its week or month**: whichever day the member first
comes in, launch or return from the background (`wireNoticeReturn` / `homeIdle` in project.html; only onto
a home screen with nothing open). A failed fetch is not marked. Both due at once: the month now, the week
the next time. **The month opens on the reset** (`openingOf`, `OPEN_COPY`): the colony the member stood on
as last month ended (`hive_last_month()`, off the reset's own copy) empties from the outside in until only
they are left (`runColony`), then "Petekler sıfırlandı" and what it means; in January "Mutlu yıllar! 2027 başladı." over it. One
scene, only its button moves on. It stands even when nobody
played. From `FIRST_RESET` (1 January 2027); a member who joined after the month began is marked quietly
(`joinedSince`). Never on an account's first launch, and never stacked with the
edition notice (`showNotices` in project.html), which reuses the same root and gets its two lines back
on dismissal. `project.html?sonuclar=hafta` / `=ay` plays one any time and records nothing; `=yil` shows
the month as the coming 1 January will.
**The petek clears itself** at 00:00 İstanbul on the first (`db/hive_month_reset.sql`, pg_cron, once per
month, a copy first). Until that file has been run it is done by hand.

**A member's record** is the red band under the head of both profile sheets (your own and anybody
else's, see "The line"): **Toplam Puan** — every point they have ever scored — and **Hafta Birinciliği** —
how many finished weeks they topped the city's board. Both come from `IstScoreboard.history(sb)`
(scoreboard.js), which reads every `game_results` row once, buckets it by İstanbul week (Monday) and
scores each week with the board's own rule (`scoreRows`: same ladders, first-solver bonuses and Sözcü
credit), so the numbers always agree with the weekly board and the week notice. The current week
counts toward the total but not toward wins; a tie at the top is a shared first. **The record starts on
Monday 16 November 2026** (`HISTORY_START`), the first week the board went out on Instagram; nothing
played before it counts.
**The admin's points count, but the admin is never "the week's player"** (`OFF_PLAYERS_EMAILS` /
`offPlayers` in scoreboard.js): their games score on the weekly board, their profile record and
their district's total like anybody's; they are only left out of the list of named players on the
Instagram scoreboard post and of the week notice's "Haftanın oyuncusu". Cached five minutes
per session (`HISTORY_TTL`). A page that does not load scoreboard.js prints no record block.

**Members' own plans** ("I'll be here, this day, this time") are built and gated on the database,
not on a flag: until `db/events_v2_plans.sql` has been run, the plan fetch answers an error, the
"+ BİR YERE GİDİYORUM" button stays hidden and the home screen is exactly what it was without them.
See "Plans" under "The home screen". A plan is the site's one piece of member-written content another member reads, so it
is reportable: **Şikayet et / Engelle** stand at the foot of the member's PROFILE sheet
(`mountMemberFlag` in profile-card.js, `report_member` / `unblock_member` in
`db/member_reports.sql`; they used to stand under the plan on the map's card), App Store
Guideline 1.2: a report copies each of their plans the reporter can read (or, with none up, a
row about the member) into `content_reports` for the admin, the same way `report_plan` copies the plan into `content_reports` for the admin (admin.html → Üyeler →
Şikayetler, `admin_remove_plan`), and a block files a report too and is symmetric through
`event_readable()` — neither member sees the other's plans. A block also breaks their bond
regardless of the week's lock and hides each from the other's `hive_map()`
(`db/plan_reports_blocks_v2_petek.sql`); where a hidden member still stands on the shared grid
(through somebody else's bond) the petek draws a dark, unpressable hexagon from
`hive_hidden_cells()`. Nobody else's petek changes. The rules they enforce are the
"Topluluk Kuralları" section of `gizlilik.html`, agreed to at signup.
**How far a plan travels is its creator's choice, per plan**: a three-stop slider in the form —
**Peteğim · Peteğimin peteği · Koloni** (`'istanbul'` in the database) — counted in rings of the petek's grid, where Koloni
is everybody standing on the creator's petek, never every member
(`db/events_v4_plan_reach.sql` + `db/petek_no_bonds.sql`, see "How far a plan travels" under
"Plans").

**There are no bonds, only the petek** (`db/petek_no_bonds.sql`). Who is near whom is where they
stand on the grid and nothing else: the members touching you are your petek, two rings out is your
petek's petek, the whole map is İstanbul. `hive_reaches` counts axial grid distance on the same map
(blocks still win), `plan_reach_counts` counts the same rings, and `hive_bonds` survives only as a
table kept EQUAL to grid adjacency (minus blocked pairs) by a deferred trigger on `hive_cells`
(`hive_sync_bonds`), so every `bonded` the database and the client still read means "side by
side". Where this file below says "attached", "bond" or "hand to hand", read "standing next to each
other on the petek". Gated the same way:
until that file has been run there is no slider and every plan reaches one bond, as before.

---

## Vision & Product Philosophy

This section is the source of truth for **why** the app is shaped the way it is. When a product,
layout, or feature decision is ambiguous, resolve it in favor of these principles.

### The mall-stairway principle

Whatever a user opens the app for — the games, the news, the political content, or just checking
the cheapest coffee in their neighborhood — the layout must route them **through** the rest of the
city on the way, the way a mall deliberately places its stairways so you physically walk past the
shops to go up, down, or out. Users can absolutely come just for the games; but the app is designed
so that on the way there they *see* at least some of everything else. Never build a shortcut that
lets a user reach their one destination without passing through anything. The three-page swipe
carousel **is** this stairway: you enter in the middle, and every destination requires traversal.

### Always in the middle (Avrupa ↔ Anadolu)

Istanbul's essence is being permanently *in between* — Europe on one side, Asia on the other, its
people crossing left and right and back again every single day, belonging to both and reducible to
neither. The app's architecture mirrors this. The user always enters on the **middle page** and
swipes left/right from there — and no matter which way they go, they should feel like they are
still in the middle. Not this, not that: **both**.

**In the app as shipped the middle screen is the APP MAP** — the shape of the whole thing, with
the reader's own hexagon in the centre of it — and the **petek** is one press of the İstanbulite
logo away from wherever they are standing. The principle is unchanged and if anything more
literal: the middle is not a destination, it is the place every destination is chosen from, and
the reader is drawn standing in the middle of it. See "The petek is behind the logo, and the app
map is the middle lane" under `project.html`. The rest of this section describes the three
carousel pages, which are the parts bin (see the router's own section).

The three pages, and what each direction *means*:

- **Middle — `anahane.html` (Hane, "home"):** the self and the people, and nothing else. The
  page **is the PETEK** — the shared honeycomb, drawn from where you are standing in it — with the
  **events** beside it and the user's own profile and avatar reached from the bar. "No matter where
  you are in Istanbul, Istanbul is your home first." Personal customization (avatar creation,
  profile) belongs to the middle — it is the user's anchor point. The map is not here: the city as
  a drawing is one swipe away on Kahvehane, where a district is a thing you actually choose. What
  is here is who you are standing next to and where you can go and meet them; the news is on the
  national side.
- **One direction — `kahvehane.html` (zoom IN, the local):** deeper into the neighborhood. The
  district/mahalle-level map, the **coffee price index** and local economy, the daily games, the
  scoreboards (who got what score), and the **events**. This is the *interactive* side of the app
  — where you engage with other Istanbulites, and an event is the one thing on the site that ends
  with you outside, standing next to one. The neighborhood comments used to live here too; they
  are parked while the events hold that column (`COMMENTS_ENABLED` in kahvehane.html).
- **Other direction — `kutuphane.html` (zoom OUT, Turkey):** the national layer. The Turkey map,
  **all of the news** (İstanbul, Türkiye, the districts and Dünya in one feed, down the left),
  articles, letters, politicians, TBMM. Deliberately **less interactive** than the local side:
  this page is for reading and observing, not for peer-to-peer interaction at a national level.
  Istanbulite is not a place to argue about Turkey with strangers.

### The map tells stories, not entries

The world map on Kütüphane is not a set of country articles. **A country is not a subject** —
what happens is never contained by one border, and a page that pretends otherwise has to keep
retelling the same events from each side. So the map is grouped into **stories**, and touching
any country in one lights every country in it and opens the story they share: Ukrayna lights
Rusya, Filistin lights Lübnan and Suriye and İran, Ermenistan lights Azerbaycan, Yunanistan
lights Kıbrıs, Ankara lights Türkiye. The reader learns the shape of a thing by seeing which
places light up together — that is the map doing work no paragraph does.

The rule this comes from, and the one to resolve future map questions with: **we show people
stories, not an information dump about every country.** A page here earns its place by being
about something that is *happening* — with a beginning, a chain of moments, and a place it
currently stands. Not a profile, not a fact sheet, not an encyclopaedia entry with a population
figure at the top. If a country has no story, it opens and says so; that is a better page than a
manufactured one. And a story is finite: it ends where the reader has enough to go and talk to
someone about it, which is the whole point of the app being on the other side of the swipe.

The zoom levels tell one story: mahalle → Istanbul → Türkiye, with the user standing in the middle.

### Sunrise renews Kütüphane, sunset renews Kahvehane

> **Retired** (`CONTENT_FOLLOWS_SUN = false` in `ist-date.js`, see "Launch state"): it was decided
> that within 24 hours the paper is the same — all content turns over at midnight, and only the
> colours follow the sun. The admin desk has dropped the sun model entirely. What follows is kept
> as the history of the design; do not rebuild morning/evening editions.

The two sides of the app do not share a day. **Kütüphane is the reading side, and its paper comes
out with the light**: the news and the city's own question (Anket) are renewed at sunrise and stand
until the next one. **Kahvehane is the doing side, and its paper comes out as the lamps go on**: the
evenings and the night's games are renewed at sunset and stand until the next one. You read the
paper over breakfast next to the word you were playing at midnight; you go out in the evening
knowing what this morning's paper said.

So the reader is always half way through both, and **nothing ever renews the whole app at once** —
the sun turns one side's page at a time. That is "always in the middle" said with the sun: there is
no instant at which the whole city resets under the reader, and there is always one side of the
app that is fresh and one that is still being lived.

Each side's day is named for the day it BEGAN on (`IstDate.kutuphaneDay()` /
`IstDate.kahvehaneDay()`): a Kütüphane day named D runs sunrise D → sunrise D+1, a Kahvehane day
named D runs sunset D → sunset D+1. Between a sunrise and the sunset after it the two differ by one
— Kütüphane is today's, Kahvehane is still last night's. Anything that belongs to one side is keyed
to that side's day and to nothing else — never the calendar date, and never a second half of the
same day. The first launch after each edge says which side just turned
(`edition-notice.js`: "Güneş bugün İstanbul'da 06:58'de doğdu. Kütüphane yenilendi.").

### No DMs — ever

Users can never directly message each other. This is a permanent, foundational decision, not a
missing feature. Istanbulite does not care what its users say to each other in private — and that
is where its power comes from. It does not need to track your conversations, interpret your data,
or use it against your future endeavors. Istanbulite does not feel the need to control you; it is
confident enough to just be a safe space from what is out there. Users can see each other's
profiles and acknowledge that such people with such opinions exist — that is enough.

### Anti-screen-time: remind, don't retain

The app's job is to remind users that **life is outside and they have to go get it** — not to
build a life inside the internet. Every feature should push attention outward. The formula has
three points: **people → their ideas → our opinions on those ideas.** The app reminds you that
these people exist, they are doing these things, here is what they think — now go outside and
meet them. Engagement-maximizing patterns (infinite scroll, notification pressure, streak guilt)
are anti-goals.

### An events app at heart

Strip everything away and Istanbulite is an **events and local-economy app**: it shows you the
nearest cheapest coffee (the coffee index), and it shows you events — real opportunities to
socialize with real people. It tells you almost nothing about who those people are except their
Istanbulite profile, and that is deliberate, because of how trust works here (next section).

### Trust and the earned avatar

A user trusts another Istanbulite through their profile card: the badges, the membership tenure
("member since…"), and the specific clothes/items on their avatar. These signal legitimacy
because **they cannot be bought** — avatar items and badges are earned only through real-world
participation: showing up to events, being with people, interacting outside. You customize your
avatar based on how much you participate in the outside world. Never add a purchase or shortcut
path to avatar/profile cosmetics.

### Istanbulites and visitors

The app is only for people actually **in** Istanbul. Identity is expressed as "Cem from Ataşehir,"
"Cem from Beşiktaş." Everybody else gets a different app, not a mode of this one (next section).

### Future idea: a second app for people outside this one (noted December 2026, nothing built)

A separate app for the two groups this one is not for. It would be in **every App Store except
Türkiye's** and run on istanbulite.net like this one. The name is open: "Istanbulite Mini", or
simply "Istanbulite" again, as a different app.

It would open by asking which of the two the person is:

| | Gurbetçi: from İstanbul, living abroad | Visitor: not from İstanbul, in the city now |
|---|---|---|
| Games | **yes** | no (the games are in Turkish) |
| Events | not decided | **yes** |
| Own profile | **yes** | not decided |
| Map of İstanbul | no | not decided |
| Petek and attaching | no | no |

The petek is out for both: standing next to somebody on it means nothing to a person who does not
live here. Each group gets things of its own later. An older thought about visitors, still open:
"Sam from Kenya", a tourist who is an Istanbulite while they are here and can meet locals.

Do not build any of this until the owner asks for it.

### Next idea: the ilçe, a level of its own (noted 31 December 2026, nothing built in the app)

People the owner does not know have started to use the app, and it has to explain itself to them. A
friend's advice, and the owner's: Istanbulites love their own ilçe, like to stay in it and to put
up their own evenings there, so beside the İstanbul everybody sees there should be **the member's own
ilçe, cut into its mahalles** ("Cihangir'den Uğur" rather than "Beyoğlu'ndan Uğur"). The bar with it:
smoother and plainer than today, for somebody nobody has explained it to.

**It is being decided on a simulation, not in the app** (`scripts/simulasyon/ilce/`: build.cjs, then
serve the folder): a phone drawn from scratch, how full the app is, and a stranger's first opening
(press your ilçe, press your mahalle). Do not build any of it in the app until the owner says so.

**The logo zooms out (the owner's choice, 31 December 2026).** Three floors as today, and on every one of them
the logo goes between what is the member's own and what is everybody's: ilçe / İstanbul, petek / koloni, their
petek's results / everybody's. It beat giving the ilçe a stop of its own, which left four floors and only two
the logo did anything on. A change of floor keeps the distance the reader is at.

**Still open: how a member learns that the logo is pressed for this.** The owner wants it tied to one idea, going
back and forth between your own petek and İstanbul, and likes the bars' colour changing with it. The
simulation tries four things at once: the same zoom on every floor, the bars red only when far, the two ends
written either side of the logo (İLÇEN / İSTANBUL, PETEĞİN / KOLONİ; they can be switched off), and a first
opening that has the logo pressed once out and once back. None of the four is approved yet.

**Decided by the owner, each "for now" (31 December 2026):**
- The app opens on the petek.
- Official mahalle names, not the names people use for a semt.
- A member's mahalle is seen only by members of the same ilçe; everybody else sees the ilçe.
- No looking into another ilçe. (The simulation still lists that ilçe's evenings when it is pressed on the
  İstanbul map, as the app does today. That reading is ours, not something the owner said.)
- The bar's second line is the mahalle on the ilçe screen and the ilçe everywhere else, never both.
- **Red is only for what is pressed.** The member's own ilçe on the İstanbul map, and own mahalle on the ilçe
  screen, are dark gray (they were red for a day). Either way the place's own half of its borders goes a step
  darker in its own colour, dark red or darker gray; the black lines stay.
- The open ilçe is a light gray, a clear step darker than the ones round it, and those carry their names faintly.
- The mahalles carry no names on the map: pressed, one says its own.
- An "ist" mark is pressed itself, on both maps. It never moves: it is black, and red while its event is the
  one that is open. On the mahalles a mark is often bigger than the place it stands on, so it can never be only
  a drawing.
- An open event is its card at the top and **the reader's own petek** at the foot, and the map stands still
  between them, whichever mahalle the event is in. Swiped, the cards are one strip under the finger.
- **The petek under an event is always the reader's own six and never moves**: same places, same size, for every
  event, so it is learnt by heart for the month. Only what is on a hexagon changes: the kefil **red**, who is going
  **black**, who said no **faint**, no answer plain, and somebody the event was not opened to is **an empty
  hexagon** with no avatar. Nobody else's petek is ever shown because of an event. (The app shows the KEFİL's
  petek today, `setHiveFocus`, with other colours: that changes with this.)
- **A kefil further out is shown by the WAY to them and nobody else.** Who else in the colony is going is not
  shown: an evening is chosen for itself, never for which stranger said they are coming. A path-only drawing with
  the petek gone was tried and confused the owner. Ours, not decided: the way leaves sideways off the neighbour it
  goes through (so a kefil two rings out does not always stand where they do on the whole petek), two or more
  strangers on it are one hexagon ("+3 KİŞİ"), a stranger's answer is not said, and the line at the foot
  ("Aranızda Elif var", "Peteğinden 2 kişi gidiyor").
  Still open: what the kefil of an evening sees; they need to know who is coming.
- What it means for a newcomer: with nobody on their petek there is no member's event to see, only what is open
  to everybody.
- On the ilçe screen that card is swiped through every event of the ilçe, soonest first. Over İstanbul it is
  not: an ilçe has to be pressed, and only that ilçe's are swiped.
- An evening cannot be opened to a whole ilçe: the furthest a plan goes is still Koloni.

What is known already:
- `scripts/make-ilce-maps.py` draws all 39 ilçe and their 964 mahalles in the İstanbul map's hand, from
  Overture / OpenStreetMap borders. **ODbL: wherever they are shown the page owes "© OpenStreetMap"**
  (in the app, a line in Ayarlar or on `gizlilik.html`).
- `public.mahalles` has rows for 12 ilçe only, and `profiles` has no mahalle column.
- With the official mahalles many are small for a finger: 353 of the 964 are under 20px across on the ilçe
  screen (Şile 51 of 62, Fatih 30 of 57, Beyoğlu 26 of 45). So a mahalle is never picked on the map alone; the
  first opening has a list beside it.
- Seven ilçe are not on the phone's İstanbul drawing at all and a few more are cut by its edge, so signing
  up by pressing the map needs another way in for them.

### Platform priority: the app comes first

At least at first, ~90% of users will use the **iOS App Store app** (the Capacitor wrapper). That
is the main target: every change must feel smooth in the app first, then in mobile Safari, then on
desktop. The two runtimes already have divergent code paths where needed (e.g. `router.js` uses
in-document virtual navigation inside Capacitor vs. cross-document View Transitions on the web) —
keeping the app buttery is worth that duplication. Desktop is the third-priority layout, not the
default one — but it IS a layout, not the phone stretched across the glass: above 768px
`project.html` stands its three lanes side by side (see "The desktop — all three lanes at once"
under project.html).

---

```
/home/user/istanbulite/
├── index.html            # Login/signup gate ONLY — redirects to anahane.html once authenticated
├── anahane.html          # HANE tab: home — the PETEK honeycomb itself, plus the events
├── kutuphane.html        # İSTANBULITE tab, OUTERMOST zoom: Türkiye — Turkey map, ALL news, articles, letters, TBMM
├── kahvehane.html        # İSTANBULITE tab, MIDDLE zoom: İstanbul — district map, games hub, scoreboards, events
├── mahalle.html          # İSTANBULITE tab, INNERMOST zoom: the reader's own ilçe and its mahalles
├── project.html          # PROJE tab: the flip book on its own, as a rig — 12 numbered frames, nothing else
├── sozcel.html           # Turkish Wordle-style daily word game
├── tumcel.html           # Turkish quote-fragment Connections-style daily game (replaced Bağlantılar)
├── bulmaca.html          # Turkish daily mini crossword
├── guncel.html           # Güncel: "which of these happened yesterday?" — 16 events, 4 lives
├── admin.html            # Admin dashboard (admin-only)
├── instagram.html        # The daily Instagram row: three 1080×1440 (3:4) posts (word · scoreboard ·
│                         second game) that fill themselves from the game day's rows under the
│                         admin's session, editable before saving as PNGs; three colours and a
│                         row/column/rotation scheme; the word post reads TDK (sozluk.gov.tr/gts)
│                         (or through supabase/functions/tdk, its relay) for kind, origin and
│                         meaning. Wordmark masks in assets/social/. Not in the app
│                         The third post can be the PETEK (the whole hive as it stands,
│                         admin_hive_cells; this week's joiners in the accent), the
│                         fallback on a Sunday with no second game. Under the three,
│                         KOLONİLER: a swiped post (cover + a slide per colony) for a week's
│                         or a month's end, off now or a dated copy (`?koloni=`)
├── router.js             # Shared shell: single Supabase client, the two tabs + the zoom stack, virtual navigation, clock
├── ui.css                # THE HOUSE COMPONENTS: the type scale and the controls every member
│                         surface is built from — see "Site-wide defaults"
├── stops.js              # A slider with named stops (ui.css's .ui-stops): the plan's reach, the petek below
├── petek-rings.js/.css   # The petek at the end of Sözcel and Güncel, its rings let in by that slider
├── sheet.css/.js         # THE sheet: the one page that rises from the bottom — see "Site-wide defaults"
├── profile-card.js/.css  # Profile bar, the petek, avatar, badges — shared across pages
├── profile-bar.css       # THE TOP BAR's own styles — each page's <link media> says which widths
│                         get the bar
├── onboarding.js/.css    # New-account onboarding — project.html ONLY (see its own section)
├── whats-new.js/.css     # The page after an update: what changed. Every release adds an entry
├── app-update.js         # The required-update gate (app-version.json's ios.min_build, read live)
├── ikilem.html           # İkilem: four this-or-that polls, points for being in the majority when you answer
├── game-feel.js          # THE FEEL of the whole app: sound, touch, particles, the speaker button and the climb.
│                         All five games and project.html (the week's results) load it
├── game-rise.js          # The end of every game: the score climbs, the reader climbs the week's board, then the
│                         end screen (its own for Tümcel and Çengel)
├── game-intro.js         # A game's front page until its board is finished (Tümcel, Çengel; the others drew their own)
├── game-locks.js         # Per-day game on/off enforcement (games are otherwise independent)
├── game-help.js          # NASIL OYNANIR: one help page for all five games, the open one first and in full
├── game-switch.js        # ÖBÜR OYUNA GEÇ: the tile beside each game's back arrow that swaps to tonight's
│                         other game, and the once-a-night "Tıkandın mı?" nudge (see its own section)
├── event-interest.js     # "İlgimi çekti": the verdict Kahvehane's event deck records, Hane reads
├── coffee-index.js       # Kahve Endeksi live evaluation: opening hours + scheduled discounts
├── ist-date.js           # THE Istanbul clock: every daily roll-over/date key derives from it,
│                         plus sunTimes/isDaytime/edition — which half of the sky it is —
│                         kutuphaneDay/kahvehaneDay — which day each SIDE is holding
│                         (sunrise renews Kütüphane, sunset renews Kahvehane) —
│                         gameNight/gameNightSeed/nextGameNight — which NIGHT is being played —
│                         nextEdition — which side goes to press next and when, for the
│                         admin's own countdown — and skyArc — where the sun or moon is now.
│                         CONTENT_FOLLOWS_SUN (off for launch) parks every sun-keyed day above
│                         onto the calendar day; see "Launch state" 
├── i18n.js               # TR/EN language toggle
├── palette.js/.css       # Theme tokens, plus the admin's published colour overrides
│                         (site_palette) and the admin phone's preview pin. palette.css also
│                         declares the one typeface (Inter, assets/fonts/) and --font-ui / --font-mono
├── map-parallax.js       # The map drifts behind the page as the phone tilts (mobile only)
├── sea.js                # The home screen's water: one flat colour until whatever moves on it (the shores,
│                         a page rising, a card, the petek) pushes and pulls it; flat cartoon patches
├── home-map.js           # Swaps in the hand-painted map for the member's own district
├── avatar.js, mahalle-picker.js, map-zoom.js, person-mentions.js, politician-card.js,
│   tbmm.js, sozcu-mascot.js, admin-notification.js, loading-screen.js/.css,
│   safe-area-ready.js, frames.css        # Focused shared modules
├── capacitor.config.json # iOS app config (Capacitor wraps the same site — see README.md)
├── ios/                  # Generated Capacitor Xcode project (committed, minus Pods/build output)
├── scripts/sync-web.js   # Copies site files into www/ for the Capacitor build
├── db/                   # SQL migrations (see db/README.md); db/seed/ holds one-off data imports
├── CNAME                 # GitHub Pages custom domain config: istanbulite.net
└── assets/               # map/, avatar/, mascot/, loading/ subfolders + one-off images
```

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Markup | HTML5 |
| Styling | CSS3 (custom properties, Flexbox, Grid) |
| Logic | Vanilla JavaScript (ES6+) |
| Map | SVG with clickable polygon regions |
| Backend | Supabase (auth + REST API + PostgreSQL) |
| Supabase SDK | `@supabase/supabase-js@2` via CDN (jsdelivr.net) | |
| Hosting | GitHub Pages |
| iOS app | Capacitor (wraps the same static site; `www/` generated by `scripts/sync-web.js`) |
| Navigation | 3-page swipe carousel (Kütüphane ← Anahane → Kahvehane) via `router.js` |

---


## Account & User Model

### Referral-Gated Signup (Kefil System)

There is no fully public registration. Accounts are created in one of two ways:

1. **Admin-created:** The admin (cemwozturk@gmail.com) creates an account directly; the admin becomes the `referred_by` (kefil).

2. **Referral self-signup:** A prospective user enters a valid **kefil code** (the unique `referral_code` of an existing member) before being allowed to fill out the signup form. The DB trigger `public.handle_new_user` validates the code and links `referred_by` to the kefil's profile atomically with the `auth.users` insert — there is no way to create one without the other.

Every profile has a unique `referral_code` (8-char uppercase, generated by the trigger) that the user can share to invite others.

### Neighborhood-Bound Accounts

Each account stores **two** neighborhood values:
- `neighborhood` — current residence; must be one of the 39 Istanbul districts (`istanbul_disi` is **not** allowed here — if you don't live in Istanbul you don't get an account).
- `birth_place` — where the user was born; same 39 districts plus `istanbul_disi` for users born outside Istanbul. (The column was once `birth_neighborhood`; that name no longer exists, and selecting it fails the whole query.)

Both columns are `NOT NULL` and foreign-keyed to the `public.neighborhoods` lookup table. Interactions can gate on either column (e.g. commenting in a neighborhood currently requires `profiles.neighborhood = X`).

### User Profiles

Every user should have a **profile page** that they can customize. Profile features (planned/in progress):
- Display name, bio, neighborhood affiliation
- Customizable sections (interests, links, etc.)
- Visible to other logged-in members

---

## Supabase Configuration

Supabase credentials are hardcoded in the HTML files (acceptable for a public anon key):

```javascript
const SUPABASE_URL = 'https://fgxispjoiynnoqitwpks.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_iCNHaPaYLC-WRfmsfNPxYg_x2XJtI9Z';
const ADMIN_EMAIL = 'cemwozturk@gmail.com'; // admin.html only
```

Located in:
- `index.html` lines ~537–538
- `admin.html` lines ~703–705

The anon key is intentionally public (read-only for authenticated users). Row-level security (RLS) on Supabase enforces permissions.

---

## Database Schema

> **Note:** the tables documented below are the core set. The complete, current schema lives in
> `db/*.sql` — later features each have their own migration file there (events + `event_rsvps`,
> `breaking_news` + polls/series/updates, `library_articles`/shelves/letters/categories,
> `game_results`, avatar item columns, `profile_badges` (the four rozetler), `politicians` +
> `political_seats` (one seat per district, the two fixed national/city ones, and one per country
> on Kütüphane's map — `db/political_seats_countries_seed.sql` fills that last set), TBMM
> seats/parties, `mahalles`, `admin_notifications`, Sözcel sözcü assignments, `tumcel_puzzles`,
> `bulmaca_puzzles` (Çengel's admin-drawn grid + clues, one row per night — see the admin.html
> Oyunlar → Çengel section above), `coffee_prices`
> (the Kahve Endeksi — v3 adds the opening-hours and scheduled-discount columns that make it
> live), `coffee_comments` (what members say about a venue), `countries` + `country_entries`
> + `country_entry_events` + `country_stories` + `country_story_countries` (what a country on
> Kütüphane's map opens, the key-moment timeline an entry can carry, and which countries light
> and open together as one story), `world_events` + `world_event_moments` +
> `world_event_countries` (the OLAYLAR — the world events themselves, with their per-olay colour,
> where their paper hangs on the map, the countries an open one lights, and their chapters —
> oldest first, each optionally carrying its own photo), `breaking_news_countries` (which
> countries a Dünya story is about, lit on that map when the story opens), and `neighborhood_polls`
> + `neighborhood_poll_votes` (İlçe Anketleri — district polls whose per-district split is meant to
> color a future map, see the schema below), `baski_v1` (THE BASKI — `edition_date`/`edition_order`
> on `events` and `neighborhood_polls`, so an evening and a poll reach the reader only by being
> curated into an edition, exactly as `breaking_news_v3_edition` already did it for the news; plus
> `events`' own English half, and `library_letters.audience` + `library_letter_neighborhoods`,
> which is the first time a letter has been addressed to anyone in particular), `events_v2_plans` + `events_v3_plan_edit`
> (members' own plans — `events.audience` / `created_by` and `event_readable()`, which lets a
> `'petek'` row be read only by its creator and the members attached to them; see "Plans" under
> the home screen), `events_v4_plan_reach` (`events.reach` — how many bonds out a plan travels,
> `event_readable(audience, created_by, reach)`, `plan_reach_counts()`), and more). When in
> doubt, read the relevant `db/` file
> — it is the source of truth.

**Table: `neighborhoods`** — lookup of valid neighborhood IDs.
- `id text pk` (kebab-case slug), `name_tr text` (Turkish display name).
- 40 rows: the 39 Istanbul districts plus `istanbul_disi` (İstanbul Dışı) — see "Neighborhood IDs"
  below for the original 25 vs. the 14 added by `db/neighborhoods_v2_missing_districts.sql`.
- RLS: readable by `anon` and `authenticated` (needed for the signup dropdown).

**Table: `profiles`** — one row per user, FK `id` → `auth.users.id` (cascade delete).
- Required: `id`, `neighborhood`, `birth_place`, `referral_code`, `joined_at` (default `now()`), `updated_at` (auto via trigger).
- Optional: `first_name`, `last_name`, `phone` (unique), `email` (unique, synced from `auth.users`), `avatar_url`, `referred_by` (FK → profiles.id).
- `neighborhood` cannot be `istanbul_disi` (check constraint).
- View `profiles_public` exposes only non-sensitive columns (no phone, no email).
- RLS: authenticated users SELECT all; users UPDATE only their own row; INSERT/DELETE admin-only. A `protect_profile_columns` trigger reverts admin-controlled fields (neighborhood, referred_by, referral_code, email, joined_at, id, birth_place) on non-admin updates.

**Table: `articles`**
- `id uuid pk`, `neighborhood text` (FK → neighborhoods), `title`, `summary`, `url`, `created_at`, `updated_at`.
- RLS: authenticated users SELECT; admin-only INSERT/UPDATE/DELETE.

**Table: `neighborhood_comments`** — Kahvehane forum posts.
- `id uuid pk`, `author_id` (FK profiles, cascade), `neighborhood` (FK neighborhoods), `body text` (1–5000 chars), `created_at`.
- RLS: authenticated users SELECT all; INSERT only if `author_id = auth.uid()` AND the commenter's `profiles.neighborhood = neighborhood`; DELETE own or admin; no edits (admin UPDATE only).

**Table: `coffee_comments`** — what members say about a Kahve Endeksi venue (`db/coffee_comments.sql`).
- `id uuid pk`, `coffee_id` (FK coffee_prices, cascade), `author_id` (FK profiles, cascade), `body text` (1–1000 chars), `created_at`.
- The members' half of the index: prices, hours and discounts stay admin-only, but anyone signed in may leave a note about the coffee. Surfaced in the venue panel opened by clicking a row on the Kahvehane board.
- **No district gate**, unlike `neighborhood_comments` — that gate keeps a district's feed with the people who live there, whereas a note about a café is worth most from someone who actually went, and going elsewhere in the city is the behaviour the app wants to encourage.
- RLS: authenticated users SELECT all; INSERT only if `author_id = auth.uid()`; DELETE own or admin; no edits (admin UPDATE only).

**Table: `article_comments`**
- `id uuid pk`, `author_id` (FK profiles, cascade), `article_id` (FK articles, cascade), `body`, `created_at`.
- RLS: authenticated users SELECT all; INSERT any authenticated (no neighborhood gate); DELETE own or admin; no edits (admin UPDATE only).

**Table: `quotes`** — general-purpose quote bank (`db/quotes.sql`).
- `id uuid pk`, `body_tr text` (Turkish), `body_en text` (English), `author text`, `created_at`, `updated_at` (auto via trigger). Both `body_tr` and `body_en` are required — every quote is entered in both languages.
- Admin-managed via the "Alıntılar" tab in `admin.html`; not yet surfaced anywhere on the site — where/how they're shown is still undecided, this just holds the data set to draw from. Not related to `tumcel_quote_suggestions`/`tumcel_puzzles`, which are specific to the Tümcel game's daily puzzle pipeline.
- RLS: authenticated users SELECT all; admin-only INSERT/UPDATE/DELETE.

**Table: `game_day_toggles`** — admin on/off switch for a game on a given day (`db/game_day_toggles.sql`).
- `game text` (`sozcel`/`tumcel`/`bulmaca`), `game_date date`, `disabled_by`, `disabled_at`. PK `(game, game_date)`.
- Presence of a row = that game is disabled that day; absence = runs normally. Managed from the on/off board in admin.html's Oyunlar tab (toggling on deletes the row, toggling off upserts it).
- Read by `game-locks.js` on every game page (and Kahvehane) to lock the game's nav card and, if a user hits the game page directly, bounce them to Kahvehane with "Bugün `<Oyun>` yok!".
- RLS: authenticated users SELECT all; admin-only INSERT/UPDATE/DELETE.

**Tables: `neighborhood_polls` + `neighborhood_poll_votes`** — İlçe Anketleri, the district polls
behind Kütüphane's ANKET box (`db/neighborhood_polls.sql`). This is the site's one standing
opinion mechanism now: there used to be a second one — a `daily_questions`/`question_answers`
question asked in each joint of the game sequence, with Tümcel and Bulmaca locked until the
reader answered the one before them — and it is gone (`db/daily_questions.sql` is no longer
used; the tables are dropped by `db/daily_questions_v2_drop.sql`). Sözcel, Tümcel and Çengel are
independent now — any of the three can be played in any order, and the only lock left on any of
them is the admin's per-day off-switch (`game_day_toggles`, above). Anything the site wants to
ask its members, it asks through Anket.
- What makes this a different object from `breaking_news_polls` (a reaction to one story) is what
  the answer is FOR: every vote is filed under the member's own district, so the result is not one
  percentage but 25 of them — how Beşiktaş answered, how Üsküdar answered.
- `neighborhood_polls`: `id`, `question_tr`/`question_en`, `option_a_tr`/`option_a_en`,
  `option_b_tr`/`option_b_en`, `color_a`/`color_b` (hex, defaulted to the site's own red and ink),
  `active`. The two colors are what the district-colored map mixes between for a district by that
  district's own a/b split, the way a live election map does — `renderAnketResults` in project.html
  computes that mix once and uses it twice: on the shape, through the traced overlay
  (`assets/map/istanbul-map-mobile.svg`, `paintDistrictMap`), and on that district's own row in the
  list under it.
- `neighborhood_poll_votes`: `(poll_id, user_id)` PK, `neighborhood` (the voter's own district AT
  THE TIME they voted, not looked up later), `choice` (`a`/`b`). **Insert-only** — deliberately no
  UPDATE policy: an answer is what you thought when you were asked, and a row that can be rewritten
  later is not that. The insert's `with check` cross-references the caller's own
  `profiles.neighborhood` rather than trusting whatever the client sends, since a false district
  would quietly corrupt the very data a map exists to color.
- RLS: polls readable by everyone signed in, writable by the admin alone. A vote is readable by
  **its own voter and the admin**, and by nobody else. The per-district breakdown a result view
  or a future map needs comes from
  `neighborhood_poll_results(poll_id)` (SECURITY DEFINER, one row per district — every district,
  even one with no votes yet — with `a_count`/`b_count` and no identities).
- Curated from admin.html's **İlçe Anketleri** tab (kept apart from the per-story "Anketler" panel
  already inside the Haberler tab, which is `breaking_news_polls` and answers a different
  question).

**Table: `sozcel_used_answers`** — one row per Istanbul day: that day's Sözcel answer (`db/sozcel_used_answers*.sql`).
- `used_on date pk`, `word` (unique across all days, so an answer never repeats), `definition`, `syllables`, `sozcul_id`, `created_at`.
- **The word is server-authoritative.** Clients never write today's row; they call `public.sozcel_daily_word(candidates text[])`, which resolves the Istanbul date server-side, returns the day's word if it has one, and otherwise records the first unused candidate — atomically, so simultaneous first-players of the day converge on one word (`db/sozcel_used_answers_v5_server_pick.sql`). The client's candidate list is only a proposal.
- This exists because the pick used to be client-side: the answer's index was `hash(date) % pool.length`, so two clients whose snapshot of the used rows differed by a single row computed different words, and whoever lost the insert race kept playing their own word anyway. Never reintroduce a client-side fallback pick — a locally-invented word looks normal while being a puzzle nobody else is playing, and its result lands on the shared scoreboard.
- RLS: authenticated users SELECT all; direct INSERT only for an assigned Sözcü's *own* row before its deadline (midnight Istanbul at the start of `used_on`), matching the UPDATE policy; DELETE admin-only.
- **The admin is never locked out** (`db/sozcel_used_answers_v6_admin_override.sql`): admin INSERT/UPDATE policies sit alongside the Sözcü ones, with no `sozcul_id` match and no deadline, because a word that is wrong *on the day it is being played* is exactly the case that has to be fixable and the one moment every other policy refuses. The admin reaches it through the same Sözcü Görevi form on `sozcel.html` — the button opens a day picker instead of an assignment, and saving preserves whoever the row already belonged to, so correcting a day never takes it over. `game-locks.js` matches: the admin isn't bounced off a game they switched off for the day (they own the switch) — that off-switch is the only lock left on any game, since Sözcel, Tümcel and Çengel are otherwise independent.

**Tables: `hive_slot_offers` + `hive_cells` + `hive_bonds`** — the petek, which is Anahane itself
(`db/hive_lattice_v4.sql` for the grid, `db/hive_slot_codes_v5.sql` for the codes; together they
supersede the six-slot `hive_slots` and the weekly `hive_codes` of `db/hive_slots*.sql`).
- The petek is **one shared grid**, not a comb per member. A member is a single hexagon at axial
  coordinates on a map; attaching to somebody makes you their neighbour on a grid everybody is
  standing on, and a third member attaching to either of you arrives into the shape those two have
  already made. A petek that is redrawn per viewer is not one object, it is a picture of one —
  which is exactly what the old design was, and why it was replaced.
- `hive_slot_offers`: **the code belongs to the empty seat, not to the member**
  (`db/hive_slot_codes_v5.sql`). `code` PK (6 chars, no I/O/0/1), `owner_id`, `dir` (which side of
  the owner's own hexagon the seat is on), `expires_at` (ten minutes), `claimed_by`/`claimed_at`.
  Tapping a free side mints one on the spot; you read it out to the member in front of you, they
  type it in and land in that exact place, and it is spent. Nobody carries a code around any more —
  there is nothing to pass on afterwards and nothing to look up, which is the hand-to-hand rule
  made literal. It replaces `hive_codes` (one code per member per week, from `db/hive_slots.sql`):
  a code that identifies a *person* for a week is a small permanent handle on them, and it left the
  newcomer, not the owner, deciding where on the grid they would stand. RLS: **no client policies
  at all** — a member mints through `hive_offer_slot(dir)` and spends through `hive_claim_slot(code)`,
  and claiming has to resolve a row the caller was never allowed to see.
- `hive_cells`: `user_id` PK, plus `map_id` and `(q, r)`. Unique `(map_id, q, r)` — two members can
  never stand in the same place — declared **deferrable**, because a merge moves a whole map in one
  statement and only its end state is meaningful. A `map_id` is not a row in a table of its own: a
  map is exactly the set of cells sharing an id, so merging two is an update of the losing id. A
  member who has never attached to anyone **has no cell at all** — they are their own hexagon with
  six free sides, and they join the grid on their first attachment.
- `hive_bonds`: `(a, b)` PK with `a < b`, plus `map_id`, `bonded_at` and `locked_until`. Stored once
  per pair, unordered, because an attachment has no direction: there is no owner of a bond and no
  follower in one.
- **A bond is locked for the week it was made in.** `locked_until` is the *next* week's start;
  `hive_unbond` refuses with `locked` until then. A petek that can be unpicked the moment it is
  built is a drawing, not a structure.
- **Merging preserves both formations exactly.** Attaching two members already on different maps
  carries the smaller map over to the larger one's frame **rigidly** — rotated by a multiple of 60°
  and shifted, never rearranged — so every existing neighbour stays a neighbour at the same angle.
  The tapped side is tried first, then the caller's other free sides, each in all six rotations; if
  nothing lands without a collision the attach is refused (`no_room`) rather than moving anyone.
  Nobody's formation is ever disturbed to make room for a newcomer.
- RLS: **no client policies at all** on either table. The grid is read only through `hive_map()`,
  which hands back the one map the caller is standing on, relative to them — it is not a directory
  to be enumerated, and every write has to resolve a code the caller is not allowed to read.
- **Every petek is copied** (`hive_snapshots` + `hive_snapshot_cells` / `_bonds`, `db/hive_snapshots.sql`):
  every map, who stood in it and where, each night at 23:50 İstanbul and just before anything is
  deleted from `hive_cells` (so the monthly clear cannot lose it). Skipped when nobody moved. No
  client policies; the admin reads through `admin_hive_snapshots()` / `admin_hive_snapshot_cells(id)`.
  admin.html's Koloniler and instagram.html's colony post draw them; no member sees them.
- Functions: `hive_map()` (SECURITY DEFINER; the caller's map with the caller at `(0,0)`, each row
  carrying `bonded` and `locked` for the caller's own attachments), `hive_offer_slot(dir)`
  (SECURITY DEFINER; mints that seat's code and returns it with its expiry — one live offer per
  side, and tapping the same side again replaces it rather than leaving two doors into one seat),
  `hive_claim_slot(code)` (SECURITY DEFINER; returns a *status* the UI words itself — `ok` /
  `invalid_code` / `expired` / `spent` / `self` / `already_bonded` / `dir_taken` / `too_far` /
  `no_room`, see `profile.hive.err.*` in `i18n.js`), `hive_unbond(member_id)` (SECURITY DEFINER;
  Çıkar, clearing the one bond both ways and releasing the cell of anyone left attached to
  nothing), plus the helpers `hive_dir(d)` and `hive_rot(q, r, k)`. **The direction is the offer's,
  not the claimer's**: whoever opened the seat decided where it is, which is the whole point of the
  code being the seat rather than the person.
- **Directions are numbered 0-5 the way the drawing reads them** — `0 (0,-1)`, `1 (+1,-1)`,
  `2 (-1,0)`, `3 (+1,0)`, `4 (-1,+1)`, `5 (0,+1)` — and `HIVE_DIRS` in profile-card.js must match
  `hive_dir()` exactly: the server decides where a member lands and says so in these terms, so
  renumbering either side silently mis-aims every tap. (It is also the old slot numbering, which is
  why the migration reproduces most old combs cell for cell.)
- Two edges the attach decides rather than guessing at: joining someone else's petek takes the side
  of them that puts them on the side of you that you tapped, falling back to any free side of theirs
  (being attached at all matters more than the exact angle); and two members already on the **same**
  map who are not adjacent are refused with `too_far`, because moving either of them would drag a
  formation other people are standing in.
- The old `hive_slots` rows are embedded onto the grid by the migration at the bottom of
  `db/hive_lattice_v4.sql`: each connected group is walked breadth-first, keeping each pair's old
  direction where the cell is free. A bond whose two members end up placed but not adjacent is
  dropped — the shape on screen has to be the truth about who is next to whom.

**Table: `site_palette`** — the admin's own colours (`db/site_palette.sql`). One row, `id = 'live'`,
whose `overrides` jsonb is `{ v: 1, states: { 'mono-light' | 'mono-dark' | 'earth-light' |
'earth-dark': { tokens: { '--x': value }, rules: [ { sel, prop, val, page? } ] } } }`, written by
admin.html's Renkler section. palette.js reads it on every page load with the anon key (so the login
gate is in the same colours), caches it in localStorage for the next first paint, and turns it into
one `<style id="ist-palette-overrides">` at `:root:root[data-palette][data-theme]` specificity with
`!important` — no palette block can outrank it, and the stylesheets themselves are never touched.
Deleting the row puts the site back to the colours written in the CSS. RLS: readable by `anon` and
`authenticated`; admin-only writes.

**Table: `app_settings`** — generic admin-managed key/value feature toggle table (`db/app_settings.sql`).
- `key text pk`, `value boolean`, `updated_by`, `updated_at`.
- Currently one row: `onboarding_enabled` — global on/off switch for the new-account onboarding flow. Read by `onboarding.js`'s `maybeRun()` (missing row or `value = true` = enabled); a row with `value = false` disables it site-wide. Managed from the "Onboarding" panel at the top of admin.html's Users tab.
- RLS: authenticated users SELECT all; admin-only INSERT/UPDATE/DELETE.

### Key DB functions / triggers
- `public.is_admin()` — returns true if `auth.uid()`'s email matches the admin email; used in every admin-only RLS policy.
- `public.handle_new_user()` — trigger on `auth.users insert`. Reads `raw_user_meta_data` (first_name, last_name, phone, neighborhood, birth_place, referral_code), validates the kefil code, resolves the referrer, generates a unique 8-char `referral_code`, inserts the matching `profiles` row. Atomic with the auth user creation — failure rolls everything back.
- `public.sync_profile_email()` — trigger on `auth.users` email change, mirrors it to `profiles.email`.
- `public.set_updated_at()` — `before update` trigger on `profiles`, bumps `updated_at`.
- `public.protect_profile_columns()` — `before update` trigger that snaps system fields back to OLD values for non-admin updates.
- `public.verify_kefil_code(code text)` — `SECURITY DEFINER` RPC, returns minimal kefil info (id, first_name, last_name, neighborhood) for a referral code. Executable by `anon` so the signup form can preview the kefil.

---

## Neighborhood IDs

The `neighborhoods` table holds all 39 official Istanbul ilçe (used as `neighborhood` values in
Supabase) plus `istanbul_disi`. The original 25 — the set with a traced hit-region on the
Kahvehane/Anahane SVG maps — are:

```
bakirkoy, bayrampasa, bahcelievler, sisli, eyupsultan, gop, esenler,
bagcilar, basaksehir, kucukcekmece, sultangazi, uskudar, kadikoy,
maltepe, umraniye, cekmekoy, beykoz, sariyer, besiktas, beyoglu,
gungoren, kagithane, atasehir, zeytinburnu, fatih
```

These IDs match SVG group element data attributes in `index.html` and the values stored in the
Supabase `articles` table.

`db/neighborhoods_v2_missing_districts.sql` adds the 14 that were missing from the table entirely —
a member born in, or living in, one of these had nothing to pick on the signup form:

```
adalar, arnavutkoy, avcilar, beylikduzu, buyukcekmece, catalca, esenyurt,
kartal, pendik, sancaktepe, silivri, sultanbeyli, sile, tuzla
```

**These 14 have no map presence yet** — no traced hit-region on `assets/map/istanbul-map.svg`, no
painted home map in `assets/map/home/`, and they're absent from the hardcoded `NB_NAMES` /
`NEIGHBORHOOD_NAMES` fallback tables duplicated across `profile-card.js`, `kahvehane.html`,
`project.html`, `sozcel.html`, `admin.html` and `bulmaca.html` (those are a display fallback for
when the live `neighborhoods` fetch hasn't landed yet, not what the signup dropdown reads from). A
member whose current residence is one of these 14 can sign up and use the app today, but their own
district won't highlight on the map. Drawing those hit-regions and painted maps, and extending the
fallback tables, is the remaining half of "Add a new neighborhood" below for these 14.

---

## Key Supabase SDK Calls

**Authentication (index.html & admin.html):**
```javascript
sb.auth.getSession()
sb.auth.signInWithPassword({ email, password })
sb.auth.signOut()
sb.auth.signUp({ email, password, options: { data: {
  first_name, last_name, phone,
  neighborhood, birth_place,
  referral_code,  // the kefil's code; validated by handle_new_user trigger
}}})
sb.rpc('verify_kefil_code', { code })  // preview kefil before showing signup form
```

**Article reads (index.html):**
```javascript
sb.from('articles').select('*').eq('neighborhood', id).order('created_at')
```

**Admin CRUD (admin.html):**
```javascript
sb.from('articles').insert([{ neighborhood, title, summary, url }])
sb.from('articles').update({ title, summary, url }).eq('id', id)
sb.from('articles').delete().eq('id', id)
```

---

## Page-by-Page Summary

### `index.html` — Login Gate
- Login / kefil-code signup screen only — no content of its own anymore
- **It is the loading curtain with a form on it**: the curtain's ground and first frame (so it
  reads the same `--load-*` ladder, palette.css), and the house's own fields, button and links
  (ui.css) worn inverted by re-pointing `--ink` / `--lit-hi` on `#login-overlay`. It centres when
  there is room and scrolls from the top when there is not (the sign-up form on a short phone);
  `data-panel` on the overlay says which form is up, and the logo steps back for the long one
- Once a session exists (or right after sign-in), redirects to `project.html` — the flip book,
  which is the app (it used to be `anahane.html`)

### `anahane.html` — Hane (MIDDLE page, home)
- The entry point and anchor of the three-page carousel — the user always starts here
- **The page is the petek** (`IstProfileCard.mountHivePage`, see Site-wide defaults and
  `db/hive_lattice_v4.sql`): one shared honeycomb, your own frame in the middle and everybody you
  are standing next to around it, each attachment made by entering that member's weekly code.
  It was a sheet opened by a button over a map; it is the middle page itself now. There is nothing
  to open and nothing to close — you arrive and you are standing in it
- **There is no map on Hane.** The Istanbul map lives on Kahvehane, which is where a district is a
  thing you are actually choosing (a mahalle, an event, what a cup costs there). Hane had the same
  drawing with nothing to pick on it. **Hane names no seat at all** — the profile bar over it
  carries you alone, centred in the row. A seat names whoever holds power over what the page is
  showing, and what this page shows is the people; there is no map on it for a seat to be true of,
  and the two sides are where power is a fact (Kahvehane's district, Kütüphane's countries). The
  one thing that ever stands in your place there is **another member**, put there by pressing their
  hexagon on the petek — which is the people again, not a seat (see the petek's own section)
- **The events are the column beside it** (`#events-panel`, `events` / `event_rsvps`). They belong
  next to the petek: the petek is who you are standing next to, an event is the one thing on the
  site that ends with you actually standing next to them. Opening a card **grows it into the
  column's own band**, in place — the same primitive Kütüphane's news page and Kahvehane's event
  page use (`IstSheet.grow`, `openEventGrowPage`), measured onto the strip's own box
  (`measureEventGrowBand`). And it is the same three-part page a story opens as over there: what it is and the way
  back out (the hand-drawn arrow) on the top line, the event scrolling in the middle, the **RSVP
  row** standing on the bottom line where it cannot scroll away
- **The petek above it does not move, and that is what the column's fixed height is for.** Row 1 of
  the phone grid is `minmax(0, 1fr)` — everything the events take comes out of the petek's own box,
  so anything that changed this column's height visibly slid the reader up or down the screen. So
  the column is a **fixed box** (`--hane-events-h`, see the petek's own section): the same size on
  a night with three things on, a night with none, and while a card stands grown open in it.
  Nothing about the layout changes on a press or on a render — only what is drawn inside a box that
  was already that size
- **There is no throw on this page.** A kept event has already had its verdict given on Kahvehane's
  deck — that is what put it here — so the one thing this page asks is whether you are **going**,
  and it asks it with a button rather than a gesture. The deck's left/right verdict belongs to the
  page where the whole city's calendar is being sorted; a second, different meaning for the same
  throw on the page holding what survived it would make both unreadable
- **And the petek answers it** — this is the page's whole point, so both marks stand **inside** the
  drawn hexagon, either side of its foot, never in a corner of the cell's box: the box is not the
  drawing (the silhouette is inset, and its bottom is a point), so a badge in a corner lands in the
  paper between hexagons, belonging to nobody, and two neighbours' badges meet in the same gap. With
  a card open, the reader's own honeycomb is marked
  (`IstProfileCard.paintHiveEventMarks` / `clearHiveEventMarks`): the ink/paper corner dot is the
  **verdict** a member gave the event on the deck (`hive_event_interest_status`), and a red disc in
  the opposite corner is that they are actually **going** (`hive_event_rsvp_status`,
  `db/hive_event_rsvp.sql`). Two facts, kept apart on purpose — "there is somebody to go with" and
  "somebody is going" are not the same thing. The reader's own hexagon is painted from what the
  page already knows (`myRsvpIds`), which is also what lets the mark land the instant the button is
  pressed; both RPCs answer only for the caller's own map and only for the events it names, the
  same fence `hive_member_status` stands behind. The ring is deliberately left alone: red on a
  hexagon's ring already means "this is the one named on the bar"
- **The event page itself (project.html, `loadEtkinlikActor`)**: the top line is WHERE (the
  district alone, in red — a story's page does the same, naming its district when it has one)
  against WHEN (day and hour), both larger than a card's corners; the headline
  is **anchored** (`.fb-page-top`, between the head and the scroller, on every band page) with the
  **ETKİNLİK KEFİLİ** line under it; the body is the description and nothing else; the floor is
  the two buttons alone (`events.going` / `events.notgoing` / `events.changed`), no question and no
  note. Opening it paints the event's district red on the map (`paintDistrictMap`), taken down with
  the page. **Etkinlik kefili** (`events.kefil_id`, `db/events_kefil.sql`) is the member who
  vouches for an evening, assigned by the admin in the Etkinlikler form and printed as
  "ETKİNLİK KEFİLİ: BAKIRKÖY'DEN CEM" (`trFrom` builds the Turkish ablative; English reads
  "CEM FROM BAKIRKÖY"); the name is a `.kefil-link`, so pressing it opens that member's sheet
  (lifted over the open page by `body.fb-page-on #member-sheet`). The floor carries the buttons
  alone with the same air above and below them, and a story outside a seri has no floor at all.
  It is counted on the member's own profile ("Etkinlik Kefili"), beside the
  people they vouched for — later, ratings from the people who went can hang off it.
- **Set like Kahvehane's own event cards** — the kicker, the title, the meta and the page's whole
  type scale are that page's numbers (`.ev-card` / `.event-page-*` in kahvehane.html), not a second
  set: it is the same object on both pages, and what the reader threw right over there is what
  stands here. The ink is `--ink`/`--muted` with it, so the cards follow the palette instead of the
  fixed dark they carried from the days they floated over a map photo — which on the dark theme was
  dark text on a dark card
- **And it is what the member KEPT, not the city's whole calendar** (`keptEvents`,
  `event-interest.js`). The calendar is dealt with one card at a time on Kahvehane — thrown right
  is "ilgimi çekti", thrown left is gone (see that page's own section) — and this column is the
  other end of that gesture: the evenings that were actually theirs, standing beside the people
  they would be standing next to. A list of everything on in İstanbul is a listings page; this is a
  plan. Three empties, and they say different things — a city with nothing on says exactly that
  (`events.none`), a city with events on and none of them kept says one line pointing at the deck,
  and a fetch that *failed* says so (`events.failed`, `eventsFailed`) rather than reporting an empty
  calendar the phone never actually saw — but **all of them say it inside the same dashed frame**
  (`.events-empty`), the rule Kahvehane's
  own decks already follow: a column with nothing in it at all reads as the page being broken
  rather than as there being nothing on, and this column stands directly under the petek, where its
  absence moved the drawing itself. If the store is missing entirely the column degrades to the
  whole city's list rather than to an empty page — that is the failure a reader can make sense of
- **A verdict lives in the reader's own browser, but a browser is not a member**
  (`IstEventInterest.hydrate`). What was thrown right on Kahvehane's deck is kept in `localStorage`,
  which is right — it is the reader's working state, not something anybody else may read — but a
  cleared cache, a second device or the app beside mobile Safari left the evenings they kept
  nowhere. Their own rows of the deck's server mirror (`event_interest`,
  `db/hive_event_interest.sql`) are read back on load and merged in for keys this browser has never
  had a verdict for, so what the reader did on THIS device always wins. Best-effort in every
  direction: a database without the migration answers nothing and the column behaves exactly as it
  did before. And Kahvehane never prunes the store against an **empty** fetch — a request that
  returned no rows cannot tell "the city has nothing on" apart from "this request saw nothing", and
  pruning against it wiped every verdict the member had
- On a phone the petek stands in the hero square the map used to hold and the events hang from the
  bottom of the band below it, so the hero line is exactly where it is on the other two pages
- **The petek has ONE depth** — you and the six places touching you, with the seats live on it.
  The three it used to have are gone: Sen is the profile sheet now (pressing your own name on the
  top bar) and the whole shape is parked. See the petek's own section under Site-wide defaults
- The personal layer lives here: the user's own profile, avatar, home identity. Opening your
  profile card on this page shows the cover alone — the petek is the page, not a block inside your
  account, and what is yours to change is printed on the petek's innermost depth
- Vision: this page is "you + the people" — see Vision & Product Philosophy above

### `admin.html` — Admin Dashboard
- Login restricted to ADMIN_EMAIL
- **The desk wears the site's own style, and it is in Turkish** (the sections that are not parked): ui.css's
  components, an ink head on every panel, a 2px ink frame, a foot under what is pressed, spaced capitals on
  labels and buttons, red for what is new, wrong or deletes. A button says what it does ("Etkinliği ekle", not
  "Submit"). An explanation is a line or two: no history of how it used to work. The parked sections share the
  look but keep their old, partly English words until they come back. On a phone the rail is one line pushed sideways.
- **GENEL BAKIŞ is where the desk opens** (`#watch-tab`, `loadWatch`, `ADMIN_DEFAULT_TAB`, `db/admin_watch.sql`).
  Strangers download the app now and stand on peteks the admin is not on, so the desk reads what the app would never
  show the admin: one list, newest first, of the last 14 days' new members, members' events, notes and replies,
  each saying whose it is, their colony (or, in red, that they have none) and how many people can see it.
  YENİ is measured against the last look (`ist_admin_watch_seen`, per browser). "Kolonim dışı" leaves out the
  admin's own petek. **The members' own fence does not move**: `admin_watch_*` are SECURITY DEFINER functions that
  answer the admin alone, and no policy was widened. `gizlilik.html` tells members this, 14 days included;
  widening what the desk reads means changing that page too. Without the file the members and colonies still
  show and a line names it. `WT` / `watchFetch` is the one copy of all of it, shared with the two sections below.
- **A member opens in one window from anywhere on the desk** (`deskMember`, `#mw`, any `[data-member]`): facts,
  kefil, colony, last game, and what they have up, each with **Kaldır** (`admin_remove_plan` /
  `admin_remove_map_note`, which no longer need a report). **Üyeler** is the same rows with chips (Bu hafta
  gelen, Kolonisi yok, Hiç oynamamış).
- **NOTHING ON THE DESK SCROLLS AS A PAGE** (the owner's call): a section fits the screen and is walked by
  pressing. Four pieces, stated once at the foot of the script ("NOTHING ON THE DESK SCROLLS AS A PAGE")
  and used from the markup: `.dk-pages` > `.dk-page[data-label]` (one page at a time under a strip of
  buttons; they nest, `.dk-steps` inside a form), `[data-pager]` (a list cut to what fits, ‹ 1 / 4 ›;
  every row stays in the document), `.dk-fold` > `.dk-item` (a row that opens into a window over its page)
  and `deskHalves` (two panels on a desk, one at a time on a phone). A form's save stands in `.dk-foot`.
  Only the inside of a window or a form may scroll, when it is taller than the screen (and, under 640px of
  height, the panel). A new list gets `data-pager`; anything that opens something on another page calls
  `deskReveal(el)`, never `scrollIntoView`.
- **There is no baskı board and no press bar any more** (a story or an event is up the day it is saved); what is
  said about them below is history. The game calendar in Oyun is what sets a day's games.
- **ONLY WHAT THE LAUNCH APP CARRIES STANDS ON THE RAIL** (`ADMIN_PARKED`, see "Launch
  state"): Genel bakış, Koloniler, Üyeler, Etkinlik, Oyun, Bildirimler, Renkler, and a link to instagram.html. `railPark()` moves every parked button, under a
  copy of the group heading it stood beneath, into one folded **Parktakiler** list at the foot
  of the rail; a parked section opened from there says so in a dashed line over it
  (`.desk-parked-note`). The rail's markup is still the whole rail, so unparking is deleting an
  id from the set. Tab switching is one loop over `#admin-work > .admin-body` (`TAB_DISPLAY`
  for the one section with a grid of its own), not a list of fifteen display toggles.
- **KOLONİLER — the admin sees and edits every petek** (`#petek-tab`, `loadPetekTab`;
  `db/admin_hive.sql`). A colony is one `map_id`; it is called after the district most of it lives in
  (`colonyList`, "Beşiktaş kolonisi 2"), a name worked out each time and stored nowhere. All of them stand side by
  side, biggest first (`renderPetekList`, `colonySVG`, this week's joiners red); one opens (`renderPetekOne`) on its
  drawing, its members or what they have up. **Past months are there to look at** (`petekGo`,
  `admin_colony_history`, the nightly copies): a month chip opens its last copy, ‹ › walks the others; nothing is
  edited there. "Instagram’a hazırla" carries the same moment to instagram.html. The hive tables have no client policies, so the desk reads and writes
  them only through admin-checked SECURITY DEFINER functions: `admin_hive_cells` /
  `admin_hive_bonds` (everything), `admin_hive_remove_member` (bonds, cell and open seat codes go;
  the account stays), `admin_hive_unbond` (ignores the week lock members are held to) and
  `admin_hive_dissolve_map`. A removal that cuts a petek in two gives each piece a map of its
  own (`hive_resplit_map`), so what members see stays the truth about who is connected.
  - **In an open colony a member is moved by holding their hexagon and
    dragging it** (`pkSetup` / `pkRender` / `pkWire`, `admin_hive_move` in
    `db/admin_hive_v2_move.sql`). Dropped on an empty place touching the petek, the member
    moves there; dropped on another member, the two swap. **The bonds follow the drawing**:
    a moved member is attached to everybody it now stands beside, a bond whose two ends are
    no longer side by side breaks, two members either of whom blocked the other are never
    attached (`hive_pair_blocked`), and whoever is left holding no bond steps off
    (`hive_tidy_map`). A drop where nobody would stand beside the member is refused
    (`alone`) — Çıkar, under Üyeler, is the way to do that on purpose.
  - **Nothing is written until the drop is confirmed.** While a hexagon is held, the card
    draws the petek as the drop would leave it — new bonds in red, members who would fall off
    dashed — and says it in words under the drawing (`pkOutcome` restates the server's rule
    only to preview it; blocks are the one thing it cannot know, so the desk re-reads after
    every move).
  - **Anybody can be PUT on a petek, even a member attached to nobody**
    (`renderPetekTray` / `petekPlace` / `petekPair`, `admin_hive_place` and `admin_hive_pair` in
    `db/admin_hive_v3_place.sql`). "Kolonisi olmayanlar" lists every member with no cell; picking
    one (or "Taşı" on a placed member's row) and opening a colony draws its empty border
    places as red targets, and a press there puts them in, attached to everybody beside them
    (blocks still win). Picking a second unplaced member while one is picked starts a new petek
    of the two. A placed member put on another petek leaves its old one first (bonds broken,
    `hive_tidy_map`). Moving within one petek stays the drag.
  - A finger must HOLD (`PK_HOLD_MS`) before the hexagon lifts, so a swipe over the drawing
    still scrolls the desk; a mouse may also simply start dragging. Once lifted the page must
    not scroll, and on iOS that needs the `touchmove` blocker on **the touch's own target**:
    a redraw takes that element out of the document, and a detached node's touch events no
    longer reach a listener on the svg.
- **RENKLER — the admin changes any colour on the site, on the app itself**
  (`#colors-tab`, the `clr*` functions; `db/site_palette.sql`; palette.js's override layer).
  - **The phone is the live app**: `project.html` in an iframe laid out at 390×844 and SCALED
    to the room (`clrLayout`), so it measures a phone's width and lays itself out as a phone —
    pressable and swipeable exactly like a member's. The page picker also opens Sözcel, Tümcel
    and Çengel (in their embedded mode). Leaving the section unloads it (`colorsClose`): a
    hidden iframe laid out at no size is a page that measures itself wrong when shown again.
  - **Four states, worked on separately**: Siyah-beyaz / Kahverengi × Gündüz / Gece. The buttons
    over the phone PIN it to one (`Palette.preview`), whatever the member's palette and the sun
    are doing; each carries a count of its own changes. "Şuraya da kopyala" copies one state's
    changes onto another.
  - **"Renk seç" (or the P key) turns a press into a pick.** A transparent layer over the
    iframe takes the press so nothing in the app fires, and asks the iframe what stands there —
    every layer, with pointer-events forced on for that one read (`clrHit`), invisible ones
    dropped, and the topmost layer that actually PAINTS something selected (`clrPaints`), so a
    press on the map picks the drawing rather than the transparent box it sits in. The other
    layers at that point and the element's ancestors are chips to step to. Off, the app works
    normally — open a sheet, then switch picking on and pick inside it.
  - **What paints it is the cascade, run in the page** (`clrAnalyze`): every rule of that
    document matching the element (and its ::before/::after) is collected with specificity and
    source order, @media resolved against the iframe's own window, and the winner is found per
    CHANNEL (Yazı, Zemin, Kenar, Gölge, Dolgu, Çizgi, Filtre…); `color` is followed up to the
    ancestor that sets it. Every `var(--token)` in the winner is followed to where that token
    is declared FOR THIS ELEMENT — :root in this state, or a rule re-pointing it on an ancestor
    — and on through its own var()s, so the whole chain (`--paper → --lit-hi → #d8bb93`) is
    shown and every link is editable. A drawing painted through a map-ink ladder
    (`filter: url(#ist-…)`) shows that ladder's tokens: sea, land, ink, red.
  - **What an edit writes**: a :root token → `states[k].tokens`; a token re-pointed on a
    selector, or a colour typed straight into a rule → `states[k].rules` `{sel, prop, val,
    page}` (`page` set when the rule came from a page's own `<style>`, so it lands on that page
    only). Inline styles set by script are shown read-only — the app's next frame would
    overwrite them. A colour picker drags live; the pane is not rebuilt until it is let go,
    since rebuilding would take the picker out from under the mouse.
  - **Draft → Yayınla.** The draft lives in this browser (`istanbulite_palette_draft`) and is
    what the phone shows; members see nothing until **Yayınla** upserts site_palette `'live'`.
    "Yayındakine dön" drops the draft. **Tüm renkler** lists every :root token holding a colour,
    by family, for finding one by name; **Değişiklikler** lists the state's changes and can
    show them as CSS, ready to be baked into palette.css once a palette is settled.
- **WRITING IS NOT PUBLISHING, and the BASKI BOARD is the desk's third column.**
  This is the rule the whole portal is arranged around. A haber, an etkinlik, an anket
  exists from the moment it is written and reaches nobody; it reaches a reader by being
  put into an **edition**. `breaking_news` has worked this way since
  `db/breaking_news_v3_edition.sql`; `db/baski_v1.sql` does the same to `events` and
  `neighborhood_polls`, and the games were already a per-night switch.
  - **It is a COLUMN, not a section, and that is the whole design.** A phone showing the
    live site used to stand in that third column, answering a question nobody was asking —
    an editor knows what the app looks like. What they do not know, *while they are
    writing*, is whether the thing in front of them is in the next paper. So the board is
    up on every section, and **the list in the middle of the desk IS the case of loose
    type**: you drag a row out of whatever you are looking at and drop it into the paper
    beside it. There is deliberately no Baskı *section* and no tray of its own — either
    would put the paper somewhere you have to go to, which is the arrangement this
    replaced.
  - **It draws the two pages, not a form.** Kütüphane and Kahvehane side by side, each as
    the phone it is: the map band across the top, then the two columns with one empty
    rectangle per slot the reader will really meet — wide:narrow at the app's own 3:2, and
    Kahvehane mirrored, exactly as `.fb-mirror` has it.
  - **THE ONE RULE: A SLOT IS NOT A CHOICE.** Which slot a thing lands in is a fact about
    the THING — a story's own category, an evening's own date, a game's own name — exactly
    as "What each screen carries" states it. So a drop only ever answers *is this in the
    baskı*, never *where does it go*, and a slot that cannot take what is being dragged
    **goes dim** rather than accepting it and quietly rewriting the row. `baskiAccepts()`
    is the whole of that rule in one place, so the dim during the drag and the refusal on
    the drop can never disagree. The one exception is **Anket**, whose three boxes are
    positions rather than buckets (the slot IS the `edition_order`), which is why that
    column alone takes any poll in any of its three.
  - **A slot is a STACK.** One baskı can carry three İstanbul stories or three evenings on
    the same night, and the reader goes through them one at a time in the admin's own
    `edition_order` — chips carry ▲▼ to move one step.
  - **A SLOT IS NOT A GAME** (`db/game_night_slots.sql`). A night has **two slots, and an
    optional third** (`db/game_night_slots_v2_three.sql`, `GAME_SLOT_COUNT = 3` in admin.html
    and project.html); any game may stand in any slot, one game per slot. A night with its
    third slot empty is written as two (`writeGameLineup`), so a database without v2 still
    saves it. The home screen's row is always three equal places: slot 1 at the left, slot 2 at the
    right, and slot 3 BETWEEN them, where the Sözcü place stood (being a Sözcü is Sözcel's
    results screen now); a night with no third game shows that middle place dashed
    (`screenOrder`). With three games tonight's board cuts every hexagon into thirds in that
    same left-to-right order (`boardGames` → `paintHiveGamesStates`, each part an inline
    clip-path). The lineup is its own table
    (`game_night_slots`, `(game_date, slot)` PK, both rows always written, `game` nullable);
    a night with no rows falls back to Sözcel / Tümcel (`GAME_DEFAULT_LINEUP`, in admin.html
    and project.html alike). `writeGameLineup` then brings `game_day_toggles` in line —
    a game in a slot has no toggle row, every other game gets one — because
    `game-locks.js` and all three game pages read only the toggles. The Oyun column is the
    one `slotted` kind in `baskiAccepts`: any game, into an EMPTY slot. The Oyun section's seven-day
    calendar is the same switch seen a different way and writes the same table, so both
    re-read the other after a write (turning a game on there puts it in the first free
    slot, and refuses when both are full). A night is named for the day it began on, which is
    exactly what the baskı date already is, so `game_date == baskiDate` needs no conversion.
  - **A row says whether it is in the paper, and the BOARD is what says it**
    (`baskiWireSources`, `.baski-tag`). The tag is painted onto each list row rather than
    baked into that list's own markup, because it is a fact about the baskı *currently
    selected* — a row rendered before the date was changed would otherwise go on saying
    what was true of the old one. It used to print the refusal there too ("Kanca yok ·
    Soru yok") — **there is no gate left**: a story needed a question, then just a hook,
    and both are gone, so being written is the whole of being ready and the only thing
    left to decide is which paper it runs in. `baskiAccepts` still reads `warn`, which
    every kind hands back and the news now always hands back empty. The news card's own inline edition row is **gone** for the
    same reason: two controls doing one write is two answers to "how do I publish this".
  - **The sources are wired by a MutationObserver on the work area**, not by each list
    calling in — there are six list renderers and the seventh is the one somebody forgets.
  - **The countdown is the press bar's own clock**, written by the same `pressTick` — one
    timer for the desk, not one per surface. It is the same deadline said twice.
  - **One date names both pages, and each page says when it goes out.** The paper dated D is
    Kütüphane from sunrise on D and Kahvehane from sunset on D (see "Sunrise renews Kütüphane,
    sunset renews Kahvehane"), so there is no half to pick — there used to be, a pair of
    Sabah postası / Akşam gazetesi buttons under the date, and it went with the news's evening
    half. What each page's heading carries instead is its own press time and where it stands
    (`baskiPageWhenHTML`): *yayında*, *sıradaki*, *ileride* or *geçti* — by day, today's
    Kütüphane is out and today's Kahvehane is next.
  - **The date is pickable, and setting a paper other than the next one out is said out
    loud.** Ordinary thing to do; not noticing you are doing it is the mistake, since the
    three `*_current_edition` resolvers hand the reader the newest edition at or before that
    side's own day.
  - **Every write re-reads the whole board.** Nothing is patched optimistically: a curation
    screen that can disagree with the database is the one thing this may never be.
  - A narrow desk loses the board before it loses the work — the press bar still says what
    the edition is missing.
- **THE DESK — three columns, and they never change.** The sections stack down the far
  **left** as a rail; the **work area** is in the middle; and the **baskı board** stands on
  the right. The rail is grouped by **what a thing IS** — the seven kinds that go into a
  paper (Haber · Olay · Etkinlik · Oyun · Anket · Mektup), then the place-groups that
  are genuinely about a place (Kütüphane · Kahvehane · Kişiler · Hane). It used to be grouped
  by WHERE a thing shows up, which is the reader's question rather than the editor's: nobody
  sits down to change Kütüphane, they sit down to write a haber or to set tonight's paper.
  The rail used to be a bar across the top that scrolled sideways — fourteen tabs never fit.
  Stacked, they are all readable at once. All of it is stated once in the page's own
  `<style>` ("THE DESK"); nothing here is shared with the site's stylesheets.
- **A section is its LIST, and pressing a row opens the thing you pressed.** The editor used to
  be a permanent left-hand column that was a blank form nearly all the time — half a screen
  making room for writing nobody was doing. It is a **drawer** now (`.md-editor`), off-screen
  until a row is pressed or "+ Yeni" is, and the list reads the way the site reads: the red
  kicker, the headline, the line under it. The button that said "Düzenle" is gone from every row
  whose press now does exactly that; the row's *other* actions (Arşivle, Sil) are not what the
  press does and stay, quiet until the row is under the pointer.
- **The drawer MOVES the form's own nodes; it never rebuilds them.** `deskBuildDrawer` takes the
  editor panel apart into head / body / foot and puts the panel's existing children back into
  the middle — so every id, every listener and every `document.getElementById` in the rest of the
  file still finds exactly the field it always found. The head carries the form's **own**
  `.panel-title` node (the one that says "Add New Event" or "Editing Event", which the page
  writes to), and the foot carries its **own** action row, standing on the floor where it cannot
  scroll away from the thing it commits. `DESK_MD` at the bottom of the script is the whole
  configuration: which row actions open it, which button means "blank", where the action row is.
- **Nothing knows what any form saves.** A save says so by turning its own status line green
  (`.status-msg.ok`) — the one signal every one of these forms already gave — so that is what
  closes the drawer and prints the toast. Adding a section means adding a line to `DESK_MD`.
- **Writing a thing should not be a scroll**, which is the point of the whole rearrangement. The
  fields are grouped (`deskWrapFields` — a label and everything under it up to the next one,
  stopping at anything carrying a label of its own) and laid two across; the long explanations
  each form carries fold into one line (`deskFoldHints`); and the fields that are real but are
  not what you came to write — the id, where an olay's paper hangs, which seri — fold under
  **Gelişmiş** (`deskFoldAdvanced`). Nine of the ten editors now open with nothing to scroll at
  all; Olaylar, which carries a map picker and a 28-country checklist, went from ~810px of
  overflow to ~80.
  - One trap: at the moment those three run, the drawer's body is **detached**, so they must ask
    `inner.querySelector('#id')` — `document.getElementById` returns null there and the fold
    silently does nothing.
- **A card is a headline; everything under it is FOLDED.** Gelişmeler, Anketler, Kaynaklar,
  Bölümler and a country entry's Zaman Akışı are each a whole editor, and five of them standing
  open at once turned a list of twenty stories into a page nobody could scan — the one thing a
  list is for. They are `<details class="sources-block">` now, shut by default, so a story at
  rest is its kicker, its headline and the count behind each fold. An olay's board settings
  (which countries it lights, where its paper hangs) fold with them: the line is **content stays,
  editors and settings fold**, which is why a story's own body and an olay's parties line are
  still printed.
  - Which folds are open is remembered in `OPEN_BLOCKS`, keyed by card and block, because every
    one of these lists rebuilds its own `innerHTML` after each add — a fold the admin had just
    opened to type into would be shut again by the very save that proved it worked. The key is
    remembered rather than the element, since the element is gone by the time the answer lands,
    and the listener is a single capture-phase one on `document` because `toggle` does not bubble.
- **A story can be moved into another story's Zaman Akışı, and moved back out.** The connection
  between two stories is usually noticed *after* both have been posted — that is what news is —
  so neither the feed nor a timeline may be a place a story is stuck in. **Akışa Taşı** on a card
  folds that story into another one's timeline; **Taşı** on a timeline entry moves it to a
  different story, or (the picker's first option) lifts it back out as a story of its own. Every
  one of those is undone by doing the opposite.
  - **It needed no migration.** `news_id` is an ordinary column on `breaking_news_updates`,
    `_sources` and `_polls`, and the admin already holds UPDATE on all three — so moving is
    re-pointing a foreign key, not copying rows about. Only `breaking_news_countries` is
    different (a tick list with insert/delete and no UPDATE, `db/breaking_news_countries.sql`),
    so the countries the target does not already name are inserted and its own ticks are left
    alone.
  - **What hangs off a story goes with it.** Folding one in carries its own timeline, its
    sources, its polls and its countries across *before* the story row is deleted, so the cascade
    takes nothing with it. A story that already has a timeline needs no entry of its own — its
    current headline already IS its latest entry — and one that has none becomes a single entry
    at its own `created_at`.
  - **The receiving story keeps its own first headline** (`seedNewsTimeline`, extracted from
    `addNewsUpdate` so there is one implementation): the first entry of any Zaman Akışı has to be
    that story's own original post, or the headline it started as is lost the moment it grows a
    second one.
  - **A story's headline is its latest entry, so anything that changes a timeline re-derives it**
    (`resyncNewsHead`) — otherwise a story goes on showing a headline that now lives somewhere
    else. That function deliberately does **not** bump `updated_at`: that column is what puts a
    story back on top of every reader's deck (see Kütüphane's `dunya_dealt_<uid>` rule), and
    re-filing is a correction to the record rather than a development in the story. Only a move
    that genuinely gives the target a *newer* headline bumps it — the same backdating rule
    `addNewsUpdate` already follows.
  - The picker is filled when it is opened, never with the card (`ensureMovePicker`): "Tümü"
    renders up to 300 stories, and a select of all of them inside each of them is 90,000 options
    nobody asked to see. Same rule as `ensureCardCountryPicker`. It offers what the list has
    loaded, so reaching an older story means switching to "Tümü" first.
- **ONE PAPER A DAY.** The paper dated D goes out whole at the midnight D begins and stands for
  24 hours. The desk's two clocks are `deskToday()` and `deskNextPaper()` (tomorrow's date and
  tonight's midnight); it never asks `IstDate.nextEdition()`, which still knows how to answer in
  sun terms. The baskı board opens on tomorrow's paper (the one the press bar counts down to), and
  **Bugün** / **Yarın** beside its date jump between the paper out now and the next one
  (`baskiState`: live / next / ahead / behind).
- **The board draws the HOME SCREEN** while `BASKI_HOME_SCREEN` is on (project.html's
  `HOME_SCREEN`): one page, "Ana ekran", with seven day-boxes for the week's evenings
  (`BASKI_EVENT_DAYS` = project.html's `HOME_DAYS`, labelled Bugün, Yarın, then the weekday) and
  the two game slots side by side at its foot. The three-lane strip's two pages are still in
  `BASKI_PAGES` for the day it comes back; a column whose section is parked is left out either way
  (`baskiPagesLive`, `BASKI_KIND_TAB`), and its kind is not even fetched.
- **THE PRESS BAR — the deadline, and what is still missing from it.** A desk's first
  question is never "which section am I in", it is "when does this go out and is it
  finished". So the band under the masthead answers both, on every section, and never
  scrolls away: the edition being set, the time left to set it, and one **forme** per thing
  that edition needs — each pressable, each landing on the section that fixes it.
  - **The deadline is MIDNIGHT.** The bar always reads "Yarının sayısı · <date> · 00:00 (gece
    yarısı) · 24 saat durur" and counts down to tonight's midnight. (It used to be the sun —
    sunrise renewed Kütüphane, sunset renewed Kahvehane, two press times a day, a forme per
    side drawn dashed when its side was not next. All of that is gone from the desk.)
  - **It re-aims itself.** The tick re-asks `deskNextPaper()` every second rather than holding
    the instant it started with: an admin leaves this page open for hours, and at midnight
    the bar has to start counting to the next paper — and re-run the check.
  - **A forme whose section is parked is not on the bar at all** (`adminTabParked(f.tab)`): a
    red forme for a column the reader never meets is the desk reporting a slot nobody will
    ever see empty.
  - **THE ONE RULE FOR A FORME: it asks exactly what the reader's own loader asks**, against
    the same tables with the same filters. A forme that invents a looser question is worse
    than no forme at all — it is the desk reporting an edition ready that the reader will
    open and find empty. So Haberler resolves `news_current_edition()` and buckets by
    `edition_date` + `archived_at is null` exactly as `loadHaberlerActorAt` does (a district
    story is İstanbul here too); Etkinlikler asks `homeCityEvents`' own question — the paper
    in force, the week from the paper's own day — and is red only for a week with nothing on
    (a day without an evening is just a map with fewer dots); the day's word and puzzles are
    keyed to the game's day, which is what `ctx.date` is.
    Where project.html's loader is the authority, the comment on the check names it.
  - **Four states, and the middle one is the point.** `ok` is set and deliberately quiet — a
    desk full of ticks should read as nothing left to do, not as a wall of decoration.
    `miss` is red and means *the reader will meet an empty slot*. `na` is dashed: a game that
    is not in either of the day's two slots. `warn` is the one worth having: a night whose Sözcel word nobody chose (the
    server picks one from the pool at play time, so it is not broken) or a front page that
    is a **holdover from an earlier day** — `news_current_edition` holds the newest edition
    at or before today, with no timer and no forced rollover, so an editor can go a week
    without noticing they never set a new one. Only `miss` counts toward the verdict.
  - **Gece is the lights coming on here too.** The formes and the verdict are **lit
    surfaces** (see "the lit tier" in frames.css) — not decoration, legibility: after sunset
    the palette walks `--ink-red` a long way down its own hue so the fire still reads on the
    night street, which on a small chip leaves the house red a near-black smudge and makes
    `miss` and `warn` all but indistinguishable. Telling those two apart is this bar's whole
    job. Each forme re-points `--paper`/`--paper-card`/`--ink-red` at
    `--lit-hi`/`--lit`/`--lit-red` on itself, so everything inside reads against the paper it
    is standing on without naming it; by day every one of those is an identity and the desk
    renders byte for byte as it did. The **countdown digits are left on the street** with the
    ordinary `--ink-red`: they are type on the bar rather than a lit surface, and `--lit-red`
    on street paper is the 1.32:1 mistake that token's own note warns about.
  - **A forme is a door, and it goes through the rail's own button** (`tab.click()`), never
    the section's loader — so the active mark, the drawer it shuts and the phone it re-aims
    all happen exactly once, in one place. Adding a forme is adding one entry to
    `PRESS_FORMES`: the editions it is true of, the section that fixes it, and one check.
  - **A check that throws says so** ("Bakılamadı") and counts as missing. A query that failed
    is not an edition that is ready — and a press bar that goes blank because one of seven
    queries failed is a worse failure than a forme admitting it could not look. The checks
    run in sequence rather than in parallel, deliberately: they share a context (the night's
    game toggles every game forme reads, the news fetch the depth forme rides rather than
    re-fetching, so the two can never count different sets of stories), and the order in
    `PRESS_FORMES` is what fills it.

- **The six kinds, and what each one is.** They are the rail's first group and the reason it
  is grouped that way at all:
  - **HABER** (`breaking_news`) — something that happened. Reaches the reader only through a
    baskı; its slot is its own category (İstanbul / Türkiye / Dünya). A district story
    (`neighborhood` set, no `category`) is İstanbul for that purpose.
  - **AKIŞ** (`breaking_news_series`) — a label laid over separate habers so a developing thing
    stays traceable through its earlier posts, and **the one thing on the site a reader can
    subscribe to or refuse** (`news_series_verdict`, `db/breaking_news_v4_akis.sql`). It used to
    change nothing for the reader beyond a story's own Zaman Akışı (`fetchSeriesSiblings`);
    now a story that belongs to one is thrown **AKIŞTA KAL** (right) or **YETER** (left), and a
    left throw takes every later haber in that seri out of that reader's column for good. That
    is why writing the seri well matters: it is the unit a reader opts out of.
    - **EVERY HABER IS IN ONE, and a story on its own is an akış of one.** Posting with the
      akış left blank does not write `series_id = null` any more — it opens an akış under
      that story's own headline and assigns it, before the story row is written, so a story
      can never exist without one. Adding a **gelişme** to a story is what makes that akış
      worth its name; until then it stands alone. The reader's YETER needs something to
      refuse, and a story with nothing behind it has nothing.
    - **It is not a section of its own.** It was the rail's second entry, which put the
      akışlar somewhere an editor had to GO to — and nobody sits down to manage akışlar, they
      reach for one while writing the haber standing next to it. It is a fold over the
      Haberler list now (Akışlar), and the story's own form picks from the same set. The
      **edit** form's blank option is built separately and reads "Akıştan çıkar", because on
      a story that already has one it can only mean taking it out — the post form's blank
      means the opposite, and one row borrowed from the other promised the first while doing
      the second.
  - **OLAY** (`world_events`) — the thing all of them are about, running for years. Several akış
    belong to one olay. Its own board on Kütüphane (see "OLAYLAR"); not part of the baskı.
  - **MEKTUP** (`library_letters`) — a letter written by a real person, sitting in the postbox
    until it is opened. **It is ADDRESSED now** (`audience`, `library_letter_neighborhoods`,
    `db/baski_v1.sql`): everybody, or only members whose CURRENT district is one of the ticked
    ones. Until that column every letter landed in every member's postbox, which is the one
    thing a letter is not. `'all'` is what every letter written before this is and stays, so a
    database that has not run the migration and one that has behave identically for old rows.
    A letter addressed to no district at all is refused at the form rather than saved and
    wondered about.
  - **ETKİNLİK** (`events`) — something scheduled to happen. Reaches the reader only through a
    baskı; its slot is its own date.
  - **OYUN** — a game. No fixed schedule; what is on tonight is dragged in.
- **Everything is entered and listed in TÜRKÇE | İNGİLİZCE, side by side** (`bilingualHTML`,
  ".bilingual" in the stylesheet). Stacked, a row with no English half looks exactly like one
  whose English half is below the fold — which is precisely the question the admin is asking of
  that row. Side by side, an empty column is empty from across the room. One implementation for
  every list that carries both halves, never restated per section. `events` grew its own
  `title_en`/`description_en` for this (`db/baski_v1.sql`), on the same terms
  `db/breaking_news_v2_bilingual.sql` set: Turkish required and the default, English used only
  where the reader is in English AND that half was actually written.
- **The phone is the live site, not a picture** (`#prev-frame`): the same origin and therefore
  the same session, drawn at 390×844 and scaled to whatever room the column has, so the page
  inside lays out at the width a real phone reports rather than at the width of a narrow panel.
  Picking a section aims it at the page that section changes — until the admin picks a page by
  hand, at which point the rail stops steering it. It is a whole second copy of the app, so it is
  not loaded until it is actually being looked at, and it is the first thing a narrow desk loses.
- Full CRUD for articles: select neighborhood, enter title/summary/URL
- Account management: create and assign user accounts to neighborhoods
- Filter articles by neighborhood
- Edit/delete with inline form population
- **Kahve tab** is the only place the Kahve Endeksi (`coffee_prices`) is edited: pick a
  district, enter venue + price, and the list on the right (filterable by district,
  cheapest first) edits/deletes existing entries. Kahvehane renders the index read-only.
  Two optional per-venue nuances make the index behave like a live market board rather
  than a printed list (`db/coffee_prices_v3_live.sql`, evaluated by `coffee-index.js`):
  **Opening Hours** (a weekly schedule; outside it the venue drops out of the ranking on
  Kahvehane) and a **Scheduled Discount** (a cheaper price on chosen weekdays inside a
  time window — "Jay's is cheaper until 18:00 on weekdays" — applied and withdrawn by the
  clock, with nothing to switch off by hand). Leaving Opening Hours off means "hours not
  recorded", which keeps the venue listed around the clock — the behaviour of every row
  entered before this existed. A live preview under the form shows what the venue being
  edited is doing at this exact minute, and each row in the list carries the same read-out
- **Olaylar tab** curates the world events (`world_events`) Kütüphane's middle box opens —
  the olay itself (including its own colour and where its paper hangs) on the left, and on the
  right a list whose every card carries its own chapter editor, oldest chapter first, each with
  a room for its own lead photo. See "OLAYLAR — the world events themselves" below for what an
  olay is and how it differs from a seri and from a country hikâye
- **Oyunlar tab** combines all three games' admin panels in one place: a shared per-day
  on/off board (next 7 days × Sözcel/Tümcel/Bulmaca, backed by `game_day_toggles`) at the
  top, then sub-nav pills to switch between each game's own management panel (Sözcel sözcü
  assignments, Tümcel puzzle editor, Bulmaca which has no manual content — puzzles are
  generated, so its panel is just a pointer back to the on/off board). There used to be a
  **Sorular** panel here too, for the question asked between two games — that whole
  mechanism is gone; anything the site wants to ask its members goes through Anket
  (`neighborhood_polls`) now, curated from the İlçe Anketleri tab. Toggling a game off
  for a day locks it site-wide for that day (enforced by `game-locks.js`, see Database Schema above and Assets/coding conventions below).

### `kahvehane.html` — Coffeehouse (RIGHT page, zoom IN — the local, interactive side)
- Istanbul district map with mahalle-level picker
- **Two buttons stand in the two top corners** (`.corner-boxes`), the same pair Kütüphane's
  Makaleler/Posta Kutusu boxes are: the **Kahve Endeksi** on the left (`#coffee-box`, see below)
  and the week's **Skor Tahtası** on the right (`#scoreboard-box`)
- **The band under the map holds the events deck and the game picker**: the city's events in its
  bottom-left corner (`#events-deck`), the day's three games in its bottom-right one
  (`#game-picker`). On a phone `#main-site` is two equal columns in row 2 — `.col-left` holds the
  events (the mayor's card and the parked comments inside it stay hidden), `.col-right` the games.
  The games used to be a deck here too — the three games with a question in each joint, one card
  in front of you at a time — but that whole sequence is gone: **Sözcel, Tümcel and Çengel are
  independent now**, playable in any order, with the only lock left on any of them being the
  admin's per-day off-switch (`game_day_toggles`, `game-locks.js`). What stands in the corner is
  the same static three-tile picker the desktop layout always used (`.game-link` × 3, kickered
  1./2./3. OYUN as plain step numbers, not a gate)
- The **neighborhood comments are parked**, not deleted: their column belongs to the index and
  where the comments belong is still an open question, so the feed, its composer and everything
  driving them stay exactly as they are behind `const COMMENTS_ENABLED = false` plus `hidden` on
  `#discussion-section`. Turning both back on is the whole of re-enabling it. Comments are still
  posted only to your own neighborhood (RLS enforces it)
- This is where the NYTimes-like games live, there are three of them:
  - Sözcel: Turkish Wordle
  - Tümcel: Turkish quote-fragment Connections (replaced Bağlantılar)
  - Bulmaca: Turkish crossword
- The games change every day; scores and scoreboards are tracked (`game_results`)
- **The three games are independent — Sözcel, Tümcel and Çengel can be played in any order.**
  There used to be a sequence here (a question in each joint, `daily_questions`/`question_answers`,
  with Tümcel and Çengel locked until the one before them was answered) and, on a phone, a DECK
  that dealt the games and their questions as cards. Both are gone. The only lock left on any game
  is the admin's per-day off-switch (`game_day_toggles`) — a game switched off is not a step the
  reader has left to take, so its tile is locked exactly as before, and `IstGameLocks.offGamesToday`
  (`game-locks.js`) is still how a page checks that. The three tiles print `games.step1-3` as plain
  step numbers (1./2./3. OYUN) — they say where each game sits, not an order the reader is held to
- **The events are a deck in the other corner** (`#events-deck`, `loadKahveEvents`,
  `event-interest.js`) — the same object as the games beside it and as Kütüphane's news, in the
  same terms: cards laid on top of each other, only the front one live, the depth `nth-child` and
  nothing else, dealt by being *thrown* rather than by being opened. An event card is a news card
  too: kicker (the district — this page has a map, so the word has something to point at), the
  event as the headline, when it is under that. The deck is the **whole city's**, never the
  district the map is scoped to: an event is a reason to cross town, and a list that quietly shrank
  to the district under the reader's thumb would be the app talking them out of exactly that. **The
  corner is never blank**: the two empties still say different things — a deck the reader emptied
  themselves is told so and pointed at the door, a city with nothing on says exactly that
  (`events.none`) — but both say it inside the same dashed frame (`deckFrameHTML`), because a
  corner with nothing in it at all reads as the deck being broken rather than as there being
  nothing on. Kütüphane's news column still goes blank when there is no news: that is a whole
  column over a map, and an apology printed across it is a bigger object than this one
- **What the throw means here is a verdict, not "next"**: right is **İlgimi çekti**, left **İlgimi
  çekmedi**, stamped on the paper as it goes (`.ev-swipe-cue`) so nobody gives a verdict they never
  saw. **And the throw is the only way to give one** — there is deliberately no row of buttons on
  the page: it is the one thing this page asks of the reader, and a page carrying both says the
  gesture is the shortcut and the buttons are the real way, which is the wrong way round. It is
  also the gesture the news deck and the question cards have already taught. A desktop reader has
  no finger, so there the mouse drags the page itself (`wireEventPageSwipe` binds both, one set of
  three steps behind them). What is thrown right is
  what Hane prints beside the petek — so the two pages are one move: you sort the city's calendar
  on the local side, and what you kept is waiting for you in the middle. That is the mall stairway
  in its smallest form: the member who came for the games walks the whole city's calendar on the
  way, and leaves with the two or three evenings that were actually theirs. The verdict is kept per
  member in `localStorage` (`ev_interest_<uid>`), the same store the news deck's dealt list is and
  for the same reason — a verdict is the reader's own working state, not something anybody else is
  entitled to read. `event-interest.js` is its own file because both pages need it and the two
  share one document under router.js, where a copy in each page's script is a copy that drifts
- **A card opens into the band, not over the map** (`#event-overlay`, `openEventPage`,
  `growEventPage`) — the same object, and the same argument, as Kütüphane's news page: the page
  lights the event's district on the map above (`lightMapDistrict`), and a sheet rising over that
  map would cover the very thing it had just lit. So on a phone the tapped card *grows* into the
  whole band — both halves, its own and the games' — off a `clip-path` measured from the card's own
  box, and folds back into it on the way out. Head / body / foot, only the middle scrolling. On
  desktop there is no band and no map to protect, so it stays THE sheet
- **The band under it goes quiet, and so does everything but the city** — the same tint the Kahve
  Endeksi and the Skor Tahtası rise with (`.ist-sheet-dim`), which stops at the hero line and is
  then painted over the map by the map's own traced overlay, with the districts punched out of it
  (see THE sheet's own section). Here the tint takes no taps at all: the whole band is
  the page, so there is no backdrop left to press, and the map above has to stay live
- **The direction is the answer**, exactly as on a news story: right is the first option, left the
  second, and the option is stamped on the card as it goes (`.q-cue`) so nobody answers a question
  they never saw. The two buttons say the same thing for a mouse. Tümcel stays locked until the
  question after Sözcel is answered, Bulmaca until the one after Tümcel is (`game-locks.js`) — this
  is the mall-stairway principle in its smallest form: a member who came only for the games still
  says what they think on the way to the next one. Answering prints back one number — how many
  other people answered the same — and no names
- **Desktop has no deck**, the way the news column there is a list rather than a deck: the three
  tiles all print, and the question card simply stands above the tile it is holding shut. Because
  the phone deck's depth is `nth-child`, a card taken out of it is removed from the DOM rather than
  hidden — a hidden child still counts, and one left in place would push the next card past the
  rule that stops drawing them
- The **coffee price index** (Kahve Endeksi, `coffee_prices` table) opens from **the top-LEFT
  corner button** (`.corner-boxes` > `#coffee-box`) as THE sheet (`#coffee-overlay`), which
  is where `#coffee-index-panel` itself now lives: the cheapest cup of coffee per venue, in the
  district the map is scoped to or all of İstanbul. It stood open as the left column for a while;
  it is a destination again, because what the band under the map is *for* is the day's games — a
  member who came for the games walks past the whole city on the way, which is the point, and the
  board is one tap off that path rather than half of it. Still **one** surface, not two: the same
  panel node, the same ids, the same board, wherever it is standing. It keeps its own overlay
  rather than sharing `#kahvehane-detail`, whose body `openDetail` paints over wholesale for the
  politician card. Scoping still follows the map even while the sheet is shut, so opening it never
  shows the wrong district. **Read-only for everyone** — the index is curated from the admin portal only
  (admin.html's "Kahve" tab), and RLS allows writes to the admin alone
  (`db/coffee_prices_v2_admin_only.sql`)
- The **weekly scoreboard opens from the other corner** (`#scoreboard-box` → `#scoreboard-overlay`,
  THE sheet). It needed a door of its own because the games are **fleeting**: a game card is dealt,
  played and inked over, and the board only ever surfaced as the desktop panel that slides in over
  the discussion feed *while a game is open* (`.game-score-slide`, >1240px) — so on a phone the
  score a member had just earned was nowhere to be seen the moment they finished. There is still
  **one** board and not two: the single `#scoreboard-board` node is moved into the sheet on opening
  and put back into `.game-score-slide` after it closes, so every `#scoreboard-*` id
  `loadScoreboard()` targets stays exactly one element wherever the board is standing. It re-reads
  on each opening (a week rolls over while a page stays open) and follows the map's scope, the same
  rule the index follows

- The index is a **live board, not a printed list** — it is meant to be accurate about the cup
  you could go and buy right now, the way a market board is accurate about a price. A venue
  outside its opening hours drops out of the ranking and sinks to the bottom of the board,
  dimmed and labelled "Kapalı"; a venue inside a scheduled discount window trades at the
  discounted price, re-ranks accordingly, and snaps back when the window ends. Both are
  clock-driven, so the board re-ranks itself on a timer off the already-fetched rows — no one
  edits anything for a shop to close or a discount to expire. The evaluation lives in
  `coffee-index.js` (shared with admin.html so its preview matches exactly); the schema is
  `db/coffee_prices_v3_live.sql`
- Rows print **no district name and no date** — hovering a row highlights the district it is in
  on the map instead (the same `.hover-active` tint the map's own hover uses), which keeps the
  board terse and answers "where is this" with the map rather than more text. Hovering also
  nudges the row toward the map (`translateX(-4px)`), matching `.game-link` and the scoreboard
- **Clicking a row drills the board into that venue**, in place, with a back link — the same
  move on every screen. Nothing slides in over anything and nothing rises on top of it: you tapped
  a line in a list and the list became the thing you tapped. Built by `renderVenueHTML()`. The panel carries the venue's live price and status, its week's
  opening hours (today's line inked), and **`coffee_comments`** — the members' half of the
  index. The venue's district stays lit on the map for as long as its panel is open, and the
  panel's live block re-renders on the same 30s tick as the board without disturbing the
  comment list or a half-typed comment

### `kutuphane.html` — Library (LEFT page, zoom OUT — the Turkey/national side)
- Turkey map; **all the news**, articles, shelves, letters (Posta Kutusu), politicians, TBMM chart
- **Every breaking story is here now**, in the left-hand column (`#dunya-news-feed`, still named
  for the Dünya feed it grew out of): İstanbul, Türkiye, the districts and the world in one feed,
  each card kickered with its own category. Hane used to carry the first three; there is one place
  on the site where the news is
- **The feed is a deck on a phone, not a list.** The newest story stands on top, the rest behind
  it, and the depth is `nth-child` and nothing else: every card sits in the same grid cell of
  `#dunya-news-feed`, and the two behind are pushed up and back a step so their edges show.
  Promoting the next story is *removing the front node* (`dealDeckCard`) — the ones behind
  transition forward on their own instead of being re-rendered there. The order is the deck's own
  rule, not the query's: `undealtNews()` sorts by `updated_at` itself, so the newest story is on
  top by construction. Past the third card the
  picture stops changing; the rest stay in the DOM (the desktop column still prints the whole
  list, and the fourth has to be standing ready) but are not drawn. Only the top of the deck takes
  a tap. Desktop keeps the scrolling list
- **A story leaves the deck by being swiped, not by being opened** (`wireNewsPageSwipe`,
  `dealNewsPage`). The arrow at the top of the page puts it back on the deck; a throw left or
  right is done with it, and the deck advances *behind* the page while it is still flying out, so
  the next story is already standing there as the paper clears. Where the story is asking
  something — the newest `breaking_news_polls` row the reader hasn't answered — the direction is
  the answer (right is `option_a`, left is `option_b`) and that option is stamped on the page as
  it moves, so nobody answers a question they never saw; a story with nothing open to answer
  swipes away just the same, unstamped
- **A story that has been dealt with comes back only when it has actually moved.** What is kept
  per member in `localStorage` (`dunya_dealt_<uid>`) is not "this story is done" but the story's
  own `updated_at` *as thrown* — so a gelişme landing on its timeline (which bumps
  `breaking_news.updated_at`; a deliberately backdated one does not, see `addNewsUpdate` in
  admin.html) puts it back in the deck, and back on **top** of it, because the deck is ordered by
  that same column. A story that has not moved stays gone. The store is pruned to the stories
  still in the 72h window, and the earlier stampless format (a plain array) is migrated on the
  next fetch by stamping each entry with the story as it currently stands. A deck that refills
  itself on every reload is one nobody can reach the bottom of, and reaching the bottom is the
  point — the empty deck says so and points at the door
- **A story opens into the band it was lying in, not over the map** (`#news-overlay` /
  `#news-page`). On a phone the tapped card *grows* into the whole strip between the hero line and
  the tab bar — run by `growNewsPage` off a
  `clip-path` measured from the card's own box — and folds back into that card on the way out. It
  is deliberately not the pulled sheet the rest of this page uses: a story lights the countries it
  is about (`setNewsCountryHighlight`), and a sheet rising over the map covered the very thing it
  had just lit, so the reader had to drag the page back down to see it. The page's two sides are
  measured off the feed's own content box (`measureNewsPageBand`) so it comes out of the card with
  its edges already on the card's edges; the map above stays live and untouched, and touching a
  country there opens that country over the top (`initNewsPage` watches `#reader-overlay` and folds
  the story away). On desktop there is no band and no map to protect, so it stays THE sheet
- **The lit countries breathe while the story is open** (`.country.news-active`, a slow 1.9s
  pulse in fill and stroke). A static tint says "these are selected"; a pulse says "this is what
  you are reading about, up there, now" — the one thing the page down in the band cannot say for
  itself, being nowhere near the drawing. Slow and even rather than a hard blink: the map is
  hand-drawn scenery, and a flashing shape over it reads as an alarm. Every shape of every country
  in the story takes the class in the same frame, so the whole story pulses on one beat instead of
  as a set of places that happen to be lit; `prefers-reduced-motion: reduce` holds it lit
- **A card presses like a button**: it gives under the finger (`.pressing`, scale 0.955) and pops
  past its own size when released (`.released`, a keyframed 1.022 — the travel is too small for a
  springy easing to overshoot visibly), which is the first frame of it growing into the page. It
  replaced a sideways `:hover` nudge, which a touch screen cannot take back: the tapped card was
  left sitting 6px off in plain view behind the page it had just opened. The press is a class
  driven by pointer events (`wireCardPress`) for that reason — `:hover` and `:active` both stick
  after a tap on iOS — and only a real `pointerup` pops, so a flick down the feed doesn't
  announce a press the reader never made
- The page is **head / body / foot**, and only the middle moves: what the story is (kicker, age)
  on the top line, the story and its Zaman Akışı scrolling in the middle, and where it is
  happening on the bottom line — the caption to the highlight burning on the map right above it —
  with the sources at the other end of that line, opening as a drawer that slides up to it. The
  two lines are furniture rather than sections because the band is short and those are exactly the
  two things that must not scroll away. A story reached by touching the *map* is a different route
  and keeps its own page in the reader sheet (see `openCountryEntryReader`); the objects printed
  inside either — sources, the timeline, its polls — are one set of rules
  (`:is(.article, .news-page)`)
- **Two small buttons on the line under the profile bar**: **Olaylar** in the left corner and
  **Posta Kutusu** (with its unread badge) in the right. They used to
  be full-width cards stacked down that column; the column is the news column now, so what is left
  of them is the smallest thing that still reads as a door. On a phone they are pinned there
  (`position: fixed`) over the map rather than being a grid track of their own
  (`justify-content: space-between` across the line is the whole of the geometry). The strip
  between them
  is map, so it takes no taps (`pointer-events: none` on the column, `auto` on the buttons) or it
  would swallow every touch on the districts under it. **Makaleler is parked**, not deleted: the
  shelves, their reader and `openLibraryShelvesSheet` are untouched behind a `hidden` on its box,
  the way Kahvehane's comments are parked behind `COMMENTS_ENABLED` — removing the attribute is
  the whole of bringing it back (`.lib-box[hidden]` exists because the author `display: flex`
  would otherwise beat the UA stylesheet)
- **A story is entered in both languages** (`db/breaking_news_v2_bilingual.sql`): the Turkish
  `title`/`body` stay required and are what every reader sees by default, and an optional
  `title_en`/`body_en` is used only where the reader's `language_pref` is English *and* that half
  was actually written — so a story translated by halves still reads in Turkish rather than going
  blank. `breaking_news_updates` carries the same pair, because a gelişme is part of the same story
  and a Zaman Akışı that reverts to Turkish half way down is worse than one nobody translated. One
  helper on each page that prints a story (`newsText(row, field)` in kutuphane.html and
  project.html) makes that choice; Kütüphane rebuilds the feed and the open page when the language
  changes. Both halves are entered from admin.html's Haberler tab (post form, edit form, and each
  gelişme's own form), and a story with no English half is labelled "EN yok" in the list.
- Everyone can read, like, and comment on articles
- Per the vision, this side stays *less* interactive than Kahvehane — reading and observing
  the national level, not peer-to-peer engagement about it
- The Dünya feed (`breaking_news` where `category = 'dunya'`) is **tied to the map**: the admin
  ticks the countries a story is about while posting it (`breaking_news_countries`, a join table
  — a story can be about Rusya *and* Ukrayna at once), and opening that story here lights every
  one of them on the phone map behind the sheet, which rests under the map so the reader sees
  where the story they just opened is happening. The story also names those countries under its
  body — on a desktop, where the world map isn't the drawing on screen, that line is the whole of
  it. Country names come off the map's own `data-name`, not a second fetch, so a story names a
  place with the same word the caption prints when you touch it
- Touching a country also **swaps the seat** the profile bar names (at this page's left end) to
  that country's leader — see the seat card's own section under Site-wide defaults. Deselecting (tapping the sea, or closing the
  country's page) puts the Cumhurbaşkanı back; `resetMapLabel()` is the one place that knows what
  "nothing is selected" means, so nothing else may clear the selection by hand
- **Touching a country opens a story, not a country** (`country_stories`, see its own section
  below). Countries that share one are lit together the moment one of them is touched, and open
  one page carrying all of their entries. What opens is a **news page, not a chapter**: the
  entries are the same `.article.openable` cards the Dünya feed prints, and opening one gives
  the same `.article` a story gives — kicker (the country the entry is filed under), headline,
  body, its Zaman Akışı, source. There is deliberately no second page type here; a story reads
  the way a news item reads. The one thing that is this page's own is its head: the hand-drawn
  arrow (`assets/back.png`, the same one the game pages use) alone in the corner, with the
  story's name centred on the top line and its one-line blurb under it — no worded back button,
  because the reader arrived by touching the drawing. `arrowHeadHTML()` builds it, and an
  entry's own page passes no title, so the arrow stands alone over the article exactly as it
  does on a Dünya story's page
- An entry can carry a **Zaman Akışı** (`country_entry_events`) — a chain of dated key moments,
  the way a `breaking_news` story grows `breaking_news_updates`, reusing that timeline's own
  `.timeline-*` markup and printed **newest first** just like it. The only difference is the
  stamp: a moment carries its date rather than its age, because these chains reach back to 1917
  and "109 yıl önce" tells a reader nothing. Curated from admin.html's Ülkeler tab;
  `db/seed/country_entries_seed.sql` and `db/seed/country_stories_seed.sql` hold the starting set
  (Rusya–Ukrayna, Putin Rusyası, Filistin–İsrail, Lübnan, Suriye, İran–İsrail, Karabağ, the
  closed Türkiye–Ermenistan border, Kıbrıs, the Ege, and Türkiye's own decade)

### The map is grouped into stories — `country_stories`

Nobody touches Ukrayna to read about Ukrayna. They touch it because there is a war there, and
that war is also Rusya. So the countries on Kütüphane's phone map are grouped into **stories**
(`db/country_stories.sql`): touching any member lights **all** of them and opens one page
carrying every member's entries. Five of them, and they are the reason the map is worth
touching at all:

| Story | Countries |
|---|---|
| Rusya–Ukrayna Savaşı | Ukrayna, Rusya |
| İsrail Cephesi | Filistin, Lübnan, Suriye, İran |
| Ermenistan–Azerbaycan | Ermenistan, Azerbaycan |
| Yunanistan ve Kıbrıs | Yunanistan, Kıbrıs |
| Türkiye | Türkiye, Ankara |

Four things about it:

- **An entry never moves; the reader's route to it does.** There is no content table here — a
  story's pages are the ordinary `country_entries` of its members, gathered into one list. Each
  card is kickered with the country it is filed under (FİLİSTİN, LÜBNAN, SURİYE, İRAN down one
  page under "İsrail Cephesi"), which is what makes the grouping legible rather than a merge.
- **A country belongs to at most one story**, enforced by `country_story_countries.country`
  being the primary key: the map must answer "what lights with this?" with one row, not with a
  set of candidates. A country in no story is unchanged — it lights alone, under its own name.
- **Being in a story is about what lights, not about what opens.** Ankara still opens the TBMM
  sheet (it is the only city drawn and the only route to the meclis from the map); Türkiye
  lights with it so the reader sees whose parliament they are opening. What a shape opens is
  decided in the map's click handler, and only there.
- **The groups are fetched on `mount()`, not on the first tap.** A tap has to light the whole
  story in the same frame it tints the shape it was aimed at, so it cannot wait for a round
  trip. Before the fetch lands — roughly the first moment of the page — a tap behaves the way it
  did before stories existed, which degrades legibly. `paintGroup()` in `initLibraryMap` is the
  only place `active` / `hover-active` are ever set, so neither can end up lit on half a story.

Which countries belong to which is structural and does not change with the news, so the admin
portal shows it read-only: picking a country in the Ülkeler tab prints the story its entry will
appear in, and every row in the list carries its story name. Editing the grouping is a
migration.

### OLAYLAR — the world events themselves (`world_events`)

The three things Kütüphane keeps about the world are easy to confuse, so: a **story in the feed**
is what happened (72 hours, then gone); a **seri** is a label laid over several such stories so a
developing thing stays traceable through its earlier posts; an **OLAY** is the thing all of them
are about. Rusya–Ukrayna Savaşı. Gazze. İran ve ABD. It is there on a day nobody posted, it
reaches back to 2014 when the newest story is from this morning, and a reader opens it to find out
what this whole thing *is* rather than what happened since Tuesday. Opened from the **middle box**
under the profile bar — which is a **switch**, not a door: it inks itself and stays inked, and
pressing it again puts Kütüphane back.

**It is a PINBOARD, and that is the one place on this page that is not printed paper.** Everything
else in Kütüphane is a newspaper — kicker, headline, column, rule — and that is right for the news,
which is a thing you *read*. An olay is a thing you *work out*: who is in it, what it touches,
which other olay keeps naming the same country. So each olay is **a piece of paper pinned to the
map**, with a hand-drawn line running from the paper to the place it is about, and the reader's eye
does the joining. Concretely:

- **The drawing is made in the map's own frame, and that is the whole trick.** An olay's PNG
  (`assets/olaylar/<id>.png`, see that folder's README) is **1080×1920 and transparent** — the size
  of `assets/map/kutuphane-map-mobile.png` and the viewBox of the traced country overlay — so the
  board can lay it straight back over the map at the same `preserveAspectRatio="xMidYMin meet"`
  and every stroke lands on the coastline it was drawn against. It is not a picture on a card; it
  is a sheet of tracing paper over the world. Change the size on either side and every drawing
  slides off. Dropped in by filename, with nothing to enter anywhere; `world_events.image_url` is
  only for a copy kept elsewhere.
- **The string is a stroke somebody drew, not a line the page computed.** An earlier version tied
  cards together by shared party and drew a sagging quadratic between them; the map made that
  redundant and worse — a hand-drawn line from Yunanistan through Kıbrıs to İsrail says the thing
  the computed one was only gesturing at. Each drawing arrives by being **wiped** across the map
  (a clip rect animated from no width), because a string is run rather than faded up. The rect
  carries its full width as an attribute too, so a browser that will not animate SVG geometry from
  CSS simply shows the finished drawing.
- **The paper is the only thing that takes a press**, and where it hangs is the author's own
  decision (`paper_x` / `paper_y`, `db/world_events_v3_paper.sql`), picked by clicking a mini map in
  the admin portal with the olay's own drawing laid over it. It has to be said rather than worked
  out: the line ends where the paper goes, and a stroke ending in empty sea looks exactly like a
  stroke ending anywhere else. The coordinate marks the **pin** — the paper hangs down from it
  (`transform-origin: 50% 0`), so a point picked at the end of a stroke means "the string is tied
  here". Two fallbacks, both a guess and both better than an olay nobody can press: under the
  drawing's own ink (`measureOlayInk` puts the PNG on a canvas at 1/8 scale and finds the first and
  last non-transparent pixel), and failing that over the ticked countries, off the map's own traced
  shapes (`olayCountryAnchor`). A tainted canvas (a page opened from `file://`) falls back the same
  way rather than throwing.
- **The papers are HTML, not SVG**, and placed through the board SVG's own `getScreenCTM()`. They
  hold two lines of type at a size that does not change with the screen, where anything inside the
  map's 1080-wide frame would be scaled down with the map — and taking the matrix off the browser
  beats a second copy of the `preserveAspectRatio` arithmetic that could disagree with it. They are
  re-placed on resize (`placeOlayPapers`), and two that would overlap slide apart.
- **Pulling a thread.** Reaching for a paper (hover, or the press on a phone) lights its drawing and
  its countries on the map, and drops every other drawing and paper back — the same move the map
  makes when a country is touched and its whole story lights. A quiet paper goes muted in the ink,
  never translucent: a see-through card over a map is mush.
- **Six drawings, and nothing scrolls** (`OLAY_BOARD_MAX`). The seventh olay is not behind a page —
  it is simply not on the board, and admin.html's list says `PANODA` / `PANODA DEĞİL` on every row
  so that is never a surprise. The real limit is the map: a world with a dozen strings across it is
  a mess rather than a board, so this is a number to lower when it starts looking like one, never a
  scroller to add.
- **The map IS the board, and this is not a sheet at all** (`#olaylar-layer`). Nothing rises from
  the bottom and nothing is opened: pressing the box **inks it** (`.lib-box-on` — it stays held
  down because it is the way back out), everything else on the page goes — the news column, the
  reading area, the other two library doors — and up to six olaylar are pinned **over the drawing
  of the world they happen in**, with the string run between them across it. It is the one
  background this page already had and the only one that means anything; the cork it was first
  drawn on said nothing. The exception to THE sheet is the same argument the news page makes: a
  sheet would cover the very thing this content is about.
  - The layer sits at z-index 5 — above the columns and the map overlay, below the profile bar and
    the tab bar, so the two bars stay in charge and the Olaylar box stays pressable.
  - A wash quiets the map (`.olay-scrim`) and its z-index is the whole trick: **1**, which is over
    the map photo (`.map-panel`, −1) and *under* the traced country shapes (`.map-svg-world`, 2).
    So the drawing is quieted while **a lit country burns through it at full strength**.
  - Which is what reaching for a pin does: it lights that olay's countries on the map underneath —
    the same breathing highlight a Dünya story lights — and an open dossier holds them lit. The
    shapes are drawn but take no taps while the board is up (`body.olaylar-on .country`).
  - It lives **inside `#ist-content`**, so a swipe to another page takes it away rather than
    leaving it hanging over Hane; the `body.olaylar-on` rules live in this page's own stylesheet,
    which the router disables on the way out, and `mount()` clears the class on the way back in.
  - **Desktop carries its own copy of the world map** inside the board (`.olay-basemap`), because
    the map behind this page is İstanbul's there, not the world's. On a phone it is hidden and the
    page's own map shows through.

One olay opens as the **dossier taken off the board** — the layer's content swaps in place, still
no second surface — and keeps the board's language rather than reverting to the newspaper column:
paper lying on the map, led by a **crop of the map around its own strokes** (the drawing is a
mostly-empty 9:16 overlay; printed whole it is a tall blank rectangle, so `paintOlayPageMap` crops
to the ink and puts the map back underneath), a stamp saying
whether this is still going, the parties pinned along one line (the same words the threads are
labelled with, met again), and its **chapters** run down a piece of string. This page is the one
thing here that scrolls: a chain of chapters has to.

**The chapters (`world_event_moments`) read OLDEST FIRST, and that is a deliberate reversal of
every other Zaman Akışı on the site.** A country entry's chain and a news story's gelişmeler are
feeds — the newest thing is the point, so they print newest first. An olay is not a feed, it is a
**story with a shape**: Gazze's 2023 is not where the thing began, it is the newest chapter of
something that reaches back through 1948, 1967 and 2007 — and a reader who only sees the last two
years is missing the chapters that explain them. So scrolling an olay's chapters moves toward the
present, the way turning pages does in an actual book (`worldEventChapters` sorts ascending; every
other Zaman Akışı on the site still sorts descending — do not "fix" this to match them). Each
chapter is dated, titled, can carry its own lead photo pinned above its text
(`world_event_moments.image_url`, `db/world_events_v5_chapters.sql` — styled like a note pinned to
the board itself, tilt and a red pin dot included) and its body can carry further `[[img::URL]]`
images inline, the same convention `library_articles` chapters use
(`db/library_articles_v7_inline_images.sql`) — deliberately the same object Makaleler's own
chapters are, because that is exactly what these are meant to read like.

**A rail runs down the chapters, and it is read literally as a piece of string with a bead sliding
down it** (`.olay-chapters-fill`, `wireOlayChapters`) — the board's own language, carried into the
page that came off the board. A pale track runs the full list; a coloured fill (the olay's own
colour, see below) grows from the top as the reader scrolls, continuously, so it reads as being
read rather than jumping. The **counter** ("3 / 8") and each chapter's node move chapter-to-chapter
instead, off a reading line a little way down from the top of the scroller
(`OLAY_READ_LINE`) — continuous position for the string, one whole chapter at a time for the
count. Reaching the physical bottom of the scroller counts every remaining chapter as reached even
if the reading line never physically crosses their headings, the same way finishing anything else
on the site by reaching its end counts as done.

**The app remembers where the reader got to, monotonically, per member** (`olayReadProgress` /
`olayWriteProgress`, `localStorage` keyed `olay_progress_<uid>_<eventId>` — same shape as
`lib_chapter_completed_<uid>` for Makaleler). Scrolling back up to reread the beginning never
erases it: only a chapter further than the one already stored is written. Reopening the dossier
later scrolls straight to the furthest chapter reached (only when that is past the first chapter,
so a first-ever open is never yanked anywhere), and the **board itself says so before the paper is
even pressed** — a paper whose olay has been started shows "3/8" beside its stamp
(`paintOlayPapers`), the same idea as the petek's `hive_member_status` printing how many stories or
games a neighbour has left: a fact about the reader, printed where they will see it before they ask.

Four things about the data:

- **It is not `country_stories`, and must not be folded into it.** That grouping belongs to the
  *map*: one story per country (the primary key on `country_story_countries` enforces it) and only
  for the 28 shapes that were drawn, because its whole job is answering "what lights when this is
  touched?" with exactly one row. An olay is not bound to the map — ABD is a party to one and is
  nowhere on the artwork, and İran is in more than one at once.
- **Who is in it is plain text** (`parties`), *not* derived from the countries ticked — a field
  that can only name drawn shapes would be lying by omission the moment ABD or Hamas is a party.
  It does double duty: it is what the board's **strings** are computed from and what they are
  labelled with, so writing it well is writing the board. The ticked countries
  (`world_event_countries`, a composite key, so a country may be in several olaylar) are folded in
  behind it, which is what keeps an olay whose parties line was left blank strung up anyway.
- **Whether it is still going is the one fact the list carries that a news list does not**
  (`status`, printed where a card prints its age: "2014 — sürüyor", "2003–2011"). An `ended_on` is
  cleared server-side of the form when the status is `ongoing`, so the list can never print
  "2014–2022 · sürüyor".
- **Ongoing olaylar are ordered by `sort_order`, not by what moved last.** A war does not stop
  being the biggest thing on the page because something smaller had a development this morning —
  and with only six places on the board, that order decides what exists.
- **Each olay carries its own colour** (`color`, `db/world_events_v4_color.sql`, a hex string,
  admin-editable with a plain `<input type="color">`). The board is the one surface on the site
  where the single house red gives way to several — four to six olaylar can be pinned to the same
  map at once, and their papers, pins and chapter rails have to stay tellable apart. Null (the
  common case until an admin picks one) falls back to that same red (`worldEventColor`). Pick it to
  match the drawing's own ink — `rusya-ukrayna-savasi`'s is the blue actually drawn in
  `assets/olaylar/rusya-ukrayna-savasi.png`, not an arbitrary blue.

Curated from admin.html's **Olaylar** tab (form on the left, the list with each card's own timeline
editor on the right — the same shape the Ülkeler tab has, because it is the same kind of object: a
page whose value is that somebody maintains its chain). `db/world_events_seed.sql` holds a starting
set — Rusya–Ukrayna, Gazze, İran ve ABD, Suriye, Doğu Akdeniz — deliberately thin, only the dates
nobody argues about, to be verified and extended from the portal. Four of the five have a drawing
on the board: `dogu-akdeniz.png` (Yunanistan, Kıbrıs and İsrail, and the line run between them),
`rusya-ukrayna-savasi.png`, `gazze.png` (one stroke out of Gazze south-west across Sina, its paper
pinned at the far end in the empty desert) and `iran-abd.png` (six strokes fanning between İran and
İsrail, its paper at the İran end of the fan). Suriye is the one still without one — its paper
hangs over its ticked countries in the site's own red until somebody draws it.
`db/world_events_gazze_iran_papers.sql` sets those last two papers and colours on a database the
seed has already been run against, without rewriting anything else. `db/world_events_v2_board.sql` adds the
`image_url` override the pinned drawings can use, and `db/world_events_v3_paper.sql` the two
coordinates that say where each paper hangs.

### `tumcel.html` — Tümcel
- Connections-style game where 16 sentence fragments must be regrouped into 4 quotes
- Replaced the earlier Bağlantılar game; that file has been deleted
- **The sentence bank** (`tumcel_bank`, `db/tumcel_bank.sql`; admin.html → Oyunlar → Tümcel →
  "Tümcel Bankası"): sentences already cut into four, put into a puzzle by pressing 1–4, least
  recently used first. Admin-only, reads included (they are future answers). **"Last used" is never
  stored**: `admin_tumcel_bank()` reads it off `tumcel_puzzles`. A trigger there files every
  sentence a saved puzzle carries into the bank and stamps its `bank_id` on the quote, so
  hand-typed and member-offered ones are counted too.
- **The puzzle's form works like Güncel's** (admin.html, `#tc-rows`): the four sentences as four rows, each saying
  what it is missing or when it was played before (`tcPaintTags`), and "Toplu yapıştır": a line per sentence,
  `Tür | a / b / c / d | tam söz | kaynak`, with the day on a line of its own if wanted. It stands on the next day
  with no puzzle, and after a save it says so if Tümcel is off in that day's calendar, with a button that turns it on.
- **It opens on a front page every time until the board is finished** (`introSays`, `game-intro.js`): the four kinds in
  their colours, what is found so far, OYNA. The tiles are dealt, and the first-time card asked for, once it is put away.
- **It moves and sounds like Güncel** ("THE MOVES" in tumcel.html): a tile picked rings a step higher, the
  four chosen hop one by one before the answer, right ones fly together into the solved box, a wrong guess
  shakes and breaks a heart. The guess is judged and SAVED before any of it plays (`checkGuess`, `busy`).
- It ends as every game does (see "The end of a game"), on the shared end screen: Peteğin and Sözler.
- **The board never moves** (`.tm-board`, the owner's call): four rows of one height (`--tm-row`) from the first
  tile to the last answer. A solved quote takes exactly one row and its words are fitted to it (`fitSolved`);
  only the tiles standing in that row change places with the found ones (`clearTopRow`). The status line
  and the countdown keep their room when empty. Tiles are printed in capitals (`tr-TR`). A solved row: the kind in the top left
  corner, the words in quotation marks (none on Halk Ağzı), "— WHO, WHERE" in capitals under them (`solvedHTML`). No line of instructions over it; the ? says how to play.
- **Every guess is kept as four colours** (`tried` / `triedRow` → `game_results.guesses`, `'cat1'`..`'cat4'`): each part
  in the colour of the saying it belongs to (`--cat1`..`--cat4`, palette.css), never the words. The petek and a profile
  draw a row per guess, and Paylaş on the end screen prints them (🟥 🟪 ⬛️ ⬜️), longer with every guess, as Connections does.
- `mistakes` in tumcel.html is the lives LEFT; a win stores exactly that in `attempts` (4 = clean)

### `bulmaca.html` — Crossword
- Fully functional interactive crossword puzzle
- CSS-based grid, JavaScript game mechanics
- It opens on the shared front page every time until it is finished (`introSays`, `game-intro.js`): the night's own grid with
  the letters written so far.
- **The night's puzzle is admin-drawn, not generated.** It used to be a hardcoded pool of
  seven grids in this file's own `PUZZLES` array, picked by a seeded random over the
  night's key — there is no pool any more. `bulmaca_puzzles` (`db/bulmaca_puzzles.sql`)
  holds one row per `puzzle_date`, built cell by cell in admin.html's Oyunlar → Çengel
  panel: the admin toggles each square open/blocked and types its letter, and the
  across/down numbering is derived from that grid rather than entered by hand, so the
  admin's clue list and the numbers this page paints into the cells can never disagree —
  the row stores each entry's `num`/`row`/`col` exactly as the editor computed them, and
  `createGrid()` here reads them back rather than recomputing. The row is read by
  `puzzle_date` off `IstDate.gameNightSeed()`, the same way `tumcel_puzzles` already is. A
  night with no row for it is a genuinely empty game — the page prints "Bugünkü bulmaca
  henüz hazır değil." and disables the board, the same failure Tümcel already shows for
  the same reason. The grid size is no longer fixed at 5×5: `ROWS`/`COLS` come off the
  row's own `rows`/`cols` columns, so an admin-drawn puzzle can be any size the editor
  allows (3–12 per side)

### `guncel.html` — Güncel
- The fourth game: **nine events, dealt ONE AT A TIME as a deck**, and the question **"Hangileri
  dün oldu?"**. **Exactly four** happened yesterday; the rest happened earlier
  (`db/guncel_puzzles_v2_nine.sql` lets `cards` be 9 or 16 — an old 16-card board is the same deck,
  just longer). **On a phone's home screen it opens the way Sözcel does** (`INLINE_GAMES` in
  project.html, `?inline=1` / `html.ist-inline` in guncel.html): the petek's people fade, the
  deck is laid over the band between the two bars on a transparent ground, and the logo, Escape
  or a tap on empty ground is the way out. Elsewhere (a desktop) it is still a window in the
  middle of the screen (`GAME_CATALOG.guncel.center` → `.fb-game-center`).
- **It is a swipe deck** (guncel.html's "THE DECK", `decide`, `wireDeckDrag`). The top card is a
  **horizontal** 16:10 card (`.gn-dcard`, sized to the deck's own box through `container-type:
  size`), three more stacked behind it. **Right is a pick** ("güncel" — DÜN, or the theme's own
  yes word), **left is a pass** — **GEÇMİŞ HABER** / OLD NEWS on a dated board, the theme's own
  no word (Uydurma) on a themed one. **Down is a pass with no verdict** (GEÇ / PASS): the card slides
  down, drops under the deck and comes up at its back (`tuckUnder`), and **comes round again**
  (`passed`, "Bu kart yeniden geldi"). A card thrown LEFT leaves the deck (`out`) for good. **Once
  the deck is down to as many cards as there are picks to make, those cards ARE the picks and the board
  ends** (`dealRest`: "Kalan 4 kart cevabın", each goes right by itself); a passed card is still in the
  deck and counts as left. Only a save from before this rule has its left cards dealt back.
  A drag past a third of the card's width, or a flick, throws it; anything less springs back (a
  finger that stopped before letting go is not a flick). The three buttons under the deck
  (left, GEÇ in the middle, right) and the arrow keys (← ↓ →) throw too. **Nothing is told while playing**: which four are picked first does not
  matter, and the game ends at the **fourth pick** (or when the cards left can only be the picks) — there are no lives. Then the **results
  screen** (`#gn-results`, `showResults`), **ONE SCREEN, never a scroll** (the owner's call): the
  score card, three tabs (**Seçtiklerin · Öbürleri · Peteğin**, `showPane`), the one open pane, and
  Paylaş. `fitPane` shortens the cards' text until they fit the pane (`fit1`–`fit4`); a new thing
  goes behind a tab or not at all. The four picks are turned over one by one; the other five wait,
  already turned, behind their tab. Each card's top line says when it really happened (DÜN, GEÇEN AY…) and, at the
  other end, ✓ DOĞRU on a red chip, ✕ YANLIŞ (the card steps back, its flag gray) or KAÇIRDIN for
  an answer never picked. Then the score box rises: the verdict as its kicker (KUSURSUZ! / HARİKA! /
  FENA DEĞİL! / ZOR GÜN / BU SEFER OLMADI), "4'te 3 doğru" as its headline, the points counting
  up. No stars. **A finished board opens straight on that screen** (the intro is
  skipped, `skipGuncelIntro`; the intro itself waits for the board to load before it comes in, so
  it never flashes first): leaving the game and pressing Güncel again on the home screen is how the
  score is looked at later.
- **A card on the end screen OPENS into a page of its own** (guncel.html "THE CARD PAGE",
  `openCardPage` / `closeCardPage`, `#gm-page`): grown out of the card by a clip-path over the
  results' own box, "‹ Geri", Escape or the arrow puts it back. It prints when it happened and
  the reader's verdict, the card's text, then the card's optional extras, all entered per card in
  admin.html's Güncel editor ("Devamı · kaynaklar · anket", `gnExtraOut` / `gnExtraIn`) and stored
  inside the card: `more` / `more_en` (a paragraph per line), `sources` (`[{ label, url }]`, http(s)
  only, opened in a new tab) and `poll` (`{ q, q_en, a, a_en, b, b_en }`). A card with any of them
  carries a red › after its text; one with none says nothing more was written. The poll is
  answered once (`guncel_card_poll_votes`, insert-only, readable by the voter and the admin,
  `db/guncel_card_polls.sql`) and then shows the split (`guncel_card_poll_results`, counts only).
- **The third tab is the reader's PETEK, drawn as the petek** (`renderPetek`, `petek-rings.js`,
  shared with Sözcel): everybody on their own hexagon, and under it
  a slider, **PETEĞİM · PETEĞİMİN PETEĞİ · KOLONİ** (ring 1, rings 1–2, everybody on the reader's
  map). **What a hexagon says goes with its size** (the owner's call): on Peteğim the name and the board they
  played, as colours; on Peteğimin peteği the name and the score, always out of something ("3/6", "2/4"); on Koloni the
  score alone, no names. İkilem has no board or score there, so only its names go. The drawing steps back with the thumb and each ring pops in as it is reached, outermost first on
  the way back. Ink: all four; outlined: played; faint: not played; red: the reader. The line over it
  counts who played and who found all four, out of the members the slider takes in, the reader left out.
  How many of the members beside the reader picked a card is on that card's own page (`petekPickHTML`).
  **Never the city's numbers** — those are the Instagram post's. **No migration**: who is where comes from
  `hive_map()` (blocked members already out), and what each picked from their `game_results.guesses`
  — the board in its own order, the same for everybody (`boardOrder`), `correct` a right pick,
  `present` a wrong one — which every member can already read and the petek already draws. Re-read
  on every opening, so it is the petek "so far".
- **It plays like a game and LOOKS like the house and the Instagram post** (the owner's call:
  the cards look like the app's buttons). Square corners everywhere — nothing in guncel.html has
  a `border-radius` — a 2px ink frame on a heavier foot, no coloured edge, spaced red capitals for
  every label, a rule run out from a section's kicker, flat fills and no glows or soft shadows.
  The three buttons are the house's: old news and the pass are ghosts, the pick inked on a black foot.
  **Each thing is said once**: the three ways to throw are on the buttons alone, the picks and cards left in the HUD alone,
  and the line at the foot speaks only when a passed card comes round again. **The game's name is a black headline, "Güncel"** — on
  the intro and on the sheet's top line — never the GÜN/CEL hexagons it had. Motion stays: a
  **HUD** bar under the question (a hexagon per pick, inked as a spark flies into it, then red or
  faded on the reveal; the cards left), the deck **dealt** in when the intro is put away, the
  stamp fading in on the card as it is dragged, particles (`Fx`, one canvas, palette colours) and
  confetti on a clean board. Sound is synthesised (`Sfx`, Web Audio, no files), on by default,
  off with the speaker in the corner (`ist_game_sfx`); haptics go through the app's Capacitor
  Haptics plugin if one is installed, else `navigator.vibrate`. None of the motion runs under
  `prefers-reduced-motion`.
- **A result is FOUR SQUARES everywhere** (`fourOf`, `hiveGuncelRows` in profile-card.js): as many 🟫 as were found, the
  rest ⬜️, in the share, on the petek and on a profile; never the 3×3 board. The row still keeps the whole board
  (`pickGrid`), because who picked which card is read back off it.
- **The save is `{ mode: 'deck', order, picks, deck, passed, out, moves, over, recorded }`** in `game_state`.
  `picks` are card indices, so `guncel_pick_rates` (Instagram) reads it as before. A save from the
  old press-a-tile board restores only if it had already ended (`OLD_LIVES`); a half-played one
  starts the deck fresh.
- **One row per day in `guncel_puzzles`** (`db/guncel_puzzles.sql`), keyed by `puzzle_date` like
  Tümcel and Çengel. Each card is `{ text, text_en, date }` and **the date is the whole answer**:
  a card dated the day before the board's day (or the day itself) is one to pick. Nothing stores
  which cards are answers, so the game (`whenOf`) and the admin's editor (`gnWhen`) work it out of
  the same fact and cannot disagree. Exactly 4 answers per board, enforced at the admin form. **A board is one of five TEMPLATES** (`guncel_puzzles.kind`, `db/guncel_puzzles_v4_kind.sql`; one implementation in `guncel-kinds.js` / `IstGuncel`, read by guncel.html, admin.html and instagram.html so the three agree card for card): `dun` (the day before, or the day itself — "Hangileri dün oldu?"), `haftasonu` (the Saturday and Sunday before, stamped CUMARTESİ / PAZAR — the editor suggests it for a Monday), `hafta` (the Monday–Sunday week before, stamped GEÇEN SALI), `ay` (the calendar month before — "Hangileri Kasım'da oldu?"; an answer is stamped KASIM'IN DÖRDÜNCÜ HAFTASI (days 29+ are KASIM SONU), a wrong card EKİM'DE rather than "2 ay önce") and `yil` (the calendar year before — "Hangileri 2026'da oldu?"; answers KASIM'DA, wrong cards 2025'TE). The template decides the window, the question and the stamps; there is no hand-typed start date or question any more. The admin still writes `answer_from` (the window's start) and `question_tr` / `question_en` beside the kind, only for an app holding a cached older guncel.html. A row with no `kind` is read the old way (v3: `answer_from` through the board's day, its own question, or the day before). **A sixth template, `tema`, is a THEMED board** (`db/guncel_puzzles_v5_tema.sql`): one subject (`topic_tr`/`_en`, "LFI, Mélenchon'un 2027 programını açıkladı.") and the admin's own question (`question_tr`/`_en`, required), and the cards carry no date — each says itself whether it is an answer (`card.real`, exactly 4 of 9) and may carry a `note`/`note_en` shown once it is turned over ("Gerçeği: 1.700 €"). The two stamps are `yes_*`/`no_*` (default Gerçek / Uydurma). Always ask `IstGuncel.cardIsAnswer(row, card)`, never `isAnswer(row, card.date)`, which is the dated kinds' test only; in guncel.html `cardWhen(card)` is the one reading of a card. Bulk paste in the admin takes `+ | metin | english | not` / `- | …` for it; on Instagram the trap card is written `!UYDURMA` (a wrong marker with its own word).
- Built from admin.html's Oyunlar → **Güncel** panel (9 rows: text, optional English, the real
  date; each row shows what the game will say about it, and a bulk paste fills the rows). It is
  one of the five games the lineup can stand in a slot (`GAME_CATALOG` in project.html,
  `GAME_STATUS_GAMES` in admin.html); the migration widens every `game` CHECK and
  `admin_set_game_lineup` to take `'guncel'`.
- **The news bank** (`guncel_bank`, `db/guncel_bank.sql`; admin.html → Oyunlar → Güncel → "Haber
  Bankası"): one row per event — text, the day it really happened, the rest of the story, sources,
  poll, tags, a desk note. Items are put aside there without a board (one at a time or pasted in
  bulk), and a trigger on `guncel_puzzles` files every dated card of a saved board and stamps its
  `bank_id` on the card, so an answer today is there to be a wrong card next month. Each row says
  what it would be on the board in the form (`gnWhen`) and goes into its first empty row with one
  press. Where it was played is **never stored**: `admin_guncel_bank()` reads it off
  `guncel_puzzles`. A changed card updates its bank row, an untouched one only fills blanks, a
  different story typed over it makes a new row. Themed boards are left out (no dates). Admin-only,
  reads included. Five tags are the desk's own (`GNB_REGIONS`: İSTANBUL, TÜRKİYE, AVRUPA, ORTA DOĞU,
  DÜNYA): buttons on every row, saved as pressed, several allowed, and a filter with "Etiketsiz".
  They are stored in `guncel_bank.tags` beside any free tag, and no member sees them.
- **"Nasıl oynanır" is one page for all five games** (`game-help.js`, loaded on each game page as
  `<script src="game-help.js?v=7" data-game="…" defer>`). The game being played is described first
  and in full; the other three follow in a sentence or two each, so a member meets every game by
  name even though only two stand in the lineup on any night. All the copy lives in that one file
  (Sözcel's long text is read from `sozcel.help.*` in i18n.js); a page with its own `#help-btn`
  (Sözcel) keeps it, any other gets one made in the top-right corner, on the back arrow's line.
  Sözcel also prints its name on that line now, the way Güncel does.
- Results are the usual two rows in `game_results`: `attempts: 0` on the first throw, then
  `1 + wrong picks` (four right is 1, none right is 5); `won` is four out of four. **The weekly
  board scores Güncel by `attempts` alone** (`IstScoreboard.pointsFor`: 14 / 10 / 7 / 4 down the
  ladder, 5 → 1), so three right out of four is worth 10 although it is not "won"; an old row
  scores exactly as it did. `guesses` is one row of correct/present/absent per three cards of the
  board, as before. Unlike the other three it carries no parts-bin chrome at all: it only ever
  stands inside project.html's game sheet.

### `ikilem.html` — İkilem
- The fifth game (`db/ikilem.sql`): **four this-or-that polls on ONE screen, stacked like the poll
  stickers of a story**. Pressed, never swiped (the owner's call), in any order, and nobody has to
  answer all four. The reader gives their OWN answer (never worded as "guess the majority");
  **whoever is with the city's majority at that moment scores 3**; a tie scores; the
  split shows only then. The points are settled at the moment of answering (`ikilem_votes.hit`) and
  never move, though the split goes on moving until midnight: a side that turns into the majority
  later pays nobody who answered before, and that is the game, WHEN to answer is a decision. An answer
  is never changed. `turned` says it on the poll ("Çoğunluk döndü, puanın sende" / "Sonradan sana
  döndü, puan yok"), and the board is read again when the reader comes back to it (`refresh`).
- **It teaches itself, to everybody, once** (`#ik-learn`, `LESSON`, "THE LESSON" in ikilem.html;
  `ist_ikilem_learned_<uid>`): in the intro's place on the first opening, a practice poll that counts
  for nothing is answered, is in the majority, and turns by the evening. It has no onboarding card,
  because those reach only newer accounts. Never shown to somebody who has already answered today, so
  the admin, whose first votes are in, does not get it.
- **The four are not strangers to each other.** They share one subject (`theme_tr`, "Cumartesi
  akşamı"), and every answer puts a **clue** on the polls still open: what the people who gave the
  reader's newest answer said there ("Vapur diyenler burada %67 Midye dedi"). A clue is about the
  people like you, not the city, so it can mislead; that is the game. Never fewer than five people
  behind one.
- **The first vote of the day is the admin's** (`opening`), given in admin.html while the day is
  written, so nobody finds an empty poll. It counts in the split and scores nothing. A question asked
  again is the same bank row, so the old result prints under it.
- **The server decides everything and nothing is kept in the browser.** The four tables have no
  client policies and no grants. `ikilem_board(date)` gives a split only for a poll the caller has
  answered, `ikilem_vote` answers and writes the day's `game_results` row, `ikilem_petek(date)` says
  which side the people on the caller's own map took, on the polls the caller answered (blocks win).
  The city's result is totals only, never names.
- **An answered poll shows the reader's petek on it**: the people standing next to them (ring 1) who
  answered too, as avatar hexagons on the side they took (`readPetek` / `facesOn` / `drawFaces`), read again
  after every answer. Never on a poll still open: the server does not say (it would be the answer sheet).
- `game_results`: `attempts` = 10 × polls answered + polls with the majority (43 = four answered, three
  right), `won` always false (no first-solver bonus for an opinion). `pointsFor` is `3 * (attempts % 10)`;
  project.html calls it BİTTİ at 40, everything else that asks "played" reads `>= 1`.
- **The end screen** is one screen like the other two: the score and **the reader's petek**, drawn by
  `petek-rings.js` one poll at a time (‹ › between them): ink for the first answer, outlined for the
  second, faint for nobody yet, under the slider Peteğim · Peteğimin peteği · **Koloni**. **The city's
  result is not on it** (the owner's call): it stands on the polls themselves, "Anketlere dön" goes
  back to them, and it goes on Instagram the next day. It can be opened after the first answer.
- admin.html → Oyunlar → **İkilem**: the day, the subject, four polls with the admin's own answers, the
  question bank (last asked, how it split, "başa baş" within 5 of 50). Once a member has answered, the
  day's questions stand. The seven-day calendar says "anket yok" / "ilk oyun eksik" on a day that needs
  it. instagram.html's **İkilem** preset draws the four splits (`drawIkilem`, `fillIkilem`).

### `sozcel.html` — Word Game
- Turkish Wordle variant
- **The Sözcü's word screen (`?sozcu=1`, a member) asks for the WORD and nothing else**
  (`openSozcuWordScreen`, `html.ist-sozcu-word`). It is reached from INSIDE Sözcel — the results
  screen's SÖZCÜ box and, before the board is finished, a red line on the intro
  (`#szi-sozcu-task`) — by navigating the game's own frame to `?sozcu=1` (`srGoSozcuScreen`,
  keeping `inline=1`); the home screen has no Sözcü button any more. It stands inline exactly
  like Sözcel and Güncel:
  transparent ground, the game's own keyboard rising from the bar (borrowed through
  `SOZCU_KEY_HOOK`, checked first in `handleKey` and the keydown listener), the word drawn in
  the game's flat hexagons and syllable staircase, one card saying what is asked and the
  deadline. 2 or 3 syllables (counted by vowels); the split is `normalizeSyllablesForEdit`'s.
  Saving writes `definition: null` — meaning, origin, root language and the day's note are the
  **admin's**, entered through the pencil's full form (`renderTakeoverForm`), which is unchanged.
  A desktop keeps the game sheet, with the same screen inside it.
- 6 attempts, color-coded feedback
- **The night's Sözcü cannot guess their own word** (`lockOwnWordToday`): whoever the night's row names
  (`sozcul_id`, which an offer picked from the pool sets with no assignment), or whoever is assigned to it.
- **The end screen is THE RESULTS** (`#sz-results`, `openSozcelResults`, "THE RESULTS" in
  sozcel.html). **No tabs, no Paylaş, no way back to the board and no countdown** (the owner's call); the
  ↗ at the top right shares once the results are up (`shareSozcelResult`). Top to bottom:
  - **SÖZCÜ OL**, on the top line between the back arrow (and the other game's tile) and the controls
    (`placeSrSozcu` measures the room; `showSrSozcu`): pressed, its card stands in for everything under it.
    An assigned day opens the word screen (the button says so, in red), today's own word says so,
    otherwise a member offers a word to the pool (`sozcel_word_suggestions`, 3–12 letters, 2–3 syllables,
    one standing offer, Vazgeç) and is told how many nights they have been the Sözcü.
  - **The score card, laid out like the Instagram word post**: the verdict and the night's date, the word as
    the hexagon syllable staircase, split the way the post splits it (`srSyllables`: the night's stored
    `syllables`, else one vowel per syllable with two vowels side by side parted, GU-ATR — not
    `syllabifyTr`), the dictionary entry, SÖZCÜ / KÖKENİ, then the reader's rows as colours, the line and
    the points.
  - **The reader's petek**, directly under it (`renderSrPetek`): Güncel's own drawing and slider
    (`petek-rings.js`, see `guncel.html`), each hexagon carrying that member's rows, then the guess they found it on (3/6, X/6 for
    one it beat); pressing one opens their profile; never the letters.
  `fitSrCard` makes the card give way until both fit one screen and the petek has a good size (hexagons, the entry's heading, the second and
  third meanings, the type); only a screen too short for that scrolls. It opens when a board ends, from
  the share button, at once when a finished board is opened again, and when the intro of the Sözcü's own
  night is put away ("Sonuçlara bak"). A board finished on another device reads the reader's own row.
- **Until the board is finished, every opening starts with the night's intro** (`#sz-intro`, "THE INTRO"
  in sozcel.html; not onboarding, which is said once). **A finished board never shows it** and opens
  straight on the results, as Güncel does: both ask `gameStorage.finishedToday` (this browser's save, then
  the result row) before the card may appear; the Sözcü's own night keeps the intro. It is: SÖZCEL dropped in letter by letter, tonight's word as its shape
  (a hexagon per letter, a step per syllable, the letters shown once it is solved), the Sözcü, how many
  letters and syllables it has, where the reader stands once they have guessed (attempts left / found / missed), and a three-key legend of the keyboard's
  colours. While it stands (`html.sz-intro-on`) the board, band and keyboard wait; a tap, its
  button, GİR or Enter lets them in (`closeSozcelIntro`) and the keyboard rises in a wave
  (`keyboardEnter`). Filled as things land via `fillSozcelIntro()`. Not on `?sozcu=1`.
- **The keyboard is paper keys, not hexagons** ("THE KEYBOARD" in sozcel.html): ink line on a 3px
  ink foot. Untried = raised paper; in place = ink; in the word = red; not in it = SUNK (no foot,
  faint line and letter); Q/W/X dashed. A key sinks under the finger and springs back
  (`springKey`, also for a physical key via `flashKey`), a revealed state flips the key
  (`paintKey(btn, state, true)` — always set states through it), and GİR turns red when a whole
  guess is typed (`paintEnterReady`).
- **The screen sizes itself, on every device.** `layoutGame()` owns every measurement on
  this page and works off what `.game-panel` *measures* — never a fraction of
  `window.innerHeight`. It sizes the keyboard first (the page's fixed furniture, one key
  width shared by all three rows via `--kb-key` / `--kb-key-h` / `--kb-gap`), then
  `layoutBoard()` gives the hexagon board whatever is genuinely left. `.play-area`'s
  `1fr / auto / 1fr` grid is what puts the board dead centre between the floating top
  buttons and the keys, and the attempt pips dead centre of the band under it. Do not
  reintroduce a viewport-fraction size or a `margin-top: auto` here: two auto margins
  competing for leftover space is what used to push the board up under the buttons and
  clip it, and a centred overflow has no scrollbar to recover it. `fitSozcuLine()` keeps
  the "Günün Sözcüsü: …" credit on **one line** at any name length — it must never wrap,
  because a second line moves the keyboard and re-flows the board under the reader's thumb
- **The scoreboard button opens the week's TOP FIVE over the reader's PETEK** (`#score-mobile-overlay`,
  `openScoreHive`). The board (`#score-top-list`, `loadScoreTop`) is the weekly Sözcel board's own
  model and rows (`IstScoreboard.weekly` / `rowsHTML`), cut to five. Under it the petek is mounted
  into the popup (`mountHivePage`, `mountId: 'score-hive-page'`) and every hexagon says how that
  member did on tonight's word (`IstProfileCard.paintHiveGameStates(sb, 'sozcel', dailySeed, labels)`
  — the evening guest list's own `data-ev` recolouring): a red ring for a member who has FINISHED,
  dimmed and "Oynamadı" for one who has not. A finished member's result is drawn where their name
  was (`hiveGameResultHTML`, `.ist-hive-gg`): the score, then one row of small regular hexagons per
  guess in Sözcel's own inks — `--tile-correct` (ink) for a letter in its place, `--tile-present`
  (red) for a right letter in the wrong place, pale for a miss. Colours only, never the letters,
  and not the share button's emoji. Mounted on every opening and unmounted on closing; the free
  seats are left undrawn there.
- **Two combs, one plane: the word, and the last guess behind it** (`.syl-stack`,
  `renderGhostBoard`). The board shows only the letters that *locked*, so everything else the
  reader had just tried vanished the moment it was read out — the pips say how many guesses are
  gone, they cannot say what was in them. So the guess just submitted stays on the table as a
  faint second comb, nested into the live one the way a honeycomb nests: **three half-columns
  across and one level down** (`GHOST_DX` / `GHOST_DY`), which is the one offset that can never
  collide — and by arithmetic rather than by luck, which is why it needs no case for a word of two
  syllables against one of three, or for syllables of two letters against three. The staircase
  steps a syllable down one level and right by `2*len - 3` half-columns, so a ghost tile from
  syllable *s* lands on level *s*+1 at `start(s) - 3 + 2j`, and the only live tiles it could hit
  there are syllable *s*+1's, at `start(s) + 2*len(s) - 3 + 2i` — equal only where `j = len(s) + i`,
  which `j` never reaches. What it lands on instead is the notch: that row's rightmost ghost tile
  is exactly one full column left of the live row's first tile, so the two combs touch along their
  edges. **The sign is load-bearing** — three half-columns to the *right* solves `j = len(s) - 3 + i`
  and collides on any syllable of three letters or more, and one half-column either way (which this
  was at first) collides on nearly every word there is. It is painted from the history the
  game already keeps (`submittedGuesses` / `guessResults`), so a reloaded board brings it back for
  free. `back` is which one to take: 0 while playing, 1 once the game is over — there the live
  comb *is* the last guess, and a ghost of the same word behind it is a blur. **The room it takes
  is reserved whether or not one is showing**, in `layoutBoard`'s own budget, or the board would
  resize the first time the reader pressed GİR
- **The hexagons are flat inside, and nothing else is framed.** A tile is its own fill and
  nothing more — the light/shade gradient wash that used to sit inside each mask
  (`.letter-box::before`) is gone on purpose. The live comb still casts one drop shadow as a
  silhouette rather than each tile casting its own (a mask clips a `box-shadow` away). Embedded,
  nothing draws a box around the board or the panel: the sheet is already a bordered window, and
  each frame inside it only added another line a few pixels within the last

---

## Development Workflow

### Making Changes
1. Edit HTML/CSS/JS files directly — no build step required
2. Open files in a browser to test locally
3. Commit and push to GitHub; GitHub Pages auto-deploys

### No Tests or Linting
There is no test suite, no linting configuration, and no CI/CD pipeline. QA is manual via browser testing.

### Deployment
```bash
git add <files>
git commit -m "Descriptive commit message"
git push origin main
```
GitHub Pages serves the site automatically after each push to `main`.

### Key Git Commands
```bash
git log --oneline   # Review commit history
git diff            # Check changes before committing
```

---

#### Notes on the petek — a member's few words (`db/map_notes.sql`)

A note ("Moda sahili bu akşam çok güzel") is the plan's sibling: a member leaves it for the people
around them. **Notes are not on the map** (the owner's call; the table keeps its old name). They stand
on the **whole petek**, on its top floor, each **over its writer's avatar** (`paintWholeNotes`,
`.fb-wnote`, "The whole petek's floors" under The layered home): a small **speech bubble and never the
words** (`noteBubbleHTML`; the owner's call), three dots in it or the count when a member has several, red
until read (`ist_note_seen_<uid>`, `noteMarkSeen`). Whoever can read a note has its writer on their own petek (reach is counted on that
grid), so every note has a hexagon to stand on. With the logo not pressed nothing says notes exist.

- **The hexagon is what is pressed**, not the bubble: it opens a small window pinned to it
  (`#fb-notepop`, `openNotePop(author, id)` / `placeNotePop`, followed every frame while open by
  `followNotePop`, since the petek can be dragged): who wrote it, the words, **Yanıtlar ›**, the age,
  and **Sil** on your own. Several notes by one member are paged ‹ 1/2 ›. The press also names them on
  the bar, as any hexagon does. A press elsewhere, the hexagon again, Escape or another floor puts it
  away. Şikayet et · Engelle stand on the writer's profile sheet (`mountMemberFlag`), not here
  (`report_map_note` is still in the database).
- **The replies are THE sheet at every width** (`#fb-note-overlay`, `openNoteSheet`): the note, its
  replies oldest first, a place to reply (`map_note_replies`, 1–500 characters), Sil under your own
  reply only (`db/map_notes_v2_reply_owner.sql`). The week's drawer has no note face any more.
- **Written from NOT EKLE** (`openNoteForm`): words (1–280) and the plan's own reach slider. Sent, the
  whole petek opens on the notes' floor with that note's window up (`showOwnNote`). At most three
  standing per member; a note and its replies come down after **24 hours** (`expires_at`, and the
  client also drops anything older and re-reads when the oldest runs out, `scheduleNoteExpiry`), and
  there are no edits. A BEFORE INSERT trigger (`map_notes_stamp`) stamps the writer's district.
- **Who sees it is the plan's fence** (`map_note_readable` → `hive_reaches` with the note's reach;
  blocks win). Replies are read by whoever can read the note, minus anybody either side of a block
  with the replier. The admin reads the last 14 days' in admin.html alone (`admin_watch_notes`), and
  can take a note or reply down there, reported or not (`admin_remove_map_note`).
- **Gated on the database**: until `db/map_notes.sql` has been run, the fetch answers an error and
  there are no bubbles and no NOT EKLE.

## Öbür oyuna geç — `game-switch.js`

Stuck on one game, a member is pushed to play another for a while and come back fresh (Güncel
can unstick a Sözcel word, and the other way round). Every game page loads
`<script src="game-switch.js?v=1" data-game="…" defer>`; inside the app it puts a house tile
beside the back arrow (measured, `--gsw-top` / `--gsw-left`) naming tonight's other game
("⇄ GÜNCEL"). Pressing it swaps games in place; every game saves its board as it is played, so
nothing is lost.

- **project.html owns the list** (`wireGameSwitch`, `otherGamesFor`, `switchGame`): the page posts
  `{type:'ist-other-games', game}`, the answer is tonight's lineup less this game and anything
  switched off, unfinished first; the tile posts `{type:'ist-switch-game', from, to}`. Outside the
  app, or with no other game, no answer and no tile.
- **The nudge** (`IstGameSwitch.nudge()`, once a night per game, `ist_gswitch_nudge_<game>_<night>`):
  a card under the tile, "Tıkandın mı? Biraz Güncel oyna, sonra taze bir kafayla dön." Called by
  each page at its own stuck moment — Sözcel after a 3rd miss, Çengel after a 2nd wrong check,
  Güncel when a passed card comes round again, Tümcel after a 2nd lost heart.
- Güncel's inline question keeps its first line clear of the tile (`--gsw-end`).

## Push notifications — `push.js` + `db/push_notifications.sql` + `supabase/functions/send-push`

iOS lock-screen pushes, and **only six kinds, each about a real person going to a real place**
(`poke` is a friend asking you to play tonight's games, `event_poke` somebody on an evening's
guest list asking whether you are coming — see "Oyuna dürt" and "Etkinliğe dürt" below):
a plan that reaches you is put up (`plan_new` — the plan's own reach and blocks decide who,
through `hive_reaches`, the fence `event_readable()` uses), somebody joins your plan
(`plan_join`), an evening or plan you are going to is about to start (`event_reminder`, also to a
plan's creator), and the admin's own announcement. **Never add a retention push** ("you haven't
opened the app", streaks, "see what you missed") — that is the notification pressure "remind,
don't retain" names as an anti-goal.

- **Everything but the last hop is SQL.** Triggers on `events` / `event_rsvps` and the
  `push-reminders` cron job call `push_enqueue()`, which checks the switches, picks the member's
  language, renders the admin's template and applies quiet hours (`send_after`) before a row ever
  lands in `push_outbox`. `dedupe_key` (unique per member) is what stops a second push about the
  same thing. The `push-send` cron job calls the Edge Function only while something is due; it
  claims rows with `push_claim()` (skip-locked, so overlapping runs never double-send) and talks
  to APNs with an ES256 provider token. Dead tokens are deleted.
- **A queued push is re-checked at the moment it is released, never sent on what was true when
  it was queued.** A row can wait hours (quiet hours), and meanwhile a plan can be taken back,
  edited, narrowed so it no longer reaches that member, a block can land, an RSVP can be
  withdrawn, a kind can be switched off. `push_compose()` is the one place a push is checked AND
  rendered; `push_enqueue` and `push_claim` both call it, so a stale row is `cancelled` (its
  `error` is a one-word reason naming nothing) and a valid one goes out re-rendered from the plan
  as it now reads. Never add a path that sends `push_outbox.title/body` for an event-bound kind
  without going through it.
- **Recovery never depends on new work arriving.** `push_recover()` (expire, free rows a dead run
  left `sending`) runs from push-reminders every five minutes, and push-send's wake-up counts a
  stale `sending` row as work; a sender that fails before reaching APNs hands its batch back
  with `push_release()`. Setup is
  `supabase/functions/send-push/README.md`.
- **The admin controls it from admin.html → Bildirimler** (`#push-tab`, `loadPushTab`): the master
  switch, quiet hours, the reminder's lead time, each kind on/off with its TR/EN title and body
  (`{name} {title} {place} {day} {time}`, previewed live by `pushRender`, which mirrors
  `push_render()`), an announcement, a test to the admin's own phone, and a log.
- **The push log names nobody.** Members' plans are read in Genel bakış, not here. `push_outbox` has no client policies; the log is
  `admin_push_log()`, which blanks the text of `plan_new` / `plan_join` and names no recipient.
- **The app asks once onboarding is behind the member** (`startPush` in project.html): the
  launch onboarding runs on never shows iOS's permission question; the next launch does. A tap
  on a push about an evening or plan re-reads the week (`refreshHomeDots`) and opens its card.
  Signing out unregisters the device (`IstPush.unregister`, profile-card.js). The web never
  loads the plugin; every `IstPush` call is a no-op there.
- **Native:** `@capacitor/push-notifications`, `aps-environment` in `App.entitlements`, and the
  two `didRegisterForRemoteNotifications…` forwards in `AppDelegate.swift`.

## The petek invite link — `invite.js` + `p/index.html` + `db/hive_invite_links.sql`

**Attaching is ONE card at the foot of the screen, and the petek stays above it** (`openHiveCall` in
profile-card.js, "THE CALL", `#hive-call-overlay`, `.hc-*` in profile-card.css). A free "+" opens it,
and so does your own hexagon. It used to be a full sheet over the petek with both halves printed on
it, and members did not follow what was about to happen.

- **The camera**: the petek comes a little closer and slides AWAY from the pressed side
  (`poseCallStage`), the given place turns red ("?"), the other free places step back, and the map's
  own sea is laid over the map at 0.72, so the city goes faint without leaving.
- **The stage is an SVG of its own** (`#hc-stage`, `buildCallStage`), drawn from the same cells,
  started exactly on the real petek and brought back onto it on closing; `html.ist-hive-calling`
  hides the real one meanwhile. Nothing in `fitHive` or the layered home knows about it. Its
  hexagons restate the flat petek's look, so a change to one is a change to both.
- **The film** (`runFilm`) plays on the card over three steps (Linki gönder · O bassın · Yan
  yanasınız): the link goes out, they press it, they land with everybody beside them. Every other
  run it shows the one refusal, no room for you around them, with a ✕. It says nothing about the
  smaller petek being TURNED to fit (hive_claim_slot does that); the owner wants it left unsaid.
- **LİNKİ GÖNDER** opens the phone's share sheet with "Cem seni peteğine çağırıyor!
  https://istanbulite.net/p/?K7M2QX" (`sendHiveCall` → `IstInvite.share`: `@capacitor/share` in the
  app, `navigator.share` on the web, the clipboard last). Sent, the red place reads YOLDA and the card
  gives the seat's code for when the link will not open.
- **"O beni çağırdı, kodum var"** turns the same card over to the field, which takes a code, the link,
  or the whole pasted message (`readHiveCode`). It stands at the TOP there, clear of the keyboard.
  Never move that half to another surface.
- **The card says when it worked.** While it is open it asks every few seconds whether the seat was
  taken (`checkHiveCall`, `hive_offer_info` → `spent`), re-reads the petek, and whoever came arrives on
  the stage with their own neighbours a step fainter (`callArrive`). If it was closed after a link was
  sent, the same question is asked on the way back into the app and the page says it in one line
  (`ist-hive-joined` → `sayInvite`). Taking a seat by code ends the same way.
- A refusal (`no_room`) is only ever told to whoever pressed the link; the caller's seat stays open
  and their phone hears nothing.
- Your own hexagon does not open it on a game's board or at a stop with no free seats drawn
  (`.ist-hive-game-on`, `.fbl-seats-off`). With no free place left, the sheet says so and still
  takes a code.
- **The seat's link has NO time limit** (`db/hive_invite_links_v2_standing.sql`). A free place has
  one standing code: `hive_offer_slot(dir)` hands back the same code every time it is pressed
  (it used to mint a new one and replace the old), and `hive_offer_ttl()` is a thousand years. The
  member can send that one link to as many people as they like, anywhere; whoever opens it first
  lands in the seat, and only then does the link stop working ("Bu yere başkası yerleşti"). If the
  first person never joins, the same link is still good for the next. The message says nothing
  about time or "one person". Offers minted under the old ten-minute rule still run out:
  pressing LİNKİ GÖNDER on one asks for a new code.

- **Why a link:** a stranger who downloads the app knows nobody on it, and the old "+ → read the
  code out → they press their own hexagon and type it" was the thing new members did not
  understand. Sending a link to somebody is itself attention given to a person who matters to you,
  so the petek is still made of people you chose — "yüz yüze" in spirit, not in the room.
- **Opening it:** with the app installed the link is a universal link (`.well-known/
  apple-app-site-association` already sends every path to the app); `invite.js` reads the launch URL
  and every URL handed to the running app (`@capacitor/app`) and keeps the code
  (`ist_petek_invite`). Without the app, `p/index.html` says who is calling ("Kadıköy'den Cem seni
  peteğine çağırıyor"), offers the App Store, the app through its own scheme
  (`istanbulite://p?CODE`, `CFBundleURLTypes` in Info.plist — a universal link pressed on its own
  domain stays in Safari) and the browser. It is written as two steps, because **the App Store does
  not carry the link into the app it installs**: 1. download, 2. come back to this page and press
  "Yanına yerleş". The code is printed under them. index.html listens for `ist-invite`, so a link
  that arrives while the login form is standing still opens the sign-up form with the caller's name.
- **Spending it:** project.html (`claimPendingInvite`) calls `hive_claim_slot` once somebody is
  signed in — before the intros start, so a new member's first card is `invited` ("Seni Cem
  çağırdı, artık yan yanasınız") instead of `petek`. A spent or refused code is never retried
  (`ist_petek_invite_done`: the app's launch URL stays the same for the life of the process).
  Not signed in: index.html opens straight on the sign-up form with "Cem seni peteğine
  çağırıyor" over it.
- **Kefil:** signing up through a link sends `petek_code` in the metadata, and
  `kefil_default_admin` fills in the link owner's referral code (expired or not, as long as nobody
  claimed it) instead of the admin's. `hive_offer_info(code)` (anon-callable) answers status, first
  name and district for the invite page and nothing else.
- Run `db/hive_invite_links.sql` then `db/hive_invite_links_v2_standing.sql`, and
  `npm install && npm run cap:sync` for the two new plugins.

## Oyuna dürt — `db/hive_pokes.sql`

On tonight's board (the layered home's games stop, `layersPaintGames` → `renderPoke` / `doPoke` in
project.html) a member may press a friend who has **not finished tonight's games** and poke them to
play. Under the board's caption: "AYŞE · OYUNA DÜRT".

- **Once a day per friend, no daily total** (`hive_pokes`, unique `(poker, poked, ist_day)`). It
  was one poke a day on anybody; what is guarded against now is one person being pinged twice,
  not a member calling everybody they know. The board reads whom the reader poked today off
  `hive_pokes_today()`'s `out_at` (`poke.sent`); `hive_poke_used_today` stays only for a cached
  older app.
- **Only the two ends of a bond, never across a block**, and only while the target has not finished
  every game on the night's board (`hive_poke(p_member, p_game_key, p_games)` answers `played`
  otherwise; the key and the lineup are the client's, as for `hive_member_status`).
- **No words.** A poke carries nothing the poker wrote — a poke with text in it is a DM.
- **The push** is kind `poke` ("{name} seni oyuna dürttü", admin-editable in Bildirimler):
  re-checked at release against the bond and blocks (`push_compose`), expires at İstanbul midnight,
  blanked in the admin's log. A tap walks to the games stop (`openFromPush`).
- **In the app**, the poker's hexagon says "SENİ DÜRTTÜ" in red for the rest of the day and shakes
  once (`hive_pokes_today()`, `loadHivePokes` in profile-card.js); the reader's own poke reads
  "DÜRTTÜN".
- Gated on the database: until `db/hive_pokes.sql` (and a re-run of `db/push_notifications.sql`)
  has been run, `hive_poke_used_today` is missing and nothing about pokes is drawn.

## Etkinliğe dürt — `db/event_pokes.sql`

On an evening's card the petek is the **kefil's** (`setHiveFocus`). A member standing on that same
petek (the kefil's `map_id`) — or the kefil themselves — may press anybody drawn beside the kefil
who has **not answered yet** and poke them: "geliyor musun?" (`evPoke`, `renderEvPoke` /
`doEvPoke` in project.html; a dashed line over the card's answer buttons, `#fb-evpoke`).

- **Not only your own bonds, on purpose.** The guest list is the kefil's petek and the people on
  it are often strangers to the reader; putting Istanbulites who barely know each other in the
  same evening is what the app is for. The push says how it reached them — `{from}` is
  "Peteğinden" when the two are attached, "Peteğinin peteğinden" otherwise (kind `event_poke`,
  admin-editable in Bildirimler); the card says the same to the receiver until they answer.
- **The whole rule is `event_poke_check(poker, poked, event)`**, used by `event_poke()` and again
  by `push_compose()` at release: the evening has not ended, the poked is grid-adjacent to the
  kefil on that map (what the guest list draws) and is not the kefil, both can read the evening
  (`hive_reaches` for a plan), no block either way, and no RSVP or verdict from the poked yet.
- **Once per person per evening** (unique `(event_id, poker, poked)`), no daily total. No words.
- `event_pokes_for(event)` answers whom the caller poked about it and who poked the caller
  (first name, whether attached) — nothing about pokes between other people. A tap on the push
  opens the evening's card (`openFromPush`, via `event_id`).
- Run `db/event_pokes.sql`, then re-run `db/push_notifications.sql` and `db/hive_pokes.sql`
  (the latter widens the game poke to once per friend). Until then `event_pokes_for` is missing
  and the card shows no poke line.

## Site-wide defaults

Some things on this site are **one object with one implementation**, not a pattern each page
re-types. Before writing layout or chrome for a new surface, check whether it is one of these.
If it is, use it as it is — do not restate its geometry, its transition or its markup in a page's
own stylesheet, and do not invent a second version "just for this page". If the default is wrong
for everyone, change the default.

### One feel — `game-feel.js`

Sound, haptics, particles and the climb are one file, and **the same thing sounds the same everywhere**
(the list is at its top: tap, pick, pass, flip, tick, hit, miss, win, lose). A game or a scene calls
`Sfx.play` / `buzz` / `Fx` and never makes a sound or a vibration of its own. One speaker setting
(`ist_game_sfx`) for all of them: `soundButton(el)` for a game with controls of its own, `mountSpeaker()`
for one without. In Sözcel the speaker stands in the share arrow's place until there is a result to share.
It decides nothing: the game is scored and saved the same without it, and nothing moves under
`prefers-reduced-motion`. iPhone vibration needs `@capacitor/haptics` in the build (from build 18);
before that an iPhone is silent to the touch.

### The end of a game — `game-rise.js`

Every game ends in the same two steps. **The rise** (`IstRise.play`, after the result row is written):
the score climbs up from under the screen (`climbCard`), then the reader climbs the week's board past
everybody this score took them over. The numbers are `IstScoreboard.totals`; "before" is the same board
without what this game brought today. **Then the end screen, never the board again**: Sözcel, Güncel and
İkilem have their own; Tümcel and Çengel share `IstRise.end` (the score, and two tabs: Peteğin, drawn by
`petek-rings.js`, and the answers). `play` answers with the points the board gave, first-solver bonus
included, and the end screen prints that number, so the two never disagree. The rise plays once, as the
game ends; a finished board opened again is its end screen at once. Güncel's picks are turned over after
the rise; İkilem's rise comes after the fourth answer.

### One typeface and one set of components — `--font-ui` + `ui.css`

**The whole site is set in Inter, on every platform**, through one token: `--font-ui`
(palette.css, the one stylesheet every page loads), with `--font-mono` for a code. Every
`font-family` on the site reads one of the two — never a literal stack. It used to be
`-apple-system, …, 'Segoe UI', 'Inter'`, which is three typefaces (San Francisco on an iPhone,
Segoe UI on Windows, Inter on Android), so the same screen was a different face per device. The
files are the app's own (`assets/fonts/`, two variable subsets — Turkish needs latin-ext), declared
for the **whole weight axis (100–900)**: declared as 300–700, every 800 and 900 the stylesheets
ask for was silently drawn at 700. `index.html` and `project.html` preload both.

**`ui.css` is the house style, stated once.** The look is the home screen's — ink on paper, square
corners, a 2px ink border, a 5px foot on what is pressed (it thins and the face sinks 3px), and
the one red for a section's label and for what is urgent. A member-facing surface is built from
these classes and adds only its own layout; it does not restate a heading, a label, a field or a
button:

| Class | What it is |
|---|---|
| `.ui-h` | a sheet's or page's title — 1.35rem / 900 / -0.01em |
| `.ui-title` · `.ui-body` · `.ui-sub` · `.ui-note` (`.ui-err`) | a card's headline (1rem/800) · running text (0.92rem) · the line under a title (0.85rem muted) · a footnote or an error (0.8rem) |
| `.ui-label` (`.ui-quiet`) | the UPPERCASE label, 0.66rem / 800 / 0.14em — red names a section, quiet names a row |
| `.ui-field` | an input or a select: 16px (iOS zooms below that), 2px ink |
| `.ui-btn` (`.ui-ghost`, `.ui-danger`, `.ui-small`, `.ui-block`) | every button: 0.78rem / 800 / 0.14em. Plain is the primary — one per screen |
| `.ui-link` | a button that is only words (the way back) |
| `.ui-chips` > `.ui-chip` (`.on` / `aria-checked`) | one choice out of a few; the chosen one is inked |
| `.ui-box` (`.ui-foot`) · `.ui-empty` | the card · the dashed "nothing here". **No coloured edge down a card's side**: red is for today, a choice made and somebody going |
| `.ui-rows` > `.ui-row` > `.ui-row-k` + `.ui-row-v` | a list of facts in a box, hairline between |
| `.ui-step` | a value walked with two arrows (the avatar's rows) |
| `.ui-stops` | one value out of a few that lie ALONG something, dragged on a rail (a plan's reach); behaviour is `stops.js` (`IstStops`) |
| `.ui-code` | a code that is read out or copied |

Three things about it:

- **Colours are the page's own tokens** (`--ink`, `--muted`, `--ink-red`, `--lit-hi` for a raised
  face), so a component follows the palette and the sun without naming either — and a surface on
  a different ground re-points the tokens once instead of restyling anything. The login gate does
  exactly that: on its dark ground `--ink` is the logo's light tone and `--lit-hi` the ground.
- **Uppercase is CSS's, so a surface says its language.** The document is `lang="tr"` whatever
  the reader chose; a block whose text may be English carries its own `lang` (the profile sheet's
  `.po`, the plan form, the privacy page's English half), and a district's name inside an English
  block carries `lang="tr"` (uppercased as English, Şişli prints "ŞIŞLI").
- **Who wears it today:** the plan sheet and week (project.html — where the style was first
  drawn), your own profile and another member's (`.po` in profile-card.css), the login gate, the
  privacy page, Tümcel's tiles and buttons, Çengel's grid and buttons. Onboarding and Sözcel's
  dialogs state the same numbers in their own inks. The parts-bin pages and admin.html are not
  converted; a part lifted out of the bin is converted as it is lifted.

### THE sheet — `sheet.css` + `sheet.js`

Every surface that opens *over* a page rises from the bottom centre of the window as the same
object: a news item, an event, a game, an article, a shelf, a letter, the TBMM/meclis page, a
politician, a Kahve Endeksi venue, your own profile, another member's profile. There is no second
geometry and no centred modal anywhere on the site.

- **Geometry** (desktop): anchored to the bottom edge, `min(680px, 86vw)` wide,
  `min(88vh, 860px)` tall, sliding up from off-screen over 0.55s. The sheet's own bottom edge is
  never left exposed mid-screen; content taller than the cap scrolls **inside** the sheet
  (`.ist-sheet-body`), never by scrolling the overlay root.
- **Markup:** `.ist-sheet-overlay` > `.ist-sheet-backdrop` + `.ist-sheet` >
  `.ist-sheet-close` + `.ist-sheet-body`. A page may add its own class alongside these for
  content styling (`class="ist-sheet detail-overlay-sheet"`), never for size or position.
- **Behaviour:** `IstSheet.open(overlay)` / `IstSheet.close(overlay, after)` — do not hand-roll
  the unhide → rAF → `.open` dance or the 550ms hide timeout.
- **Closing and reopening inside the 0.55s slide is one object's problem, not each page's.**
  `IstSheet.close` cannot hide the sheet at once — it has to stay on screen while it slides down —
  so it schedules the hide. `IstSheet.open` cancels whatever the last close still had pending;
  without that, the old timer landed on the *new* opening and set `hidden` on a sheet that had just
  been unhidden, while `.open` stayed on it. On a phone that emptied the whole page: sheet.css
  hides both columns while `.ist-sheet-overlay.open` exists anywhere in the body, so the sheet was
  invisible *and* everything behind it stayed hidden. Nothing threw. Never re-add a bare
  `setTimeout` re-hide in a page's own close.
- **A sheet that fetches its content must not ask `.open` whether the reader is still there.**
  `IstSheet.open` adds that class on the *next animation frame*, while a fetch answered from cache
  resolves on the microtask before that frame runs — so the guard runs while the class is still
  absent, the render is skipped, and the sheet sits on its spinner for good. It only ever bites the
  **second** opening of anything cached: the first really did go to the network and landed long
  after the class. Take a token instead (`sheetOpenToken` / `sheetOpenIsCurrent` in kutuphane.html):
  opening takes one, closing and the next opening burn it, so the question asked is "is this still
  the open I started" rather than "is something open".
- **Both profile sheets (yours and a member's) dim what is behind them, never the two bars**
  (`.ist-sheet-dim` with `.ist-sheet-under-bars`). Lifted over the bars, the tint stops at their
  edges (`spareBars` in sheet.js).
- **The tint quiets everything but the city.** A sheet that is a destination rather than something
  read beside the page opts into a dim backdrop (`.ist-sheet-dim` — the Kahve Endeksi, the Skor
  Tahtası, an event's page). On a phone that wash stops at `--map-hero-end` on any page with a map
  (`body:has(.map-panel)`): these sheets come to rest *under* the map precisely so the district or
  country they are about stays visible, and a wash laid over it takes back exactly what the resting
  position had just given. But the drawing must not stay at full strength either, or the page never
  reads as having gone quiet — so **the tint over the map is painted by the traced overlay itself**
  (`IstSheet.lightTheMap`): one path inside `svg.map-svg`. Inside that svg it is registered with the
  drawing by construction — same viewBox, same parallax drift, same pinch-zoom — which is the whole
  reason it is built in there rather than layered over the top. **One `fill-rule: evenodd` path, not
  a masked rect**: the obvious spelling is a `<rect>` with the districts in a `<mask>`, and it is the
  expensive one — a mask makes the engine allocate and rasterise a second surface the size of the
  masked box, and on a phone that arrived a beat after the backdrop it was supposed to be moving
  with, so the map was visibly the last thing to go quiet. An outer rectangle with every district as
  a subpath inside it draws the same picture as one ordinary fill. Two more details that fail
  silently: the subpaths are **built from the shapes' own geometry**, never `<use>`d (a use-instance
  keeps the original's styles, and `.neighborhood` is `fill: transparent`, so every hole came out
  invisible); and what is punched out is the **whole city**
  (`.neighborhood, .country, .map-unaccommodated`) — the districts this app doesn't serve are still
  İstanbul, and leaving them dark read as half the city being broken. What stays quiet is the sea
  and `.map-istanbul-disi`, the land beyond the city. The rect's resting state (`fill`, `opacity: 0`)
  is declared outside the phone media query, since a rect with no fill of its own paints solid black
  and it is built on any screen; only the switch that turns it on is phone-only. And its resting
  opacity is **committed with a forced style read the moment it is built** — a freshly-inserted
  element has no computed style until the next style pass, and `.open` is added inside a
  `requestAnimationFrame`, which runs *before* that pass: without the read the rect's first
  resolved opacity is already 1, nothing is left for a transition to interpolate, and the map snaps
  to dark while the band below it fades over the full 0.55s. Two tints, one instant and one
  gradual, is exactly the desync that read is there to stop. It is also built eagerly on load, so
  the common case is that a sheet opening finds it long settled. And **which of the two tints is on
  is decided in one place** — `IstSheet.syncDim` toggles `html.ist-dim-on` in the same frame the
  backdrop's own class lands. It was `body:has(.ist-sheet-dim.open)`, and a `:has()` spanning the
  whole body is re-evaluated on the engine's own schedule: when it landed a frame or two late, the
  map lagged the band. Two tints meant to read as one movement cannot be driven by two different
  mechanisms. Anything that drops `.open` by hand instead of through `IstSheet.close` calls
  `syncDim()` itself (see `snapEventPageShut`). Hane is unaffected
  — its hero is the petek, which is the page itself rather than scenery behind one.
- **Phones:** the sheet's side gaps are the same `--screen-inset` (frames.css) the profile bar's
  row is padded to — everything stacked over the same map lines up, always.
  - A sheet opened **from the profile bar** (your profile, a member's) rests under that bar,
    via `--ist-sheet-top` (`IstSheet.position` measures it live).
  - A sheet opened **over a page's hero** — a news item, an event, an article, the meclis,
    later a country — carries `ist-sheet-pull` and is
    *dragged*: it comes to rest half-way down, under
    the map, so you still see what you tapped; drag it up and it stops at the profile bar;
    past that the reading continues inside it; drag it back down and it closes. One
    implementation, `IstSheet.pull(overlay, { onDismiss })` — attach it once and
    `IstSheet.open/close` drive it from there. Touch only (`pointer: coarse`); a narrow desktop
    window keeps the ordinary sheet.
  - Two surfaces are exceptions, and both for the same reason: they arrive out of a specific
    object already on the screen rather than from off it, so they **grow out of that object**
    instead of sliding: **a news story on Kütüphane** grows out of the card it was tapped on,
    into the band that card lies in (see Kütüphane's own section), and **an event on Kahvehane**
    does the same. They are still THE sheet — same markup, same `IstSheet.open/close` — only the
    way they arrive differs, and that arrival is one implementation as well:
    `IstSheet.grow({ page, inner, origin, dir })`. (The PETEK page used to be a third; it is a
    page of its own now, not a sheet at all.)
  - **The grow draws its own frame, and that is the whole reason it is shared.** The move is one
    `clip-path` inset animated from the card's box out to the page's four edges — the page is
    already sitting where it will end up, and what opens is the *window* onto it. But a clip-path
    clips the element's **border** along with everything else, so for the whole of the animation
    the page was bordered on whichever sides the clip happened to rest on and a raw cut edge on
    the other three. So the frame is drawn by a box of its own, animated over the same rect on the
    same curve, wearing the border width and colour it reads off the page — and it is a **sibling**
    of the page, never a child, since a child would be clipped by the very clip-path it is there to
    dress. It is dropped the moment the page stands at full size, where the page's own border takes
    over in exactly the place it left off.
- **A profile sheet is thrown back down with the finger** (`IstSheet.swipeDown(overlay, { onDismiss })`):
  your own profile and another member's. Only a downward drag that starts while the content under
  the finger is scrolled to its top is taken, so reading is still a scroll; past 30% of the sheet's
  height (or a flick) it closes, otherwise it springs back. It moves the sheet with `translate`,
  which composes with the `transform` the slide lives in. Not for `.ist-sheet-pull` sheets.
- **Chrome:** background/border come from `frames.css`'s `.ist-sheet` rule (2px ink border, no
  bottom border, no shadow).
- **The body is `border-box`.** It is 100% of the sheet *and* padded; as a content box it stood
  taller than the sheet by its own padding, and the sheet's overflow cut that much off the end of
  anything long enough to scroll.
- **A sheet that scrolls opts into `.ist-sheet-head`** (on `.ist-sheet`): a strip of the sheet's
  own paper across the close button's row, over the body and under the button, so scrolled
  content is cut off on that line instead of passing behind a floating cross. Your own profile,
  a member's and the plan sheet wear it; a game's sheet (an unpadded iframe) does not.

### The phone's hero line — `--map-hero-end`

On a phone all three carousel pages are one screen: a square hero at the top — the map on
Kahvehane and Kütüphane, the petek on Hane — everything else below it. **Everything below starts on the same line** — Kahvehane's events and game tiles,
Kütüphane's news column — and each map's caption sits
just above it. A sheet pulled up over the map comes to rest there too. That line is
`--map-hero-end` (frames.css: frame ring + `--map-hero-top` + the map's own `100vw` square); what
is printed on the two bars sits on `--screen-inset`, and so do the sheets' side gaps. Never
restate any of these as a number — swiping between the three pages must not shift the layout
under the reader.

### The phone's feeds hang from the bottom, not the top

The hero line is where each page's columns *begin*; it is not where their cards sit. On a phone
every stack below the map is **bottom-aligned**: one news item, one event, one comment, one
library box rests just above the tab bar, and the next one is laid **on top of** it, so the
stack grows upward toward the map instead of downward away from the thumb. It is the same move
on all three pages that carry one — Hane's events, Kütüphane's news feed, Kahvehane's deck of
the day's games — and where a page has two columns, they end on the same line. The Kahve Endeksi
is the one exception, and deliberately: it is a ranking, not a feed, so it reads top-down inside
its sheet — the cheapest cup belongs at the top of the list.

Kütüphane's news and Kahvehane's games are the stacks that are a **deck** rather than a list — same bottom-aligned
box, but the cards are laid on top of each other instead of above each other (see its own
section). Where a page's stack is a list, one implementation note, because it fails silently: the
space is pushed down with an **auto top margin on the innermost box** (the feed itself), never
`justify-content: flex-end`. A stack that
outgrows the screen resolves its auto margin to zero and simply scrolls, where flex-end would
push the top of the stack out of the scroller and out of reach. The margin also has to sit on a
box that does *not* grow — every wrapper between a column and its feed carries `flex: 1`, and
flex hands the free space to a growing item before any margin sees it, so an auto margin one
level too high does nothing at all.

### The member's own district is painted into the map — `home-map.js`

The Istanbul map behind Kahvehane is the same drawing for everyone *except* the one
district the member lives in, and that district is picked out **in the artwork**, not by a wash laid
over it. Each district gets its own hand-painted copy of the map at
`assets/map/home/istanbul-map-<id>.png` — the
same 5046×2300 frame as `assets/map/istanbul-map.png`, so every traced hit-region still lands where
it did — and `home-map.js` puts the copy belonging to the viewer in place of the base map.

The older treatment (the red `.neighborhood.home` tint through the traced polygon) is the fallback,
not the plan: a district with no painted file keeps it, so the set can be drawn one district at a
time. On a district that *is* painted, `.map-panel.ist-home-painted` neutralises that tint and the
polygon behaves like any other — the drawing alone says "this one is yours".

Three things about it: the swap waits for the painted map to decode (an `<img>` whose `src` changes
to something unfetched goes blank, which reads as the city flickering out); the district is
remembered in `localStorage`, so a reload has the right map up before the profiles round-trip
confirms it; and the swap is aimed at images whose src *is* `istanbul-map.png`, because Kütüphane's
Turkey map wears the same `.map-photo` class in the same shared document. Adding a district is a
file drop plus one id in `PAINTED` — see `assets/map/home/README.md`.

### The admin's colours sit over everything — palette.js's override layer

Every colour on the site can be changed by the admin per state (siyah-beyaz / kahverengi × gündüz
/ gece) without touching a stylesheet: admin.html's Renkler section publishes `site_palette`, and
palette.js paints it as one `<style>` element on every page (see the table's own entry). Three
things about it:

- **It is the LAST word, by specificity and not by order.** Token overrides are
  `:root:root[data-palette="…"][data-theme="…"] { --x: v !important }`; rule overrides are the
  rule's own selector with those attributes merged into its first compound when it already starts
  on the root (`html.ist-map-ink …`), or scoped under the root otherwise (`Palette.scopeSelector`).
  A page's `<style data-page>` appended later by the router cannot beat it.
- **A palette edit made here is a draft until it is baked in.** The override layer is how the admin
  *finds* a palette; once one is settled, its CSS (Değişiklikler → "CSS'i göster") belongs in
  palette.css / frames.css and the row can be emptied. Do not treat a long-standing override as the
  source of truth for a token's value — read the row.
- **The preview pin is the admin's phone and nothing else.** `Palette.preview({ palette, theme,
  overrides })` pins a window to one state and paints a draft, is never written anywhere, and is
  handed to same-origin child frames (`window.__istPalettePreview`) so a game opened in the preview
  is in the same state. `Palette.current` / `currentTheme` report what is on screen, pinned or not.

### The browser never recolours the site — `color-scheme: only light`

Safari 27.3's Adaptive Dark Mode darkens any page that declares no colour scheme, and it turned the
palette inside out. Every page's head carries `<meta name="color-scheme" content="only light">` and
palette.css says the same on `:root`: that is the opt-out. Night is the sun's (`data-theme`), never
the phone's, so it stays `only light` at night too. **A new page needs the meta tag.**

### Gece is the lights coming ON — the lit tier in `frames.css`

The night palette turns the **paper** down and leaves the ink where it is (see the `data-theme="dark"`
blocks). That is the street after sunset, and on its own it is only half of what happens at that hour
in İstanbul: the shops switch their lights on. A night where everything gets uniformly darker is a
power cut, not a nightlife — and it had a measurable cost. A card sits 1.24:1 off the page it lies on
at noon; at night the paper came down and the card came down with it, to **1.09:1**, which is not a
card at all, it is the page with a border drawn on it.

So after sunset a surface the reader can **act on** — a `.fb-box` card, the page it grows into, a
window on the app map — is a **lit window**, and the page it stands on is the street it is lit
against. What cannot be acted on stays dark, which is the same sentence read the other way: a game
whose turn has not come (`.fb-locked`) and a story already dealt with (`.fb-done`) are the shop that
has not opened and the one that has closed.

Four tokens, declared in all four palette/theme states so nothing has to ask which one it is in:
`--lit` (the lit paper), `--lit-hi` (one step **above** it, for something raised on lit paper),
`--lit-red` (the house red as it reads on that paper) and `--lit-glow` (the spill onto the street).
The first two are the day's own `--paper-card` / `--paper` pair moved bodily into the light, and night
keeps that order and the size of the step — `--lit-hi` is 1.25:1 off `--lit` (earth) and 1.12:1 (mono)
against the day pair's own 1.24:1 and 1.09:1 — the same rule that says the map's tone ladder is never
turned over at night. **By day none of them is a light**: `--lit` *is* `var(--paper-card)` and
`--lit-hi` is `var(--paper)`, both by reference so they keep following each page's own values rather
than freezing a copy here, `--lit-red` is `--ink-red` unchanged, and the glow is a no-op shadow — a
daytime screen renders byte for byte as it did.

Five things about it:

- **It is where the reading is easiest.** The night ink on `--lit` is about 9:1 against 5.7:1 on the
  street, so what carries the reading is lit and the street keeps its darkness.
- **And the red is the lit paper's own.** `--lit-red` (`#93390a` on earth) is brighter than the
  street's `--ink-red` because the paper under it is; it is not the day red, which washes out there.
- **`--lit-red` is scoped to the two flag pseudo-elements, never declared on the box.** `.fb-box .k`
  is a DOM child of the card but is printed on the **street** above it, so a token set on the box
  takes the kicker with it and drops it from 2.63:1 to 1.32:1 on that paper. What is on the lit paper
  is the flag (`::before`) and its press cap (`::after`), and those are what read the lit red. The
  band page and the map's windows *are* wholly lit surfaces, so those two do carry the token — the
  page also re-points `--paper`/`--paper-card` at `--lit-hi`/`--lit` in one place, so a throw button,
  the stamp and an anket option all read against the paper they are standing on, in the same order
  they read in at noon, without any of them naming it.
- **The glow is a no-op SHADOW, never `none`.** `box-shadow` is one property and a box's press band
  (`.fb-pressing`) is an inset shadow in the same list: `none` cannot be composed with it, a zero-size
  transparent shadow can, and it also interpolates against the pressed state instead of popping. Both
  states must carry both shadows, in the same order.
- **Turning a box's light off is the TOKEN, not a second background rule.** `.fb-locked` and
  `.fb-done` redeclare `--lit` and `--lit-glow` on themselves, which takes the paper and the spill
  together in one line and never fights the press's own `box-shadow` on specificity — which it would,
  since those rules and `.fb-pressing` are the same weight and the later one would win in both states.

One rename came with it: the nav wave's per-letter scalar was also called `--lit` (project.html) and
is `--fb-ltr-on` now. A letter inheriting a *colour* into `calc(var(--lit) * 100%)` is an invalid
property the whole wave silently stops on.

### The drawings read the palette — `map-ink.js` + the ladders in `palette.css`

The hand-drawn maps used to be the one thing on the site that ignored the palette: the same
near-white paper and black ink whether the reader was on the earth palette at noon or the mono one
after sunset. They looked like a photograph of a drawing laid over the app rather than part of it.

**They are not photographs, and that is the whole opening.** Measured, every map in `assets/map/`
is a handful of FLAT grays plus one red — 1483 distinct colours in `istanbul-map-mobile.png`, but
93% of its pixels sit within 8/255 of one of four tones and the rest is the antialiasing between
them. So each tone is bound to a token instead of being repainted, and the drawing follows the
palette for free:

| tone | what it is | token |
|---|---|---|
| `#ffffff` | sayfa — the band above the Türkiye map | `--map-page` |
| `#f7f7f7` | **deniz** — the water, and İstanbul's own page ground | `--map-sea` |
| `#d9d9d9` | kara — land, the neighbouring countries | `--map-land` |
| `#c6c6c6` | **Türkiye** — drawn a step darker than its neighbours, so it gets its own | `--map-turkiye` |
| `#b4b4b4` | kenar — the extruded side of the 3D edge | `--map-edge` |
| `#000000` | çizgi — the outline | `--map-ink` |
| `#ba433f` | the Ankara star, the marks, a painted home ilçe | `--map-red` |

Four things about it:

- **The ladder's ORDER is the drawing's meaning, and night never turns it over.** The sea is the
  lightest tone in both maps and stays the lightest in all four states; night slides the whole
  ladder down and keeps its order. A map whose sea is darker than its land is a map of somewhere
  else — which is exactly what binding the sea to `--paper` produced, since `--paper` and `--ink`
  swap in the dark theme. That is why these are seven tokens of their own rather than the page's.
- **Mono at night is deliberately a step LIGHTER than earth at night.** Equal luminance is not
  equal darkness: the same gray reads flatter and heavier than the warm brown beside it, so
  matching the two by number made the mono one look like the lights had gone out. The page's night palette (frames.css)
  follows the maps in both respects: **night is the day with the PAPER turned down, not the day
  turned over** — dark ink on lighter paper, the same ladder in the same order, and what makes it
  night is that the paper drops while the ink, already near-black, barely moves. **How far it may
  drop is set by what has to be read on it**: the earth paper started at `#7d6553`, where body text
  was 3.3:1 and the fire orange 1.01:1 (invisible), and is `#a88e72` now — body 5.7:1, `--muted`
  4.7:1, the red 3.1:1, noon's own. Two night reds on earth: `--ink-red` (`#782d05`) is for words on
  the paper, `--map-red` (`#AD4C13`) for fills on the land, the open evening and the logo.
- **The red is lifted out before the ramp and merged back on top.** It is chromatic, so a
  luminance lookup would flatten it onto the browns. Its mask has to be something `feColorMatrix`
  can express, i.e. linear in R/G/B: `R − (G+B)/2` is zero on any gray by construction and 0.474 on
  the drawn `#ba433f`, so ×2.1 makes it a coverage mask and nothing else in the drawing trips it.
  In the earth palette that red is a fire orange (`#CB5A16`), the same one `--ink-red` carries
  there.
- **A filter, not four sets of PNGs and not masks.** Recolouring offline is one set of files per
  palette per theme — four copies of 7.2 MB, plus a `src` swap at sunrise and sunset, which is the
  "`<img>` goes blank until the new bytes decode" trap `home-map.js` documents. Per-tone alpha
  layers are exact but multiply the flip book's 24 decoded frames by four. The filter costs nothing
  on disk and nothing at rest: measured on a harness reproducing the book exactly, at 390×844@3 on
  a 4×-throttled CPU, scrubbing the whole book and back left the median frame at 16.7 ms —
  identical unfiltered — and p95 within 0.4 ms. What it costs is one rasterisation the first time
  each frame is painted.

Three mechanical notes, all of which fail silently. The `filter:` rule is gated on
`html.ist-map-ink`, which `map-ink.js` adds only once the filter is really in the document: a
`filter: url()` pointing at a filter that is not there is, per spec, an element that does not
render, and a map that vanishes because a shared script failed to load is a worse failure than a
map that stays gray. The lookup is **256 entries** — not a round number picked for looks, but one
per 8-bit gray, so every tone above lands exactly on a sample and no anchor is reached by
interpolation. And **the filter hangs in the BODY and is built with DOM calls, never
`innerHTML`** — both because of the engine this app actually runs on. A filter is resolved off the
render tree, and `<head>` is `display: none` with children an engine need never attach; setting
`innerHTML` on an SVG element runs an SVG fragment through the HTML parser. Chromium is happy with
both, which is no evidence at all for WebKit, and WebKit is ~90% of the readership (see Vision).
Neither shortcut was worth an untestable difference. The module runs from `<head>`, so there is no
body on its first pass: `build()` answers whether it actually built anything and `refresh()` claims
nothing when it did not — the `DOMContentLoaded` pass is the one that lands.

`palette.js` calls `IstMapInk.refresh()` from its own `apply()`, so a sunset moves the city and the
page it is drawn on in the same frame. The selector list deliberately does not catch
`.olay-draw image` — the olaylar drawings are hand-coloured per olay and are the one thing over
these maps that is not gray.

**The maps are not the only drawn grays**: `LADDERS` in map-ink.js holds one row per drawn family,
and adding another is a row in that table. The avatar used to be one of them and is not any more
(next paragraph). **The alpha row of `feColorMatrix` must PASS ALPHA THROUGH** (`0 0 0 1 0`): forced
opaque, a transparent drawing floods with the darkest tone on its ladder.

**The avatar is cut with straight edges** (`avatar.js`), in the logo's hand: flat shapes with sharp
corners, a thin white line round the whole figure and a heavier black one outside it (`WHITE_LINE` /
`BLACK_LINE`), standing straight and facing you on a plain ground. The owner chose it over the square
by square drawing that came before, and over a leaning figure, one-line drawings and a hard side
light. **The face is two eyes and nothing else**, two tall bars a little below the middle (`EYES`,
shorter behind glasses): every brow, nose and mouth that was tried gave the figure a look nobody had
chosen, so none is drawn. There are no picture files. A figure is a pile of polygons on
the petek's hexagon (100 wide, 115.5 tall): hair behind, neck, shirt, head, hair, face, a politician's
jail bars; `outline()` grows all of them together for the two lines, so any hair goes with any shirt.
The tones are fills in frames.css ("THE AVATAR IS DRAWN"), all mixed from `--av-paper` and `--av-ink`,
and the ground is `--av-backdrop`, so it follows both palettes and the night by itself. A new hair,
shirt or accessory is an entry in avatar.js, its option in profile-card.js, and a value the column's
check constraint accepts (`db/avatar_wardrobe.sql` has the whole list; admin.html's `PP_AVATAR_*` lists
are the politicians' copy). Every hair and piece of clothing is open to everybody. **Every accessory is
locked behind a badge** (`badge` in `AVATAR_ACCESSORY_OPTIONS`: glasses Sözlük, sunglasses Hafta Birincisi,
headphones Oyuncu, earrings 1000 Puan): it is drawn faded under a lock, and pressed it is tried on and a line says which badge opens it
and how it is earned. Look at a new one at 40px and with every hair before keeping it. The avatar steps down only a little at night: dimmed
with the page, nobody could read it.

**Nobody is bare-chested, so the shirt is the one layer with no "none"** (`DEFAULT_SHIRT` in
avatar.js). A member with no shirt recorded wears the white one, and picking Beyaz stores **`null`**;
an explicit `'white'` row is still honoured.

**And the loading screen is the third ladder.** The sea rising in the logo is ten JPEG frames and
the same measurement once more: pure gray, three flat tones — `255` the letterforms
(`--load-logo`), `125` the sea (`--load-sea`), `0` the ground it is drawn on (`--load-ground`).
It is **per palette and not per theme**: this is a curtain rather than a page, it is dark in both,
and a splash that is pale at noon and dark at night is two different front doors. Two things about
it:

- **The overlay's own background is gated on the same class as the frames.** Switched off, the
  frames stay as drawn AND the ground behind them stays the black they were drawn against — the
  two must never disagree, or the logo sits in a brown window on a black screen.
- **`LoadingScreen.start()` calls `IstMapInk.refresh()` before it plays**, and it is the one
  surface that needs to. Everything else on the site paints after `DOMContentLoaded`; the curtain
  paints from an inline script half way down the body, before map-ink.js's own pass has run, so
  without that call the first frames come up in the gray they were drawn in and snap to the palette
  a moment later. There is a body by then, which is the condition `build()` was waiting on.

**The page's own paper IS the map's sea**, in both palettes and both themes (`--paper` ==
`--map-sea`). That is what keeps the drawing and the page it lies on reading as one sheet. (The
loading screen's rising water is still `#7d6553`, the darker first cut of it.)

**And a fourth ladder is `assets/sozcel-logo.png`** (project.html's own Oyunlar column, see its own
section) — two flat tones, near-black ink on near-white, nothing else. It is deliberately **not**
built like the avatar's own ladder: an avatar is a stamp that stays light at night on purpose, but
this mark stands ON the card that names Sözcel, so it reads that card's own two tokens,
`--lit`/`--ink`, rather than a pair of its own. That is what makes it come out plain black on the
mono palette (closest to how it was drawn) and in the earth palette's own brown ink on its own warm
paper — day or night, since `--lit`/`--ink` already carry the theme — without a second PNG per
palette. Gated on `html.ist-map-ink` exactly like the other three; switched off, the mark stays
exactly as drawn.

**And a fifth is `assets/frame.png`'s own ring** (`ist-frame-ink` in map-ink.js's `LADDERS`, gated
on `html.ist-map-ink` like the rest). The hexagon frame is drawn with a lit face and a shadow face,
two flat tones exactly like every ladder above, bound to two ordinary tokens declared next to
`--ink` — `--frame-hi` / `--frame-lo`, one pair per palette. Mono is left as drawn (the artwork's
own two grays, `#3d3d3d` / `#181818`, day and night alike); earth reads it as an actual
dark-brown/light-brown pair, and needs no colors of its own for it — `--ink` and `--brown-1` already
are that pair. Sözcel's board and keyboard are absent from the ladder entirely — pinned to `#000`,
where "the lit face" and "the shadow face" are both just black, so there is nothing for a bevel to
show and that ring stays the plain flat mask forever (see frames.css's own note).

**The petek's own rings are the one deliberate exception**, carved out in palette.css at higher
specificity: their color IS the meaning (the five-tone distance ladder, and red for whoever is
named on the top bar — see profile-card.css and "The petek" section), so a shared bevel would
flatten that distinction into one look for everybody. They keep the plain flat mask + solid
`--hexframe-stroke` color, untouched by the ladder above.

**`?ink=0` turns every ladder off, and `?ink=1` turns them back on** (`KILL_KEY` in map-ink.js,
remembered in `localStorage` because `index.html` drops the query on its way to `project.html`).
It exists because this is the one thing on the site that cannot be measured where it is written.
Filtered against unfiltered, the cost is nil in Chromium everywhere it has been looked for — a
flip-book scrub, a 305-cell petek with 73 avatars under a depth drag, and the composited layer
count and surface memory alike — and every one of those numbers is from the engine ~10% of readers
use. There is no WebKit build in the sandbox. So rather than anyone arguing from the wrong engine's
numbers, the reader carries the A/B in their pocket: open the app, note it, add `?ink=0`, note it
again. Switched off, every drawing renders exactly as it was drawn, which is the same degradation
the ready class already guarantees when the module fails to load at all.

### The map is scenery, and it drifts — `map-parallax.js`

The map is the one thing on the two pages that carry one that is *scenery* rather than content
(Hane's hero is the petek, which is the page itself and does not drift):
everything else — the two bars, the columns, every sheet — is printed **on** the screen, while the
map is what the screen is a window **onto**. On a phone that is literal: tilt the device and the
drawing behind the window shifts against you, the way the view through a real window does. Nothing
else moves — not the profile bar, not the tab bar, not the feeds, not the caption over the map, not
a sheet resting on the hero line. One implementation for both map pages; each page just loads the
script, and `router.js` re-aims it after a virtual navigation swaps `#ist-content`.

Three things about it are load-bearing:

- **The window never moves — the artwork does.** `.map-panel` is the window and is never
  transformed. What moves is each drawing inside it, and *every* drawing moves by exactly the same
  amount: the photo **and** the traced SVG overlay that carries the hit-regions. A parallax that
  moved the picture out from under its own hit-regions would quietly mis-aim every tap on the map.
  Kütüphane's phone overlay is a **sibling** of its panel rather than a child (it has to escape the
  panel's stacking context to be touchable at all), so the module collects siblings too — it is the
  same drawing over the same box and it moves with it.
- **The room to move into is drawn, not borrowed.** The artwork is scaled a few percent past its
  window (`OVERSCAN`) and the drift is clamped to exactly half that surplus per side, so the edge
  of the drawing cannot come into view however far the phone is tilted. The scale happens **about
  the point the artwork is anchored to** — centre for the maps drawn `cover`, top for Kütüphane's,
  which hangs from the top of the screen — read off each layer's own `object-position` /
  `preserveAspectRatio` rather than hardcoded per page, so the two stay registered by construction.
- **The neutral pose is wherever the phone was already being held.** The first reading defines
  "level", so a reader lying on a sofa gets the same range as one sitting upright, and an ordinary
  tilt never makes it creep. Only a tilt held *past* the end of the range drags the neutral pose
  along — which is the one case (lying down, handing the phone over) the old pose can no longer
  describe.

Off entirely on desktop, under `prefers-reduced-motion: reduce`, and while the page is hidden. On
iOS the sensor is permission-gated and the request must come from a user gesture, so it is asked
once per session on the first tap — never on load. The native app needs `NSMotionUsageDescription`
in `ios/App/App/Info.plist` for that same prompt.

### The phone's two bars — `#ist-pc-mount` (top) and `.section-rule > header` (bottom)

> **Launch state:** both bars are currently **straight** (the shoulders are parked in
> `frames.css`, see "Launch state"), and the bottom bar's KÜTÜPHANE word is hidden while the news
> is parked. Everything below about the hexagon shoulder describes what the two values restore.

A phone shows the city between two fixed charcoal bars: **who is here** at the top (the profile
bar) and **where you can go** at the bottom (Kütüphane / Hane / Kahvehane). The top bar carries two
people, facing outward from the middle: **you** (your name over your district) and **whoever holds
power over what the page is showing** — the seat card, see its own section below.

**Which end each of them stands at is the page, and it moves with the swipe.** Kütüphane seats the
politician at the left and you at the right; Hane names no seat at all and stands you alone in the
middle — until you press somebody on the petek, which is the one thing that puts another name in
your place there (see the petek's own section); Kahvehane mirrors Kütüphane — you at the left, the
seat at the right. So swiping from
Kütüphane to Hane walks your own name from the right edge into the middle, and swiping on to
Kahvehane walks it out to the left: the bar makes the same move the pages under it make, and the
middle page is the one where you are alone in the middle of it (see "Always in the middle"). One
implementation, `IstProfileCard.setBarLayout(page)` — three classes on the row, and the slide is a
FLIP it runs itself, because a flex row changing ends has nothing CSS can transition. It is applied
by `router.js` at the exact moment a virtual navigation swaps the content, so the names travel
*with* the page rather than jumping into place after it settles; that also means the bar's row is
never rebuilt on a navigation (it would take the transform with it — see `setPage`).

It is **two names in type and no portraits**: a face here would spend most of the row saying
twice what the line of type already says, and a face is what the sheet each end opens leads with
anyway. Each name is pressed as one block: yours opens your profile, theirs opens theirs. There is
no gear on this bar either — pressing a person is already the gesture, and the desktop identity
card's own `.edit-btn` is a different surface (a card in a page, with nothing else to press). Both run full-bleed edge to edge, both add the device's own
inset on top of their height (notch at the top, home indicator at the bottom), both print their
contents on `--screen-inset`, and neither moves while the three pages swipe underneath. The top
bar stands taller (`--navbar-h-top`) than the bottom one (`--navbar-h`) because it carries two lines
of type against the tab bar's one word. Heights and colors are the
`--navbar-h` / `--navbar-h-top` / `--navbar-ink*` tokens in frames.css — the colors deliberately
palette-independent between light and dark, with one exception: the earth (kahverengi) palette
overrides `--navbar-ink` to its own dark brown `--ink` instead of charcoal, via
`:root[data-palette="earth"]`, mirroring the same specificity trick the mono block uses. The top bar is one
implementation in profile-bar.css ("THE TOP BAR"); the bottom bar's colors live in frames.css
("MOBILE FIXED BOTTOM NAV") while each page still positions its own `<header>`. Never write
either bar's height as a number — the same value also reserves the space each page leaves at the
bottom so its last row of cards clears the tab bar, and one copy left behind is how the two bars
end up different heights. The game pages hide the bottom bar outright for their fullscreen board.

**On a phone the bottom bar and the logo on it are one drawing, scaled with the screen's width**
(`--fb-logo-w` 184/430, `--navbar-h` 34/430, `--fb-mark-foot` 9/430 of the width, on project.html's body; the
reference is how it stands on the owner's own 430px iPhone, so never change those three without being asked): the logo is
the same share of every phone and stands over the bar's edge by the same part of itself. Never give one
of the three a fixed number on a phone, or the logo sinks into the bar on a small one and climbs out of it
on a big one.

**Neither bar is a flat band — both are hexagon shoulders** (`--navbar-top-keep` /
`--navbar-arc` / `--navbar-bevel`, "THE TWO BARS ARE HEXAGON SHOULDERS" in frames.css). Each one's
inner edge — the profile bar's bottom, the tab bar's top — is the bottom of a **hexagon laid on
its side** and stretched the width of the screen: a straight diagonal down from each corner,
meeting a flat run across the middle. Both drop the same way, so the city between them does not
narrow toward the middle, it slides down there.

Five things about it:

- **It is a hexagon because everything else on this site already is** — the petek's cells, the
  avatar frames, Sözcel's tiles, all cut from the one drawn silhouette ("HEX FRAME" in
  frames.css). Those are the app's hexagon standing up; this is the same shape lying down, wide
  enough that only its shoulders and its floor are on screen. The two bars are the only chrome
  the reader never leaves, so the shape the whole app is built out of is the right thing for them
  to be made of.
- **It is emphatically NOT a curve, and that is measurable rather than a preference.** Fitted
  against the drawing this was traced from, the flank is a straight line to within **0.9px** over
  its whole run, and it breaks into the flat at 35.2% of the width. An ellipse (which
  `border-radius` gives for nothing) leaves the corner almost vertically; a parabola rounds the
  whole flank away. Both were tried, and both read as a bowl stamped on the bar rather than as the
  app's own hexagon behind its own name. What makes this shape what it is, is precisely that the
  flanks are dead straight and the break is sharp — anything that rounds either one takes the
  shape with it.
- **A hexagon is a polygon, so `clip-path` states it directly** — six points, px down and percent
  across, following any screen width with the drop staying exactly the number the token says. No
  SVG, no mask, no Bézier. Each bar's ink is a **layer of its own** (`#ist-pc-mount::before`,
  `.section-rule > header::before`) rather than the bar's own background, because both bars have
  children that must survive the cut: the İstanbulite logo stands clear above the tab bar, and the
  sky chart below hangs outside the profile bar entirely.
- **Each bar states its own depth, and `--navbar-bevel` is shared.** The profile bar's drop is
  deep (~65px on a notched phone) and that depth is what the two names are printed in: the bar
  only needs to be tall where the type is, so it gives the corners back to the city and keeps the
  middle. That is also why the names are **smaller** than they were (×0.766) — type sized to fill
  a rectangle runs out to where the rectangle is no longer there. The tab bar's is shallow
  (`--navbar-arc`, 12px): one word at each end and a logo in the middle, all near its floor, and
  nothing for a deep shoulder to make room for. `--navbar-bevel` is unitless on purpose: the
  polygons multiply it by 100%, and the sky chart's marks read the same number back, so the chain
  and the edge it hangs from can never be two different hexagons.
- **The profile bar's depth is a PERCENTAGE of its own box (`--navbar-top-keep`), and that is a
  correctness rule rather than a preference.** That bar's height is `env(safe-area-inset-top)`
  plus `--navbar-h-top`, and while `padding-top: env(…)` resolves correctly, **`env()` inside a
  custom property does not** on the engine ~90% of readers are on. Stated as a corner *length*
  with the drop derived from `calc(env(…) + --navbar-h-top) - corner`, that subtraction computed
  against a notch of **zero**: a 10px drop instead of 69px, so the shoulder flattened to almost
  nothing on a real phone while measuring perfectly in Chromium, where the same `env()` does
  resolve in a custom property. A percentage needs no inset at all — `100%` in the clip-path and
  in the chain's own `top` both resolve against the box the browser has already laid out, and a
  browser reporting no inset gets a proportionally shallower shoulder rather than a flat band.
  Nothing about this shape may be re-derived from `env()` in a custom property again.
  - **And a harness must not fake the inset by declaring that custom property**, which is exactly
    what hid this: the test page set `--ist-bar-h` by hand, so the one line that breaks on the
    device was never executed. Leave `env()` where the real page leaves it and override only the
    plain px token beside it (`--navbar-h-top`) to stand in for a taller or shorter box.
- **But the bottom bar's own box is inked too** (`.section-rule > header`, frames.css), in the
  same `--navbar-ink`, and that is for Safari rather than for the page. Safari 26 on iOS tints the
  strip under its floating toolbar from the `background-color` of the fixed element at the bottom
  edge of the page; a bar whose ink lived only on `::before` read as transparent, and the toolbar
  came up in the page's pale paper under a charcoal bar. It changes nothing on screen — the
  header's box lies wholly inside the `::before`'s ink in every state of the shoulder, which only
  reaches above it — and a harness confirms the bar strip pixel-identical. The top bar needs no
  such thing: Safari samples the top of the page's pixels instead.
- **Everything that clears the tab bar clears its CORNERS**, which are `--navbar-arc` higher than
  its middle. `--fb-dock` in project.html adds that token for exactly this reason: the left
  column's own left edge stands at a corner, not at the middle, so measuring its clearance
  against the middle would put the cards `--navbar-arc` closer to the bar than they have ever
  been. The compass's three marks were lifted with it (`--fb-mark-foot`), one number because the
  logo's foot is planted on the same line the two words sit on.

### The sky under the bar — removed

There used to be a chain of fifteen rings hanging under the profile bar with the sun (by day) or the
moon (by night) on one of them, driven by `IstDate.skyArc()`. It was removed for the launch, along
with its onboarding beat and its `sky.*` strings. `skyArc()` is still in `ist-date.js`; nothing
draws it.

### The two bars are omnipresent — nothing may pass in front of them

The profile bar and the tab bar are the phone's furniture: who is here, and where you can go. No
card, column or map the page draws may ever be painted over either of them. Stated once in
frames.css ("THE TWO BARS ARE OMNIPRESENT"), never per page.

It needs a rule because the tab bar's own `z-index: 100` was a **lie**. The bar lives inside
`.section-rule`, which is `position: absolute` with `z-index: 1` — a stacking context — so the 100
was scoped *inside* it and the bar actually competed against the page at 1. Kahvehane's games
column is also 1 and comes later in the DOM, so the two were tied and document order decided.
Nothing ever overlapped, so nothing revealed it — until the zoom scaled that column and it grew
over the bar and won.

Two things about the fix, both of which fail silently:

- **`.section-rule` must not create a stacking context on a phone.** It is a zero-sized nothing
  there whose only job is to hold the fixed header; `z-index: auto` lets the bar compete at the
  root, where its number means what it says.
- **The rules are `!important`, and not for tidiness.** A virtually-navigated page has its
  `<style data-page>` appended to `<head>` at navigation time, so it lands *after* frames.css and
  beats it at equal specificity. Without it the bars held on every real page load and were climbed
  over by the arriving page on every swipe — the harder bug to see, because it exists only
  mid-transition.

The bars sit at 400/401, deliberately still below the 500 overlay layer: THE sheet is a surface
that rises *over* the page and comes to rest under the top bar by its own arithmetic, which is a
different thing from a card climbing over the furniture.

### Two tabs, and a zoom stack inside one of them — `router.js` (the parts bin)

> **These four pages are no longer the app.** `project.html` is (see its own section): the flip
> book is the only page a member reaches, and `index.html` sends them there. What follows still
> describes `router.js` accurately, and the four pages still carry it and still work when opened
> directly — that is the point of keeping them, since almost every feature the app has is written
> inline in them and gets lifted into a lane of slide 12 one at a time. Nothing links to them, so
> nothing here is a route a member can take. The one live consequence: Proje prefetches nothing,
> because it can reach nothing.

The bottom bar carries **two** tabs: **İstanbulite** and **Hane**. İstanbulite is not one page
but three, stacked by **zoom** rather than laid side by side — the same city at three distances:

| Slug | What it is | Where in the stack |
|---|---|---|
| `kutuphane` | Türkiye — the national layer | furthest out |
| `kahvehane` | İstanbul — the district map, the games, the events | where the reader lands |
| `mahalle`   | the reader's own ilçe and its mahalles | furthest in |

**The grammar is: the tab is TAPPED, the depth is swiped.** A swipe **down** or a **pinch out**
goes *in* (toward the mahalle), a swipe **up** or a **pinch in** goes *out* (toward Türkiye).
Down-is-in is the petek's own convention — "a pull up is a scroll down, and down the levels is
outward" — so one gesture means one thing everywhere in the app.

**Nothing horizontal is a navigation.** A sideways swipe used to walk İstanbulite → Proje → Hane,
and it was the wrong gesture for the thing: the bottom bar names all three tabs, and a tab is a
place you *choose* rather than one you drift into on the way past. It also collided with
everything that has since learnt to read a horizontal throw of its own — Kütüphane's news deck,
Kahvehane's two decks, Proje's own page — so a reader's flick was answered by whichever listener
saw it first. router.js now drops a horizontal gesture the moment it claims that axis, without
`preventDefault`, so whatever the finger started over is free to answer it. What is left to catch
an unconsumed sideways drag is the **browser**, whose horizontal overscroll is a back/forward
navigation — which on a page whose whole job is to stand still is the page leaving for no reason
the reader can name. So `html, body { overscroll-behavior-x: contain }` in frames.css, stated once.
Vertical is deliberately not contained: it is the zoom, and pull-to-refresh is a real gesture.

Five things about it:

- **Coming back to a tab returns you to your own distance.** `lastZoom` in router.js remembers
  which level the reader was standing on, and both the swipe back from Hane and the İstanbulite
  tab itself aim at that rather than dropping everyone at İstanbul. The tab's `href` is
  re-pointed to match (`paintNav`), so the link and the gesture can never disagree.
- **The zoom is not a slide, and it moves everything.** The horizontal transition moves the two
  columns and deliberately leaves the map still; a zoom moves **every child of `#ist-content`**,
  the map included, because the map *is* the zoom. `#ist-content` is `display: contents` and so
  has no box of its own to transform — its children are the page's real grid items, and moving
  all of them together is the same picture. Going in, what is leaving grows past the screen and
  the arriving level opens out of the middle of it; going out, the reverse.
- **It is stated once, in frames.css** (`ist-zooming-in` / `ist-zooming-out` on the body,
  `ist-arriving-in` / `ist-arriving-out` on the root), never in a level's own
  `<style data-page>` — a fourth level must not be able to arrive carrying a fifth version of the
  transition. The duration is `--ist-zoom-dur`, and `router.js` reads it back to know how long to
  wait, so the wait and the animation are one number. `prefers-reduced-motion` sets it to `0ms`,
  which the router reads as "swap at once".
- **The drag follows the finger, and the release carries on from where it left off.** A vertical
  drag scales `#ist-content`'s children live (`paintZoom`); on release it either continues to
  exactly the pose the exit class would have set (`flingZoom`, so nothing jumps at the handover)
  or springs back. The inline styles die with the nodes when the content is swapped.
- **A drag that begins over something which can genuinely scroll belongs to that thing**
  (`overScroller` walks up looking for a real scroller). Mahalle's own list scrolls; Kütüphane's
  news deck and Kahvehane's two decks do not, so a vertical swipe over them zooms. Hane is not in
  the stack at all, so its vertical pull still belongs to the petek.

### The home screen — `project.html` (`HOME_SCREEN`)

#### The layered home (`HOME_LAYERS`) — what a phone shows

On a phone the home screen is **three layers on one vertical axis** — the MAP behind, the PETEK in
the middle, the BUTTONS in front — and the reader always enters standing in the middle one. It is
"always in the middle" on its own axis: the city above, the thing in your hand below, the people
in between. Nothing is a page or a sheet: the same layers are posed differently at each stop and
the finger carries them between the poses (`layersRender`, one continuous `hl.pos` from -1 to 1).

| Stop | Map | Petek | Front |
|---|---|---|---|
| **-1 Şehir** (pull down) | full strength, its two shores **joined**, standing **lower** (`hl.mapDrop`, `MAP_CITY_DROP` = 0.6 of the way to centred between the bars) | hidden — until an evening is opened | the reader's **agenda** comes up from behind the bottom bar as a **drawer** (`#fb-evdrawer`): only the evenings they said GİDİYORUM to and their own plans; pulled up it becomes the whole week. Under the top bar the **NOT / ETKİNLİK** buttons (`#fb-home-adds`) step down `ADDS_DROP` (8px, to 10px under the bar) at full strength and are pressable |
| **0 Petek** (where it opens) | faded (0.38), its two shores **apart** (`VMAP_APART`) — Avrupa a little left and barely up, Anadolu right and well down — with the petek in the water between; the map keeps `MAP_PETEK_DROP` (0.55) of the city's drop, so walking down does not lift it back up | at rest, standing on the floor of its window | tonight's **game buttons** (`#fb-home-games`) stand on the dock line under the petek, **faded with the map** (`GAMES_DORMANT`, `.fbl-dormant`): a press there only walks down to the games stop. The petek's **"+" seats live here and nowhere else** (`.fbl-seats-off` hides them at the other stops and with a file open) — this is the stop where members attach. Under the top bar, leaning on it (`ADDS_GAP`, 2px), the **NOT / ETKİNLİK** buttons stand faded the same way (`ADDS_DORMANT`): a press only walks up to the city. The petek's window starts under them |
| **+1 Oyunlar** (push up) | fainter still (0.1 — the most transparent the map ever is) | stays where it stands, as **tonight's board**: the friends' results on their hexagons | the game buttons step up `GAMES_LIFT` (28px), at full strength, and are pressable |

Letting go settles on the nearest stop (or the next one, past a flick). **Which stop the reader is on is drawn down the left edge** under the top bar (`#fb-levels`, `ensureLevels`): three house-style tiles on a hairline — a map, a petek (the reader's hexagon filled, six around it), a game console — in the order the stops lie, the current one inked; pressing another walks there. **The tabs ride the finger as the shores do** (`paintRail`, every frame off `hl.pos`): between two stops one slides in as the other slides out, both of them paper; a tab is inked only once its level is reached; a pull on the whole petek moves only them (`hl.railPull`). It **stays up over the whole petek** (`railOverWhole` lifts it, and the board's caption, out of `#fb-home` meanwhile), where it changes the whole petek's floor. It is a `div` with `role="navigation"`, never a `<nav>`: the book's own nav rules stretch a nav across the screen, over the game buttons. The marks are the city's:
they fade out by the petek stop so a mark never sits on a hexagon.

- **The map is VECTORS** (`assets/map/istanbul-map-vector.json`, built by
  `scripts/make-vector-map.py`; `ensureVmap`). The drawing's own line work is traced off
  `istanbul-map-mobile.png` **by tone** — land, kenar and ink as three even-odd paths stacked in
  that order, which reproduces the hand drawing exactly (double borders, coast, 3D side) — and every
  district's face and **cell** (its own half of every shared border) come from the mobile SVG's
  faces. Its colours are the palette's map ladder (`--map-*`), so it needs no `map-ink.js` filter.
  The two shores are clipped down the Bosphorus (`VMAP_DIVIDE`) and are **two SVGs, not two
  groups in one** (`.fbv-shore` inside `#fb-vmap`), each its own composited layer moved by a CSS
  transform. Moving a group inside one SVG re-rasterised the whole map every frame, and on an
  iPhone that stalled a stop change past its whole ease so the map jumped in one frame. For the
  same reason the marks are placed by arithmetic (`vmapMeasure` once per layout, `vmapMatrix` /
  `vmapPoint` per frame), never `getScreenCTM()`, and `layersGo` / `layersWhole` advance their
  clock by at most `LAYER_FRAME_MAX` per frame, so a frozen frame delays a move instead of eating it.
  The PNG, its tracing and the `.fb-side` copies are hidden (`.fb.fb-layers`), not removed: a
  desktop still uses them.
- **The sea is a CARTOON'S WATER in the palette's own sea colour, and the LAND moves it** (`sea.js`,
  `IstSea.mount(box, seaLand, seaThings)` / `stir()` / `unmount()`). It was brush strokes, then one flat
  colour with lines drawn along the waves, then a lit, realistic wind sea; the owner asked for each step
  and picked this one out of three, because the realistic one did not suit an app that plays like a game.
  Do not bring any of them back.
  - **It is one flat colour until something moves**: a pull between the stops, an evening's card or a note
    sending a shore aside, the logo. Then the land raises a swell in front of it, leaves a hollow
    behind it, squeezes the strait until it spills out of both ends, and rings run outward, thin out
    and are gone within a few seconds. **Nothing is drawn on a sea that stands still**: the pick came
    with small pen-drawn waves lying on it, and the owner had those taken out ("sadece o efektler").
  - **It is drawn in flat steps with hard edges**, no gradient, no texture, no line: high water is a patch
    a step lighter, and lighter again where it stands higher; low water the same darker (`LOOK.high`, the
    two heights). **Both are the sea's OWN colour** (`lightOf` / `shadeOf`, 5% at most, a pale sea
    lit less), never a colour off another token. The step is small on purpose (the owner's call,
    three times; it was 11%): the waves are strongest beside a moving coast, and a bigger one reads there as white and
    dark brown lines drawn round the land. They are read off the token on every frame that is drawn, so
    they follow the palette, the sun and the admin's overrides.
  - **There is no water under the land**, or under anything else standing on the sea (`pack`): the map is
    see-through at the petek, and so are the buttons there. And a patch runs right UP to the coast: the
    water settles as it runs in under the land, so `pack` gives the coast's own cells the height of the
    open water beside them, or every patch stops short and leaves a thin pale line round the shore.
  - **One rule makes the movement** (`Water`): a small grid of shallow water in which the flow under
    a shore IS that shore's own velocity. `project.html` hands it `seaLand()` (the drawing, its scale
    and where each shore stands now) and calls `stirSea()` wherever the shores are written
    (`layersRender`, at its end, and `deskVmapRender`); it reads the pose itself every frame, so any new gesture that
    moves a shore through those two moves the water with nothing to add. `WATER` at the top of the
    file is every number worth turning: `push` (how hard the land shoves), `beat` / `ring` (how often
    and how strongly a moving coast sends a ring), `drag` / `smooth` (how soon it calms).
  - **Everything else that stands on the sea moves it too** (`seaThings()` in project.html,
    `readThings` / `put` in sea.js): THE sheet, the week's drawer (agenda, form, replies), an
    evening's card, the game buttons, NOT / ETKİNLİK and the petek's hexagons. Same
    rule, off the boxes as they stand on the screen that frame, so a tween, a CSS transition and a
    finger are all the same to it. What slides in from an edge (`slides`) pushes the water in front of
    it and draws it back when it goes; what comes up where it stands (`k`, how much of it is there: its
    opacity, or the guest list's pop) sends a ring out, and goes down softly (`WATER.sink`), because
    water closing on a point leaves a star in every hexagon. A new surface over the map is one `put`
    there, and a `stirSea()` where it comes and goes unless `layersRender` already moves it. A sheet's
    own transition wakes the water by itself (`wireSeaSheets`).
  - **`stir()` means "look", not "run"**: it keeps an eye on the sea for a moment, and the water is only
    stepped once something has really moved. A page standing over nearly all of the sea (`N.hid`) lets
    it die down at once.
  - **At rest it asks for no frame at all** and the canvas (`.fb-sea`, the book's first child at z-index
    0, one WebGL2 quad) is empty. Reduced motion and no WebGL2 are simply the flat colour; a phone under
    ~24fps (`PACE_MS`, set below the 30 that Low Power Mode holds an iPhone to) gets half the
    resolution, then the flat colour. A game played on the home screen or a band page over it stops it.
    `?deniz=0` turns it off (remembered), `?deniz=1` back on.
  - **The whole petek's ground** (`#fb-whole-scrim`, plain `--hive-bg`) carries a second canvas over
    the SAME water, so the rings the leaving shores raise run on across it.
- **A district is a BUTTON** (`vmapPressDown/Up`): its face sinks into its own hole (a grey band
  opens along its top edge, like a pressed hexagon) and springs back. A district with an evening
  opens it; the open evening's district is **red, with its own half of every border a step
  darker** (a red copy of the kenar line clipped to its cell, `.fbv-edgesel`). Red on this map is
  the open evening alone — a week's other evenings are their marks.
- **An evening's mark is the "ist" mark in the palette's ink**: letters (`assets/ist-mark-letters.png`)
  in the paper, outline red (the earth palette's orange) until it has been opened, a light behind it while its
  file is open, and the plain `--map-ink` mark once read; there is no halo for today. The marks
  are still `#fb-home-dots`, placed off the vector map (`vmapPoint`) and re-placed every frame
  (`layersPlaceDots`), so the tour's selectors are unchanged. **A mark is PINNED to the drawing**
  (`vmapPin`): its point is worked out once per layout, in the drawing's own pixels, at the city
  stop's pose (a district whose middle is off-screen gets a point on the part that shows there),
  and then rides the map like any other point. It is never re-chosen against the screen per frame,
  or a mark slides across the drawing as the stops move it. **An evening already opened steps back**: its mark (and a
  plan's red dot) goes to 0.42 once every evening under it has been opened on the card
  (`evMarkSeen`, `ist_ev_seen_<uid>` in localStorage, pruned to the map's week), as a read note loses its red edge.
- **NOT / ETKİNLİK move as the game buttons' mirror, under the top bar** (`ensureAdds` /
  `renderHomeAdds`, `.fbl-adds`), but they LOOK like the old Posta Kutusu box (kutuphane.html's
  `.lib-box`, here `.fbl-addbox`): two small paper boxes, one at each end of the line, a 2px ink
  frame on a 3px foot, ink only, one line of capitals — "NOT EKLE +" / "ETKİNLİK EKLE +" (uppercased
  in JS). **Their forms open IN THE DRAWER, not as THE sheet** (`formInDrawer`, `showDrawerForm` /
  `closeDrawerForm`, the drawer's fourth face `#fb-fmfile`, `hl.face === 'form'`, `hl.form`): the
  form is laid into `#fb-fmbody` (`openNoteForm` / `openPlanForm` write there on the layered home,
  and into their sheets on a desktop) and the drawer comes up with it, never taller than what
  leaves the button row in view (`--fbl-form-max`, scrolling inside `.fbl-fmscroll`). The open
  form's button stands **inked and pressed**, the other at 0.45 (`paintAddsPressed`) — the
  profile's Kişiselleştir / Kefalet pose. The other button swaps the form in place, the pressed one
  again, a tap on the map, Escape, a pull DOWN on the form, or walking off the city stop puts it
  away (what was typed is kept, `saveDrawerDraft`), and the agenda comes back. Sent, a plan opens
  its card, and a note opens the whole petek on it. A drag that starts on the drawer while a form is up is
  the form's own (`formDrag` / `formRelease`, never a walk between the stops): it scrolls the form
  by hand (`.fbl-fmscroll` is `touch-action: none`, the agenda's reason), and scrolled back to its
  top the same drag takes the paper down — let go past 90px or flicked, the form goes, otherwise it
  springs back. The plan form's "‹ Bu haftam" is hidden in the drawer, and its seven day chips
  stand on ONE line, all the same width (`.fb-plan-days`, a 7-column grid: BUGÜN, YARIN, then the
  weekday's short name), so the plan form is about the note form's size. Each stands only while its table is there (`homeNotes.open`,
  `homeData.plansOpen`). Gone at the games stop, stepped away while an evening's card
  or the pulled-up agenda stands, and off the top with the whole petek or a game. The
  drawer's head no longer carries "+ YORUM" / "+ YENİ PLAN" on a phone. The level rail stands
  under the row, lowered with the map (`--fbl-levels-top`, set in `layersLayout`).
- **The note and plan forms look like a PROFILE** (the owner's call; `.fb-fm`, `formTopHTML` /
  `formStopHTML`): the reader's hexagon on an ink head with the form's title
  (`IstProfileCard.formHeadHTML`), the red band saying how many will see it and how long it stays
  (`formBandHTML`, rewritten as the slider moves; it holds at the top when the form scrolls), and each
  question a stop on the red rail (`IstProfileCard.stopHTML`, icons in `LINE_ICONS`). At 360px and
  under the rail steps aside. The same form stands in THE sheet on a desktop.
- **The agenda and the month look like a PROFILE too** (`.fb-ag`): the same ink head (the reader's hexagon
  on AJANDAM, today's number on the month), the red band (how many events, when the next is), and each
  day a stop on the red rail with **its number in the hexagon** (`agendaDayHTML`, `IstProfileCard.dayHexHTML`;
  today's filled, an empty day's dashed). **Each day stands in a frame beside its hexagon** (`.fb-ag-box`; pressed, an empty one sinks and starts a plan); an event in it is words with a red arrow (`agendaEvHTML`). The empty agenda's dashed box is a step darker inside than the paper round it.
  The month's calendar puts a red hexagon round every day with an event. The days gone by carry the owner's own cross in red (`assets/cross-mark.png`, cross.png trimmed and small), the number still read on it. **The calendar is a leaf of a wall calendar** (`.fb-cal`): lit paper hung from seven rings, the weekdays on a red strip, a ruled square per day, today's square red, the next leaves under its foot. Under the calendar stands the petek's reset countdown, naming the month ("ARALIK PETEĞİNİN SIFIRLANMASINA", `monthResetHTML`; the whole petek's own sign and clock, `petekResetHTML`). The desktop's week column
  (`deskWeekHTML`) keeps its boxes.
- **The drawer is the reader's AGENDA, not the city's listings** (`agendaListHTML`,
  head "AJANDAM"): its peek lists only what they are going to (`homeData.going`) and their own plans.
  Everything else this week is a mark on the map; saying GİDİYORUM on a mark's card is what puts an
  evening in the drawer (`answerHomeEvent` re-renders it), GİTMİYORUM takes it out.
- **The week's drawer IS the weekly agenda** (`hl.agenda`, `agendaDrag` / `agendaTo`). It stands
  `--fb-inset` in from both edges, exactly as wide as the row of game buttons under the petek, and
  at night its paper is the full `--lit` with `--lit-red` as its red (`--paper` is the sea's own colour, so anything mixed near it reads as water). There is no
  Haftalık Ajanda button on a phone (`#fb-planbtn` stays home, hidden): the drawer's paper runs from
  under the top bar to the foot of the screen, at the city only its head and first evenings show
  (`evPeek`, at most `AGENDA_PEEK_MAX`), and a pull up on it — or a press on its head — brings the
  whole week up as a page. **The peek and the page are two faces in one place** (`.fbl-stack`),
  crossing over as the paper rises: the peek lists **only the evenings there are**, under a heading
  per day that has one (`layersRenderList`), and the page is **the old agenda page itself**
  (`#fb-evweek`, `renderDrawerWeek`) — the seven days sharing the height, the evenings the reader
  is going to and their own plans in them, a day pressed to start a plan for it. That drawing is
  `planWeekDaysHTML` / `wirePlanWeek`, shared with the desktop's week sheet (`renderPlanWeek`).
  One finger position covers the pull and the page's scroll: the paper rises until it is all up,
  then the same drag scrolls the week, and scrolled back to its top it folds the paper down. The drawer takes `touch-action: none` and
  scrolls its list itself, because a native scroll would claim the folding pull with a
  `pointercancel`. **+ YENİ PLAN** in its head opens the plan form (`#fb-evadd`); the form's
  "‹ Ajanda" just closes the sheet. A desktop keeps the button and the week sheet.
- **An evening opens as a CARD PINNED TO ITS MARK**
  (`layersCardShown/Hidden`, `placeHomeCardOnMap`): the home screen's own card (`#fb-evcard`,
  `renderHomeCard`, RSVP and all) stands over the map above its mark (below it, or held between,
  when there is no room), re-placed every frame the map moves. The map **bumps up** (to
  `MAP_FILE_LIFT`, past where it hangs from the petek down) and fades a step, the shore across
  from the evening steps aside while its own stays put sideways (`VMAP_OPEN`; a card turned to
  the other shore walks them across), the drawer goes
  down out of the way (`layersDrawerAway`, `hl.cardUp`), and the **petek pops up near the foot of
  the screen, `fileLift()` (80px, less on a short screen) above the dock line, as that evening's guest list**
  (`paintHiveEventStates`, unchanged). **The guest list is the KEFİL's petek, not the reader's**
  (`IstProfileCard.setHiveFocus(id)`, set in `renderHomeCard` before the pop): the rings, the fit
  and what is drawn count from the kefil's cell (`data-focus`; a plan's creator, a city evening's
  `kefil_id`), the reader is drawn wherever they stand beside them (in the reader's own tone), and
  the reader's free seats are not drawn. **It reaches as far as the plan does** (`setHiveFocus(id, { reach })`, `hiveFocusRings`): a plan for Peteğimin peteği draws two rings round its kefil, one for İstanbul everybody on the map (to the furthest member's ring); a plan for Peteğim and a city evening stay one ring. **The hexagons keep their size**: the fit measures one ring (`hiveFitCeiling`) and the outer rings run past the window's sides, unclipped there while the guest list stands (`.fbl-popped`); the empty field is not drawn in a guest list; only the drawing's foot counts every drawn ring, so nobody is cut off below. Rings on the grid ARE the reach (`db/petek_no_bonds.sql`). A kefil not on the reader's map leaves the petek as it was;
  the reader's own plan is drawn around the reader (at (0,0), `hiveFocusIsMe`), with its reach. It goes back to the reader's own once the guest list has
  popped out (`layersPetekPop`'s finish, or `closeHomeCard` when there is no pop). It pops in **the logo's own wave**: the reader's hexagon
  first, then each ring `HIVE_CHAIN_STEP` (95ms) later, from nothing, no fade; out
  again backwards. A tap anywhere but the card, the petek or a mark puts it away; so does a drag. Put away, the drawer comes back up with the agenda.
  - **The pop is written per frame in JS (`layersPetekPop` / `popRun`), never a CSS animation.**
    Its clock advances by at most `POP_FRAME_MAX` per frame, so the frozen frames an iPhone shows
    after a tap delay the wave instead of eating it — as a keyframe it played in full on some opens
    and arrived already finished on others. The curve overshoots by 3.7% at most: the gap between
    hexagons is 6.4% of one, and the old `cubic-bezier(.34, 1.56, .64, 1)` (~10%) grew ring 1 into
    the reader's hexagon and each other. While it pops (`.fbl-popping`) nothing inside a hexagon
    transitions, and the guest list's words are written in the same call (a board's words
    CROSSFADE: a frozen copy of the old ones, `.ist-hive-name-old`, fades out over the new ones,
    `.ist-hive-txt-fresh`, so a hexagon is never blank mid-move), so the hexagons
    arrive already in their final colours rather than easing from pale to red as they grow. Each
    hexagon stays its own layer while the guest list stands (`.fbl-popped`), so nothing
    re-rasterises the moment the pop ends.
  - **Only what is drawn is in the wave** (`popCells` skips `.ist-hive-ghost` and `.ist-hive-away`):
    counted, the field's invisible rings made the way OUT wait ~0.6s before a visible hexagon moved.
    Out is faster than in (`POP_STEP_OUT` 55ms, `POP_OUT` 170ms), and the guest-list colours stay
    on until the petek has shrunk away (cleared in `layersPetekPop`'s finish, not in
    `closeHomeCard`), so it never flashes the plain petek on the way out.
- **The whole petek's floors.** With the logo pressed the petek STAYS OPEN and a vertical pull past its
  end (`onHiveOver`, `ist-hive-over`; a petek taller than the screen is dragged first), a flick or a
  tile of the rail changes what it shows, on the stops' own axis (`hl.pos` is the floor while
  `hiveWhole`): **up, the notes** over their writers' avatars (`.fb-fl-up`, caption `#fb-ncap`); **the
  middle, everybody's avatar**, with the reset countdown; **down, everybody's results tonight at once**
  (`.fb-fl-down`, `layersAtGames` turns the board on by itself, its caption and poke in a box under
  the top bar, `.fbl-gcap-whole`). It opens on the floor the reader is on (the notes from the city)
  and closing it leaves them on the stop of the floor they were on (`wholeGone`). The stops' intro
  cards wait until then. **The drawing stands still for a change of floor**: it can be
  dragged up or down only when somebody stands past the window's top or foot (`panUp` / `panDown` in
  `fitHive`), and what answers the pull is the rail. It used to give under the finger and spring back,
  with its cut foot showing over the bottom bar. A tall petek dragged up or down glides back to the
  reader's line on the way (`centerHive`). A desktop has no floors: its whole petek is the avatars with the notes over them.
- **Three floors, each in two versions: six screens and no more** (`logoPressed`). Up and down moves
  between the floors; the logo switches the floor the reader is on between its two and never moves
  them off it. City: the map / everybody with their notes. Petek: your own, as avatars / everybody's
  avatars. Games: your own with tonight's results / everybody's results. Do not give the logo a
  different job on one floor.
- **Tonight's board** (`layersPaintGames`, `IstProfileCard.paintHiveGamesStates`): always there on the games
  floor, pressed or not (`layersAtGames`; it steps aside only for an open game or card),
  every member's result stands on their own hexagon. One game reads exactly as
  Sözcel's scoreboard petek does. **Two games cut every hexagon down the middle**: the LEFT half is
  the left game button's game and the RIGHT half the right one's, each half with its own red edge
  (`.ist-hive-half`) and its own result — Sözcel's guess rows, ✓/✗ and the mistakes for the rest.
  **The names stay on the board** (small, over the results): with them hidden, a night nobody had
  played yet was a petek of blank hexagons with dashes in them. Over the petek a caption
  (`#fb-gcap`, filled by `layersPaintGames`) names the two halves' games and says how many of
  the people shown have played (`countPlayed`; "OYNAYAN: 2 / 6", or "BU GECE HENÜZ KİMSE OYNAMADI"). The caption is written whole
  and once (the line keeps its last text until the count lands) and the poke hangs under it out
  of flow (`placeGcap` counts its room), so nothing in it moves while the reader walks in.
- **The gesture is the book's, in the CAPTURE phase** (`layersDown/Move/Up`): a press is left
  alone until it moves 8px vertically; from then on the petek's own press is cancelled (a synthetic
  `pointercancel`) and the click it would end in is swallowed. It stands down while a sheet, the
  whole petek, an inline game or a locked tour beat is up (`layersLocked`), and the week's list
  keeps a drag while it can still scroll.
- **What the rest of the page asks of it.** The petek's window is `layersLayout`'s, not
  `placeHomePetek`'s coast measurement; the logo's whole petek sends the shores off the screen
  (`layersWhole`) instead of parting the `.fb-side` copies; an inline game re-poses the layers
  (`layersRender`) so the petek fades as it always did; a window widening into THE DESKTOP gives the
  card, the agenda button and the games their old places back (`syncLayers`). Arriving on a stop for
  the first time shows that stop's intro card (`layersArrived` → `introFirst`, see Onboarding).

The rest of this section describes the one screen a desktop still shows (and a phone shows with
`HOME_LAYERS` off). Where the layered home differs, the bullets above win.

The launch app is one screen, laid on the book's own İstanbul drawing (slide 12, the middle lane):

- **The map stands at full strength.** The drawing is laid in with `cover`, which on every phone
  is bound by height, and its drawn land ends at **49%** of the drawing's height (measured off
  `istanbul-map-mobile.png`). So "under the land" is a share of the book's box with nothing
  measured: `.fb.fb-home-on #fb-map` starts there (the app's own variant starts the share at the
  notch less `--fb-map-lift`, like `.fb > img`) and ends above the games.
- **The petek is that window's** and `fitHive` does the rest: it scales into whatever box it has
  and stands on its floor, which is what made the hexagons smaller without touching the petek.
- **On a phone the window starts under the COAST, not at 49%** (`placeHomePetek`, `HOME_COAST`).
  49% is where the land ends at the screen's edges; across the middle the coast is far higher,
  because the Bosphorus opens into the Marmara there, so a 49% window left a band of empty sea over
  a petek fitted to what was left — measured, a 48px hexagon on a 393×760 Safari page. The coast is
  a V and so is a honeycomb standing on its foot (its top row is its narrowest), so the window
  starts as high as **the petek's own outline** allows: every hexagon's roof (a point sloping to
  two corners, `HEX_TIP` / `HEX_SHOULDER` off `assets/frame.png`) and every name's top must stand
  `HOME_COAST_AIR` (8px) under the land above it, column by column. `homePetekShape()` measures that
  outline off the drawing as `fitHive` left it, in units of the reader's own cell — the plane is
  scaled as one piece, so the numbers are the same at any size — and `placeHomePetek` halves its
  way to the largest cell that fits, then cuts the window to exactly that. `HOME_COAST` is the
  lowest non-sea row in each 20px column of `istanbul-map-mobile.png`'s 1080×1920 canvas
  (re-measure it if the file is redrawn), mapped through the drawing's real `cover` box so the app
  and Safari each get their own line. Before a petek is drawn the window starts under the coast
  across the middle half; the CSS 49% is the fallback until the drawing is in, and a desktop drops
  the inline top.
  - **It re-cuts on every fit** (`ist-hive-fit`, dispatched at the end of `fitHive`). It converges
    in one step: the outline is size-free, so the second fit asks for the window the first one
    already has, and the top is only written when it moves by a pixel.
  - **The floor is read off the VIEW, never off the cells** (its bottom less
    `--ist-hive-foot-gap`). A refit of a plane already on screen animates its transform for
    520ms and the event fires at the start of that, so the cells are still where the last fit
    left them: the outline is safe to read mid-flight (one uniform scale at every instant), its
    position is not. Read off the cells, the window drifted a few pixels on every box change
    (the plan button arriving, the closing line) and could cut a hexagon into the coast.
  - **And the drawing is LIFTED into the paper over its land** (`--fb-home-lift` on the book,
    `HOME_LAND_TOP` — the same measurement the other way up, the highest ink per column). `cover`
    lays the drawing in from the top of the screen and the top of the drawing is empty sea, so the
    drawing and the tracing ride up together until the highest land on this screen stands
    `HOME_LIFT_AIR` (10px) under the top bar. Moved by `top`, never a transform, because the dots
    are placed through the tracing's `getScreenCTM()`. The lift is worked out from where the
    drawing would stand unlifted, so asking twice gives the same answer. The app's own variant
    adds it on top of `--fb-map-lift`. Measured on 393×760: 65px hexagons → 82px; 375×667:
    48 → 63.
  - **The names are set larger here than on Hane** (`.fb.fb-home-on .ist-hive-name`): 0.15 of a
    cell with no rem cap, in a track 0.8 of a cell wide, against profile-card.css's 0.105 capped at
    0.8rem in 0.66 — that came out at ~8px on a phone once the plane was fitted; this is ~12px. A
    name is `width: max-content` up to the track, because `fitHive` fits to the names' own boxes
    and a fixed track charged every short name the room of the longest one; two-word names break
    onto two lines. The cost is a few pixels of hexagon on tall phones, where the names now bind
    the width (393×852: 96 → 90).
  - **And the drawing's foot keeps 6px of paper, not 38** (`--ist-hive-foot-gap` on the window,
    read by `hiveFootGap` in profile-card.js). `HIVE_CARD_GAP` is Hane's room for a card opening
    upward out of the events strip; nothing rises from under the petek here.
  On the day the games are done, the closing line takes a strip at the foot of the window and the
  petek refits above it.
- **The week's evenings are DOTS** (`renderHomeDots`), from the baskı in force
  (`editionInForce('events_current_edition', …)`, today + `HOME_DAYS`). One dot per district,
  placed at the area centroid of the district's largest traced shape, through the tracing's own
  `getScreenCTM()` — so a dot is where the drawing is at any width, phone or desktop. Filled red is
  today, a red ring is later, a number is several. A district the drawing does not reach at this
  width (or the seven it never draws, `HOME_UNDRAWN_SIDE`) is an **edge tag** ("← BAKIRKÖY").
  Dots don't need the tracing to register with the drawing the way a fill does.
- **A dot opens a CARD pinned to it** (`renderHomeCard`, `placeHomeCard`): on the left a torn-off
  **calendar leaf** (`eventLeafHTML`: the month on a red band, the day's number, the weekday, the
  hour under a rule); beside it the district (red), the title, the kefil line and the
  description or place (two lines at most); and across the card's FOOT, flush, GİDİYORUM (ink) and
  GİTMİYORUM (`--lit`, never the card's own paper) — answered, the answer goes red and the other
  steps back (`.on` / `.dim`). A member's own plan has DÜZENLE / GERİ AL there instead. The buttons write through
  the same `setEventRsvp` the column used (both `event_rsvps` and `event_interest`). Above the dot
  when there is room under the top bar, else beside it on a wide screen, else below. The
  card's pages are the **whole week** (city evenings and plans together, soonest first, the
  agenda's own order — `homeWeekList`), turned with ‹ › or a sideways swipe on the card
  (`turnHomeCard`, `wireHomeCardSwipe`; left is the next evening, no wrap at either end). On the
  layered home the ‹ 1 / 2 › stands UNDER the guest list, in the room `fileLift()` leaves
  above the dock line (`#fb-evpager`, `--fbl-pager-y`), and a sideways drag ANYWHERE on the
  screen turns the page (`d.turn` in `layersMove`, `homeCardSwipeDrag` / `homeCardSwipeRelease`); the
  district, the mark and the petek's guest list follow the evening on the card. The same dot, the ×, Escape or a press on the bare map
  closes it; a press on the petek does not — looking at who is going is what it is for.
- **While a card is open the petek is its guest list**
  (`IstProfileCard.paintHiveEventStates`, `data-ev` on each cell): **kefil** (red ring, glow,
  KEFİL tag — `events.kefil_id`), **go** (red ring — `hive_event_rsvp_status`), **no** (faded —
  `hive_event_interest_status` 'no'), **none** (gray ring). The word under the name says the same.
  The reader's own hexagon comes from the page (`setHiveEventMine`), since both RPCs answer only
  for everybody else. Kept in the module and re-applied after every `renderHive`. The tapped
  district goes red on the map.
- **Friends' districts are lit at rest** (`FRIEND_DISTRICTS_LIT`, parked off — see "Launch state"): the petek announces every map
  it lands (`ist-hive-map` event / `hiveMapCells()`), ring-1 neighbours' districts go light gray
  and the reader's own (from their profile — `hive_map()` leaves the caller out) darker.
  `paintHomeDistricts` merges that with the red below; `ensureDistrictLayer` keeps the
  tracing in the book and after the frames even with nothing painted, because the dots are placed
  off it.
- **Every district with something on this week is RED** (`homeEventDistricts`, `HOME_FILL_EVENT`),
  a city evening or a plan the reader can see, painted over the gray. The dots still say
  today/later, whose and how many; the district says "there is somewhere to go here" and is the
  bigger target: a press on a red district (`.fb-dist-ev`, the one pressable part of the tracing)
  opens the same card as its dot, the city's evening first where a district has both kinds.
- **The FOCUS is solid red and breathes** (`.fb-dist-focus`, the same 1.9s pulse a story's
  countries have on Kütüphane), and the other red districts step back to 38% while there is one.
  Only the open evening's district (`homeEventDistrict`) is ever in focus: **red on this map is for
  evenings and nothing else.**
- **The member named on the bar has their district DARK GRAY, held still** (`homePickDistrict`,
  `HOME_FILL_PICK`) — pressing a hexagon shows where that person lives without saying "there is
  something on here". It wins over an evening's plain red (or the press would change nothing
  there), never over the open evening's focus. `setBarMember` in profile-card.js announces every
  name it puts up or takes down (`ist-hive-pick`, carrying the member's `neighborhood`), and every
  clear goes through it, so the map can never keep lighting someone who has left the bar. A
  district the drawing does not reach gets an ink edge tag instead (`renderHomePickTag`), said
  rather than pressed.
- **The districts' red is the MAP's at night** (`--fb-home-red` on `.fb`): after sunset
  `--ink-red` is walked down for the night paper and on the night land a red district was all but
  the colour of the ones around it, so the fill takes the drawing's own night red instead.
- **The date at the right end of the top bar opens the MONTH** (`ist-bar-date` from
  profile-card.js, `openMonthSheet` in project.html, `#fb-month-overlay`): THE sheet, a calendar
  page of the İstanbul month (Monday first, today filled red, a red hexagon round every day with an evening,
  pressing one scrolls to it) and under it the evenings from today to the month's end,
  a stop per day. City evenings come from the baskı in force (writing is not publishing), plans
  from what the events policy lets the reader see. A row in the map's week opens its card there;
  one further on is only listed. The sheet is thrown back down with the finger like the profile
  sheets (`IstSheet.swipeDown`).
- **An evening can run over several days** (`events.end_date`, `db/events_v5_ranges.sql`; the
  admin's Etkinlik form has **Son gün**, written as 23:59 İstanbul on that day): a sergi open
  Thursday to Sunday is one thing the reader can go to on ANY of those days. `homeEventDay` counts a
  running range as TODAY's (its mark is today's, it stands under today in the agenda and the month
  list), the card's leaf prints the span ("4–7" over "4 GÜN"), the month calendar lays a band across
  its days (`.fb-cal-d.rng`, pressing one scrolls to where it is listed) and its row says
  "4–7 Aralık, her gün". The week and month queries take an evening still running at the window's
  start (`eventsInWindow`, falling back to the old query on a database without the column). Only
  city evenings carry one; a plan is one day (the check constraint).
- **Today's two games are buttons at the foot** (`renderHomeGames`, off `gamesStateToday()`): the
  reader's own state only (OYNA / BİTTİ ✓ / Bugün yok), never anybody else's score. A button is
  the game's NAME over its state and nothing else — no Sözcel or Çengel mark beside it, so the
  pair reads as two words the way Tümcel's always did. A press syncs
  the day first (`syncKahvehaneForGames`) and opens the existing game sheet; closing it re-renders
  the buttons. On a desktop they stand at the head of the right-hand column (see "The home
  screen on a desktop" below).
- **Sözcel is played ON the home screen, not in a sheet** (phones; `openInlineGame` /
  `closeInlineGame`, `.fb-ingame`, `INLINE_GAMES`) — and on a desktop too, laid in the petek's
  middle column between the two side columns (`.fb-inline-game` in THE DESKTOP, the frame taking
  keyboard focus once it loads). Pressing it fades the petek's people and
  touches NOTHING else — no shores parting, no change of ground, no lit bar (the logo, untouched,
  is still the way back; Escape too) — and lays `sozcel.html?inline=1` between the two bars with
  a transparent ground (`html.ist-inline`, "THE INLINE GAME" in sozcel.html): the word's hexagons where the
  people were, the keyboard on a sheet of paper rising from behind the bottom bar (the iframe's
  foot is the bar's top edge). The day's Sözcü is posted up (`ist-inline-sozcu`) and named on the
  top bar as "Sözcü: …" (`IstProfileCard.setBarMember(member, { prefix, quiet })`). Leaving posts
  `ist-inline-leave` (keyboard down, board out) before the frame goes. The other games keep the
  game sheet. frames.css paints an embedded game's canvas at (0,1,2), which is why
  the transparent rule doubles its class.
- **Renewal**: the evenings and the games are the Kahvehane side's, so `refreshEditionColumns`
  re-reads them when that side's day turns (midnight, see "Launch state"), and a language flip
  re-reads both.

#### Plans — a member saying where they will be (`db/events_v2_plans.sql`)

A plan is "I'll be at this place, this day, this time", put up by a member and shown **only to the
members joined to them on the petek** — one bond out by default, further if they pull it out (see
"How far a plan travels" below). It is the events app at its smallest: one person going out, and
the people who know them finding out.

- **It is a row in `events`, not a table of its own**, so the card, the RSVP and the petek's
  guest-list colours work on it unchanged. `audience` says which kind a row is: `'city'` (the
  default — every row before the migration, the admin's evenings, curated through a baskı) or
  `'petek'` (a member's plan, never in a baskı: the check constraint keeps its `edition_date` null,
  so `events_current_edition()` never sees one). `created_by` is the member.
- **Who reads a plan is one function, `public.event_readable(audience, created_by, reach)`**, used
  by the events SELECT policy: the creator, and anybody within the plan's reach along `hive_bonds`
  (one bond for `'petek'`, which is every plan written before the slider; see below). The
  two-argument version is dropped by `db/events_v4_plan_reach.sql`, so a policy re-created from an
  older file fails loudly instead of quietly narrowing every plan.
  **Attached, not adjacent** — two members can stand next to each other on the grid without a bond
  (a third member's attachment put them there), and saying where you will be is personal: the fence
  is the people you actually handed a code to. The policy has **no `is_admin()` clause**: in the
  app the admin sees what any member would. admin.html reads the last 14 days' through
  `admin_watch_plans()` instead (see Genel bakış), and the privacy page says so. `event_rsvps` and `event_interest` are readable and writable only where the event is, and
  `hive_event_rsvp_status` / `hive_event_interest_status` are redefined to answer only for events
  the caller can read.
- **A plan's kefil is its creator, said by `created_by` — `kefil_id` stays null.** `kefil_id` is
  the admin-assigned voucher for a city evening and is counted on a profile as "Etkinlik Kefili";
  a member's own plans must not inflate that. The client reads `created_by` wherever it needs the
  name, and hands it to `paintHiveEventStates` as the kefil.
- **What a member may write is fenced in the INSERT policy**, and the form asks exactly that: a
  petek row, theirs, no kefil, no edition, a district, a 1–80 character title (place ≤ 80), dated
  from today's İstanbul midnight to seven days on (the days the map shows), and at most
  **five standing at once** (`PLAN_MAX`). They may **delete** their own plan (GERİ AL, which asks
  once) and **edit** it (DÜZENLE, `db/events_v3_plan_edit.sql`): the UPDATE policy restates the
  insert's fence on the new row and requires the old one to be the caller's own petek row, so an
  edit can never turn a plan into a city evening or hand it to somebody else. **A plan that moves
  asks again**: changing its day, time or district clears every answer on it (a SECURITY DEFINER
  trigger, `plan_moved_clear_answers`, since the creator holds no write on other members'
  answers); a new title or place name in the same district at the same hour keeps them. The only
  thing anybody else can do with a plan is say whether they are going. No comments, still no DMs.
  RSVPs and verdicts cascade with the row. A database without the v3 migration answers an edit
  with zero rows rather than an error (`PLAN_NO_ROW` → `plan.err.edit.missing`).
- **The admin's three write policies stop at `audience = 'city'`**, restated by the same
  migration. Policies are permissive and OR together, so the creator-only rule holds only if
  nothing else grants a write on a plan — and the admin is a member too: attached to a plan's
  creator they can read it, and the old email-only UPDATE/DELETE policies then let them rewrite it
  or flip it to `'city'`, publishing a few people's evening to everybody. The admin's own plans go
  through the member policies like anybody's; moderating somebody else's is for the Supabase
  dashboard, not the app.
- **It leaves at the midnight after its day** only because the home screen never asks for anything
  older than today — nothing deletes it.
- **On the map a plan is a SOLID RED DOT** (`.fb-pldot`) where a city evening is a dot with paper
  in it (a red ring, or red with a paper rim): no paper at all is what says it came from somebody
  you know. It was a hexagon, the petek's own shape, and read as a second icon set on the map
  rather than as a dot. Today's carries a soft red halo, later is the dot alone, several is a
  bigger dot with the number in it; off the drawing it is an edge tag with a small solid dot (full
  red today, paler later). A district carrying
  both kinds stands them side by side. Markers are keyed by kind AND district (`data-k` /
  `data-d`, `homeOpen.kind`), and `openHomeCard(kind, d, id)` can open on a given plan.
- **The card** prints the creator as "KEFİL: BEŞİKTAŞ'TAN AYŞE" for a friend's plan
  (`eventKefilHTML(k, 'plan.kefil')`; "· PETEĞİNDEN" is not said, it is what a friend's plan is) —
  adding "PETEĞİNİN PETEĞİNDEN" / "KOLONİDEN" when the creator
  is not attached to the reader and the plan reached them further out (`planFromKey`; attached
  wins whatever the plan's reach) — and "SENİN PLANIN · PETEĞİN GÖRÜYOR" (or PETEĞİNİN PETEĞİ /
  KOLONİ, `planYoursKey`) with DÜZENLE and GERİ AL on the reader's own — the creator does not
  RSVP to their own plan; their hexagon is painted as its kefil.
- **+ BİR YERE GİDİYORUM** (`#fb-planbtn`) stands under the petek, above the games (in the games'
  column on a desktop), and only once `homeData.plansOpen`: `.fb-plans-on` on the book takes the
  same room off the petek's window in the same frame. It opens **the reader's WEEK** in THE sheet
  (`#fb-plan-overlay`, under the bars, `renderPlanWeek`): every evening they said they are going to
  (`homeData.going`, city or a friend's plan) and every plan of their own, day by day across the
  seven days the map shows, read off `homeData` so the list and the map can never disagree. A
  friend's or city row puts the sheet away and opens that card on the map; a row of their own
  opens the form to edit it; "+ Yeni plan" opens it blank. The form swaps into the same body
  (`openPlanForm(ev, from)`) with "‹ Bu haftam" to go back, and a saved edit made from the list
  returns to the list. The form asks what (`title`), where (district select of all 39, fetched from `neighborhoods`
  — `nbName()` uses the same names everywhere on this screen — plus an optional place,
  `location`), when (the seven days the map shows as chips, then a time), who sees it (the reach
  slider, below) and how many people that is (`plan_reach_counts()`; without the slider,
  `homeAttached`, the `bonded` cells of the reader's own map — exactly who `event_readable()` lets
  in).
- **How far a plan travels** (`db/events_v4_plan_reach.sql`, `events.reach`, `PLAN_REACH`). The
  form's **KİM GÖRSÜN** is a three-stop slider (ui.css's `.ui-stops`, wired by `stops.js`):
  **Peteğim** (`'petek'`, ring 1 — the members standing next to the creator on the grid),
  **Peteğimin peteği** (`'petek2'`, the two rings around them) and **Koloni** (`'istanbul'` in the
  database, and İstanbul on the screen until December 2026: everybody on the creator's petek, however far). It is NOT every member: a member standing
  on another petek does not see it; that is what a city evening (`audience = 'city'`) is for.
  - **Distance is counted in CELLS of the grid, never bonds** (`hive_reaches(from, to, hops)`,
    rewritten by `db/petek_no_bonds.sql`; internal, no grant to anyone since it answers about any
    two members): axial hex distance between the two cells on one map. There used to be bonds
    besides the grid, and two people could stand side by side without one; that second concept is
    gone. Blocks win at every distance.
  - **Null `reach` is `'petek'`**: every plan written before the column, and any written by a
    cached old script, reaches exactly as far as it always did. An unknown value fails narrow
    (`plan_reach_hops`).
  - **The slider is gated on `plan_reach_counts()`** (`homePlanReach`): the function, the column
    and the wider fence arrive in one file, so `PGRST202` means no slider and no `reach` sent;
    any other failure keeps the slider without numbers. The function hands the reader three counts
    and no names — the same people `event_readable()` would let in, counted.
  - **A new plan always starts on Peteğim.** Being seen further is something the reader pulls a
    plan out to, never something inherited from the last plan; only the half-typed draft keeps a
    position. Moving the slider rewrites, live, what the stop means, how many it reaches and the
    send button (Peteğime / Peteğimin peteğine / Koloniye duyur).
  - **Narrowing a plan takes back what it gave**: `plan_moved_clear_answers` clears the answers of
    members a changed `reach` no longer reaches (widening clears nothing), or the creator's petek
    would go on showing people as going to an evening they can no longer see. The edit form says so
    (`plan.edit.narrow`). The reader's week marks each of their own plans with who sees it
    (`plan.sees.*`).
- **A bond made on the petek re-reads the plans** (`homeBondKey` in `homeFriendsFromMap`): who
  may see whose plans IS the attachments, so a code claimed in front of the reader has to bring
  the new neighbour's plans in at once. Compared against the last map seen, so a remount that
  announces the same map costs nothing; `hiveMapCells().loaded` (and `loaded: true` on every
  `ist-hive-map` event) is what tells "no map yet" from "attached to nobody", which the cells alone
  cannot. What is half-typed survives a close (`planDraft`). On success the
  sheet goes, the markers are re-read (`refreshHomeDots`) and the new plan's card opens on the map.
  A refusal is worded off the error CODE (`planErrorText`).
- **The document is `lang="tr"`, so the card, the button and the form carry their own `lang`**
  — CSS uppercases by the element's language, and an English "Take it back" would otherwise print
  "TAKE İT BACK". (The city card's buttons had the same bug and are fixed by the same line.)
- **Plans are kept out of every city list by name** (`audience !== 'petek'`): the home screen's
  `homeCityEvents`, the parked `loadEtkinlikActor`, and admin.html's event list and baskı board
  (whose loader selects `*` rather than a column list, so naming `audience` cannot fail on a
  database without the migration). An admin who is also a member sees their own petek's plans on
  the home screen like anybody else, and never on the desk.

### `project.html` — the flip book, which is the app

**It started as a rig and it is the app now.** `index.html` sends a signed-in member straight
here, and there is nowhere else to go: the three carousel pages are no longer destinations, the
bottom bar is not a tab bar, and every depth and every screen the reader can reach is inside this
one page. Twenty-four drawn frames scrubbed by the finger, three of them stops, and the middle
stop is three screens side by side.

**The four pages are demolished as PAGES, not as things.** `kutuphane.html`, `kahvehane.html`,
`anahane.html` and `mahalle.html` are still on disk and still work if opened directly — they have
to be, because nearly every feature the app has is written inline in them (the news deck, the olay
board, the coffee index, the events deck, the games hub, the TBMM chart, the politician cards).
They are a **parts bin** now: each thing gets lifted into a lane of slide 12 as its turn comes,
the way Etkinlikler, Sözcel, Haberler, Olaylar and the petek already have been. Nothing links to
them any more — not from here, not from the game pages, not from `index.html`. Deleting the files
before their contents are lifted would be demolishing the things, which is the one thing this is
not.

Twenty-four numbered frames (`assets/project/`, generated by `scripts/make-project-frames.py`) scrubbed by the finger,
with no map, no data, no page swap and none of the shared transition machinery behind them. **The
book can only come to rest on a STOP** (`STOPS`) — let go anywhere between two of them and it runs
to whichever of those two is nearer, because there is no stopping in mid-book and nothing to press
there.

**There are three stops — 1, 12 and 24 — and the two runs between them are the same kind of
thing.** A stop is where the drawing is a real screen with real things on it; 1 → 12 is one
journey and 12 → 24 is the next, and a stop in the middle of the book is not a landing the gesture
has to be told about. The release question is **local**: `bracket(at)` returns the two stops the
finger was let go between, and everything after that is decided against those two rather than
against the ends of the book — which is why the whole of "add a stop" is adding a number to
`STOPS`.

**A throw decides by direction, not by distance** (`FLICK`, the app's own 0.55 px/ms), and it
commits to the next stop *that way* rather than to an end of the book — which is what keeps a long
book crossable at all: past that speed the release goes whichever way the thumb was going, and only
a slow release falls back to whichever of the two bracketing stops is nearer. And **the thumb distance
is stated per page** (`TRAVEL_PER_SLIDE`), never per book — so adding slides makes the book longer
rather than making every page flip faster. With a fixed whole-book distance, every slide added
quietly halved the travel per page and undid the lag tuning without touching a single one of its
numbers.

It began as a rig to separate two questions that kept getting confused. If the flip is not smooth
here, it is the flip book's fault. If it is smooth here — and it is: 75 frames under the finger at
17ms each, none dropped, on a 4×-throttled CPU — then whatever made a real journey rough is
something else. That question is settled, so the rig's own instruments are gone: the slide
read-out and the "aşağı kaydır" hint were both scaffolding, and scaffolding left up on a shipped
page is furniture nobody asked for. The numbered placeholder frames still carry their travelling
dot and corner ticks, which is where the measurement lives now.

**The bottom bar is a compass, not a tab bar.** Three marks — Kütüphane, the İstanbulite wordmark,
Kahvehane — and none of them is a link; the `<nav>` takes no pointer events at all. Nothing here
is pressed, because the reader moves the app with their finger and the bar's whole job is to say
where that has put them. A tab bar answers "where can I go"; this answers "where am I", which is
the only question left once the swipe is the navigation.

Its top edge drops with the profile bar's — the same hexagon shoulder (see "The phone's two
bars") — and the three marks stand
`--fb-mark-foot` off its floor — one number, because the logo's foot is planted on the same line
Kütüphane and Kahvehane's own text sits on and the two must not drift. They sit a little higher
than they used to: with the edge above them highest at the corners, a word left on the old line
read as crowded against it at exactly the two places it is nearest.

**The mark you are standing on is the PALE one**, and the two you are not on are the ink. The bar
is not a menu of places to press: what it says is "the city is over there", so the words still to
be gone to carry the weight of the ink and the one under your feet has already been reached and
steps back. The dark one is the resting colour of a mark and the pale one is what arriving does to it.

**And a word pales one letter at a time, in the direction of the swipe.** Kütüphane → Hane inks
the K first, then the ü, the t, the ü, the p, the h, the a, the n, the e; swiping back brings them
home in the same order reversed. The front runs **the way the finger is going**, which is what
makes it one wave rather than two — both words are crossed by the same edge at the same moment, so
pulling right also pales Kahvehane's K first, and pulling back ends on the K on either word. It is
one number per word (`--f`, the front in letters travelled, written by `paintNav` →
`paintNavWave`); each letter is its own `<i>` carrying its index (`splitNavMarks`), and the stagger
is one subtraction per letter in the stylesheet. Two mirrored formulas there, not two animations
here: the reader is only making one gesture.

**And the wave has its own, even speed** (`NAV_RUN_MS`, a whole word in ~520ms). It deliberately
does not ride `lanePos` raw: the lane's release tween is 300ms of ease-out, and nine letters
crossed inside that is the snap the wave was meant to replace. Nor does it chase on the `ease()`
the cast uses — an exponential chase spends itself at the front and leaves the last letter still
going half a second later, which reads as a stutter rather than as a run. Under the finger there is
nothing to chase (the gesture is the animation, as it is for the strip itself); once it is let go
the front travels at a constant rate and every letter gets the same beat.

**The two inks are the BAR's, not the page's.** This bar is the charcoal one (see "THE TWO BARS"),
so the page's own `--ink` is black on charcoal — darker than the paper it is printed on, and
therefore not a mark at all. Both are mixed out of the bar's own label tokens instead
(`--fb-mark-off` / `--fb-mark-on` off `--navbar-ink-label` and `--navbar-ink-label-active`), which
is what those tokens are for.

The **wordmark** in the middle has no letters to count, so the same front crosses it as a gradient
stop sliding over its mask — pale side leading on the way in, trailing on the way out, the two
spellings agreeing on "all pale" at the moment the reader is standing on Hane.

All of it is **continuous**, off the same `lanePos` the wash and the hexagons run on
(`lanePresence` → `--fb-nav-0/1/2`, still what the fallback wordmark and the position dots read),
so the bar is part of the gesture rather than a report of its result. Off slide 12 the lane still
means which of the two runs the reader is on, so Kütüphane stays pale all the way out to Türkiye
and Kahvehane all the way in. One thing is deliberately **not** on that number: the font weight. A
fractional `font-weight` re-measures the type every frame and the bar would jitter its own words
under the finger, so the ink is continuous and the weight steps once, on the lane the reader
lands on.

**One thing on that bar IS pressed, and it is the logo** — bigger than the two words, resting
below the bar's bottom edge because everything else there is printed *on* the bar and this is the
one thing that comes off it. It opens **the petek**, and it is a switch rather than a door: it
stays lit while the petek is standing, because it is also the way back out (the same move
Kütüphane's Olaylar box makes). `nav` still takes no pointer events at all — only this one mark
opts back in, so the drawing under the bar's paper goes on answering a finger that lands beside it.

### Hold the logo and the app changes language — `.fb-hold-frame`

The logo is a switch that opens the petek. **Held down, it is the one other thing it can be without
becoming a menu**: after half a second the **sea rises inside the mark**, over a second and a half,
and at full the app changes language — wherever the reader is standing, because this bar is
standing there too (see "THE TWO BARS ARE OMNIPRESENT"). A language is not a mode with a door, so
it gets no tile and no settings page: it is one gesture on the thing the app is named after.

**And it is not a computed fill — it is the loading screen's OWN TEN DRAWINGS**
(`assets/loading/logo-dark-mono-01..10.jpg`), stepped through exactly like a flip book as the
finger stays down. The three states this one mark carries are kept apart by which PART of the
drawing they fill: the **ring** around the letters is the day (`--fb-day`), the **letters** are
the lane wave (`--fb-logo-a/-b/-f`), and the mark's own **body** is this. The first two are states
the app is *in*; this one only exists while a finger is on it, which is the only reason it may
share the mark at all.

**`.fb-hold-frame` is a real element, not a pseudo** (the button already spends its one
`::before`/`::after` pair on the ring and the resting fill). It is a flat red (`--fb-map-red`) cut by
`assets/loading/logo-sea-mask.png`: the water of the ten loading drawings, stacked in one file, so the
sea can be any colour and no step can arrive before its picture. `--fb-sea` (0 dry … 9 full) says which
drawing shows.

**The logo's colours, and the bar's** (the owner's choice): at rest a dark line round light letters
(`--fb-mark-line` / `--fb-mark-fill`), never the bar's own colour inside them, and both bars the same
charcoal. Pressed (`html.fb-bar-lit`), the water rises red, the line turns white and both bars fade
to the same red (450ms, `PETEK_FILL_UP`), with no glow over them. Pressed again it all goes back at half
the old speed (600ms, `PETEK_FILL_DOWN`; the bars' own times are in profile-bar.css and must match).

Seven things about it:

- **A flip, not a crossfade** (`showHoldFrame`) — the same idiom the rest of this file already
  uses for its own drawings ("a flip book flips"): each step sets `transition: none` and writes
  `--fb-sea` in the same synchronous call, so the frame snaps rather than fades. Ten
  frames over the fill's own 1.5s duration (`LANG_HOLD_FRAME_MS = LANG_HOLD_FILL / 9`), read off
  elapsed time on a `requestAnimationFrame` loop rather than counted in steps, so a dropped tick
  (a busy main thread) is never a frame the reader simply never got — the next one catches
  straight up to wherever the clock actually is.
- **A release part way is the water running back out**, fast, and nothing changes — an ordinary
  opacity fade of the frame layer (`fadeHoldFrame`), not a reverse flip through the frames: what
  it is fading TO is the resting fill already sitting underneath it (`::after`, unchanged since
  before this gesture existed), so nothing needs to be un-shown frame by frame. That is also why
  there is no "are you sure" at the other end: the mark filling to the top IS the confirmation.
- **A press that got as far as the sea rising is the language's, not the petek's** (`langHoldTook`).
  The click that follows a `pointerup` is the door, and a reader who has just watched the mark fill
  — or watched it drain — did not also ask for it. The flag is cleared by the next `pointerdown` as
  well, so a `pointercancel`, which is followed by no click at all, cannot leave it standing to
  swallow the press after it.
- **The last frame is forced at commit, not trusted to the loop's own last tick.**
  `requestAnimationFrame` runs on the browser's own refresh cadence and can land a few
  milliseconds ahead of the `setTimeout` that fires `commitLangHold` at the same `LANG_HOLD_FILL`
  mark — so `commitLangHold` explicitly shows frame 10 itself before anything else, rather than
  risking the "ta da" beat catching the mark one frame short of full.
- **The word it says back is the new language's own, in the new language** (`sayLang`,
  `lang.default` / `lang.more_english` in i18n.js — one source, since the petek's preference row
  prints the same pair). It carries its own `lang` attribute: CSS case folding is locale-aware and
  the document is `lang="tr"`, so "English" uppercased under it comes out "ENGLİSH".
- **The flip is applied before the uid is known.** `doneUid()` is a round trip on the first ask,
  and a reader who has held the mark to the top is watching for the app to change, not for it to
  find out who they are — so `I18N.setLang` runs at once and `saveToSupabase` writes the profile row
  behind it (its own `setLang` is then a no-op).
- **Keyboard and screen readers still get the petek, and the language a different way.** Enter and
  Space are the door; the same preference is a pair of buttons at the petek's innermost depth (Sen).
  This is the shortcut for a thumb, not the only route. It stands down while the onboarding tour is
  running (`ist-onb-locked`), which drives this same mark — except on the tour's own language beat
  (`ist-onb-lang`), which exists to teach it.

**What a flip repaints is registered against `I18N.onChange`, not called from the hold**
(`wireLangRelabel`), so the petek's own preference row relabels the app by exactly the same path
and neither surface has to know what the other owes. It re-reads every column in place — the cast
is never rebuilt, only its boxes filled again, the same move `refreshEditionColumns` makes, so
nothing on the strip moves under the reader — redraws the app map, and tells the game overlay's
iframe (same origin, its own `I18N`). Every cached fetch is dropped first: those caches are keyed
by nothing but "already asked", and the rows in them carry the text that was chosen when they were
built, so re-rendering without dropping them prints the old language from a fresh render.

**A page standing open is re-read in the new language, and the logo can be held over it.** Seeing
the thing in front of you in the other language is the point of the gesture, so an open band page
must not be the one place it cannot be made. The page's backdrop is the overlay layer (500) and
the bars sit at 400/401, so while a page is open `body.fb-page-on` lifts the bottom bar to 510 —
with the bar's own paper `pointer-events: none` and only the logo opted back in, so a press beside
the logo still falls through to the backdrop and closes the page as before. A plain **tap** on the
logo with a page open closes the page (what a press there always did) rather than opening the petek
over it. After a flip, `refreshAllColumns()` resolves once every box has been re-read and
`rerenderFbPage()` rebuilds the open page from its box's fresh payload in place — no grow, no
history entry, no `onOpen`, scroll position kept.

### The petek is behind the logo, and the app map is the middle lane

> **On the one-screen home (`HOME_SCREEN`) the logo opens the WHOLE petek, on the floor the reader
> is on (`logoPressed`)** (`setHiveWhole` in
> project.html, `IstProfileCard.setHiveWhole` in profile-card.js). The six-around-you petek is
> already the home screen, so the logo brings back the parked outermost depth as a switch: the
> petek's window (`#fb-map`) takes the whole band between the two bars, everybody on the reader's
> map is drawn with the empty field around them (names hidden), and everything else on the
> screen goes quiet under a paper wash (`.fb-whole-scrim`). The logo again, Escape or a press on
> the wash puts it back. The bars are not washed: pressing a hexagon still names that member on
> the top bar.
>
> - **A countdown to the petek's reset stands just under the top bar** while the whole petek is
>   up (`.fb-reset`, `paintPetekReset` / `petekResetClock`, ticking once a second only then): the
>   petek is cleared at the start of every İstanbul month (the first on 1 January 2027)
>   and members attach again, and `nextPetekReset()` is that next month start. Change the cadence
>   there and in `db/hive_month_reset.sql`, which does the reset.
>
> - **The field covers the whole screen at every width** (`measureHiveFieldReach` in
>   profile-card.js): on the home screen a desktop measures the window, not the resting middle
>   column, and the full height either way up from the reader (who stands low in the window, not
>   in its middle). Cut to the column, the field used to stop in mid-screen on a desktop.
>
> - **Nothing already on screen moves, either way.** The scale and the reader's point on the
>   screen are pinned (`_hiveAnchor`) before the window grows, and every fit while pinned is
>   placed, never animated, in the same frame as the window change. On the way out the window
>   goes back to the exact top it had (`hiveWholeTop`) before the pin is released.
> - **The field arrives as a chain**, ring by ring outward, and leaves inward; the wash comes in
>   BEFORE the heavy half and leaves AFTER the field, so no outline is ever left over a bare map.
>   The heavy half waits **two** frames, not one: a callback asked for in the press handler runs
>   in the very next rendering update, before that update has drawn anything, so with one frame
>   the shores were drawn in the same frame as the heavy half and an iPhone first showed the map
>   already half gone. The way IN is timed in JS (`startHiveChain` in profile-card.js, one ring
>   every `HIVE_CHAIN_STEP` = 95ms, each with its own 300ms fade), never as CSS
>   `transition-delay`s, and two things keep each fade visible on an iPhone, where the frames
>   after the press freeze for a few hundred milliseconds and a fade started inside them is shown
>   already finished (ring 2 used to pop while the rest faded):
>   - **The chain starts WITH the shores, not after them** — counted from the first frame of the
>     heavy half, the same moment the map starts parting, so the field grows in while the shores
>     and the buttons are still leaving. It used to wait for two on-time frames (up to 600ms),
>     which on an iPhone meant the whole 0.34s exit finished first; the priming below is what
>     keeps each fade visible without that wait.
>   - **The rings are PRIMED** while the shape is up or leaving
>     (`.ist-hive-page:is(.ist-hive-whole, .ist-hive-whole-out) .ist-hive-field`): each is a layer
>     of its own (`will-change: opacity`) and a ring not yet let in stands at opacity 0.01 rather
>     than 0, so it is painted in the frozen frames after the press instead of in the frame its
>     fade starts. A fade then only moves an opacity, which is the compositor's. Neither class is
>     on at rest, so the layers go with the shape.
>
>   The way out is still the stylesheet's (`.ist-hive-whole-out`).
> - **Three things keep it smooth on WebKit, and each one fails silently:** the field is grouped
>   into one `.ist-hive-field` wrapper per ring (a few layers, not one per hexagon); the wrapper
>   states `pointer-events: none` for good, because toggling an INHERITED property on it
>   re-styles every hexagon inside; and `.ist-hive-plane` states its own `cursor` for the same
>   reason, because `.ist-hive-pannable` flips one on the view above it. Together they took the
>   press frame's style work from ~540ms to ~36ms at 4× CPU throttle. The field is also built
>   for the scale the petek stands at (`hiveFieldScale`), not the smallest it could ever be.
>
> - **On a phone the map PARTS instead of washing out** ("THE TWO SHORES" in project.html's
>   stylesheet). The drawing is laid twice (`ensureHomeShores`), each copy masked to one shore by
>   `assets/map/istanbul-map-mobile-west.png` / `-east.png` — cut down the middle of the
>   Bosphorus and across the open water by `scripts/make-home-map-sides.py`, re-run if the
>   drawing is redrawn. With the whole petek up (`.fb-home-apart`, `partShores` / `closeShores`)
>   Avrupa yakası leaves to the left and Anadolu yakası to the right, each with its own districts
>   (`markShores`, `EAST_SHORE`), dots and tags, while the plan button and the games drop under
>   the bottom bar. They come back on a delay timed to the field's inward fade, with a small
>   overshoot. Masks rather than a clip-path because `mask-size: cover` centred is exactly
>   `object-fit: cover`. The wash stays as the press target but is clear on a phone, since
>   nothing is left under it. A desktop keeps the wash.
>   - **The paper the shores leave behind is the SEA** (`.fb.fb-home-on { background:
>     var(--map-sea) }`, `#f7f7f7` without the palette filter). At rest the drawing covers the
>     whole book, so the home screen's paper IS the map's sea; the book's own `--paper` only shows
>     once the shores have parted. The two agree in three of the four palette states but not in
>     mono by day (`#f7f7f7` against `#ffffff`), where the whole petek came up on a white that
>     matched nothing.
>   - **What moves is a plain box (`.fb-side`), never the drawing — a WebKit rule.** The drawing
>     carries `filter: url(#ist-map-ink)`, and Safari will not draw an element with an SVG
>     reference filter that is itself animated: the first version moved the masked, filtered
>     `<img>` with `translate`, and on an iPhone the map vanished the moment it set off and came
>     back as a still picture that jumped home (it looked perfect in Chromium). Each copy now
>     sits in a box with no filter and no mask, its own layer from the start (`will-change`),
>     moved by `transform`, so the drawing is painted once at rest and the move is the compositor
>     sliding a finished picture. The book's own frame (`.fb-side-src`) steps back behind the two
>     only once both have decoded (`.fb-sides-ready`); at rest the screen is pixel-identical to
>     the frame alone.
>   - **The tracing travels as a still copy.** The real `.fb-districts` is one SVG the dots are
>     placed off and a red district's press lands on, so it cannot be in two boxes: for the
>     move it steps out (`.fb-sides-moving`) and `sideTraces` puts a copy, cut to that shore's
>     districts and with its ids stripped, in each box, taken again at the start of the way back
>     so it is the map as it stands. The copies are registered with the drawing by the same box
>     and the same `xMidYMid slice`, so neither hand-over shows.

**These two swapped places.** The petek used to be the middle lane of slide 12 and the app map
used to be a layer the logo opened over whatever screen the reader was standing on. The reasoning
runs the same way in both directions: **the middle screen is the one every other screen is reached
FROM**, so what belongs there is the shape of the app — and the petek is not a place in that shape
at all, it is the reader, which is exactly what a mark on the bar should open.

Two things follow that are worth stating on their own, because both were properties of the old
arrangement that are now gone:

- **Nothing on the site dims the two bars any more.** The app map was the one deliberate exception
  to "THE TWO BARS ARE OMNIPRESENT" (frames.css), and the petek that replaced it behind the logo
  must not inherit it: pressing a hexagon names that member on the **top bar** and pressing the bar
  is how their profile is opened, so a layer over that bar would take away the second half of its
  own gesture. The petek rests under both bars, like everything else the app draws. The
  `z-index: 610 !important` that used to let the bottom bar through the map's wash is gone with it.
- **The page-load mount happens at `DOMContentLoaded`, not in `mount()`, and that is not tidiness.**
  `profile-card.js` is `defer`red while this page's own script is not, so when `mount()` runs at the
  end of the body `window.IstProfileCard` does not exist yet and `mountPetek()` returns having done
  nothing — silently, since a module that is not there is the ordinary case on a parts-bin page. So
  on a real page load the petek was only ever mounted by the **first press of the logo**, and the
  reader watched the profile fetch and `hive_map()` land from blank paper: empty on the way in,
  instant every time after, which is exactly how it was reported. A deferred script is guaranteed to
  have run by `DOMContentLoaded`, so the same call is made again there. It is the same call, so a
  standing petek is still never remounted, and on a virtual navigation (where the module is long
  since there) `mount()`'s own call is the one that lands.
- **The petek is mounted from the start and simply kept shut** (`mountPetek` in project.html,
  `#fb-petek-layer` hidden with `visibility`, never `display`). Two reasons, and the second is the
  one that is easy to miss: `fitHive` has to be able to measure the grid at any moment, and the app
  map's own middle window is the reader's cell **cloned out of this petek** — with nothing mounted
  there is nothing to clone and the map falls back to a drawn figure on every screen. Opening it
  re-mounts (somebody else's attachment may have carried the whole petek somewhere), which is also
  what plays its reveal; it is never re-mounted while the layer is open, because that would pull
  the drawing out from under a reader standing in it.

The way out is the logo and Escape, and there is deliberately no backdrop to press: the petek fills
the whole band between the two bars, so there is no backdrop left. Every hexagon is already its own
close button, and this is the same argument one level up.

### The app map — the middle lane (`#fb-map`)

The compass says **where you are**. The map says where you are *in relation to everywhere else*:
the app's windows drawn in the shape they actually stand in — the two side lanes either side of the
middle, Türkiye hanging off Kütüphane and the ilçe off Kahvehane, because those are the depths
those two lanes can reach and nobody else can — with the reader's own hexagon standing in the
middle of it.

- **A window is a `(lane, slide)` pair and nothing else.** There is no second table of places in
  `MAP_WINDOWS` — only the ones the book and the lane strip already have between them, so the map
  cannot drift from the app it is a map of. The one exception is the **middle** window, which is
  not a place on the strip at all: it is the reader, it carries no pair, and pressing it opens the
  petek — the same door the logo is, standing where the thing itself is.
- **There is no "you are here" window any more, and that is not a loss.** The map used to be
  openable from anywhere, so the question had a different answer each time it was asked; it can
  only be seen from the map now, so the answer would be the same every time. What is marked instead
  is the one thing always true of the middle: the reader is in it. That is what the red hexagon
  says, and it is still the only red on the screen.
- **Pressing a window WALKS there. It never jumps** (`travelTo`). The app moves one transition at a
  time, through every screen in between: back to slide 12 first (the lanes can only be walked from
  the middle depth), then one lane at a time, then out to the target's own depth. A map that
  teleported would be the shortcut past everything, which is the one thing the whole arrangement
  exists to prevent. `runTo` and `runLane` each take a `done` callback for exactly this, and every
  comparison against a stop is a tolerance rather than `!==`: `at` is a float, and a walk left one
  imperceptible step short never clears `traveling`, which locks the map for the session.
- **It is drawn in ink on paper, not white on a dark scrim.** The wires, the closing line and the
  windows' own fill were all drawn for a dark backdrop, because that is what a layer over the phone
  had; the middle lane's wash is the page's own `--paper` (`.fb-scrim`), so the whole drawing
  inverts — wires and line in `--ink`/`--muted`, and the windows filled with `--paper-card`, since a
  window filled with `--paper` on a `--paper` wash is nothing but its own border.
- **A badge of zero is not a badge.** It was `!= null` while this was a layer somebody opened; on a
  permanent screen a red `0` would sit there all day saying nothing, so it is `> 0`.
- **The closing line and the bottom row of windows share one box now**, so the grid gives that line
  its strip only on the day there is a line to give it to
  (`#fb-map:has(> .fb-map-done:not([hidden]))`). An unconditional reserve would take 56px off every
  other day for nothing.
- **The squares are how far into each window's content the reader has got** — Haberler as
  `dealt/total` read from the deck's own `dunya_dealt_<uid>` store (both its shapes, stamped and
  the legacy stampless array), Olaylar as `started/ongoing`, Oyunlar as `played/on today`, Anket as
  `answered/active`, and Etkinlikler as a count rather than a fraction, because an evening is not
  content to get through. Every one is best-effort and independent: a query that fails leaves its
  own square a dash rather than taking the map down. A square whose content is parked (Fikirler,
  Kahve, Yorumlar) prints a dash too — the shape of a screen must not change on the day its numbers
  arrive.
- **The middle window is the reader's OWN hexagon, cloned out of the petek.** That window is the
  reader's profile, and it already exists at the petek's innermost depth — so the cell is
  `cloneNode`d rather than redrawn, and the ring, the mask, the avatar and the badges stay the
  petek's own with no second version to keep in step. Three things the clone must be dealt with:
  every `id` in it (`#po-avatar-preview` is what the four avatar carousels replace on an arrow
  press, and the claim field is what a code is typed into — a second copy carrying them steals
  both); its place, since in the petek it is absolutely positioned on the plane by `calc()`
  against the packing's own step; and its **opacity**, which is forced to 1, because the petek's
  own reveal holds its cells at 0 for the first beats after a mount and a clone taken then would
  print an empty hexagon. `buildMap` is re-run when a mount lands, so the drawn-figure fallback is
  only ever the first paint (or a fetch that failed).
- **Red for "you are here" is the RING going red**, not a box drawn around the hexagon — which is
  what red on a hexagon already means everywhere else in the petek. It is on unconditionally: the
  middle window is the reader, and the reader is always in the middle.
- **A map PNG inside a window has to be out of flow.** The windows are sized by `aspect-ratio`, and
  an `<img>` left in flow reports its intrinsic height (1080×2420 for Türkiye's) into a box whose
  height was supposed to come from that ratio. The two argue, intrinsic wins, and every window
  comes out half again too tall and overlapping the one below it.
- **A press on a window is TRACKED by the book but never CAPTURED** (`onWindow` in `onDown`). This
  is the one thing that broke the moment the map moved inside `.fb`: the book takes pointer capture
  on the way down, which re-targets the eventual click at its own box, so every window was a dead
  button with nothing thrown — the exact trap the live-actor guard beside it documents. It is
  deliberately not a *bail* either, the way an actor is: the map fills most of the middle screen,
  and bailing would make that whole area a dead zone for the lane swipe. Tracked without capture, a
  sideways drag over a window still walks the strip and a tap on one still reaches it.
- **The press is a pointer-driven class, never `:active`** (`wireMapPress`, `.fb-map-pressing`),
  which sticks after a tap on iOS — the same reason `.fb-box` and Kütüphane's cards press the way
  they do. It mattered less while this was a layer somebody opened, since a stuck press left with
  it; on a permanent screen a window left shrunk simply stays shrunk.

**Its two ends are the real maps**, so the rig is also the place the shape question gets settled.
`OVERRIDE` in project.html swaps any frame for a picture; today the first two stops are the real
maps — frame 1 `kutuphane-map-mobile.png`, frame 12 `istanbul-map-mobile.png` — with frames 2–11
the drawn run between them (frame 7 is still a numbered placeholder). The second run, 13–24, is
numbered placeholders waiting to be drawn, and its far stop has no cast yet. One `FIT` constant switches
every frame between `cover` and `contain` together; they are never fitted individually, or no two
frames would be registered with each other, which is the one property the code owes the drawings.

**Every frame must be the same pixel size, or the book is not registered with itself.** The
in-betweens and the İstanbul end are 1080×1920 (9:16); the Türkiye end is still 1080×2420, and the
difference is visible at the 1→2 turn. On a 390×844 phone `cover` paints a 9:16 frame 475 css px
wide for a 390 px screen — **9% is lost off each side, so only the middle 82% is safe to draw in**
— while the 1080×2420 map paints exactly 390 wide and loses nothing sideways. Two frames cropped
differently is a jump, however well they are drawn.

The vertical gesture on this tab belongs to the page, not to the carousel — `verticalTarget()` in
router.js returns nothing here, because this tab *is* a flip book and the zoom stack must keep its
hands off it. The **horizontal** one is the lane strip's, below; nothing anywhere on the site
navigates on a sideways swipe any more, which is what left the axis free for it.

**Slide 12 is three screens, not one** (`LANES`, `lanePresence`, `runLane`). The book's stops are
its *depth*; slide 12 also has a sideways axis, and it is the app's own carousel laid on the one
slide that is the city:

| | Lane 0 | Lane 1 | Lane 2 |
|---|---|---|---|
| | **Kütüphane** | **the app map** | **Kahvehane** |
| what stands there | Haberler + Anket | where you are in relation to it all | Etkinlikler + Oyunlar |
| renewed at | **sunrise** (`kutuphaneDay`) | — | **sunset** (`kahvehaneDay`) |
| where the book may go | nowhere *(see TURKIYE_STOP_ENABLED)* | nowhere | nowhere *(see ILCE_STOP_ENABLED)* |

**SUNRISE RENEWS KÜTÜPHANE, SUNSET RENEWS KAHVEHANE** (`IstDate.kutuphaneDay()` /
`IstDate.kahvehaneDay()`, `syncEdition` / `heldDay` in project.html; see the Vision section of the
same name). The palette already follows the sun over İstanbul, so the app is genuinely light by
day and dark by night; this makes the sun more than a colour — each side of the strip has its own
day, and the sun turns one side's page at a time. Kütüphane's news and anket are asked for with
the Kütüphane day (`haberlerRows`, `polls_current_edition`), Kahvehane's evenings and games with
the Kahvehane day (`events_current_edition`, `gameNight()`), and nothing on this level is keyed to
the calendar date any more.

It replaced **two editions of one paper**, and the old shape is worth knowing because it is the
thing not to rebuild: a morning and an evening half of the news (`edition_half`), an Anket that
"asked" by day and "answered" by night (only its meta line ever differed — the page decides per
reader, whatever the hour), events and polls whose edition rolled at **midnight** (their resolvers
were asked with `IstDate.iso()`), and a games key that, while the games ran around the clock,
actually turned at **sunrise** while every "new word in…" countdown on the site counted to sunset.
Each column had its own clock; now each SIDE has one. `fbEdition` ('gun'/'gece') survives only as
the half of the sky — the `data-ist-edition` attribute and the night-only games flag read it — and
decides no content.

Four things about it:

- **The wide column is the NEWS and the narrow one is the ANKET, all day.** Neither trades places
  with anything. The Anket is one box and one page (`loadAnketActor`, `anketPagePayload` /
  `wireAnketPage` decide per reader whether they are being asked or shown the split), out at
  sunrise with the news and standing a whole day to be answered in.
  - **The narrow column used to be the news one story deeper by day**, which put the same object
    in both columns and had the two of them competing for the same reading. It is gone: there is
    one depth of the news (`loadHaberlerActor`, no `depth` argument left) and the narrow column is
    the question.
- **A HABER IS NOT MULTIPLE CHOICE** (`newsFootHTML`, `wirePageThrow` with no labels). A story is
  read and then thrown away, **either direction**, and that is the whole of what the gesture
  means: no buttons, no options, and nothing stamped on the paper as it goes. A story that also
  asked its own two-option question made a haber and an anket indistinguishable, and made the
  reader answer something in order to be rid of a paragraph. **The multiple choice is the Anket's
  alone** — that is the one object on the site whose direction IS an answer, and an evening's RSVP
  on the other lane is the same gesture with different words.
  - **AN AKIŞ IS NOT A QUESTION, WHICH IS WHY IT SURVIVES THIS RULE** (`newsFootHTML(inSeries)`).
    A story that belongs to a `breaking_news_series` carries two words — **AKIŞTA KAL** and
    **YETER** — and they are not an opinion about the story. They are about the **app**: YETER is
    not a view on Gazze, it is the reader telling İstanbulite to stop handing them this one
    running thing. The banned object was a story asking a question *about itself* in order to be
    got rid of; this is the reader answering a question about what they will go on being sent,
    which is the one question a feed owes its reader. A preference you cannot express is what
    makes an app feel like it is happening TO you.
  - **A story with NO seri carries nothing, and that is load-bearing rather than tidy.** AKIŞTA
    KAL on a one-off haber would promise a channel that does not exist, so a story outside a seri
    throws both ways as "done", unlabelled and unstamped, exactly as every story did before. The
    stamp appearing at all is therefore itself the signal that there is something to stay in.
  - **The right throw writes, but it delivers nothing — and it must not.** Following is the
    default, so the only verdict that changes what a reader is shown is the left one. There is
    deliberately no mechanism by which a followed story reaches somebody the admin did not put on
    the paper: "writing is not publishing" is untouched. What the right throw buys is the record,
    which a later haber in the same seri then WEARS on its kicker (`news.akis.in`) — without that
    the gesture would be indistinguishable from doing nothing.
  - `breaking_news_polls` is **parked in the database and gone from the portal**: the table and
    its rows are untouched (where a per-story poll belongs, if anywhere, is still open), but the
    admin no longer has anywhere to write one — the form's three fields and the per-card Anketler
    fold are both removed, along with their handlers. It was hidden behind one `hidden` for a
    while, which is the site's usual parking convention and was the wrong one here: what was
    parked was a surface for writing questions no reader would ever be asked. The press bar's
    "İkinci haber" forme went with the column it was about.
  - **THE HOOK IS GONE TOO** (`hook_tr` / `hook_en` / `hook_author`). The closed card printed a
    teaser the admin wrote separately, with its own byline, and the real headline was the reveal.
    The columns stay on `breaking_news` — dropping them is a migration, not a rename — and
    nothing reads them: the card front is the headline again (`newsText(n, 'title')`), the meta
    line is the age alone, and `hookText` is deleted. With the poll, it was the second of the two
    gates a story had to clear to run in an edition; a story is ready the moment it is written.
- **THE EDITIONS ACCRETE, AND THE WINDOW IS THREE DAYS WIDE** (`haberlerRows`, `NEWS_WINDOW_DAYS`,
  `db/breaking_news_v4_akis.sql`). A new baskı does **not** replace the one before it: this
  morning's paper stacks on top of yesterday's, and yesterday's stories are still standing under
  it if the reader never threw them away. The window's ceiling is the **Kütüphane day**, so at
  01:00 the reader is still holding yesterday morning's paper and its stories still say `bugün`. Exactly two things take a story out of the
  column — the reader throwing it, or it ageing past the third day — and nothing in between.
  - **The three age labels and the window are ONE fact.** `bugün` (in hours) / `dün` /
    `evvelsi gün` is the whole of what a story's age can say, because anything older is not in the
    column at all (`newsDayLabel`). The day bucket comes off `edition_date` and the hours off the
    row's own clock; a story dated today whose `updated_at` has run past a day falls back to
    saying `bugün` rather than printing a number that contradicts its own label.
  - **`news_current_edition` is no longer what the reader asks**, and is deliberately left in
    place for the admin. There is no "holdover" any more — the concept it existed to express (the
    newest edition at or before today, held indefinitely) is gone, because a story now ages out on
    its own. The press bar's Haberler forme was rewritten to ask the window's question instead,
    per the forme rule: a bucket is empty only if nothing stood in it across all three days, and
    the old holdover `warn` became "Bu sayıya haber konmadı".
  - **THE NEWS HAS ONE PAPER A DAY, AND IT GOES OUT WHOLE AT SUNRISE.** There used to be two
    (`edition_half`, `db/breaking_news_v4_akis.sql`): a sabah postası and an akşam gazetesi, the
    evening half held back until sunset. The news is Kütüphane's and Kütüphane renews once a day,
    so the half is gone from the reader (`NEWS_COLS` does not ask for it) and from the desk (the
    pair of buttons under the baskı date went with it). The column stays on `breaking_news` —
    dropping it is a migration, not a rename — and a row an older desk filed under `'gece'` simply
    comes out with the rest of its day's paper. The desk still **writes** `'gun'` when it places a
    story, only so an app still holding the old two-half reader (a cached page) reads it the same.
- **The cast is never rebuilt when a side renews.** An actor keeps its slot, its column, its poses and
  its lag; only its boxes are filled again (`refreshEditionColumns`), and only on the side that
  renewed — a sunrise re-reads Haberler and Anket and leaves the evenings and the games exactly
  where they are; a sunset does the opposite.
  A column that rebuilt itself would land its cards a few pixels off the ones beside it and the walk
  between lanes would read as the page reflowing.
- **A side renews on ARRIVAL, never on a timer** (`syncEdition`, `heldDay`). The theme flips live
  on palette.js's own 60s tick, and that is right for colour — a page going dark around you is the
  room going dark. It is exactly wrong for CONTENT: a reader half way through a story at sunrise
  must not have it replaced by the new paper, and one mid-game at sunset must not have the board
  swapped. So each side's day is re-read at a fresh `mount()`, at `landLane()` when they walk onto
  a lane, and on `visibilitychange` when the app comes back with **nothing open** — refused
  outright, not deferred, while a page or a game is up or a gesture is in flight. And every fetch
  asks `heldDay(side)` — the day the reader last ARRIVED at — never the clock, so a column re-read
  for some other reason (a vote, a throw, a language flip) cannot quietly renew a side first.
  - **The games are the one exception, because they cannot be held.** A game page runs in an
    iframe on the live clock (`IstDate.gameNight()`), so a tile drawn from last night's lineup,
    pressed after sunset, would open tonight's puzzle (or tonight's lock) under last night's name
    — and closing a game re-read the game boxes alone onto tonight while the evenings beside them
    stayed on last night's paper. So every door into or out of a game — a tile press
    (`onpressOyun`) and a game closing (`refreshOyunColumn`) — first runs
    `syncKahvehaneForGames()`, which renews whatever has turned, **the whole of Kahvehane at
    once**. A language flip (`refreshAllColumns`) is **not** an arrival and never advances the
    Kütüphane day: it can be made with a story open, and `rerenderFbPage` rebuilds that page from
    its box's fresh payload, so a renewed Kütüphane would swap the article being read for this
    morning's story. It advances only the held Kahvehane day, and only while no page is open. If it renewed, the press opens nothing: the reader is
    shown the tile that is really there now and presses that. `gamesStateToday` itself reads
    `heldDay('kahvehane')`, never the clock, like every other column.
- **A day is named for the edge it BEGAN on** (`kutuphaneDay` / `kahvehaneDay`). In December a
  Kahvehane night runs from 17:37 on through the next day; keying it on the calendar date would
  file its back half under the wrong day, and two readers on the same night would be holding
  different papers depending on which side of midnight they opened the app.

**Whether the games are night-only lives behind one flag** (`NIGHT_GAMES_ENABLED`, currently
`false`) — set true, that column becomes what this section describes: by day the three boxes
collect what the night's games will be made of (the offer/suggestion boxes below), and at sunset
the same three boxes, in the same order, ARE those games. **With the flag off, as it is now, the
games stand in their column and are playable around the clock** — the offer boxes never show, and
`onpressOyun` always opens the game rather than routing a daytime press to an offer page. What does
not change either way is *which* word/puzzle a game plays: the games are Kahvehane's, so they are
keyed to the **Kahvehane day** (`IstDate.gameNight()` / `gameNightSeed()` are `kahvehaneDay()`,
see "AND THE WORD NOW BELONGS TO A NIGHT" below) and the content changes at sunset — at noon the
reader is still playing last night's word. (`gameNight()` used to be `editionKey().date`, which
agrees at night and not by day: from sunrise it was already today, so with the games open around
the clock the word really turned at sunrise while every countdown said sunset.) The offer boxes'
own "tonight" (`tonightKey`) is deliberately `editionKey().date` instead — they stand only by day,
and the night they mean is the one that begins this evening.

| slot | gündüz | gece |
|---|---|---|
| 1. Oyun | a word for the pool → `sozcel_word_suggestions` | Sözcel, playing whichever word was chosen |
| 2. Oyun | a sentence for the pool → `tumcel_quote_suggestions` | Tümcel |
| 3. Oyun | nothing to offer — its grid is admin-drawn, not a member pool | Bulmaca |

Nothing a member writes here reaches another member except by the admin picking it (admin.html's
Oyunlar → Sözcel panel, **Kelime Havuzu**). That makes the member who came only for the games
put something into the day rather than finding a locked door until sunset — which is the whole
reason the daytime half of this column is not a scoreboard.

**AN OFFER IS NOT FLEETING — IT GOES INTO A POOL**
(`db/sozcel_word_suggestions_v2_standing_pool.sql`). What a member writes here is offered to the
app, not to tonight: it sits in the pool until the admin picks it or until its author takes it
back, and **nothing else removes it** — not a night going by, not somebody else's word being
chosen. The first cut of this column had it the other way round (`for_night`, two per-night unique
constraints, and admin.html marking every other offer for that night `'passed'` the moment one was
picked), so a member who wrote a word on Tuesday morning had it quietly killed by Tuesday's pick
and was asked again on Wednesday whether to re-send it. The city was writing into a bucket that was
emptied every evening. `tumcel_quote_suggestions` has always been a standing pool, so the two
suggestion tables are now one kind of thing rather than two, and the same rule governs any
suggestion surface added later.

- **`for_night` survives as a RECORD, not as a deadline.** It is null on a pending row and is
  written by admin.html **at the moment of picking**, naming the night that word was actually
  placed on — which is what lets the member's own box say "seçildi — bu gece bu oynanıyor" on the
  one day it is true. A word of theirs picked for an *earlier* night is not their box's business
  at all: it has been played, and the pool is open to them again.
- **Two partial unique indexes, over the live rows only** — one offer per member and one row per
  word, both `where status = 'pending'`. Partial because a word picked in March must not stop the
  pool from holding it again (it could never be played twice anyway — `sozcel_used_answers.word`
  is unique across all days, and the client checks that table before offering), and a member whose
  word was picked is free to offer another the same minute.
- **The admin's list IS the pool, oldest first** (`loadSozcelSuggestions`), with how long each
  offer has been waiting printed on its row. A pool read only from the top starves the offer that
  has waited longest, which is the same fleeting failure one level out. **Havuzdan çıkar** is the
  one other way a word leaves: the admin actually saying no to it, written as `'passed'` rather
  than a delete so the member can tell "not taken" from "still waiting" and the record of who
  offered what survives. Picking a word for a night touches **only** the row being picked — plus,
  when a night is being corrected, whatever was picked for that same night before, which stops
  claiming to be the night's word.

- **`sozcel_word_suggestions` is NOT world-readable, and that is the one place it diverges from
  `tumcel_quote_suggestions`** (which is `using (true)`). A Tümcel suggestion is a quote; a Sözcel
  suggestion is a candidate **answer**, and the admin picks tonight's word out of exactly that
  table — so world-readable, the whole candidate pool and then the answer itself would be sitting
  in a table any signed-in member can select from before the game is played. A member reads their
  own row and nobody else's; the count the box prints comes from `sozcel_pool_count()`
  (SECURITY DEFINER, one integer, no words and no identities) — the same shape
  `neighborhood_poll_results()` keeps for a vote: a count back, never who cast it.
  It replaced `sozcel_suggestion_count(date)`, which asked about one night and now answers 0 for
  every night — a **new name** rather than a defaulted argument, since two candidates differing
  only by a default make a one-argument call ambiguous (42725) rather than resolving, the trap
  `sozcel_daily_word` already documents. Tümcel's own box prints **its own** table's pending count
  (an ordinary head query — that table *is* world-readable); it used to print Sözcel's, which was
  simply the wrong number on the wrong card.
- **What is asked for is 2 or 3 SYLLABLES and the word's MEANING — never a letter count and never
  "why this word".** Sözcel's board is a syllable staircase that adopts whatever length the
  recorded word has (`WORD_LENGTH = TARGET_WORD.length`), so "5 harfli bir kelime" was asking for a
  fact about the auto-pick's own pool rather than about the game; what the staircase can actually
  draw is two or three syllables. In Turkish a syllable has exactly one vowel, so counting vowels
  IS counting syllables (`syllableCountTr` in project.html, the same thing `syllabifyTr` in
  sozcel.html produces one chunk per). And the second field is the word's **definition**, not a
  line of reasoning: `sozcel_used_answers.definition` is what the game prints once the round is
  over, so picking a suggestion copies it straight across (admin.html's `pickSozcelSuggestion`) and
  what the member wrote is the thing that actually gets used. It is nullable in the schema and
  required by the form — an older row offered before this existed is still a perfectly good word.
  The column was `note` and is renamed in place by `db/sozcel_word_suggestions.sql`, guarded on
  both sides so that file stays runnable against a fresh database and against one the first cut
  already ran on.
- **A refusal names the migration that fixes it** (`offerWordError`). Every failure used to print
  "Gönderilemedi, tekrar dene.", which is actively wrong advice for the failures that are actually
  likely — the table is not there, it is there in its first shape and has no `definition` column,
  or it is still per-night and its `for_night` is `not null` while this insert deliberately writes
  no night at all (23502) — because none of them will ever come right by retrying, and a member
  told to try again keeps trying while nobody finds out. So a permanent failure says so and names
  the file that fixes it (`db/sozcel_word_suggestions.sql`, or
  `db/sozcel_word_suggestions_v2_standing_pool.sql` for that last one); only a genuinely transient
  one says "tekrar dene". **It
  dispatches on the error CODE, never on the message**: PostgREST names the table inside the
  missing-column message *and* Postgres names it inside the RLS one, so any table-shaped pattern
  matches all three and whichever test runs first wins — two different wrong answers came out of
  trying to order those patterns before the codes were used. The message is a fallback only, for an
  error that arrives without a code, narrowest test first.
- **One live offer per member**, standing rather than per night, and two members cannot have the
  same word standing in the pool. It is an offer, not a channel to fill; changing your mind is
  withdrawing yours (`Vazgeç`, allowed only while `pending` — the RLS delete policy is the
  "unless the user revokes" half of the whole arrangement) and making another. The box stays quiet
  ("Havuzda") for as long as the offer stands, however many nights that is, because "you have
  already said your piece" does not expire either.
- **The Turkish lowercase fold is `toLocaleLowerCase('tr-TR')`, never `toLowerCase()`.** In Turkish
  `I`/`ı` and `İ`/`i` are the case pairs, not `I`/`i` — the word lists are lowercase Turkish, so a
  word folded with the invariant rule never matches the pool it is supposed to join.
- **There is no "tekrar mı, başka mı?" any more, and that is the point.** The box used to ask, on
  the morning after, whether to re-send a word that went unpicked (`lastUnpickedWord`,
  `renderSubmitAgain`) — a whole flow that existed only to paper over offers expiring. An offer
  that never expires needs none of it: the word is still in the pool, the box still says so, and
  the member is asked nothing. What survives from it is `offerWord` as the one path that writes a
  word, with its check that the word has not been played in the meantime (`sozcel_used_answers.word`
  is unique across all days, so a word taken by somebody else's offer or by the auto-pick could
  never be an answer again).

**And the word now belongs to a NIGHT rather than to a date**
(`db/sozcel_used_answers_v7_game_night.sql`). v5 resolved it with
`(now() at time zone 'Europe/Istanbul')::date`, which rolls at **midnight** — exactly right while
the games ran all day, and broken the moment they became night-only: a night spans midnight, so a
member playing at 22:00 and one playing at 01:00 were handed **two different words for the same
night**, both landing on one scoreboard. `sozcel_daily_word(candidates, p_night)` takes the night
the caller is playing, and sozcel.html passes `IstDate.gameNight()` (`sozcelGameNight()`).

**And so does EVERY OTHER KEY a night's games write.** v7 moved the word and left the rest of the
page on the calendar date, which is the same bug one layer out: at midnight the save key rolled, so
the board blanked under a reader who was still playing and handed them back the word they had
already solved; a second `game_results` row for the same word landed on the shared scoreboard; the
admin's own off-switch turned a game back on;
and the page promised "Yeni sözcük 1 saat 49 dakika sonra" some four hours before the word actually
changed. **The rule is: anything about a night's games is keyed to the NIGHT, and the only clock
that ends one is the sun.** `IstDate.gameNight()` is that key as padded ISO (`used_on`,
`game_day_toggles.game_date`), `IstDate.gameNightSeed()` is the
same night in the unpadded `YYYY-M-D` shape `game_results.date`, `game_state.date` and every
per-day `localStorage` key are written in — two functions rather than one with a format argument,
because those shapes address different columns and must never be swapped. Both are
`kahvehaneDay()` underneath — the games are Kahvehane's, and sunset renews Kahvehane — so a night
is named for the day it began on, runs on through the next day until the following sunset, and the
profile's last-played day in `profile-card.js` names it by the same key. (They
were `editionKey().date`, which is the same key at night but already TODAY from sunrise: with the
games open around the clock, the word turned at sunrise while this very countdown said sunset.)

**A "new puzzle in…" countdown therefore counts to the next SUNSET**, not to midnight
(`IstDate.nextGameNight()` / `untilNextNight()`, which the three game pages and project.html's own
offer box all share). Midnight is the middle of a night, not the end of one. Two mechanical notes:
the comparison is between real instants and never `IstDate.now()`, whose *local* fields read as
Istanbul's wall clock — subtracting it from a sunset instant silently offsets the answer by the
device's own distance from Istanbul; and because `nextGameNight()` names the next sunset *strictly
after* now, the number jumps forward a whole day at sunset rather than crossing zero, so anything
asking "are the games open" asks `IstDate.edition() === 'gece'` instead of `ms <= 0`.

The one thing deliberately left on the calendar date is the **Sözcü's own side**: a submission
deadline is midnight at the start of `used_on`, fenced that way by the RLS policy itself, so
`getIstanbulDateISO()` in sozcel.html still means the calendar day and is now only used there.

This is **not** the client-side pick v5 exists to prevent: the database still decides what the word
IS, the caller only names which night is being asked for — and reading another night's row was
always possible anyway, since `sozcel_used_answers` is SELECT-able by every authenticated user. The
auto-pick is still fenced to within a day of the server's own date, so a wrong clock cannot mint
words onto arbitrary days. Two mechanical notes: the old one-argument signature is **dropped**
explicitly, because a defaulted second parameter otherwise leaves two candidate functions and a
one-argument call fails as ambiguous (42725) rather than resolving; and `WORD_LENGTH` is derived
from the night's own key too, or a Sunday night (six letters) would ask for five-letter candidates
after midnight. That Sunday rule is now stated **once**, in `sozcelWordLengthFor` (sozcel.html),
and it governs only which pool the auto-pick proposes from: the game itself adopts whatever length
the recorded word has (`WORD_LENGTH = TARGET_WORD.length`), and what project.html asks a member to
offer is a **syllable** count rather than a letter count (see the submission column below), so
there is no second copy of the rule left to drift.

That the games are night-only at all is a real restriction: in June the window is 20:38 to 05:32,
under nine hours. It is one flag rather than a rule spread through the column precisely so a
season's data can reverse it without a refactor.

**A page is answered by THROWING it** (`wirePageThrow`, `throwFootHTML`). Right is the first
option, left the second, and the option is **stamped on the paper as it goes** so nobody ever
answers a question they did not see — the gesture Kütüphane's news deck and Kahvehane's event deck
both taught in the parts bin. One implementation for both: a story's poll
(`breaking_news_polls` → `breaking_news_poll_option_votes`, insert-only) and an evening's RSVP are
the same gesture with different words and different writes. Three notes, each of which fails
silently:

- **The stamp is authored inside the reading but moved onto `#fb-page` when the throw is wired.**
  It is printed on the paper, not written in the column, so it must not scroll with the body — and
  both close paths remove it along with any inline transform the throw left mid-flight.
- **Only a sideways drag is the throw.** The axis is claimed once and never re-decided; a vertical
  drag is handed straight back to the body's own scroll without ever calling `preventDefault`, which
  is what keeps the two from competing (`.fb-page-body` is already `touch-action: pan-y`).
- **Two buttons are rendered as well, deliberately.** A desktop reader has no finger, and a throw is
  not discoverable on its own the first time. The gesture is the fast path; the buttons are the floor.

**The RSVP throw writes BOTH tables, and that is not redundancy.** Right inserts `event_rsvps`
(presence — "somebody is going") *and* `event_interest` `'yes'`; left removes the RSVP and records
`'no'`. Hane paints them as two separate marks on the petek — a corner dot for the verdict, a red
disc for actually going — and they are not the same fact, so collapsing the *gesture* must not
collapse the *record*. A left throw is a real "no" rather than the absence of a yes, which is the
whole reason `event_interest` exists. There is no `localStorage` mirror: `event-interest.js` left
with kahvehane's own events deck, so that table IS the record now rather than a copy of one.

**THE DISTRICT MAP IS COLOURED, AND IT IS THE ANKET'S** (`paintDistrictMap` /
`clearDistrictMap`, `.fb-districts`). `renderAnketResults` has always printed the 25 districts as
rows, each wearing the colour a map would paint it with; the map is now that same colour on the
shape itself, on the drawing the reader is already looking at. The mix is computed **once** per
district and used for both, so the row and the shape can never disagree, and a district with no
votes is given no fill at all — the way its row says "Oy yok" rather than picking a colour out of
the air.

Four things about it:

- **It answers no press.** The layer is `pointer-events: none`: a district tap would be a second
  question laid over the one this map exists to answer, and where it would lead is not decided.
  The fill is the whole of it.
- **It belongs to the open PAGE, not to the screen.** The paint goes up with the result and
  `closeFbPage` / `snapFbPageShut` take it down, so the city is only ever wearing a poll while
  that poll is being read.
- **It is appended AFTER the frames rather than given a z-index over them.** The frames are
  `z-index: auto` and land in the same painting pass, so tree order is what decides — and
  `loadFrames` appends them on every mount, which is why `paintDistrictMap` re-`appendChild`s the
  layer (that MOVES it) and `unmount` drops the handle. Everything above it carries a real
  z-index — the cast (1), the middle lane's wash (2), the app map (3) — so it stays under all
  three however it got there, and walking to the map lane quiets the districts along with the
  drawing they are on.
- **The file is parsed as XML, never `innerHTML`'d into an SVG element** — the same reason
  map-ink.js builds its filter with DOM calls. A fetch that fails clears its own promise so a
  later opening retries, and leaves the reader the list, which is the whole result either way.

**The fills used to misregister, and no longer do.** The polygons were the hand-made tracing
carried over by an affine, and the tracing runs through the middle of the drawn lines and cuts
across the coasts, so a fill spilled over the 3D "kenar" into the sea on one side and fell short
of the border on the other. The script now uses the tracing only to decide WHICH district a patch
of land is: every shape it writes is the flat land face inside that district's drawn double line
in `istanbul-map-mobile.png`, found by its tone (217 ± 25) and traced round its pixel edges (see
the script's stage 3). A fill therefore stops exactly at the drawn border. Every patch of land is
at least 99% inside one traced shape, so the vote is never close; land no traced shape claims
(Esenyurt, which has no tracing at all) stays unfilled. The desktop's landscape
`istanbul-map.svg` is still the hand tracing and has not had this done to it.

**The tracing under it** (`assets/map/istanbul-map-mobile.svg`). The portrait
drawing is not a redraw: it is the landscape `assets/map/istanbul-map.png` scaled and cropped into
a 9:16 canvas, so the landscape tracing's polygons are carried over by one affine rather than
hand-traced a second time. `scripts/derive-mobile-map-svg.py` measures that affine against the
portrait artwork's own ink and rewrites the file; the SVG is **generated**, so a district's outline
is fixed in `istanbul-map.svg` and the script re-run, never edited in place — and the outlines
it writes are the drawing's own faces, not the tracing's (above). Four things about it:

- **The scale is ANISOTROPIC** (`x*0.426353 - 531.17`, `y*0.417929 + 31.53`; `sy/sx` = 0.980). The
  portrait canvas is a squeeze, not a plain zoom — fitting one scale to both axes leaves the
  borders visibly off (mean 0.79px against 0.61px, p90 2.17px against 1.28px). A full
  six-parameter affine buys almost nothing past that and starts fitting the thickness of the drawn
  lines, so it is deliberately not used.
- **It must be drawn `preserveAspectRatio="xMidYMid slice"`**, because the PNG under it is laid in
  with `cover` (project.html's own `FIT`). That is *not* the `xMidYMin meet` on
  `kutuphane-map-mobile.svg`, whose map is fitted with `contain` and hung from the top of the
  screen. Any other pairing mis-aims every region by the amount the two fits disagree.
- **The crop is the middle of the city, so two shapes are absent from the file entirely** —
  İstanbul Dışı and Avcılar, both off the portrait frame — rather than present and unreachable.
  Nine more reach only part way in and are kept whole, clipped by the viewBox exactly as the
  drawing clips them.
- **And `cover` takes more off at phone width.** Rendered at 390×844, 30 of the 33 shapes can
  actually be touched; Küçükçekmece and Arnavutköy fall outside the 9% lost off each side, and
  Şile is left a sliver. Of the 25 districts proper only Küçükçekmece is lost. That is a fact
  about the artwork's framing, not about the tracing — a district-coloured map has to say
  something about the ones the crop does not reach.

Left to right on the screen, exactly as the three tabs stand. A pull right walks the strip right,
so the reader moves *left* along it — Kahvehane, Hane, Kütüphane — and a pull left walks back. Each
lane has its own cast and they never trade places: the buttons that left to the right are
Kahvehane's and stay gone; the ones that arrive from the left are Kütüphane's.

Left to right on the screen, exactly as the two side tabs stand. A pull right walks the strip
right, so the reader moves *left* along it — Kahvehane, the map, Kütüphane — and a pull left walks
back. Each lane has its own cast and they never trade places: the buttons that left to the right
are Kahvehane's and stay gone; the ones that arrive from the left are Kütüphane's. The middle lane
has no cast at all — it is the app map, which is one drawing rather than two columns of boxes.

**THE İLÇE STOP IS PARKED** (`ILCE_STOP_ENABLED` in project.html, currently `false`). Slides 13–24 —
Kahvehane's run down to the reader's own ilçe — were never drawn: every frame is still the numbered
placeholder, and the stop they arrive at carries two dashed boxes whose content is in the parts bin.
A run of test frames ending on an empty screen is worse than no run at all, so **the run does not
exist**: a pull down on Kahvehane simply does not move the paper, exactly as the middle lane's own
vertical already doesn't. The local level is worth drawing when there are enough members per district for it
to say anything.

It is parked the way kahvehane.html's comments and Kütüphane's Olaylar column are — one flag, and
everything it gates is still written: `FRAMES` (24 → 12), `STOPS`, `laneStops()`, the app map's
`ilce` window and the wire drawn to it, and the Kahve/Yorumlar actors. Those last two must be left
**out of `CAST` entirely** rather than merely going unreached: `expandPoses` fills a table `FRAMES`
long, so with a twelve-page book nothing in `END23_POSES_*` is ever read and every slide falls back
to `POSE0` — which is `opacity: 1` at the column's resting place, so both would stand at full
strength on every screen in the app. A parked actor has to be absent, not idle.

**AND THE TÜRKİYE STOP IS PARKED TOO** (`TURKIYE_STOP_ENABLED`, currently `false`). Same flag, the
other end of the book: slide 1 and the run up to it from slide 12. The app map had said **"Yakında"**
on its Türkiye window for a while (`locked: true` in `MAP_WINDOWS`) while the *gesture* still walked
there — so the one screen the app told the reader was not ready was also the one screen a pull up on
Kütüphane delivered. The map is a map OF the app; the two may not disagree, and the map was the half
telling the truth. The `locked` flag and this one are that fact said twice, so turning the stop back
on means dropping both.

With both ends parked **the book has exactly one stop**, and that is what the rest of the release
logic hears: `bracket()` reads `STOPS` and nothing else, so a release on any lane brackets `[11, 11]`
and has nowhere to run to. Three things follow, each of which fails silently if forgotten:

- **A stop is NAMED now, never indexed.** Which of the three exist is two flags, so `STOPS[1]` and
  `STOPS[2]` are no longer İstanbul and the ilçe — they are positions in a list whose length moves.
  `TURKIYE_SLIDE` / `ISTANBUL_SLIDE` / `ILCE_SLIDE` are what `laneStops`, `paintBarLevel`,
  `MAP_WINDOWS`, `travelTo` and the cast's own `live` all read. `paintBarLevel` in particular asked
  for `STOPS[0..2]` by position and would have compared `framePos` against `undefined`.
- **`FRAMES` is the wrong lever at THIS end of the book.** Parking the ilçe run shortens the array
  and so stops those PNGs being fetched; parking Türkiye's makes frames 1–11 unreachable at the
  *start*, where a length cannot express it. So the reachable span is its own pair —
  `FRAME_FIRST` / `FRAME_LAST`, straight off `STOPS` — and it is what the loader fetches and what
  `aim`, `show` and `paintFrame` clamp to. `imgs` stays indexed by **absolute slide number**
  (assigned, never pushed, and sparse below `FRAME_FIRST`), so nothing is renumbered when a run
  comes back. Measured: the book now fetches **one** drawing on first open instead of twelve.
- **The Hikâyeler/Olaylar actors leave `CAST` with it.** Unlike Kahve and Yorumlar their `END0`
  poses *are* inside a twelve-page table and resolve to `opacity: 0`, so nothing would be drawn
  either way — but their `load` would still run, two queries on every mount for a screen nobody can
  open. Idle is not parked.

**The lane decides which way the book may move, and that is the point of the divergence rather
than a rule bolted onto it.** Standing on Kütüphane you are facing *out*, so the only depth you can
reach is slide 1 — Türkiye; standing on Kahvehane you are facing *in*, so the only one is slide 24.
Both are parked, so for now **neither lane reaches anything** and the middle never did: the middle is
where a direction is chosen, not a depth to fall down. The rule is unchanged and worth keeping
stated, because it is what the two runs come back to: **there is no way from Türkiye to the innermost
slide that does not pass through the middle** — the mall stairway in the smallest form it has had
here. The vertical drag is clamped to the lane's own run rather than springing back from it, because
paper that simply does not move says "not this way" more plainly.

Seven things about it:

- **It is not a page and not a sheet.** Nothing navigates and nothing rises from the bottom: the
  drawing underneath stays exactly where it is. That is the same argument the news page and the
  olay board make — slide 12 is the one screen all three lanes are *about*, and a surface that
  covered it would take back the very thing being answered.
- **One number drives all of it**, and it is *how present a lane is*: 1 standing on it, 0 a lane
  away either side, the linear middle in between (`lanePresence`). The middle lane's presence is
  written as the **opacity of the wash and of the map layer**, on each of those two elements — never as
  an inherited custom property on the box above them, which is what it used to be and is the single
  most expensive thing this file ever did. `box` is the ancestor of the whole book, the cast AND the
  petek, and changing an inherited custom property on an element invalidates the computed style of
  everything under it: with a real petek standing there — a few hundred hexagons, each with a masked
  frame and a masked ring — a lane walk recalculated all of it sixty times a second. The same trap
  one scope wider was `paintNav` writing `--fb-nav-0/1/2` to `<html>`, which is a whole-document
  invalidation per frame for three numbers only `nav b`'s own `--p` ever read; each mark carries its
  own `--p` now. Measured on a 4×-throttled CPU over one walk in each direction, before → after:
  **style recalc 2130ms → 1099ms, p95 51.5ms → 21.8ms, p99 157ms → 77ms, frames over 32ms 20 → 13.**
  Opacity is not inherited and is composited, so the same picture costs a composite and nothing
  else. (The trap is recorded in the petek's terms because the petek is what used to stand here and
  is what made it expensive; the map layer that stands here now is cheap either way, and the rule
  is the same.) Both the wash and the map are still that one number — they cross on
  purpose: the map starts coming in on the same frame the lane's own buttons start going out, so
  the two casts hand over in one movement rather than in two (the arriving layer used to wait for
  the back half of the pull). The same wash and fade run whether the reader arrived from Kahvehane
  or from Kütüphane.
- **An actor needs no lane table at all.** All it knows about the strip is how far the reader is
  standing from its own lane, and all that does is take its ink away (`paintCast`, one line), on
  top of whatever pose the *book* has it in. That is the whole of what makes the two casts diverge
  without either knowing the other exists. **Leaving a lane is a fade and not a slide**: an actor
  used to be pushed a lane's width sideways as well, and two things travelling in the same gesture
  — the cast one way, the strip the other — read as the page being dragged apart rather than as one
  screen giving way to another. What arrives is the map; what leaves should only stop being
  there.
- **The strip moves at most one lane per gesture.** It is a carousel of three screens, not a scrub
  through twenty-four, and a swipe that crossed two of them walked the reader straight past the
  middle — the one screen the arrangement exists to put there. The release brackets the lane the
  reader is **committed to** and the one next to it in the direction pulled, never `floor()` of
  where the drawing ended up, which at a whole number brackets the wrong pair and overshoots in one
  direction only.
- **It belongs to slide 12, exactly as the cast does.** `atLaneStop` is about where the *book* is,
  not about whether a finger is down — asking `!drag` there made the very gesture it gates
  impossible, since `armCast` runs on pointerdown and cleared the flag a frame before the drag
  read it.
- **The map lane is drawn on mount, not on arrival.** It is the screen the reader is already
  standing on when the page opens, so `buildMap()` and `loadMapStats()` both run from `mount()`;
  arriving back in the middle asks for the numbers again (`landLane`), behind the 60s cache, and
  neither is ever awaited — the book must not wait on the network.
- **A standing petek owns EVERY gesture, and the book bails rather than capturing.** The petek is a
  layer over the book now rather than one of the lanes, so there is nothing here for a drag on it
  to mean: `onDown` returns outright while it is open. It has to be a bail — the layer is inside
  `.fb`, so its events bubble to that box, and capturing there would re-target every following
  event at the box and kill the petek's own handlers outright (`wireHiveGestures`). Leaving the tab
  calls `unmountHivePage()` — the depth classes on `<html>` and the module's `_hive` both outlive
  the swapped content, and left behind they are the last word on a page that is gone.

The reader **starts on the app map, slide 12** (`START_SLIDE` / `START_LANE`) — the middle stop and the
middle lane. It is the app's own rule applied to the book: you always enter in the middle and swipe
out from there, so the shape of the whole thing is the doorstep and Türkiye is one pull away. The
lane and the depth have to agree, or the first pull down would be one the lane forbids — and for the
same reason `goto()` sets the lane from the slide it is given. The entry frame is also the one
fetched **alone** ahead of the rest, since that is the drawing that has to be up before anything
else has arrived.

**The three games are still pages of their own, but the book never actually leaves for one.**
`sozcel.html`, `tumcel.html` and `bulmaca.html` are real, otherwise-unmodified pages — fullscreen
boards, which is why they were never carousel pages — but the Sözcel tile opens its page inside an
iframe (`#fb-game-overlay` / `#fb-game-frame`) laid over the book rather than navigating to it: no
reload, no lost place in the flip. This is the same trick `kahvehane.html`'s own (now parked) game
deck used, and the game pages already carry both halves of it unchanged — `window.self !== window.top`
hides their own nav/columns behind `body.embedded-game` and turns their back arrow into a
`postMessage('ist-close-game-overlay', …)` instead of a navigation, which `wireGameOverlay()` in
project.html listens for to close the layer. A page opened this way is torn down on close
(`frame.src = 'about:blank'`) rather than kept alive behind the layer, so the next open is a fresh
start.

**It arrives as THE sheet, the same object the profile bar's own name opens.** Not a bespoke pop
up with a geometry of its own: the same `.ist-sheet-overlay` markup, the same `IstSheet.open` /
`IstSheet.close`, the same 0.55s slide up from the bottom, and on a phone the same resting position
under the profile bar that `IstSheet.position` measures live — so the game clears the bar instead of
sitting under it, and there is no second transition language on the site to keep in step. (It used
to open behind two paper curtains that slid in from above and below and lifted once both the slide
and the iframe's `load` had finished; that choreography is gone.)

What this page states for itself is only what is genuinely its own. The iframe fills the sheet edge
to edge rather than sitting in the padded, scrolling `.ist-sheet-body` every other sheet carries,
because a game page brings its own chrome and does its own scrolling (`sozcel.html`'s `layoutGame()`
must measure the room it is actually given, untransformed). And **the tab bar stays up**: on a phone
the *overlay's* own bottom is lifted to clear it, so the backdrop stops there too and the bar is not
merely visible but still pressable — every other sheet on the site runs flush off the bottom edge
and comes to rest over that bar, which is right for something read for a moment and dismissed, but a
game is where the reader stays, with a keyboard under their thumb, and the bar saying where they are
must not be what disappears for it. The sheet is anchored to the overlay's bottom edge either way, so
it lands exactly above the bar with the keyboard resting on it, and it takes its bottom border back
(frames.css drops it precisely because a sheet normally runs off the screen).

**One frame, not two.** The game pages outline their board (`#play-area`) when embedded and no longer
outline the whole `.game-panel` around it: the sheet is already a bordered window, so the panel
outline drew a second line a few pixels inside the first with nothing between them. The window is the
panel's box. The five floating top buttons are on one line with it — all three groups (back arrow,
scoreboard, the right-hand controls) on the same 14px inset with the same 6px between them and drawn
icons at the same size as the discs beside them; they used to carry three different insets and two
different gaps, so the row was ragged and the help icon sat almost on the sheet's own border. Closing is the sheet's own close, with
the `src` torn down in its `after` callback so the game is unloaded once the sheet is off-screen
rather than mid-slide; the game's back arrow, the backdrop and Escape are all ways out. A teardown
of the page itself (`unmount()`) has nothing left to slide in front of and skips straight to hidden
(`closeGameOverlay(true)`).

**And a game is not a PAGE: visiting one of the three directly is shut.** The embed is the only
way in, so a top-level hit on `sozcel.html` / `tumcel.html` / `bulmaca.html` is a typed address, a
stale bookmark or a search result — nothing on the site has linked there since the parts bin was
demolished. What it used to serve was that bin's own chrome (a masthead, a "‹ Geri" and a column
of links to the other two games) around a board whose day switches and sequence gates only mean
anything inside the app: the app's front door standing open round the back. Each page's head
therefore opens with one line — `if (window.self === window.top) location.replace('project.html')`
— and the reasoning is written out once, in sozcel.html; the other two point at it.

Three things about that line, each of which fails silently if changed. It is `location.replace`
and never an assignment to `href`, so the bounce leaves no history entry for the device's own back
gesture to land back on. It stands **first in the head**, ahead of every shared module, so a
visitor being bounced is never made to wait on a megabyte of scripts for a page they will not be
shown. And it is the **same fact** the back arrow further down each page already reads
(`window.self !== window.top`) — so embedded it is a no-op, which is every real opening, and there
is one test for "am I the app's game or a stray URL" rather than two that can disagree.

The `<a href="project.html">` fallback on the back arrow and the bottom-bar link stay exactly as
they were: they are what the markup says before the embed script runs, and a page that has been
replaced never gets to use them. Tümcel and Bulmaca are tiles too now, the other two slots of
Oyunlar beside Sözcel (see "What each screen carries" below) — all three open through the same
embed.

**The first frame is fetched alone, and that is the whole of why the page feels quick.** Every frame
has to be decoded before the book can reach it — an `<img>` whose bytes are not ready paints
nothing, and a blank page mid-flip is worse than a wait at the start — but waiting for the whole
book means staring at the word "loading" while ~4 MB of drawings arrive. Starting every download at
once shares the connection between all of them and the first page arrives no sooner than the last:
measured on the twelve-frame book over a 4 Mbps link, 7.9s for both. Fetching frame 1 by itself
puts it on screen at **2.1s** (the page itself is ready at 1.8s, so the frame costs 0.3s), and the
rest have the rest of the wait to arrive in — all fetched at once, then decoded one at a time, because simultaneous decodes of a
1080×1920 image allocate ~8 MB of surface each, and the book is twenty-four of them. `fetchPriority` alone does not do this: it
reorders a queue, it does not empty one. The gesture arms only when every frame is in, so the book
is never asked for a page it does not have.

**And none of that wait is shown.** All of it happens behind **the loading screen** — the sea rising
in the logo that `index.html` opens with (`loading-screen.js` / `.css`, the same overlay markup, the
same `resolveLoading` handle), which this page starts with `{ force: true }` because `index.html`
has already marked the browser session as entered on its way here and what is being waited for
*here* is not entry but the app itself. `load()` calls `resolveLoading` in a `finally`, so a page
torn down mid-fetch still lets the screen go rather than leaving the reader on black paper. The
count that used to stand over the first drawing while the rest arrived (`.fb-loading`, "2 / 24") is
gone with it: the app has one wait and one place it is shown, and a page reporting its own assembly
is the app looking like it is still being built at the exact moment it should look like a book.
The other end of the same rule is that a signed-in reader **never waits the rise out on
`index.html`**: `checkSession` hands them straight to `project.html` the moment it knows, leaving the
overlay up, unresolved, until the navigation takes it — otherwise it is the same animation twice
with a page load in the middle.

**The cast is the point of the rig now.** A stop carries real things — buttons, panels, the page's
own furniture — and `CAST` in project.html is where each one is declared: an element, the stop it
belongs to (`live`), and a pose per slide. Three rules make them work:

- **An actor's shape is a word, not a stylesheet.** The drawing gives the app exactly one
  button — a rectangle — stacked three to a column: a wider column and a narrower one, both the
  same height. An actor declares `col: 'l' | 'r'` — which side of the screen it is docked to —
  beside its `live` and `lane`, plus `mirror: true` on the lanes whose wide column is the right
  one, and `.fb-box` / `.fb-col-l` / `.fb-col-r` / `.fb-mirror` / `.fb-slot-0/1/2` state the
  geometry once
  for every column on every lane — `stackActors()` is what turns one column description into
  its three sibling actors. An actor's own class (`fb-events`, `fb-oyun`) says what it is OF and
  never how big it is. **One number splits the line** (`--fb-unit`, five units wide, three to
  the wide column and two to the narrow one — see "What each screen carries" below):
  wide:narrow width is always 3:2, and the left column's margin, the right column's margin and the gap
  between them are all `--fb-inset`, the same number. A slot with nothing to put in it —
  whether that column is a feed with fewer than three things or a fixed set with one of its
  three switched off — is drawn `.fb-empty`: a dashed rectangle, the same "nothing here"
  convention the rest of the site already uses, marking where the thing would be rather than
  leaving a blank gap.
  **The kicker stands OUTSIDE its box**, on its own line just above it and ranged to the edge that
  column is ranged from — BUGÜN over the card rather than in its top corner. Inside, the kicker and
  the timestamp shared one line pinned to its two ends, so any box whose meta ran long ("Bu geceye
  bir kelime öner") printed the two on top of each other; and a category is a **heading over** a
  card rather than one more thing crowded into it. The room it takes is stated once
  (`--fb-kicker-h`) and both `--fb-box-gap` and `--fb-band-h` are built from it, or a kicker taller
  than the gap it hangs in would print over the box above it and the page a box grows into would
  open with the top kicker standing outside its own window. **And the gap between two cards is two
  halves, set against each other**: the air ABOVE a kicker (`--fb-inset * 0.6`, the multiplier
  inside `--fb-box-gap`) and the air BELOW it (`--fb-box-tag-gap`, between the kicker and the card
  it names). Above must stay larger than below — that order is the whole of why a kicker reads as a
  heading over the card under it rather than as a caption under the card over it — but it started
  at 12.6px against 4px, of which **2px is spent under the border and never seen** (`.fb-box .k` is
  positioned `bottom: 100% + gap` against the **padding** box, so the air the reader gets is the
  gap minus the 2px top border), leaving ~16px over the kicker against ~3px under it: the word sat
  almost on its own frame with a long run of empty paper above it. They are moved **against each
  other**, ~2px each — so the sum barely changes (26.2px → 26.4px) and only the kicker inside it
  moves, leaving the slots, `--fb-band-h` and the window a box grows into where they were. Changing
  one half without the other is what would move them.
  Two consequences, both of which fail
  silently: `.fb-box` is `overflow: visible` (a clipping box cuts the kicker off entirely), so `.m`
  states its own clamp; and the kicker is left **out** of the press's `translateY(3px)` — it is not
  on the face that sinks, and riding it down would close the gap it hangs in.
  A lane that restated any of this would land its cards a few pixels off
  the lane before it, and the walk between them would read as the page reflowing.
- **An actor belongs to one stop and one lane, not to the book.** It is alive only while the book
  is *resting* on that stop and the reader is standing on that lane — not mid-drag, not
  mid-run-out, not on a different stop, and not a lane along (`armCast`). Events and Sözcel are
  slide 12's *and* Kahvehane's, so they are as inert on slide 24 as they are on slide 1, and as
  inert on Kütüphane as they are on either. And **a press that lands on a live actor is that actor's, not the book's** — the drag
  handler must bail out on one. Without that the book swallows its own buttons: it takes pointer
  capture on the way down, which re-targets the eventual click at the capturing element, so the card
  never hears it. It looks exactly like a dead button and nothing throws.
- **An actor carries real data.** `load(el, slot)` is called once per mount, per box, after the
  element exists and awaited by nothing — the book must never wait on the network. A column's
  three boxes share one fetch: Olaylar still shares it the plain way (`stackFetch`, one query,
  rows filled into slots in order), while Etkinlikler and Haberler fetch once and then bucket the
  result themselves — by Istanbul calendar day and by category respectively — because which slot
  a card lands in is a fact about the card, not just how new it is (see "What each screen carries"
  below).
- **A box opens into the band it stands in** (`#fb-page-overlay`, `openFbPage`). A box has room
  for a timestamp and two lines of headline under the kicker standing over it; pressing it opens
  the whole of what it was
  naming, and the one place that page can go without covering what it came out of is the band
  itself — the left column's left edge, the right column's right edge, the top slot's top edge and
  the dock line. It is the same argument Kütüphane's news page and Kahvehane's event page make, and
  it is **THE sheet** either way (same markup, same `IstSheet.open`/`close`); only the way it
  arrives differs, and that arrival is the shared `IstSheet.grow` — one clip-path run from the
  pressed card's own box out to those four edges. The rect is the band's own tokens and nothing
  else, which is why they are declared on `html` rather than on `.fb-cast`: the overlay is
  body-level and cannot inherit from the cast, and a second set of numbers would land the window a
  pixel or two off the boxes it came out of. Head over a scrolling body — the card's own two
  corners with the way back beside them, and everything the card only had room to name underneath;
  the red category flag follows the column the page came out of (`.fb-mirror`), the head
  deliberately does not, because the arrow and the kicker should land in the same place on every
  lane. **Four ways out, and they are one way out**: the hand-drawn arrow, a press outside, Escape,
  and the device's own back — the page puts an entry on the history stack precisely so that last
  one closes it instead of leaving the app, and every reader-initiated close spends that entry
  (`dismissFbPage`) rather than leaving it behind.
- **A filled box carries a chunky foot, the same convention every solid card on the site
  already wears** (`.info-card`, `.library-card` and friends in kutuphane.html/kahvehane.html: 2px
  on three sides, 5px on the one the card rests on). It reads as a base rather than an outline,
  and it is deliberately what tells a real card apart from a dashed slot — `.fb-box.fb-empty`
  stays a uniform 2px dashed rectangle, because a placeholder marking where a card would be is not
  a card and should not borrow its weight. The page a box grows into (`.fb-page`) carries the same
  5px foot on its own bottom edge, since it is the same card standing at full size rather than a
  second object.
- **The press honours the chunky foot it just grew, rather than borrowing the flat card's
  uniform scale** (`.fb-pressing`, `wireActorPress`). Pressing a box sinks it into its own base:
  the foot thins from 5px to 2px (the same drop every other filled box on the site keeps at rest),
  a **flat** grey — deliberately never black — band grows down from the top edge as the face
  recedes from the frame's lip, and the printed content (`.k`/`.m`/`.t`) rides down by exactly the
  foot's own loss, 3px, so the whole card reads as one block sinking rather than as text sliding
  inside a static frame. Releasing reverses all three. This is the one press on the site that is
  *not* Kütüphane's `.article`/the petek's hexagon scale (0.955 → 1.022) — because this is the one
  object with actual dimensional geometry to honour (the chunky foot), a uniform scale would have
  flattened the very thing that makes it 3D.
  **The band is a flat fill, zero blur and zero spread, not a soft drop shadow** — it reads as one
  more sheet of the page's own paper (a printed panel of tone, the way a comic or a newspaper
  halftone prints a flat grey rather than a gradient) rather than as light falling on the box. It
  grows because it *is* the offset animating: an inset `box-shadow` with no blur paints exactly
  the strip between the box's own top edge and a copy of itself pushed down by the offset, so a
  transition on that offset from 0 to 4px is a flat band growing from nothing to 4px tall, hard
  edge throughout — never a gradient falloff.
  Mechanically simpler than that scale press for the same reason it diverges from it: none of the
  three properties — `border-bottom-width`, `box-shadow`, a child's own `transform` — is the
  property `paintCast()` writes to the actor's own `transform` every frame, so nothing here
  fights the tick and nothing needs a number computed on it. Three plain CSS transitions keyed to
  one class, and the browser interpolates all three. `wireActorPress` is only the gate that
  decides when the class is true, driven by **pointer events, never `:active`** — which sticks
  after a tap on iOS and would leave a box looking permanently sunk.
  **The red category flag gets a dark cap over its own top, exactly as tall as the press band
  beside it** (`::after`, 0 → 4px on the same 0.1s transition; `color-mix(in srgb, var(--ink-red)
  55%, black)`, so it keeps tracking `--ink-red` if the palette ever changes it). The flag
  (`::before`) is a pseudo-element and paints *above* its parent's own background layer, which is
  where the band — an inset `box-shadow` — lives, so the band would otherwise pass invisibly
  behind the flag: the paper around it visibly goes into shadow while the stripe over it stays lit
  at full strength for its whole length. A second pseudo-element, painted after the first
  (`::after` follows `::before` in generated-content order) and keyed to the same 0 → 4px offset
  the band itself animates, so the two grow in lockstep — only the flag's own top few pixels sink
  with the paper around them, the rest of the stripe stays its ordinary red, which is what the
  band itself does to the paper below it.
- **A box the reader has DEALT WITH goes quiet, and the day is finishable** (`.fb-done`,
  `fbSetDone`, `refreshDayMeter`). The red rail drains to a hairline and the ink steps back to
  `--muted`: the box stops being a *card* rather than merely getting a tick. The rail is the right
  thing to spend because it says nothing a done box still needs to say — it is one uniform
  `--ink-red` on every filled box on every lane (the **category** is said by the kicker), so what it
  actually means is "this is a filled card", which is exactly what stops being true. And the
  **paper goes 20% translucent** with it, so the card sinks back into the page rather than only
  changing colour on it — but that is the box's own **background** thinning, never `opacity`:
  `paintCast()` writes the actor's inline opacity on every frame of the flip, so an opacity rule
  here is overwritten a frame later, the same trap `.fb-locked`'s own note is about. A background is
  nothing the tick touches. A done box stays pressable: a story can be read twice.
  - **It cannot be confused with `.fb-locked`, and not by luck.** Oyunlar no longer has a locked
    state at all — Sözcel and Tümcel are independent, so a game not switched off for the day is
    always open, whether or not the other one has been played. No column has a locked state any
    more; what the reader is left looking at is a column gone quiet with the one thing they can
    actually do still in full ink.
  - **What counts as done, per column:** a **story** the moment its page is *opened* (a wrong
    "unread" is worse than a lenient "read"; it is marked on the way IN so the card has already gone
    quiet when the page folds back into it), a **game** at `attempts >= 1` (finished, never merely
    opened — the same reading the app map's square uses, and the two must agree), an
    **anket** once voted. **Etkinlikler is deliberately not completable** — an evening is somewhere
    to be, not content to get through — and a pinned Dünya seri is a running timeline rather than
    one thing to finish. An evening the reader has **answered** still goes quiet on its box,
    but it counts for nothing on the day's meter.
  - **An answered box wears its answer as a STAMP** (`.fb-stamp`, the third argument of
    `fbSetDone`): the same red stamp the page wore while it was being thrown, left on the quieted
    card — GİDİYORUM / GİTMİYORUM on an evening (`event_interest.verdict`), AKIŞTA KAL / YETER on
    a story in a seri, OKUNDU on any other thrown story. Uppercased in JS, never by CSS: the
    document is `lang="tr"`, so `text-transform` prints English "going" as "GOİNG".
  - **No new storage.** The three facts already existed: `dunya_dealt_<uid>` in `localStorage`
    mirrored server-side as `news_dealt` (which is what lets a neighbour's petek caption say how
    deep their deck is), `game_results`, and `neighborhood_poll_votes`. `newsDealtStore` /
    `newsIsDealt` are the one reading of that store — the boxes, the day meter and the app map's own
    square all go through them, stamp semantics (the story's `updated_at` **as thrown**, so a
    gelişme brings it back) and the legacy stampless array included.
  - **And the ring around the logo is the day's own sea** (`--fb-day`, `paintDayMeter`). As each
    thing is dealt with the sea rises through the outline ring, and at the last one it is full: the
    loading screen's rising sea, met again as the progress of a day. It rides the **ring** and never
    the letters — the letterforms already carry the lane wave (`--fb-logo-a/-b/-f`), and two meanings
    on the same 86×26 mark is mush; the ring had no meaning at all before this. Drawn as
    `background-size` from the bottom rather than a gradient stop, because that is the property that
    transitions everywhere. A day with **nothing on it** is not a finished day — an empty ring says
    "nothing to do", which is the truth, rather than "well done".
  - **This is the app's whole reward, and it is closure rather than accumulation.** No streak, no
    lifetime total, no points, and never a cosmetic: avatar items and badges are earned by going
    outside and must stay unbuyable and ungrindable (see Trust and the earned avatar). Finishing
    means the app is **over for today** — the app map prints the deck's own bottom line,
    "Bugünlük bu kadar. / Dışarısı seni bekliyor.", and lets the reader go.
- **`fb-openable` says exactly one thing: this box answers a press**, and the cursor and the press
  effect are both hung off that one class. `fbSetPage` sets it for a box with a page; Oyunlar sets
  it for a game whose turn has come (its press opens a game rather than a page, which is a
  different door but the same question). A dashed slot, a placeholder column and a locked game do
  not wear it and so do not give — a box that moves under the finger and then does nothing is
  worse than one that plainly does not answer.
- **What a box opens is DESCRIBED, not wired** (`fbSetPage`). Each loader hands its box a payload
  as it renders — kicker, meta, title, lines, body — and one handler opens it, so a column gains a
  page by describing one. A box with **no** payload is not pressable and does not say it is: a
  dashed slot, a placeholder column, a bucket with nothing in it today and a fetch that failed are
  all boxes with nothing behind them, and the setter is one function precisely so "has a page" and
  "looks like it has one" cannot drift apart. Oyunlar is the exception and stays one: pressing a
  game opens the game, which is a different door (see the game overlay above).
- **An actor on a middle stop is parked off-screen on both sides of it.** It comes in over the run
  that arrives at its stop and leaves again over the run that departs it, so it belongs to that
  screen coming and going — events slides in from the left across slides 8–12 and back out to the
  left across 12–16, Sözcel mirrors it on the right. The poses are simply symmetric about the
  actor's own slide; nothing in the code knows a stop is in the middle, and leaving a screen is
  arriving at it played backwards.
- **They never appear or disappear.** Every slide gives each of them a place and they travel between
  those places with the finger. A pose is `{x, y, scale, opacity, rot}` where x and y are **percent
  of the actor's own size** — the units a CSS translate uses — so "parked off the left edge" is just
  `x: -160` whatever the screen is, and `{}` means exactly where its CSS puts it. The table is
  sparse: write the slides that matter, the rest interpolates, and it holds before the first pose and
  after the last.

The actors move **continuously** while the frame index jumps whole numbers — a flip book flips, but
type sliding in whole-pixel steps shimmers.

**And it all trails the finger — at two different rates.** The drawings ease toward the book's
position and each actor toward its own, through one `ease()` so they cannot drift apart in how they
feel. But the rate depends on whether a finger is on the glass: **tight while held** (`FRAME_LAG`,
an actor's `lag`) and **heavy once let go** (`FRAME_LAG_FREE`, `lagFree`). A big trail under your
own thumb reads as the app struggling rather than as weight; after release there is nothing to keep
up with, and the slower catch-up is what makes the settle feel heavy rather than mechanical. Higher
is tighter — it is the fraction of the remaining gap closed per 60Hz frame — so the held number is
the big one. Measured: **0.16 of a slide under the finger, and ~610ms to settle after release**
(0.69 and ~440ms when both phases shared one rate). The rate can change mid-flight without a jump,
because it governs how fast the gap closes and never where anything is. The position is continuous either way — what stays
whole-numbered is only which drawing that lands on, because blending two of them makes a third
nobody drew. `FRAME_LAG: 0` puts the paper back under the finger while the furniture still trails. `lag` is per actor (the fraction of the remaining distance
covered per 60Hz frame; 0.16 reads as weight rather than as lag), applied per elapsed time so a
120Hz screen feels the same rather than catching up twice as fast. Measured on a fast drag the card
trails the book by a steady ~0.65 of a slide.

Two things the lag makes load-bearing. An actor is live once it is **near** its own slide
(`LIVE_EPS`, about six pixels of drift), not once it has arrived: an exponential ease never quite
arrives, and waiting for the last thousandth left the card unpressable for 771ms after it had
visibly stopped — 430ms with the tolerance. The same test covers the drawings, since a book whose
paper is still catching up is visibly mid-flip whatever its target says. And a **programmatic** move must snap rather than
travel (`show(p, true)`), or a page that mounts at a given slide slides its whole cast in from
wherever the last one left them.

**Its own script must not touch the DOM at the top level, and that is a rule for every page.**
router.js runs a page's script at idle, before the reader asks for it, which happens while a
different page's DOM is on screen — so a top-level `getElementById` finds nothing and throws, and a
script that throws half way has already declared its `const`s and can never be run again. Everything
that touches the DOM waits for `mount()`; the router now also refuses to execute any page's script
twice, for the same reason.

### What each screen carries — one template, and the tiles are the difference

Every screen in the app is the same object: **the maps at the top, and two columns of three
rectangles under them** — a wider column and a narrower one, both the same
height, wide:narrow width always 3:2. The left column's margin, the right column's margin and the
gap between the two columns are all one number, so the two columns and the rail between them read
as three equal beats rather than two boxes and a leftover gap. The whole of what makes one screen
different from another is what stands in those two columns. That is the layout answer this app has
been circling: a screen is not designed, it is *cast*, and adding a feature is adding a tile rather
than inventing a page. A column always shows exactly three boxes — a feed truncated (or padded) to
three, a fixed set of three — and a slot with nothing to put in it (a feed short of three, or one
of a fixed set switched off) is a dashed rectangle marking the place rather than a blank gap.

**The middle lane is the one exception, and it is the exception on purpose.** It is the **app map**
— the app's own shape, full bleed — and it carries no tiles at all, because it is not a screen made
of content: it is the answer to "where am I in relation to everything else". Its middle window is
the reader's own hexagon, and pressing it (or the logo, which is the same door) opens the **petek**
over the top of whatever lane the reader is standing on.

**The two side lanes are mirror images of each other, not one layout repeated** (`.fb-mirror` in
project.html). Kütüphane keeps the wide column on the left and ranges everything from there —
kicker over the box's top-left corner, the red category rule down the left edge. Kahvehane is that
turned over: the **short** column (Oyunlar, and Kahve at the ilçe stop) stands on the left and the
**long** one (Etkinlikler, Yorumlar) on the right, with the kickers ranged from the top-right and
the red rule down the right edge. So the two sides lean *outward* from the middle — the heavy column of each lane is the one
nearer the screen edge that lane sits at, and which way a screen is ranged says which side of the
middle the reader is standing on before a word is read. Only the widths and the ranging flip: which
side of the screen each column is docked to is still `fb-col-l` / `fb-col-r`, so the slots, the dock
line and the press origins are one set of numbers. An actor still parks off **its own** side of the
screen, which is why the pose tables swap along with the columns.

```
        (up / out)                                        (down / in)
      Türkiye — slide 1                                the ilçe — slide 24
      Hikâyeler · Olaylar                                 Yorumlar · Kahve
              │                                              │
        ┌─────┴──────┐        ┌──────────┐        ┌──────────┴───┐
        │ KÜTÜPHANE  │ ────── │ THE MAP  │ ────── │  KAHVEHANE   │
        │ Haberler   │        │ where you│        │ Etkinlikler  │
        │ Anket      │        │    are   │        │ Oyunlar      │
        └────────────┘        └────┬─────┘        └──────────────┘
                                   │ the logo, from ANY lane
                              ┌────┴─────┐
                              │  PETEK   │   ▲ up / out — the whole petek
                              │ 3 depths │   ▼ down / in — Sen, and what is yours
                              └──────────┘
```

| Screen | The map(s) on top | Wide column (3 rectangles) | Narrow column (3 rectangles) |
|---|---|---|---|
| Türkiye (slide 1) | Türkiye | left — **Hikâyeler**, the stories the map is grouped into | right — **Olaylar** |
| Kütüphane (lane 0) — renewed at sunrise | İstanbul · the ilçe | left — **Haberler** | right — **Anket**: the question, and its split once answered |
| the app map (lane 1) | none — the app's own shape, full bleed | — | — |
| Kahvehane (lane 2) — renewed at sunset | İstanbul · the ilçe | right — **Etkinlikler** (a throw is the RSVP; the kept ones go to the petek) | left — **Oyunlar** (**Oyun önerileri** by day only if `NIGHT_GAMES_ENABLED`) |
| ~~the ilçe (slide 24)~~ *parked* | the ilçe, with the member's own picked out | right — **Yorumlar** | left — **Kahve**, the Kahve Endeksi's rows |
| the **petek** | — *not a lane: the logo opens it over whichever lane you are on* | — | — |

Six things about it:

- **Both distances are on screen from wherever you are standing.** The two side lanes carry
  İstanbul *and* the reader's own ilçe side by side, so the zoom the reader is not currently at is
  never out of sight — the depth stop each lane can reach is already showing at the top of the
  screen they are standing on. It is the mall stairway drawn rather than argued, and it is "always
  in the middle" applied to the drawing itself.
- **Every column is a fixed set of exactly three, and which slot a card lands in is a fact about
  the card.** Haberler is İstanbul/Türkiye/Dünya (`news.istanbul`/`news.turkiye`/`news.dunya` in
  i18n.js), top to bottom, each box that category's own newest story inside the 72h window;
  Etkinlikler is Bugün/Yarın/Öbür gün (`events.today`/`events.tomorrow`/`events.dayafter`), each
  box that Istanbul calendar day's own evenings **out of the baskı** — the third label used to
  read "Evvelsi gün", which actually means the day BEFORE yesterday, the wrong direction
  entirely; corrected rather than merely translated when the column was made bilingual. Oyunlar is **two slots, and a slot is not a game**: which game stands in
  1. Oyun and which in 2. Oyun is the admin's per-night lineup (`game_night_slots`, any of
  Sözcel / Tümcel / Çengel, defaulting to Sözcel / Tümcel), read **top to bottom**. The slots
  are numbered from the dock up (`.fb-slot-N`), so the first position stands in the last slot;
  `lineupIndexForSlot()` is the one place that arithmetic is written. A bucket with nothing in it (no story in that category today, no evening that day, a game
  switched off via `game_day_toggles`) goes dashed in its own slot, still carrying its own kicker —
  the category or the day is known regardless of whether anything is in it — rather than shifting
  the other two up to fill the gap. Olaylar alone stays a genuine feed (the top three ongoing
  olaylar by `sort_order`, whichever those are on a given day) rather than three fixed buckets,
  because there is no third axis to bucket an olay by.
  **AND NONE OF THESE BOXES SHOWS A ROW THAT IS NOT IN THE BASKI** (`db/baski_v1.sql`; see
  admin.html's own Baskı section). Being in the table is not being on the paper — the rule
  breaking_news has followed since `db/breaking_news_v3_edition.sql`, now true of the evenings
  and the polls as well. The edition in force is the newest one at or before **that kind's own
  side's day** — the Kütüphane day for a poll, the Kahvehane day for an evening, so the polls come
  out at sunrise and the evenings at sunset (`editionInForce(rpc, heldDay(side))`) — resolved
  **per kind** by its own `*_current_edition` function: one `max()` across all three would let
  a baskı carrying only evenings declare itself the edition for the news too, and empty the
  news column on a day somebody curated events. Two mechanical notes, both of which fail
  silently. Which BOX an evening lands in is counted from the READER's own day, not the
  edition's, so the labels never lie when a baskı has been holding for three days — the admin's
  own board buckets from the baskı's date instead, which is the same answer on the day that
  baskı is current, and neither should be "fixed" to match the other. And a **missing** RPC is
  not a failed fetch: `editionInForce()` reads PostgREST's own error CODE (`PGRST202`, never the
  message) and treats "this function does not exist" as "this database predates the baskı",
  falling back to the ungated behaviour — Pages redeploys on push while the SQL is run by hand,
  so there is always a window in which a strict gate would empty two columns for a reason no
  reader can see. Every one of these boxes is a STACK, like Haberler's: a baskı can carry three
  evenings on one night, and answering one stands the next up. **Haberler stands in the WIDE column and nowhere else.** It used
  to stand in the narrow one too by day, one story deeper into the same bucket; the narrow column
  is the Anket now, all day (see "SUNRISE RENEWS KÜTÜPHANE, SUNSET RENEWS KAHVEHANE"), so there is
  one depth of the news and no second reading of a bucket.
- **The bucket is only about the SLOT, never about what the box's own page holds.** Which of
  İSTANBUL/TÜRKİYE/DÜNYA a story stands in is a fact about that one bucket's newest story and
  nothing else — it is not a feed of everything in the category, and it is not the seri (`seri` ≠
  bucket, see "OLAYLAR — the world events themselves" for how a seri differs from a country
  entry's or an olay's own Zaman Akışı). But if the story filling a bucket is itself a `seri`'s own
  gelişme — a fresh post linking back to earlier ones about the same developing thing that have
  since aged out of the 72h window — pressing it opens its earlier siblings too
  (`fetchSeriesSiblings` in project.html), printed under its own paragraphs in its "Zaman Akışı".
  Otherwise a member reading the newest update of something they were never shown the
  start of has nowhere in the app to find it: the seri only otherwise surfaces if the admin has
  also pinned it to one of the three Türkiye-stop slots, which most series never are. Same pool,
  same cap (9, one seat for the fresh post and eight for its history) and the same `archived_at`
  filter the pinned box reads, cached per `series_id` so two boxes opening onto the same seri never
  fetch it twice.
- **A story's page carries its Zaman Akışı, and its own gelişmeler are the heart of it**
  (`newsTimelineItems` / `newsTimelineHTML`, `.fb-timeline` in project.html). What the portal's
  "+ Gelişme Ekle" writes is a `breaking_news_updates` row, and for a while nothing in the app read
  that table at all — every gelişme went somewhere no reader could reach. They now ride along with
  the column's own fetch (embedded in `NEWS_COLS`, the way admin.html's list embeds them) and are
  merged with the seri's other habers into one timeline, newest first, down the red rail with a
  tick at each moment that Kütüphane's news page printed. **The newest gelişme is always dropped**:
  it IS the headline (addNewsUpdate / resyncNewsHead / saveNewsUpdateEdit keep the two in step),
  so printing it under itself would say the same thing twice. The label is uppercased in JS, not
  CSS — `lang="tr"` folds "Timeline" to "TİMELİNE".
  - **The portal's gelişme date field means "now" unless it is touched** (`addNewsUpdate`). It is
    prefilled when the list is DRAWN, to the minute, while a story's `created_at` carries seconds —
    so taken literally it dated a gelişme before the entry it followed, the backdating rule filed
    it as history, and the headline never moved.
- **There is no gate any more: Sözcel and Tümcel are independent, playable in either order.**
  There used to be one (`gameBlocker` in project.html, Tümcel shut until Sözcel had been played) —
  it is gone, along with the question that used to sit in the joint between them. The only reason
  a box is locked now is the admin switching that game **off** for the day
  (`game_day_toggles`) — that box goes `.fb-empty` rather than naming a blocker, because it is not
  a step anybody has left to take. *Played* means FINISHED (`attempts >= 1` in `game_results`),
  never merely opened — every game writes an `attempts: 0` row on the reader's first interaction,
  so counting rows would mark a game done while it is still being played. It is the same rule
  Kahvehane's own tiles and the app map's square use, and all three must agree. The column is
  re-read the moment a game is closed (`refreshOyunColumn`, from `closeGameOverlay`) rather than
  at the next mount, so its `.fb-done` mark and the day meter catch up immediately.
- **The games column names its game in the bottom-left corner**, on every lane, including the
  mirrored one. The other columns are feeds whose headline is the thing itself and reads from the
  top; this one is a fixed set of three read by their names, and a name standing on the floor of
  its box is on the same line in all three however long the line above it runs.
- **The petek has no axis of its own any more.** It had three depths — Sen, Yanındakiler, the
  whole shape — pulled through vertically; there is one depth now (you and the six touching you),
  Sen is the profile sheet behind your own name on the top bar, and the whole shape is parked. It
  is still a layer over a lane rather than a lane of its own, so while it is standing the book
  takes no gesture at all; what a vertical drag on it does is pan the drawing. See the petek's own
  section.
- **Asking and answering is the app's own loop, and Anket is where it is most literal**: the same
  box, the same page, the city's question out with the morning paper and the city's split waiting
  behind it for whoever has answered. There used to be a second question mechanism, one in each joint of the game
  sequence (`daily_questions`) — it is gone, and Anket is now the whole of what the app asks its
  members. It is the app's own formula: people → their ideas → our opinions on those ideas.
- **Two columns, not a menu.** A screen with six unrelated tiles is a launcher, and a launcher is a
  shortcut past everything — the one thing the arrangement exists to prevent.
- **Anket is a district poll, not a citywide one** (`db/neighborhood_polls.sql`) — what makes it
  its own object rather than a plain city-wide question is what the answer is FOR: every vote is
  filed under the member's own district, so the result is not one percentage but 25
  of them. That per-district split (`neighborhood_poll_results()`) is meant to color the districts
  on the map the way a live election map does, mixing the poll's own `color_a`/`color_b` by each
  district's own split. That map is drawn (`paintDistrictMap`), and `renderAnketResults` prints the
  same numbers as a list under it — one mix per district, used in both places. Curated from admin.html's own "İlçe
  Anketleri" tab, kept apart from the per-story "Anketler" the Haberler tab already has (those are
  a story's own reaction, `breaking_news_polls`, not a district's).
- **Fikirler is decided in shape and not in content.** The tile has its place on Kütüphane; what
  fills it is parked until it is worth building, the way Makaleler and the neighbourhood comments
  are parked rather than deleted.

### The desktop — all three lanes at once (`WIDE_MQ`)

**Above 768px `project.html` is not a phone, and does not pretend to be one.** A phone is one lane
wide, so the strip is *walked*: Kütüphane, the petek, Kahvehane, one screen at a time. A desktop
window is wide enough to stand all three side by side, so it does: Kütüphane's two columns at the
left edge, Kahvehane's at the right (mirrored exactly as on a phone, the heavy column outward),
the reader's own petek in the middle column between them, and across the top of the window the
**landscape** İstanbul (`assets/map/istanbul-map.png`, `DESK_MAP`) — Europe over the reading
side, Anatolia over the doing side, the Bosphorus over the reader. "Always in the middle", drawn
rather than walked; and the same template every screen already is (the maps on top, the columns
under them), three columns wide.

It replaced a first attempt that showed the phone app inside a phone-shaped window on a desktop.
That is the thing not to rebuild: a desktop is a layout, not a device to imitate.

Eight things about it:

- **The switch is the width every shared stylesheet already splits on** — `WIDE_MQ`,
  `(min-width: 769px)`; at 768 and under, frames.css, sheet.css and profile-bar.css are a phone's.
  It is read with `matchMedia`, **live** — a window dragged across the line re-lays itself
  (`applyWide`), swapping the İstanbul drawing only once the new one has decoded
  (`swapStopDrawing`, the "`<img>` goes blank" trap `home-map.js` documents) and the district
  tracing with it — and **only from the page's body script**: before the viewport tag is parsed
  a phone's layout viewport is 980px wide and would read as a desktop. The app is universal, so an
  iPad, or a phone held sideways, is past this line too and gets this layout.
- **What the script changes is only what a lane MEANS** (`wide`): `paintCast` never fades an actor
  for being a lane away, `armCast` makes every box live wherever the reader stands,
  `lanePullable` refuses every sideways drag, `__fb.goLane` / `pullLane` do nothing, and the reader
  stands in the middle lane for good — which is what the compass, the logo's glow and the petek
  already read. The cast, its loaders, its pages, the petek and both bars are the phone's own.
- **Where each thing STANDS is the stylesheet's** — "THE DESKTOP" at the end of project.html's own
  `<style>`, all of it inside `@media (min-width: 769px)`. Four lane classes (`fb-lane-N`, written
  by `stackActors`) place the two sides; the band page grows out of its card into **its own
  side's** band (`.fb-mirror` already says a page came out of a Kahvehane card); the petek's box
  (`#fb-map`) is the middle of the band, and `fitHive` fits it there the way it fits any window;
  the wash under it (`.fb-scrim`) has nothing to quiet and is gone. A side is the phone's own band
  — the same 3:2, slots, dock line and kickers — cut from `--dk-side-w` rather than the screen.
- **The hero is anchored by its southern coast.** The landscape drawing runs the full width and
  its foot sits on the hero's foot, so the band under it reads as the Marmara the city stands on,
  with whatever does not fit running up under the top bar; its box is the drawing's own 5046:2300
  shape whenever that is taller than the hero, so `cover` crops nothing. **The district tracing is
  `istanbul-map.svg`** (`DISTRICT_SVG_DESK`) — the landscape source the portrait one is generated
  from, in that PNG's own frame — laid into exactly the same box with the same fade, which is what
  keeps the Anket's coloured districts on their coastlines.
- **Whole pixels, by `round()`.** The geometry is fractions of the window, and an edge part way
  through a pixel is rasterised one way by a box (a composited layer — `paintCast` writes its
  transform every frame) and another by the page that grows over it: with a story open, a pixel of
  the card's foot showed under the page's own. So the tokens are rounded, the box height and the
  gap to an **even** number, because Oyunlar's and Anket's two boxes split three rows and a gap in
  half. Always inside `@supports (width: round(1.5px, 1px))`, never bare: an unregistered custom
  property is only tokens, so where `round()` is unknown it is accepted anyway and every rule that
  uses it is then invalid at computed-value time — the whole layout gone rather than falling back.
- **The top bar is carried at every width, and that is what the profile-bar.css split is.** The
  bar used to be the `@media (max-width: 768px)` half of profile-card.css. It is its own file,
  linked right after profile-card.css, and **the `<link>` says which windows get it**:
  `media="(max-width: 768px)"` on every parts-bin and game page (exactly as before), no media
  query on project.html — with `IstProfileCard.mount({ everyWidth: true })` as the script's half of
  the same decision. Without it a desktop reader had no way to reach their own profile, and the
  petek's press-a-hexagon-then-press-the-bar works there for the same reason. The bottom bar's
  hexagon shoulder, which frames.css states for phones only, is restated for this page.
  - **Both halves belong to the page's lifecycle, not to the loaded document.** A virtual
    navigation swaps scripts and `style[data-page]` but never a `<link>`, and never fires
    `DOMContentLoaded`. So `mount()` sets the bar stylesheet's `media` to `all`
    (`scopeBarSheet`) and `unmount()` puts it back to `(max-width: 768px)` — or a desktop that
    left project.html kept a phone bar over every other page — and `mount()` also calls
    `IstProfileCard.mount({ everyWidth: true })`, since a desktop that came in on a parts-bin
    page had bailed and the `DOMContentLoaded` call never runs. That mount is guarded against
    a second call while the first is still fetching (`_mounting`).
- **Type steps up from the root** (`html { font-size: clamp(16px, 9px + 0.55vw, 19px) }`). Every
  size on the page is set in rem, so the whole scale grows together and keeps the phone's
  proportions, while the pixel geometry (the bars, the box heights) stays where it is.
- **A desktop never arrives on a lane, so the window coming back is the arrival.** A side renews
  on arrival (`landLane`, see "A side renews on ARRIVAL"), and a desktop has no lane to walk onto;
  a tab left in a window behind another is never *hidden* either, so `visibilitychange` alone
  would never fire. The window coming back to the front (`focus`) is the same moment and runs the
  same check (`wireEditionReturn`).

**The home screen on a desktop** (`HOME_SCREEN` with `wide`; "THE TWO SIDE COLUMNS" in the
stylesheet, `ensureDeskPanels` in the script). The launch app's desktop is the one-screen home, not
the three lanes, and it is laid out as the template above: the drawing across the top, three
columns under it on one dock line.

- **The map is the PHONE'S kind of map, from the LANDSCAPE drawing: vectors over the flat
  sea, its two shores apart** (`deskVmapOn()` / `vmapOn()`, `.fb-dvmap` on the book,
  `deskVmapLayout` / `deskVmapRender`). The landscape PNG and its tracing are hidden; `ensureVmap`
  builds the same two-shore SVG a phone stands on, but from
  `assets/map/istanbul-map-vector-wide.json` (`VMAP_SRC_WIDE`, `vmapMode()` / `vmapSpec()`):
  `istanbul-map.png` — Silivri to Şile — through the phone's own vectorizer
  (`scripts/make-vector-map-wide.py`, which imports `vectorize` from `make-vector-map.py`, takes
  each district's face by the land tone and gives each patch to the traced shape covering most of
  it, and writes its own `divide` and `bounds`). The portrait drawing is the middle of the city,
  and on a desktop window its cut ends stood in the middle of the screen. A window crossing
  `WIDE_MQ` swaps which file the vmap is (`vmap.mode`). `sea.js` moves the water behind it (and
  over the whole petek's ground). Avrupa is held to the left and Anadolu to the right
  (`vmap.desk.apart`), the channel open over the reader. **Nothing fades and the top is not cut**:
  the whole north-south run fits the hero — the Black Sea coast just under the top bar, the
  canvas's foot (where Tuzla runs off it) on the top of the band — and each shore's cut end stands
  on the window's own edge, or past it. Only where that would open more than `DVM_GAP_MAX` of the
  window into a channel is the drawing enlarged and its top run up under the bar. A district is the
  phone's button
  (`wireDeskVmapPress`: it sinks, and one with an evening opens it), the marks are the phone's
  "ist" marks, and red is the open evening alone. The logo sends the two shores off the window's
  sides (`layersWhole` runs here too, `vmap.desk.whole`) while the painted ground comes up.
- **Left column: the week, standing open** (`#fb-dk-week`, `renderDeskWeek` → `deskWeekHTML`).
  There is no HAFTALIK AJANDA button on a desktop (`#fb-planbtn` stays home, hidden): what it
  opened is the column itself — the seven days the map shows, every one with its heading whether
  or not anything is on it, and in each day that day's evenings (the city's and the petek's plans,
  `weekRowHTML`, each with the reader's answer as its mark). A day's heading, or the dashed slot an
  empty day leaves, starts a plan for that day (or opens the reader's own plan on it); **+ YENİ
  PLAN** in the heading opens a blank form. A row opens that evening's card on the map; the open
  evening's row is inked (`markDeskRows`, from `markHomeDots`) and pressing it again closes the card.
- **Right column: tonight** (`#fb-dk-tonight`). "BUGÜNÜN OYUNLARI" with no date beside it (the
  top bar already says the date), today's game buttons (`#fb-home-games`, moved in) and the week's board under them (`renderDeskScore` → `renderScoreBoard`, the score sheet's
  own renderer, `compact`). Each body keeps its own request sequence, and the board waits for the
  deferred `scoreboard.js` rather than reporting itself failed on mount.
- **Both columns live inside `#fb-home`**, so its click delegation (the games, the Sözcü) reaches what was moved into them, and the logo's whole petek washes them
  with the rest. `seatHomeParts` puts both parts back on a phone; the columns are
  `display: none` there.
- **A column heading is a `<div>`, never a `<header>`**: this page's own `header` rule pins any
  header to the bottom bar.

Three smaller things only a desktop needs. The **onboarding tour** speaks its lane pulls rather
than asking for them (`runBeat` reads `__fb.wide` — there is no strip to pull, and waiting would
only ever end in the stall escape), and its pane stands in the petek's column, or beside THE sheet
while the sheet is up. A **game** takes keyboard focus once its iframe has loaded, on a pointer
that hovers, so the physical keyboard types the word with no click into the board first. And
`fitHive` fits to the window **less** `HIVE_CARD_GAP`, the gap the drawing's foot stands above:
fitted to the whole window and then lifted by it, a drawing bound by height ran off its own top by
exactly that much — invisible on a phone, where the width binds first, and half a row on the
desktop's short band.

**In the app (`html.ist-native`) the dock token leaves out the home indicator's inset**, and the
boxes add it themselves (`env()` does not resolve inside a custom property on WebKit) — so
everything this layout stands on that line (the hero, the petek's box, the tour's pane) restates
its `bottom` for the app with the inset added. Phones are untouched: every rule of this is inside
the desktop query or behind `wide`.

### What's new — a list and a walk after every update (`whats-new.js` + `.css`)

Updates are required (`app-update.js`: a build below `ios.min_build` in the live `app-version.json`
cannot be used), so the first launch on a new build says what the member got for it: a page, "Neler
değişti?", with up to five titles, and then **Göster** walks them through the app — it moves to each
thing in turn (`walkApp` in project.html, by the app's own moves) and lights it, with the onboarding's
own card saying what it is (`IstOnboarding.walk`; shown to everybody, marks no intro seen). **Geç**
skips the walk. Each item says where it is shown in `at` (the list is at the top of whats-new.js); a
new place is an entry in `PLACES` (whats-new.js and onboarding.js) and, if getting there is a new
move, in `walkApp`.

- **EVERY CHANGE A MEMBER WOULD NOTICE ADDS ITS LINE TO THE TOP ENTRY OF `RELEASES`, in the same PR.**
  If the top entry's `build` is already out (it is at or below `ios.min_build` in `app-version.json`),
  open a new one above it with the next build number. A title, a sentence or two, TR and EN, saying
  what they can do now, and its `at`; never a bug fix they would not notice. Five at most: drop the smallest rather than
  add a sixth. A release with nothing to tell has `items: []` and shows nothing.
- **Keyed to the Xcode build number.** The app compares its own (`App.getInfo()`); the website compares
  `min_build`, so the web says it when the update is made required, not when the code is merged.
  `npm run cap:sync` refuses a build newer than every entry. The steps are in README.md, "Putting out
  an update".
- **Every release is made required** (the owner's call): once the App Store serves a build, `ios.min_build`
  goes up to it in `app-version.json`, with a new `message_tr` / `message_en`. Never before it is live there,
  and never left for later: nothing raises it by itself. If the Xcode build is above `min_build`, ask whether
  that build is out yet.
- Once per member per browser (`ist_whatsnew_<uid>`); skipped releases come together; a brand-new
  account never sees it. It has its launch to itself: the week notice and iOS's push question wait for
  the next one, and onboarding.js holds its cards until `ist-whatsnew-closed`.
- `project.html?yenilikler=1` shows the top entry any time and records nothing.

### The simulation — `scripts/simulasyon/`

`node scripts/simulasyon/build.cjs <out-dir>` copies the app's own files and stands them on a made-up
database (`sim-db.js`: members, a petek, evenings, tonight's games, weeks of results), with a page
around the phone (`index.html`, `sim.js`) that jumps to every first-time card and to the week's and
month's results in the states they can be in, edits a card's text in place and collects notes. It is
how the onboarding and the week screen are reviewed. Rebuild it after changing either; a new card in
onboarding.js needs a line in `CARDS` (sim.js) and, if getting there is a new move, in `DRIVE`. A new
query or RPC the home screen makes needs its answer in `sim-db.js`.

**`telefonlar.html` in the same folder is the same app on every phone** (`devices.js`: 18 sizes from the
320×568 iPhone SE to the Pro Max, Display Zoom and Android included; 25 screens), as the app (its insets,
`html.ist-native`) and as the website (the height Safari leaves, an estimate). After build.cjs,
`node scripts/simulasyon/shoot.cjs <out-dir> [phones] [screens] [app|web]` takes the wall's pictures
(all 775 take about ten minutes) and `shots/olcum.json`, the text found cut off or too small. Pressing a
picture opens the live app at that size. `BAD` in telefonlar.js is the list of what was
found broken and how it stands now (its page is called "Düzelen yerler"); something newly broken goes to its top. Chromium draws it, not WebKit. Shoot `se1,se3` after changing a screen.

**`ilce/` in the same folder is a different thing**: a phone drawn from scratch to decide where an ilçe screen
should stand (see "Next idea: the ilçe"). It shows nothing of the real app and needs no rebuild when the app changes.

### Onboarding — first-time intros, not a tour (`onboarding.js` + `.css`)

**Nothing walks a new member through the app.** They land on the home screen standing in their own
petek and do whatever they like. The **first time** they reach something, one small card says what
it is — and one press anywhere (or Escape/Enter) puts it away for good. The next card
waits until they reach the next thing they have never reached. It replaced a forced tour (welcome →
language hold → a dozen locked, spotlit beats → kefil code → finish) that held the whole app behind
a firewall until the end; consent to the rules is given at signup (`index.html`), so nothing here
gates anything.

The cards (`COPY` in onboarding.js, TR/EN by `I18N.isEnglish()` at the moment of showing):

| Key | Reached when | Said |
|---|---|---|
| `petek` | the app opens (and the petek stop is arrived at) — carries "Hoş geldin. {kefil} sana kefil oldu." on a new account's first card | which hexagon is you; press a + to send a link or type a code (attaching has no card of its own: the sheet a + opens explains itself) |
| `logo` | somebody stands beside the reader and the logo was never pressed (`logoIntroSoon`: a join, a launch, coming back to the petek) | press the logo |
| `whole` | the logo is first pressed (`setHiveWhole(true)`) | everybody joined one way or another; it resets every month and a bond holds until then, so choose well; press again to come back; **hold** the logo for the language. Never that people met face to face |
| `member` | a member is first named on the bar (`ist-hive-pick`) | press the name for their profile; nobody messages anybody |
| `profile` | the reader's own profile sheet first opens | everybody sees it; they choose what stands on it, in Kişiselleştir |
| `customize` / `settings` | that face of the sheet is first pressed | badges, avatar, tags, the page's places / only you see it, the app's colours, the kefil code |
| `badges` | a badge place is first pressed | what the badges say, and why some are faded. Nothing is said about badges earned at evenings: there are none yet |
| `city` / `games` | the layered home's −1 / +1 stop is first arrived at (`layersArrived`) | the evenings on the map and the two buttons; that notes are read by pressing the logo / the games, the petek's results (the logo: everybody's), scores on Instagram |
| `game.<key>` | that game's board is really in front of the reader: after BAŞLA / OYNA (İkilem teaches itself) | what to do first |
| `game.sozcel.red` / `.black` / `.none` | the first time one of the reader's guesses has a red letter / a letter in its place / nothing at all | that colour, told with their own letters |
| `game.guncel.throw` | the first card is thrown | a card can be passed |
| `game.guncel.rest` | a left throw leaves only as many cards as picks to make; the results wait for it (`dealRest`) | the cards left have to be the answers |
| `game.guncel.early` | the fourth pick while cards are still unseen; the results wait for it (`sayEndedEarly`) | why it ended, and how many were not looked at |
| `month` | the date on the top bar is first pressed | what is on this month, what the dots are |
| `event` / `agenda` | an evening's card / the whole week first opens | the card and the guest list / the week |
| `going` | the first GİDİYORUM, once its card is put away (`closeHomeCard`, phones) | it is in the agenda; pull it up for the week |
| `note` / `plan` | the note / plan form first opens | what it is, and who sees it |

**Sözcel's first card is about the day's word** (`{kelime}` in its copy, `wordLine` in
onboarding.js): its letters, its syllables and another word cut the same way (`SAME_SHAPE` in
sozcel.html), never the word itself. **The colours are told with the reader's own guess**
(`guessMoments` in sozcel.html → `{harf}` / `{yok}` / `{tekrar}`, `guessLine` / `missLine` /
`twiceLine` in onboarding.js), one
colour per card; while one stands the guess stays on the board (`tellGame` → `ist-game-card` →
`cardUp`), and only the letters it talks about are lit.
**A member's FIRST game is explained guess by guess** (`coach` / `whatIsKnown` in sozcel.html,
`game.sozcel.next`, `nextLines`): the board the word's card stood over (`sozcel_coach` in
localStorage) gets a card after every guess, saying what it taught and what the guesses add up to
("Demek ki Z orada"). It is deduced from the colours, never read off the answer.
Each clue a miss opens gets its own card there too (`game.sozcel.hint`, `hintsOf`). "Tıkandın mı?" does
not come up in that game.

**A card never lies over a game's own front page.** The game page itself says when a moment is
reached (`gameMoment` → `ist-game-moment`, `wireGameMoments` in project.html), and `GAME_FOCUS` in
onboarding.js lights the pieces inside the game's frame; `{ clear: el }` is a thing the card stands
clear of without lighting it.

The city's card says only what the map is: the agenda and who sees what are told at the moment they
matter. Do not fold them back into one card.

- **project.html only says what was reached**: `introFirst(key, still)` → `IstOnboarding.first`.
  `still` is asked again when the card would show, so a card queued behind another is **dropped
  and not marked seen** if the reader has meanwhile left what it is about — it comes back the next
  time. The bar's name is noticed inside onboarding.js (a capture-phase
  click on `#ist-pc-me`, and the `ist-hive-pick` event), so profile-card.js has no
  hooks for it.
- **A card is marked seen the moment it is shown**, in `localStorage` (`ist_intro_<uid>`) and in
  `profiles.intro_seen` (`db/onboarding_v2_intros.sql`; best-effort, a database without the column
  just keeps the local copy).
- **Who gets them**: an account whose `onboarded_at` is null when the app opens — that is written at
  once, with `intro_seen = '{}'` and the derived `mascot` (never shown; admin-notification.js reads
  it) — and afterwards any account with an intro record (the column or this browser's copy). A member
  who went through the old tour has neither and sees nothing, except in a game. `maybeRun` answers `true` only on that
  first launch, which is what keeps the edition notice and iOS's push question off it.
- **A game's cards are for EVERYBODY's first time in that game**, however old the account
  (`newToGame`): no row of theirs in `game_results` for it, asked once at the game's first card, means
  never opened. Kept in `ist_intro_games_<uid>`, never in `intro_seen` / `ist_intro_<uid>`, which would
  switch every other card on for them. İkilem's own lesson does the same by itself.
- **Everything is dimmed except the card and what it is about** (`FOCUS` / `focusFor` in
  onboarding.js), and what it is about is lit **in its own shape, never in a frame round it**
  (`litShape`): a hexagon, the "ist" mark, the logo's letters, a note's bubble, a button or a sheet
  to its own edge; a name on the bar as its letters alone (`litWords`). The wash is a canvas they
  are rubbed out of, repainted whenever one of them moves, and the card stands under the top bar,
  at the foot or in the middle, whichever covers least of them. The card's foot line says
  "DEVAM ETMEK İÇİN HERHANGİ BİR YERE DOKUN" — there is no button. `{games}` in a card's text is
  filled with the names on tonight's game buttons.
- **The press that dismisses is swallowed**: the card's layer stops every pointer/touch event, so a
  tap meant to put the card away never also lands on the petek or the map under it — not even
  through a hole.
- **Every card's text is admin-editable** (admin.html → Users → "İlk Kez Kartları",
  `onboarding_copy` rows keyed `intro.<key>`); an empty field falls back to `COPY`. Adding a card is
  a `COPY` entry, an `introFirst` call where it is reached, and a row in admin.html's
  `ONBOARDING_COPY_KEYS`. The admin's kill switch (`app_settings.onboarding_enabled = false`) turns
  every card off.
- **The tour's hooks are dead, not deleted**: `__fb`'s tour getters and the `ist-onb-locked` /
  `ist-onb-lang` checks in project.html are harmless with nothing setting those classes; they can go
  when that code is next touched.

**What of this is already standing in `project.html`:** Etkinlikler and Oyunlar (all three games)
on Kahvehane, Haberler and Anket on Kütüphane, Olaylar at the Türkiye stop, the app map as the
middle lane, the petek behind the logo, and the Türkiye map as slide 1's
drawing. Hikâyeler has its boxes too, standing
dashed (see the cast rules above) — the boxes are cast, the content behind them is not. Kahve and
Yorumlar are no longer cast at all: they stood on the ilçe stop, which is parked (see
`ILCE_STOP_ENABLED`). **What is still in the parts bin:** the second map on the two lane screens,
the ilçe's own drawing at slide 24 and everything on that stop, whatever actually fills Hikâyeler,
and whatever a district tap should eventually DO — the map itself is drawn and coloured now (the
Anket's per-district split paints it; see the İstanbul level's own section), but it takes no press.

### The flip book — `flip.js` + `flip-steps.js`

A depth journey is a flip book: a dozen drawn steps scrubbed by the finger, with every element on
screen having a defined place at each one. Release and it runs to whichever end is nearer. There is
**no stopping in between and nothing to press there**, and that is not a limitation — it is the
whole reason this is cheap.

**It does not move the page; it replaces the screen.** The obvious reading is "animate the real page
from one level to the next", and it is the expensive one: the two levels are different DOM styled by
stylesheets that cannot both be live, so the page has to be rebuilt somewhere in the middle of the
gesture — a single ~111ms task, and a frozen main thread is what "not smooth" actually is. Instead a
layer of its own owns the screen for the length of the journey (the drawings, plus a few actors
posed over them), it costs nothing but transforms and opacity, and the real page underneath is
swapped **while the reader is looking at a drawing**. Measured on a 4× CPU: 60 frames under the
finger, every one 17ms, none dropped.

- **An actor is a clone parked on its own element's box**, so step 0 lines up with the page
  underneath by construction rather than by anyone's arithmetic. The real element is hidden
  (`visibility`, never `display` — the page must not re-lay-out mid-gesture) and put back on reveal.
- **Poses are relative to where the element really sits**, so `{x:0, y:0, scale:1, opacity:1}` means
  "exactly where it lives". A sparse table is enough: give a pose at step 0 and step 6 and it
  travels evenly between them, holding after the last one you wrote.
- **The frame is whole-numbered, the actors are continuous.** A flip book flips — interpolating two
  drawings makes a third nobody drew — but type moving in whole-pixel jumps shimmers.
- **A journey and its reverse are one table**, counted from the other end, so there is never a
  second one to keep in sync.
- **The step count should match the number of drawings.** They are the same journey seen two ways:
  the drawings are the map, the step table is everything printed over it.

The one rule the artwork owes: **step 0 has to look like the level being left and the last step like
the one being arrived at**, because those are the two frames that hand over to a real page.

### The zoom is DRAWN, not computed — `map-frames.js`

Where a depth journey has drawings, the scale transform gives way to **a strip of frames,
played**. The maps here are hand-painted: a mathematical zoom of one can only get bigger, and it
has to choose between pixelating (raster) and losing the hand (traced to vector). A drawn journey
has neither problem and gains what neither can offer — control of every in-between. `map-frames.js`
is only the projector; it knows nothing about what is on the frames.

- **The frame count is a style decision the code never encodes.** Eight frames over the transition
  is ~21fps and reads as hand animation on twos; twenty is ~52fps and reads as video. Drop in
  however many are drawn and set `count` in `JOURNEYS`. See `assets/map/zoom/README.md` for what to
  draw and what it costs.
- **A drag SCRUBS the strip**, it does not play it: progress maps onto frame index, so dragging
  slowly flips through the drawings one at a time — the reader actually sees each one, which the
  continuous scale could never show them. On release the remainder runs out at a fixed rate, or
  backwards if the gesture was abandoned.
- **Playing is a change of opacity and nothing else.** Every frame is its own node, decoded before
  the gesture can begin (`warm`, at idle, beside the page prefetch). Never a `src` swap — an `<img>`
  whose `src` changes goes blank until the new bytes decode, the same trap `home-map.js` documents
  as "the city flickering out", and here it would land mid-drag.
- **A journey whose frames are not decoded yet refuses**, and the scale transform runs instead.
  That fallback is the ordinary path, not a degraded one: İstanbul ↔ mahalle is deliberately
  undrawn, because a geographic zoom into the reader's own district would need one journey per
  district (25 of them) and the mahalle level has no map to arrive at anyway.
- **The traced hit-region overlay is hidden for the length of the journey** and restored at the far
  end. It cannot follow hand-drawn frames — nobody is re-tracing the districts per frame — and taps
  mid-zoom mean nothing.
- **The last frame is handed over, not cut to.** It stands over the arriving page's own map and
  fades (`settle`, called from `navigateTo` once `mount()` has run), so the strip and the real map
  have to agree on the final image. They do; break that and the handover becomes a visible cut.

**The swap is chunked, because one task is what jank actually is.** Everything `navigateTo` does
after its await — unmount, stylesheet, `innerHTML`, overlays, script, `mount()`, `setBarLayout` —
used to run inside the single callback that resolved that wait. Measured on a 4×-throttled CPU
(roughly a real phone) that is one **111ms `TimerFire`**: a clean 17ms cadence, then nine frames in
a row where nothing can paint, then clean again. No easing, no drawing and no fade fixes a frozen
main thread. The work is necessary; doing it in one uninterruptible block is not — so the phases
are separated by `yieldFrame()` (rAF, then a task, so a frame genuinely gets through). Total CPU is
unchanged; what changes is that the strip keeps moving over the top of it. After: **no long tasks
at all, worst frame 33–50ms** instead of 150.

**And the release carries one number, not three.** A finger let go at 80% has 20% of the journey
left, and the strip's playout, the outgoing page's fade and how long the swap holds off must all
agree on that or the page is cut instead of faded — the wait used to be a flat full duration, which
on a drag taken most of the way was a third of a second of nothing. `rest` is that number, floored
at 35% of the duration so there is always room for a real crossfade.

**The frames replace the MAP, not the screen** — the strip sits at `z-index: 0`, above the map
(which is −1 on Kütüphane and inside `main` at 0 on Kahvehane) and below every column (6/3, 1/1,
2/1 across the pages). That placement is the whole difference between a zoom and a reload: the
page's own furniture goes on floating over the drawings exactly as it floats over the real map
today. A strip painted over the columns blanks the entire screen for the length of the journey,
which is what a reload looks like however good the drawings are.

**And the page does not dissolve under the finger.** The drag scales and does not fade at all — a
zoom moves the page toward you, it does not erase it, and an abandoned gesture should not mean
watching the page come back. The crossfade belongs to the commit, where it happens in the last 30%
and the arriving page is in within its first 30%, so the strip is lifted off a page that is already
solid. Measured, Kütüphane → Kahvehane: the columns hold at opacity 1 for the whole drag and the
first 240ms of the commit, there is a single ~80ms beat of map-only at the deepest point, and the
arriving page is complete at +440ms while the strip does not begin to lift until +480ms. Before
this the content was at 0.10 before the finger even left the glass and flat 0 for ~480ms, which is
exactly what reads as a page reloading.

**The strip owns the screen, not the map's box.** Every frame is drawn on one 9:16 canvas
(1080×1920) and laid over the whole viewport with `object-fit: cover`, so all of them are cropped
identically on any phone and nothing shifts between one and the next — which is the only thing the
code owes the drawings. Measuring onto `.map-panel` would be the obvious choice and the wrong one:
the two levels do not share that box. On a 390×844 phone Kütüphane's is 390×896 at y=−52 —
full-bleed, the whole screen — while Kahvehane's is a 390×390 square hero at y=26. (This section
used to claim both were squares. They are not.) So the reconciliation lands in the artwork instead:
the last frame has to show the city sitting in its square hero exactly where that page puts it,
because the strip fades out over the real map. What the frames before it do with that square is a
drawing decision, not a code one.

### `mahalle.html` — the innermost level

The reader's own ilçe, and the mahalles inside it, with theirs picked out. Deliberately the
smallest true thing: **there is no mahalle map**, because there is no mahalle geometry —
`public.mahalles` carries `id`, `ilce_id` and `name_tr` and no polygon (`db/mahalles.sql`), so a
drawing of this level would have to be invented rather than traced. Everything else this level
should eventually hold hangs off that decision, so it waits for it. The page does not scroll; one
list scrolls inside it, bottom-aligned like every other stack on a phone.

### The three carousel pages share one document

`router.js` navigates Kütüphane ↔ Anahane ↔ Kahvehane **without a page load** — on the web too, not
just in the app. Each page's `#ist-content` is swapped in, but everything else it leaves behind
stays: its body-level overlay markup, and every listener its script ever bound to `document` or
`window`. Two rules follow, and breaking either one fails silently:

- **Body-level overlay ids must be unique across the three pages.** Anahane and Kahvehane both
  called their sheet `#detail-overlay`; the second page's markup was skipped as a duplicate, so it
  drove the first page's node instead (`#anahane-detail` / `#kahvehane-detail` now). `router.js`
  warns in the console when an id clashes across pages — do not ignore that warning.
- **A page script must not delegate on `document` for anything another page also has.**
  `#politician-card`, `.neighborhood`, `.author-link` and friends exist on more than one page: a
  document-level handler keeps firing after you've navigated away. Bind to the element instead
  (it lives inside `#ist-content`, so the binding leaves with it) — or put the behaviour in a
  shared module that every page uses, which is what the member sheet does.

### The line — what a profile looks like (`headHTML` / `bandHTML` / `.po-line`)

Your own profile and anybody else's are one drawing: an ink head, a red band, and a red rail
with a few things on it
(profile-card.js "THE LINE", profile-card.css "THE HEAD" / "THE LINE"). It replaced the centred cover
over a weekly grid of squares; there is no weekly chart on a profile any more.

- **The head**: an ink block across the sheet (a `<div>`, never a `<header>`: project.html pins every
  header to the bottom bar; the sheet's own top strip is the same ink,
  `.po-sheet`), the hexagon with a red ring, the name (set smaller for a long
  word, `--w`, never broken), the **district under the name**, then how long they have been a member,
  and the badges. The tags stand on the paper under the band.
- **The words never talk about metro lines or stops** (the owner's call): no "KADIKÖY HATTI", no
  "durak". The rail is a drawing only.
- **The band**: total points, weeks won, times Sözcü. A zero is not printed; with none of the three, or
  a board that could not be read, there is no band.
- **The rail**: what the member PUT there, in their own order, up to six pieces, every one optional
  (`profilePieces`, `pieceStopHTML`; `profiles.profile_items`, `db/profile_items.sql`). **Nothing goes on it
  by itself** (the owner's call); the head and the band are the only automatic part. A piece is an
  **answer** to a question (each a card of its own, no longer a stack), an **evening they put on**, a
  **place they finished in**, or the **last day they played** ("Dün · 31 puan": each game's score and its
  board as colours, never letters; it moves on with every day they play). The kefil is a row under the rail
  (on another member's sheet pressing the name walks the chain).
- **Each hexagon says what its stop is** (`LINE_ICONS`, `lineNodeHTML`): a bubble for an answer, a gamepad
  for the games, a calendar for an evening, a cup for a week won, a crown for a month, a medal for second to
  fifth, a cake for a year as a member. A new kind needs its own drawing there, a branch in `pieceStopHTML`,
  `pieceWords` and `piecesEditorHTML`, and its shape in `profile_item_ok`.
- **An evening and a place are only pointed at** (`{t:'event', id}`, `{t:'won', k}`): whoever opens the page
  looks them up again. An evening must be that member's own (`memberKefilEvents`, through the reader's
  session, so a plan that does not reach the reader is not drawn; a city evening must have been in a paper).
  A place must be on the board (`milestonesOf`, `fillWon`; it lands with the band). Never store the words.
- **Places** (`milestonesOf`, `milestoneAgo`; a FILLED hexagon): each finished week and month they were in the
  city's first five of, or came first in among their own district's players, and the last year completed as
  a member (`k: 'year'`). From `IstScoreboard.memberRecord`'s `weeks` / `months` (the admin counted; ties
  share a place; the band counts only İstanbul firsts; November 2026 has no month). The label says how long
  ago it was, so the same stop reads "3 ay önce" three months on.
- **An evening** still ahead (or running) opens its card on the map; one that is over says how long ago it
  was and is not pressable. A city evening adds "etkinlik kefili", a plan of their own nothing. **Which
  evenings a member goes to or went to is not on a profile** (the owner's call).
- `profile_items` null is a member who has not arranged anything: the answers in `profile_prompts` stand
  there and nothing else. `profile_prompts` goes on being written with the first three answers, for an app
  that has not been updated. Without the column the editor offers questions only.

### Your own profile — one page, three versions (`PROFILE_SECTIONS`)

The profile card opens your profile as the sheet above, and **what it contains depends on the
page it was opened from** (`PROFILE_SECTIONS` in `profile-card.js`). On `project` — the app — it is
**Sen**, the whole of it: pressing your own name on the
top bar is where a member's avatar, colours, kefil code and account live. The parts-bin pages keep
their own subsets (cover only on Anahane and Mahalle, the line on Kahvehane, the account
behind a Kişiselleştir button on Kütüphane).

**One page, and everything past it is one step in** (`state.face`, `goFace`, `FACE_UP`). There used to be three
buttons in the middle of the sheet that jumped as the head over them changed height, and forms that
unfolded in place. The rules that replaced them:

- **The strip never moves** (`renderBar`, `#po-bar`, the row the cross stands on). On Profil it carries
  **Kişiselleştir** and **Ayarlar**; on every other face a way out and the face's name. On Kişiselleştir, the avatar,
  the badges and the tags that is a light **✓ Kaydet** (`SAVE_FACES`, `saveFace`), never "Geri": presses are still written as
  they are made, and Kaydet waits for those writes, writes what was only typed (a tag, an answer) and stays on the face
  if any of it failed. Ayarlar and the piece's questions say **‹ Geri**. Either returns to where
  the reader was standing (`state.scrolls`); a step in slides from the right, a step back from the left.
- **A border says "press".** On a page that is only read tags and pieces stand on a borderless tint of their own
  (`.po-tile`, the games' own; the owner's call, never bare type beside the rail). On Kişiselleştir the same things wear borders.
- **A press opens one screen for that one thing.** Nothing unfolds in place, and everything saves by itself
  except an answer being written.

The faces:

- **Profil** (`'account'`, where it opens): the reader's page **as everybody else sees it**: the head, the band,
  the tags, then `publicBodyHTML`, the function another member's sheet prints. Bare, one dashed line leads on.
- **Kişiselleştir** (`'customize'`): the same head with + in the empty badge places, an **"Avatarını değiştir"** row
  (`avatarRowHTML`), the tags and the rail as rows.
- **The hexagon is a button on Profil and Kişiselleştir both**, with nothing written on it (the owner's call; the row
  on Kişiselleştir is what says it): it opens the avatar's face, which goes back to where it was opened from (`faceUp`).
- **`'avatar'`** (`avatarFaceHTML`, `AVATAR_PARTS`): the reader large and held at the top (`.po-stage`), under it a
  tab per part and **every option drawn on their own figure**; a press wears it and saves. A locked accessory is
  tried on under a lock and the line says which badge opens it (`state.avatarTry`, never saved). A part with one
  option has no tab.
- **`'badges'`**: the four places on the stage, the list under them; one put on moves to the next empty place.
- **`'tags'`** and **`'piece'`** (see "Tags and the pieces").
- **Ayarlar** (`'settings'`): yours alone, without the head: **Renk** (two chips; the one pressed IS the app's colours
  from that instant, `wirePaletteChips`), the kefil code and the people vouched for (`kefaletHTML`), **Hesap**,
  Çıkış Yap, and Hesabımı Sil as the quiet red line under it.

**It scrolls inside itself, like every other sheet.** It used to be forbidden to: every line was
stated against one unit (`--po-u`) that was stepped down until the whole page fitted
(`fitOverlayType`), which on a real phone set the account in 8px type. Both are gone.

### The petek (`IstProfileCard.mountHivePage`)

> **The petek is FLAT HEXAGONS now, with no avatars** (profile-card.css "THE FLAT PETEK",
> `hiveHexSVG` / `HIVE_FLAT_PATH` in profile-card.js). Every place is one regular pointy-top
> hexagon that fills its cell's box exactly (1 : 2/√3, gap 0.064 of a hexagon, steps
> 1.064 / 0.9215 of `--ist-hive-cell-w`), and a member's name is printed **on** their hexagon
> (`ist-hive-name-in`), the reader's own included. The ground between them is `--hive-bg` and
> the reader is `--hive-hi`; every other hexagon is a mix of the two by ring
> (`--hive-t1..6`, times `--hive-k` for kind), so the petek fades out into its ground. **At
> night the ground is black and the reader glows white**; by day it is turned over (paper
> ground, ink reader). Red (`--hive-red` = `--map-red`) still means named on the bar or going.
> The logo's whole petek stands on that same ground (`.fb-whole-scrim` in project.html), and
> **there every member is their avatar** (`hiveFaceHTML`, "THE FACES" in profile-card.css): the
> figure fills the hexagon as on a profile, on the hexagon's own tone, with no name on it; pressing
> one names them on the bar. **The layered home's petek stop shows the avatars at rest too** (project.html,
> `.fb-layers:not(.fbl-seats-off)`). On a guest list, at the games stop and on a desktop at rest the hexagons are names. Wherever the text below
> talks about frames, rings, avatars on the petek or names beside a hexagon, it is history.

The petek (`hiveGridHTML`) is **one shared honeycomb**, drawn from where the reader is standing in
it: their own cover frame in the middle, everybody else on their map placed exactly where they
actually are around it, and a "+" on each free side of their own hexagon. It is not six slots of your own — see the schema section above for what that means and why.

**In the app as shipped it is what the İstanbulite LOGO opens** — see "The petek is behind the
logo, and the app map is the middle lane" under project.html. Everything in this section is about
the object itself (the grid, the codes, the names, the fit) and is true wherever
it is mounted; what follows immediately below describes the arrangement on `anahane.html`, which is
a parts-bin page.

**On Hane it is the middle page**, not something opened over one. It was a page of your profile,
then a sheet grown out of a PETEK button over Hane's map; the map is gone and the honeycomb is
simply what Hane *is*. **A mount starts from the map the last one ended with** (`_hiveMap`): every entry
re-fetches it, but the fetch takes a beat, and a grid drawn from nothing in the meantime is the
reader alone in six empty sides — a shape several times the size of the real one, since the fit
quite correctly fills the window with whatever it was handed — which then visibly collapses into
itself when the map lands. A first load has no last time to start from, so there the drawing is
held back until the map arrives (`.ist-hive-waiting`): blank paper for a beat is not a lie, a wrong
drawing is. Nothing opens and nothing closes: you arrive on the middle page and you are
standing in the grid, which is the shortest possible distance between a reader and the one object
this app is about. Anahane mounts it into a node it owns (`#hive-page`) via
`IstProfileCard.mountHivePage({ sb, I18N, mountId })` on every entry — including a virtual one,
which swaps `#ist-content` and takes the previous mount with it — and every mount re-fetches
`hive_map()`, because somebody else's attachment may have carried this whole petek somewhere since
it was last drawn.

**THE PETEK HAS ONE DEPTH.** It used to have three, pulled through with a finger — you alone
(Sen), you and the six touching you, and the whole shape — and the depths are gone. The two that
left went in different directions, and neither is a loss:

- **Sen is the PROFILE SHEET now**, opened by pressing your own name on the top bar (`project` in
  `PROFILE_SECTIONS`). That is where the avatar carousel, the three preferences, the kefil code,
  Çıkış Yap and Hesabımı Sil already live — a depth of a drawing that was really a settings page
  is a settings page. It opens **already customizing** (`sen` in `PROFILE_SECTIONS`, read by
  `openProfileOverlay`), because the depth it replaced had the arrows standing on the hexagon with
  nothing to press first. It also carries the account's read-only half, which Sen had deliberately
  left in the sheet — there is no second surface left for that to be left in.
- **The whole shape is PARKED** until it is worth drawing again.

What stands in Hane is the middle one and nothing else: you, the six places touching you, and
their names. **The seats came back with it** — offering a free side and claiming a code belonged
to the outermost depth alone, and that depth is parked, so they are live on the one depth there
is. Anything else would leave the app with no way to attach one member to another, which is the
whole growth model.

The ring a cell may stand at is therefore a **constant** (`HIVE_RING_CEILING`) rather than a
level: you (0) and the six touching you (1). The page carries no level class, nothing changes
depth, and a drag on the drawing is a pan and only a pan — a pull past the end of it used to
change depth and now springs back.

Three things about it:

- **The seats are live, and the names are printed.** Both used to be conditional on a depth — the
  "+" appeared only on the outermost one, the names only on the middle one — and with one depth
  both conditions are simply gone, in the JS (`applyHiveLevel` disables only what stands past the
  ceiling) and in the CSS (the two rules that hid them are deleted). A cell further out than the
  ceiling is still `disabled` rather than merely stripped of its "+": a hexagon that answers a
  press by doing nothing is worse than one that plainly does not answer.
- **A neighbour can never go unnamed.** Everything past ring 1 is not drawn, so the old "is the
  cell outside them free?" rule has nothing left to refuse a name for.
- **A vertical pull is the drawing's own pan and nothing else.** Horizontal pulls are left to
  whatever is underneath (`router.js` already ignores anything vertical-dominant).

**What Sen carried, and why moving it was a re-point rather than a rewrite.** The innermost depth
printed the avatar arrows on the reader's own hexagon (`hiveAvatarPickerHTML` — which was always
the profile sheet's own markup, its own ids and its own four `wire*Carousel` functions), their
district and member-since, the three preferences (dil, renk, görünüm), their kefil code, Çıkış Yap
and Hesabımı Sil. Every one of those is in the sheet, most of them because they were always also
there — which is why the onboarding tour's avatar beats still name `#po-hair-prev` and friends,
unchanged, and only the surface they are opened on moved. What went with the depth is the second
copy: `hiveSelfHTML`, `wireHiveSelf`, `renderHiveSelf`, `HIVE_PREFS`, `pickHivePref`,
`hiveAvatarPickerHTML`, the rail, and all of their CSS.

**`wireCopyCode` / `doSignOut` / `doDeleteAccount` are NOT part of that copy**, and cutting them
out with it is exactly the mistake the note above them warns about: they were declared inside the
block Sen printed, but the SHEET is what calls them. Taken away, `wireSettingsEvents` threw on
every open of the profile sheet — so pressing your own name on the bar did nothing at all, with no
broken-looking screen to point at. They are three functions of their own, beside the things that
print buttons rather than inside one of them.

**THE DRAWING STANDS ON THE FLOOR OF ITS WINDOW, IT IS NOT CENTRED IN IT** (`fitHive`'s
`offsetY`). It used to be centred in the band the strip leaves when it is shut, clamped to whatever
kept an open card off its foot — and the petek is mostly empty paper above the reader, so centring
it put the people in the middle of the screen with a screenful of nothing over them. The clamp IS
the resting place now: the foot of the drawing comes to rest exactly on top of whatever the page
has reserved at the bottom of the window (Hane's events strip), with
`HIVE_CARD_GAP` of paper between. The promise that an open card can never come up over the people
is unchanged — it is the same line, read as the place to stand rather than as a limit. The reader
is still the fixed point horizontally and still the point the whole plane is scaled about; only
the line they stand on has moved. `HIVE_SELF_LIFT` and `--ist-hive-reserve-rest` were both taken
against the old centred pose and are gone with it.

**The petek takes the band, and the events take what is left.** On a phone Hane's hero is not the
map's square: the other two pages' hero is a drawing of a fixed size and gets a square, while this
one is a shape that grows with the reader standing in the middle of it. Pinned to the map's square,
the middle of the drawing sat in the middle of a box in the top third of the screen with dead paper
under it on any night with nothing on. So row 1 is `minmax(0, 1fr)` — whatever the events leave.

**And the events do not take room from it at all: they are laid OVER its foot** (`--hane-events-h`
on `#main-site`, `grid-area: hero` + `align-self: end` on `.col-left`). The petek gets the whole
band between the two bars — and the drawing is **fitted** to clear the strip's *opened* height
(`--ist-hive-reserve`, handed to `fitHive` as Hane's own strip height) and then **stands on top of
it**, rather than being centred in what is left. That is the promise that **a card opening can
never come up over the people**, on any screen, and it is now also where the petek simply lives
(see the drawing's own note above). A column with a grid row of its own made the reader's
position a function of how tall it was: it stood the drawing above the middle of the screen by half
the strip, and every kept card, every empty night, every card opened moved them again.

**One evening fills the strip, and the next is a slide to the side** (`#events-panel`,
`wireEventStripSwipe`). The strip is one card tall, so a stack in it could only ever be a scroller
showing a card and a half — a list you read half of. It is a row of whole cards instead, snapped by
the platform's own scroll-snap rather than a drag handler of this page's, and with more than one in
it each card gives up a strip of its width so the next one shows at the edge (there is no room in a
90px band for dots, and a carousel nobody knows is a carousel is a list with one item in it). The
one thing it needs from JS is a `stopPropagation`: the three-page carousel listens for exactly this
gesture on the document, so a slide here would otherwise deal the reader to Kütüphane instead of to
their next evening — and only while there is genuinely something to slide to, or a single card would
leave a dead band across the bottom of the screen that the page carousel can't be reached from.

**The strip is one card tall, and opening a card grows it upward** (`.col-left.events-open`,
`--hane-events-open-h`). Because it is laid over the window rather than standing in a row, that
growth changes nothing about the layout: the card rises over the foot of the drawing and folds back
down, and the reader does not move a pixel. Two things this makes load-bearing — the cards and the
grown page must be **opaque** (`--paper-card` is deliberately translucent on this page, from the
days these floated over a map photo, so both composite it onto `--paper`), and a busy night scrolls
inside the strip rather than growing it.

**The frames are a five-step tone ladder, and the step is distance from the reader**
(`--ist-hive-ring-*` on `.ist-hive-page`): you are the darkest thing on the page, then the members
you hold, then members on the same petek you are not attached to, then the free sides you can offer,
then the field of places nobody stands in yet. All five are the ring of the same drawn hexagon
(`--hexframe-stroke`, frames.css), so it is one ladder rather than five treatments — and how deep
into the petek something is stays legible before a word is read. Level 2 is `color-mix`ed because
the palette has nothing between `--ink` and `--muted`; the flat value declared above it is the
fallback, and the ladder stays monotonic either way.

**The reader's own avatar is the page's exact centre across, and its foot down the page.** The
window fills the whole of `.ist-hive-page` — Hane's middle cell, the hero square on a phone and the
middle column on a desktop — and the dock is laid *over* its foot rather than taking height from
it: a dock that took room would move the drawing's own floor off the floor of the page, and the one
fixed point of this drawing is the person holding the phone. Around them the grid draws a **transparent field of
further empty cells** (`hiveGhostCellHTML`) so the honeycomb reads as something that continues;
those are drawing, not interface — the only openings that do anything are the six sides of the
reader's own hexagon, because those are the only seats that are theirs to give.

**The field that runs off every edge of the screen went with the whole shape.** It was that
depth's own (`html.ist-hive-all` lifted the clip so the comb ran under the events column and past
the tab bar), and with one depth the drawing is fitted into the window and clipped by it again.
`hiveFieldReach` — the field laid out as the rectangle the screen actually is rather than as rings
around the reader, so the corners do not come out bare — is still what draws it, and is what the
whole shape will want back when it is unparked.

**The window is the room the page has; the petek is not.** What changes as members are added is the *drawing*, never the page: `fitHive` scales the grid
into the window and, once it would have to shrink past legibility (`HIVE_MIN_SCALE`), leaves it
there and lets it be dragged instead. What has to fit is the room the drawing needs **around the
reader**, not its own box: the reader stays dead centre, so a petek grown out to one side is still
asking for that much room on both, and fitting the raw box leaves the far side clipped by a window
the arithmetic had just called roomy. The window is re-fitted on resize, since it is now a page and
pages change size.

Every cell is placed on the plane by `calc()` against `--ist-hive-step-x` / `--ist-hive-step-y`, so
the whole grid is laid out in the drawing's own units at whatever size the cells happen to be — the
JS emits coordinates, never pixels. `hivePos` and those two tokens are the only places the packing
is stated. The grid reuses the cover's own frame for every cell — same mask, same drawn ring, same
badges — so there is no second frame treatment to keep in sync.

A side is filled **hand-to-hand, by code** (`db/hive_slot_codes_v5.sql`) — and the code is the
**empty seat itself**, not the member. Tapping a free side of your own hexagon mints a code for
exactly that place, good for ten minutes and for one person; you read it out to whoever is standing
in front of you, they type it into the dock's resting field, and they land there. Then it is spent.
There is deliberately no member search, no follow button and no request-accept flow — and now
nothing to carry around either: a code that outlives the meeting is a handle on a person, and this
one dies with the meeting. It is a record of contact, not a follower list, and it is the closest
thing to a connection the site has (still no DMs — ever).

Handing over a code is an **introduction, not a note one person takes about the other**: attaching
is mutual by construction (you are neighbours or you are not), and Çıkar clears the bond both ways.
That is what keeps it from being a follow — there is no arrangement in which one member is holding
the other without being held back.

**You see the whole petek, including the parts that are not yours.** A member you are not attached
to — somebody else's neighbour, standing on the same grid — is drawn a shade back and, tapped, says
so: they are not yours to detach, and you attach to them the same way you attach to anyone, by
being handed their code. Hiding them would be a lie about the shape, and the shape is the object.

**A member is named in the paper beside their own hexagon** (`hiveNameHTML`), on whichever side of
the reader they are standing: everyone to the left of you is named to the left of their frame,
ranged right against it; everyone to the right is named to the right, ranged left — so the names
read outward from the middle and the middle of the drawing stays the people. The label is printed
only where the cell just outside it is empty: it lives in the drawing's own gaps, so a name is
never laid over somebody's frame, and a member walled in on their outer side is named by the dock
when they are tapped (which is where their district is anyway). It is absolutely placed and out of
flow — the packing is arithmetic, and nothing about it may shift because somebody's name is long —
and `fitHive` measures the names when it fits the grid, since they hang outside the plane's own box.

**Under the name is where that member stands in their own day, and it is DRAWN rather than
said** (`hiveStatHTML`, `db/hive_member_status.sql`). It used to be two lines of type — `3+ HABER`
over `0/1 OYUN` — which said the numbers and nothing about where in the app the member was
standing. Every screen in this app is the same object (a wider column and a narrower one, three
rectangles each, mirrored between the two lanes — see "What each screen carries"), so the caption
is that shape at caption size, **twice**: Kütüphane on the left with its wide Haberler column
ranged outward, Kahvehane on the right with its own wide column out at *its* edge and the games in
the narrow one beside the channel. A member who has used the app for a day knows those two
rectangles on sight, and an inked box under somebody's name is a box they have actually stood in
front of. It is the app's own formula written on the drawing — a name says somebody is beside you,
this says they are in the middle of the same day you are, which is the thing worth walking up to
them about.

Four things about it:

- **Three rectangles and TWO squares**, because that is what those columns really carry
  (`HIVE_DAY_SLOTS`): the wide one has three boxes, the narrow one two (Oyunlar is Sözcel and
  Tümcel, Anket is two positions). Both columns stand the same height on a real screen, so the
  narrow one's boxes are each half again as tall — which at two units across comes out square. The
  shapes are measured off the real thing rather than chosen, and a third box drawn in a narrow
  column would be a picture of a screen nobody has.
- **THREE STATES, not one.** A slot is blank when there is nothing there (or nothing this petek
  can know about), **dark gray** while it is still standing — there, but not yet interacted with —
  and the site's one **red** once it has been (`db/hive_member_status_v3_done.sql` added
  `news_done` alongside `news_stacked`; the games half already had both halves, `games_played`
  against `games_total`). It used to draw only the gray half ("ink is what is still standing,
  never what they have got through"), on the reasoning that a done slot and an empty one were the
  same blank outline anyway — they no longer are, because a neighbour's hexagon is exactly where
  "have they actually engaged with this" is worth reading at a glance. Both counts fill from the
  **dock up**, the way `.fb-slot-N` numbers them, done first — the same rising-from-the-bottom
  reading the day meter's own sea uses — so what is done is the foundation and what is still
  standing stacks above it.
- **Nothing standing and nothing done is not a caption.** An empty day prints no drawing at all,
  for the same reason the old lines printed nothing: an empty deck is not a score of zero, and
  twelve blank rectangles under a name say less than nothing.
- **The two columns that never ink are the other half of each screen**, Anket and Etkinlikler, and
  they are drawn because the shape IS the app's screen — half of one is not recognisable as it. An
  evening is deliberately not completable, and a member's votes are their own
  (`neighborhood_poll_votes` is readable by its own voter alone), so neither is a number
  `hive_member_status` could hand back today. Giving Anket one is a migration, not a rename.
- **The words are still there for anyone who cannot see the drawing**: the same `3+ HABER ·
  0/1 OYUN` the caption used to print is the glyph's `aria-label` and its `title`. The fraction is
  counted whether or not they have started (`0/2` is the point of it) and disappears only on a
  night with no games at all; a game the admin switched off is on neither side of it, because it
  is not a step anybody has left to take.
- **IT IS THE NIGHT'S, AND ONLY THE NIGHT'S.** Three things had to be true for the games half to
  mean anything, and none of them was:
  - **Keyed to the night** (`IstDate.gameNight()` / `gameNightSeed()`), never to the calendar
    date. It asked with today's date, so at midnight every caption on the petek started counting
    against a night nobody was playing — the same bug `db/sozcel_used_answers_v7_game_night.sql`
    and its own follow-up fixed one layer in.
  - **Counted against the games the app actually casts**
    (`db/hive_member_status_v2_games.sql`). v1 hardcoded `('sozcel','tumcel','bulmaca')` and
    `3 - off`; `GAME_DEFS` is two games, and the caption draws that column as two squares — so a
    neighbour reported three games left into a two-slot column. The list is the CALLER's now
    (`HIVE_GAMES` in profile-card.js, which has to agree with `GAME_DEFS`), because which games
    are cast tonight is a property of the app and a copy of it kept server-side is a copy that
    drifts. The v1 signature is deliberately left in place and the client falls back to it on
    `PGRST202`, since Pages redeploys on push while the SQL is run by hand.
  - **Inked at any hour while the games are** (`hiveGamesTonight`, which answers `true` while
    `NIGHT_GAMES_ENABLED` is off). Keyed to the Kahvehane day like everything else about the
    games, so at noon a neighbour's squares are last night's games — the ones still being played —
    and they turn over at sunset with the word. With the flag back on, from sunrise that column
    would be *Oyun önerileri*, and what a member has or has not offered is their own
    (`sozcel_word_suggestions` is not world-readable) — so by day it would ink nothing, exactly
    like Anket and Etkinlikler.

Both come from one RPC per map, `hive_member_status(p_game_date, p_game_key)` — it takes no member
list and answers only for the caller's own map, so it is a caption on the petek and not a directory
anyone can sweep. It lands after `hive_map()` and simply re-renders; the labels are out of flow, so
nothing on the plane moves when they arrive, and a missing migration leaves members uncaptioned
rather than breaking the page. The games half is arithmetic over `game_results` and
`game_day_toggles`, which were already there. The news half needed **`news_dealt`** — until now
what a member had dealt with lived only in their own `localStorage` (`dunya_dealt_<uid>`), so
nothing outside that one browser could say how deep their deck was. It mirrors that store exactly,
stamp semantics included (what is kept is the story's `updated_at` **as thrown**, so a gelişme puts
it back in their deck and back into their count), and the deck itself is still driven by
`localStorage` — the server copy is written fire-and-forget beside it and merged back in on load,
later stamp winning. RLS lets a member read only their own rows: the petek says somebody has three
stories left, never which three.

**Both halves of the exchange are on one card** (`openHiveCall`; see "The petek invite link"). They
used to be printed inside the hexagons — the seat's code in the seat, the field that takes one
inside your own — and members could not find the second half. The seat being offered stays inked
while the sheet is up.

Nothing about a cell's box changes for a press: the frame is the same size open or shut, so no
neighbour ever moves — what changes happens *inside* the drawing (`.ist-hive-cell-open` inks the
ring and lifts it slightly via `transform`).

**Pressing a member names them on the bar, and pressing the bar opens them** (`pickHiveMember`,
`setBarMember`). A press turns that hexagon **red** and puts the member's name at the top of
the screen, in the place the reader's own name stands; pressing that name opens their profile, the
same member sheet every `.author-link` on the site opens. Pressing the hexagon again puts your own
name back, the way every other hexagon on this page is its own close button.

Two steps rather than one, and nothing rises over the petek in between. The drawing stays the page:
the whole of what a press changes on it is the one ring going red, which is the only red on the
page and is therefore unmistakably about the name that has just appeared at the other end of the
screen (a short red rule under that name says so from its end). The bar needed no new gesture for
the second step — *press a person, read about them* is what that bar has always done; it is simply
aimed at somebody else. And it is why the intermediate step is skipped on a window with **no bar
at all** — a parts-bin page on a desktop (see `mount`): the press opens the profile straight away
rather than turning a hexagon red and leading nowhere. `project.html` carries the bar at every
width (see "The desktop — all three lanes at once"), so there both steps happen on a desktop
too.

The name is cleared by anything that means the reader has left them: another depth (`setHiveLevel`),
another page (`router.js` calls `clearBarMember` beside `clearSeat`), a fresh mount of Hane.

**What this page leaves behind it is unwound on the way out** (`IstProfileCard.unmountHivePage`,
called from anahane's own `unmount`). Two things about the petek outlive the swapped `#ist-content`,
and both of them showed up as the same bug — swipe away, swipe back, and the kept-events column and
the captions under everybody's names were gone. The **depth classes are on `<html>`**
(`ist-hive-mid` / `ist-hive-offmid`, `paintHiveDepthClasses`), which is deliberate — anahane's CSS
is what hid the events column away from the middle depth. With one depth they say only whether a
petek is standing at all, and `ist-hive-offmid` is kept and never set precisely because the rule
that quiets the column is written on the OFF state: a class that never lands has to leave the
column READABLE. The unmount still clears them and the mount still sets them **before** its first
`await`, not after. And **every in-flight fetch checks itself against
`_hive`** before drawing (`loadHive`, `reloadHiveMap`, `loadHiveStatus`, `offerHiveSlot`,
`claimHiveSlot`, plus a `_hiveMountSeq` on the mount itself): they all draw by id into whatever
`#po-hive-mount` currently is, so a call started on the last visit and answered on this one painted
its own captionless, differently-levelled petek over the live one — and, having lost the race, was
never corrected. For the same reason `_hiveMap` is re-kept when the **status** lands and not only
when the cells do: it is what the next mount starts from, and a remembered map with its captions
dropped is a petek whose neighbours go blank under their names until (or unless) the next RPC lands.

Detaching is still parked — `hive_unbond()` is untouched in the database and still refuses a bond
inside the week it was made in, but nothing calls it, and where a detach belongs on a page that is
only the drawing is an open question.

Two mechanical notes, both of which fail silently. A member cell is a `<button>` now, so
`applyHiveLevel` disables it below the outermost level like every other cell — and a disabled
button is dispatched **no pointer events at all**, which would kill a drag or a level-swipe that
happened to start on one. `.ist-hive-cell:disabled` is therefore `pointer-events: none`, so the
gesture falls through to the page it was always aimed at. And the press effect (the hexagon gives
way under the finger and springs back when released, `.ist-hive-cell-pressing`) is driven by
pointer events rather than `:active`, which sticks after a tap on iOS — the same reason Kütüphane's
cards press the way they do.

Nothing on the petek's own page scrolls. (The profile sheet does — see "Your own profile".)

### Rozetler — four places on the profile (`BADGES` in profile-card.js)

A member wears up to four badges (`BADGE_PLACES`), in a row of hexagons under their name. There are no
stickers any more: nothing is dragged onto the avatar.

- **On your own Kişiselleştir face** an empty place is a dashed hexagon with a
  **+**, and every place is a button. Pressing one opens the badges’ own face, the list under the four places
  (`#po-badge-pick`): every badge there is, the ones this member may wear first, a locked one dimmed
  with a lock and a line saying who it is for. Pressing an open badge puts it in the pressed place
  (replacing what stood there); pressing one already worn takes it off. Saved at once.
- **On anybody else's sheet, and your own Profil face,** only what they wear is drawn, and nothing at all when they wear none.
  Pressing one says its name and a sentence about them under the row (`badgeSays`: "Cem Bakırköy'de yaşıyor."); pressing it again puts that away. A new kind of badge needs its sentence there.
- `profiles.cover_badges` holds `[{ id, slot }]` (`db/profile_badges.sql`, no new migration); an entry
  from the dragging days (`{ id, x, y }`) takes the first free place (`badgePlaces`).
- The list has four buttons on one line (`data-badge-tab`, `state.badgeTab`) and shows one kind at a time (`badgeKind`): **Doğum Yeri** (`born`), **İkametgah** (`lives`), **Burç** (`sign`)
  and **Diğer**. It opens on the kind of the badge in the pressed place; in each, what the member may wear comes first. The twelve star signs are a grid of four across, not rows.
- **Burç badges** (`sign`, `SIGN_ROWS`): a member wears only their own sign, worked out from their birthday
  (`signOf`, `SIGN_STARTS`). The first press on any of the twelve asks for it (`birthFormHTML` / `saveBirth`, day, month and
  year, 13 or older); after that their own sign can be pressed and the other eleven stand faded. The date is written once to
  `member_birthdays` (`db/member_birthdays.sql`), NOT to `profiles`, which every member can read: only its owner and the admin read
  it, and only the admin can correct it. A sign worn from before that is not theirs comes off when the date is saved.
- A badge's rule is `badgeOpen`. **Hafta Birincisi** (`week`, a "1")
  is for anybody who topped the city's board in a finished week — the band's own number
  (`IstScoreboard.memberRecord` → `weeksWon`, asked once per opening; the list says so while it is being
  read). **Oyuncu** (`week: 10`, a console with a 10 on its screen) is the same number at ten;
  **Sözlük** (Sözcel) and **Gazete** (Güncel), `week: 10` with `game`, count the finished weeks they were that
  game's best player (`memberRecord` → `gameWeeksWon`), with the admin left out of the field, as the week notice names them.
  **Bir Yıllık Üye** (`year`, "365") is for anybody whose first year as a member is over,
  counted in İstanbul calendar days from `joined_at` (`memberYear`); it is the one locked badge that
  answers a press: its line turns into how many months and days are left and the date. **Boğa Heykeli** is for members LIVING in Kadıköy (`lives`), **Kartal Heykeli** Beşiktaş, **Boğaziçi Üniversitesi** Sarıyer, **Bomonti Fabrikası** Şişli, **Atatürk Havalimanı** Bakırköy, **Ayasofya** Fatih; **Kız Kulesi** is for members BORN in Üsküdar, **Galata Kulesi** Beyoğlu, **Valens Kemeri** for those born in Fatih, **Atatürk Müzesi** Şişli, **Yeşilköy Feneri** Bakırköy (`born`, `birth_place`); **Haydarpaşa Garı**, where people arrived in the city, is for members born outside İstanbul (`born: 'istanbul_disi'`). **10 Kez Sözcü** (`sozcu: 10`, a megaphone) counts the member's Sözcü days up to today, the band's own number; locked, it says how many they have. **10 Kişiye Kefil** (`kefil: 10`, one figure with two behind, over a 10) counts the members they vouched for (`kefaletCount`, `profiles.referred_by`). **1000 Puan** (`points: 1000`, "1K") reads the band's total (`memberRecord().points`), asked together with the weeks won. **Badges are our own drawings now** (`BADGE_ART`): flat blocks written on a grid of 2px
  squares and **cut on the way to the screen** (`badgeCutHTML`): every staircase becomes one straight slope, so a badge
  has the avatar's sharp edges while its drawing stays squares anybody can edit (never draw one as polygons; look at a new
  one cut, not as written). A tower coming up from the foot of the hexagon on the house red, in the sheet's own tokens so it
  follows both palettes and the night. A statue is drawn square by square in
  ink (`badgeRows`), a number in light squares with an ink shadow (`badgeText`). A new one is an entry in `BADGE_ART` and a line in `BADGES`. The rule is checked in the client only.

### Tags and the pieces — `db/profile_prompts.sql`, `db/profile_items.sql`

A profile reads like a card you could walk up to somebody about. Under the name stands a row of
**tags** (up to 8, 1–24 characters each, printed in capitals, each with its own `lang` from `tagLang`). Where somebody was
born is a badge now, not a tag (`show_birthplace` stays in the database and nothing reads it). Then
the **pieces** (see "The line"). A question piece is one of
`PROFILE_PROMPTS` in profile-card.js answered in the member's own words (≤160 characters;
question small and quiet, answer large, **both printed in capitals** (the owner's call; the answer with its own
`lang` from `tagLang`), and stored and typed as written). Every
question points outward — a place, an evening, something to teach or argue about.

- Columns: `profile_tags text[]`, `show_birthplace boolean`, `profile_prompts jsonb` (`[{q, a}]`,
  `q` is the prompt's id — never renumber or reuse one). Check constraints `profile_tags_ok` /
  `profile_prompts_ok`. Written through the ordinary own-row policy; `protect_profile_columns`
  does not touch them.
- The tags are shown on both sheets (`profileTagsHTML`), your own Profil face included.
- On Kişiselleştir the tags stand as the row they are, with a dashed "+ Etiket ekle"; any of them opens the tags'
  own face (a × on each, the field, the suggestions). They commit as they are pressed.
- **The pieces are the rail itself** (`piecesListHTML`, `#po-pieces`): a row per piece beside its hexagon and one
  dashed "Bir şey koy", up to `PIECE_MAX`. A press opens the `'piece'` face, **one question a screen**
  (`pieceStep`): what (Soru · Etkinlik · Başarı · Oyunlar), then which one, listing only what this member
  really has; a press puts it up and saves. A question goes on to its answer. One that is up opens on
  its answer, or on what it is, with "Sayfandan kaldır". Geri walks back one question (`pieceStepBack`). An
  answer typed and not saved is kept while the sheet is open and its row says "Kaydedilmedi" (`pieceDrafts`).
- **A piece is moved by holding it** (`wirePieceDrag`): after 260ms it lifts off the rail, is carried up or
  down while the others make room and the sheet scrolls along at its ends, and saves where it is dropped.
  A finger that moves sooner is scrolling; by the grip at its end (`.po-grip`), or with a mouse, it just drags.
  The arrow keys move the row they are on. Nothing
  may repaint the editor while `state.pieceDrag` is on.
- Gated on the database: a row without `profile_prompts` draws nothing and offers no editor; the
  member sheet asks for the two columns in a separate query so it still opens without them.
- Reported like the rest of a member, from Şikayet et at the foot of their sheet.

### Another member's profile — `IstProfileCard.initMemberSheet({ sb, I18N })`

Clicking any `.author-link` / `.kefil-link` anywhere on the site opens that member's read-only
profile as the sheet above (the head, the band and the line; see "The line"). One implementation,
in `profile-card.js`; each page just calls `initMemberSheet` once. Do not write a page-local
profile popup.

### The seat card — `#politician-card` (`politician-card.js` + `.css`)

Two of the three carousel pages carry one card naming who holds power over what the page is
showing: the viewer's own district's **Belediye Başkanı** on Kahvehane (one fixed seat), and on
Kütüphane a seat that **follows the map** — whichever country is touched on the phone map, resting
on the **Cumhurbaşkanı** with nothing selected. **Hane carries none**: it is the self and the
people, and it has no map for a seat to be true of (see its own section). Both print the same
markup and open the same `.politician-detail` view as THE sheet — `politician-card.js` builds both,
each page only supplies its seat and its own `openDetail`.

Every seat comes from one session-long cache, `IstPoliticianCard.seats(sb)` — the map-driven page
needs the next seat to arrive *with* the tap, and both pages read the same table. It lives in the
shared module rather than in each page for a mechanical reason too: both page scripts end up in the
one document router.js keeps, and two top-level `let`s of the same name there is a SyntaxError that
takes the second page's whole script with it.

Country seats are keyed by the same id the map's `data-country` carries and are recorded in
`political_seats.country` (`db/political_seats_v2_countries.sql`; a seat carries a neighborhood
*or* a country, never both). No row is required — a country nobody has been recorded for prints
its own name over "Henüz eklenmedi", exactly as an unassigned district does on Hane. It must not
quietly fall back to the Cumhurbaşkanı instead: a touch that leaves the bar unchanged is
indistinguishable from the feature being broken, which is precisely how it was first reported.

It is **not desktop-only**, and must not be made desktop-only again: the phone is the platform ~90%
of users are on (see Vision), and hiding it there hid the app's whole political layer from almost
everyone. On a phone the card as a card *is* hidden — there is no room for a second card beside a
full-bleed map — and the seat moves into **one end of the profile bar** instead (`#ist-pc-seat`,
"THE TOP BAR" in profile-bar.css), with you at the other: the left end on Kütüphane, the right end
on Kahvehane (see the bar's own section for why it changes ends, and what moves when it does).
`render()` paints both surfaces at once and wires the same detail sheet to each; it is painted in
the bar's own classes (`.ist-pc-id` / `.ist-pc-name` / `.ist-pc-meta`), so there is one type
scale on that bar rather than a second set to keep in sync — neither end is the junior of the pair,
and nothing may scale one of them down. Which end it stands at is **not** this module's: it is the
page's, set by `IstProfileCard.setBarLayout`, and `paintBar()` only ever fills the slot.

Two things about the bar seat fail silently if forgotten. The bar lives **outside `#ist-content`**,
so the seat survives a virtual navigation that replaces everything else: `router.js` calls
`clearSeat()` the moment it swaps the content, or Kahvehane wears the Cumhurbaşkanı until its own
fetch lands (and a tap in that window opens Kütüphane's sheet). And profile-card.js rebuilds its row
whenever the profile re-renders, which empties the slot — it calls `paintBar()` afterwards to put
the seat back. The slot itself keeps its half of the row on the two pages that name a seat whether
it is painted or not, so the row does not re-flow under the reader when the seat lands a moment
after the page it belongs to.

## Coding Conventions

1. **Self-contained pages, but never at the cost of a site-wide default:** Each `.html` file includes its own `<style>` and `<script>` tags inline for what is genuinely its own. Anything listed under **Site-wide defaults** above is not — reuse it. If the same block appears in two pages, it belongs in a shared file, not in a third page too.
2. **No frameworks:** Stick to vanilla JavaScript. Do not introduce React, Vue, or any framework.
3. **No build tools:** Do not add npm, webpack, vite, or any bundler.
4. **Vanilla DOM:** Use `document.querySelector`, `innerHTML`, `addEventListener` — standard DOM APIs.
5. **CSS variables:** Use the grayscale design tokens (`--ink`, `--paper`, `--accent`, etc.) for consistency.
   **Type is a token too:** `font-family: var(--font-ui)` (or `--font-mono`), never a literal
   stack, and a size/weight from ui.css's scale — a new surface is built from the `.ui-*`
   components (see "One typeface and one set of components"), not from numbers of its own.
6. **A sentence a line.** Two or more sentences on a member's screen each stand on their own line, never
   run on as a paragraph. `I18N.t` already breaks them and `.ui-body` / `.ui-sub` / `.ui-note` / `.ui-empty`
   show it (pre-line, so never put a line break of the markup's own inside one); for text of your own use
   `I18N.lines(text)`, or `I18N.linesHTML(escaped)` where there is room for air between them. Write short
   sentences, one line each on a phone.
6. **Turkish language:** UI labels and content are primarily in Turkish. Match existing patterns.
7. **Supabase SDK v2:** All database and auth calls go through `const sb = supabase.createClient(...)`.
8. **Inline comments:** Add comments in English above significant code blocks.
9. **Commit style:** Short, imperative commit messages (e.g. "Add profile page layout", "Fix map hover state").
10. **Never compute an Istanbul date by parsing a formatted one.** Anything that needs the Istanbul
    date/time — daily seeds, `used_on` keys, game locks, opening hours, weekly cutoffs — goes
    through `ist-date.js` (`IstDate.now()`, `.iso()`, `.daySeed()`, `.nextMidnight()`). The old
    `new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }))` round-trip asks the
    Date constructor to re-parse a human-readable string, which is engine-dependent (modern ICU
    even inserts U+202F before AM/PM) — a device where it fails gets `NaN` fields and silently
    addresses the wrong day.
11. **Cross-cutting changes touch the game pages too.** When changing anything that lives on more than one page — nav, profile popup, scoreboard, lock rules, header layout, theme tokens — explicitly check **sozcel.html, tumcel.html, bulmaca.html** as well as anahane / kahvehane / kutuphane. The game pages are the easiest to forget and their right-column game nav must stay in sync. Shared logic that risks drift belongs in a dedicated `*.js` (see `game-locks.js`, `profile-card.js`) rather than copy-pasted into each page. **There is no `baglantilar.html`** — Bağlantılar was retired and replaced by Tümcel; do not recreate that file or add `baglantilar` to the games list. The `'baglantilar'` value lingering in the `game_results.game` CHECK constraint is for historical rows only; no new code should write it.

12. **The role is "Sözcü", never "Sözcül".** The day's word-picker is a *sözcü* everywhere a
    human can read it and everywhere the code names it (`IstSozcu`, `sozcu-mascot.js`,
    `.sozcu-line`, `sozcuCount`, `profile.sozcucount`). The only survivors of the old
    spelling are the database identifiers `sozcel_sozcul_assignments` and
    `sozcel_used_answers.sozcul_id`, which stay as they are because renaming a live column
    is a migration, not a rename. Do not spell the role "Sözcül" in new copy or new names.

    **And an event is "etkinlik" / "event", never "akşam" / "evening"**, in every text a member or
    the admin reads. This file and the code comments say "evening" for one; that word stays here.

13. **Bump `?v=` when you change a shared `.js` / `.css`.** GitHub Pages serves the assets with
    `max-age=600` and the app's WKWebView caches harder still, while the HTML that references them
    updates on its own schedule — so for a window after every deploy a returning user runs **new
    HTML against an old shared script**. That is not a subtle degradation: a page that has just
    learned a new `data-i18n` key prints the key itself (`HANE.PETEK`) because the cached `i18n.js`
    has never heard of it, and a button wired to a brand-new function silently throws. The shared
    files carry a version query (`i18n.js?v=2`, `profile-card.js?v=2`, `profile-card.css?v=2`,
    `loading-screen.js?v=2`, `sheet.js?v=2`, `ui.css?v=1`); changing one of them means bumping its number **in
    every page at once**. All pages must spell the URL identically — `router.js`'s `loadScriptOnce` matches on
    the exact `src` string, so one page left on `i18n.js` while another says `i18n.js?v=3` makes a
    swipe load and re-execute the module a second time.

14. **Every member screen works at 320px wide and ~480px tall.** That is an iPhone on Display
    Zoom ("Larger Text" — a 393pt phone reports 320 CSS px), the small iPhones, and Safari's
    page zoom; it is how members with weaker eyes see the app. Inconvenient (smaller type, a
    scroll) is acceptable there; clipped or unusable is not. The rules that keep it so:
    a grid track that holds content is `minmax(0, 1fr)`, never a bare `1fr` or an implicit
    track (a bare one grows to its widest child and pushes the whole column off-screen);
    a box sized to "what is left of the height" has a floor and scrolls below it (Çengel's
    `BOARD_MIN_CELL`, Güncel's scrolling 3×3, Tümcel's and the Sözcü screen's scroll) rather
    than shrinking past pressable or clipping text; and a one-line label gives up its
    tracking and size (`min(…, Nvw)`) before it wraps, with an ellipsis as the last resort.
    Check a change at 320×500 as well as at a normal phone.
    What gives on a short screen, by its own height: Çengel stands its definition and buttons BESIDE
    the grid and never lets go of the keyboard (`bc-short` / `bc-side` / `bc-tall`, `layoutBoard`); the
    evening's card goes wide and low and the guest list shrinks to stand under it (`filePose`,
    `fileLift`); the whole petek's sign goes to the foot when members are drawn under the bar
    (`placeWholeSign`); Güncel's Paylaş goes up to the corner and says so; Tümcel's hearts go up beside
    the ?. The same games on a big phone are untouched by all of it (`max-height` queries).

---

## Security Notes

- The Supabase **anon key** is intentionally public — it provides read access only for authenticated users, enforced by RLS policies in Supabase.
- The **admin email** is visible in `admin.html` — this is acceptable because Supabase authentication still requires the correct password.
- Never store private service role keys in client-side code.
- Do not disable Supabase RLS policies.
- **No self-signup:** Users cannot create their own accounts without a kefil code.

---

## Common Tasks

### Add a new user account
Admin creates the account in Supabase (or via admin panel) and assigns a neighborhood. Credentials are shared privately with the user.

### Add a new article (via admin panel)
Open `admin.html` in browser, log in as admin, use the form.

### Add a new neighborhood
1. Add the hit-region to the map overlays in `anahane.html` and `kahvehane.html` (traced against
   `assets/map/istanbul-map.svg`, the source of truth — keep them in sync)
2. Ensure the neighborhood ID string matches the kebab-case format used in Supabase

### Add a new page
1. Prefer NOT to: the three-page carousel (Kütüphane ← Anahane → Kahvehane) is the intended
   full surface of the app — new features should find their home inside one of the three
   layers per the Vision section, not as a fourth page
2. If a page is truly needed (like the game pages), follow the structure of existing pages
   (inline `<style>`, inline `<script>`, grayscale tokens) and wire it into the shared modules
   (`router.js` conventions, `game-locks.js` if it's a game, profile card, i18n)

### Modify article display
Edit the article/library rendering in `kutuphane.html`.

### Modify admin CRUD logic
Edit the form submission and Supabase call handlers in `admin.html`.

---

## Assets

`assets/` is grouped into subfolders by kind: `assets/mascot/` (onboarding/notification cat mascot), `assets/map/` (Istanbul/Turkey map images and the SVG source of truth), `assets/olaylar/`, `assets/loading/`, `assets/project/`, `assets/sound/`. Ungrouped one-offs (favicon, close icon, badge drawings, `frame.png`) stay directly in `assets/`.

| Asset | Path | Notes |
|-------|------|-------|
| Istanbul map | `assets/map/istanbul-map.png` | 416 KB, 2739×2057 px; embedded in SVG |
