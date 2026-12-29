// Onboarding — first-time introductions, not a tour.
//
// A new member is not walked through anything. They land on the home
// screen standing in their own petek and do whatever they like; the FIRST
// time they reach something (a stop of the layered home, a game, an
// evening's card, the whole petek behind the logo, their own profile, ...)
// a small card says what it is, and one press puts it away for good. The
// next card waits until they reach the next thing they have never reached.
//
// That replaced a forced tour (welcome → language hold → a dozen locked
// beats → kefil code → finish) that held the whole app behind a firewall
// until the end. Consent to the rules is given at signup (index.html), so
// nothing here has to gate anything.
//
// project.html (the only page that loads this) says when something has
// been reached:
//   IstOnboarding.first(key, { still })
// `still`, when given, is asked again at the moment the card would show:
// a card queued behind another one is dropped (and NOT marked seen) if
// the reader has meanwhile left the thing it is about. A few reaches are
// noticed here instead (a member named on the bar, the reader's own
// profile sheet opened), so profile-card.js needs no hooks of its own.
// Attaching has no card: the sheet a "+" opens explains itself
// (openHiveCall in profile-card.js).
//
// Who gets them: accounts that are new when this runs (onboarded_at is
// null — it is written straight away) and, after that, any account with
// an intro record (profiles.intro_seen, db/onboarding_v2_intros.sql, or
// this browser's own copy). A member who went through the old tour has
// neither and sees nothing, EXCEPT in a game they have never opened: a
// game's cards are for everybody's first time in it (see newToGame). The
// admin's kill switch (app_settings.onboarding_enabled = false) turns all
// of it off.
//
// Mount once after auth:
//   IstOnboarding.maybeRun({ sb, user })  → true on the account's first launch

