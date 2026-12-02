// The petek invite link — IstInvite.
//
// A free "+" on your own hexagon is a seat, and its code (hive_offer_slot,
// db/hive_slot_codes_v5.sql) is sent as a LINK rather than read out:
//
//   https://istanbulite.net/p/?K7M2QX
//
// The code is the seat's and stands until somebody takes the seat: the
// same link can go to anyone, anywhere, and the first to open it lands
// there (db/hive_invite_links_v2_standing.sql). Whoever opens it:
//   - with the app installed: the link is a universal link
//     (.well-known/apple-app-site-association), the app opens, this module
//     reads the URL it was opened with (@capacitor/app) and keeps the code;
//   - without it: p/index.html says who is calling and offers the App
//     Store, or the app through its own scheme (istanbulite://p?CODE);
//   - on the web: p/index.html keeps the code in this origin's storage and
//     goes on to index.html.
// Wherever the code is kept, project.html spends it once somebody is
// signed in (IstInvite.pending → hive_claim_slot), and index.html sends it
// with a sign-up so the link's sender becomes the new member's kefil
// (petek_code, db/hive_invite_links.sql).
//
// Loaded by index.html, project.html and p/index.html. Never by a page
// that is not a door into the app.

(function (global) {
  const KEY = 'ist_petek_invite';
  const KEEP_MS = 24 * 60 * 60 * 1000;   // a kept code is forgotten after a day
  const CODE = /^[A-HJ-NP-Z2-9]{6}$/;
  const BASE = 'https://istanbulite.net/p/?';

  function link(code) { return BASE + code; }

  // The code out of any URL that carries one: /p/?CODE, /p?CODE,
  // istanbulite://p?CODE, istanbulite://p/CODE, or ?p=CODE on any page.
  function parse(href) {
    let u;
    try { u = new URL(href); } catch (e) { return null; }
    const q = u.search.replace(/^\?/, '');
    const named = /(?:^|&)p=([^&]+)/i.exec(q);
    if (named) return norm(decodeURIComponent(named[1]));
    const where = (u.host + u.pathname).replace(/\/+$/, '').toLowerCase();
    if (!/(^|\/)p$/.test(where) && !/(^|\/)p\/[a-z0-9]{6}$/i.test(where)) return null;
    const bare = /(?:^|&)([^&=]+)(?=&|$)/.exec(q);
    if (bare) return norm(decodeURIComponent(bare[1]));
    const tail = /\/p\/([a-z0-9]{6})$/i.exec(where);
    return tail ? norm(tail[1]) : null;
  }
  function norm(s) {
    const c = String(s || '').trim().toUpperCase();
    return CODE.test(c) ? c : null;
  }

  // A code once spent (or refused) is never picked up again: the app's
  // launch URL stays the same for the whole life of the process, so every
  // page load after the claim would otherwise find it and try again.
  const DONE = 'ist_petek_invite_done';
  function doneList() {
    try { const a = JSON.parse(localStorage.getItem(DONE) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function remember(code) {
    code = norm(code);
    if (!code || doneList().indexOf(code) >= 0) return null;
    try { localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() })); } catch (e) { /* ignore */ }
    try { global.dispatchEvent(new CustomEvent('ist-invite', { detail: { code } })); } catch (e) { /* ignore */ }
    return code;
  }
  function pending() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!v || !norm(v.code)) return null;
      if (Date.now() - (v.at || 0) > KEEP_MS) { localStorage.removeItem(KEY); return null; }
      return v.code;
    } catch (e) { return null; }
  }
  function clear() {
    const code = pending();
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    if (code) {
      try { localStorage.setItem(DONE, JSON.stringify(doneList().concat(code).slice(-20))); } catch (e) { /* ignore */ }
    }
  }

  // Who is calling, and whether the link still works. Works without a
  // session (hive_offer_info is granted to anon). null on any failure --
  // a database without the migration included.
  async function info(sb, code) {
    try {
      const { data, error } = await sb.rpc('hive_offer_info', { p_code: code });
      if (error) return null;
      const row = Array.isArray(data) ? data[0] : data;
      return row || null;
    } catch (e) { return null; }
  }

  // ── Turkish suffixes on a name or a district ──
  // Ablative: "Cem" -> "Cem'den", "Kadıköy" -> "Kadıköy'den",
  // "Burak" -> "Burak'tan" (project.html's trFrom, the same rule).
  function from(word) {
    const w = String(word || '');
    const lower = w.toLocaleLowerCase('tr-TR');
    const vowels = lower.match(/[aeıioöuü]/g);
    const last = vowels ? vowels[vowels.length - 1] : 'e';
    const back = 'aıou'.includes(last);
    const hard = /[fstkçşhp]$/.test(lower);
    return w + "'" + (hard ? 't' : 'd') + (back ? 'an' : 'en');
  }

  function isEnglish() {
    return !!(global.I18N && I18N.isEnglish && I18N.isEnglish());
  }

  // ── Sending it ──
  // The share sheet, with the message ready. In the app through
  // @capacitor/share (no gesture needed after the mint's round trip);
  // on the web through navigator.share, which Safari refuses once the
  // press that asked for it is a network round trip old -- the caller
  // then offers a second press. Answers 'shared' | 'cancelled' |
  // 'copied' | 'gesture' | 'failed'.
  function message(name) {
    const n = String(name || '').trim();
    // No time limit and no "one person" in it: the seat's link stands until
    // somebody takes the seat (db/hive_invite_links_v2_standing.sql).
    if (isEnglish()) return n ? n + ' is calling you to their petek!' : 'You are called to a petek!';
    return n ? n + ' seni peteğine çağırıyor!' : 'Bir peteğe çağrıldın!';
  }
  async function share(code, name) {
    const url = link(code);
    const text = message(name);
    const C = global.Capacitor;
    const native = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Share;
    if (native) {
      try {
        await C.Plugins.Share.share({ text, url, dialogTitle: 'İstanbulite' });
        return 'shared';
      } catch (e) {
        if (/cancel/i.test(String(e && (e.message || e)))) return 'cancelled';
      }
    }
    if (navigator.share) {
      try { await navigator.share({ text, url }); return 'shared'; }
      catch (e) {
        if (e && e.name === 'AbortError') return 'cancelled';
        if (e && e.name === 'NotAllowedError') return 'gesture';
      }
    }
    try { await navigator.clipboard.writeText(text + ' ' + url); return 'copied'; }
    catch (e) { return 'failed'; }
  }

  // ── Being opened by a link ──
  // On the web the page's own address; in the app the URL it was launched
  // with and every URL it is handed while running.
  remember(parse(location.href));
  const C = global.Capacitor;
  const App = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.App;
  if (App) {
    try {
      App.getLaunchUrl().then(r => { if (r && r.url) remember(parse(r.url)); }, () => {});
      App.addListener('appUrlOpen', (e) => { if (e && e.url) remember(parse(e.url)); });
    } catch (e) { /* the plugin is not in this build */ }
  }

  global.IstInvite = { link, parse, remember, pending, clear, info, share, from };
})(window);
