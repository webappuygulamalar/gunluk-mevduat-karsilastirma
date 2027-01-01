import { assert, assertEquals, assertNotEquals } from "jsr:@std/assert@1";
import {
  fetchSourcePage,
  parseTomBank,
  publicationSignature,
} from "./index.ts";
import {
  parseWithTableRecovery,
  removeAdjacentTableCopies,
} from "./source-recovery.ts";
import {
  ALTERNATIF_VOV_EN_URL,
  ALTERNATIF_VOV_URL,
  parseStandardProduct,
  parseWelcomeProduct,
  SEKER_WELCOME_URL,
} from "./standard-rates.ts";

const onTable =
  `<table><tr><th>TL Bakiye</th><th>Vadesiz Bakiye</th><th>Faiz Oranı</th><th>ON Extra Faizi ile</th></tr>
<tr><td>10.000–49.999 TL</td><td>5.000 TL</td><td>%40</td><td>%45</td></tr>
<tr><td>50.000–100.000 TL</td><td>10.000 TL</td><td>%41</td><td>%45</td></tr></table>`;
const parseOn = (html: string) =>
  parseStandardProduct("Burgan Bank ON Hesap", html);

Deno.test("shared recovery reuses the existing exact parser and rate policy", async () => {
  const duplicate = onTable + "\n  " + onTable + onTable;
  assert(!parseOn(duplicate).ok);
  const result = await parseWithTableRecovery(duplicate, parseOn);
  assert(result.parsed.ok);
  assertEquals(result.tableCopiesRemoved, 2);
  assertEquals(result.parsed.bands.map((b) => b.yillik_brut_oran), [.40, .41]);
  assertEquals(
    publicationSignature(result.parsed),
    publicationSignature(parseOn(onTable)),
  );
  const changed = await parseWithTableRecovery(
    duplicate.replaceAll("%40", "%39"),
    parseOn,
  );
  assert(changed.parsed.ok);
  assertNotEquals(
    publicationSignature(result.parsed),
    publicationSignature(changed.parsed),
  );
  assertNotEquals(
    publicationSignature(result.parsed),
    publicationSignature({
      ...result.parsed,
      bands: result.parsed.bands.map((b) => ({
        ...b,
        selected_rate_condition: "Ek ürün şartı",
      })),
    }),
  );
});

Deno.test("conflicting tables, dates, labels, nested tables and malformed values are not repaired", async () => {
  for (
    const page of [
      onTable + onTable.replace("%40", "%39"),
      onTable + onTable.replace("5.000 TL", "6.000 TL"),
      onTable + "<p>1 Ocak itibarıyla</p>" + onTable,
      onTable + "Ek ürün alanlara özel" + onTable,
      onTable + "<!-- alternate campaign -->" + onTable,
      `<div>${onTable}</div><div>${onTable}</div>`,
      onTable + onTable + onTable.replace("%41", "%39"),
      (onTable + onTable).replaceAll("%40", "Eksik"),
    ]
  ) {
    const original = parseOn(page);
    assert(!original.ok);
    assertEquals(await parseWithTableRecovery(page, parseOn), {
      parsed: original,
      tableCopiesRemoved: 0,
    });
  }
  assertEquals(
    removeAdjacentTableCopies(
      `<table><tr><td>${onTable}${onTable}</td></tr></table>`,
    ).removed,
    0,
  );
  let executions = 0;
  await parseWithTableRecovery(onTable + onTable, () => {
    executions++;
    return { ok: true };
  });
  assertEquals(executions, 1);
});

Deno.test("official fallback registry handles a permanent move and reports the successful read", async () => {
  const primary = "https://www.fibabanka.com.tr/mevduat/kiraz-hesap?tab=5";
  const fallback =
    "https://www.fibabanka.com.tr/mevduat/kiraz-hesap-hos-geldin-faizi";
  for (
    const [input, status, urls, fallbackUsed] of [
      [primary, 410, [primary, fallback], true],
      [primary, 404, [primary, fallback], true],
      [primary + "&other=1", 404, [primary + "&other=1"], false],
      [fallback, 503, [fallback, fallback], false],
      [primary, 403, [primary], false],
    ] as const
  ) {
    const observed: string[] = [];
    const result = await fetchSourcePage(input, false, {
      now: () => 0,
      sleep: () => Promise.resolve(),
      request: ((url: URL) => {
        observed.push(url.href);
        return Promise.resolve(
          observed.length === 1
            ? new Response(null, { status })
            : new Response("official"),
        );
      }) as typeof fetch,
    });
    assertEquals(observed, [...urls]);
    if (urls.length === 2) {
      assert(result.ok);
      assertEquals(result.observation, {
        resolvedUrl: urls[1],
        attempts: 2,
        recoveryRoute: fallbackUsed,
      });
    } else assert(!result.ok);
  }
});

Deno.test("a long Retry-After is respected without using the fallback to evade it", async () => {
  const urls: string[] = [];
  const r = await fetchSourcePage(SEKER_WELCOME_URL, false, {
    now: () => 0,
    sleep: () => Promise.reject(new Error("unexpected sleep")),
    request: ((url: URL) => {
      urls.push(url.href);
      return Promise.resolve(
        new Response(null, { status: 503, headers: { "Retry-After": "30" } }),
      );
    }) as typeof fetch,
  });
  assert(!r.ok);
  assertEquals(urls, [SEKER_WELCOME_URL]);
});

