// ══════════════════════════════════════════════════════════════
// whats-new.js — "Neler değişti?": what a member sees the first time they
// open the app after an update. A page that lists what changed, and then a
// walk: the app takes them to each thing in turn and lights it, with the
// onboarding's own card saying what it is (IstOnboarding.walk). "Geç" on
// the page skips the walk; a press anywhere else starts it.
//
// EVERY RELEASE ADDS AN ENTRY TO THE TOP OF `RELEASES`. `build` is the
// Xcode build number it ships as (the same number app-version.json's
// `ios.min_build` counts in), `version` the one the App Store shows.
// Until that build is out, keep adding to the same top entry: a change a
// member would notice gets a line, a fix they would not does not. Five
// items at most (MAX_ITEMS): a title for the page, a sentence or two for
// the walk saying what they can DO now, and `at`, where it is shown:
//   petek     the petek, every hexagon      seats     its free + places
//   whole     the whole petek               reset     its countdown
//   city      the map's evenings            games     tonight's games
//   games.sozcel (tumcel, bulmaca, guncel, ikilem)  me        your name on the bar
// Order them so the walk does not run back and forth. A release with nothing to tell keeps an entry with
// `items: []` and shows nothing. `npm run cap:sync` refuses to pack a
// build that has no entry.
//
// Which release the reader is on:
//   in the app  this binary's own build number (App.getInfo())
//   on the web  the live app-version.json's min_build. The site gets every
//               merge at once, long before the App Store does, so the web
//               says it when the update is made required, not before.
//
// Shown once per member per browser (ist_whatsnew_<uid> keeps the newest
// build they have been told about). Somebody who skipped releases gets
// them together, newest first; somebody with no record gets the newest
// alone; a brand-new account gets nothing, everything is new to them.
//
// To look at it before it is out: project.html?yenilikler=1 shows the top
// entry every time and records nothing.
// ══════════════════════════════════════════════════════════════
(function (global) {
  const MAX_ITEMS = 5;

  const PLACES = /^(petek|seats|whole|reset|city|me|games(\.(sozcel|tumcel|bulmaca|guncel|ikilem))?)$/;

  const RELEASES = [
    {
      build: 18,
      version: '1.11',
      items: [
        {
          at: 'whole',
          k:     { tr: 'Notlar', en: 'Notes' },
          title: { tr: 'Notlar avatarların üstünde', en: 'Notes stand over the avatars' },
          body:  { tr: 'Haritada artık sadece etkinlikler var. Logoya bas, aşağı çek: not yazanın üstünde bir balon durur. Bas, oku.',
                   en: 'The map is for events only now. Press the logo and pull down: a bubble stands over whoever left a note. Press it to read.' },
        },
        {
          at: 'whole',
          k:     { tr: 'Petek', en: 'The petek' },
          title: { tr: 'Herkesin sonuçları bir arada', en: 'Everybody’s results together' },
          body:  { tr: 'Logoya bas: harfler suyla dolar, barlar kızarır. Yukarı it, bütün peteğin bugünkü oyun sonuçları altıgenlerin üstünde.',
                   en: 'Press the logo: its letters fill with water and the bars turn red. Push up for today’s game results of the whole petek.' },
        },
        {
          at: 'reset',
          k:     { tr: 'Her ayın biri', en: 'Every first of the month' },
          title: { tr: 'Yeni ay, boş petek', en: 'A new month, an empty petek' },
          body:  { tr: 'Petek ay başında sıfırlanır. O ay ilk girişinde hem bunu söyleriz hem geçen ayın sonuçlarını gösteririz. Kalan süre burada.',
                   en: 'The petek resets as a month begins. Your first visit that month says so and shows last month’s results. The time left is here.' },
        },
        {
          at: 'me',
          k:     { tr: 'Profilin', en: 'Your profile' },
          title: { tr: 'Sayfanda ne duracağını sen seç', en: 'You choose what stands on your page' },
          body:  { tr: 'Adına bas, Kişiselleştir’i aç: soru, etkinlik, başarı, istediğini koy. Avatarın için 8 yeni saç, 3 kıyafet de orada.',
                   en: 'Press your name and open Customize: put up a question, an event, an achievement. 8 new hairstyles and 3 new tops are there too.' },
        },
        {
          at: 'games',
          k:     { tr: 'Oyunlar', en: 'Games' },
          title: { tr: 'Oyunların sesi ve hareketi var', en: 'The games sound and move' },
          body:  { tr: 'Oyunlar ses çıkarır, titrer. Oyun bitince haftanın tablosunda yükselişini izle. İlk açtığın oyun nasıl oynandığını anlatır.',
                   en: 'Games sound and buzz. Finish one and watch yourself climb the week’s board. A game new to you explains itself.' },
        },
      ],
    },
    {
      build: 17,
      version: '1.10',
      items: [
        {
          at: 'seats',
          k:     { tr: 'Petek', en: 'The petek' },
          title: { tr: 'Birini çağırmak artık gözünün önünde', en: 'Calling somebody, right before your eyes' },
          body:  { tr: 'Boş bir + yerine bas, küçük film ne olacağını göstersin. Gelen kişi yanındakilerle birlikte gelir.',
                   en: 'Press an empty + place and a short film shows what happens. Whoever comes brings everybody beside them.' },
        },
        {
          at: 'petek',
          k:     { tr: 'Petek', en: 'The petek' },
          title: { tr: 'Avatarlar yeniden çizildi, petekteler', en: 'Avatars drawn anew, and on the petek' },
          body:  { tr: 'Avatarlar ve rozetler artık logo gibi keskin. Logoya bas, peteğin tamamı açılır.',
                   en: 'Avatars and badges are now as sharp as the logo. Press the logo for the whole petek.' },
        },
        {
          at: 'games',
          k:     { tr: 'Yeni oyun', en: 'A new game' },
          title: { tr: 'İkilem: çoğunluğu tuttur', en: 'İkilem: side with the majority' },
          body:  { tr: 'Dört ikili anket. İstanbul’un çoğunluğuyla aynı tarafı seçersen puan senin. Sonra peteğine bak. Yeni oyun buraya gelecek.',
                   en: 'Four this-or-that polls. Side with most of Istanbul and the points are yours. Then see your petek. The new game turns up here.' },
        },
        {
          at: 'games',
          k:     { tr: 'Oyunlar', en: 'Games' },
          title: { tr: 'Sonuçlar altıgenlerin üstünde', en: 'Results on the hexagons' },
          body:  { tr: 'Oyunlara in: peteğindekilerin sonucu altıgenlerinde. Logoya bas, herkesinki gelir. Oyun bitince de kim nasıl oynamış, adıyla gör.',
                   en: 'Go down to the games: how your petek did is on their hexagons. The logo shows everybody’s. Finish a game to see who played how.' },
        },
        {
          at: 'me',
          k:     { tr: 'Rozetler', en: 'Badges' },
          title: { tr: 'Yeni rozetler, burcun da var', en: 'New badges, your star sign too' },
          body:  { tr: 'İlçelerin ve burçların rozeti var; Kişiselleştir’den tak. Burcun için doğum gününü yazarsın, öbür üyeler görmez.',
                   en: 'For districts and star signs: under Customize. A sign asks for your birthday; other members do not see it.' },
        },
      ],
    },
    {
      build: 16,
      version: '1.09',
      items: [
        {
          at: 'seats',
          k:     { tr: 'Petek', en: 'Petek' },
          title: { tr: 'Arkadaşını çağırmak kolaylaştı', en: 'Calling a friend is easier' },
          body:  { tr: 'Boş bir + yerine bas: linki oradan gönderirsin, sana gelen kodu da oraya yazarsın.',
                   en: 'Press an empty + place: send your link from there, or type the code somebody sent you.' },
        },
        {
          at: 'reset',
          k:     { tr: 'Her ayın biri', en: 'Every first of the month' },
          title: { tr: 'Petek her ay yeniden kurulur', en: 'The petek starts over each month' },
          body:  { tr: 'Ay başında sıfırlanır, herkes yeniden yan yana gelir. Ne kadar kaldığı burada; logoya basınca görürsün.',
                   en: 'It is cleared on the first and everybody comes together again. How long is left is up here; press the logo to see it.' },
        },
        {
          at: 'city',
          k:     { tr: 'Etkinlik', en: 'Events' },
          title: { tr: '“Geliyor musun?” diye dürt', en: 'Poke somebody: “are you coming?”' },
          body:  { tr: 'Haritadan bir etkinlik aç, daha cevap vermemiş birinin altıgenine bas ve onu dürt.',
                   en: 'Open an event on the map, press the hexagon of somebody who has not answered yet, and poke them.' },
        },
        {
          at: 'games.guncel',
          k:     { tr: 'Güncel', en: 'Güncel' },
          title: { tr: 'Kartlar artık tek tek geliyor', en: 'The cards now come one at a time' },
          body:  { tr: 'Doğruysa sağa, değilse sola, emin değilsen aşağı kaydır. Sonunda peteğinin ne seçtiğini de görürsün.',
                   en: 'Right if it fits, left if not, down if you are not sure. At the end you see what your petek picked.' },
        },
        {
          at: 'me',
          k:     { tr: 'Profil', en: 'Profile' },
          title: { tr: 'Profil kartın yenilendi', en: 'Your profile has a new look' },
          body:  { tr: 'Profil seni herkesin gördüğü gibi gösterir: derecelerin, düzenlediğin etkinlikler. Rozet ve avatar Kişiselleştir’de.',
                   en: 'Profile shows you as everybody sees you: your places, events you put on. Badges and avatar are under Customize.' },
        },
      ],
    },
  ];

  const COPY = {
    kicker: { tr: 'Yeni sürüm', en: 'New version' },
    title:  { tr: 'Neler değişti?', en: 'What’s new?' },
    show:   { tr: 'Göster', en: 'Show me' },
    skip:   { tr: 'Geç', en: 'Skip' },
    go:     { tr: 'Devam et', en: 'Continue' },
  };
  const ROOT_ID = 'ist-whatsnew';
  const NEW_ACCOUNT_MS = 24 * 3600 * 1000;
  // A press already on its way when the page comes up is not an answer to it.
  const ARM_MS = 600;

  // What to tell a reader on build `current` who was last told about build
  // `seen` (null: never told). Newest first; empty when there is nothing.
  function pick(releases, current, seen) {
    const out = releases.filter(r => r.build <= current).sort((a, b) => b.build - a.build);
    const due = seen == null ? out.slice(0, 1) : out.filter(r => r.build > seen);
    return due.filter(r => r.items.length);
  }

  function lang() {
    return global.I18N && I18N.isEnglish && I18N.isEnglish() ? 'en' : 'tr';
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  async function currentBuild() {
    const C = global.Capacitor;
    if (C && C.isNativePlatform && C.isNativePlatform()) {
      const info = await C.Plugins.App.getInfo();
      return parseInt(info && info.build, 10) || 0;
    }
    const res = await fetch('app-version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return 0;
    const cfg = await res.json();
    return parseInt(cfg && cfg.ios && cfg.ios.min_build, 10) || 0;
  }

  let open = false;
  // `go` takes the app to a step's place. Without it (or without the
  // onboarding's card) there is no walk, and the page says it all itself.
  function show(list, go) {
    const l = lang();
    const canWalk = !!(go && global.IstOnboarding && IstOnboarding.walk);
    const items = list.reduce((all, r) => all.concat(r.items), []).slice(0, MAX_ITEMS);
    const root = document.createElement('div');
    root.id = ROOT_ID;
    // The document is lang="tr"; uppercase follows the block's own.
    root.lang = l;
    root.innerHTML = `
      <div class="ist-wn" role="dialog" aria-modal="true" aria-labelledby="ist-wn-h">
        <div class="ist-wn-in" style="--i:0">
          <p class="ui-label">${esc(COPY.kicker[l])} · ${esc(list[0].version)}</p>
          <h1 class="ist-wn-h" id="ist-wn-h">${esc(COPY.title[l])}</h1>
        </div>
        <ul class="ist-wn-list">${items.map((it, i) => `
          <li class="ist-wn-it ist-wn-in" style="--i:${i + 1}">
            <p class="ui-label">${esc(it.k[l])}</p>
            <h2 class="ui-title">${esc(it.title[l])}</h2>
            ${canWalk ? '' : `<p class="ui-body">${global.I18N && I18N.linesHTML ? I18N.linesHTML(esc(it.body[l])) : esc(it.body[l])}</p>`}
          </li>`).join('')}
        </ul>
        <div class="ist-wn-foot ist-wn-in" style="--i:${items.length + 1}">
          <button type="button" class="ui-btn ui-block ist-wn-go">${esc(COPY[canWalk ? 'show' : 'go'][l])}</button>
          ${canWalk ? `<button type="button" class="ui-link ist-wn-skip">${esc(COPY.skip[l])}</button>` : ''}
        </div>
      </div>`;
    const born = Date.now();
    let leaving = false;
    function close(walkOn) {
      if (leaving) return;
      leaving = true;
      global.removeEventListener('keydown', onKey, true);
      root.classList.remove('on');
      setTimeout(async () => {
        root.remove();
        if (walkOn && canWalk) {
          await IstOnboarding.walk(items.map(it => ({
            at: it.at, lead: it.k[l], title: it.title[l], body: it.body[l],
          })), go);
        }
        // onboarding.js holds its own cards until the whole of this is over.
        open = false;
        document.dispatchEvent(new CustomEvent('ist-whatsnew-closed'));
      }, 220);
    }
    function onKey(e) {
      if (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) close(e.key !== 'Escape' && !(e.target.closest && e.target.closest('.ist-wn-skip')));
    }
    root.addEventListener('click', (e) => {
      if (Date.now() - born > ARM_MS) close(!e.target.closest('.ist-wn-skip'));
    });
    global.addEventListener('keydown', onKey, true);
    document.body.appendChild(root);
    open = true;
    void root.offsetWidth;
    root.classList.add('on');
  }

  // Resolves true if the page went up. Anything that cannot be found out
  // (offline, no plugin) says nothing and records nothing, so the next
  // launch asks again.
  async function maybeShow(opts) {
    const user = opts && opts.user;
    if (!user || open) return false;
    try {
      if (/[?&]yenilikler=1/.test(location.search)) { show([RELEASES[0]], opts.go); return true; }
      const current = await currentBuild();
      if (!current) return false;
      const key = 'ist_whatsnew_' + user.id;
      const raw = parseInt(localStorage.getItem(key), 10);
      const seen = isNaN(raw) ? null : raw;
      const mark = () => localStorage.setItem(key, String(Math.max(current, seen || 0)));
      const age = Date.now() - Date.parse(user.created_at || 0);
      if (seen == null && (opts.firstLaunch || age < NEW_ACCOUNT_MS)) { mark(); return false; }
      const list = pick(RELEASES, current, seen);
      if (!list.length) { mark(); return false; }
      // A first-time card already has the screen: next launch.
      const intro = document.getElementById('ist-intro');
      if (intro && !intro.hidden) return false;
      mark();
      show(list, opts.go);
      return true;
    } catch (e) {
      console.warn('[whats new]', e && e.message);
      return false;
    }
  }

  global.IstWhatsNew = { maybeShow, isOpen: () => open };
  // For scripts/sync-web.js and its tests.
  if (typeof module !== 'undefined' && module.exports) module.exports = { RELEASES, MAX_ITEMS, PLACES, pick };
})(typeof window !== 'undefined' ? window : globalThis);
