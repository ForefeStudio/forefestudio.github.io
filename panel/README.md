# Oyun paneli: Google Play Console verisi

`index.html` paneli, yanında `play-stats.js` dosyası varsa **gerçek Play Console verisiyle**,
yoksa örnek veriyle açılır. `play-stats.js` dosyasını `play_stats.py` betiği üretir.

## Play Console'dan ne gelir, ne gelmez?

| Gelir (oyun başına, günlük) | Gelmez |
|---|---|
| Toplam indirme, aktif cihaz | Oyunu açanlar / şu an oyunda olanlar → Firebase |
| Günlük indirme ve kaldırma | Reklam tıklaması, hangi reklam → AdMob |
| | Kazanç (₺) → AdMob |

Play Console verisi **günlük** gelir ve genelde **1–2 gün gecikmelidir**. Saatlik veya anlık değildir.

Menü adları Play Console'un dil ayarına göre biraz farklı görünebilir; parantez içinde İngilizce adları var.

## Yol A: Kurulumsuz (elle indirilen CSV)

1. Play Console → **Raporları indir → İstatistikler** (*Download reports → Statistics*).
2. Rapor türü olarak **Yüklemeler (Installs)** seç, ay ve oyun seçip indir. Dosya adları
   `installs_<paket>_<YYYYAA>_overview.csv` biçimindedir. Son 3–4 ayı indir.
3. Hepsini bir klasöre koy, sonra çalıştır:

```
pip install google-cloud-storage      # Yol A için gerekmez, Yol B için gerekir
python play_stats.py --local indirilen_klasor --names oyunlar.json
```

## Yol B: Otomatik (servis hesabı ile Cloud Storage'dan)

Tek seferlik kurulum:

1. **Google Cloud Console** → bir proje seç ya da oluştur → *IAM ve Yönetici → Hizmet hesapları* →
   yeni hizmet hesabı oluştur → *Anahtarlar → Anahtar ekle → JSON*. İnen dosyayı
   (ör. `servis-hesabi.json`) güvenli bir yere koy. **Kimseyle paylaşma, depoya ekleme.**
2. **Play Console** → *Kullanıcılar ve izinler → Yeni kullanıcı davet et* (*Users and permissions → Invite new users*) → hizmet hesabının
   e-posta adresini (`...@...iam.gserviceaccount.com`) yaz → *Hesap izinleri* altında yalnızca
   **"Uygulama bilgilerini görüntüleme ve toplu raporları indirme (salt okunur)"**
   (*View app information and download bulk reports (read-only)*) iznini ver.
   İznin etkinleşmesi 24 saate kadar sürebilir.
3. **Kova adını bul:** Play Console → *Raporları indir → İstatistikler* → **Cloud Storage URI'sini kopyala** (*Copy Cloud Storage URI*).
   `gs://pubsite_prod_rev_0123456789/stats/installs/` gibi bir adres verir. Kova adı
   `pubsite_prod_rev_0123456789` kısmıdır.

Çalıştırma:

```
pip install google-cloud-storage
python play_stats.py --bucket pubsite_prod_rev_0123456789 --key C:\yol\servis-hesabi.json --names oyunlar.json
```

Sürekli güncel kalsın istersen sonuna `--watch 60` ekle: betik açık kaldıkça saatte bir yeniden çeker.
Panel açıksa yeni veriyi 5 dakika içinde kendiliğinden yükler.

## Oyun adları

Play Console dosyalarında sadece paket adı (`com.firma.oyun`) bulunur. Panelde oyunların adını
görmek için `oyunlar.ornek.json` dosyasını `oyunlar.json` adıyla kopyala ve 9 oyununu yaz.

## Paneli açmak

`index.html` ile `play-stats.js` aynı klasörde olmalı. `index.html` dosyasına çift tıkla.

## Gizlilik

`play-stats.js` gerçek indirme verini içerir. Bu depo herkese açık bir GitHub Pages sitesi
olduğu için `play-stats.js`, `oyunlar.json` ve anahtar dosyaları `.gitignore` ile depodan hariç
tutulur. Bunları siteye yükleme.
