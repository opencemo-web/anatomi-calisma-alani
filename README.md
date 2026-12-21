# Anatomi Ders Alanı

Anatomi çalışma sitesi: 5 ders PDF'inin 579 sayfası, PDF ile
birlikte 3D anatomi modeli (iskelet, kaslar, baş-boyun, atlas),
PDF terimine dokununca 3D'de turkuaz seçim (alt bölgede ana
kemik kırmızı), 3D'den seçince PDF'de vurgulanan terim, çark
gibi kayan küçük sayfa görünümleri, şeffaf geri/ileri
butonları ve PDF menüsü. iPhone'da Safari → Paylaş → Ana Ekrana
Ekle ile uygulama gibi kurulur; ilk açılışta her şey cihaza
indirilince çevrimdışı da çalışır.

Paket tarihi: 21 Aralık 2026 06:27

## GitHub Pages ile yayınlama

1. Bu ZIP'i bir klasöre çıkar.
2. GitHub'da yeni bir depo oluştur ve klasörün **içeriğini**
   (index.html depo kökünde olacak şekilde) gönder:

   ```bash
   git init
   git add .
   git commit -m "Anatomi ders alanı"
   git branch -M main
   git remote add origin https://github.com/KULLANICI/DEPO.git
   git push -u origin main
   ```

   Not: `pdf/06-Boyun-Kaslari.pdf` yaklaşık 35 MB'dır. GitHub'ın
   tarayıcıdan dosya yükleme sınırı 25 MB olduğu için sürükleyip
   bırakma yerine yukarıdaki gibi `git push` kullan.
3. Depoda **Settings → Pages** bölümüne gir; kaynak olarak
   `main` dalını ve kök klasörü (`/`) seçip kaydet.
4. Birkaç dakika içinde site
   `https://KULLANICI.github.io/DEPO/` adresinde açılır.

Kurulum ve derleme yoktur; `.nojekyll` dosyası Pages'in
dosyaları aynen sunmasını sağlar. Bağlantıyı açan herkes giriş
yapmadan, bir şey indirmeden telefon veya bilgisayardan kullanır.

## İçindekiler

| Yol | İçerik |
|---|---|
| `index.html` | Site (PWA: ana ekrana ekleme + çevrimdışı) |
| `alan.js` / `alan.css` | Ders alanının arayüzü: PDF + 3D + terim seçimi |
| `veri.js` | Sayfa, terim koordinatı ve 3D seçim verisi |
| `sayfalar/` | 579 slayt görseli |
| `modeller/` | 4 adet 3D model: iskelet, kaslar, baş-boyun, atlas |
| `pdf/` | 5 orijinal ders PDF'i (579 sayfa) |
| `model-kimlik.json` | Model kaydı, sistem sınıflandırması, 3D eşleştirme tanımları |
| `icindekiler.json` | Her dosya ve boyutu; eksik varsa listesi |
| `lisanslar.txt` | Kaynak, atıf ve lisanslar |
| `OKU-BENI.txt` | Ayrıntılı Türkçe açıklama |

## Kaynak ve lisanslar

- Slaytlar ve PDF'ler: Cemal'in ders sunumları.
- `iskelet.glb`, `kaslar.glb`: BodyParts3D, © The Database Center
  for Life Science, CC BY 4.0 (human-autonomy üzerinden).
- `atlas.glb`: open-anatomy-3d, CC BY 4.0 (BodyParts3D CC BY 4.0,
  HRA/HuBMAP CC BY 4.0 ve MakeHuman CC0 içerir).
- `bas-boyun.glb`: Z-Anatomy, CC BY-SA 4.0; BodyParts3D
  CC-BY-SA 2.1 Japan.
- Caveat yazı tipi: SIL Open Font License 1.1.

Ayrıntılar `lisanslar.txt` dosyasında.