(function (global) {
  // ── Copy ──
  // One card per key, TR / EN. `\n\n` breaks a paragraph. Every key can
  // be overridden from admin.html (Users → Onboarding), stored in
  // onboarding_copy under 'intro.<key>' (see copyFor) — an empty field
  // falls back to the text written here.
  const COPY = {
    petek: {
      tr: 'Bu senin peteğin. Ortadaki altıgen sensin.\n\nBirini yanına almak için bir + işaretine bas ve ona linki gönder. Biri sana kod verdiyse onu da oraya yazarsın.',
      en: 'This is your petek. The hexagon in the middle is you.\n\nTo bring somebody beside you, press a + and send them the link. If somebody gave you a code, that is where you type it too.',
    },
    // The same first card for somebody who arrived through a petek link
    // ({name} is who sent it; see setInvitedBy).
    invited: {
      tr: 'Bu senin peteğin. Seni {name} çağırdı, artık yan yanasınız.\n\nBoş yerlere sen de arkadaşlarını çağırabilirsin.',
      en: 'This is your petek. {name} called you here; now you stand side by side.\n\nYou can call your own friends into the empty places.',
    },
    // After the first game is finished, while nobody is attached yet.
    alone: {
      tr: 'Peteğindekilerin sonuçları burada, altıgenlerinde çıkar. Şu an kimse yok: bir arkadaşını çağır.',
      en: 'Your petek’s results show here, on their hexagons. There is nobody yet: call a friend.',
    },
    // Somebody stands beside the reader now, so the logo has something to
    // show (logoIntroSoon in project.html). Not owed once it was pressed.
    logo: {
      tr: 'Artık peteğinde yalnız değilsin. Şimdi aşağıdaki logoya bas.\n\nYanındakiler, onların yanındakiler, onların da yanındakiler: hepsini bir arada görürsün.',
      en: 'You are not alone on your petek any more. Now press the logo below.\n\nThe people beside you, the people beside them, and the ones beside those: you see them all together.',
    },
    whole: {
      tr: 'Burası peteğin tamamı: birbirine bir şekilde bağlı herkes. Aşağı çekince notlarını, yukarı itince bugünkü oyun sonuçlarını görürsün.\n\nHer ay başında sıfırlanır; ne kadar kaldığı yukarıda yazar. O güne kadar kurulan bağ bozulmaz. Yanına kimi çağıracağına iyi karar ver, iyi örgütlen.\n\nGeri dönmek için logoya bir daha bas. Basılı tutarsan dil değişir.',
      en: 'This is the whole petek: everybody joined to one another, one way or another. Pull down for their notes, push up for today’s game results.\n\nIt resets at the start of every month; the time left is at the top. Until then a bond cannot be undone. Choose well who you call beside you, and organise well.\n\nPress the logo again to go back. Hold it down to change the language.',
    },
    member: {
      tr: 'Adı yukarıda, çubukta. Ada basarsan profilini görürsün.\n\nİstanbulite’te kimseye mesaj yazılmaz — ama onu dışarıda bulabilirsin.',
      en: 'Their name is up on the bar. Press it to see their profile.\n\nNobody messages anybody on Istanbulite — but you can find them outside.',
    },
    // The profile sheet: a card for each of its faces and one for the list of
    // badges, each the first time it is opened.
    profile: {
      tr: 'Burası senin sayfan. Adına basan herkes bunu görür.\n\nOynadığın oyunlar, kefil olduğun etkinlikler ve birinciliklerin kendiliğinden buraya yazılır. Gerisini sen kurarsın: Kişiselleştir’e bas.',
      en: 'This is your page. Anybody who presses your name sees it.\n\nThe games you play, the events you vouch for and the weeks you win are written here by themselves. The rest is yours to make: press Customize.',
    },
    customize: {
      tr: 'Başkalarının gördüğü sayfayı burada kurarsın.\n\nAvatarını giydir, adının altındaki + yerlerine rozet tak. Aşağıda etiketlerin ve üç soru var: seninle karşılaşan biri söze nereden başlayacağını bilsin.',
      en: 'This is where you make the page others see.\n\nDress your avatar and put badges in the + places under your name. Further down are your tags and three questions, so somebody who meets you knows where to start.',
    },
    badges: {
      tr: 'Rozetler seni anlatır: nerede doğduğun, nerede oturduğun, burcun, oyunlarda yaptıkların. Dört tanesini takabilirsin.\n\nSoluk olanlar henüz sana açık değil. Kimin takabileceği altında yazar.',
      en: 'Badges say who you are: where you were born, where you live, your star sign, what you did in the games. You can wear four.\n\nThe faded ones are not open to you yet. Under each it says who can wear it.',
    },
    settings: {
      tr: 'Burayı yalnızca sen görürsün.\n\nUygulamanın rengini buradan değiştir: siyah-beyaz ya da kahverengi. Bastığın an her yer değişir. Kefalet kodun ve hesabın da burada.',
      en: 'Only you see this part.\n\nChange the app’s colours here: black and white, or brown. Everything changes the moment you press. Your sponsor code and your account are here too.',
    },
    // Only what the map is. The agenda and who sees what are said when they
    // are reached (going, note, plan), not all at once here.
    city: {
      tr: 'Burası senin İstanbul’un. Etkinlikler haritada görünür; birine bas, aç.\n\nSol üstten not, sağ üstten etkinlik paylaşırsın. Notları okumak için logoya bas: yazanların avatarının üstünde dururlar.',
      en: 'This is your İstanbul. Events show on the map; press one to open it.\n\nShare a note from the top left, an event from the top right. To read the notes, press the logo: they stand over the avatars of whoever wrote them.',
    },
    games: {
      tr: 'Burası oyunlar. Her gece yarısı yenileri gelir; bugün {games} var.\n\nPeteğindekilerin sonuçları altıgenlerinde görünür; logoya basınca herkesinki. Günün skorları da İstanbulite’in Instagram hesabından paylaşılıyor.',
      en: 'These are the games. New ones every midnight; today it is {games}.\n\nYour petek’s results show on their hexagons; press the logo for everybody’s. The day’s scores are also shared on Istanbulite’s Instagram account.',
    },
    // A game's cards come once its board is in front of the reader, never
    // over its own front page, and one thing at a time (wireGameMoments in
    // project.html).
    'game.sozcel': {
      tr: '{kelime} Bunu bir ipucu gibi düşün.\n\nBir kelime yaz, GİR’e bas. Altı tahminin var.',
      en: '{kelime} Take that as a clue.\n\nType a word and press GİR. You have six guesses.',
    },
    // The colours, each the first time it turns up in one of the reader's own
    // guesses and told with that guess's letters: {harf} is what was found,
    // {yok} the letters that are not in the word, {tekrar} whether a found one can
    // come up again (guessLine, missLine, twiceLine).
    'game.sozcel.red': {
      tr: '{harf}\n\nKırmızı bunu söyler: harf doğru, yeri yanlış. {yok}',
      en: '{harf}\n\nThat is what red means: right letter, wrong place. {yok}',
    },
    'game.sozcel.black': {
      tr: '{harf}\n\nKoyu harf yerinde kalır, bir daha yazmazsın. {tekrar}',
      en: '{harf}\n\nA dark letter stays in its place; you never type it again. {tekrar}',
    },
    'game.sozcel.none': {
      tr: 'Bu harflerin hiçbiri kelimede yok. Bu da bir ipucu: şimdi bambaşka harfler dene.\n\nKlavyede soluk kalan harfleri artık eledin.',
      en: 'None of these letters are in the word. That is a clue too: try completely different ones now.\n\nThe letters gone faint on the keyboard are ruled out.',
    },
    // A member's first game, after every guess the cards above do not cover:
    // {adim} is what that guess taught and what it adds up to (nextLines).
    // The one card that is shown as often as it is due.
    'game.sozcel.next': { tr: '{adim}', en: '{adim}' },
    // In that same game, each clue as a miss opens it (hintLine).
    'game.sozcel.hint': { tr: '{ipucu}', en: '{ipucu}' },
    'game.tumcel': {
      tr: 'Tümcel: on altı parça, dört alıntı. Parçaları doğru bir araya getir, dört cümleyi geri kur.',
      en: 'Tümcel: sixteen fragments, four quotes. Put the pieces back together and rebuild the four sentences.',
    },
    'game.bulmaca': {
      tr: 'Çengel: günün küçük bulmacası. Bir kareye bas, tanımını oku, harfleri yaz.',
      en: 'Çengel: the day’s small crossword. Press a square, read its clue, type the letters.',
    },
    'game.guncel': {
      tr: 'Kart sorunun cevabıysa sağa, değilse sola at. Dört kart seçince oyun biter.',
      en: 'Throw the card right if it answers the question, left if not. The game ends when you have picked four.',
    },
    // The fourth pick with cards still in the deck; {kalan} is how many.
    'game.guncel.early': {
      tr: 'Dört kart seçtin, oyun bitti.\n\nDestede bakmadığın {kalan} kart daha vardı. Sağa attığın her kart bir seçim: emin değilsen aşağı kaydır, önce öbürlerini gör.',
      en: 'You have picked four cards, so the game is over.\n\nThere were {kalan} more in the deck you never saw. Every card thrown right is a pick: when you are not sure, swipe it down and see the others first.',
    },
    // As many cards left as picks to make, so they are the picks: {kalan}.
    'game.guncel.rest': {
      tr: 'Destede {kalan} kart kaldı, senin de {kalan} seçimin vardı.\n\nÖbürlerini sola atıp elediğin için kalanlar cevabın olmak zorunda. Oyun da burada biter. Emin olmadığın kartı sola atma, aşağı kaydır: destede kalır.',
      en: 'Cards left in the deck: {kalan}. Picks you had left: {kalan}.\n\nYou threw the others left, so the ones that remain have to be your answers, and the game ends here. When you are not sure, do not throw a card left: swipe it down and it stays in the deck.',
    },
    'game.guncel.throw': {
      tr: 'Emin olmadığın bir kart gelirse aşağı kaydır: destenin altına girer, sonra yine gelir.',
      en: 'Not sure about a card? Swipe it down: it goes under the deck and comes round again.',
    },
    event: {
      tr: 'Bu bir etkinlik: ne, nerede, ne zaman ve kim kefil. GİDİYORUM dersen peteğindekiler görür.\n\nKart açıkken petek bu etkinliğin misafir listesidir: gidenlerin altıgeni kırmızı.',
      en: 'This is an event: what, where, when, and who vouches for it. Say GOING and your petek sees it.\n\nWhile the card is open, the petek is its guest list: the hexagons of those going turn red.',
    },
    // The first evening said yes to, once its card is put away and the
    // agenda has come back up with it.
    going: {
      tr: 'Ajandana eklendi. Gideceğin her etkinlik burada durur, takibini senin için biz yaparız.\n\nYukarı kaydırırsan bütün haftan açılır.',
      en: 'Added to your agenda. Every event you are going to stays here; we keep track of it for you.\n\nSwipe it up for your whole week.',
    },
    agenda: {
      tr: 'Haftan, gün gün: gideceğin etkinlikler ve kendi paylaştıkların. Bir güne basarsan o güne etkinlik eklersin.',
      en: 'Your week, day by day: the events you are going to and the ones you shared. Press a day to add an event to it.',
    },
    // The date at the right end of the top bar.
    month: {
      tr: 'İstanbul’da bu ay neler var, hepsi burada: şehrin etkinlikleri ve peteğindekilerin sana açtıkları.\n\nKırmızı altıgenli günde bir şey var. Güne basarsan aşağıda onu bulursun. Bu haftakilere basarsan haritada açılır.',
      en: 'Everything on in İstanbul this month: the city’s events, and the ones people on your petek opened to you.\n\nA day in a red hexagon has something on. Press the day to find it below. Press one from this week and it opens on the map.',
    },
    note: {
      tr: 'Peteğe kısa bir not bırak. Büyük petekte avatarının üstünde durur, 24 saat sonra kalkar.\n\nKimin göreceğini aşağıdan ayarlarsın: Peteğim, Peteğimin peteği ya da Koloni, yani bütün petek.',
      en: 'Leave a short note on the petek. It stands over your avatar on the whole petek and comes down after 24 hours.\n\nYou set who sees it below: my petek, my petek’s petek, or the colony, which is the whole petek.',
    },
    plan: {
      tr: 'Nereye, ne zaman gidiyorsun? Yaz, haritada görünsün.\n\nKimin göreceğini aşağıdan ayarlarsın: Peteğim, Peteğimin peteği ya da Koloni, yani bütün petek.',
      en: 'Where are you going, and when? Write it and it shows on the map.\n\nYou set who sees it below: my petek, my petek’s petek, or the colony, which is the whole petek.',
    },
  };
  // The first card a new account meets carries a welcome over it.
  const WELCOME = {
    tr: { lead: 'Hoş geldin.', kefil: '{KEFIL} sana kefil oldu.' },
    en: { lead: 'Welcome.',    kefil: '{KEFIL} vouched for you.' },
  };
  const STEP_TAP = { tr: 'Devam etmek için dokun', en: 'Tap to continue' };   // a walk's, beside its count
  const TAP = { tr: 'Devam etmek için herhangi bir yere dokun', en: 'Tap anywhere to continue' };

  // ── What each card is ABOUT ──
  // Everything on the screen is dimmed except the card and these. Each
  // entry is a list of elements, and each of them is left lit in its OWN
  // shape, with no frame round it (litShape): a hexagon as a hexagon, an
  // evening's mark and the logo as the drawings they are, a note as its
  // bubble, a button or a sheet to its own edge. { words: el } is a thing
  // that is only type: its letters stay lit and the bar under them does
  // not. Anything not on the screen right now is left out, so a card about
  // something that is not there just dims the whole screen.
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const PETEK_CELLS = '#fb-petek .ist-hive-cell[data-me], #fb-petek .ist-hive-cell[data-member-id], #fb-petek .ist-hive-cell[data-dir]';
  const hexes = () => $$(PETEK_CELLS);
  // Tonight's games, not the Sözcü's button standing among them.
  const GAME_BTNS = '#fb-home-games .fb-gbtn:not(.fb-sozbtn):not([data-sozcu])';
  const sheetOf = (id) => $('#' + id + ':not([hidden]) .ist-sheet');
  const marks = () => $$('#fb-home-dots > *');
  const adds = () => $$('#fb-home-adds > *');
  const FOCUS = {
    petek:   () => hexes(),
    invited: () => hexes(),
    alone:   () => hexes(),
    logo:    () => [...hexes().filter(c => !c.dataset.dir), $('#fb-logo-btn')],
    whole:   () => [...hexes().filter(c => !c.dataset.dir), $('#fb-reset'), $('#fb-logo-btn')],
    member:  () => [{ words: $('#ist-pc-me') }, $('#fb-petek .ist-hive-picked')],
    profile: () => $$('.po-actions [data-face]'),
    customize: () => [$('#po-avatar-preview'), ...$$('#po-badges [data-badge-slot]')],
    badges:  () => [...$$('.po-badge-tabs > *'), ...$$('.po-badge-opt').slice(0, 2)],
    settings: () => $$('#po-palette > *'),
    city:    () => [...marks(), ...adds()],
    going:   () => [$('#fb-evdrawer')],
    games:   () => [...$$(GAME_BTNS), ...hexes(), $('#fb-logo-btn')],
    event:   () => [...hexes(), $('#fb-evcard:not([hidden])') || $('#fb-evdrawer')],
    agenda:  () => [sheetOf('fb-plan-overlay') || $('#fb-evdrawer')],
    month:   () => [$('#fb-month-body .fb-cal')],
    note:    () => [sheetOf('fb-note-overlay') || $('#fb-evdrawer'), ...adds()],
    plan:    () => [sheetOf('fb-plan-overlay') || $('#fb-evdrawer'), ...adds()],
  };
  // What a step of a walk (whats-new.js) can be about, beyond the cards'
  // own. 'games.<key>' is that game's button, or all of them on a day it
  // is not on.
  const PLACES = {
    seats:  () => { const s = $$('#fb-petek .ist-hive-cell[data-dir]'); return s.length ? s : hexes(); },
    reset:  () => [$('#fb-reset'), $('#fb-logo-btn')],
    // The marks on the map; in a week with none, the agenda that says so.
    city:   () => {
      const m = marks();
      return m.length ? m : [$('#fb-evdrawer'), $('#fb-dk-week')];
    },
    me:     () => [{ words: $('#ist-pc-me') }],
  };
  // Inside a game: `g` finds things on the game's own page (same origin, in
  // its frame). { clear: el } is not lit, only never covered by the card.
  const clear = (els) => els.map(el => ({ clear: el }));
  const GAME_FOCUS = {
    'game.sozcel':       (g) => [...g('#syl-board .letter-box'), ...g('#keyboard')],
    'game.sozcel.red':   (g) => g('#syl-board .letter-box.present, #keyboard .key.present').concat(clear(g('#syl-board .letter-box'))),
    'game.sozcel.black': (g) => g('#syl-board .letter-box.correct, #keyboard .key.correct').concat(clear(g('#syl-board .letter-box'))),
    'game.sozcel.next':  (g) => {
      const hit = g('#syl-board .letter-box:is(.present, .correct), #keyboard .key:is(.present, .correct)');
      return (hit.length ? hit : g('#syl-board .letter-box.absent, #keyboard .key.absent')).concat(clear(g('#syl-board .letter-box')));
    },
    'game.sozcel.hint':  (g) => [...g('.ib-hints'), ...clear(g('#syl-board .letter-box'))],
    'game.sozcel.none':  (g) => g('#syl-board .letter-box.absent, #keyboard .key.absent'),
    // Its buttons say the same thing the card's own corners do: lit where the
    // words fit between the two, covered whole on a short screen.
    'game.guncel':       (g) => {
      const [top] = g('.gn-dcard.d0'), acts = g('#gn-no, #gn-yes');
      const room = top && acts[0] ? acts[0].getBoundingClientRect().top - top.getBoundingClientRect().bottom : 0;
      return [top, ...(room > 136 ? acts : []), ...clear(g('.gn-head'))];
    },
    'game.guncel.early': (g) => [...g('#gn-hud'), ...clear(g('.gn-dcard:not(.gone)'))],
    'game.guncel.rest':  (g) => g('#gn-hud'),
    'game.guncel.throw': (g) => [...g('.gn-dcard.d0'), ...g('#gn-pass'), ...clear(g('.gn-head'))],
    'game.tumcel':       (g) => [...g('.word-card'), ...g('#submit-btn'), ...clear(g('.play-area'))],
    'game.bulmaca':      (g) => g('#crossword-grid, #clue-bar'),
  };
  function placeFor(at) {
    if (at.indexOf('games.') === 0) {
      const b = $('#fb-home-games [data-game="' + at.slice(6) + '"]');
      return b ? [b] : $$(GAME_BTNS);
    }
    return (PLACES[at] || FOCUS[at] || (() => []))();
  }
  function focusFor(key) {
    if (walking) return placeFor(walking.steps[walking.i].at);
    if (key.indexOf('game.') === 0) {
      const f = $('#fb-inline-game:not([hidden]) iframe') || $('#fb-game-overlay:not([hidden]) iframe');
      let d = null;
      try { d = f && f.contentDocument; } catch (e) { /* not ours to read */ }
      return d && GAME_FOCUS[key] ? GAME_FOCUS[key]((sel) => Array.from(d.querySelectorAll(sel))) : [sheetOf('fb-game-overlay')];
    }
    return FOCUS[key] ? FOCUS[key]() : [];
  }

  // ── State ──
  let sb = null, user = null, kefilName = '';
  let active = false;          // intros are on for this account
  let gamesOpen = false;       // a game's cards may be owed even without intros
  let decided = false;         // maybeRun has finished deciding `active`
  let seen = new Set();        // keys already introduced
  let welcomePending = false;  // the next card carries WELCOME
  let invitedBy = '';          // who sent the petek link this account came by
  let hasColumn = true;        // profiles.intro_seen exists
  let dbCopy = {};             // admin overrides, keyed 'intro.<key>'
  const AGAIN = new Set(['game.sozcel.next', 'game.sozcel.hint']);   // never marked seen
  const queue = [];            // [{ key, still }] waiting for the card
  let showing = null;          // the key on screen
  let walking = null;          // { steps, i, busy, go, done } — a walk (see walk())
  let root = null;
  let typing = null;           // the game's frame, when it had the keyboard

  function lang() {
    return global.I18N && I18N.isEnglish && I18N.isEnglish() ? 'en' : 'tr';
  }
  function localKey() { return user ? 'ist_intro_' + user.id : null; }
  function readLocal() {
    try {
      const raw = localStorage.getItem(localKey());
      if (raw == null) return null;
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return null; }
  }
  // ── A member without intros, in a game they have never opened ──
  // Whether a game is new to them is read off their own results: every game
  // writes a row on its first move, so no row at all means never opened. It
  // is asked once per game, at its first card, which comes before any move;
  // the cards after that one (Sözcel's colours, Güncel's pass) may be days
  // away, so the answer is kept. The record is its own and never intro_seen
  // or ist_intro_: either of those would switch every other card on too.
  const isGame = (key) => key.indexOf('game.') === 0;
  const gameOf = (key) => key.split('.')[1];
  const gamesKey = () => 'ist_intro_games_' + user.id;
  const newGames = {};         // game → promise of true / false
  let begun = new Set();       // games whose first card this member was owed
  function readGames() {
    try {
      const rec = JSON.parse(localStorage.getItem(gamesKey())) || {};
      begun = new Set(rec.games || []);
      (rec.seen || []).forEach(k => seen.add(k));
    } catch (e) { /* nothing kept */ }
  }
  function writeGames() {
    try {
      localStorage.setItem(gamesKey(), JSON.stringify({ games: [...begun], seen: [...seen] }));
    } catch (e) { /* ignore */ }
  }
  function newToGame(game) {
    if (begun.has(game)) return Promise.resolve(true);
    if (!newGames[game]) {
      newGames[game] = (async () => {
        try {
          const { data, error } = await sb.from('game_results')
            .select('game').eq('user_id', user.id).eq('game', game).limit(1);
          if (error || !data) throw error || new Error('no answer');
          if (data.length) return false;
          begun.add(game);
          writeGames();
          return true;
        } catch (e) {
          // Not known: no card now, and it is asked again the next time.
          delete newGames[game];
          return false;
        }
      })();
    }
    return newGames[game];
  }

  function writeLocal() {
    if (!active) { writeGames(); return; }
    try { localStorage.setItem(localKey(), JSON.stringify(Array.from(seen))); } catch (e) { /* ignore */ }
  }
  // Best-effort, fire-and-forget: the server copy is what carries the
  // record to a second device. A database without the column simply
  // never hears it.
  function writeServer() {
    if (!active || !hasColumn || !sb || !user) return;
    sb.from('profiles').update({ intro_seen: Array.from(seen) }).eq('id', user.id)
      .then(({ error }) => { if (error && error.code === '42703') hasColumn = false; },
            () => {});
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }
  function copyFor(key, l) {
    const row = dbCopy['intro.' + key];
    const over = row && (l === 'en' ? row.body_en : row.body_tr);
    if (over) return over;
    return COPY[key] ? COPY[key][l] : '';
  }

  // ── The card ──
  const WASH = 'rgba(0, 0, 0, 0.62)';   // the same black at noon and at night
  // The drawings whose own outline is what stays lit.
  const MARK = 'assets/ist-mark.png';
  const LOGO = 'assets/loading/logo-fill-mask.png';
  const LOGO_RING = 'assets/loading/logo-outline-mask.png';
  const pics = {};
  let picsIn = 0;         // how many have landed: a new one repaints the wash
  function pic(src) {
    if (!pics[src]) {
      const im = pics[src] = new Image();
      im.onload = () => { picsIn++; };
      im.src = src;
    }
    return pics[src].complete && pics[src].naturalWidth ? pics[src] : null;
  }
  function ensureRoot() {
    if (root && root.isConnected) return root;
    root = document.createElement('div');
    root.id = 'ist-intro';
    root.hidden = true;
    // The wash is a canvas: the whole screen dimmed, and what the card is
    // about rubbed out of it, drawings included.
    const wash = document.createElement('canvas');
    wash.className = 'ist-intro-wash';
    wash.setAttribute('aria-hidden', 'true');
    root.appendChild(wash);
    const words = document.createElement('div');
    words.className = 'ist-intro-words';
    words.setAttribute('aria-hidden', 'true');
    root.appendChild(words);
    [MARK, LOGO, LOGO_RING].forEach(pic);
    const card = document.createElement('div');
    card.className = 'ist-intro-card ui-box ui-foot';
    card.setAttribute('role', 'dialog');
    card.innerHTML = `
        <div class="ist-intro-lead ui-label" hidden></div>
        <div class="ist-intro-body"></div>
        <div class="ist-intro-tap ui-label ui-quiet"></div>`;
    root.appendChild(card);
    document.body.appendChild(root);
    // One press anywhere puts it away. Nothing of the press reaches the
    // app underneath -- not even where a hole shows a button through the
    // wash: a drag that starts on it starts nothing, and the click that
    // ends the press is the dismissal.
    //
    // Caught on the WINDOW in the capture phase, the first place any event
    // reaches: the app has capture listeners of its own on the document
    // (profile-card.js puts your own name back on a press elsewhere, the
    // map note window closes, ...), and stopping the press at the card was
    // too late for them -- dismissing the card about a member named on the
    // bar took the name off the bar with it. Same for the keys: Escape put
    // the card away AND closed the evening it was about.
    const mine = (e) => root && !root.hidden && e.target && root.contains(e.target);
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove',
     'touchend', 'mousedown', 'mouseup'].forEach(t => {
      global.addEventListener(t, (e) => { if (mine(e)) e.stopPropagation(); }, { capture: true, passive: true });
    });
    global.addEventListener('click', (e) => {
      if (!mine(e)) return;
      e.preventDefault();
      e.stopPropagation();
      if (walking) nextStep(); else hideCard();
    }, true);
    global.addEventListener('keydown', (e) => {
      if (showing && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault(); e.stopPropagation();
        if (!walking) hideCard();
        else if (e.key === 'Escape') endWalk();
        else if (!e.repeat) nextStep();
      }
    }, true);
    return root;
  }

  // ── One lit thing: where it is, and how its own shape is drawn ──
  // A thing inside a game's frame is measured from that frame's corner.
  function rectOf(el) {
    const q = el.getBoundingClientRect();
    if (el.ownerDocument === document) return q;
    const w = el.ownerDocument.defaultView, f = w && w.frameElement && w.frameElement.getBoundingClientRect();
    return f ? new DOMRect(q.left + f.left, q.top + f.top, q.width, q.height) : q;
  }
  // null when it is not on the screen (hidden, faded right out, no size).
  function onScreen(el) {
    if (!el || !el.isConnected) return null;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.05) return null;
    const q = rectOf(el);
    if (q.width < 1 || q.height < 1) return null;
    if (q.right < 1 || q.bottom < 1 || q.left > innerWidth - 1 || q.top > innerHeight - 1) return null;
    return { q, cs };
  }
  // A picture laid in a box the way CSS lays a mask: its size as shares of
  // the box, its position as shares of what is left over.
  function laid(c, src, x, y, w, h, sw, sh, px, py) {
    const im = pic(src);
    if (im) c.drawImage(im, x + (w - w * sw) * px, y + (h - h * sh) * py, w * sw, h * sh);
  }
  function pill(c, q) {
    const r = Math.min(q.width, q.height) / 2;
    c.beginPath();
    c.arc(q.left + r, q.top + r, r, Math.PI / 2, Math.PI * 1.5);
    c.arc(q.right - r, q.top + r, r, -Math.PI / 2, Math.PI / 2);
    c.fill();
  }
  function litShape(el) {
    const on = onScreen(el);
    if (!on) return null;
    const { q } = on;
    const s = q.width / (el.offsetWidth || q.width);     // an open mark stands larger
    let draw, under = false, box = q, tag = '';
    if (el.classList.contains('ist-hive-cell')) {
      // The hexagon as it is DRAWN, not the cell's box: a free seat stands
      // one foot lower than its cell, the line runs half outside the shape,
      // and a member's hexagon stands on a foot (profile-card.css, --hive-foot
      // and --hive-line-w). All read off the drawing.
      under = true;
      const hexs = Array.from(el.querySelectorAll('.ist-hive-hex')).filter(h => getComputedStyle(h).display !== 'none');
      const h = hexs.length ? hexs[0].getBoundingClientRect() : q;
      let line = 0, foot = 0;
      hexs.forEach(x => {
        const us = getComputedStyle(x.querySelector('use') || x);
        if (us.stroke !== 'none') line = Math.max(line, (parseFloat(us.strokeWidth) || 0) / 2000 * h.width);
        const f = /\) 0px ([\d.]+)px 0px\)/.exec(getComputedStyle(x).filter);
        if (f) foot = Math.max(foot, parseFloat(f[1]) * s);
      });
      // A hair inside a solid edge, so no lighter ground shows round it; a
      // seat to its fill alone, since between its dashes there is only map.
      line = el.classList.contains('ist-hive-empty') ? 0 : line - 0.7;
      const k = 1 + 2 * line / h.width, rx = h.width / 2 * k, ry = h.height / 2 * k;
      const cx = (h.left + h.right) / 2, cy = (h.top + h.bottom) / 2;
      box = { left: cx - rx, right: cx + rx, top: cy - ry, bottom: cy + ry + foot };
      tag = [h.left, h.top, line, foot].map(v => v.toFixed(1)).join();
      draw = (c) => {
        c.beginPath();
        c.moveTo(cx, cy - ry); c.lineTo(cx + rx, cy - ry / 2); c.lineTo(cx + rx, cy + ry / 2 + foot);
        c.lineTo(cx, cy + ry + foot); c.lineTo(cx - rx, cy + ry / 2 + foot); c.lineTo(cx - rx, cy - ry / 2);
        c.closePath(); c.fill();
      };
    } else if (el.matches('.fb-evdot, .fb-pldot')) {
      // The mark's drawing, contained in the button less its 10px of press
      // room, and the count on its corner when it carries one.
      under = true;
      const many = el.classList.contains('n');
      tag = many ? 'n' : '';
      const w = q.width - 20 * s, h = w * 0.75;
      box = { left: q.left + 10 * s, right: q.right - 10 * s, top: (q.top + q.bottom - h) / 2, bottom: (q.top + q.bottom + h) / 2 };
      draw = (c) => {
        laid(c, MARK, box.left, box.top, w, h, 1, 1, 0, 0);
        if (many) pill(c, { left: q.right - 18 * s, right: q.right - 4 * s, top: q.top + 4 * s, bottom: q.top + 18 * s, width: 14 * s, height: 14 * s });
      };
    } else if (el.classList.contains('letter-box')) {
      // Sözcel's own hexagon, and the foot the whole word stands on (a
      // hard shadow under the board, sozcel.html).
      under = true;
      const board = el.closest('#syl-board');
      const f = /\) 0px ([\d.]+)px 0px\)/.exec(board ? getComputedStyle(board).filter : '');
      const x = (q.left + q.right) / 2, h = q.height / 4, foot = f ? parseFloat(f[1]) : 0;
      box = { left: q.left, right: q.right, top: q.top, bottom: q.bottom + foot };
      draw = (c) => {
        c.beginPath();
        c.moveTo(x, q.top); c.lineTo(q.right, q.top + h); c.lineTo(q.right, q.bottom - h + foot);
        c.lineTo(x, q.bottom + foot); c.lineTo(q.left, q.bottom - h + foot); c.lineTo(q.left, q.top + h);
        c.closePath(); c.fill();
      };
    } else if (el.id === 'keyboard') {
      // Its sheet of paper stands a little out past the keys on both sides.
      under = true;
      const out = Math.max(0, -parseFloat(el.ownerDocument.defaultView.getComputedStyle(el, '::before').left) || 0);
      box = { left: q.left - out, right: q.right + out, top: q.top, bottom: q.bottom };
      draw = (c) => { c.beginPath(); c.rect(q.left - out, q.top, q.width + 2 * out, q.height); c.fill(); };
    } else if (el.id === 'fb-logo-btn') {
      // The letters and the ring round them, laid as project.html lays its
      // two masks; the ring stops at the bar's own top line, as it does there.
      const l = el.querySelector('.fb-logo').getBoundingClientRect();
      const bar = el.closest('header'), barTop = bar ? bar.getBoundingClientRect().top + 2 : innerHeight;
      box = l;
      draw = (c) => {
        laid(c, LOGO, l.left, l.top, l.width, l.height, 1.045, 1.509, 0.774, 0.444);
        c.save();
        c.beginPath(); c.rect(0, 0, innerWidth, barTop); c.clip();
        laid(c, LOGO_RING, l.left, l.top, l.width, l.height, 1.087, 1.691, 0.641, 0.459);
        c.restore();
      };
    } else {
      under = !el.closest('.ist-sheet-overlay');
      const tail = el.querySelector(':scope > .fb-evcard-tail:not([hidden])');
      const t = tail && onScreen(tail) ? tail.getBoundingClientRect() : null;
      tag = t ? [t.left, t.top].map(Math.round).join() : '';
      draw = (c) => {
        c.beginPath(); c.rect(q.left, q.top, q.width, q.height); c.fill();
        if (!t) return;
        // The card's pointer: a square stood on its corner.
        const x = (t.left + t.right) / 2, y = (t.top + t.bottom) / 2, r = t.width / 2;
        c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill();
      };
    }
    return {
      x0: Math.max(0, box.left), y0: Math.max(0, box.top), x1: Math.min(innerWidth, box.right), y1: Math.min(innerHeight, box.bottom),
      draw, under, logo: el.id === 'fb-logo-btn',
      key: [q.left, q.top, q.width, q.height].map(v => v.toFixed(1)).join() + tag,
    };
  }
  // Left dimmed, but the card stands clear of it.
  function litClear(el) {
    const on = onScreen(el);
    return on && { x0: on.q.left, y0: on.q.top, x1: on.q.right, y1: on.q.bottom, key: '' };
  }
  // Type alone: a copy of each line over the wash, exactly on its own, so
  // the letters are lit and the bar they are printed on is not.
  function litWords(host, el, out) {
    const on = onScreen(el);
    if (!on) return null;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walk.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const q = range.getBoundingClientRect();
      if (q.width < 1) continue;
      const cs = getComputedStyle(n.parentElement);
      const i = out.n++;
      const t = host.children[i] || host.appendChild(document.createElement('span'));
      const css = `left:${q.left}px;top:${q.top}px;height:${q.height}px;line-height:${q.height}px;color:${cs.color};` +
        `font-family:${cs.fontFamily.replace(/"/g, "'")};font-size:${cs.fontSize};font-weight:${cs.fontWeight};` +
        `letter-spacing:${cs.letterSpacing};text-transform:${cs.textTransform};opacity:${cs.opacity}`;
      if (t._css !== css) { t._css = css; t.style.cssText = css; }
      const words = n.nodeValue.trim();
      if (t.textContent !== words) t.textContent = words;
    }
    const { q } = on;
    return { x0: q.left, y0: q.top, x1: q.right, y1: q.bottom, key: '' };
  }
  // The logo stands up out of its bar, over whatever is lit behind it: when
  // the card is not about it, its own drawing is dimmed again.
  let logoCv = null;
  function dimLogo(c, W, H, dpr) {
    const el = $('#fb-logo-btn'), logo = el && litShape(el);
    if (!logo || !pic(LOGO) || !pic(LOGO_RING)) return;
    logoCv = logoCv || document.createElement('canvas');
    logoCv.width = Math.round(W * dpr);
    logoCv.height = Math.round((logo.y1 - logo.y0 + 40) * dpr);
    const y = logo.y0 - 20, k = logoCv.getContext('2d');
    k.setTransform(dpr, 0, 0, dpr, 0, -y * dpr);
    logo.draw(k);
    k.globalCompositeOperation = 'source-in';
    k.fillStyle = WASH;
    k.fillRect(0, y, W, H);
    logo.draw(c);                                   // clear it, then lay the wash back
    c.globalCompositeOperation = 'source-over';
    c.drawImage(logoCv, 0, y, W, logoCv.height / dpr);
  }
  function navTopY() {
    const nav = document.querySelector('.section-rule > header');
    return nav ? nav.getBoundingClientRect().top : innerHeight;
  }
  // Where the card stands. Its room runs from under the top bar to above
  // the bottom bar; inside it the card goes into the tallest strip none of
  // the holes reaches (hugging the bar that strip touches, else centred in
  // it), so it never covers what it is about. Only when no strip is tall
  // enough does it settle for the place that covers least (under the top
  // bar on a tie). It ignores moves of a few pixels, so it stands still
  // while the holes follow a target that is still settling.
  let cardY = null;
  function placeCard(holes) {
    const card = root.querySelector('.ist-intro-card');
    const H = innerHeight, h = card.offsetHeight;
    const bar = document.getElementById('ist-pc-mount');
    const nav = document.querySelector('.section-rule > header');
    const navTop = nav ? nav.getBoundingClientRect().top : H;
    const lo = Math.max(12, bar ? bar.getBoundingClientRect().bottom + 12 : 60);
    const hi = Math.max(lo, (navTop > H * 0.6 ? navTop : H) - 12);
    const free = [];
    let y = lo;
    holes.map(q => [q.y0, q.y1]).sort((a, b) => a[0] - b[0]).forEach(([a, b]) => {
      if (a > y) free.push([y, Math.min(a, hi)]);
      y = Math.max(y, b);
    });
    if (y < hi) free.push([y, hi]);
    const fits = free.filter(([a, b]) => b - a >= h + 12);
    let want;
    if (fits.length) {
      const [a, b] = fits.reduce((m, f) => (f[1] - f[0] > m[1] - m[0] ? f : m));
      want = a <= lo + 1 ? a : b >= hi - 1 ? b - h : (a + b - h) / 2;
    } else {
      const cost = (t) => holes.reduce((n, q) =>
        n + Math.max(0, Math.min(q.y1, t + h) - Math.max(q.y0, t)) * (q.x1 - q.x0), 0);
      want = lo;
      [hi - h, (lo + hi - h) / 2, ...free.map(([a, b]) => (a + b - h) / 2)].map(t => Math.max(lo, Math.min(t, hi - h))).forEach(t => {
        if (cost(t) < cost(want) - 1) want = t;
      });
    }
    want = Math.max(8, Math.min(want, H - h - 8));
    if (cardY == null || Math.abs(want - cardY) > 24) cardY = want;
    card.style.top = Math.round(cardY) + 'px';
  }
  // While a card stands, the lit shapes follow the things they are, every
  // frame: a stop settling, the game buttons stepping up, a sheet sliding
  // in. The canvas itself is only painted again when one of them has moved.
  let washRaf = 0, washKey = '';
  function paintWash() {
    washRaf = 0;
    if (!showing || !root) return;
    const W = innerWidth, H = innerHeight;
    const host = root.querySelector('.ist-intro-words');
    const count = { n: 0 };
    const lit = focusFor(showing).filter(Boolean)
      .map(f => (f.clear ? litClear(f.clear) : f.words !== undefined ? litWords(host, f.words, count) : litShape(f))).filter(Boolean);
    while (host.children.length > count.n) host.lastChild.remove();
    const bar = document.getElementById('ist-pc-mount');
    const top = bar ? bar.getBoundingClientRect().bottom : 0, foot = navTopY();
    const dpr = Math.min(3, global.devicePixelRatio || 1);
    const key = [W, H, dpr, picsIn, top, foot].concat(lit.map(q => q.key)).join('|');
    if (key !== washKey) {
      washKey = key;
      const cv = root.querySelector('.ist-intro-wash'), c = cv.getContext('2d');
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalCompositeOperation = 'copy';
      c.fillStyle = WASH;
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = c.strokeStyle = '#000';
      // What passes behind the two bars is not lit through them.
      [true, false].forEach(under => {
        c.save();
        if (under) { c.beginPath(); c.rect(0, top, W, foot - top); c.clip(); }
        lit.forEach(q => { if (q.draw && q.under === under) q.draw(c); });
        c.restore();
      });
      if (!lit.some(q => q.logo) && lit.some(q => q.under && q.y1 > foot - 40)) dimLogo(c, W, H, dpr);
    }
    placeCard(lit);
    washRaf = requestAnimationFrame(paintWash);
  }

  function showCard(key, about) {
    const el = ensureRoot();
    const l = lang();
    showing = key;
    const lead = el.querySelector('.ist-intro-lead');
    if (welcomePending) {
      welcomePending = false;
      const w = WELCOME[l];
      // Just the welcome. Naming the kefil here told a stranger "Cem
      // vouched for you" about an admin they have never heard of, and
      // told somebody who came by a link what the card under it says.
      lead.textContent = w.lead;
      lead.hidden = false;
    } else {
      lead.hidden = true;
    }
    const body = el.querySelector('.ist-intro-body');
    body.innerHTML = fillVars(copyFor(key, l), l, about, key).split(/\n\s*\n/).filter(p => p.trim())
      .map(p => `<p class="ui-body">${byLine(escapeHTML(p))}</p>`).join('');
    const card = el.querySelector('.ist-intro-card');
    // The document is lang="tr"; an English card says so, or CSS
    // uppercases its line the Turkish way ("TAP ANYWHERE TO CONTİNUE").
    card.setAttribute('lang', l);
    el.querySelector('.ist-intro-tap').textContent = TAP[l];
    // Seen the moment it is shown: a reader who closes the app with the
    // card up has still been told.
    if (!AGAIN.has(key)) seen.add(key);
    writeLocal();
    writeServer();
    // A game holding the keyboard gives it up while its card stands, or
    // Enter would play on under the card.
    const at = document.activeElement;
    if (at && at.tagName === 'IFRAME') { typing = at; at.blur(); }
    el.hidden = false;
    el.classList.remove('show');
    cardY = null;
    cancelAnimationFrame(washRaf);
    paintWash();
    void el.offsetWidth;
    el.classList.add('show');
    tellGame();
  }

  // The game under a card is told it is there, so what the card talks about
  // stays on the board while it stands (cardUp in sozcel.html).
  let told = null;
  function tellGame() {
    const key = showing && showing.indexOf('game.') === 0 ? showing : '';
    if (!key && !told) return;
    const f = key ? $('#fb-inline-game:not([hidden]) iframe') || $('#fb-game-overlay:not([hidden]) iframe') : told;
    told = key ? f : null;
    if (f && f.contentWindow) f.contentWindow.postMessage({ type: 'ist-game-card', key }, '*');
  }

  function hideCard() {
    if (!root || !showing) return;
    showing = null;
    root.classList.remove('show');
    if (typing && typing.isConnected && typing.offsetParent) typing.focus();
    typing = null;
    setTimeout(() => {
      if (showing) return;
      cancelAnimationFrame(washRaf); washRaf = 0;
      root.hidden = true;
      // The next one, if anything was reached while this one stood.
      setTimeout(() => { pump(); tellGame(); }, 120);
    }, 200);
  }

  // ── A walk ── the same card and the same light, taken through several
  // places in a row (whats-new.js, after an update). It is shown to
  // everybody, whether or not their account has intros, and marks none of
  // them seen. steps: [{ at, lead, title, body }]; go(at) takes the app to
  // that place and resolves once it stands there (project.html).
  const beat = (ms) => new Promise(r => setTimeout(r, ms));
  function walk(steps, go) {
    if (!steps.length || showing || walking) return Promise.resolve(false);
    return new Promise(done => {
      walking = { steps, i: -1, busy: false, go, done };
      showing = '@walk';
      const el = ensureRoot();
      el.classList.remove('show');
      el.hidden = false;          // presses are held from the first moment
      nextStep();
    });
  }
  async function nextStep() {
    const w = walking;
    if (!w || w.busy) return;
    if (w.i + 1 >= w.steps.length) { endWalk(); return; }
    w.busy = true;
    // The card and the dimming go while the app moves, so the way there is
    // seen; they come back once it has arrived.
    if (w.i >= 0) { root.classList.remove('show'); await beat(200); }
    cancelAnimationFrame(washRaf); washRaf = 0;
    const step = w.steps[w.i + 1];
    try { await w.go(step.at); } catch (e) { console.warn('walk: could not get to ' + step.at, e); }
    if (walking !== w) return;
    w.i += 1;
    const l = lang();
    const lead = root.querySelector('.ist-intro-lead');
    lead.textContent = step.lead;
    lead.hidden = false;
    root.querySelector('.ist-intro-body').innerHTML =
      `<p class="ui-title">${escapeHTML(step.title)}</p><p class="ui-body">${byLine(escapeHTML(step.body))}</p>`;
    root.querySelector('.ist-intro-card').setAttribute('lang', l);
    const tap = root.querySelector('.ist-intro-tap');
    tap.innerHTML = `<span class="ist-intro-n">${w.i + 1} / ${w.steps.length}</span>${escapeHTML(STEP_TAP[l])}`;
    cardY = null;
    paintWash();
    void root.offsetWidth;
    root.classList.add('show');
    w.busy = false;
  }
  async function endWalk() {
    const w = walking;
    if (!w) return;
    walking = null;
    cancelAnimationFrame(washRaf); washRaf = 0;   // the light goes out as it stands
    hideCard();
    try { await w.go(null); } catch (e) { /* the app is where it is */ }
    w.done(true);
  }

  // {games}: tonight's games, read off the buttons the card is about, so
  // the text names exactly what is lit.
  // {kelime}: the day's word told by its shape alone -- letters, syllables,
  // and another word cut the same way. The game says the numbers (wordShape
  // in sozcel.html); it never sends the word.
  function wordLine(about, l) {
    const p = about && Array.isArray(about.parts) ? about.parts : [];
    if (!p.length) return '';
    const n = p.reduce((a, b) => a + b, 0), en = l === 'en';
    const nth = en ? ['first', 'second', 'third', 'fourth', 'fifth'] : ['ilk', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci'];
    let text = en ? `Today’s word has ${n} letters and ${p.length} syllable${p.length === 1 ? '' : 's'}`
      : `Bugünün kelimesi ${n} harfli, ${p.length} heceli`;
    if (p.length > 1 && p.length <= nth.length) {
      text += ': ' + p.map((k, i) => (en ? `${k} letters in the ${nth[i]}`.replace(/^1 letters/, '1 letter') : `${nth[i]} hece ${k} harf`)).join(', ');
    }
    text += '.';
    return about.like ? text + (en ? ` Like ${about.like}.` : ` Mesela ${about.like} gibi.`) : text;
  }
  // {harf}: what the reader's own guess found, a letter and where it stood.
  // {yok}: the letters of it that are not in the word at all.
  function listOf(a, l) {
    return a.length > 1 ? a.slice(0, -1).join(', ') + (l === 'en' ? ' and ' : ' ve ') + a[a.length - 1] : a[0] || '';
  }
  function nthOf(i, l) {
    return (l === 'en' ? ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']
      : ['ilk', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı', 'yedinci', 'sekizinci', 'dokuzuncu', 'onuncu'])[i] || (i + 1) + '.';
  }
  // Two places left for a letter, or one: worth saying at once.
  function leftLine(left, l, L, full) {
    const [a, b] = (left || []).map(i => nthOf(i, l)), en = l === 'en';
    if (!left || !left.length || left.length > 2) return '';
    if (b) return en ? `Two places are left for it: the ${a} or the ${b} letter.` : `Ona iki yer kalıyor: ${a} ya da ${b} harf.`;
    return en ? `${full ? 'With the other places taken, only one is left' : 'Only one place is left'}: the ${a}. So that is where ${L} goes.`
      : `${full ? 'Dolu yerleri de çıkarınca tek yer kalıyor' : 'Tek yer kalıyor'}: ${a} harf. Demek ki ${L} orada.`;
  }
  // One guess of the first game, a paragraph a thing and three at most.
  function nextLines(about, l) {
    if (!about) return '';
    const en = l === 'en', out = [];
    if (about.black.length) out.push(guessLine('game.sozcel.black', { hits: about.black }, l));
    const isSure = (x) => (x.need === 1 ? leftLine(x.left, l, x.l, about.full) : '');
    // Red letters left out of this guess, with nothing more to say of any one
    // of them, are said together.
    const idle = about.red.filter(x => !x.used && !isSure(x)), said = listOf(idle.map(x => x.l), l), many = idle.length > 1;
    about.red.filter(x => !idle.includes(x)).slice(0, 2).forEach(x => {
      const nots = en ? listOf(x.tried.map(i => nthOf(i, l)), l).replace(' and ', ' or ') : listOf(x.tried.map(i => nthOf(i, l)), l);
      const sure = isSure(x);
      let t;
      if (x.used) {
        t = en ? `${x.twin ? `There is one more ${x.l} in the word` : `${x.l} is red: it is in the word`}, but it is not the ${nots} letter.`
          : `${x.twin ? `Kelimede bir ${x.l} daha var` : `${x.l} kırmızı: kelimede var`}, ama ${nots} harf değil.`;
        t += ' ' + (sure || (en ? 'Try it somewhere else.' : 'Onu başka bir yerde dene.'));
      } else {
        t = en ? `You left ${x.l} out this time, but it is still in the word.` : `Bu sefer ${x.l} yazmadın, ama o hâlâ kelimede.`;
        t += ' ' + (en ? `It is not the ${nots} letter. ` : `${nots.charAt(0).toLocaleUpperCase('tr-TR') + nots.slice(1)} harf olmadığını biliyorsun. `) + sure;
      }
      out.push(t);
    });
    if (idle.length) {
      out.push(en ? `You left ${said} out this time, but ${many ? 'they are' : 'it is'} still in the word. Use ${many ? 'them' : 'it'} in your next word.`
        : `Bu sefer ${said} yazmadın, ama ${many ? (idle.length > 2 ? 'hepsi' : 'ikisi de') : 'o'} hâlâ kelimede. Sıradaki kelimende ${many ? 'onları' : 'onu'} da kullan.`);
    }
    const rest = [];
    if (about.miss.length) rest.push(missLine(about, l));
    if (about.dead.length) {
      rest.push(en ? `You had already ruled out ${listOf(about.dead, l)}: skip the faint keys.`
        : `${listOf(about.dead, l)} zaten elenmişti: klavyede soluk duran harfleri atla.`);
    }
    if (rest.length) out.push(rest.join(' '));
    if (about.open >= 0 && !about.red.length) out.push(en ? `One letter to go: the ${nthOf(about.open, l)}.` : `Geriye tek harf kaldı: ${nthOf(about.open, l)} harf.`);
    return out.slice(0, 3).join('\n\n');
  }
  // A clue that has just opened, and once, how clues work.
  function hintLine(about, l) {
    if (!about) return '';
    const en = l === 'en', x = about.text;
    const EN = { 'Türkçe': 'Turkish', 'Arapça': 'Arabic', 'Farsça': 'Persian', 'Fransızca': 'French', 'İngilizce': 'English', 'İtalyanca': 'Italian',
      'Yunanca': 'Greek', 'Latince': 'Latin', 'İbranice': 'Hebrew', 'Ermenice': 'Armenian', 'Diğer': 'a less common language',
      isim: 'noun', fiil: 'verb', 'sıfat': 'adjective', zarf: 'adverb', 'bağlaç': 'conjunction', edat: 'preposition', zamir: 'pronoun', 'ünlem': 'interjection' };
    const v = en ? EN[x] || x : x === 'Diğer' ? 'daha az rastlanan bir dil' : x;
    let t = about.kind === 'root' ? (en ? `A clue has opened: the word’s origin is ${v}.` : `Bir ipucu açıldı: kelimenin kökeni ${v}.`)
      : about.kind === 'cls' ? (en ? `A new clue: the word is ${/^[aio]/.test(v) ? 'an' : 'a'} ${v}.` : `Yeni ipucu: kelimenin türü ${v}.`)
      : (en ? `A clue from the day’s Sözcü, in their own words: “${v}”` : `Yeni ipucu, Günün Sözcüsü’nün kendi anlatımıyla: “${v}”`);
    if (about.first) {
      t += '\n\n' + (en ? 'Clues open as you miss, and stay in this box.' : 'Bilemedikçe ipucu açılır, hepsi bu kutuda durur.')
        + (about.more ? (en ? ' There is more to come.' : ' Devamı da var.') : '');
    }
    if (about.kind === 'own') t += '\n\n' + (en ? 'This is your last guess.' : 'Bu son tahminin.');
    return t;
  }
  function guessLine(key, about, l) {
    const hits = (about && about.hits) || [], en = l === 'en';
    if (!hits.length) return '';
    const names = [...new Set(hits.map(x => x.l))], one = hits.length === 1;
    const L = listOf(names, l), nth = nthOf(hits[0].i, l);
    if (key === 'game.sozcel.black') {
      if (one) return en ? `${L} is in its place: it is the ${nth} letter of the word.` : `${L} yerini buldu: kelimenin ${nth} harfi ${L}.`;
      return en ? `${L} ${names.length > 1 ? 'are' : 'is'} in the right place.` : `${L} yerini buldu.`;
    }
    if (about.again) return en ? `There is one more ${L} in the word, but not where you put it.` : `Kelimede bir ${L} daha var, ama kırmızı yandığı yerde değil.`;
    if (one) {
      const sure = leftLine(about.left, l, L, true), more = sure && ' ' + sure;
      return en ? `${about.only ? `Only ${L}` : L} is in the word. But it is not the ${nth} letter; it goes somewhere else.${more}`
        : `${about.only ? 'Sadece ' : ''}${L} kelimede var. Ama ${nth} harf değil, başka bir yerde.${more}`;
    }
    return en ? `${L} ${names.length > 1 ? 'are' : 'is'} in the word, but not where you put ${names.length > 1 ? 'them' : 'it'}.`
      : `${L} kelimede var, ama koyduğun yerde değil.`;
  }
  function missLine(about, l) {
    const m = (about && about.miss) || [];
    if (!m.length) return '';
    return l === 'en' ? `Faint letters are not in the word: ${listOf(m, l)}.` : `Soluk harfler kelimede yok: ${listOf(m, l)}.`;
  }
  // {tekrar}: a letter in its place may still come up again, unless this very
  // guess had it twice and the other one went pale.
  function twiceLine(about, l) {
    const x = about && about.once;
    if (x) return l === 'en' ? `The other ${x} is faint: there is no second ${x} in the word.` : `Öbür ${x} soluk: kelimede başka ${x} yok.`;
    return l === 'en' ? 'But the same letter can come up once more in the word.' : 'Ama aynı harf kelimede bir kez daha geçebilir.';
  }
  function fillVars(text, l, about, key) {
    text = text.replace(/\{kalan\}/g, () => String((about && (about.unseen || about.left)) || ''));
    text = text.replace(/\{ipucu\}/g, () => hintLine(about, l));
    text = text.replace(/\{adim\}/g, () => nextLines(about, l));
    text = text.replace(/\{tekrar\}/g, () => twiceLine(about, l));
    text = text.replace(/\{harf\}/g, () => guessLine(key, about, l)).replace(/\{yok\}/g, () => missLine(about, l));
    text = text.replace(/\{kelime\}\s*/g, () => { const w = wordLine(about, l); return w && w + ' '; });
    text = text.replace(/\{name\}/g, invitedBy);
    if (text.indexOf('{games}') < 0) return text;
    const names = $$(GAME_BTNS + ' .nm').map(n => n.textContent.trim()).filter(Boolean);
    const and = l === 'en' ? ' and ' : ' ve ';
    const games = names.length
      ? (names.length > 2 ? names.slice(0, -1).join(', ') + and + names[names.length - 1] : names.join(and))
      : (l === 'en' ? 'two games' : 'iki oyun');
    return text.replace(/\{games\}/g, games);
  }

  // Each sentence on its own line (i18n.js).
  function byLine(html) { return global.I18N && I18N.linesHTML ? I18N.linesHTML(html) : html; }

  function pump() {
    if (!(active || gamesOpen) || showing) return;
    // The page about an update has the screen (whats-new.js); it says when
    // it is gone.
    if (global.IstWhatsNew && IstWhatsNew.isOpen()) return;
    while (queue.length) {
      const next = queue.shift();
      // Came through a petek link: the first card says who called them
      // instead, and the plain one is not owed any more.
      if (next.key === 'petek' && invitedBy && !seen.has('invited')) {
        next.key = 'invited';
        seen.add('petek');
      }
      if (seen.has(next.key) || (next.key === 'logo' && seen.has('whole'))) continue;
      if (next.still && !safe(next.still)) continue;   // left it; not seen
      showCard(next.key, next.about);
      return;
    }
  }
  function safe(fn) { try { return !!fn(); } catch (e) { return false; } }

  // ── The one entry point project.html calls ──
  function first(key, opts) {
    if (!COPY[key]) return;
    if (seen.has(key) || showing === key) return;
    if (decided && !active) {
      if (gamesOpen && isGame(key)) newToGame(gameOf(key)).then(yes => { if (yes) enqueue(key, opts); });
      return;
    }
    enqueue(key, opts);
  }
  function enqueue(key, opts) {
    if (seen.has(key) || showing === key) return;
    if (queue.some(q => q.key === key)) return;
    queue.push({ key, still: opts && opts.still, about: opts && opts.about });
    // A card asked for at the very moment of a press would come up under
    // the frame that press is still painting; a beat later reads better.
    if (decided) setTimeout(pump, 260);
  }

  // ── What is noticed here rather than in project.html ──
  // The bar's own name.
  const onFace = (face) => !!(global.IstSheet && IstSheet.isOpen && IstSheet.isOpen('profile-overlay') &&
    $('.po-actions [data-face="' + face + '"][aria-pressed="true"]'));
  function wireNotices() {
    document.addEventListener('ist-whatsnew-closed', pump);
    document.addEventListener('click', (e) => {
      if (!active || !e.target.closest) return;
      // The reader's own name on the top bar → their profile sheet (or,
      // with a member named there, that member's; only the first is ours).
      if (e.target.closest('#ist-pc-me')) {
        setTimeout(() => {
          if (global.IstSheet && IstSheet.isOpen && IstSheet.isOpen('profile-overlay')) {
            first('profile', { still: () => onFace('account') });
          }
        }, 450);
      }
      // Inside that sheet: its other two faces, and the list of badges a
      // place under the name opens.
      const face = e.target.closest('.po-actions [data-face]');
      const slot = e.target.closest('#po-badges [data-badge-slot]');
      if (face && face.dataset.face !== 'account') first(face.dataset.face, { still: () => onFace(face.dataset.face) });
      if (slot) first('badges', { still: () => onFace('customize') && !!$('#po-badge-pick > *') });
    }, true);
    // A member pressed on the petek and named on the bar.
    document.addEventListener('ist-hive-pick', (e) => {
      if (!active) return;
      const d = e.detail;
      if (d && d.id && (!user || d.id !== String(user.id))) {
        first('member', { still: () => {
          const pc = global.IstProfileCard;
          return !pc || !pc.barMemberId || !!pc.barMemberId();
        } });
      }
    });
  }

  // ── Deciding ──
  let running = false;
  async function maybeRun(opts) {
    if (running) return false;
    running = true;
    sb = opts.sb; user = opts.user;
    let firstLaunch = false;
    try {
      if (!sb || !user) return false;
      // Admin kill switch. Missing row = on.
      const { data: setting } = await sb.from('app_settings')
        .select('value').eq('key', 'onboarding_enabled').maybeSingle();
      if (setting && setting.value === false) return false;

      let profile = null;
      let res = await sb.from('profiles')
        .select('onboarded_at, referred_by, intro_seen').eq('id', user.id).maybeSingle();
      if (res.error && res.error.code === '42703') {
        hasColumn = false;
        res = await sb.from('profiles')
          .select('onboarded_at, referred_by').eq('id', user.id).maybeSingle();
      }
      profile = res.data;
      if (!profile) return false;

      const local = readLocal();
      const server = hasColumn && Array.isArray(profile.intro_seen) ? profile.intro_seen : null;

      if (!profile.onboarded_at) {
        // A brand-new account. Mark it onboarded at once: there is no
        // "end" to reach any more, and the record of what has been seen
        // is what keeps the intros going on later launches.
        firstLaunch = true;
        active = true;
        welcomePending = true;
        const upd = {
          onboarded_at: new Date().toISOString(),
          // Never shown; admin-notification.js reads it (see CLAUDE.md).
          mascot: document.documentElement.getAttribute('data-palette') === 'earth' ? 'dog' : 'cat',
        };
        if (hasColumn) upd.intro_seen = [];
        sb.from('profiles').update(upd).eq('id', user.id).then(() => {}, () => {});
        if (profile.referred_by) {
          try {
            const { data: k } = await sb.from('profiles_public')
              .select('first_name').eq('id', profile.referred_by).maybeSingle();
            kefilName = (k && k.first_name) || '';
          } catch (e) { kefilName = ''; }
        }
      } else if (local || server) {
        active = true;
      }
      if (active) {
        (local || []).forEach(k => seen.add(k));
        (server || []).forEach(k => seen.add(k));
        writeLocal();
      } else {
        queue.length = 0;
        readGames();
      }

      try {
        const { data: rows } = await sb.from('onboarding_copy').select('key, body_tr, body_en');
        (rows || []).forEach(r => { dbCopy[r.key] = r; });
      } catch (e) { dbCopy = {}; }

      gamesOpen = !active;
      wireNotices();
      return firstLaunch;
    } catch (e) {
      console.error('intros did not start', e);
      return firstLaunch;
    } finally {
      decided = true;
      if (!active) queue.length = 0;
      else setTimeout(pump, 400);
    }
  }

  global.IstOnboarding = {
    maybeRun,
    first,
    walk,
    // project.html, when a petek link was spent on this launch.
    setInvitedBy(name) { invitedBy = String(name || '').trim(); },
    get active() { return active; },
    // The copy, for admin.html's editor to show the defaults.
    COPY,
  };
})(window);
