import { assert, assertEquals, assertNotEquals } from "jsr:@std/assert@1";
import { fetchSourcePage, publicationSignature } from "./index.ts";
import {
  parseWithTableRecovery,
  removeAdjacentTableCopies,
} from "./source-recovery.ts";
import { parseStandardProduct, SEKER_WELCOME_URL } from "./standard-rates.ts";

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
