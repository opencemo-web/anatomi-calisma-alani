// Canli ders senkronu (REST yoklama). Oda kodu yoksa hicbir sey yapmaz;
// baglanti koparsa uygulama eskisi gibi calismaya devam eder.
// Arayuze hicbir sey eklemez, hata yazisi gostermez.
// Durum iki ayri satirda tutulur: <oda>-ogretmen ve <oda>-ogrenci.
(function () {
  'use strict';
  var SUPABASE_URL = 'https://qdbcljgnwfnajpwgpcov.supabase.co';
  var PUBLISHABLE_KEY = 'sb_publishable_VbUwOZ5zAs0taoaWepwfLw_l2YL40bT';
  var YOKLAMA_MS = 250;          // ogretmen yoklamasi (anlik vurgu)
  var OGRENCI_YOKLAMA_MS = 800;  // ogrenci durumu yerel kontrolu

  // Oda kodu: link parametresi > localStorage > cerez.
  // iOS ana ekran uygulamasi Safari'den ayri depolama kullanir; localStorage
  // simgeden acilista bos olur ve manifest start_url oda parametresini
  // tasimaz. Ancak iOS 17.2+ ana ekrana eklerken Safari cerezlerini
  // uygulamaya kopyalar; bu yuzden kod cerezde de saklanir. Boylece ozel
  // link Safari'de acilip ana ekrana eklenince senkron simgeden de calisir.
  var ODA_RE = /^[A-Za-z0-9_-]{12,64}$/;
  function cerezOku() {
    var m = document.cookie.match(/(?:^|;\s*)anatomi-oda=([^;]*)/);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function odaSakla(kod) {
    try { window.localStorage.setItem('anatomi-oda', kod); } catch (e) {}
    try {
      var yol = window.location.pathname.replace(/[^/]*$/, '') || '/';
      document.cookie = 'anatomi-oda=' + encodeURIComponent(kod) +
        '; max-age=31536000; path=' + yol + '; SameSite=Lax' +
        (window.location.protocol === 'https:' ? '; Secure' : '');
    } catch (e) {}
  }
  var oda = null;
  try {
    var q = new URLSearchParams(window.location.search).get('oda');
    if (q && ODA_RE.test(q)) oda = q;
    if (!oda) { var ls = window.localStorage.getItem('anatomi-oda'); if (ls && ODA_RE.test(ls)) oda = ls; }
    if (!oda) { var ck = cerezOku(); if (ck && ODA_RE.test(ck)) oda = ck; }
    if (oda) odaSakla(oda); // her acilista tazele (cerez koprusu)
  } catch (e) {}
  if (!oda) return;
  if (!window.__CANLI_DERS__ || !window.fetch) return;

  var api = window.__CANLI_DERS__;
  var ogretmenSatiri = oda + '-ogretmen';
  var ogrenciSatiri = oda + '-ogrenci';
  var sonBilinen = null;      // ogrencinin bilinen durumu {pdf,page,focus}
  var beklenen = null;        // ogretmenden gelen, yankisi gonderilmeyecek durum
  var beklenenBitis = 0;
  var sonOgretmenSeq = null;  // uygulanan son ogretmen durumu kimligi
  var ilkOkuma = true;
  var sonNabiz = 0;           // ogrenci nabiz yazimi (10 sn)
  var sonOgretmenDurum = null;
  var yazmaSuruyor = false, yazilacak = null;
  var ogretmenYoklamaSuruyor = false; // ust uste istek binmesini engeller
  var kuyrukZamanlayici = null;       // sirali terim kuyrugu zamanlayicisi
  var kuyrukKimligi = 0;              // yeni komut eski kuyrugu iptal eder

  function rpc(ad, govde) {
    return window.fetch(SUPABASE_URL + '/rest/v1/rpc/' + ad, {
      method: 'POST',
      headers: { 'apikey': PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(govde),
      cache: 'no-store'
    }).then(function (r) {
      if (!r.ok) throw new Error('rpc');
      return r.json();
    });
  }

  function durumOku() {
    return api.getState({ slim: true }).then(function (s) {
      return { pdf: s.pdf, page: s.page, focus: (s.model3d && s.model3d.focus) || null };
    }).catch(function () { return null; });
  }

  function ayni(a, b) {
    return a && b && a.pdf === b.pdf && a.page === b.page && (a.focus || null) === (b.focus || null);
  }

  // Ogrenci durumunu kendi satirina yaz (ogretmen satirina dokunmaz).
  function ogrenciYaz(d, event) {
    yazilacak = { pdf: d.pdf, page: d.page, term: d.focus, event: event, ts: Date.now() };
    if (yazmaSuruyor) return;
    yazmaSuruyor = true;
    (function gonder() {
      var g = yazilacak; yazilacak = null;
      rpc('ders_durumu_yaz', { p_oda: ogrenciSatiri, p_durum: g })
        .catch(function () {})
        .then(function () {
          if (yazilacak) gonder();
          else yazmaSuruyor = false;
        });
    })();
  }

  // Ogrencinin kendi sayfa/terim degisikligini yakala.
  function ogrenciYokla() {
    durumOku().then(function (d) {
      if (!d) return;
      if (!sonBilinen) {
        sonBilinen = d;
        ogrenciYaz(d, 'ogrenci-katildi');
        return;
      }
      if (ayni(d, sonBilinen)) {
        if (Date.now() - sonNabiz > 10000) { sonNabiz = Date.now(); ogrenciYaz(d, 'ogrenci-nabiz'); }
        return;
      }
      var onceki = sonBilinen;
      sonBilinen = d;
      if (beklenen && Date.now() < beklenenBitis && ayni(d, beklenen)) return; // yanki
      var event = (d.pdf !== onceki.pdf || d.page !== onceki.page) ? 'ogrenci-sayfa' : 'ogrenci-terim';
      ogrenciYaz(d, event);
    });
  }

  function kuyrukIptal() {
    kuyrukKimligi++;
    if (kuyrukZamanlayici) { window.clearTimeout(kuyrukZamanlayici); kuyrukZamanlayici = null; }
  }

  function terimUygula(term) {
    beklenenBitis = Date.now() + 5000;
    api.select({ structure: String(term), findInPdf: true }).then(function () {
      return durumOku();
    }).then(function (s) { if (s) { beklenen = s; beklenenBitis = Date.now() + 5000; } })
      .catch(function () {});
  }

  // Sirali terim kuyrugu: ilk terim hemen, sonrakiler aralikla yanar.
  // Uygulama kuyrugun ortasinda acilirsa gecen sureye gore dogru terimden baslar.
  function siraUygula(d) {
    var terimler = (d.terms || []).filter(function (t) { return typeof t === 'string' && t.trim(); }).slice(0, 100);
    if (!terimler.length) return;
    var aralik = Math.min(30000, Math.max(500, Number(d.aralik_ms) || 4000));
    var kimlik = ++kuyrukKimligi;
    var bas = 0, ilkGecikme = 0;
    if (d.ts) {
      var gecen = Date.now() - Number(d.ts);
      if (gecen > aralik) {
        bas = Math.floor(gecen / aralik);
        if (bas >= terimler.length) return; // kuyruk coktan bitmis
        ilkGecikme = aralik - (gecen % aralik);
      }
    }
    var i = bas;
    function adim() {
      if (kimlik !== kuyrukKimligi) return; // yeni komut geldi, kuyruk iptal
      terimUygula(terimler[i]);
      i++;
      if (i < terimler.length) kuyrukZamanlayici = window.setTimeout(adim, aralik);
      else kuyrukZamanlayici = null;
    }
    if (ilkGecikme > 0) {
      terimUygula(terimler[i]); i++;
      if (i < terimler.length) kuyrukZamanlayici = window.setTimeout(adim, ilkGecikme);
    } else adim();
  }

  function ogretmenUygula(d) {
    kuyrukIptal(); // her yeni komut eski kuyrugu durdurur
    beklenenBitis = Date.now() + 5000;
    if (Array.isArray(d.terms) && d.terms.length) {
      siraUygula(d);
    } else if (d.term) {
      terimUygula(d.term);
    } else if (d.pdf && d.page) {
      beklenen = { pdf: String(d.pdf), page: Number(d.page), focus: null };
      api.setPage({ pdf: beklenen.pdf, page: beklenen.page }).catch(function () {});
    }
  }

  // Ogretmen satirini yokla; degismisse uygula.
  function ogretmenYokla() {
    if (ogretmenYoklamaSuruyor) return; // onceki bitmeden yeni istek yok
    ogretmenYoklamaSuruyor = true;
    rpc('ders_durumu_oku', { p_oda: ogretmenSatiri }).then(function (d) {
      if (!d || typeof d !== 'object') return;
      var kimlik = d.seq != null ? String(d.seq) : (d.ts != null ? String(d.ts) : null);
      if (kimlik === null) { ilkOkuma = false; return; }
      if (kimlik === sonOgretmenSeq) {
        // Taze ogretmen durumu ekranda degilse tekrar uygula (acilis yarisini
        // ve arka planda uyuyan zamanlayicilari telafi eder). 2 dk sonra
        // ogrencinin kendi sayfasiyla savasmaz.
        ilkOkuma = false;
        if (d.ts && Date.now() - Number(d.ts) < 2 * 60 * 1000 && !d.term && d.pdf && d.page) {
          durumOku().then(function (s) {
            if (s && (String(s.pdf) !== String(d.pdf) || Number(s.page) !== Number(d.page))) ogretmenUygula(d);
          });
        }
        return;
      }
      sonOgretmenDurum = d;
      var oncekiSeq = sonOgretmenSeq;
      sonOgretmenSeq = kimlik;
      if (ilkOkuma) {
        ilkOkuma = false;
        // Acilista yalnizca taze (son 10 dk) ogretmen durumu uygulanir;
        // eski dersin durumu ekrani ziplatmaz.
        if (!d.ts || Date.now() - Number(d.ts) > 10 * 60 * 1000) return;
      }
      if (oncekiSeq === null && !d.ts) return;
      ogretmenUygula(d);
    }).catch(function () { /* sessiz: sonraki yoklamada tekrar */ })
      .then(function () { ogretmenYoklamaSuruyor = false; });
  }

  window.setInterval(ogretmenYokla, YOKLAMA_MS);
  window.setInterval(ogrenciYokla, OGRENCI_YOKLAMA_MS);
  // iOS arka planda zamanlayicilari uyutur; one donunce hemen yokla.
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { ogretmenYokla(); ogrenciYokla(); }
  });
  window.addEventListener('focus', function () { ogretmenYokla(); ogrenciYokla(); });
  ogretmenYokla();
  ogrenciYokla();
})();
