import { DOMParser, type Element } from "jsr:@b-fuze/deno-dom@0.1.48";
import type { ParsedBand, ParseResult } from "./index.ts";

const END = 9999999999;
const key = (s: string) => s.normalize("NFKC").toLocaleLowerCase("tr-TR").replace(/[\s*\u200b-\u200f\ufeff]/g, "");
const fail = (s: string): never => { throw new Error(s); };

function money(s: string): number {
  const t = s.replace(/TL/gi, "").replace(/\s/g, "");
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(t)) fail("Geçersiz TL tutarı: " + s);
  const n = Math.round(Number(t.replace(/\./g, "").replace(",", ".")) * 100);
  if (!Number.isSafeInteger(n) || n < 0 || n > END * 100) fail("Geçersiz kuruş tutarı: " + s);
  return n;
}

function fraction(s: string): number {
  const t = s.replace(/[\s%\u200b-\u200f]/g, "");
  if (!/^\d{1,2}(?:[,.]\d{1,2})?$/.test(t)) fail("Geçersiz brüt oran: " + s);
  const n = Number(t.replace(",", ".")) / 100;
  if (n <= 0 || n >= 1) fail("Brüt oran makul aralık dışında: " + s);
  return Number(n.toFixed(6));
}

type Segment = { lo: number; hi: number; amount: number; rate: number; raw: Record<string, string>; reservePct?: number };

function interval(s: string, allowEnglishAbove = false): [number, number] {
  const t = s.replace(/\*/g, "").trim();
  const open = t.match(/^(.+?)\s*(?:ve\s+üzeri|[-–—]\s*üzeri)\s*$/i) ??
    (allowEnglishAbove ? t.match(/^(.+?)\s*[-–—]\s*above\s*$/i) : null);
  if (open) return [money(open[1]), END * 100];
  const p = t.split(/[-–—]/);
  if (p.length !== 2) fail("Geçersiz tutar aralığı: " + s);
  return [money(p[0]), money(p[1])];
}

function tableRows(html: string): { table: Element; rows: string[][] }[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return [...doc.querySelectorAll("table")].map(table => ({
    table,
    rows: [...table.querySelectorAll("tr")].map(tr =>
      [...tr.children].filter(cell => cell.tagName === "TH" || cell.tagName === "TD")
        .map(cell => cell.textContent.trim())),
  }));
}

type Config = {
  headers: string[]; range: number; upper?: number; reserve: number; rate: number;
  form?: "upper" | "lower" | "shared"; marker?: string; cutCurrency?: boolean;
  currencyColumn?: number; exactYapiKrediTypo?: boolean; allowIdenticalTables?: boolean; allowEnglishAbove?: boolean;
};

function cells(html: string, cfg: Config): string[][] {
  const matches = [];
  for (const { rows } of tableRows(html)) {
    if (cfg.marker && key(rows[0]?.[0] ?? "") !== key(cfg.marker)) continue;
    const idx = rows.findIndex(r => r.length === cfg.headers.length && r.every((s, j) =>
      cfg.headers[j].split("|").some(header => key(s) === key(header))));
    if (idx >= 0) {
      const result = rows.slice(idx + 1).filter(r => r.some(s => !!s));
      const limit = cfg.cutCurrency ? result.findIndex(r => key(r[0]) === key("USD Bakiye")) : -1;
      matches.push((limit >= 0 ? result.slice(0, limit) : result).filter(
        r => cfg.currencyColumn === undefined || key(r[cfg.currencyColumn] ?? "") === "tl",
      ));
    }
  }
  if (!matches.length || matches.some(table => !table.length || table.some(r => r.length !== cfg.headers.length))) {
    fail("Kesin standart TL tablosu bulunamadı veya birden fazla eşleşme var.");
  }
  if (matches.length > 1) {
    if (!cfg.allowIdenticalTables) fail("Kesin standart TL tablosu bulunamadı veya birden fazla eşleşme var.");
    // Burgan eski ve yürürlük tarihli TL tablolarını aynı anda yayımlayabiliyor.
    // Yalnızca bütün hücreleri aynıysa tek tablo say; farklı bant, vadesiz bakiye
    // veya oran varsa tablo sırasından ya da kısmi eşleşmeden seçim yapma.
    const signature = (table: string[][]) => JSON.stringify(table.map(r => r.map(s =>
      s.normalize("NFC").replace(/\s+/g, " ").trim())));
    const first = signature(matches[0]);
    if (matches.slice(1).some(table => signature(table) !== first)) {
      fail("Burgan Güldüren Hesap: resmî TL tabloları farklı; geçerli tanışma tablosu güvenle seçilemedi.");
    }
  }
  return matches[0];
}

