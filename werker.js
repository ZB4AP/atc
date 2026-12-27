/* Laat het spel ook zonder internet starten. Altijd eerst het net, zodat een update meteen binnenkomt; pas zonder verbinding de bewaarde versie. */
const LA = 'atc';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\.php|\/spraak\/|beheer/.test(u.pathname)) return;
  e.respondWith((async () => {
    const la = await caches.open(LA);
    try {
      const r = await fetch(e.request);
      if (r.ok && r.status === 200) { const kopie = r.clone(); e.waitUntil((async () => { if (u.search.startsWith('?v=')) for (const k of await la.keys()) { const q = new URL(k.url); if (q.pathname === u.pathname && q.search !== u.search) await la.delete(k); } await la.put(e.request, kopie); })()); }
      return r;
    } catch (f) { const r = await la.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }); if (r) return r; throw f; }
  })());
});
