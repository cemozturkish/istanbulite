// ══════════════════════════════════════════════════════════════
// The weekly scoreboard — one board, one set of numbers
// ──────────────────────────────────────────────────────────────
// loadScoreboard existed four times over, in three versions, and the
// versions did not agree about what a point IS:
//
//   kahvehane + sozcel   the week from Monday 00:00 Istanbul; a win is
//                        worth 20/12/8/6/4/2 by attempts, a loss that was
//                        played is worth 1, plus first-solver bonuses and
//                        the Sözcü's own credit
//   tumcel + bulmaca     a rolling 7 days; every win is worth exactly 1,
//                        no bonuses, losses ignored
//
// So the same board, under the same title, showed a member a different
// score depending on which page they opened it from. tumcel and bulmaca
// do not even define gamePoints/firstSolverBonus/sozcuPoints, which is
// why their copy fell back to counting wins -- it looks like the version
// that predates the points model and never caught up.
//
// This is that points model, once. What stays with each page is where the
// board is put and how it arrives: Kahvehane filters by district, carries
// a title and a week-progress countdown and animates the swap; Sözcel
// writes into two lists; the other two write into one. Those are real
// differences between the pages, and folding them into an options bag
// here would be inventing an abstraction to hide them.
// ══════════════════════════════════════════════════════════════
(function (global) {
  const TOP_N = 5;
  // The first-solver bonuses. They lived as top-level consts in sozcel.html,
  // which is a global lexical binding -- so scoreboard.js could see them on
  // that page and only that page, and firstSolverBonus threw
  // "ISTANBUL_FIRST_BONUS is not defined" on the other three. A shared
  // module cannot reach back into one page for its constants.
  const ISTANBUL_FIRST_BONUS = 10;
  const NEIGHBORHOOD_FIRST_BONUS = 5;

  // ── What a day of play is worth ──
  // ── What a win is worth, per game ──
  // All four games are added up on ONE weekly board, so no game may be
  // worth more than another just for being the easier one. The ladders are
  // set so that an ORDINARY win pays about the same everywhere, and only a
  // really good one pays more:
  //
  //   Sözcel  guesses 1..6     20 17 14 11  8  5   (a usual solve is 3-4)
  //   Çengel  checks  1..6     20 17 14 11  8  5
  //   Güncel  wrong picks 0..3 14 10  7  4  1     (4 picks out of 9; 4 wrong is 1)
  //   Tümcel  mistakes 0..3    14 10  7  4         (4 lives, 4 groups)
  //
  // A clean Güncel/Tümcel board is worth what a three-guess Sözcel is: with
  // four lives and a board in plain sight, a clean board is the usual
  // result, where a one- or two-guess word is luck on top of skill. A game
  // played and lost is 1 everywhere. The first-solver bonuses (+10 İstanbul,
  // +5 the district) are the same in every game.
  const LADDER_LONG  = [20, 17, 14, 11, 8, 5];   // by tries, 1..6+
  const LADDER_LIVES = [14, 10, 7, 4];           // by mistakes, 0..3

  // Sözcel's own ladder (and Çengel's): attempts = guesses / checks.
  function gamePoints(attempts, won) {
    if (won) return LADDER_LONG[Math.min(Math.max(attempts, 1), 6) - 1];
    return attempts >= 1 ? 1 : 0;
  }

  // What one finished row is worth, per game. The games do not store the
  // same thing in `attempts`: Sözcel counts guesses (1..6), Çengel counts
  // checks, Güncel stores mistakes + 1 (a loss is 5) -- smaller is better
  // for all three. Tümcel stores 4 − mistakes, so there LARGER is better:
  // a clean board is 4 and is worth 20, each mistake costs 5. Running a
  // Tümcel row through the Sözcel ladder gave a clean board 6 points and
  // a three-mistake board 20.
  function pointsFor(game, attempts, won) {
    // Güncel stores 1 + its wrong picks on EVERY finished board, and
    // `won` there means all four right: since it became a deck of four
    // blind picks (guncel.html), three right out of four is not won but
    // is worth 10, not the 1 a lost game is. So a Güncel row is scored by
    // its attempts alone -- 1..4 down the ladder, 5 (none right) is 1 --
    // which is also exactly what every row the lives game wrote scores:
    // its wins were 1..4 and its losses 5.
    if (game === 'guncel') {
      if (!(attempts >= 1)) return 0;
      return attempts <= 4 ? LADDER_LIVES[attempts - 1] : 1;
    }
    // İkilem: 10 × polls answered + polls answered with the majority, three
    // points each (db/ikilem.sql writes the row, never the page).
    if (game === 'ikilem') return 3 * ((Number(attempts) || 0) % 10);
    if (!won) return attempts >= 1 ? 1 : 0;
    // Tümcel stores 4 − mistakes.
    if (game === 'tumcel') return LADDER_LIVES[Math.min(Math.max(4 - attempts, 0), 3)];
    return gamePoints(attempts, won);
  }

  // Every game the week's board adds up. One board, not one per game: a
  // member who played Güncel on Monday and Sözcel on Tuesday has one week.
  const ALL_GAMES = ['sozcel', 'tumcel', 'bulmaca', 'guncel', 'ikilem'];

  function firstSolverBonus(tier) {
    return tier === 'istanbul' ? ISTANBUL_FIRST_BONUS : tier === 'neighborhood' ? NEIGHBORHOOD_FIRST_BONUS : 0;
  }

  function sozcuPoints(attempts, won) {
    if (!won) return 0;
    const pts = [5, 1, 2, 3, 2, 1];
    return pts[attempts - 1] ?? 0;
  }

  // Monday 00:00 of the current Istanbul week. Deliberately not a rolling
  // seven days: "Haftanın Skor Tahtası" is a week that everybody starts
  // together and that ends for everybody at once, which a window that
  // slides with each reader is not.
  function weekCutoff() {
    const now = global.IstDate.now();
    const dow = now.getDay();                       // 0 = Sunday
    const daysFromMonday = dow === 0 ? 6 : dow - 1;
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysFromMonday);
  }

  function isoOf(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Fetch every page by a unique key, even when the API caps responses
  // below our requested size. A short page is not proof of exhaustion.
  async function readPages(query, key) {
    key = key || 'id';
    const rows = [];
    let cursor = null;
    for (;;) {
      let page = query().order(key, { ascending: true }).limit(250);
      if (cursor !== null) page = page.gt(key, cursor);
      const { data, error } = await page;
      if (error) throw error;
      if (!data || data.length === 0) return rows;
      const next = data[data.length - 1][key];
      if (next == null || (cursor !== null && next <= cursor)) {
        throw new Error('Scoreboard pagination did not advance');
      }
      rows.push(...data);
      cursor = next;
    }
  }

  // Explicit dates avoid lexical comparisons on historical Y-M-D text.
  // Include both spellings for older/imported rows, but never future days.
  function weekDates(cutoff) {
    const today = global.IstDate.now();
    const dates = [];
    for (const d = new Date(cutoff); d <= today; d.setDate(d.getDate() + 1)) {
      dates.push(isoOf(d));
    }
    return dates;
  }

  // ── The ranked board, as data ──
  // Returns { rows, error }. rows is at most TOP_N of
  // { uid, score, neighborhood, name }, already sorted. An empty week is
  // an empty array, not an error -- the two mean different things to the
  // reader and each page words them itself.
  async function weekly(sb, opts) {
    opts = opts || {};
    const neighborhoodFilter = opts.neighborhoodFilter || null;
    // `game` narrows the board to one game; left out, it is THE board:
    // every game's week, each scored by its own rule, added up per member.
    const t = await totals(sb, weekDates(weekCutoff()), { game: opts.game, neighborhoodFilter });
    if (t.error) return { rows: null, error: t.error };
    const scores = t.scores;
    if (scores.size === 0) return { rows: [], error: null };
    return named(sb, scores);
  }

  // Every game's points over the given days, added up per member:
  // uid -> { score, neighborhood, lastDate }. The same sum the board makes.
  async function totals(sb, dates, opts) {
    opts = opts || {};
    const games = opts.game ? [opts.game] : ALL_GAMES;
    const scores = new Map();
    for (const game of games) {
      const r = await gameScores(sb, game, opts.neighborhoodFilter || null, dates);
      if (r.error) return { scores: null, error: r.error };
      r.scores.forEach((v, uid) => {
        const prev = scores.get(uid);
        if (!prev) { scores.set(uid, { ...v }); return; }
        prev.score += v.score;
        if (v.neighborhood && (!prev.lastDate || (v.lastDate && v.lastDate >= prev.lastDate))) {
          prev.neighborhood = v.neighborhood;
          prev.lastDate = v.lastDate;
        }
      });
    }
    return { scores, error: null };
  }

  // ── Not a player of the week ──
  // The admin's points COUNT: on the app's board, on their profile and in
  // their district's total (Bakırköy keeps what they scored). What they
  // are kept off is the list of PEOPLE the house holds up -- the "Haftanın
  // oyuncusu" lines of the Instagram post and the week notice -- because
  // the house naming itself the week's best player is the house competing
  // with its own members. Resolved once per session by email
  // (profiles.email is readable to members); a failed lookup returns an
  // empty set, so nobody is hidden rather than the list breaking.
  const OFF_PLAYERS_EMAILS = ['cemwozturk@gmail.com'];
  let _offPlayers = null;
  function offPlayers(sb) {
    if (!_offPlayers) {
      _offPlayers = sb.from('profiles').select('id').in('email', OFF_PLAYERS_EMAILS)
        .then(({ data, error }) => {
          if (error) { _offPlayers = null; return new Set(); }
          return new Set((data || []).map(p => p.id));
        }, () => { _offPlayers = null; return new Set(); });
    }
    return _offPlayers;
  }

  // One game's week: uid -> { score, neighborhood, lastDate }.
  // `dates` are padded ISO days (a page that shows a past week, like the
  // Instagram post, hands its own).
  async function gameScores(sb, game, neighborhoodFilter, dates) {
    const keys = [...new Set(dates.flatMap(d => [d, d.split('-').map(Number).join('-')]))];
    let results, sozcuRows = [];
    try {
      results = await readPages(() => sb
        .from('game_results')
        .select('id, user_id, neighborhood, date, won, attempts, created_at')
        .eq('game', game)
        .in('date', keys)
        .gte('attempts', 1));
      if (results.length && !neighborhoodFilter && game === 'sozcel') {
        sozcuRows = await readPages(() => sb
          .from('sozcel_used_answers')
          .select('used_on, sozcul_id')
          .in('used_on', dates), 'used_on');
      }
    } catch (e) {
      return { scores: null, error: e };
    }
    return { scores: scoreRows(game, results, neighborhoodFilter, sozcuRows), error: null };
  }

  // One game's rows, already fetched, scored: uid -> { score, neighborhood,
  // lastDate }. Pure, so a page that holds many weeks of rows at once
  // (history below) scores each week by exactly the rule the board uses.
  // sozcuRows is that game's sozcel_used_answers over the same days (empty
  // for any other game, or for a district-filtered view).
  function scoreRows(game, results, neighborhoodFilter, sozcuRows) {
    const parseYMD = global.IstDate.parseYMD;
    if (!results || results.length === 0) return new Map();
    // A padded and unpadded date represent the same player/day.
    const weeklyAll = results.map(r => ({ ...r, date: isoOf(parseYMD(r.date)) }));

    // Find the first winner per date, both Istanbul-wide and per-district
    // (earliest created_at among won=true rows). Always computed from the
    // full weekly set -- not the neighborhood-filtered one below -- since
    // "Istanbul's first solver" must be judged against every district, not
    // just the one being viewed. Istanbul's first solver is necessarily also
    // their district's first solver, so the district bonus only ever applies
    // to someone who isn't the Istanbul winner.
    const istanbulFirstByDate = new Map();
    const districtFirstByDate = new Map(); // date -> Map(neighborhood -> { user_id, created_at })
    weeklyAll.filter(r => r.won).forEach(r => {
      const existing = istanbulFirstByDate.get(r.date);
      if (!existing || r.created_at < existing.created_at) {
        istanbulFirstByDate.set(r.date, { user_id: r.user_id, created_at: r.created_at });
      }
      if (r.neighborhood) {
        if (!districtFirstByDate.has(r.date)) districtFirstByDate.set(r.date, new Map());
        const nbMap = districtFirstByDate.get(r.date);
        const nbExisting = nbMap.get(r.neighborhood);
        if (!nbExisting || r.created_at < nbExisting.created_at) {
          nbMap.set(r.neighborhood, { user_id: r.user_id, created_at: r.created_at });
        }
      }
    });
    function firstTierFor(r) {
      if (istanbulFirstByDate.get(r.date)?.user_id === r.user_id) return 'istanbul';
      const nbMap = districtFirstByDate.get(r.date);
      if (r.neighborhood && nbMap?.get(r.neighborhood)?.user_id === r.user_id) return 'neighborhood';
      return null;
    }

    const inScope = neighborhoodFilter
      ? weeklyAll.filter(r => r.neighborhood === neighborhoodFilter)
      : weeklyAll;
    if (inScope.length === 0) return new Map();

    // Deduplicate per (user, date): keep the best (highest-scoring) result per day.
    const byUserDate = new Map();
    inScope.forEach(r => {
      if (!r.user_id) return;
      const key = r.user_id + '|' + r.date;
      const pts = pointsFor(game, r.attempts, r.won) + firstSolverBonus(firstTierFor(r));
      const existing = byUserDate.get(key);
      if (!existing || pts > existing.pts) {
        byUserDate.set(key, { user_id: r.user_id, neighborhood: r.neighborhood, date: r.date, pts });
      }
    });

    const scores = new Map();
    byUserDate.forEach(entry => {
      const prev = scores.get(entry.user_id) || { score: 0, neighborhood: null, lastDate: null };
      prev.score += entry.pts;
      const d = parseYMD(entry.date);
      if (entry.neighborhood && (!prev.lastDate || (d && d >= prev.lastDate))) {
        prev.neighborhood = entry.neighborhood;
        prev.lastDate = d;
      }
      scores.set(entry.user_id, prev);
    });

    // Sözcü bonus: credit each day's word-setter with the points every
    // solver earned off their word (sozcuPoints), so picking a word people
    // enjoy pays off on the same weekly board as playing does. Skipped for
    // the per-neighborhood filtered view -- that list is about who solved
    // the puzzle from that neighborhood, not who set the word.
    if (!neighborhoodFilter && game === 'sozcel' && sozcuRows && sozcuRows.length) {
      const sozcuByDay = new Map();
      sozcuRows.forEach(r => {
        const d = parseYMD(r.used_on);
        if (d && r.sozcul_id) sozcuByDay.set(d.getTime(), r.sozcul_id);
      });
      if (sozcuByDay.size > 0) {
        const creditedPlayerDay = new Map();
        inScope.forEach(r => {
          if (!r.user_id || !r.won) return;
          const d = parseYMD(r.date);
          if (!d) return;
          const sozcuId = sozcuByDay.get(d.getTime());
          if (!sozcuId || sozcuId === r.user_id) return;
          const dedupKey = r.user_id + '|' + d.getTime();
          const existing = creditedPlayerDay.get(dedupKey);
          if (!existing || r.attempts < existing.attempts) {
            creditedPlayerDay.set(dedupKey, { sozcuId, attempts: r.attempts });
          }
        });
        creditedPlayerDay.forEach(({ sozcuId, attempts }) => {
          const bonus = sozcuPoints(attempts, true);
          const prev = scores.get(sozcuId) || { score: 0, neighborhood: null, lastDate: null };
          prev.score += bonus;
          scores.set(sozcuId, prev);
        });
      }
    }
    return scores;
  }

  // Monday of the Istanbul week a padded ISO day belongs to, as ISO.
  function weekOf(iso) {
    const d = global.IstDate.parseYMD(iso);
    if (!d) return null;
    const dow = d.getDay();
    return isoOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (dow === 0 ? 6 : dow - 1)));
  }

  // ── Every week there has ever been ──
  // What a profile prints: a member's points over all time, and how many
  // weeks they finished first on the city's board. Each week is scored
  // separately by scoreRows -- the same rule, the same bonuses, the same
  // Sözcü credit the weekly board gives -- and only then added up, because
  // a first-solver bonus is a fact about one day's field and a week's
  // winner is a fact about one week's board.
  //
  // Returns { totals: Map(uid -> points), wins: Map(uid -> weeks won),
  // error }. A week counts as won only once it is OVER (before this
  // Monday); this week's leader has not won anything yet. A tie at the top
  // is a shared first: both members won that week.
  //
  // It reads the whole game_results table, so it is asked once and kept
  // for a few minutes: every profile opened in that time reads the same
  // answer.
  const HISTORY_TTL = 5 * 60 * 1000;
  // The record starts with the board's public life: the first week whose
  // scoreboard went out on Instagram. Nothing played before this Monday
  // counts toward a total or a win. It is a Monday on purpose -- a start
  // mid-week would make that first week a stub somebody could "win" with
  // a single day.
  const HISTORY_START = '2026-11-16';
  const PLACES = 5;                       // how far down the city a place is kept
  let _history = null, _historyAt = 0;
  function history(sb) {
    if (_history && Date.now() - _historyAt < HISTORY_TTL) return _history;
    _historyAt = Date.now();
    _history = loadHistory(sb).then(r => {
      if (r.error) { _history = null; }
      return r;
    });
    return _history;
  }

  async function loadHistory(sb) {
    const today = isoOf(global.IstDate.now());
    const thisWeek = isoOf(weekCutoff());
    const thisMonth = today.slice(0, 7);
    const weeks = new Map();              // week -> Map(uid -> { score, by: { game: score }, nb, last })
    const months = new Map();             // 'YYYY-MM' -> the same
    try {
      for (const game of ALL_GAMES) {
        const results = await readPages(() => sb
          .from('game_results')
          .select('id, user_id, neighborhood, date, won, attempts, created_at')
          .eq('game', game)
          .gte('attempts', 1));
        const sozcuRows = game === 'sozcel' && results.length
          ? await readPages(() => sb.from('sozcel_used_answers').select('used_on, sozcul_id'), 'used_on')
          : [];
        // Bucket by week. A row dated in the future is not a day of play.
        const played = results.map(r => ({ r, d: global.IstDate.parseYMD(r.date) }))
          .filter(x => x.d).map(x => ({ r: x.r, iso: isoOf(x.d) }))
          .filter(x => x.iso <= today && x.iso >= HISTORY_START);
        // The same rows cut by week and by month: `keyOf` names the period
        // a day falls in, `into` takes each period's scores.
        const cut = (keyOf, into) => {
          const rowsBy = new Map(), sozcuBy = new Map();
          const put = (m, k, r) => { if (!m.has(k)) m.set(k, []); m.get(k).push(r); };
          played.forEach(x => { const k = keyOf(x.iso); if (k) put(rowsBy, k, x.r); });
          sozcuRows.forEach(r => { const k = keyOf(r.used_on); if (k) put(sozcuBy, k, r); });
          rowsBy.forEach((rows, k) => {
            const scores = scoreRows(game, rows, null, sozcuBy.get(k) || []);
            if (!into.has(k)) into.set(k, new Map());
            const at = into.get(k);
            scores.forEach((v, uid) => {
              const was = at.get(uid) || { score: 0, by: {}, nb: null, last: null };
              was.score += v.score;
              was.by[game] = v.score;
              // The district they last played from in the period, as the board has it.
              if (v.neighborhood && (!was.last || (v.lastDate && v.lastDate >= was.last))) {
                was.nb = v.neighborhood; was.last = v.lastDate;
              }
              at.set(uid, was);
            });
          });
        };
        cut(iso => { const w = weekOf(iso); return w && w >= HISTORY_START ? w : null; }, weeks);
        // A month the record starts part way through is not a month
        // anybody can have won.
        cut(iso => { const m = String(iso || '').slice(0, 7); return m + '-01' >= HISTORY_START ? m : null; }, months);
      }
    } catch (e) {
      return { totals: null, weekPlaces: null, monthPlaces: null, gameWins: null, error: e };
    }
    const totals = new Map();
    weeks.forEach(wk => wk.forEach((v, uid) => totals.set(uid, (totals.get(uid) || 0) + v.score)));
    // uid -> where they finished in each finished period, newest first:
    // { key, place } for the city's first PLACES, and { key, place: 1, nb }
    // for somebody below those who came first in their own district. Ties
    // share a place.
    const places = (periods, now) => {
      const out = new Map();
      [...periods.keys()].sort().reverse().forEach(k => {
        if (k >= now) return;
        const all = [...periods.get(k)].filter(([, v]) => v.score > 0);
        all.forEach(([uid, v]) => {
          const above = all.filter(([, o]) => o.score > v.score);
          let at = null;
          if (above.length < PLACES) at = { key: k, place: above.length + 1 };
          else if (v.nb && !above.some(([, o]) => o.nb === v.nb)) at = { key: k, place: 1, nb: v.nb };
          if (!at) return;
          if (!out.has(uid)) out.set(uid, []);
          out.get(uid).push(at);
        });
      });
      return out;
    };
    // uid -> { game: finished weeks they were that game's best player }, as
    // the week notice names them: the admin is left out of the field, so
    // whoever the notice called the best is who counts. Ties share it.
    const off = await offPlayers(sb);
    const gameWins = new Map();
    weeks.forEach((wk, k) => {
      if (k >= thisWeek) return;
      ALL_GAMES.forEach(game => {
        const field = [...wk].filter(([uid, v]) => v.by[game] > 0 && !off.has(uid));
        const top = Math.max(...field.map(([, v]) => v.by[game]));
        field.filter(([, v]) => v.by[game] === top).forEach(([uid]) => {
          const won = gameWins.get(uid) || {};
          won[game] = (won[game] || 0) + 1;
          gameWins.set(uid, won);
        });
      });
    });
    return { totals, gameWins, weekPlaces: places(weeks, thisWeek), monthPlaces: places(months, thisMonth), error: null };
  }

  // One member's line of the history: { points, weeksWon, gameWeeksWon, weeks, months }
  // or null. `weeks` and `months` are their places (above), a week's key
  // its Monday and a month's 'YYYY-MM'; `weeksWon` counts the weeks they
  // came first in İstanbul, `gameWeeksWon` ({ guncel: 3 }) the weeks they were a
  // game's best player.
  async function memberRecord(sb, uid) {
    const h = await history(sb);
    if (h.error) return null;
    const weeks = h.weekPlaces.get(uid) || [];
    return { points: h.totals.get(uid) || 0, weeksWon: weeks.filter(w => w.place === 1 && !w.nb).length,
             gameWeeksWon: h.gameWins.get(uid) || {}, weeks, months: h.monthPlaces.get(uid) || [] };
  }

  // Names the members on the board and cuts it to the top.
  async function named(sb, scores) {
    // Resolve display names from the profiles table.
    const userIds = Array.from(scores.keys());
    const nameMap = new Map();
    const nbFallbackMap = new Map();
    try {
      for (let offset = 0; offset < userIds.length; offset += 100) {
        const batch = userIds.slice(offset, offset + 100);
        const profs = await readPages(() => sb
          .from('profiles')
          .select('id, first_name, neighborhood')
          .in('id', batch));
        (profs || []).forEach(p => {
          if (p.first_name) nameMap.set(p.id, p.first_name.toLocaleUpperCase('tr-TR'));
          if (p.neighborhood) nbFallbackMap.set(p.id, p.neighborhood);
        });
      }
    } catch (e) { return { rows: null, error: e }; }

    const rows = Array.from(scores.entries())
      .map(([uid, v]) => ({
        uid,
        score: v.score,
        neighborhood: v.neighborhood || nbFallbackMap.get(uid) || null,
        name: nameMap.get(uid) || 'Anonim'
      }))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'tr'))
      .slice(0, TOP_N);

    return { rows, error: null };
  }

  // ── The board, as markup ──
  // districtNames is each page's own neighborhoodNames map. Pass
  // withDistrict: false for a view that is already about one district,
  // where naming it on every row is noise.
  function rowsHTML(rows, opts) {
    opts = opts || {};
    const names = opts.districtNames || {};
    const withDistrict = opts.withDistrict !== false;
    const I18N = global.I18N;
    const esc = I18N.escapeHtml;
    return (rows || []).map((p, i) => {
      let label = esc(p.name);
      if (withDistrict) {
        const nb = (names[p.neighborhood] || p.neighborhood || '').toLocaleUpperCase('tr-TR');
        if (nb) {
          label = I18N.isEnglish()
            ? `${esc(p.name)} FROM ${nb}`
            : `${nb}${I18N.ablative(nb).toLocaleUpperCase('tr-TR')} ${esc(p.name)}`;
        }
      }
      return `<li class="scoreboard-item r${i + 1} author-link" data-user-id="${esc(p.uid)}">` +
        `<span class="scoreboard-rank">${i + 1}.</span>` +
        `<span class="scoreboard-player">` +
          `<span class="scoreboard-name">${label}</span>` +
        `</span>` +
        `<span class="scoreboard-score">${p.score}</span>` +
      `</li>`;
    }).join('');
  }

  global.IstScoreboard = { offPlayers, weekly, rowsHTML, weekCutoff, gamePoints, pointsFor, totals, history, memberRecord, ALL_GAMES, firstSolverBonus, sozcuPoints,
                           TOP_N, ISTANBUL_FIRST_BONUS, NEIGHBORHOOD_FIRST_BONUS, HISTORY_START };
})(window);