function normalize(rows: Segment[], form: Config["form"] = "upper"): Segment[] {
  if (!rows.length || rows.length > 80) fail("Geçersiz bant sayısı.");
  for (let i = 0; i < rows.length; i++) {
    const b = rows[i];
    if (i > 0) {
      const a = rows[i - 1];
      if (b.lo <= a.lo) fail("Bant sırası veya benzersizliği bozuldu.");
      if (b.lo - a.hi === 100 && a.hi % 100 === 0 && b.lo % 100 === 0) {
        if (form === "upper") a.hi = b.lo - 1;
        else if (form === "lower") b.lo = a.hi + 1;
      }
      if (form === "shared" && b.lo === a.hi) a.hi = b.lo - 1;
      if (b.lo !== a.hi + 1) fail(`Bantlar bitişik değil: ${a.hi / 100} / ${b.lo / 100}`);
    }
    if (b.hi < b.lo || (b.amount > b.hi && b.amount !== 0)) fail("Bant veya vadesiz tutar geçersiz.");
  }
  return rows;
}

function matrix(html: string, cfg: Config): Segment[] {
  const rows = cells(html, cfg).map(row => {
    const rawRange = row[cfg.range];
    const [lo, hi] = cfg.upper !== undefined
      ? [money(rawRange), money(row[cfg.upper])] : interval(rawRange, cfg.allowEnglishAbove);
    const raw = { "Aralık": rawRange, "Vadesiz": row[cfg.reserve] ?? "", "Standart oran": row[cfg.rate] ?? "" };
    return { lo, hi, amount: cfg.reserve < 0 ? 0 : money(row[cfg.reserve]), rate: cfg.rate < 0 ? 0 : fraction(row[cfg.rate]), raw };
  });
  // Bankanın belirli bir satırındaki belgelenmiş yazım hatası. Diğer eksikler
  // ve bu satırın gerçekten değişmesi bütünlük kontrolünden geçmez.
  if (cfg.exactYapiKrediTypo) {
    const i = rows.findIndex(r => r.lo === 300000000 && r.hi === 499900000);
    if (i >= 0 && rows[i + 1]?.lo === 500000000) rows[i].hi = 499999900;
  }
  return normalize(rows, cfg.form);
}

// Banka toplam bakiye üzerinden vadesizi, net vadeli bakiye üzerinden
// oranı seçiyorsa, iki tabloyu kesiştirerek eşdeğer toplam bakiye bantları
// üret. Cents işlemleri tam sayı; eşleşmeyen net bakiye için oran uydurma.
function combine(reserves: Segment[], rates: Segment[], cap?: number): Segment[] {
  const result: Segment[] = [];
  for (const v of reserves) {
    for (const r of rates) {
      const lo = Math.max(v.lo, r.lo + v.amount);
      const hi = Math.min(v.hi, cap !== undefined && r.hi === cap ? END * 100 : r.hi + v.amount);
      if (lo <= hi) {
        const prev = result.at(-1);
        if (prev && prev.hi + 1 === lo && prev.amount === v.amount && prev.rate === r.rate) {
          prev.hi = hi;
        } else {
          result.push({ lo, hi, amount: v.amount, rate: r.rate, raw: { ...v.raw, "Net vadeli tutar aralığı": r.raw["Aralık"], "Standart oran": r.raw["Standart oran"] } });
        }
      }
    }
  }
  return normalize(result);
}

