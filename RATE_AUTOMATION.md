# Günlük oran otomasyonu

Tek üretim zamanlayıcısı Supabase Cron’dur (Türkiye saati): 09.00 ana kontrol,
gerekirse 09.10 tekrar; 09.30 ve 09.40 yalnızca çözülmemiş sorunların telefon
bildirimi. Mac, Codex veya bir yapay zekâ çağrısı oran işine katılmaz.
GitHub Actions kod değişikliklerinde regresyon testi çalıştırır; ikinci bir
üretim zamanlayıcısı değildir. GitHub Pages uygulama dosyalarını sunar.

Kaynak okuma en fazla üç istek ve toplam 40 saniye ile sınırlıdır.
Resmî alternatifler sabit ürün/adres eşlemeleridir. Erişim reddinde
alternatif kullanılmaz. Yeni oran veya bant yalnızca iki resmî okumada
aynı kurallar ve sınırlar doğrulandığında, veritabanında tek işlemle
yayımlanır. Başarısız okumada kayıtlı değerler korunur.

Hesaplama ekranı ayrı bir salt okunur sorguyla en son tamamlanan kontrolü
gösterir. Günlük kontrolün ve tekrarın bitmesi için 09.20'ye kadar önceki
çevrime tolerans tanınır. Kaynak doğrulanmadıysa kayıtlı değer, veritabanına
da erişilmediyse yerel yedek kullanıldığı açıkça yazılır.

Teslim doğrulaması için Cron görev adlarına değil, gerçek
`rate_check_runs` satırlarına, kaynak bulgularına ve bildirim teslim
kayıtlarına bakın. Telefon bildirimi ancak yönetici telefonundan abonelik
açıldıktan ve gerçek bir teslim görüldükten sonra yerel yedeğin yerini
alabilir.
