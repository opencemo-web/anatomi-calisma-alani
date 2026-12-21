// Anatomi çevrimdışı önbelleği.
// Önbellek adı bilerek v28'de sabit: Cemal'in cihazına indirdiği
// dosyalar sürüm değişince silinmez.
// Çekirdek dosyalar ağdan öncelikli (bayat kopya boyut kontrolünde
// takılıp "indirilemedi" hatasına yol açıyordu), sayfa görselleri ve
// modeller önbellekten öncelikli. icindekiler.json hiç önbelleklenmez.
const CACHE = 'anatomi-cevrimdisi-v28';
const CEKIRDEK = ['./index.html', './alan.js', './alan.css', './veri.js', './manifest.webmanifest', './ikon-192.png', './ikon-512.png', './ikon-180.png'];
const AGDAN_ONCE = /\/(index\.html|alan\.js|alan\.css|veri\.js|manifest\.webmanifest)$/;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CEKIRDEK)).catch(() => {}));
});

self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Dosya listesi her zaman taze alınır; bayat liste yanlış boyut
  // beklentisiyle indirmeyi sonsuza kadar eksik gösteriyordu.
  if (url.pathname.endsWith('/icindekiler.json')) return;
  const yenile = url.searchParams.has('yenile');
  const anahtar = yenile ? url.origin + url.pathname : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (!yenile && !AGDAN_ONCE.test(url.pathname)) {
      const hit = await cache.match(anahtar, { ignoreSearch: true });
      if (hit) return hit;
    }
    try {
      const res = await fetch(e.request);
      if (res.ok && !url.pathname.includes('/pdf/')) {
        try { await cache.put(anahtar, res.clone()); } catch (err) {}
      }
      return res;
    } catch (err) {
      const hit = await cache.match(anahtar, { ignoreSearch: true });
      if (hit) return hit;
      if (e.request.mode === 'navigate') {
        const idx = await cache.match('./index.html');
        if (idx) return idx;
      }
      throw err;
    }
  })());
});