export const DENIZ_KAPTAN_PRODUCT_NAME = "DenizBank Kaptan Hesap";
export const DENIZ_KAPTAN_WELCOME_COLUMN = "Hoş Geldin Faiz Oranı (İlk 90 Gün)";
const deniz: Config = { headers: ["TL Bakiye", "Vadesiz Bakiye", "Hoş Geldin Faiz Oran (İlk 90 Gün)|" + DENIZ_KAPTAN_WELCOME_COLUMN, "Standart Faiz Oranı (91. gün ve sonrası)"], range: 0, reserve: 1, rate: 3 };
const on: Config = { headers: ["TL Bakiye", "Faiz İşletilmeyecek Bakiye|Vadesiz Bakiye", "Faiz Oranı", "ON Extra Faizi ile|ON Plus Faizi ile"], range: 0, reserve: 1, rate: 2, cutCurrency: true };
const garanti: Config = { headers: ["Alt Limit", "Üst Limit", "Vadesizde Kalacak Bakiye", "Faiz Oranı"], range: 0, upper: 1, reserve: 2, rate: 3, form: "lower" };
const anadolu: Config = { headers: ["Renkli Hesap Vadeli Tutar Aralığı", "Vadesiz Alt Limit Tutarı", "Şube Hoş Geldin Faiz Oranı", "Dijital Hoş Geldin Faiz Oranı", "Devam Faiz Oranı", "Görüntülü Görüşme / Şube Yeni Kazanım Faiz Oranı"], range: 0, reserve: 1, rate: 4, marker: "TL RENKLİ HESAP" };
const ing: Config = { headers: ["Türk Lirası Bakiye", "Faiz İşletilmeyecek Tutar", "ING Mobil'den Yeni Müşterilere Özel", "Hoş Geldin Faizi", "Standart Faiz"], range: 0, reserve: 1, rate: 4 };
const odea: Config = { headers: ["TL-Tutar Aralığı", "Vadesiz Alt Limit", "Hoş Geldin Faiz Oranı", "Yeni Müşteriye Özel Hoş Geldin Faiz Oranı", "1. Dönem Avantajlı Devam Faiz Oranı", "2. Dönem Devam Faiz Oranı"], range: 0, reserve: 1, rate: 5 };
const alternatif: Config = { headers: ["Döviz Cinsi", "Tutar Aralığı", "Avantajlı Tanışma Faizi", "Standart Faiz Oranı", "Vadesiz Hesapta Kalan Tutar"], range: 1, reserve: 4, rate: 3, form: "lower", currencyColumn: 0 };
export const ALTERNATIF_VOV_URL = "https://www.alternatifbank.com.tr/bireysel/mevduat/vadeli-mevduat/vov-hesap";
export const ALTERNATIF_VOV_EN_URL = "https://www.alternatifbank.com.tr/en/retail/deposit/time-deposit-account/vov-account";
const alternatifEn: Config = { ...alternatif,
  headers: ["Currency Unit", "Range of Amount", "Advantageous Welcome Interest Rates", "Standard Interest Rates", "Amounts That Will Remain in Demand Account"],
  allowEnglishAbove: true,
};

function readAlternatifWelcome(html: string): Segment[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const english = [...doc.querySelectorAll("p, li")].some(el =>
    key(el.textContent).includes(key("VOV Account Has A 45-Day Welcome Period")));
  const turkish = key(doc.body?.textContent ?? "").includes(key("45 gün"));
  if (english === turkish) return fail("VOV tanışma süresi veya tablo dili güvenle doğrulanamadı.");
  // Locale-specific, complete heading sequences; both map to the exact same
  // welcome column and normalized monetary treatment, never the standard rate.
  return matrix(html, { ...(english ? alternatifEn : alternatif), rate: 2 });
}
const yapi: Config = { headers: ["Hesaptaki Tutar", "Vadesiz Alt Limit", "Kampanyalı Faiz Oranı", "Kampanya Sonrası Faiz Oranı", "Baz Faiz Oranı"], range: 0, reserve: 1, rate: 3, exactYapiKrediTypo: true };
const fiba: Config = { headers: ["Kiraz Hesap Vadeli Tutar Aralığı", "Faiz İşletilmeyecek Min. Tutar", "Standart Hoş Geldin Faiz Oranı", "Görüntülü Bankacılığa ve Dijital Kanallara Özel Hoş Geldin Faiz Oranı", "Avantajlı Standart Faiz Oranı", "Fonlu Kiraz Ek Faiz Oranı"], range: 0, reserve: 1, rate: 4 };
const ziraatGross: Config = { headers: ["Günlük Kazanan Hesap-Tutar Aralığı (TL)", "Faizlendirilmeyecek Tutar (TL)"], range: 0, reserve: 1, rate: -1 };
const ziraatNet: Config = { headers: ["Faizlendirilecek Tutar Aralığı (TL)", "Faiz Oranı (%)"], range: 0, reserve: -1, rate: 1 };

