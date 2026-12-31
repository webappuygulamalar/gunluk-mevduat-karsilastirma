import { DOMParser, type Element } from "jsr:@b-fuze/deno-dom@0.1.48";
import {
  ALTERNATIF_VOV_EN_URL,
  ALTERNATIF_VOV_URL,
  SEKER_WELCOME_URL,
} from "./standard-rates.ts";

type RecoveryRoute = {
  readonly fallback: string;
  readonly failures: readonly (number | "network")[];
};

const FIBA_KIRAZ = "https://www.fibabanka.com.tr/mevduat/kiraz-hesap";
const FIBA_REPLACEMENT = {
  fallback: `${FIBA_KIRAZ}-hos-geldin-faizi`,
  failures: [404, 410],
} as const;
const TEMPORARY_FAILURES = ["network", 408, 500, 502, 503, 504] as const;
const OFFICIAL_ROUTES: ReadonlyMap<string, RecoveryRoute> = new Map<
  string,
  RecoveryRoute
>([
  [FIBA_KIRAZ, FIBA_REPLACEMENT],
  [`${FIBA_KIRAZ}?tab=5`, FIBA_REPLACEMENT],
  [FIBA_KIRAZ.replace("//www.", "//"), FIBA_REPLACEMENT],
  [`${FIBA_KIRAZ.replace("//www.", "//")}?tab=5`, FIBA_REPLACEMENT],
  [SEKER_WELCOME_URL, {
    fallback: SEKER_WELCOME_URL.replace("//www.", "//cdn."),
    failures: TEMPORARY_FAILURES,
  }],
  [ALTERNATIF_VOV_URL, {
    fallback: ALTERNATIF_VOV_EN_URL,
    failures: TEMPORARY_FAILURES,
  }],
  ["https://tombank.com.tr/gunluk-kazandiran-hesap.html", {
    fallback: "https://www.hadibank.com.tr/gunluk-kazandiran-hesap.html",
    failures: [404, 410, ...TEMPORARY_FAILURES],
  }],
]);

export function officialRecoveryRoute(
  original: URL,
): RecoveryRoute | undefined {
  return OFFICIAL_ROUTES.get(original.href);
}

// Do not turn distinct promotions or date sections into one table. Only remove
// byte-equivalent, adjacent sibling tables; even intervening comments or text
// are treated as context. Nested tables can carry layout or scope, so leave them.
export function removeAdjacentTableCopies(
  html: string,
): { html: string; removed: number } {
  if (html.length > 2_000_000) return { html, removed: 0 };
  const doc = new DOMParser().parseFromString(html, "text/html");
  let removed = 0;
  for (const table of doc.querySelectorAll("table")) {
    if (table.parentElement?.closest("table") || table.querySelector("table")) {
      continue;
    }
    let prev = table.previousSibling;
    while (prev?.nodeType === 3 && !prev.textContent.trim()) {
      prev = prev.previousSibling;
    }
    if (prev?.nodeType !== 1) continue;
    const previous = prev as Element;
    if (
      previous.tagName !== "TABLE" || previous.outerHTML !== table.outerHTML
    ) continue;
    table.remove();
    removed++;
  }
  return removed && doc.documentElement
    ? { html: doc.documentElement.outerHTML, removed }
    : { html, removed: 0 };
}

export async function parseWithTableRecovery<T extends { ok: boolean }>(
  html: string,
  parse: (page: string) => T | Promise<T>,
): Promise<{ parsed: T; tableCopiesRemoved: number }> {
  const original = await parse(html);
  if (original.ok) return { parsed: original, tableCopiesRemoved: 0 };
  const deduplicated = removeAdjacentTableCopies(html);
  if (!deduplicated.removed) return { parsed: original, tableCopiesRemoved: 0 };
  const parsed = await parse(deduplicated.html);
  // Retain the original diagnostic if this was not a confirmed recovery.
  return parsed.ok
    ? { parsed, tableCopiesRemoved: deduplicated.removed }
    : { parsed: original, tableCopiesRemoved: 0 };
}
