-- KAP 1700589: aynı kuruluşun ticaret unvanı 19.11.2026'da değişti.
-- Ürünün kimliği, resmî oran sayfası ve bağlı veriler değişmez. Yeni
-- hadibank.com.tr ürün adresi doğrulanana kadar çalışan kaynak korunur.
update public.banks
set name = 'Hadi Katılım Bankası'
where name = 'TOM Bank';
