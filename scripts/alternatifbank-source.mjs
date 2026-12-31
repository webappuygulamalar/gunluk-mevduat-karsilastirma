import { pathToFileURL } from "node:url";

export const sources = {
  tr: "https://www.alternatifbank.com.tr/bireysel/mevduat/vadeli-mevduat/vov-hesap",
  en: "https://www.alternatifbank.com.tr/en/retail/deposit/time-deposit-account/vov-account",
};
const maxHtmlBytes = 700_000;

export async function readBankPage(lang, request = fetch) {
  if (!Object.hasOwn(sources, lang)) throw new Error("unknown_source");
  const response = await request(sources[lang], {
    redirect: "error",
    headers: { Accept: "text/html", "Cache-Control": "no-cache", Pragma: "no-cache" },
    signal: AbortSignal.timeout(18_000),
  });
  if (!response.ok || response.url !== sources[lang] || !response.body ||
      !/^text\/html(?:[;\s]|$)/i.test(response.headers.get("content-type") ?? "")) {
    await response.body?.cancel().catch(() => {});
    throw new Error(`source_${lang}_${response.status}`);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let html = "";
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxHtmlBytes) throw new Error(`source_${lang}_too_large`);
      html += decoder.decode(value, { stream: true });
    }
    html += decoder.decode();
  } finally {
    await reader.cancel().catch(() => {});
  }
  if (!html.trim()) throw new Error(`source_${lang}_empty`);
  return { html, bytes };
}

async function main() {
  const [tr, en] = await Promise.all([readBankPage("tr"), readBankPage("en")]);
  console.log(`Official HTML obtained: TR ${tr.bytes} bytes; EN ${en.bytes} bytes.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    const reason = error.cause?.code ?? error.code ?? error.name;
    console.error(`Official source probe failed: ${reason}`);
    process.exitCode = 1;
  });
}
