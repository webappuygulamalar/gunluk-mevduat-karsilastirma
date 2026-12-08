-- Resmi kaynaklardan iki eslesen okuma, 2026-12-08 (Istanbul).
-- Hoş geldin/özel müşteri/ek ürün oranları bu katalogda yoktur.
do $standard_catalog$
declare
  v_release constant text := 'standard_catalog_20261208';
  v_data constant jsonb := $verified$
[
  {
    "name": "DenizBank Kaptan Hesap",
    "previous": null,
    "url": "https://www.denizbank.com/hesap/kaptan",
    "column": "Standart Faiz Oranı (91. gün ve sonrası)",
    "note": "Standart oran. Faiz bandı vadesiz düşüldükten sonra kalan tutara göre seçilir.",
    "bands": [
      {
        "alt_limit": 20000,
        "ust_limit": 99999.99,
        "vadesizde_kalacak": 10000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 100000,
        "ust_limit": 249999.99,
        "vadesizde_kalacak": 20000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000,
        "ust_limit": 499999.99,
        "vadesizde_kalacak": 40000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000,
        "ust_limit": 749999.99,
        "vadesizde_kalacak": 70000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 750000,
        "ust_limit": 999999.99,
        "vadesizde_kalacak": 100000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000,
        "ust_limit": 1499999.99,
        "vadesizde_kalacak": 125000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1500000,
        "ust_limit": 1999999.99,
        "vadesizde_kalacak": 150000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2000000,
        "ust_limit": 2999999.99,
        "vadesizde_kalacak": 200000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3000000,
        "ust_limit": 4999999.99,
        "vadesizde_kalacak": 300000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 5000000,
        "ust_limit": 7499999.99,
        "vadesizde_kalacak": 600000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 7500000,
        "ust_limit": 9999999.99,
        "vadesizde_kalacak": 900000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 10000000,
        "ust_limit": 14999999.99,
        "vadesizde_kalacak": 1250000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 15000000,
        "ust_limit": 20000000,
        "vadesizde_kalacak": 1750000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "Burgan Bank ON Hesap",
    "previous": null,
    "url": "https://on.com.tr/hesaplar/on-hesap",
    "column": "Faiz Oranı (standart)",
    "note": "ON Extra / Plus ek faizi dahil değildir.",
    "bands": [
      {
        "alt_limit": 10500,
        "ust_limit": 49999.99,
        "vadesizde_kalacak": 10000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 50000,
        "ust_limit": 99999.99,
        "vadesizde_kalacak": 12500,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 100000,
        "ust_limit": 249999.99,
        "vadesizde_kalacak": 25000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000,
        "ust_limit": 499999.99,
        "vadesizde_kalacak": 50000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000,
        "ust_limit": 749999.99,
        "vadesizde_kalacak": 90000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 750000,
        "ust_limit": 999999.99,
        "vadesizde_kalacak": 140000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000,
        "ust_limit": 1249999.99,
        "vadesizde_kalacak": 165000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1250000,
        "ust_limit": 1499999.99,
        "vadesizde_kalacak": 175000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1500000,
        "ust_limit": 1749999.99,
        "vadesizde_kalacak": 200000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1750000,
        "ust_limit": 1999999.99,
        "vadesizde_kalacak": 250000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2000000,
        "ust_limit": 2499999.99,
        "vadesizde_kalacak": 325000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2500000,
        "ust_limit": 2999999.99,
        "vadesizde_kalacak": 350000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3000000,
        "ust_limit": 3999999.99,
        "vadesizde_kalacak": 400000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 4000000,
        "ust_limit": 4999999.99,
        "vadesizde_kalacak": 500000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 5000000,
        "ust_limit": 7499999.99,
        "vadesizde_kalacak": 950000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 7500000,
        "ust_limit": 9999999.99,
        "vadesizde_kalacak": 1500000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 10000000,
        "ust_limit": 12499999.99,
        "vadesizde_kalacak": 2000000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 12500000,
        "ust_limit": 14999999.99,
        "vadesizde_kalacak": 2500000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 15000000,
        "ust_limit": 17499999.99,
        "vadesizde_kalacak": 3000000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 17500000,
        "ust_limit": 20000000,
        "vadesizde_kalacak": 3500000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "Garanti BBVA Yanımda Hesap",
    "previous": null,
    "url": "https://www.garantibbva.com.tr/mevduat/yanimda-mevduat-hesabi",
    "column": "Faiz Oranı",
    "note": "Yayımlanan standart gecelik TL oranı.",
    "bands": [
      {
        "alt_limit": 10000,
        "ust_limit": 100000,
        "vadesizde_kalacak": 10000,
        "yillik_brut_oran": 0.1,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 100000.01,
        "ust_limit": 250000,
        "vadesizde_kalacak": 20000,
        "yillik_brut_oran": 0.1,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000.01,
        "ust_limit": 500000,
        "vadesizde_kalacak": 35000,
        "yillik_brut_oran": 0.1,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000.01,
        "ust_limit": 1000000,
        "vadesizde_kalacak": 75000,
        "yillik_brut_oran": 0.1,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000.01,
        "ust_limit": 2000000,
        "vadesizde_kalacak": 150000,
        "yillik_brut_oran": 0.1,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2000000.01,
        "ust_limit": 3000000,
        "vadesizde_kalacak": 250000,
        "yillik_brut_oran": 0.1,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3000000.01,
        "ust_limit": 5000000,
        "vadesizde_kalacak": 350000,
        "yillik_brut_oran": 0.1,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "Enpara Birikim Hesabı",
    "previous": null,
    "url": "https://www.enpara.com/hesaplar/birikim-hesabi",
    "column": "Faiz oranı (standart)",
    "note": "Girilen tutarın Enpara'daki toplam mevduatınız olduğu varsayılır. Ayın Enparalısı ek faizi dahil değildir.",
    "bands": [
      {
        "alt_limit": 0,
        "ust_limit": 149999.99,
        "vadesizde_kalacak": 0,
        "yillik_brut_oran": 0.29,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 150000,
        "ust_limit": 749999.99,
        "vadesizde_kalacak": 0,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 750000,
        "ust_limit": 1499999.99,
        "vadesizde_kalacak": 0,
        "yillik_brut_oran": 0.335,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1500000,
        "ust_limit": 9999999999,
        "vadesizde_kalacak": 0,
        "yillik_brut_oran": 0.345,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "Ziraat Bankası Günlük Kazanan Hesap",
    "previous": null,
    "url": "https://www.ziraatbank.com.tr/tr/bireysel/mevduat/vadeli-hesaplar/vadeli-tl-mevduat-hesaplari/gunluk-kazanan-hesap",
    "column": "Faizlendirilecek Tutar / Faiz Oranı (%)",
    "note": "Oran, faiz dışı tutar düşüldükten sonra belirlenir. En fazla 100 milyon TL faizlenir.",
    "bands": [
      {
        "alt_limit": 50000,
        "ust_limit": 99999.99,
        "vadesizde_kalacak": 15000,
        "yillik_brut_oran": 0.26,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 100000,
        "ust_limit": 119999.99,
        "vadesizde_kalacak": 20000,
        "yillik_brut_oran": 0.26,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 120000,
        "ust_limit": 249999.99,
        "vadesizde_kalacak": 20000,
        "yillik_brut_oran": 0.3,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000,
        "ust_limit": 299999.99,
        "vadesizde_kalacak": 50000,
        "yillik_brut_oran": 0.3,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 300000,
        "ust_limit": 499999.99,
        "vadesizde_kalacak": 50000,
        "yillik_brut_oran": 0.33,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000,
        "ust_limit": 574999.99,
        "vadesizde_kalacak": 75000,
        "yillik_brut_oran": 0.33,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 575000,
        "ust_limit": 999999.99,
        "vadesizde_kalacak": 75000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000,
        "ust_limit": 1199999.99,
        "vadesizde_kalacak": 200000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1200000,
        "ust_limit": 2999999.99,
        "vadesizde_kalacak": 200000,
        "yillik_brut_oran": 0.365,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3000000,
        "ust_limit": 3499999.99,
        "vadesizde_kalacak": 500000,
        "yillik_brut_oran": 0.365,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3500000,
        "ust_limit": 9999999.99,
        "vadesizde_kalacak": 500000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 10000000,
        "ust_limit": 11249999.99,
        "vadesizde_kalacak": 1250000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 11250000,
        "ust_limit": 19999999.99,
        "vadesizde_kalacak": 1250000,
        "yillik_brut_oran": 0.375,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 20000000,
        "ust_limit": 49999999.99,
        "vadesizde_kalacak": 3000000,
        "yillik_brut_oran": 0.375,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 50000000,
        "ust_limit": 54999999.99,
        "vadesizde_kalacak": 5000000,
        "yillik_brut_oran": 0.375,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 55000000,
        "ust_limit": 99999999.99,
        "vadesizde_kalacak": 5000000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 100000000,
        "ust_limit": 9999999999,
        "vadesizde_kalacak": 10000000,
        "yillik_brut_oran": 0.38,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "Fibabanka Kiraz Hesap",
    "previous": "Fibabanka Kiraz Hoş Geldin",
    "url": "https://www.fibabanka.com.tr/mevduat/kiraz-hesap-hos-geldin-faizi",
    "column": "Avantajlı Standart Faiz Oranı",
    "note": "Hoş geldin, fonlu ve ek ürün faizleri hariç. Yalnızca vadeli oranı doğrulanabilen tutarlar gösterilir.",
    "bands": [
      {
        "alt_limit": 25000,
        "ust_limit": 49999.99,
        "vadesizde_kalacak": 10000,
        "yillik_brut_oran": 0.33,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 50000,
        "ust_limit": 99999.99,
        "vadesizde_kalacak": 15000,
        "yillik_brut_oran": 0.33,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 100000,
        "ust_limit": 249999.99,
        "vadesizde_kalacak": 25000,
        "yillik_brut_oran": 0.33,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000,
        "ust_limit": 499999.99,
        "vadesizde_kalacak": 50000,
        "yillik_brut_oran": 0.33,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000,
        "ust_limit": 584999.99,
        "vadesizde_kalacak": 85000,
        "yillik_brut_oran": 0.33,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 585000,
        "ust_limit": 999999.99,
        "vadesizde_kalacak": 85000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000,
        "ust_limit": 1999999.99,
        "vadesizde_kalacak": 175000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2000000,
        "ust_limit": 2999999.99,
        "vadesizde_kalacak": 300000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3000000,
        "ust_limit": 3999999.99,
        "vadesizde_kalacak": 400000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 4000000,
        "ust_limit": 4499999.99,
        "vadesizde_kalacak": 500000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 4500000,
        "ust_limit": 4999999.99,
        "vadesizde_kalacak": 500000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 5000000,
        "ust_limit": 7499999.99,
        "vadesizde_kalacak": 750000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 7500000,
        "ust_limit": 9999999.99,
        "vadesizde_kalacak": 1000000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 10000000,
        "ust_limit": 12499999.99,
        "vadesizde_kalacak": 1250000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 12500000,
        "ust_limit": 15000000,
        "vadesizde_kalacak": 1500000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "ING Turuncu Hesap",
    "previous": "ING Hoş geldin",
    "url": "https://www.ing.com.tr/tr/sizin-icin/mevduat/ing-turuncu-hesap",
    "column": "Standart Faiz",
    "note": "Hoş geldin ve ek ürün faizleri hariç.",
    "bands": [
      {
        "alt_limit": 5000,
        "ust_limit": 49999.99,
        "vadesizde_kalacak": 5000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 50000,
        "ust_limit": 99999.99,
        "vadesizde_kalacak": 10000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 100000,
        "ust_limit": 249999.99,
        "vadesizde_kalacak": 20000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000,
        "ust_limit": 499999.99,
        "vadesizde_kalacak": 40000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000,
        "ust_limit": 999999.99,
        "vadesizde_kalacak": 85000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000,
        "ust_limit": 1999999.99,
        "vadesizde_kalacak": 175000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2000000,
        "ust_limit": 2999999.99,
        "vadesizde_kalacak": 285000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3000000,
        "ust_limit": 4999999.99,
        "vadesizde_kalacak": 400000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 5000000,
        "ust_limit": 7499999.99,
        "vadesizde_kalacak": 650000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 7500000,
        "ust_limit": 9999999.99,
        "vadesizde_kalacak": 1000000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 10000000,
        "ust_limit": 14999999.99,
        "vadesizde_kalacak": 1500000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 15000000,
        "ust_limit": 19999999.99,
        "vadesizde_kalacak": 2000000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 20000000,
        "ust_limit": 24999999.99,
        "vadesizde_kalacak": 2250000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 25000000,
        "ust_limit": 34999999.99,
        "vadesizde_kalacak": 3000000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 35000000,
        "ust_limit": 9999999999,
        "vadesizde_kalacak": 3000000,
        "yillik_brut_oran": 0.23,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "Odeabank Oksijen Hesap",
    "previous": "Odeabank Yeni Müşteriye Özel Oksijen",
    "url": "https://www.odeabank.com.tr/bireysel/mevduat/oksijen-hesap/oksijen-hesap-faiz-oranlari",
    "column": "2. Dönem Devam Faiz Oranı",
    "note": "Kalıcı devam oranı. Hoş geldin ve ilk dönem avantajı hariç.",
    "bands": [
      {
        "alt_limit": 0,
        "ust_limit": 25000,
        "vadesizde_kalacak": 7500,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 25000.01,
        "ust_limit": 50000,
        "vadesizde_kalacak": 7500,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 50000.01,
        "ust_limit": 100000,
        "vadesizde_kalacak": 10000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 100000.01,
        "ust_limit": 250000,
        "vadesizde_kalacak": 20000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000.01,
        "ust_limit": 500000,
        "vadesizde_kalacak": 40000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000.01,
        "ust_limit": 750000,
        "vadesizde_kalacak": 75000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 750000.01,
        "ust_limit": 1000000,
        "vadesizde_kalacak": 125000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000.01,
        "ust_limit": 2000000,
        "vadesizde_kalacak": 200000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2000000.01,
        "ust_limit": 3000000,
        "vadesizde_kalacak": 350000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3000000.01,
        "ust_limit": 4000000,
        "vadesizde_kalacak": 450000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 4000000.01,
        "ust_limit": 5000000,
        "vadesizde_kalacak": 600000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 5000000.01,
        "ust_limit": 6000000,
        "vadesizde_kalacak": 750000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 6000000.01,
        "ust_limit": 7000000,
        "vadesizde_kalacak": 900000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 7000000.01,
        "ust_limit": 10000000,
        "vadesizde_kalacak": 1000000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 10000000.01,
        "ust_limit": 20000000,
        "vadesizde_kalacak": 1500000,
        "yillik_brut_oran": 0.35,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 20000000.01,
        "ust_limit": 25000000,
        "vadesizde_kalacak": 2000000,
        "yillik_brut_oran": 0.13,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "Alternatifbank VOV Hesap",
    "previous": "Alternatifbank",
    "url": "https://www.alternatifbank.com.tr/bireysel/mevduat/vadeli-mevduat/vov-hesap",
    "column": "Standart Faiz Oranı",
    "note": "VOV standart oranı. Ek ürün oranları hariç.",
    "bands": [
      {
        "alt_limit": 20000,
        "ust_limit": 250000,
        "vadesizde_kalacak": 20000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000.01,
        "ust_limit": 500000,
        "vadesizde_kalacak": 40000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000.01,
        "ust_limit": 1000000,
        "vadesizde_kalacak": 75000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000.01,
        "ust_limit": 1500000,
        "vadesizde_kalacak": 150000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1500000.01,
        "ust_limit": 2000000,
        "vadesizde_kalacak": 175000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2000000.01,
        "ust_limit": 3000000,
        "vadesizde_kalacak": 250000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3000000.01,
        "ust_limit": 4000000,
        "vadesizde_kalacak": 350000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 4000000.01,
        "ust_limit": 5000000,
        "vadesizde_kalacak": 450000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 5000000.01,
        "ust_limit": 7500000,
        "vadesizde_kalacak": 600000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 7500000.01,
        "ust_limit": 10000000,
        "vadesizde_kalacak": 900000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 10000000.01,
        "ust_limit": 15000000,
        "vadesizde_kalacak": 1500000,
        "yillik_brut_oran": 0.32,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 15000000.01,
        "ust_limit": 250000000,
        "vadesizde_kalacak": 2500000,
        "yillik_brut_oran": 0.3,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000000.01,
        "ust_limit": 9999999999,
        "vadesizde_kalacak": 25000000,
        "yillik_brut_oran": 0.3,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "Yapı Kredi Sınırsız Hesap",
    "previous": "Yapı Kredi",
    "url": "https://www.yapikredi.com.tr/bireysel-bankacilik/mevduat-urunleri/sinirsiz-hesap",
    "column": "Kampanya Sonrası Faiz Oranı",
    "note": "Şartsız devam oranı. Ek ürün ve kampanya faizi hariç.",
    "bands": [
      {
        "alt_limit": 10000,
        "ust_limit": 49999.99,
        "vadesizde_kalacak": 5000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 50000,
        "ust_limit": 99999.99,
        "vadesizde_kalacak": 10000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 100000,
        "ust_limit": 249999.99,
        "vadesizde_kalacak": 20000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000,
        "ust_limit": 499999.99,
        "vadesizde_kalacak": 40000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000,
        "ust_limit": 999999.99,
        "vadesizde_kalacak": 75000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000,
        "ust_limit": 1999999.99,
        "vadesizde_kalacak": 150000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2000000,
        "ust_limit": 2999999.99,
        "vadesizde_kalacak": 250000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3000000,
        "ust_limit": 4999999.99,
        "vadesizde_kalacak": 400000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 5000000,
        "ust_limit": 10000000,
        "vadesizde_kalacak": 700000,
        "yillik_brut_oran": 0.34,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "Anadolubank Renkli Hesap",
    "previous": null,
    "url": "https://www.anadolubank.com.tr/birikim-ve-mevduat/renkli-hesap",
    "column": "Devam Faiz Oranı",
    "note": "Dijital/şube hoş geldin ile Rengarenk ve diğer ek faizler hariç.",
    "bands": [
      {
        "alt_limit": 15000,
        "ust_limit": 49999.99,
        "vadesizde_kalacak": 7500,
        "yillik_brut_oran": 0.36,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 50000,
        "ust_limit": 99999.99,
        "vadesizde_kalacak": 10000,
        "yillik_brut_oran": 0.36,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 100000,
        "ust_limit": 249999.99,
        "vadesizde_kalacak": 20000,
        "yillik_brut_oran": 0.36,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000,
        "ust_limit": 499999.99,
        "vadesizde_kalacak": 40000,
        "yillik_brut_oran": 0.36,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000,
        "ust_limit": 574999.99,
        "vadesizde_kalacak": 75000,
        "yillik_brut_oran": 0.36,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 575000,
        "ust_limit": 999999.99,
        "vadesizde_kalacak": 75000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000,
        "ust_limit": 1999999.99,
        "vadesizde_kalacak": 150000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2000000,
        "ust_limit": 2999999.99,
        "vadesizde_kalacak": 300000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3000000,
        "ust_limit": 3999999.99,
        "vadesizde_kalacak": 400000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 4000000,
        "ust_limit": 4999999.99,
        "vadesizde_kalacak": 500000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 5000000,
        "ust_limit": 6999999.99,
        "vadesizde_kalacak": 600000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 7000000,
        "ust_limit": 8499999.99,
        "vadesizde_kalacak": 700000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 8500000,
        "ust_limit": 9999999.99,
        "vadesizde_kalacak": 900000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 10000000,
        "ust_limit": 14999999.99,
        "vadesizde_kalacak": 1500000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 15000000,
        "ust_limit": 17999999.99,
        "vadesizde_kalacak": 2000000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 18000000,
        "ust_limit": 20000000,
        "vadesizde_kalacak": 2250000,
        "yillik_brut_oran": 0.37,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  },
  {
    "name": "HSBC Modern Hesap",
    "previous": null,
    "url": "https://www.hsbc.com.tr/api/InterestRate/getByType?type=4",
    "column": "Standart Faiz Oranı",
    "note": "Genel bireysel oran; Premier ve hoş geldin hariç. Faizlenen tutar en fazla 10 milyon TL.",
    "bands": [
      {
        "alt_limit": 0,
        "ust_limit": 250000,
        "vadesizde_kalacak": 30000,
        "yillik_brut_oran": 0.07,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 250000.01,
        "ust_limit": 500000,
        "vadesizde_kalacak": 60000,
        "yillik_brut_oran": 0.07,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 500000.01,
        "ust_limit": 1000000,
        "vadesizde_kalacak": 100000,
        "yillik_brut_oran": 0.07,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1000000.01,
        "ust_limit": 1500000,
        "vadesizde_kalacak": 125000,
        "yillik_brut_oran": 0.07,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 1500000.01,
        "ust_limit": 2500000,
        "vadesizde_kalacak": 175000,
        "yillik_brut_oran": 0.07,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 2500000.01,
        "ust_limit": 3500000,
        "vadesizde_kalacak": 250000,
        "yillik_brut_oran": 0.07,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 3500000.01,
        "ust_limit": 5000000,
        "vadesizde_kalacak": 350000,
        "yillik_brut_oran": 0.07,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 5000000.01,
        "ust_limit": 7500000,
        "vadesizde_kalacak": 500000,
        "yillik_brut_oran": 0.07,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      },
      {
        "alt_limit": 7500000.01,
        "ust_limit": 11000000,
        "vadesizde_kalacak": 1000000,
        "yillik_brut_oran": 0.07,
        "vadesiz_hesaplama_tipi": "sabit",
        "vadesiz_oran": null
      }
    ]
  }
]
$verified$::jsonb;
  v_item jsonb;
  v_bank uuid;
  v_existing_id uuid;
  v_source uuid;
  v_prior jsonb;
  v_target jsonb;
  v_row record;
  v_name text;
  v_archive text[] := array['Fibabanka Fonlu Kiraz','ING ilk defa müşteri kampanyası','QNB'];
begin
  perform pg_advisory_xact_lock(hashtextextended(v_release,0));
  if exists (select 1 from public.audit_log where diff->>'release'=v_release) then
    return;
  end if;

  -- Durumu değişecek ürünler için bekleyen bir talep varsa tüm geçişi durdur.
  perform 1 from public.banks
    where name=any(v_archive) or name in (select coalesce(x->>'previous',x->>'name') from jsonb_array_elements(v_data) x)
    order by id for update;
  if exists (
    select 1 from public.rate_change_requests r join public.banks b on b.id=r.bank_id
    where r.status='pending' and (b.name=any(v_archive) or
      b.name in (select coalesce(x->>'previous',x->>'name') from jsonb_array_elements(v_data) x))
  ) then
    raise exception 'Standart katalog: etkilenen üründe bekleyen talep var.';
  end if;

  foreach v_name in array v_archive loop
    select id into strict v_bank from public.banks where name=v_name and is_enabled;
    update public.banks set is_enabled=false where id=v_bank;
    insert into public.audit_log(actor_id,action,entity_table,entity_id,diff)
    values(null,'auto_publish_bank_rates','banks',v_bank,jsonb_build_object(
      'actor','automation','release',v_release,'operation','exclude_from_standard_comparison','name',v_name,
      'reason',case when v_name='QNB' then 'Kişiye özel devam faizi; yayımlanan tanışma oranı şartsız değildir.'
        when v_name='Fibabanka Fonlu Kiraz' then 'Fon alımı koşullu.' else 'Yeni müşteri kampanyası.' end));
  end loop;

  for v_item in select value from jsonb_array_elements(v_data) loop
    v_name:=v_item->>'name';
    v_target:=v_item->'bands';
    if jsonb_array_length(v_target) not between 1 and 64 or exists (
      select 1 from (
        select n.*,lag(ust_limit) over(order by alt_limit) prior_upper
        from jsonb_populate_recordset(null::public.bank_rates,v_target) n
      ) a
      where alt_limit is null or ust_limit is null or vadesizde_kalacak is null or yillik_brut_oran is null
        or alt_limit<0 or ust_limit<alt_limit or alt_limit<>round(alt_limit,2) or ust_limit<>round(ust_limit,2)
        or (prior_upper is not null and alt_limit<>prior_upper+0.01)
        or vadesizde_kalacak<0 or vadesizde_kalacak>ust_limit or yillik_brut_oran not between .03 and .99
        or gerekli_fon_bakiyesi is not null or vadesiz_hesaplama_tipi is distinct from 'sabit' or vadesiz_oran is not null
    ) then raise exception 'Standart katalog: geçersiz bantlar (%)',v_name; end if;

    if v_item->>'previous' is null then
      insert into public.banks(name,sort_order) values(v_name,100) returning id into v_bank;
    else
      select id into strict v_bank from public.banks where name=v_item->>'previous' and is_enabled;
      update public.banks set name=v_name where id=v_bank;
    end if;
    select coalesce(jsonb_agg(to_jsonb(r) order by r.alt_limit),'[]'::jsonb) into v_prior
      from public.bank_rates r where bank_id=v_bank and is_active;
    -- Eski bant ve talep kimliklerini, audit ve tarihçeyi silme.
    update public.bank_rates r set is_active=false,updated_at=now()
     where r.bank_id=v_bank and r.is_active and not exists (
       select 1 from jsonb_populate_recordset(null::public.bank_rates,v_target) n where n.alt_limit=r.alt_limit
     );
    for v_row in select * from jsonb_populate_recordset(null::public.bank_rates,v_target) order by alt_limit loop
      select id into v_existing_id from public.bank_rates where bank_id=v_bank and alt_limit=v_row.alt_limit and is_active;
      if v_existing_id is null then
        insert into public.bank_rates(bank_id,alt_limit,ust_limit,vadesizde_kalacak,yillik_brut_oran,note)
        values(v_bank,v_row.alt_limit,v_row.ust_limit,v_row.vadesizde_kalacak,v_row.yillik_brut_oran,v_item->>'note');
      else
        update public.bank_rates set ust_limit=v_row.ust_limit,vadesizde_kalacak=v_row.vadesizde_kalacak,
          yillik_brut_oran=v_row.yillik_brut_oran,note=v_item->>'note',gerekli_fon_bakiyesi=null,
          vadesiz_hesaplama_tipi='sabit',vadesiz_oran=null,updated_at=now(),updated_by=null
          where id=v_existing_id;
      end if;
    end loop;
    if (select count(*) from public.bank_rates where bank_id=v_bank and is_active)<>jsonb_array_length(v_target) then
      raise exception 'Standart katalog: satır sayısı eşleşmedi (%)',v_name;
    end if;
    select id into v_source from public.bank_sources where bank_id=v_bank;
    if v_source is null then
      insert into public.bank_sources(bank_id,source_url,source_type,expected_tier_count,requires_manual_check,notes)
      values(v_bank,v_item->>'url','static_table',null,false,v_item->>'column');
    else
      if (select count(*) from public.bank_sources where bank_id=v_bank)<>1 then
        raise exception 'Standart katalog: kaynak tekil değil (%)',v_name;
      end if;
      update public.bank_sources set source_url=v_item->>'url',page_marker_text=null,expected_tier_count=null,
        requires_manual_check=false,source_type='static_table',notes=v_item->>'column',updated_at=now()
        where id=v_source;
    end if;
    insert into public.audit_log(actor_id,action,entity_table,entity_id,diff)
    values(null,'auto_publish_bank_rates','banks',v_bank,jsonb_build_object(
      'actor','automation','release',v_release,'operation','seed_standard_catalog','name',v_name,
      'source_url',v_item->>'url','selected_rate_column',v_item->>'column','observations',2,'before',v_prior,'after',v_target));
  end loop;
end;
$standard_catalog$;
