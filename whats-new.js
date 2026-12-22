// ══════════════════════════════════════════════════════════════
// whats-new.js — "Yeni sürümde": the one page a member sees the first
// time they open the app after an update, saying what changed.
//
// EVERY RELEASE ADDS AN ENTRY TO THE TOP OF `RELEASES`. `build` is the
// Xcode build number it ships as (the same number app-version.json's
// `ios.min_build` counts in), `version` the one the App Store shows.
// Until that build is out, keep adding to the same top entry: a change a
// member would notice gets a line, a fix they would not does not. Five
// items at most (MAX_ITEMS), a title and one sentence each, saying what
// they can DO now. A release with nothing to tell keeps an entry with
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

  const RELEASES = [
    {
      build: 16,
      version: '1.09',
      items: [
        {
          k:     { tr: 'Petek', en: 'Petek' },
          title: { tr: 'Arkadaşını çağırmak kolaylaştı', en: 'Calling a friend is easier' },
          body:  { tr: 'Boş bir + yerine bas: linki oradan gönderirsin, sana gelen kodu da oraya yazarsın.',
                   en: 'Press an empty + place: send your link from there, or type the code somebody sent you.' },
        },
        {
          k:     { tr: 'Her ayın biri', en: 'Every first of the month' },
          title: { tr: 'Petek her ay yeniden kurulur', en: 'The petek starts over each month' },
          body:  { tr: 'Ay başında sıfırlanır, herkes yeniden yan yana gelir. Logoya basınca ne kadar kaldığını görürsün.',
                   en: 'It is cleared on the first and everybody comes together again. Press the logo to see how long is left.' },
        },
        {
          k:     { tr: 'Güncel', en: 'Güncel' },
          title: { tr: 'Kartlar artık tek tek geliyor', en: 'The cards now come one at a time' },
          body:  { tr: 'Doğruysa sağa, değilse sola, emin değilsen aşağı kaydır. Sonunda peteğinin ne seçtiğini de görürsün.',
                   en: 'Right if it fits, left if not, down if you are not sure. At the end you see what your petek picked.' },
        },
        {
          k:     { tr: 'Etkinlik', en: 'Evenings' },
          title: { tr: '“Geliyor musun?” diye dürt', en: 'Poke somebody: “are you coming?”' },
          body:  { tr: 'Bir etkinliği aç, daha cevap vermemiş birinin altıgenine bas ve onu dürt.',
                   en: 'Open an evening, press the hexagon of somebody who has not answered yet, and poke them.' },
        },
        {
          k:     { tr: 'Profil', en: 'Profile' },
          title: { tr: 'Kendini anlat', en: 'Say who you are' },
          body:  { tr: 'Profiline etiketler ekle, üç soruya cevap ver. Kişiselleştir’e basman yeter.',
                   en: 'Add tags to your profile and answer three questions, under Customize.' },
        },
      ],
    },
  ];

  const COPY = {
    kicker: { tr: 'Yeni sürüm', en: 'New version' },
    title:  { tr: 'Neler değişti?', en: 'What’s new?' },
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
  function show(list) {
    const l = lang();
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
            <p class="ui-body">${esc(it.body[l])}</p>
          </li>`).join('')}
        </ul>
        <button type="button" class="ui-btn ui-block ist-wn-go ist-wn-in" style="--i:${items.length + 1}">${esc(COPY.go[l])}</button>
      </div>`;
    const born = Date.now();
    function close() {
      if (!open) return;
      open = false;
      global.removeEventListener('keydown', onKey, true);
      root.classList.remove('on');
      setTimeout(() => {
        root.remove();
        // onboarding.js holds its cards while this page stands.
        document.dispatchEvent(new CustomEvent('ist-whatsnew-closed'));
      }, 220);
    }
    function onKey(e) {
      if (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) close();
    }
    root.addEventListener('click', () => { if (Date.now() - born > ARM_MS) close(); });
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
      if (/[?&]yenilikler=1/.test(location.search)) { show([RELEASES[0]]); return true; }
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
      show(list);
      return true;
    } catch (e) {
      console.warn('[whats new]', e && e.message);
      return false;
    }
  }

  global.IstWhatsNew = { maybeShow, isOpen: () => open };
  // For scripts/sync-web.js and its tests.
  if (typeof module !== 'undefined' && module.exports) module.exports = { RELEASES, MAX_ITEMS, pick };
})(typeof window !== 'undefined' ? window : globalThis);
