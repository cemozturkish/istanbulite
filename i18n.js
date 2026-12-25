// Shared language helper for Istanbulite.
// Reads `profiles.language_pref` (cached in localStorage for instant first paint),
// swaps marked DOM strings, and exposes date/time/countdown formatters.
//
// Usage on a page:
//   <script src="i18n.js"></script>
//   ...mark static strings: <span data-i18n="profile.edit">Düzenle</span>
//   ...in template literals: ${I18N.t('profile.edit')}
//   ...after login: I18N.syncFromSupabase(sb, user.id)
//
// Only `more_english` differs from default; `more_turkish` is identical to default for now.

(function (global) {
  const STORAGE_KEY = 'istanbulite_lang_pref';

  const STRINGS = {
    // anahane (home) — breaking news + events sidebars
    'home.events':         { default: 'Etkinlikler',         more_english: 'Events' },
    'home.events.rsvp.join': { default: 'Katılıyorum',       more_english: 'RSVP' },
    'home.events.rsvp.going':{ default: 'Katılıyorsun ✓',    more_english: 'Going ✓' },
    'home.events.rsvp.count':{ default: 'kişi katılıyor',    more_english: 'attending' },
    // The verdict a thrown event card records on Kahvehane -- the words
    // the stamps carry and the two buttons say (see event-interest.js).
    // A city with nothing on: the events deck's other bottom.
    'events.none':         { default: 'Şimdilik etkinlik yok.', more_english: 'Nothing on just yet.' },
    'events.nonesub':      { default: 'Dışarısı yine de seni bekliyor.', more_english: 'Outside is waiting anyway.' },
    // The fetch itself failed -- offline, or a request that never came
    // back. Deliberately not events.none: "there is nothing on tonight"
    // is a fact about the city, and printing it when the truth is "this
    // phone couldn't ask" is the app lying about the city on its behalf.
    'events.failed':       { default: 'Etkinlikler yüklenemedi.', more_english: "Couldn't load events." },
    'events.failedsub':    { default: 'Bağlantını kontrol edip tekrar dene.', more_english: 'Check your connection and try again.' },
    'events.verdict.yes':  { default: 'İlgimi çekti',        more_english: 'Interested' },
    'events.verdict.no':   { default: 'İlgimi çekmedi',      more_english: 'Not for me' },
    'home.events.kept':    { default: 'İlgini çekenler',     more_english: 'What caught your eye' },
    'home.events.emptysub':{ default: 'Kahvehane\'de etkinlik destesine göz at.', more_english: 'Flip through the event deck on Kahvehane.' },
    // Etkinlikler's three fixed day slots (project.html) -- day+0/1/2, top
    // to bottom on the dock. The Turkish for day+2 used to be "Evvelsi
    // gün", which actually means the day BEFORE yesterday -- the wrong
    // direction entirely -- so it is corrected here to "Öbür gün" rather
    // than just translated for English.
    'events.today':        { default: 'BUGÜN',                more_english: 'TODAY' },
    'events.tomorrow':     { default: 'YARIN',                more_english: 'TOMORROW' },
    'events.dayafter':     { default: 'ÖBÜR GÜN',              more_english: 'THE DAY AFTER' },
    // The event page's own floor and head (project.html, loadEtkinlikActor).
    'events.going':        { default: 'Gidiyorum',            more_english: "I'm going" },
    'events.notgoing':     { default: 'Gitmiyorum',           more_english: 'Not going' },
    'events.changed':      { default: 'Vazgeç',               more_english: 'Changed my mind' },
    'events.youregoing':   { default: 'Gidiyorsun ✓',         more_english: "You're going ✓" },
    'events.kefil':        { default: 'ETKİNLİK KEFİLİ',      more_english: 'EVENT SPONSOR' },
    // The home screen (project.html): the week's evenings on the map, and
    // the petek as the open evening's guest list (profile-card.js,
    // applyHiveEventStates).
    'home.games':          { default: 'BUGÜNÜN OYUNLARI',     more_english: "TODAY'S GAMES" },
    'home.play':           { default: 'OYNA',                 more_english: 'PLAY' },
    'home.played':         { default: 'BİTTİ ✓',              more_english: 'DONE ✓' },
    'home.off':            { default: 'Bugün yok',            more_english: 'Not today' },
    // The two buttons under the petek: the reader's week, and the week's
    // board standing between today's two games.
    'home.agenda':         { default: 'Haftalık Ajanda',      more_english: 'Weekly Agenda' },
    'home.score':          { default: 'Haftalık Skor Tablosu', more_english: 'Weekly Scoreboard' },
    'home.score.sub':      { default: 'Pazartesiden bu yana, en iyi on.', more_english: 'Since Monday, the top ten.' },
    'home.score.loading':  { default: 'Yükleniyor…',          more_english: 'Loading…' },
    'home.score.empty':    { default: 'Bu hafta bu oyunda henüz puan yok.', more_english: 'No points in this game yet this week.' },
    'home.score.failed':   { default: 'Skorlar yüklenemedi.', more_english: 'Could not load the scores.' },
    'home.today':          { default: 'BUGÜN',                more_english: 'TODAY' },
    'home.week':           { default: 'BU HAFTA',             more_english: 'THIS WEEK' },
    'home.noevents':       { default: 'Bu hafta haritada etkinlik yok.', more_english: 'No evenings on the map this week.' },
    'hive.ev.kefil':       { default: 'Kefil',                more_english: 'Host' },
    'hive.ev.go':          { default: 'Gidiyor ✓',            more_english: 'Going ✓' },
    'hive.ev.no':          { default: 'Gitmiyor',             more_english: 'Not going' },
    'hive.ev.none':        { default: 'Cevap yok',            more_english: 'No answer' },
    // A member's own plan (db/events_v2_plans.sql, project.html's home screen).
    'plan.add':            { default: 'Bir yere gidiyorum',   more_english: "I'm going somewhere" },
    'plan.title':          { default: 'Nereye gidiyorsun?',   more_english: 'Where are you going?' },
    'plan.what':           { default: 'Ne yapacaksın',        more_english: 'What are you doing' },
    'plan.what.ph':        { default: 'Moda’da çay, belki tavla', more_english: 'Tea in Moda, maybe backgammon' },
    'plan.where':          { default: 'Nerede',               more_english: 'Where' },
    'plan.district':       { default: 'İlçe',                 more_english: 'District' },
    'plan.place.ph':       { default: 'Yer (isteğe bağlı)',   more_english: 'Place (optional)' },
    'plan.when':           { default: 'Ne zaman',             more_english: 'When' },
    'plan.time':           { default: 'Saat',                 more_english: 'Time' },
    'plan.day0':           { default: 'BUGÜN',                more_english: 'TODAY' },
    'plan.day1':           { default: 'YARIN',                more_english: 'TMRW' },
    'plan.who':            { default: 'Peteğinde yanındaki {n} kişi bunu haritasında görecek. Günü bitince gece yarısı kendiliğinden kalkar.', more_english: 'The {n} people beside you on your petek will see this on their map. It comes down by itself at midnight after its day.' },
    'plan.who0':           { default: 'Peteğinde henüz yanında kimse yok: bunu şimdilik yalnız sen göreceksin.', more_english: 'Nobody is beside you on your petek yet, so for now only you will see this.' },
    'plan.send':           { default: 'Peteğime duyur',       more_english: 'Tell my petek' },
    'plan.sending':        { default: 'Gönderiliyor…',        more_english: 'Sending…' },
    'plan.kefil':          { default: 'KEFİL',                more_english: 'HOST' },
    'plan.frompetek':      { default: 'PETEĞİNDEN',           more_english: 'FROM YOUR PETEK' },
    'plan.yours':          { default: 'SENİN PLANIN · PETEĞİN GÖRÜYOR', more_english: 'YOUR PLAN · YOUR PETEK SEES IT' },
    'plan.takeback':       { default: 'Geri al',              more_english: 'Take it back' },
    'plan.takeback.sure':  { default: 'Bu plan geri alınsın mı?', more_english: 'Take this plan back?' },
    'plan.yes':            { default: 'Evet, geri al',        more_english: 'Yes, take it back' },
    'plan.cancel':         { default: 'Vazgeç',               more_english: 'Keep it' },
    // Reporting a plan / blocking its creator (db/plan_reports_blocks.sql).
    'plan.report':         { default: 'Şikayet et',           more_english: 'Report' },
    'plan.block':          { default: 'Engelle',              more_english: 'Block' },
    'plan.report.sure':    { default: 'Bu plan uygunsuz mu? Yöneticiye bildirilecek.', more_english: 'Is this plan inappropriate? It will be sent to the admin.' },
    'plan.block.sure':     { default: 'Bu üyeyi engelle? Peteğinden çıkar ve birbirinizin planlarını artık görmezsiniz; yönetici de haberdar edilir.', more_english: "Block this member? They leave your petek, you will no longer see each other's plans, and the admin will be told." },
    'plan.flag.cancel':    { default: 'Vazgeç',               more_english: 'Cancel' },
    'plan.flag.thanks':    { default: 'Bildirildi. Teşekkürler, 24 saat içinde bakacağız.', more_english: "Reported. Thank you, we'll look at it within 24 hours." },
    'plan.flag.err':       { default: 'Gönderilemedi, tekrar dene.', more_english: "Couldn't send it, try again." },
    // A member's profile carries Şikayet et / Engelle (db/member_reports.sql).
    'member.report.sure':  { default: 'Bu üye uygunsuz bir şey mi yazdı ya da yaptı? Yöneticiye bildirilecek; şu an duran planları da bildirime eklenir.', more_english: 'Has this member written or done something inappropriate? It will be sent to the admin, with any plans of theirs that are up.' },
    'member.blocked':      { default: 'Bu üyeyi engelledin. Birbirinizin planlarını ve notlarını görmüyorsunuz.', more_english: "You blocked this member. You don't see each other's plans or notes." },
    'member.unblock':      { default: 'Engeli kaldır',        more_english: 'Unblock' },
    'member.unblocked':    { default: 'Engel kalktı. Yeniden yan yana durmak için peteğe bir kodla girmek gerekir.', more_english: 'Unblocked. Standing side by side again takes a code into the petek.' },
    'member.flag.missing': { default: 'Bu henüz açık değil.',  more_english: "This isn't available yet." },
    'plan.err':            { default: 'Gönderilemedi, tekrar dene.', more_english: "Couldn't send it, try again." },
    'plan.err.what':       { default: 'Ne yapacağını yaz.',   more_english: 'Say what you are doing.' },
    'plan.err.district':   { default: 'Bir ilçe seç.',        more_english: 'Pick a district.' },
    'plan.err.time':       { default: 'Bir saat seç.',        more_english: 'Pick a time.' },
    'plan.err.past':       { default: 'Bu saat geçti.',       more_english: 'That time has already passed.' },
    'plan.err.full':       { default: 'Bu güne zaten bir planın var.', more_english: 'You already have a plan for this day.' },
    'plan.err.rls':        { default: 'Bu plan kaydedilemedi: günü bu haftanın içinde olmalı.', more_english: "This plan couldn't be saved: its day has to be within this week." },
    'plan.err.missing':    { default: 'Planlar için veritabanı güncellemesi eksik (db/events_v2_plans.sql).', more_english: 'The database update for plans is missing (db/events_v2_plans.sql).' },
    // Editing a plan (db/events_v3_plan_edit.sql) and the week the plan
    // button opens (project.html, renderPlanWeek).
    'plan.edit':           { default: 'Düzenle',              more_english: 'Edit' },
    'plan.edit.title':     { default: 'Planını düzenle',      more_english: 'Edit your plan' },
    'plan.edit.moved':     { default: 'Günü, saati ya da ilçesi değişirse gelenlerin cevabı sıfırlanır; peteğine yeniden sorulur.', more_english: "If you change the day, the time or the district, everybody's answer is cleared and your petek is asked again." },
    'plan.save':           { default: 'Kaydet',               more_english: 'Save' },
    'plan.saving':         { default: 'Kaydediliyor…',        more_english: 'Saving…' },
    'plan.back':           { default: '‹ Ajanda',             more_english: '‹ Agenda' },
    'plan.week.title':     { default: 'Haftalık Ajanda',      more_english: 'Weekly Agenda' },
    'plan.week.sub':       { default: 'Gideceğini söylediğin akşamlar ve kendi planların.', more_english: 'The evenings you said you are going to, and your own plans.' },
    'plan.week.none':      { default: 'Plan yok', more_english: 'Nothing planned' },
    'plan.week.empty':     { default: 'Bu hafta henüz bir yere gideceğini söylemedin. Haritadaki kırmızı ilçelere bak ya da kendi planını yaz.', more_english: "You haven't said you're going anywhere this week yet. Look at the red districts on the map, or write a plan of your own." },
    'plan.week.going':     { default: 'GİDİYORSUN',           more_english: 'GOING' },
    'plan.week.mine':      { default: 'PLANIN',               more_english: 'YOUR PLAN' },
    'plan.week.new':       { default: '+ Yeni plan',          more_english: '+ New plan' },
    'plan.week.count':     { default: '5 plan hakkından {n} tanesi duruyor.', more_english: '{n} of your 5 plans are up.' },
    'plan.err.edit.missing': { default: 'Planı düzenlemek için veritabanı güncellemesi eksik (db/events_v3_plan_edit.sql).', more_english: 'The database update for editing plans is missing (db/events_v3_plan_edit.sql).' },
    // How far a plan travels (db/events_v4_plan_reach.sql): the three
    // stops of the slider in the plan form, counted in rings of the petek's
    // grid (db/petek_no_bonds.sql). İstanbul is everybody on the creator's
    // petek -- never every member.
    'plan.reach':          { default: 'Kim görsün',           more_english: 'Who sees it' },
    'plan.reach.petek':    { default: 'Peteğim',              more_english: 'My petek' },
    'plan.reach.petek2':   { default: 'Peteğimin peteği',     more_english: "My petek's petek" },
    'plan.reach.istanbul': { default: 'İstanbul',             more_english: 'İstanbul' },
    'plan.reach.say.petek':    { default: 'Petekte hemen yanında duranlar.', more_english: 'The people standing right beside you on the petek.' },
    'plan.reach.say.petek2':   { default: 'Etrafındaki iki halka: yanındakiler ve onların yanındakiler.', more_english: 'The two rings around you: the people beside you, and the people beside them.' },
    'plan.reach.say.istanbul': { default: 'Peteğinde duran herkes, ne kadar uzakta olursa olsun. Bütün üyeler değil.', more_english: 'Everyone standing on your petek, however far. Not every member.' },
    'plan.reach.n':        { default: '{n} kişi bunu haritasında görecek. Günü bitince gece yarısı kendiliğinden kalkar.', more_english: '{n} people will see this on their map. It comes down by itself at midnight after its day.' },
    'plan.reach.n0':       { default: 'Şimdilik bunu yalnız sen göreceksin. Günü bitince gece yarısı kendiliğinden kalkar.', more_english: 'For now only you will see this. It comes down by itself at midnight after its day.' },
    'plan.reach.nq':       { default: 'Günü bitince gece yarısı kendiliğinden kalkar.', more_english: 'It comes down by itself at midnight after its day.' },
    // A note on the map (db/map_notes.sql, project.html's home screen):
    // a member's few words about a place, shown only when its mark is
    // pressed, with replies under it in THE sheet.
    'note.add':            { default: '+ Yorum',              more_english: '+ Note' },
    'note.title':          { default: 'Haritaya bir not bırak', more_english: 'Leave a note on the map' },
    'note.sub':            { default: 'Birkaç söz. Haritada kendi ilçende yalnızca küçük bir işaret görünür; yazdığını işarete basan okur. 24 saat durur.', more_english: 'A few words. Only a small mark shows on the map, in your own district; your words are read by whoever presses it. It stands for 24 hours.' },
    'note.where':          { default: 'Nerede',               more_english: 'Where' },
    'note.where.mine':     { default: 'Senin ilçende',        more_english: 'In your district' },
    'note.what':           { default: 'Ne diyorsun',          more_english: 'What are you saying' },
    'note.what.ph':        { default: 'Moda sahili bu akşam çok güzel', more_english: 'Moda seafront is lovely tonight' },
    'note.n':              { default: '{n} kişi işaretini haritasında görecek. 24 saat sonra yanıtlarıyla birlikte kalkar.', more_english: '{n} people will see its mark on their map. It comes down with its replies after 24 hours.' },
    'note.n0':             { default: 'Şimdilik bunu yalnız sen göreceksin. 24 saat sonra kendiliğinden kalkar.', more_english: 'For now only you will see this. It comes down by itself after 24 hours.' },
    'note.nq':             { default: '24 saat sonra yanıtlarıyla birlikte kalkar.', more_english: 'It comes down with its replies after 24 hours.' },
    'note.send':           { default: 'Haritaya koy',         more_english: 'Put it on the map' },
    'note.sending':        { default: 'Gönderiliyor…',        more_english: 'Sending…' },
    'note.err':            { default: 'Gönderilemedi, tekrar dene.', more_english: "Couldn't send it, try again." },
    'note.err.what':       { default: 'Bir şey yaz.',         more_english: 'Write something.' },
    'note.err.full':       { default: 'Aynı anda en fazla üç notun durabilir. Birini kaldır ya da 24 saatin dolmasını bekle.', more_english: 'You can have at most three notes up at once. Take one down or wait for one to expire.' },
    'note.err.missing':    { default: 'Notlar için veritabanı güncellemesi eksik (db/map_notes.sql).', more_english: 'The database update for notes is missing (db/map_notes.sql).' },
    'note.replies':        { default: 'Yanıtlar',             more_english: 'Replies' },
    'note.replies.open':   { default: 'Yanıtlar · {n}',       more_english: 'Replies · {n}' },
    'note.replies.none':   { default: 'Yanıtla',              more_english: 'Reply' },
    'note.replies.empty':  { default: 'Henüz yanıt yok. İlk sen yaz.', more_english: 'No replies yet. Be the first.' },
    'note.replies.loading':{ default: 'Yükleniyor…',          more_english: 'Loading…' },
    'note.replies.failed': { default: 'Yanıtlar yüklenemedi.', more_english: 'Could not load the replies.' },
    'note.reply.ph':       { default: 'Bir yanıt yaz…',       more_english: 'Write a reply…' },
    'note.reply.send':     { default: 'Gönder',               more_english: 'Send' },
    'note.reply.err':      { default: 'Yanıt gönderilemedi, tekrar dene.', more_english: "Couldn't send the reply, try again." },
    'note.mine':           { default: 'Senin notun',          more_english: 'Your note' },
    'note.delete':         { default: 'Sil',                  more_english: 'Delete' },
    'note.delete.sure':    { default: 'Silinsin mi?',         more_english: 'Delete it?' },
    'note.yes':            { default: 'Evet, sil',            more_english: 'Yes, delete' },
    'note.report.sure':    { default: 'Bu yazı uygunsuz mu? Yöneticiye bildirilecek.', more_english: 'Is this inappropriate? It will be sent to the admin.' },
    'note.block.sure':     { default: 'Bu üyeyi engelle? Peteğinden çıkar ve birbirinizin yazdıklarını artık görmezsiniz; yönetici de haberdar edilir.', more_english: "Block this member? They leave your petek, you will no longer see each other's writing, and the admin will be told." },
    'note.ago.now':        { default: 'şimdi',                more_english: 'now' },
    'note.ago.m':          { default: '{n} dk önce',          more_english: '{n} min ago' },
    'note.ago.h':          { default: '{n} sa önce',          more_english: '{n} h ago' },
    'note.ago.d':          { default: '{n} gün önce',         more_english: '{n} d ago' },
    'plan.send.petek2':    { default: 'Peteğimin peteğine duyur', more_english: "Tell my petek's petek" },
    'plan.send.istanbul':  { default: 'İstanbul’a duyur',     more_english: 'Tell İstanbul' },
    'plan.edit.narrow':    { default: 'Kimin göreceğini daraltırsan, artık göremeyenlerin cevabı silinir.', more_english: 'If you narrow who sees it, the answers of the people who no longer can are cleared.' },
    'plan.yours.petek2':   { default: 'SENİN PLANIN · PETEĞİNİN PETEĞİ GÖRÜYOR', more_english: "YOUR PLAN · YOUR PETEK'S PETEK SEES IT" },
    'plan.yours.istanbul': { default: 'SENİN PLANIN · İSTANBUL GÖRÜYOR', more_english: 'YOUR PLAN · İSTANBUL SEES IT' },
    'plan.sees.petek':     { default: 'Peteğin görüyor',      more_english: 'Your petek sees it' },
    'plan.sees.petek2':    { default: 'Peteğinin peteği görüyor', more_english: "Your petek's petek sees it" },
    'plan.sees.istanbul':  { default: 'İstanbul görüyor',     more_english: 'İstanbul sees it' },
    'plan.frompetek2':     { default: 'PETEĞİNİN PETEĞİNDEN', more_english: "FROM YOUR PETEK'S PETEK" },
    'plan.fromistanbul':   { default: 'BÜYÜK PETEKTEN',       more_english: 'FROM THE BIG PETEK' },
    // Haberler's three fixed category slots (project.html), same object
    // as a Dünya story's own kicker on the parts-bin pages.
    'news.istanbul':       { default: 'İSTANBUL',              more_english: 'ISTANBUL' },
    'news.turkiye':        { default: 'TÜRKİYE',                more_english: 'TURKEY' },
    'news.dunya':          { default: 'DÜNYA',                  more_english: 'WORLD' },

    // ── THE AGE OF A STORY ──
    // The window the news column is cut to is exactly three edition-days
    // wide, so there are exactly three things a story's age can say.
    // Past 'evvelsi gün' it is not old, it is GONE (see haberlerData).
    'news.age.min':        { default: 'dk önce',                more_english: 'min ago' },
    'news.age.hour':       { default: 'saat önce',              more_english: 'h ago' },
    'news.age.today':      { default: 'bugün',                  more_english: 'today' },
    'news.age.yesterday':  { default: 'dün',                    more_english: 'yesterday' },
    'news.age.dayback':    { default: 'evvelsi gün',            more_english: 'two days ago' },
    // A Zaman Akışı is not cut to the window -- a running story's
    // gelişmeler reach back weeks -- so its moments count further.
    'news.age.days':       { default: 'gün önce',               more_english: 'd ago' },
    'news.age.months':     { default: 'ay önce',                more_english: 'mo ago' },
    'news.age.years':      { default: 'yıl önce',               more_english: 'y ago' },
    'news.timeline':       { default: 'Zaman Akışı',            more_english: 'Timeline' },

    // ── THE AKIŞ ──
    // The two words a story carries ONLY when it belongs to a seri, i.e.
    // only when there is genuinely something to go on receiving.
    'news.akis.stay':      { default: 'AKIŞTA KAL',             more_english: 'KEEP ME POSTED' },
    'news.akis.enough':    { default: 'YETER',                  more_english: 'ENOUGH' },
    'news.akis.note':      { default: 'Bu bir akışın parçası. Sağa at, gelişmeleri almaya devam et; sola at, bu akış bir daha karşına çıkmasın.',
                             more_english: 'This is part of a running story. Throw right to keep getting it; throw left and this story stops reaching you.' },
    'news.read':           { default: 'OKUNDU',                 more_english: 'READ' },
    'news.akis.in':        { default: 'AKIŞTA',                 more_english: 'FOLLOWING' },

    // profile / settings card
    'profile.customize':   { default: 'Kişiselleştir',       more_english: 'Customize' },
    'profile.back':        { default: '‹ Geri',              more_english: '‹ Back' },
    'profile.kefalet':     { default: 'Kefalet',             more_english: 'Sponsorship' },
    'profile.sponsored.none': { default: 'Henüz kimseye kefil olmadın.', more_english: "You haven't vouched for anyone yet." },
    'profile.save':        { default: 'Kaydet',              more_english: 'Save' },
    'profile.saving':      { default: 'Kaydediliyor...',     more_english: 'Saving...' },
    'profile.signout':     { default: 'Çıkış Yap',           more_english: 'Sign Out' },
    'profile.deleteaccount':{ default: 'Hesabımı Sil',       more_english: 'Delete My Account' },
    'profile.deleteaccount.confirm': { default: 'Hesabını silmek üzeresin. Bu geri alınamaz ve profilin, avatarın, mesajların ve tüm kayıtların kalıcı olarak silinir.', more_english: 'You\'re about to delete your account. This can\'t be undone — your profile, avatar, and all your data will be permanently removed.' },
    'profile.deleteaccount.deleting': { default: 'Siliniyor...', more_english: 'Deleting...' },
    'profile.deleteaccount.error': { default: 'Silinemedi, tekrar dene.', more_english: 'Couldn\'t delete — try again.' },
    'profile.birthplace':  { default: 'Doğum Yeri',          more_english: 'Birthplace' },
    'profile.membership':  { default: 'Üyelik',              more_english: 'Member Since' },
    'profile.langpref':    { default: 'Dil Tercihi',         more_english: 'Language' },
    // The two language values, named. One source for them, because they
    // are printed in two places that must not drift: the petek's own
    // preference row at level 0, and the word the logo says back to the
    // reader when a long press has just flipped it (project.html). Both
    // are a LEANING rather than a hard switch -- 'more_english' is what
    // the column has always been called -- so the labels say so.
    'lang.default':        { default: 'Daha Türkçe',           more_english: 'More Turkish' },
    'lang.more_english':   { default: 'Daha İngilizce',        more_english: 'More English' },
    'profile.colortheme':  { default: 'Renk',                more_english: 'Color' },
    // The two palettes, named (the chips under Renk on the profile sheet).
    'profile.palette.mono':  { default: 'Siyah-Beyaz',       more_english: 'Black & White' },
    'profile.palette.earth': { default: 'Kahverengi',        more_english: 'Brown' },
    // The avatar's rows on the profile sheet: one per part that has
    // something to choose between (see avatarStepsHTML in profile-card.js).
    'profile.avatar':           { default: 'Avatar',         more_english: 'Avatar' },
    'profile.avatar.hat':       { default: 'Şapka',          more_english: 'Hat' },
    'profile.avatar.hair':      { default: 'Saç',            more_english: 'Hair' },
    'profile.avatar.accessory': { default: 'Aksesuar',       more_english: 'Accessory' },
    'profile.avatar.shirt':     { default: 'Tişört',         more_english: 'Shirt' },
    'profile.avatar.prev':      { default: 'Önceki',         more_english: 'Previous' },
    'profile.avatar.next':      { default: 'Sonraki',        more_english: 'Next' },
    'profile.kefil':       { default: 'KEFİL',               more_english: 'SPONSOR' },
    'profile.account':     { default: 'Hesap',               more_english: 'Account' },
    'profile.referralcode':{ default: 'Kefalet Kodu',        more_english: 'Sponsor Code' },
    'profile.referralcode.hint': { default: 'Kefil olduğun kişi kayıt olurken bu kodu girer.', more_english: 'Someone you vouch for enters this code when they sign up.' },
    'profile.sponsoredcount':{ default: 'Kefil Olduğu',      more_english: 'Vouched For' },
    'profile.sozcucount': { default: 'Sözcü Olduğu',       more_english: 'Sözcü Picks' },
    'profile.eventkefilcount': { default: 'Etkinlik Kefili',  more_english: 'Events Sponsored' },
    'profile.times':       { default: 'kez',                 more_english: 'times' },
    'profile.copy':        { default: 'Kopyala',             more_english: 'Copy' },
    'profile.copied':      { default: 'Kopyalandı',          more_english: 'Copied' },
    'profile.people':      { default: 'kişi',                more_english: 'people' },
    'profile.unnamed':     { default: 'İsimsiz Üye',         more_english: 'Unnamed Member' },
    'profile.toggle':      { default: 'Profil',              more_english: 'Profile' },
    'profile.tab.profil':  { default: 'Profil',              more_english: 'Profile' },
    'profile.tab.ayarlar': { default: 'Ayarlar',             more_english: 'Settings' },
    'profile.email':        { default: 'E-posta',             more_english: 'Email' },
    // The sheet prints this row whenever a phone is on the profile. It
    // had no key while the account block was only ever on a parts-bin
    // page -- `t('profile.phone') || 'Telefon'` never reached its own
    // fallback, since t() hands back the key itself rather than nothing.
    'profile.phone':        { default: 'Telefon',             more_english: 'Phone' },
    'profile.thisweek':     { default: 'Bu Hafta',             more_english: 'This Week' },
    // The member's record over every week there has been (scoreboard.js's
    // history): all their points, and how many weeks they topped the board.
    'profile.record':       { default: 'Skor',                 more_english: 'Score' },
    'profile.totalpoints':  { default: 'Toplam Puan',          more_english: 'Total Points' },
    'profile.points':       { default: 'puan',                 more_english: 'points' },
    'profile.weekswon':     { default: 'Hafta Birinciliği',    more_english: 'Weeks Won' },
    // The petek — the shared grid opened from Anahane's map: your own
    // hexagon, its free sides, and everybody standing around you (see
    // hiveGridHTML in profile-card.js and db/hive_lattice_v4.sql).
    'profile.hive.empty':   { default: 'Boş yer',               more_english: 'Empty slot' },
    // The petek's three depths, named on the rail down its edge (see
    // HIVE_LEVELS in profile-card.js). They read as distances rather than
    // as page names, because that is what they are: you, then the people
    // beside you, then the whole shape.
    'profile.hive.level.self': { default: 'Sen',           more_english: 'You' },
    'profile.hive.level.near': { default: 'Yanındakiler',  more_english: 'Beside you' },
    'profile.hive.level.all':  { default: 'Petek',         more_english: 'The petek' },
    // Under a neighbour's name at the middle depth: how much of the day
    // they still have in front of them (see hiveStatHTML in
    // profile-card.js). Both are nouns following a number — "3+ HABER",
    // "1/3 OYUN" — so they stay in the singular in both languages.
    'profile.hive.stat.news':  { default: 'haber',         more_english: 'news' },
    'profile.hive.stat.games': { default: 'oyun',          more_english: 'games' },
    // The code belongs to the empty seat, not to the member, and it
    // stands until somebody takes the seat. Both halves of attaching are on
    // one card, opened by a "+" or by your own hexagon (openHiveCall in
    // profile-card.js).
    'profile.hive.call.title': { default: 'Buraya kimi çağırıyorsun?', more_english: 'Who are you calling here?' },
    'profile.hive.call.step1': { default: 'Linki gönder', more_english: 'Send the link' },
    'profile.hive.call.step2': { default: 'O bassın', more_english: 'They press it' },
    'profile.hive.call.step3': { default: 'Yan yanasınız', more_english: 'Side by side' },
    'profile.hive.call.film.with': { default: 'Yanındakiler de onunla gelir.', more_english: 'Everybody beside them comes too.' },
    'profile.hive.call.film.full': { default: 'Etrafında sana yer yoksa gelemez.', more_english: 'With no room for you around them, they cannot come.' },
    'profile.hive.call.they': { default: 'O', more_english: 'They' },
    'profile.hive.call.give.do': { default: 'Linki gönder', more_english: 'Send the link' },
    'profile.hive.call.have': { default: 'O beni çağırdı, kodum var', more_english: 'They called me, I have a code' },
    'profile.hive.call.back': { default: 'Ben çağıracağım', more_english: 'I will do the calling' },
    'profile.hive.call.way': { default: 'Link yolda.', more_english: 'The link is on its way.' },
    'profile.hive.call.way.how': { default: 'Bastığı an burada göreceksin. Beklemene gerek yok.', more_english: 'You will see them land here when they press it. No need to wait.' },
    'profile.hive.call.onway': { default: 'Yolda', more_english: 'Sent' },
    'profile.hive.call.again': { default: 'Tekrar gönder', more_english: 'Send it again' },
    'profile.hive.call.code': { default: 'Link açılmazsa bu kodu söyle. Kendi telefonunda + işaretine basıp yazsın.', more_english: 'If the link does not open, read them this code. They press a + on their own phone and type it in.' },
    'profile.hive.call.came': { default: 'Şimdi aynı petektesiniz: {names}.', more_english: 'Now on the same petek: {names}.' },
    'profile.hive.call.and': { default: 've', more_english: 'and' },
    'profile.hive.call.more': { default: '{n} kişi daha', more_english: '{n} more' },
    'profile.hive.call.full': { default: 'Etrafında boş yer kalmadı.', more_english: 'There is no empty place left around you.' },
    'profile.hive.call.take':      { default: 'O seni çağırdı', more_english: 'They called you' },
    'profile.hive.call.take.how':  { default: 'Sana gönderdiği linki ya da kodu buraya yaz, yanına yerleş.', more_english: 'Enter the link or the code they sent you to land beside them.' },
    'profile.hive.call.take.field':{ default: 'Kod ya da link', more_english: 'Code or link' },
    'profile.hive.call.take.do':   { default: 'Yanına yerleş', more_english: 'Land beside them' },
    'profile.hive.call.joined':    { default: 'Artık yan yanasınız.', more_english: 'You now stand side by side.' },
    'profile.hive.call.done':      { default: 'İkinizin de peteğinde görünüyor. Başka bir şey yapmanıza gerek yok.', more_english: 'It shows on both of your peteks. There is nothing else to do.' },
    'profile.hive.call.ok':        { default: 'Tamam', more_english: 'Done' },
    // OYUNA DÜRT (db/hive_pokes.sql): the word under a poker's name.
    'profile.poke.in':         { default: 'SENİ DÜRTTÜ',                  more_english: 'POKED YOU' },
    'profile.poke.out':        { default: 'DÜRTTÜN',                      more_english: 'YOU POKED' },
    'profile.hive.err.short':          { default: 'Kod 6 karakter olmalı.',     more_english: 'The code should be 6 characters.' },
    'profile.hive.err.invalid_code':   { default: 'Böyle bir kod yok.',         more_english: 'No such code.' },
    'profile.hive.err.expired':        { default: 'Bu kodun süresi doldu.',      more_english: 'That code has run out.' },
    'profile.hive.err.spent':          { default: 'Bu yeri başkası aldı.',       more_english: 'Somebody already took that seat.' },
    'profile.hive.err.self':           { default: 'Bu senin kendi yerin.',       more_english: "That's your own seat." },
    'profile.hive.err.dir_taken':      { default: 'O yere başkası geçmiş.',      more_english: 'Somebody moved into that place first.' },
    'profile.hive.err.already_bonded': { default: 'Bu üye zaten peteğinde.',     more_english: 'You two are already side by side.' },
    'profile.hive.err.too_far':        { default: 'Aynı petektesiniz ama yan yana değilsiniz.', more_english: "You're on the same petek, but not side by side." },
    'profile.hive.err.no_room':        { default: 'İki petek buraya sığmıyor.',  more_english: "The two peteks don't fit together there." },
    'profile.hive.err.failed':         { default: 'Olmadı, tekrar dene.',        more_english: "That didn't work, try again." },
    // The petek invite link (invite.js): in the call sheet, what became of
    // the link; and what the app says when it was opened by one.
    'profile.hive.link.copied': { default: 'Link kopyalandı, ona yapıştır.', more_english: 'Link copied, paste it to them.' },
    'invite.joined':   { default: '{name} ile artık yan yanasınız.', more_english: 'You and {name} now stand side by side.' },
    'invite.expired':  { default: 'Bu linkin süresi doldu. {from} yenisini iste.', more_english: 'This link has run out. Ask {name} for a new one.' },
    'invite.spent':    { default: 'Bu yere başkası yerleşti. {from} yenisini iste.', more_english: 'Somebody has already taken this place. Ask {name} for a new one.' },
    'invite.invalid':  { default: 'Bu link geçersiz.',                  more_english: 'This link does not work.' },
    'invite.signup':   { default: '{name} seni peteğine çağırıyor! Kayıt ol, yanına yerleş.', more_english: '{name} is calling you to their petek! Sign up to join them.' },

    // login / signup (index.html)
    'auth.email':          { default: 'E-posta',             more_english: 'Email' },
    'auth.password':       { default: 'Şifre',               more_english: 'Password' },
    'auth.signin':         { default: 'Giriş Yap',           more_english: 'Sign In' },
    'auth.signup':         { default: 'Kayıt Ol',            more_english: 'Sign Up' },
    'auth.kefilcode':      { default: 'Kefil Kodu',          more_english: 'Sponsor Code' },
    'auth.continue':       { default: 'Devam',               more_english: 'Continue' },
    'auth.back':           { default: 'Geri',                more_english: 'Back' },
    'auth.firstname':      { default: 'Ad',                  more_english: 'First Name' },
    'auth.lastname':       { default: 'Soyad',               more_english: 'Last Name' },
    'auth.phone':          { default: 'Telefon',             more_english: 'Phone' },
    'auth.livedistrict':   { default: 'Yaşadığın Mahalle',   more_english: 'Where You Live' },
    'auth.birthdistrict':  { default: 'Doğduğun Mahalle',    more_english: 'Where You Were Born' },
    'auth.kefilnote':      { default: 'Kayıt için kefil kodu', more_english: 'Sponsor code required to sign up' },
    'auth.forgot':         { default: 'Şifremi unuttum',     more_english: 'Forgot password' },
    'auth.forgotnote':     { default: 'E-postana bir sıfırlama bağlantısı gönderelim', more_english: 'We will email you a reset link' },
    'auth.sendlink':       { default: 'Bağlantı Gönder',     more_english: 'Send Link' },
    'auth.linksent':       { default: 'Bağlantı gönderildi. E-postanı kontrol et.', more_english: 'Link sent. Check your email.' },
    'auth.newpassnote':    { default: 'Yeni şifreni belirle', more_english: 'Set your new password' },
    'auth.newpassword':    { default: 'Yeni Şifre',          more_english: 'New Password' },
    'auth.savepassword':   { default: 'Şifreyi Kaydet',      more_english: 'Save Password' },
    'auth.linkexpired':    { default: 'Bu bağlantı kullanılmış ya da süresi dolmuş. Yeni bir bağlantı iste.', more_english: 'This link has been used or has expired. Ask for a new one.' },
    'auth.passchanged':    { default: 'Şifren değişti. Uygulamaya dönüp yeni şifrenle giriş yapabilirsin.', more_english: 'Your password has been changed. You can go back to the app and sign in with it.' },
    'auth.continueweb':    { default: 'Siteye devam et',     more_english: 'Continue on the web' },
    'auth.privacypolicy':  { default: 'Gizlilik Politikası',  more_english: 'Privacy Policy' },
    'auth.privacyagree':   { default: '<a href="gizlilik.html" target="_blank">Gizlilik Politikası</a>nı ve <a href="gizlilik.html#kurallar" target="_blank">Topluluk Kuralları</a>nı okudum ve kabul ediyorum.', more_english: 'I have read and accept the <a href="gizlilik.html" target="_blank">Privacy Policy</a> and the <a href="gizlilik.html#rules" target="_blank">Community Rules</a>.' },

    // games (shared bits)
    'games.howto':         { default: 'Nasıl Oynanır',       more_english: 'How to Play' },

    // sozcel "Nasıl Oynanır" body
    'sozcel.help.intro':   {
      default: 'Gizli Türkçe sözcüğü <strong>altı denemede</strong> bulun. Sözcük, hecelerine ayrılmış petek düzeninde gösterilir — her hece bir alt basamakta başlar. Doğru yerde bulduğun bir harf kutusuna kilitlenir ve sonraki denemelerde öyle kalır; sen sadece kalan harfleri girersin.',
      more_english: 'Guess the hidden Turkish word in <strong>six tries</strong>. The word is laid out by its syllables in a honeycomb staircase — each syllable starts one step lower. A letter you land in the right spot locks into its box and stays there for your next tries — you only type the remaining letters.',
    },
    'sozcel.help.hints':   {
      default: 'Zorlanırsan yalnız değilsin: 2. yanlış tahminden sonra kelimenin kökeninin dili, 4. yanlıştan sonra sözcük türü (isim, sıfat…), 5. yanlıştan sonra da o günün Sözcüsünün kelimeye verdiği anlam ipucu olarak gösterilir.',
      more_english: 'Stuck? You are not alone: after your 2nd wrong guess a hint shows the word\'s root language, after the 4th its grammatical class (noun, adjective…), and after the 5th the meaning that day\'s Sözcü gave the word.',
    },
    'sozcel.help.green':   { default: 'Doğru harf, doğru yer',     more_english: 'Right letter, right spot' },
    'sozcel.help.yellow':  { default: 'Doğru harf, yanlış yer',    more_english: 'Right letter, wrong spot' },
    'sozcel.help.gray':    { default: 'Harf sözcükte yok',         more_english: 'Letter not in the word' },
    'sozcel.help.colors':  { default: 'Her tahminin ardından kutular renklenir:', more_english: 'After each guess, the tiles change color:' },
    'sozcel.help.green2':  { default: 'Harf doğru ve doğru yerde.',     more_english: 'Letter is correct and in the right spot.' },
    'sozcel.help.yellow2': { default: 'Harf sözcükte var ama yanlış yerde.', more_english: 'Letter is in the word but the wrong spot.' },
    'sozcel.help.gray2':   { default: 'Harf sözcükte yok.',              more_english: 'Letter is not in the word.' },
    'sozcel.help.daily':   { default: 'Her gün yeni bir sözcük gelir. Türkçe <strong>İ/I</strong> ayrımına dikkat edin.', more_english: 'A new word arrives every day. Mind the Turkish <strong>İ/I</strong> distinction.' },

    // kahvehane — discussion feed
    'kahvehane.allistanbul': { default: 'Tüm İstanbul',      more_english: 'All Istanbul' },

    // anahane — the PETEK button over the map, opening the hane
    // honeycomb (see openHiveOverlay in profile-card.js). The word
    // stands in both languages, the way "hane" does.

    // kahvehane — coffee price index (Kahve Endeksi), read-only: the
    // index is curated from the admin portal, not reported by users.
    // The status words below label a live board: a venue is on it only
    // while it is open, and trades at its discounted price only while
    // the discount window runs (see coffee-index.js).
    'kahve.index':   { default: 'Kahve Endeksi',            more_english: 'Coffee Index' },
    'kahve.empty':   { default: 'Henüz fiyat yok.',         more_english: 'No prices yet.' },
    'kahve.loading': { default: 'Yükleniyor...',            more_english: 'Loading...' },
    'kahve.failed':  { default: 'Endeks yüklenemedi.',      more_english: 'Could not load the index.' },
    'kahve.open':    { default: 'Açık',                     more_english: 'Open' },
    'kahve.closed':  { default: 'Kapalı',                   more_english: 'Closed' },
    'kahve.discount':{ default: 'İndirim',                  more_english: 'Discount' },
    // Prefixed to the minutes left before closing: "Son 45 dk".
    'kahve.lastcall':{ default: 'Son',                      more_english: 'Last' },
    'kahve.tomorrow':{ default: 'Yarın',                    more_english: 'Tomorrow' },
    // Venue detail panel: opened by clicking a row on the board, carries
    // the week's hours and what members say about the coffee there.
    'kahve.hours':        { default: 'Çalışma Saatleri',    more_english: 'Opening Hours' },
    'kahve.hoursunknown': { default: 'Saatler kayıtlı değil', more_english: 'Hours not recorded' },
    'kahve.comments':     { default: 'Kahve Hakkında',      more_english: 'About the Coffee' },
    'kahve.nocomments':   { default: 'Henüz yorum yok. İlk yorumu sen yaz.', more_english: 'No comments yet. Be the first.' },
    'kahve.commentph':    { default: 'Buranın kahvesi nasıl?', more_english: 'How is the coffee here?' },
    'kahve.send':         { default: 'Gönder',              more_english: 'Send' },
    'kahve.commentfailed':{ default: 'Yorum gönderilemedi.', more_english: 'Could not post the comment.' },
    'kahve.commentsfailed':{ default: 'Yorumlar yüklenemedi.', more_english: 'Could not load the comments.' },

    // anahane — breaking news detail sheet
    'news.sources':        { default: 'Kaynaklar',           more_english: 'Sources' },

    // games — shared right column (Günün Oyunları / scoreboard / neighborhood stats)
    'games.today':            { default: 'Günün Oyunları',        more_english: "Today's Games" },
    'games.weeklyscoreboard': { default: 'Haftanın Skor Tahtası', more_english: 'Weekly Scoreboard' },
    // Short form for the corner button on Kahvehane -- the heading inside
    // the sheet still prints the full 'Haftanın Skor Tahtası'.
    'games.scoreboardbox': { default: 'Skor Tahtası', more_english: 'Scoreboard' },
    // Which game a tile is -- its kicker on Kahvehane's static picker and
    // in project.html's Oyunlar column, the way a news card is kickered
    // with its category. Plain step numbers now, not a gate: the games
    // are independent (see game-locks.js).
    'games.step1':      { default: '1. OYUN',                 more_english: 'GAME 1' },
    'games.step2':      { default: '2. OYUN',                 more_english: 'GAME 2' },
    'games.step3':      { default: '3. OYUN',                 more_english: 'GAME 3' },
    'games.todayneighborhoods': { default: 'Günün Mahalleleri',   more_english: "Today's Neighborhoods" },
    'games.congrats': { default: 'Tebrikler!', more_english: 'Congratulations!' },
    'games.share':     { default: 'Paylaş',     more_english: 'Share' },
    'tumcel.congrats':  { default: 'Tebrikler! Hepsini buldun!', more_english: 'Congratulations! You found them all!' },
    'bulmaca.congrats': { default: 'Tebrikler! Tamamladınız!',   more_english: 'Congratulations! You completed it!' },
  };

  let currentLang = readCached();
  const listeners = [];
  function onChange(cb) { if (typeof cb === 'function') listeners.push(cb); }
  function offChange(cb) {
    const i = listeners.indexOf(cb);
    if (i !== -1) listeners.splice(i, 1);
  }
  function emit() { listeners.forEach(cb => { try { cb(currentLang); } catch (e) { console.error(e); } }); }

  function readCached() {
    try { return localStorage.getItem(STORAGE_KEY) || 'default'; }
    catch (e) { return 'default'; }
  }
  function writeCached(v) {
    try { localStorage.setItem(STORAGE_KEY, v); } catch (e) { /* ignore */ }
  }

  function t(key) {
    const entry = STRINGS[key];
    if (!entry) return key;
    return entry[currentLang] || entry.default;
  }

  function applyToDOM(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      // Allow HTML for entries that contain markup (e.g. <strong>)
      if (val.indexOf('<') !== -1) el.innerHTML = val;
      else el.textContent = val;
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
  }

  function setLang(v) {
    if (!v) v = 'default';
    const changed = currentLang !== v;
    currentLang = v;
    writeCached(v);
    document.documentElement.setAttribute('data-lang', v);
    if (changed) { applyToDOM(); emit(); }
    return changed;
  }

  function isEnglish() { return currentLang === 'more_english'; }

  const TR_MONTHS = ['OCAK','ŞUBAT','MART','NİSAN','MAYIS','HAZİRAN',
    'TEMMUZ','AĞUSTOS','EYLÜL','EKİM','KASIM','ARALIK'];
  const EN_MONTHS = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE',
    'JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];

  // Turkish ablative suffix ('DAN/'DEN/'TAN/'TEN) for a year, matching how the
  // year is actually pronounced (e.g. 2026 -> "altı" -> 'DAN, 2023 -> "üç" -> 'TEN).
  function turkishYearSuffix(year) {
    const ones = ['bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'];
    const tens = ['on','yirmi','otuz','kırk','elli','altmış','yetmiş','seksen','doksan'];
    const n = ((year % 100) + 100) % 100;
    const onesDigit = n % 10;
    const tensDigit = Math.floor(n / 10);
    const lastWord = n === 0 ? 'bin' : (onesDigit === 0 ? tens[tensDigit - 1] : ones[onesDigit - 1]);
    const frontVowels = 'eiöü';
    const backVowels = 'aıou';
    const unvoiced = 'çkptsşhf';
    let lastVowel = null;
    for (let i = lastWord.length - 1; i >= 0; i--) {
      if (frontVowels.includes(lastWord[i]) || backVowels.includes(lastWord[i])) { lastVowel = lastWord[i]; break; }
    }
    const lastChar = lastWord[lastWord.length - 1];
    const isVowelEnd = frontVowels.includes(lastChar) || backVowels.includes(lastChar);
    const useT = !isVowelEnd && unvoiced.includes(lastChar);
    return (useT ? 'T' : 'D') + (frontVowels.includes(lastVowel) ? 'EN' : 'AN');
  }

  // "MART 2026'DAN BERİ ÜYE" / "MEMBER SINCE MARCH 2026" — used on public profile cards.
  function formatMemberSince(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    const year = d.getFullYear();
    const monthIdx = d.getMonth();
    if (isEnglish()) return `MEMBER SINCE ${EN_MONTHS[monthIdx]} ${year}`;
    return `${TR_MONTHS[monthIdx]} ${year}'${turkishYearSuffix(year)} BERİ ÜYE`;
  }

  // Date / time / countdown helpers
  function formatDate(date, opts) {
    const locale = isEnglish() ? 'en-US' : 'tr-TR';
    return new Date(date).toLocaleDateString(locale, opts);
  }
  function formatTime(date, opts) {
    const locale = isEnglish() ? 'en-US' : 'tr-TR';
    const merged = Object.assign({ hour: '2-digit', minute: '2-digit' }, opts || {});
    if (merged.hour12 == null) merged.hour12 = isEnglish();
    return new Date(date).toLocaleTimeString(locale, merged);
  }
  function formatWeekday(date, opts) {
    const locale = isEnglish() ? 'en-US' : 'tr-TR';
    return new Date(date).toLocaleDateString(locale, Object.assign({ weekday: 'long' }, opts || {}));
  }
  // "Yeni oyun 3 saat 12 dakika sonra"  /  "New puzzle in 3h 12m"
  function formatCountdown(hours, minutes, opts) {
    const o = opts || {};
    if (isEnglish()) {
      const prefix = o.prefixEn || 'New puzzle in';
      const h = hours > 0 ? `${hours}h ` : '';
      return `${prefix} ${h}${minutes}m`;
    }
    const prefix = o.prefixTr || 'Yeni sözcük';
    const h = hours > 0 ? `${hours} saat ` : '';
    return `${prefix} ${h}${minutes} dakika sonra`;
  }
  // Plain minutes countdown ("5 dakika" / "5 min")
  function formatMinutes(mins) {
    return isEnglish() ? `${mins} min` : `${mins} dakika`;
  }

  // "KADIKÖY EN İYİLERİ" / "KADIKÖY'S BEST" — neighborhood-filtered scoreboard title.
  function formatNeighborhoodBest(name) {
    return isEnglish() ? `${name}'S BEST` : `${name} EN İYİLERİ`;
  }

  // Sözcel result-popup subtitle: "Kelimeyi 3. tahminde buldunuz. +8 puan"
  function formatFoundInGuesses(guessNum, points) {
    return isEnglish()
      ? `You found the word on guess ${guessNum}. +${points} points`
      : `Kelimeyi ${guessNum}. tahminde buldunuz. +${points} puan`;
  }
  // Same, with the first-solver bonus line. tier is 'istanbul' or 'neighborhood'.
  function formatFoundInGuessesFirst(guessNum, basePts, bonusPts, totalPts, tier) {
    const label = tier === 'neighborhood'
      ? (isEnglish() ? 'district first-solver' : 'ilçe ilk çözücü')
      : (isEnglish() ? 'first-solver' : 'ilk çözücü');
    return isEnglish()
      ? `You found the word on guess ${guessNum}.<br><strong>+${basePts} points &nbsp;+&nbsp; ${bonusPts} ${label} bonus = ${totalPts} points</strong>`
      : `Kelimeyi ${guessNum}. tahminde buldunuz.<br><strong>+${basePts} puan &nbsp;+&nbsp; ${bonusPts} ${label} bonusu = ${totalPts} puan</strong>`;
  }
  // Loss subtitle: "Bugünkü kelime: KALEM — +2 puan"
  function formatTodaysWordPoints(word, points) {
    return isEnglish() ? `Today's word: ${word} — +${points} points` : `Bugünkü kelime: ${word} — +${points} puan`;
  }
  // Result-popup title: won / first-solver ('istanbul' or 'neighborhood' tier) / lost.
  function sozcelResultTitle(tier, won) {
    if (tier === 'istanbul') return isEnglish() ? "Istanbul's First Solver!" : "İstanbul'un İlk Çözücüsü!";
    if (tier === 'neighborhood') return isEnglish() ? "Your District's First Solver!" : 'İlçenin İlk Çözücüsü!';
    if (won) return t('games.congrats');
    return isEnglish() ? 'Better Luck Tomorrow' : 'Bugünlük Bu Kadar';
  }

  // ── The other direction: applied at once, stored behind it ──
  // The mirror of syncFromSupabase, for a caller that has nowhere of its
  // own to report a failed write into — the long press on project.html's
  // logo, which has a logo and no status line. The petek's preference row
  // keeps its own pessimistic write (profile-card.js's pickHivePref): it
  // sits beside a message line, so it can afford to wait for the update
  // to land and say so when it does not, and it saves the palette by the
  // same path.
  //
  // setLang first, deliberately: a member holding the phone is waiting
  // for the app to change, not for a round trip, and a write that never
  // lands still leaves this device on the language they asked for. The
  // next syncFromSupabase is what corrects a device whose write failed,
  // which is exactly what a signed-out reader gets anyway.
  async function saveToSupabase(sb, userId, v) {
    const changed = setLang(v);
    if (!sb || !userId) return changed;
    try {
      await sb.from('profiles').update({ language_pref: currentLang }).eq('id', userId);
    } catch (e) { /* stays applied locally; the next sync corrects it */ }
    return changed;
  }

  // The two values are a pair, so flipping is not a caller's arithmetic.
  function otherLang() { return isEnglish() ? 'default' : 'more_english'; }

  async function syncFromSupabase(sb, userId) {
    if (!sb || !userId) return;
    try {
      const { data } = await sb.from('profiles')
        .select('language_pref').eq('id', userId).maybeSingle();
      const v = (data && data.language_pref) || 'default';
      setLang(v);
    } catch (e) { /* keep cached value */ }
  }

  // Apply cached lang ASAP (before DOMContentLoaded if possible) to avoid flicker.
  document.documentElement.setAttribute('data-lang', currentLang);
  if (document.readyState !== 'loading') applyToDOM();
  else document.addEventListener('DOMContentLoaded', () => applyToDOM());

  // ── Turkish ablative, and HTML escaping ──
  // Both were declared in four page scripts apiece. The suffix is
  // localisation by any reading -- Turkish vowel harmony decides between
  // -dan/-den/-tan/-ten -- and escapeHtml is here for want of a better
  // shared home: it is needed on every page that builds markup from
  // strings, and a file of its own would be a tenth render-blocking
  // request for four lines.
  //
  // The four copies of escapeHtml had already drifted: three coerced with
  // String(s), so escapeHtml(null) rendered the literal text "null" and
  // escapeHtml(undefined) rendered "undefined". Tumcel's copy had been
  // fixed. This is that fixed one, which is why unifying them is a fix
  // rather than only a tidy-up.
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // "Kadıköy" -> "'den", "Bakırköy" -> "'den", "Fatih" -> "'ten".
  // Voicelessness decides d/t, the last vowel decides a/e.
  function ablative(name) {
    if (!name) return "'den";
    const lastChar = name.charAt(name.length - 1).toLowerCase();
    const voiceless = 'pçtkfhsş';
    const backVowels = 'aıou';
    let lastVowel = '';
    for (let i = name.length - 1; i >= 0; i--) {
      const c = name.charAt(i).toLowerCase();
      if ('aeıioöuü'.includes(c)) { lastVowel = c; break; }
    }
    const isBack = backVowels.includes(lastVowel);
    const isVoiceless = voiceless.includes(lastChar);
    if (isVoiceless && isBack) return "'tan";
    if (isVoiceless) return "'ten";
    if (isBack) return "'dan";
    return "'den";
  }

  global.I18N = {
    t, setLang, applyToDOM, isEnglish, otherLang, onChange, offChange,
    formatDate, formatTime, formatWeekday, formatCountdown, formatMinutes, formatMemberSince,
    formatNeighborhoodBest,
    formatFoundInGuesses, formatFoundInGuessesFirst, formatTodaysWordPoints, sozcelResultTitle,
    syncFromSupabase, saveToSupabase,
    escapeHtml, ablative,
    get lang() { return currentLang; },
  };
})(window);
