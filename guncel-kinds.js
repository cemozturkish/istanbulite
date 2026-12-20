// =====================================================================
// guncel-kinds.js — the kinds of Güncel board (IstGuncel).
//
// A board is one of five templates, and the template is the whole of
// what decides which cards are answers, what the board asks and what a
// card says when it is pressed:
//
//   dun        Hangileri dün oldu?            the day before (or the day itself)
//   haftasonu  Hangileri hafta sonu oldu?     the Saturday and Sunday before
//   hafta      Hangileri geçen hafta oldu?    the Monday–Sunday week before
//   ay         Hangileri Kasım'da oldu?       the calendar month before
//   yil        Hangileri 2026'da oldu?        the calendar year before
//   tema       (the admin's own question)     a THEMED board: one subject,
//              and each card says itself whether it is an answer
//              (card.real), not by a date (db/guncel_puzzles_v5_tema.sql)
//
// Stored as guncel_puzzles.kind (db/guncel_puzzles_v4_kind.sql). A row
// without one is read the old way: its answer_from (v3) as the start of
// the window, or the day before.
//
// One file, because guncel.html (the game), admin.html (the editor's
// tags and count) and instagram.html (the post) must agree to the card.
// Dates are 'YYYY-MM-DD' strings; every count is taken in UTC between
// calendar dates, so no time zone can move them.
// =====================================================================
(function () {
  'use strict';

  const KINDS = ['dun', 'haftasonu', 'hafta', 'ay', 'yil', 'tema'];
  const LABELS = {
    dun: 'Dün ne oldu?',
    haftasonu: 'Hafta sonu ne oldu? (pazartesi)',
    hafta: 'Geçen hafta ne oldu?',
    ay: 'Geçen ay ne oldu? (ay başı)',
    yil: 'Geçen yıl ne oldu? (yıl başı)',
    tema: 'Temalı: gerçek mi, değil mi?',
  };

  const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // The Turkish suffixes follow how the word is SAID, so they are looked up.
  const MONTH_LOC = ['ta', 'ta', 'ta', 'da', 'ta', 'da', 'da', 'ta', 'de', 'de', 'da', 'ta'];   // Kasım'da
  const MONTH_GEN = ['ın', 'ın', 'ın', 'ın', 'ın', 'ın', 'un', 'un', 'ün', 'in', 'ın', 'ın'];  // Kasım'ın
  const WEEK_TR = ['birinci', 'ikinci', 'üçüncü', 'dördüncü'];
  const WEEK_EN = ['first', 'second', 'third', 'fourth'];

  function parts(s) { const [y, m, d] = String(s).split('-').map(Number); return { y, m, d }; }
  function dayNum(s) { const p = parts(s); return Math.round(Date.UTC(p.y, p.m - 1, p.d) / 86400000); }
  function iso(n) { return new Date(n * 86400000).toISOString().slice(0, 10); }
  // 0 = Monday … 6 = Sunday
  function dowMon(s) { return (new Date(dayNum(s) * 86400000).getUTCDay() + 6) % 7; }

  // "2026'da", "2027'de", "2025'te": the suffix of the last word said.
  function yearLoc(y) {
    const u = y % 10, t = Math.floor(y / 10) % 10, h = Math.floor(y / 100) % 10;
    const U = { 1: 'de', 2: 'de', 3: 'te', 4: 'te', 5: 'te', 6: 'da', 7: 'de', 8: 'de', 9: 'da' };
    const T = { 1: 'da', 2: 'de', 3: 'da', 4: 'ta', 5: 'de', 6: 'ta', 7: 'te', 8: 'de', 9: 'da' };
    return y + "'" + (u ? U[u] : t ? T[t] : h ? 'de' : 'de');
  }
  function monthLoc(m) { return MONTHS_TR[m - 1] + "'" + MONTH_LOC[m - 1]; }

  // Which kind a row is: its own, or the old way of reading it.
  function kindOf(row) {
    if (row && KINDS.includes(row.kind)) return row.kind;
    return null;
  }

  // The window of answer dates for a kind on a board's day, as ISO [from, to].
  function windowFor(kind, board) {
    const D = dayNum(board), p = parts(board);
    if (kind === 'haftasonu') { const sun = D - dowMon(board) - 1; return [iso(sun - 1), iso(sun)]; }
    if (kind === 'hafta') { const mon = D - dowMon(board); return [iso(mon - 7), iso(mon - 1)]; }
    if (kind === 'ay') {
      const y = p.m === 1 ? p.y - 1 : p.y, m = p.m === 1 ? 12 : p.m - 1;
      const last = Math.round(Date.UTC(y, m, 0) / 86400000);
      return [iso(Math.round(Date.UTC(y, m - 1, 1) / 86400000)), iso(last)];
    }
    if (kind === 'yil') return [(p.y - 1) + '-01-01', (p.y - 1) + '-12-31'];
    return [iso(D - 1), board];   // dun
  }

  // The window of any row, kind or not (old rows: answer_from → the day).
  function rowWindow(row) {
    const k = kindOf(row);
    if (k) return windowFor(k, row.puzzle_date);
    const D = row.puzzle_date;
    const from = row.answer_from && row.answer_from <= D ? row.answer_from : iso(dayNum(D) - 1);
    return [from, D];
  }

  function isAnswer(row, date) {
    if (!date || kindOf(row) === 'tema') return false;
    const [a, b] = rowWindow(row);
    return date >= a && date <= b;
  }

  // ── TEMA ──
  // A themed board's card is an answer when it says so (card.real); every
  // other kind reads the card's date. The one test the game, the editor
  // and the Instagram post all ask.
  function cardIsAnswer(row, card) {
    if (!card) return false;
    if (kindOf(row) === 'tema') return card.real === true;
    return isAnswer(row, card.date);
  }
  // The two stamps of a themed board: the admin's own, or Gerçek/Uydurma.
  function temaWords(row, en) {
    const r = row || {};
    const pick = (tr, eng, dTr, dEn) => ((en ? r[eng] : r[tr]) || '').trim() || (en ? dEn : dTr);
    return {
      yes: pick('yes_tr', 'yes_en', 'Gerçek', 'Real'),
      no: pick('no_tr', 'no_en', 'Uydurma', 'Made up'),
    };
  }
  // The context line (topic) and the question of a themed board.
  function temaTopic(row, en) { return ((en && row && row.topic_en) || (row && row.topic_tr) || '').trim(); }
  function temaQuestion(row, en) { return ((en && row && row.question_en) || (row && row.question_tr) || '').trim(); }

  // The question a kind asks. Null for 'dun': the game words that one
  // itself (dün / bugün / dün ya da bugün, from the cards).
  function question(kind, board, en) {
    const p = parts(board);
    if (kind === 'haftasonu') return en ? 'Which of these happened over the weekend?' : 'Hangileri hafta sonu oldu?';
    if (kind === 'hafta') return en ? 'Which of these happened last week?' : 'Hangileri geçen hafta oldu?';
    if (kind === 'ay') {
      const m = p.m === 1 ? 12 : p.m - 1;
      return en ? 'Which of these happened in ' + MONTHS_EN[m - 1] + '?' : 'Hangileri ' + monthLoc(m) + ' oldu?';
    }
    if (kind === 'yil') return en ? 'Which of these happened in ' + (p.y - 1) + '?' : 'Hangileri ' + yearLoc(p.y - 1) + ' oldu?';
    return null;
  }

  // What a card says about itself on a board of this kind, where the kind
  // has something better than the plain "2 ay önce" to say. Returns
  // { stamp, phrase } (stamp printed on the card, phrase in "Bu … oldu."),
  // or null to fall back to the game's own relative words.
  //   ay,  answer: "Kasım'ın dördüncü haftası"   wrong: "Ekim'de"
  //   yil, answer: "Kasım'da"                    wrong: "2025'te"
  function cardWords(kind, board, date, answer, en) {
    const c = parts(date), b = parts(board);
    if (kind === 'ay') {
      if (answer) {
        const w = Math.ceil(c.d / 7);   // 1–7, 8–14, 15–21, 22–28, then the month's last days
        if (w > 4) return en
          ? { stamp: 'End of ' + MONTHS_EN[c.m - 1], phrase: 'at the end of ' + MONTHS_EN[c.m - 1] }
          : { stamp: MONTHS_TR[c.m - 1] + ' sonu', phrase: MONTHS_TR[c.m - 1] + ' sonunda' };
        return en
          ? { stamp: WEEK_EN[w - 1] + ' week of ' + MONTHS_EN[c.m - 1], phrase: 'in the ' + WEEK_EN[w - 1] + ' week of ' + MONTHS_EN[c.m - 1] }
          : { stamp: MONTHS_TR[c.m - 1] + "'" + MONTH_GEN[c.m - 1] + ' ' + WEEK_TR[w - 1] + ' haftası',
              phrase: MONTHS_TR[c.m - 1] + "'" + MONTH_GEN[c.m - 1] + ' ' + WEEK_TR[w - 1] + ' haftasında' };
      }
      if (date > board) return null;
      const sameYear = c.y === b.y || (b.m === 1 && c.y === b.y - 1);
      if (en) {
        const s = MONTHS_EN[c.m - 1] + (sameYear ? '' : ' ' + c.y);
        return { stamp: 'In ' + s, phrase: 'in ' + s };
      }
      const s = sameYear ? monthLoc(c.m) : MONTHS_TR[c.m - 1] + ' ' + yearLoc(c.y);
      return { stamp: s, phrase: s };
    }
    if (kind === 'yil') {
      if (answer) return en
        ? { stamp: 'In ' + MONTHS_EN[c.m - 1], phrase: 'in ' + MONTHS_EN[c.m - 1] + ' ' + c.y }
        : { stamp: monthLoc(c.m), phrase: monthLoc(c.m) };
      if (c.y >= b.y) return null;
      return en ? { stamp: 'In ' + c.y, phrase: 'in ' + c.y } : { stamp: yearLoc(c.y), phrase: yearLoc(c.y) };
    }
    if ((kind === 'hafta' || kind === 'haftasonu') && answer) {
      const wd = new Date(dayNum(date) * 86400000).toLocaleDateString(en ? 'en-GB' : 'tr-TR', { weekday: 'long', timeZone: 'UTC' });
      if (kind === 'haftasonu') return { stamp: wd, phrase: en ? 'on ' + wd : wd };
      return en ? { stamp: 'Last ' + wd, phrase: 'last ' + wd } : { stamp: 'Geçen ' + wd, phrase: 'geçen ' + wd };
    }
    return null;
  }

  // The kind a board's day suggests, for the editor: Monday → the weekend,
  // the first days of a year/month → the year/month gone, otherwise dün.
  function suggest(board) {
    if (dowMon(board) === 0) return 'haftasonu';
    return 'dun';
  }

  // Instagram's headline for a kind that names its own span (null = the
  // post works it out from the answers' dates, as before).
  function head(kind, board) {
    const p = parts(board);
    if (kind === 'hafta') return 'Geçen hafta bunlar oldu.';
    if (kind === 'ay') { const m = p.m === 1 ? 12 : p.m - 1; return monthLoc(m) + ' bunlar oldu.'; }
    if (kind === 'yil') return yearLoc(p.y - 1) + ' bunlar oldu.';
    return null;
  }

  window.IstGuncel = { KINDS, LABELS, kindOf, windowFor, rowWindow, isAnswer, cardIsAnswer, temaWords, temaTopic, temaQuestion, question, cardWords, suggest, head };
})();