function readFiba(html: string, rate = fiba.rate): Segment[] {
  const { rows: headers } = tableRows(html).find(({ rows }) => rows[0]?.length === fiba.headers.length &&
    rows[0].every((s, i) => key(s) === key(fiba.headers[i]))) ?? fail("Kiraz standart oran başlıkları yok.");
  const doc = new DOMParser().parseFromString(html, "text/html");
  const bodies = [...doc.querySelectorAll("table")].filter(t => !t.querySelector("th") &&
    [...t.querySelectorAll("tr")].every(r => r.children.length === fiba.headers.length &&
      /TL\s*$/i.test(r.children[0]?.textContent ?? "") && /^\s*\+/.test(r.children[5]?.textContent ?? "")));
  if (bodies.length !== 1) fail("Kiraz TL gövdesi tekil değil.");
  const assembled = "<table><tr>" + headers[0].map(h => "<th>" + h.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</th>").join("") +
    "</tr>" + bodies[0].innerHTML + "</table>";
  const tiers = matrix(assembled, { ...fiba, rate });
  return combine(tiers, tiers);
}

function readEnpara(html: string): Segment[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const grids = [...doc.querySelectorAll(".enpara-deposit-interest-rates__flex-table.TRY.accumulation-deposit")];
  if (grids.length !== 1) fail("Enpara TL birikim tablosu tekil değil.");
  const grid = grids[0];
  const headers = [...grid.querySelectorAll(".enpara-deposit-interest-rates__flex-table-head")].map(c => key(c.textContent));
  if (JSON.stringify(headers) !== JSON.stringify(["Mevduat büyüklüğü", "Faiz oranı", "Ayın Enparalısı"].map(key))) fail("Enpara standart sütunu doğrulanamadı.");
  const values = [...grid.querySelectorAll(".enpara-deposit-interest-rates__flex-table-value")].map(c => c.textContent.trim());
  if (!values.length || values.length % 3) fail("Enpara hücre sayısı geçersiz.");
  const tiers = [];
  for (let i = 0; i < values.length; i += 3) {
    const [lo, hi] = interval(values[i]);
    tiers.push({ lo, hi, amount: 0, rate: fraction(values[i + 1]), raw: { "Aralık": values[i], "Standart oran": values[i + 1] } });
  }
  return normalize(tiers, "shared");
}

function readZiraat(html: string): Segment[] {
  const cap = 10000000000;
  const rates = matrix(html, ziraatNet);
  if (rates.at(-1)?.hi !== cap || !key(html).includes(key("Faizlendirilecek maksimum tutar 100.000.000 TL"))) {
    fail("Ziraat faiz üst sınırı doğrulanamadı.");
  }
  return combine(matrix(html, ziraatGross), rates, cap);
}

function readAnadolu(html: string, rate = anadolu.rate): Segment[] {
  const tiers = matrix(html, { ...anadolu, rate });
  const document = new DOMParser().parseFromString(html, "text/html");
  // Ürün koşulları asgari *vadeli* bakiyeyi ayrıca belirtir.
  if (!key(document.body?.textContent ?? "").includes(key("minimum 7.500 TL, maksimum 20.000.000 TL"))) {
    fail("Renkli Hesap alt/üst vadeli limiti doğrulanamadı.");
  }
  const result = combine(tiers, tiers).map(r => ({ ...r, lo: Math.max(r.lo, r.amount + 750000) }))
    .filter(r => r.lo <= r.hi);
  return normalize(result);
}

function readHsbc(json: string, rate = 4): Segment[] {
  const response = JSON.parse(json);
  if (response.Type !== 4 || typeof response.RawJson !== "string") fail("HSBC Modern tablosu doğrulanamadı.");
  const data = JSON.parse(response.RawJson)?.GenericTable?.Data;
  const values = (row: unknown): string[] => {
    if (!Array.isArray(row) || row.length !== 5 || row.some(c => typeof c?.Value !== "string")) fail("HSBC tablo sütunları eksik.");
    return (row as { Value: string }[]).map(c => c.Value.trim());
  };
  const expected = ["Toplam Modern Hesap Bakiyesi", "Faiz Kazanma Alt Limiti (Faiz Uygulanmayacak Tutar)", "Hoş Geldin Faiz Oranı", "Premier Müşteri Standart Faiz Oranı", "Standart Faiz Oranı"];
  if (JSON.stringify(values(data?.Columns?.Column).map(key)) !== JSON.stringify(expected.map(key))) fail("HSBC standart bireysel başlığı değişmiş.");
  if (!Array.isArray(data?.Rows?.Row)) fail("HSBC satırları eksik.");
  const rows = data.Rows.Row.map((r: { Column: unknown }) => values(r.Column));
  if (key(rows[0]?.[0] ?? "") !== "tl") fail("HSBC Türk lirası bölümü yok.");
  const end = rows.findIndex((r: string[], i: number) => i > 0 && /^(USD|EUR|GBP)$/.test(r[0]));
  if (end < 2) fail("HSBC TL bölüm sınırı yok.");
  const result = rows.slice(1, end).map((r: string[]) => {
    const [lo,hi] = interval(r[0]);
    if (!/TL\s*$/i.test(r[0]) || !/TL\s*$/i.test(r[1])) fail("HSBC TL satırında başka para birimi var.");
    return {lo, hi, amount: money(r[1]), rate: fraction(r[rate]), raw: {"Aralık":r[0], "Vadesiz":r[1], "Standart oran":r[rate]}};
  });
  return normalize(result);
}

export const STANDARD_PRODUCTS = [
  { name: "DenizBank Kaptan Hesap", url: "https://www.denizbank.com/hesap/kaptan", read: (h: string) => { const t = matrix(h, deniz); return combine(t, t); }, column: "Standart Faiz Oranı (91. gün ve sonrası)", note: "Standart oran. Faiz bandı vadesiz düşüldükten sonra kalan tutara göre seçilir." },
  { name: "Burgan Bank ON Hesap", url: "https://on.com.tr/hesaplar/on-hesap", read: (h: string) => matrix(h, on), column: "Faiz Oranı (standart)", note: "ON Extra / Plus ek faizi dahil değildir." },
  { name: "Garanti BBVA Yanımda Hesap", url: "https://www.garantibbva.com.tr/mevduat/yanimda-mevduat-hesabi", read: (h: string) => matrix(h, garanti), column: "Faiz Oranı", note: "Yayımlanan standart gecelik TL oranı." },
  { name: "Enpara Birikim Hesabı", url: "https://www.enpara.com/hesaplar/birikim-hesabi", read: readEnpara, column: "Faiz oranı (standart)", note: "Girilen tutarın Enpara'daki toplam mevduatınız olduğu varsayılır. Ayın Enparalısı ek faizi dahil değildir." },
  { name: "Ziraat Bankası Günlük Kazanan Hesap", url: "https://www.ziraatbank.com.tr/tr/bireysel/mevduat/vadeli-hesaplar/vadeli-tl-mevduat-hesaplari/gunluk-kazanan-hesap", read: readZiraat, column: "Faizlendirilecek Tutar / Faiz Oranı (%)", note: "Oran, faiz dışı tutar düşüldükten sonra belirlenir. En fazla 100 milyon TL faizlenir." },
  { name: "Fibabanka Kiraz Hesap", previous: "Fibabanka Kiraz Hoş Geldin", url: "https://www.fibabanka.com.tr/mevduat/kiraz-hesap-hos-geldin-faizi", read: readFiba, column: "Avantajlı Standart Faiz Oranı", note: "Hoş geldin, fonlu ve ek ürün faizleri hariç. Yalnızca vadeli oranı doğrulanabilen tutarlar gösterilir." },
  { name: "ING Turuncu Hesap", previous: "ING Hoş geldin", url: "https://www.ing.com.tr/tr/sizin-icin/mevduat/ing-turuncu-hesap", read: (h: string) => matrix(h, ing), column: "Standart Faiz", note: "Hoş geldin ve ek ürün faizleri hariç." },
  { name: "Odeabank Oksijen Hesap", previous: "Odeabank Yeni Müşteriye Özel Oksijen", url: "https://www.odeabank.com.tr/bireysel/mevduat/oksijen-hesap/oksijen-hesap-faiz-oranlari", read: (h: string) => matrix(h, odea), column: "2. Dönem Devam Faiz Oranı", note: "Kalıcı devam oranı. Hoş geldin ve ilk dönem avantajı hariç." },
  { name: "Alternatifbank VOV Hesap", previous: "Alternatifbank", url: ALTERNATIF_VOV_URL, read: (h: string) => matrix(h, alternatif), column: "Standart Faiz Oranı", note: "VOV standart oranı. Ek ürün oranları hariç." },
  { name: "Yapı Kredi Sınırsız Hesap", previous: "Yapı Kredi", url: "https://www.yapikredi.com.tr/bireysel-bankacilik/mevduat-urunleri/sinirsiz-hesap", read: (h: string) => matrix(h, yapi), column: "Kampanya Sonrası Faiz Oranı", note: "Şartsız devam oranı. Ek ürün ve kampanya faizi hariç." },
  { name: "Anadolubank Renkli Hesap", url: "https://www.anadolubank.com.tr/birikim-ve-mevduat/renkli-hesap", read: readAnadolu, column: "Devam Faiz Oranı", note: "Dijital/şube hoş geldin ile Rengarenk ve diğer ek faizler hariç." },
  { name: "HSBC Modern Hesap", url: "https://www.hsbc.com.tr/api/InterestRate/getByType?type=4", read: readHsbc, column: "Standart Faiz Oranı", note: "Genel bireysel oran; Premier ve hoş geldin hariç. Faizlenen tutar en fazla 10 milyon TL." },
] as const;

export function parseStandardProduct(name: string, html: string): ParseResult {
  const spec = STANDARD_PRODUCTS.find(p => p.name === name);
  try {
    if (!spec) return fail("Standart ürün tanımı yok.");
    const rows = spec.read(html);
    const bands: ParsedBand[] = rows.map(r => ({
      alt_limit: r.lo / 100, ust_limit: r.hi / 100, vadesizde_kalacak: r.amount / 100,
      yillik_brut_oran: r.rate, vadesiz_hesaplama_tipi: "sabit", vadesiz_oran: null,
      selected_rate_column: spec.column, selected_rate_condition: "Standart / ek ürün şartı yok",
      source_table_name: spec.name, raw: r.raw,
    }));
    return { ok: true, bands, rawTierCount: bands.length };
  } catch (e) {
    return { ok: false, bands: [], rawTierCount: 0, error: String(e) };
  }
}

const burganWelcome: Config = {headers: ["TL Bakiye", "Vadesiz Bakiye", "Hoş Geldin Faiz Oranı (ilk 90 gün)", "Standart Faiz Oranı (91. gün ve sonrası)"], range:0,reserve:1,rate:2,cutCurrency:true,allowIdenticalTables:true};
export const SEKER_WELCOME_URL = "https://www.sekerbank.com.tr/mevduat-ve-yatirim-urunleri/mevduat-urunleri/vadeli-mevduat/gece-gunduz-hesabi";
const sekerWelcome: Config = {headers: ["TL Tutarı","Bireysel Kar Merkezi Avantajlı Faiz Oranı","Bireysel Kar Merkezi Dışındaki Hesaplar için Avantajlı Faiz Oranı","Standart Faiz Oranı","Tüzel Standart Faiz Oranı","Faiz İşletilmeyecek Bakiye"],range:0,reserve:5,rate:1};

function readQnbWelcome(html: string): Segment[] {
  const tables = tableRows(html).map(t => t.rows);
  const headline = tables.filter(rows => key(rows[0]?.[1] ?? "") === key("Gün") &&
    key(rows[0]?.[2] ?? "") === "tl" && key(rows[0]?.[3] ?? "") === key("Faiz Oranı") &&
    /kazananlar kulübü/i.test(rows[0]?.[4] ?? ""));
  if (headline.length !== 1) fail("QNB genel tanışma tablosu tekil değil.");
  const first = headline[0].filter(row => key(row[0]) === key("Tanışma Faizi"));
  if (first.length !== 1 || key(first[0][1]) !== key("1-45 Gün") ||
    first[0][2].replace(/\s/g,"") !== "0-10,000,000") fail("QNB ilk dönem veya limit değişmiş.");
  const rate = fraction(first[0][3]);
  const matrices = tables.filter(rows => key(rows[0]?.[0] ?? "") === "tutar" && key(rows[0]?.[1] ?? "") === key("1-45 Gün"));
  if (matrices.length !== 1) fail("QNB 1-45 gün matrisi tekil değil.");
  const reserveTables = tables.filter(rows => key(rows[0]?.[0] ?? "") === "tutar" && key(rows[0]?.[1] ?? "") === key("Alt Limit Tutarı (TL)"));
  if (reserveTables.length !== 1) fail("QNB vadesiz tablosu tekil değil.");
  const reserveRows = reserveTables[0].slice(1).filter(r => r[0]?.trim());
  const stop = reserveRows.findIndex(r => /^10,000,000\s*-/.test(r[0]));
  if (stop < 1 || matrices[0].slice(1,stop+1).length !== stop ||
      matrices[0].slice(1,stop+1).some(r=>fraction(r[1]??"")!==rate) ||
      !/^10,000,000\s*-/.test(matrices[0][stop+1]?.[0] ?? "")) fail("QNB özet ve 1-45 gün matrisi tutarsız.");
  return normalize(reserveRows.slice(0,stop).map((r,i) => {
    if (r.length!==2 || !/^\d{1,3}(?:,\d{3})*\s*-\s*\d{1,3}(?:,\d{3})*$/.test(r[0]) ||
      !/^\d{1,3}(?:,\d{3})*$/.test(r[1].trim())) fail("QNB vadesiz TL satırı okunamadı.");
    const [lo,hi] = interval(r[0].replace(/,/g,"."));
    return {lo,hi:i===stop-1 && hi===999999900?999999999:hi,amount:money(r[1].replace(/,/g,".")),rate,
      raw:{"Tutar aralığı":r[0],"Vadesiz alt limit":r[1],"Genel tanışma oranı":first[0][3]}};
  }));
}

function readVakifWelcome(html:string):Segment[] {
  const tables = tableRows(html).map(t=>t.rows);
  const rates = tables.filter(r=>JSON.stringify(r[0]?.map(key))===
    JSON.stringify(["Döviz Cinsi","Alt Limit","Tanışma Gün Sayısı","Tanışma Faiz Oranı","Limit Üstü Faiz Oranı"].map(key)));
  if (rates.length!==1) fail("VakıfBank tanışma tablosu tekil değil.");
  const tl=rates[0].filter(r=>key(r[0])==="tl");
  const doc=new DOMParser().parseFromString(html,"text/html");
  if (tl.length!==1 || money(tl[0][1])!==5000000 || tl[0][2]!=="30" ||
     !key(doc.body?.textContent??"").includes(key("Tanışma faizi 25.000.000 TL"))) fail("VakıfBank TL tanışma limitleri değişmiş.");
  const reserve = tables.filter(r=>key(r[0]?.[0]??"")==="tutar" && key(r[0]?.[1]??"")===key("Faiz İşletilmeyecek Mevduat Oranı") &&
    /TL/i.test(r[1]?.[0]??""));
  if (reserve.length!==1 || reserve[0].length!==4 ||
    interval(reserve[0][2][0])[1]!==5000000 || interval(reserve[0][3][0])[0]!==5000100) fail("VakıfBank TL faiz dışı alt limitleri değişmiş.");
  const rate=fraction(tl[0][3]);
  return [
    {lo:5000000,hi:5000000,amount:0,rate,reservePct:fraction(reserve[0][2][1])*100,raw:{"Tanışma":tl[0][3],"Vadesiz":reserve[0][2][1]}},
    {lo:5000001,hi:2500000000,amount:0,rate,reservePct:fraction(reserve[0][3][1])*100,raw:{"Tanışma":tl[0][3],"Vadesiz":reserve[0][3][1]}},
  ];
}

function readIngWelcome(html:string):Segment[] {
  const raw = cells(html,ing);
  const tiers=matrix(html,{...ing,rate:2});
  // TL üst sınırını aşan bakiye banka metninde daha düşük orana tabi;
  // ürün karşılaştırmasında standart sütunu tanışma gibi göstermeyiz.
  const firstStandard = raw.findIndex((r,i)=>i>0 && fraction(r[2])===fraction(r[4]));
  if (firstStandard<0 || raw.slice(firstStandard).some(r=>fraction(r[2])!==fraction(r[4]))) fail("ING tanışma üst sınırı doğrulanamadı.");
  return tiers.slice(0,firstStandard);
}

type WelcomeSpec = {name:string;url:string;days:number;column:string;note:string;marker?:string;read:(h:string)=>Segment[]};
export const WELCOME_PRODUCTS: readonly WelcomeSpec[] = [
  {name:DENIZ_KAPTAN_PRODUCT_NAME,url:STANDARD_PRODUCTS[0].url,days:90,column:DENIZ_KAPTAN_WELCOME_COLUMN,note:"Kaptan Hesap açılışından itibaren. Faiz bandı vadesiz düşüldükten sonra seçilir.",read:h=>{const t=matrix(h,{...deniz,rate:2});return combine(t,t);}},
  {name:"Burgan Bank Güldüren Hesap",url:"https://www.burgan.com.tr/birikim-yonetimi/bireysel/birikimleriniz-icin/gulduren-hesap",days:90,column:"Hoş Geldin Faiz Oranı (İlk 90 Gün)",note:"Burgan Bank şube kanalı. ON Extra ek oranı değil.",read:h=>matrix(h,burganWelcome)},
  {name:"Fibabanka Kiraz Hesap",url:STANDARD_PRODUCTS[5].url,days:60,column:"Dijital Hoş Geldin Faiz Oranı",marker:"TL Kiraz Hesaplar için 60 Gün",note:"Dijital kanaldan ilk açılış / yeni mevduat. Fonlu Kiraz ve ek faizler hariç.",read:h=>readFiba(h,3)},
  {name:"ING Turuncu Hesap",url:STANDARD_PRODUCTS[6].url,days:90,column:"ING Mobil’den Yeni Müşterilere Özel",marker:"koşulsuz olarak 90 gün",note:"ING Mobil üzerinden ilk kez ING müşterisi olanlar. Fon veya Turuncu Ekstra ile uzatma yok.",read:readIngWelcome},
  {name:"Odeabank Oksijen Hesap",url:STANDARD_PRODUCTS[7].url,days:100,column:"Yeni Müşteriye Özel Hoş Geldin Faiz Oranı",marker:"100 gün süre ile geçerlidir",note:"Yeni müşteriye özel ilk dönem. Devam dönemleri ve ek faiz hariç.",read:h=>matrix(h,{...odea,rate:3})},
  {name:"Alternatifbank VOV Hesap",url:ALTERNATIF_VOV_URL,days:45,column:"Avantajlı Tanışma Faizi",note:"İlk VOV dönemi. Bitmeyen Hoş Geldin ek ürün avantajı hariç.",read:readAlternatifWelcome},
  {name:"Yapı Kredi Sınırsız Hesap",url:STANDARD_PRODUCTS[9].url,days:30,column:"Kampanyalı Faiz Oranı",marker:"30 gün geçerli kampanya süresi",note:"Kampanyanın ilk dönemi. Devam oranı ve ek ürünler hariç.",read:h=>matrix(h,{...yapi,rate:2})},
  {name:"Anadolubank Renkli Hesap",url:STANDARD_PRODUCTS[10].url,days:90,column:"Görüntülü Görüşme / Şube Yeni Kazanım Faiz Oranı",marker:"90 gün boyunca değerlenir",note:"Görüntülü görüşme veya uygun şube kanalından yeni kazanım. Rengarenk ek faizi hariç.",read:h=>readAnadolu(h,5)},
  {name:"HSBC Modern Hesap",url:STANDARD_PRODUCTS[11].url,days:45,column:"Hoş Geldin Faiz Oranı",note:"İlk Modern Hesap açılışı. Premier devam oranı ve fonlu süre uzatımı hariç.",read:h=>readHsbc(h,2)},
  {name:"QNB Kazandıran Günlük Hesap",url:"https://www.qnb.com.tr/kazandiran-gunluk-hesap",days:45,column:"Faiz Oranı (Genel 1-45 Gün)",note:"Yalnızca açıkça doğrulanan 10 milyon TL altı genel tanışma bandı. QNB Plus ve Kazananlar Kulübü hariç.",read:readQnbWelcome},
  {name:"VakıfBank ARI Hesabı",url:"https://www.vakifbank.com.tr/tr/bireysel/hesaplar/vadeli-hesaplar/ari-hesabi",days:30,column:"Tanışma Faiz Oranı",note:"İlk tanışma dönemi. 25 milyon TL üzeri oran ve temdit faizi hariç.",read:readVakifWelcome},
  {name:"Şekerbank Gece Gündüz Hesabı",url:SEKER_WELCOME_URL,days:32,column:"Bireysel Kar Merkezi Avantajlı Faiz Oranı",marker:"32 gün boyunca avantajlı tanışma faiz oranından",note:"İlk defa açan bireysel müşteriler. Ticari oran ve ek ürün avantajı hariç.",read:h=>matrix(h,sekerWelcome)},
];

export const welcomeProductName=(display:string)=>display+" — Tanışma";

export function parseWelcomeProduct(name:string, html:string):ParseResult {
  const spec=WELCOME_PRODUCTS.find(p=>welcomeProductName(p.name)===name);
  try {
    if (!spec) return fail("Doğrulanmış tanışma ürün tanımı yok.");
    if (spec.marker && !key(new DOMParser().parseFromString(html,"text/html").body?.textContent??"").includes(key(spec.marker))) {
      fail("Tanışma koşulu veya süresi doğrulanamadı.");
    }
    const bands:ParsedBand[]=spec.read(html).map(r=>({
      alt_limit:r.lo/100,ust_limit:r.hi/100,yillik_brut_oran:r.rate,vadesizde_kalacak:r.amount/100,
      vadesiz_hesaplama_tipi:r.reservePct===undefined?"sabit":"yuzde",
      vadesiz_oran:r.reservePct??null, selected_rate_column:spec.column,
      selected_rate_condition:`İlk ${spec.days} gün / fon, harcama veya ek ürün şartı yok`,
      source_table_name:spec.name,raw:Object.fromEntries(Object.entries(r.raw).map(([k,v])=>[k==="Standart oran"?"Tanışma oranı":k,v])),
    }));
    return {ok:true,bands,rawTierCount:bands.length};
  } catch(e) {
    return {ok:false,bands:[],rawTierCount:0,error:String(e)};
  }
}
