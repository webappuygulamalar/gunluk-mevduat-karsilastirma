import { assert, assertEquals } from "jsr:@std/assert@1";
import { parseStandardProduct, STANDARD_PRODUCTS, parseWelcomeProduct, WELCOME_PRODUCTS, welcomeProductName } from "./standard-rates.ts";

const table = (headers: string[], rows: string[][]) =>
  `<table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>` +
  rows.map(row => `<tr>${row.map(c => `<td>${c}</td>`).join("")}</tr>`).join("") + "</tbody></table>";
const h = ["TL Bakiye", "Faiz İşletilmeyecek Bakiye", "Faiz Oranı", "ON Extra Faizi ile"];
const rows = [["10.500–49.999 TL","10.000 TL","%37,00","%42,50"],["50.000–250.000 TL","12.500 TL","37,00%","42,50%"]];

Deno.test("ON Base policy: never selects ON Extra / Plus or competitor table", () => {
  const result = parseStandardProduct("Burgan Bank ON Hesap", table(h,rows));
  assert(result.ok);
  assertEquals(result.bands.map(b => [b.alt_limit,b.ust_limit,b.yillik_brut_oran,b.vadesizde_kalacak]), [
    [10500,49999.99,.37,10000], [50000,250000,.37,12500],
  ]);
  assert(!parseStandardProduct("Burgan Bank ON Hesap", table(h,rows)+table(h,rows)).ok);
  assert(!parseStandardProduct("Burgan Bank ON Hesap", table(h.map((x,i)=>i===2?"Kampanya Faizi":x),rows)).ok);
  assert(!parseStandardProduct("Burgan Bank ON Hesap", table(h,rows.map((r,i)=> i ? ["60.000–250.000 TL",...r.slice(1)]:r))).ok);
});

Deno.test("Deniz: remain unavailable when net cannot match, select rate using after-reserve balance", () => {
  const name = "DenizBank Kaptan Hesap";
  const result = parseStandardProduct(name, table(
    ["TL Bakiye","Vadesiz Bakiye","Hoş Geldin Faiz Oran (İlk 90 Gün)*","Standart Faiz Oranı (91. gün ve sonrası)*"],
    [["10.000–49.999 TL","10.000 TL","42.00%","20.00%"],["50.000–100.000 TL","20.000 TL","49.00%","30.00%"]],
  ));
  assert(result.ok);
  assertEquals(result.bands.map(b=>[b.alt_limit,b.ust_limit,b.vadesizde_kalacak,b.yillik_brut_oran]), [
    [20000,49999.99,10000,.20], [50000,69999.99,20000,.20], [70000,100000,20000,.30],
  ]);
});

Deno.test("Ziraat: net bracket and cap are both independent of published gross bracket", () => {
  const html = `Faizlendirilecek maksimum tutar 100.000.000 TL’dir.` +
    table(["Günlük Kazanan Hesap-Tutar Aralığı (TL)","Faizlendirilmeyecek Tutar (TL)"],
      [["50.000-99.999","15.000"],["100.000 ve üzeri","20.000"]]) +
    table(["Faizlendirilecek Tutar Aralığı (TL)","Faiz Oranı (%)"],[["0-49.999","20"],["50.000-100.000.000","30"]]);
  const name = "Ziraat Bankası Günlük Kazanan Hesap";
  assertEquals(parseStandardProduct(name,html).bands.map(b=>[b.alt_limit,b.ust_limit,b.yillik_brut_oran]), [
    [50000,64999.99,.2], [65000,99999.99,.3], [100000,9999999999,.3],
  ]);
  assert(!parseStandardProduct(name,html.replace("maksimum tutar 100.000.000", "maksimum tutar 90.000.000")).ok);
});

Deno.test("Registry excludes products without unrestricted verified rates", () => {
  const names = new Set(STANDARD_PRODUCTS.map(p => p.name as string));
  assertEquals(names.size, STANDARD_PRODUCTS.length);
  for (const name of ["Fibabanka Fonlu Kiraz", "ING Hoş geldin", "Odeabank Yeni Müşteriye Özel Oksijen","QNB","CEPTETEB Marifetli Hesap"]) {
    assert(!names.has(name));
    assert(!parseStandardProduct(name,table(h,rows)).ok);
  }
});

Deno.test("Welcome registry admits only the authorised match, not an ongoing or extra rate",()=>{
  assert(!WELCOME_PRODUCTS.some(p=>/Fonlu|Hadi|ON Hesap|Enpara|Garanti|Ziraat|Serbest Plus/.test(p.name)));
  const name=welcomeProductName("Burgan Bank Güldüren Hesap");
  const html=table(["TL Bakiye","Vadesiz Bakiye","Hoş Geldin Faiz Oranı(ilk 90 gün)","Standart Faiz Oranı(91. gün ve sonrası)"],
    [["10.500–49.999 TL","10.000 TL","%42,50","%37"],["50.000–250.000 TL","12.500 TL","%43","%35"]]);
  const result=parseWelcomeProduct(name,table(h,rows)+html);
  assert(result.ok);
  assertEquals(result.bands.map(b=>b.yillik_brut_oran),[.425,.43]);
  assert(!parseWelcomeProduct(name,table(h,rows)).ok);
  assert(!parseWelcomeProduct(name,html.replace("ilk 90 gün","ilk 30 gün")).ok);
});