Deno.test("VOV preserves failure after timeouts on both official language pages", async () => {
  const urls: string[] = [];
  const delays: number[] = [];
  const result = await fetchSourcePage(ALTERNATIF_VOV_URL, true, {
    now: () => 0,
    sleep: (ms) => { delays.push(ms); return Promise.resolve(); },
    request: ((url: URL) => {
      urls.push(url.href);
      return Promise.reject(new TypeError("connection timeout"));
    }) as typeof fetch,
  });
  assertEquals(urls, [ALTERNATIF_VOV_URL, ALTERNATIF_VOV_EN_URL, ALTERNATIF_VOV_EN_URL]);
  assertEquals(delays, [400, 1200]);
  assert(!result.ok);
  assert(result.error.includes("3 deneme"));
});

Deno.test("Hadi accepts its renamed non-earning balance header without switching rate columns", async () => {
  const html = await Deno.readTextFile(
    new URL("./fixtures/tombank_full_structure_20261026.html", import.meta.url),
  );
  const original = parseTomBank(html);
  const updated = html.replaceAll(
    "Vadesiz Alt Limit",
    "Kâr Payı Ödenmeyen Tutar",
  );
  assertNotEquals(updated, html);
  const revised = parseTomBank(updated);
  assert(original.ok && revised.ok);
  assertEquals(publicationSignature(revised), publicationSignature(original));
  assert(
    !parseTomBank(
      updated.replaceAll(
        "Kâr Payı Ödenmeyen Tutar",
        "Faizli Tutara Aktarılan Tutar",
      ),
    ).ok,
  );
});

Deno.test("VOV official Turkish and English pages yield the same welcome signature, not standard or add-on rates", async () => {
  const table = (headers: string[], open: string) =>
    `<table><thead><tr>${
      headers.map((h) => `<th>${h}</th>`).join("")
    }</tr></thead><tbody>
    <tr><td>TL</td><td>20.000-250.000</td><td>%43</td><td>%33</td><td>20.000TL</td></tr>
    <tr><td>TL</td><td>250.001-${open}</td><td>%42</td><td>%32</td><td>40.000TL</td></tr></tbody></table>`;
  const tr = `<p>İlk 45 gün avantajlı faiz.</p>` +
    table([
      "Döviz Cinsi",
      "Tutar Aralığı",
      "Avantajlı Tanışma Faizi",
      "Standart Faiz Oranı**",
      "Vadesiz Hesapta Kalan Tutar",
    ], "üzeri");
  const en = `<li>VOV Account Has A 45-Day Welcome Period.</li>` +
    table([
      "Currency Unit",
      "Range of Amount",
      "Advantageous Welcome Interest Rates",
      "Standard Interest Rates*",
      "Amounts That Will Remain in Demand Account",
    ], "above");
  const parse = (html: string) =>
    parseWelcomeProduct("Alternatifbank VOV Hesap — Tanışma", html);
  const turkish = parse(tr);
  const english = parse(en);
  assert(turkish.ok && english.ok);
  assertEquals(publicationSignature(turkish), publicationSignature(english));
  assertEquals(english.bands.map((b) => b.yillik_brut_oran), [.43, .42]);
  assertEquals(english.bands[1].alt_limit, 250000.01);
  assertNotEquals(
    publicationSignature(parse(en.replace("%43", "%42"))),
    publicationSignature(turkish),
  );
  assert(!parse(en.replace("45-Day", "60-Day")).ok);
  assert(
    !parse(
      en.replace("Advantageous Welcome Interest Rates", "Bonus Interest Rates"),
    ).ok,
  );
  assert(!parse(en + tr).ok);
  const urls: string[] = [];
  const result = await fetchSourcePage(ALTERNATIF_VOV_URL, true, {
    now: () => 0,
    sleep: () => Promise.resolve(),
    request: ((url: URL) => {
      urls.push(url.href);
      return Promise.resolve(
        urls.length === 1
          ? new Response(null, { status: 504 })
          : new Response(en),
      );
    }) as typeof fetch,
  });
  assertEquals(urls, [ALTERNATIF_VOV_URL, ALTERNATIF_VOV_EN_URL]);
  assert(
    result.ok && parse(result.html).ok && result.observation.recoveryRoute,
  );
});

Deno.test("after two full 15 s timeouts, a third official read has time left within the bounded window", async () => {
  let time = 0;
  const urls: string[] = [];
  const result = await fetchSourcePage(SEKER_WELCOME_URL, false, {
    now: () => time,
    sleep: (ms: number) => {
      time += ms;
      return Promise.resolve();
    },
    request: ((url: URL) => {
      urls.push(url.href);
      if (urls.length <= 2) {
        time += 15000;
        return Promise.reject(new TypeError("timeout"));
      }
      time += 4000;
      return Promise.resolve(new Response("ok"));
    }) as typeof fetch,
  });
  const cdn = SEKER_WELCOME_URL.replace("//www.", "//cdn.");
  assertEquals(urls, [SEKER_WELCOME_URL, cdn, cdn]);
  assertEquals(time, 35600);
  assert(result.ok);
  assertEquals(result.observation.attempts, 3);
});
