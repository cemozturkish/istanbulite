// ══════════════════════════════════════════════════════════════
// app-update.js — the forced update gate for the iOS app.
//
// Inside the app (Capacitor, native) it reads the LIVE site's
// app-version.json and compares `ios.min_build` with this binary's build
// number (CFBundleVersion, from @capacitor/app's App.getInfo()). Below
// the minimum, a full-screen sheet covers the app with one button to the
// App Store, and nothing behind it can be reached. It checks on launch
// and again every time the app comes back to the foreground, so a phone
// that kept the app open for days is still caught.
//
// The file is read from istanbulite.net, not from the bundle: the copy
// inside an old app never changes, the one on the site does. To force an
// update, raise `ios.min_build` in app-version.json and merge it -- but
// ONLY once that build is live on the App Store, or members are sent to
// a store page that still has the old one.
//
// Fails open: offline, a bad file, a missing plugin -- the member gets in.
// On the web it does nothing at all.
// ══════════════════════════════════════════════════════════════
(function (global) {
  const CONFIG_URL = 'https://istanbulite.net/app-version.json';
  const STORE_URL = 'https://apps.apple.com/tr/app/istanbulite/id6794325557?l=tr';
  const ROOT_ID = 'ist-update-gate';

  function appPlugin() {
    const C = global.Capacitor;
    if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
    return (C.Plugins && C.Plugins.App) || null;
  }

  function english() {
    try { return !!(global.I18n && global.I18n.lang === 'more_english'); } catch (_) { return false; }
  }

  function show(cfg) {
    if (document.getElementById(ROOT_ID)) return;
    const en = english();
    const ios = cfg.ios || {};
    const storeUrl = ios.store_url || STORE_URL;
    const title = en ? 'A new version is out' : 'Yeni sürüm çıktı';
    const body = (en ? ios.message_en : ios.message_tr) ||
      (en ? 'Update Istanbulite from the App Store to keep using it.'
          : 'Istanbulite\'i kullanmaya devam etmek için App Store\'dan güncelle.');
    const btn = en ? 'Update' : 'Güncelle';

    const root = document.createElement('div');
    root.id = ROOT_ID;
    root.setAttribute('role', 'alertdialog');
    root.setAttribute('aria-modal', 'true');
    root.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:2147483647',
      'display:flex', 'flex-direction:column', 'align-items:center', 'justify-content:center',
      'gap:18px', 'padding:32px', 'text-align:center',
      'background:var(--map-page,#ffffff)', 'color:var(--map-ink,#000000)',
      'font-family:var(--font-ui,-apple-system,BlinkMacSystemFont,sans-serif)',
      'touch-action:none',
    ].join(';');
    root.innerHTML =
      '<div style="font-size:22px;font-weight:700;letter-spacing:.02em"></div>' +
      '<div style="font-size:16px;line-height:1.45;max-width:320px;opacity:.85"></div>' +
      '<a style="margin-top:8px;padding:14px 34px;border:2px solid currentColor;' +
      'font-weight:700;font-size:16px;letter-spacing:.08em;text-transform:uppercase;' +
      'color:inherit;text-decoration:none"></a>';
    root.children[0].textContent = title;
    root.children[1].textContent = body;
    const a = root.children[2];
    a.textContent = btn;
    a.href = storeUrl;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      // WKWebView hands an apps.apple.com link to the App Store app.
      global.location.href = storeUrl;
    });
    // Nothing underneath takes a touch or a key while the gate stands.
    ['touchstart', 'touchmove', 'wheel', 'keydown'].forEach((t) =>
      root.addEventListener(t, (e) => { if (e.target !== a) e.stopPropagation(); }, { passive: true }));
    (document.body || document.documentElement).appendChild(root);
    try { document.body.style.overflow = 'hidden'; } catch (_) {}
  }

  function hide() {
    const el = document.getElementById(ROOT_ID);
    if (el) el.remove();
  }

  async function check() {
    const App = appPlugin();
    if (!App) return;
    try {
      const info = await App.getInfo();
      const build = parseInt(info && info.build, 10);
      if (!build) return;
      const res = await fetch(CONFIG_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const cfg = await res.json();
      const min = parseInt(cfg && cfg.ios && cfg.ios.min_build, 10);
      if (min && build < min) show(cfg); else hide();
    } catch (e) {
      console.warn('[update gate]', e && e.message);
    }
  }

  function start() {
    const App = appPlugin();
    if (!App) return;
    check();
    try {
      App.addListener('appStateChange', (s) => { if (s && s.isActive) check(); });
    } catch (_) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  global.IstUpdateGate = { check };
})(window);
