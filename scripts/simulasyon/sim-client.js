// Loaded first in every app page of the simulation (build.cjs puts it
// there). It hands the page what the simulator holds instead of the real
// thing: the clock, the storage, the database and the share sheet. The
// app's own files are untouched.
(function () {
  let host = null;
  for (let w = window; ; w = w.parent) {
    try { if (w.IstSim) { host = w.IstSim; break; } } catch (e) { break; }
    if (w === w.parent) break;
  }
  if (!host) { document.documentElement.textContent = 'Simülasyon bulunamadı.'; return; }

  // The phone it is on: what the notch and the home indicator take, and
  // whether this is the app (its own class, no browser bars) or the website.
  if (host.phone) {
    const R = document.documentElement.style;
    R.setProperty('--sim-top', host.phone.top + 'px'); R.setProperty('--sim-bottom', host.phone.bottom + 'px');
    if (host.phone.app) window.Capacitor = { isNativePlatform: () => false, Plugins: {} };
  }

  // The clock runs, but from the scenario's own moment.
  const Real = Date;
  const off = () => host.offset;
  class SimDate extends Real {
    constructor(...a) { if (a.length) super(...a); else super(Real.now() + off()); }
    static now() { return Real.now() + off(); }
  }
  window.Date = SimDate;

  // Storage belongs to the simulated phone, never to this browser.
  Object.defineProperty(window, 'localStorage', { value: host.local, configurable: true });
  Object.defineProperty(window, 'sessionStorage', { value: host.session, configurable: true });

  window.supabase = { createClient: () => host.client };
  const realFetch = window.fetch.bind(window);
  const json = (v) => Promise.resolve(new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json' } }));
  window.fetch = (url, opts) => {
    const u = String((url && url.url) || url);
    if (u.includes('/rest/v1/site_palette')) return json([{ overrides: window.__simPalette || null }]);
    if (u.includes('app-version.json')) return json({ ios: { min_build: 0 } });   // no "Neler değişti?" page
    if (/supabase\.co|tdk|sozluk\.gov/.test(u)) return Promise.reject(new TypeError('simulation: offline'));
    return realFetch(url, opts);
  };

  // The share sheet: "sent", and a friend opens the link a moment later.
  try {
    Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { host.shared(d); return Promise.resolve(); } });
  } catch (e) { /* the clipboard path, then */ }

  // Jumping to one card skips the rising sea; a full start plays it.
  if (host.fast) {
    let LS;
    Object.defineProperty(window, 'LoadingScreen', {
      configurable: true,
      get() { return LS; },
      set(v) {
        LS = Object.assign({}, v, { start(fin) {
          return () => { const o = document.getElementById('loading-overlay'); if (o) o.style.display = 'none'; if (fin) fin(); };
        } });
      },
    });
  }
  // A phone draws no scrollbar track down its side; a desktop browser does.
  const bare = document.createElement('style');
  bare.textContent = 'html, body { scrollbar-width: none !important; } ::-webkit-scrollbar { display: none; }';
  document.documentElement.appendChild(bare);
  window.addEventListener('error', (e) => host.log && host.log(e.message));
  if (/project\.html/.test(location.pathname) || document.currentScript.dataset.page === 'project') {
    window.addEventListener('load', () => host.appLoaded(window));
  }
})();
