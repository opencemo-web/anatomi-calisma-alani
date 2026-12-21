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
    if (hit && isCore) {
      // Cekirdek dosyalar: once onbellekten aninda ac, arka planda guncelle.
      // Boylece yayinlanan hiz/duzeltme, cevrimdisi indirme silinmeden cihaza ulasir.
      e.waitUntil(fetch(e.request).then((res) => { if (res.ok) return c.put(e.request, res.clone()); }).catch(() => {}));
      return hit;
    }
    if (hit) return hit;
    try { const res = await fetch(e.request); if (res.ok) c.put(e.request, res.clone()); return res; }
    catch (err) { if (e.request.mode === 'navigate') { const idx = await c.match('./index.html'); if (idx) return idx; } throw err; }
  }));
});
