const CACHE = 'anatomi-cevrimdisi-v28';
const CORE = /\/(index\.html|alan\.js|canli-ders\.js|alan\.css|veri\.js|manifest\.webmanifest)$/;
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./index.html','./alan.js','./canli-ders.js','./alan.css','./veri.js','./manifest.webmanifest','./ikon-192.png','./ikon-512.png','./ikon-180.png']).catch(() => {}))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const isCore = CORE.test(url.pathname) || e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (isCore) {
      // Cekirdek dosyalar: agdan oncelikli (2,5 sn zaman asimi), yoksa onbellek.
      // Boylece yeni surum ilk acilista gelir; cevrimdisi indirme silinmez
      // (onbellek adi ayni kalir, sayfa/modeller cache-first devam eder).
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 2500);
        const res = await fetch(e.request, { signal: ctrl.signal, cache: 'no-cache' });
        clearTimeout(t);
        if (res.ok) { c.put(e.request, res.clone()); return res; }
        if (hit) return hit;
        return res;
      } catch (err) {
        if (hit) return hit;
        if (e.request.mode === 'navigate') { const idx = await c.match('./index.html'); if (idx) return idx; }
        throw err;
      }
    }
    if (hit) return hit;
    try { const res = await fetch(e.request); if (res.ok) c.put(e.request, res.clone()); return res; }
    catch (err) { if (e.request.mode === 'navigate') { const idx = await c.match('./index.html'); if (idx) return idx; } throw err; }
  }));
});
