-- Alternatifbank resmi sayfasındaki bölüm başlığı "VOV Hesap Faiz Tablosu"
-- iken "VOV Hesap Faiz Oranları" olarak değişti. Parser'ın kullandığı tablo
-- sütunları aynı kaldı. Başlığa bağlı kırılgan marker yerine, hedef tablonun
-- zorunlu ve değişmeyen sütun başlığını kullanırız. Oran/bant/talep verisine
-- dokunulmaz.
update public.bank_sources bs
set page_marker_text = 'Avantajlı Tanışma Faizi',
    notes = 'Yalnızca "VOV Hesap Faiz Oranları" tablosundaki TL satırları (Döviz Cinsi=TL) kullanılır; USD/EUR/XAU satırları ve sayfa üstündeki tek oranlı reklam kutusu kullanılmaz. Oran = "Avantajlı Tanışma Faizi" sütunu (Standart Faiz Oranı kullanılmaz). Vadesiz tutar = "Vadesiz Hesapta Kalan Tutar" aynı satırdan. Marker, bölüm başlığı yerine hedef tablonun zorunlu sütun başlığıdır.',
    updated_at = now()
from public.banks b
where bs.bank_id = b.id
  and b.name = 'Alternatifbank'
  and (
    bs.page_marker_text is distinct from 'Avantajlı Tanışma Faizi'
    or bs.notes is distinct from 'Yalnızca "VOV Hesap Faiz Oranları" tablosundaki TL satırları (Döviz Cinsi=TL) kullanılır; USD/EUR/XAU satırları ve sayfa üstündeki tek oranlı reklam kutusu kullanılmaz. Oran = "Avantajlı Tanışma Faizi" sütunu (Standart Faiz Oranı kullanılmaz). Vadesiz tutar = "Vadesiz Hesapta Kalan Tutar" aynı satırdan. Marker, bölüm başlığı yerine hedef tablonun zorunlu sütun başlığıdır.'
  );

do $$
begin
  if not exists (
    select 1
    from public.bank_sources bs
    join public.banks b on b.id = bs.bank_id
    where b.name = 'Alternatifbank'
      and bs.page_marker_text = 'Avantajlı Tanışma Faizi'
  ) then
    raise exception 'Alternatifbank source marker güncellenemedi';
  end if;
end;
$$;
