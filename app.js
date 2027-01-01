const WELCOME_SUFFIX = " — Tanışma";
const PINNED_BANK = "Hadi Katılım Bankası";
const CAPPED_RATE_BANK = "Ziraat Bankası Günlük Kazanan Hesap";
const STOPAJ_ORANI = 0.175;
const NET_KATSAYI = 1 - STOPAJ_ORANI; // 0.825
const YIL_GUN = 365;
const MAX_GUN_SAYISI = 3650;
const CHART_BRANDS = new Map([
  [PINNED_BANK, ["Hadi Katılım", "hadi.svg"]],
  ["Akbank Serbest Plus Hesap", ["Akbank", "akbank.svg"]],
  ["Alternatifbank VOV Hesap", ["Alternatifbank", "alternatifbank.svg"]],
  ["Anadolubank Renkli Hesap", ["Anadolubank", "anadolubank.svg"]],
  ["Burgan Bank Güldüren Hesap", ["Burgan Bank", "burgan.svg"]],
  ["Burgan Bank ON Hesap", ["ON (Burgan)", "on.svg"]],
  ["DenizBank Kaptan Hesap", ["DenizBank", "denizbank.svg"]],
  ["Enpara Birikim Hesabı", ["Enpara", "enpara.svg"]],
  ["Fibabanka Kiraz Hesap", ["Fibabanka", "fibabanka.png"]],
  ["Garanti BBVA Yanımda Hesap", ["Garanti BBVA", "garanti.svg"]],
  ["HSBC Modern Hesap", ["HSBC", "hsbc.svg"]],
  ["ING Turuncu Hesap", ["ING", "ing.svg"]],
  ["Odeabank Oksijen Hesap", ["Odeabank", "odeabank.svg"]],
  ["QNB Kazandıran Günlük Hesap", ["QNB", "qnb.svg"]],
  ["Şekerbank Gece Gündüz Hesabı", ["Şekerbank", "sekerbank.svg"]],
  ["VakıfBank ARI Hesabı", ["VakıfBank", "vakifbank.svg"]],
  ["Yapı Kredi Sınırsız Hesap", ["Yapı Kredi", "yapikredi.svg"]],
  [CAPPED_RATE_BANK, ["Ziraat Bankası", "ziraat.svg"]],
]);

// Supabase'deki onaylı oranları okumak için kullanılır. Burada YALNIZCA
// proje URL'si ve anon/publishable key vardır — bunlar tarayıcıda çalışması
// için tasarlanmış, gizli olmayan değerlerdir. Erişim kontrolü Supabase RLS
// politikaları tarafından sağlanır (yalnızca is_active/is_enabled=true olan
// satırlar okunabilir). service_role anahtarı veya veritabanı şifresi bu
// dosyada YOKTUR ve olmamalıdır.
const SUPABASE_URL = "https://zlvezpwheycdvzsszrqu.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_u3slgRop1E6jLLJVSprLnA_RZPkgy-g";

// supabase-js CDN betiği yüklenemezse (ör. tamamen çevrimdışıysa) global
// `supabase` tanımsız kalır; bu durumda doğrudan yerel JSON yedeğine geçilir.
const supabaseClient =
  typeof supabase !== "undefined"
    ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const principalInput = document.getElementById("principal");
const inputError = document.getElementById("input-error");
const gunSayisiInput = document.getElementById("gun-sayisi");
const gunSayisiError = document.getElementById("gun-sayisi-error");
const calculateBtn = document.getElementById("calculate-btn");
const resultsSection = document.getElementById("results-section");
const resultsList = document.getElementById("results-list");
const cardTemplate = document.getElementById("bank-card-template");
const ineligibleCardTemplate = document.getElementById("ineligible-card-template");
const grossRateChart = getRateChart("rate-chart");
const equivalentRateChart = getRateChart("equivalent-chart");
const wideRateChart = {
  dialog: document.getElementById("rate-wide-dialog"),
  shell: document.getElementById("rate-wide-shell"),
  close: document.getElementById("rate-wide-close"),
  title: document.getElementById("rate-wide-title"),
  summary: document.getElementById("rate-wide-summary"),
  axis: document.getElementById("rate-wide-axis"),
  list: document.getElementById("rate-wide-list"),
};
let wideChartSession = null;

const tlFormatter = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const tlWholeFormatter = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const percentFormatter = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatTL(value) {
  return tlFormatter.format(value);
}

function formatTLWhole(value) {
  return tlWholeFormatter.format(value);
}

function formatPercent(decimalRatio) {
  return `%${percentFormatter.format(decimalRatio * 100)}`;
}

function digitsOnly(raw) {
  return raw.replace(/\D/g, "");
}

function parsePrincipalInput(raw) {
  const digits = digitsOnly(raw);
  if (!digits) return NaN;
  return Number(digits);
}

function formatPrincipalDisplay(raw) {
  const digits = digitsOnly(raw);
  if (!digits) return "";
  return Number(digits).toLocaleString("tr-TR");
}

function countDigitsBeforeIndex(value, index) {
  let count = 0;
  for (let i = 0; i < index && i < value.length; i++) {
    if (/\d/.test(value[i])) count++;
  }
  return count;
}

function indexAfterNthDigit(value, n) {
  if (n <= 0) return 0;
  let count = 0;
  for (let i = 0; i < value.length; i++) {
    if (/\d/.test(value[i])) {
      count++;
      if (count === n) return i + 1;
    }
  }
  return value.length;
}

function formatWholeTL(value) {
  return `${value.toLocaleString("tr-TR", { maximumFractionDigits: 0 })} TL`;
}

// Supabase'deki bank_rates/banks satırlarını, mevcut data/banks.json
// formatına (banka, altLimit, ustLimit, vadesizdeKalacak, yillikBrutOran,
// not, gerekliFonBakiyesi) eksiksiz dönüştürür. Yalnızca aktif banka +
// aktif oran bandı satırları istenir (RLS zaten aynı kısıtı uyguluyor,
// burada ayrıca açıkça istenir).
async function fetchActiveRatesFromSupabase() {
  const { data, error } = await supabaseClient
    .from("bank_rates")
    .select(
      "alt_limit, ust_limit, vadesizde_kalacak, yillik_brut_oran, note, gerekli_fon_bakiyesi, vadesiz_hesaplama_tipi, vadesiz_oran, banks!inner(name, is_enabled, welcome_days, general_rate_fallback)"
    )
    .eq("is_active", true)
    .eq("banks.is_enabled", true);

  if (error) {
    throw new Error(`Supabase sorgusu başarısız: ${error.message}`);
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error("Supabase'ten boş veya geçersiz veri döndü.");
  }

  const transformed = data.map((row) => {
    const entry = {
      banka: row.banks ? row.banks.name : "",
      tanismaGun: row.banks?.welcome_days ?? null,
      genelOran: row.banks?.general_rate_fallback === true,
      altLimit: Number(row.alt_limit),
      ustLimit: Number(row.ust_limit),
      vadesizdeKalacak: Number(row.vadesizde_kalacak),
      yillikBrutOran: Number(row.yillik_brut_oran),
      not: row.note || "",
      vadesizHesaplamaTipi: row.vadesiz_hesaplama_tipi || "sabit",
    };
    if (row.vadesiz_oran !== null && row.vadesiz_oran !== undefined) {
      entry.vadesizOran = Number(row.vadesiz_oran);
    }
    if (row.gerekli_fon_bakiyesi !== null && row.gerekli_fon_bakiyesi !== undefined) {
      entry.gerekliFonBakiyesi = Number(row.gerekli_fon_bakiyesi);
    }
    return entry;
  });

  const isValid = transformed.every(
    (entry) =>
      entry.banka &&
      Number.isFinite(entry.altLimit) &&
      Number.isFinite(entry.ustLimit) &&
      Number.isFinite(entry.vadesizdeKalacak) &&
      Number.isFinite(entry.yillikBrutOran) &&
      (entry.vadesizHesaplamaTipi !== "yuzde" || Number.isFinite(entry.vadesizOran))
  );
  if (!isValid) {
    throw new Error("Supabase verisinde geçersiz veya eksik sayısal alan(lar) var.");
  }

  return transformed;
}

async function fetchBankDataFromLocalJson() {
  const response = await fetch("data/banks.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Banka verisi yüklenemedi (${response.status})`);
  }
  return response.json();
}

function rateFreshnessMessage(entries, checks) {
  const names = [...new Set(entries.map((entry) => entry.banka))];
  if (!Array.isArray(checks) || !checks.length ||
      checks.some((check) => typeof check?.product !== "string" || typeof check.verified !== "boolean")) {
    return "Oranların güncelliği doğrulanamadı. Hesaplama sistemde kayıtlı oranları kullanıyor.";
  }
  const byProduct = new Map(checks.map(({ product, verified }) => [product, verified]));
  const unverified = names.filter((name) => byProduct.get(name) !== true);
  if (!unverified.length) return "";
  if (unverified.length === names.length) {
    return "Güncel oran kontrolü doğrulanamadı. Hesaplama sistemde kayıtlı oranları kullanıyor.";
  }
  const products = unverified.slice(0, 3).join(", ") +
    (unverified.length > 3 ? ` ve ${unverified.length - 3} ürün daha` : "");
  return `Güncelliği doğrulanamayan ürünler: ${products}. Bu ürünlerde kayıtlı oran kullanılıyor.`;
}

function setRateFreshnessMessage(message) {
  const notice = document.getElementById("rate-freshness-notice");
  notice.textContent = message;
  notice.hidden = !message;
}

async function showLiveRateFreshness(entries) {
  let checks = null;
  try {
    const { data, error } = await supabaseClient.rpc("public_rate_freshness")
      .abortSignal(AbortSignal.timeout(3500));
    if (!error) checks = data;
  } catch {
    // A failed status request does not make usable rate data invalid.
  }
  setRateFreshnessMessage(rateFreshnessMessage(entries, checks));
}

// Keep calculations available on outage, but never label the bundled
// snapshot or a failed source verification as current bank rates.
async function loadBankData() {
  if (supabaseClient) {
    try {
      const entries = await fetchActiveRatesFromSupabase();
      await showLiveRateFreshness(entries);
      return entries;
    } catch (err) {
      console.warn(
        "Supabase'ten oran verisi alınamadı, yerel data/banks.json yedeğine geçiliyor:",
        err
      );
    }
  } else {
    console.warn("Supabase istemcisi kullanılamıyor, yerel data/banks.json yedeğine geçiliyor.");
  }
  const entries = await fetchBankDataFromLocalJson();
  setRateFreshnessMessage("Canlı oran verisi alınamadı. Yedek oranlar kullanılıyor; güncel olmayabilir.");
  return entries;
}

function findBandForBank(entries, principal) {
  return entries.find(
    (entry) => principal >= entry.altLimit && principal <= entry.ustLimit
  );
}

function getMinAltLimit(entries) {
  return entries.reduce((min, entry) => Math.min(min, entry.altLimit), Infinity);
}

function getMaxUstLimit(entries) {
  return entries.reduce((max, entry) => Math.max(max, entry.ustLimit), -Infinity);
}

function buildIneligibleMessage(entries, principal) {
  const minAltLimit = getMinAltLimit(entries);
  const maxUstLimit = getMaxUstLimit(entries);
  if (principal < minAltLimit) {
    return `Bu ürün en az ${formatWholeTL(minAltLimit)} için kullanılabilir.`;
  }
  return `Bu ürün en fazla ${formatWholeTL(maxUstLimit)} için kullanılabilir.`;
}

// "sabit" tipte vadesizde kalan tutar TL cinsinden sabittir (mevcut/varsayılan
// davranış). "yuzde" tipte (ör. Akbank Serbest Plus %10) vadesizde kalan
// tutar, GÜNCEL bakiyenin bir yüzdesidir — bileşik kazanç arttıkça vadesizde
// kalan TL tutarı da büyür, ama oranı sabit kalır.
function getVadesizdeKalan(entry, balance) {
  if (entry.vadesizHesaplamaTipi === "yuzde") {
    return balance * (entry.vadesizOran / 100);
  }
  return Math.min(balance, entry.vadesizdeKalacak);
}

function earningBalance(entry, balance) {
  const net = Math.max(0, balance - getVadesizdeKalan(entry, balance));
  return entry.banka === CAPPED_RATE_BANK ? Math.min(net, 100_000_000) : net;
}

function simulateCompoundNetReturn(entry, principal, days) {
  // Dönem tahmini başlangıç bandını sabit tutar; yalnızca bakiye bileşik büyür.
  let balance = principal;
  for (let day = 0; day < days; day++) {
    const gunlukBrutGetiri = (earningBalance(entry, balance) * entry.yillikBrutOran) / YIL_GUN;
    const gunlukNetGetiri = gunlukBrutGetiri * NET_KATSAYI;
    balance += gunlukNetGetiri;
  }
  return balance - principal;
}

function calculateResult(entry, principal, gunSayisi) {
  const projectionDays = entry.tanismaGun == null ? gunSayisi : Math.min(gunSayisi, entry.tanismaGun);
  const vadesizdeKalan = getVadesizdeKalan(entry, principal);
  const degerlenecekTutar = earningBalance(entry, principal);
  const gunlukBrutGetiri = (degerlenecekTutar * entry.yillikBrutOran) / YIL_GUN;
  const gunlukNetGetiri = gunlukBrutGetiri * NET_KATSAYI;
  const donemNetGetiri = simulateCompoundNetReturn(entry, principal, projectionDays);
  const vadeliMevduatEsdegeri =
    principal > 0 && projectionDays > 0
      ? ((donemNetGetiri / principal) * (YIL_GUN / projectionDays)) / NET_KATSAYI
      : null;

  return {
    banka: entry.banka,
    not: [
      entry.not,
      gunSayisi > projectionDays ? "Tanışma dönemi sonrasındaki getiri dahil değil." : "",
      entry.banka === PINNED_BANK ? "Kâr payı tahminidir, getiri taahhüdü değildir. Hadi listenin başına sabitlenmiştir." : "",
    ].filter(Boolean).join(" "),
    yillikBrutOran: entry.yillikBrutOran,
    vadesizdeKalan,
    degerlenecekTutar,
    gunlukNetGetiri,
    donemNetGetiri,
    gunSayisi: projectionDays,
    tanismaGun: entry.tanismaGun,
    vadeliMevduatEsdegeri,
    gerekliFonBakiyesi: entry.gerekliFonBakiyesi ?? null,
  };
}

function groupByBank(entries) {
  const groups = new Map();
  for (const entry of entries) {
    // Eski yedek veya etiketsiz standart veriyi kendiliğinden kabul etme.
    // Genel oran yalnızca ayrı tanışması olmayan, açıkça etkinleştirilmiş ürünlerde.
    const welcome = entry.banka.endsWith(WELCOME_SUFFIX) && Number.isInteger(entry.tanismaGun) &&
      entry.tanismaGun >= 1 && entry.tanismaGun <= 365 && entry.genelOran !== true;
    const standard = entry.genelOran === true && entry.tanismaGun == null &&
      !entry.banka.endsWith(WELCOME_SUFFIX);
    if ((!welcome && !standard) || Number(entry.gerekliFonBakiyesi ?? 0) !== 0) continue;
    const banka = welcome ? entry.banka.slice(0,-WELCOME_SUFFIX.length) : entry.banka;
    if (standard && entries.some(row=>row.banka===banka+WELCOME_SUFFIX &&
        Number.isInteger(row.tanismaGun) && row.tanismaGun >= 1 && row.tanismaGun <= 365 &&
        row.genelOran !== true && Number(row.gerekliFonBakiyesi ?? 0)===0)) continue;
    if (!groups.has(banka)) {
      groups.set(banka, []);
    }
    groups.get(banka).push(banka === entry.banka ? entry : { ...entry, banka });
  }
  return groups;
}

function formatBankCardName({ banka, tanismaGun }) {
  return tanismaGun ? `${banka} - Tanışma` : banka;
}

function renderEligibleCard(result, rank) {
  const node = cardTemplate.content.cloneNode(true);

  node.querySelector(".rank-badge").textContent = String(rank);
  node.querySelector(".bank-name").textContent = formatBankCardName(result);
  node.querySelector(".rate-value").textContent = formatPercent(result.yillikBrutOran);
  const equivalent = node.querySelector(".rate-effective");
  equivalent.hidden = result.vadeliMevduatEsdegeri === null;
  if (!equivalent.hidden) equivalent.textContent =
    `Vadeli Mevduat Eşdeğeri: ${formatPercent(result.vadeliMevduatEsdegeri)}`;

  node.querySelector(".main-result-value").textContent = formatTL(
    result.gunlukNetGetiri
  );

  node.querySelector(".stat-vadesiz").textContent = formatTLWhole(
    result.vadesizdeKalan
  );
  node.querySelector(".stat-degerlenecek").textContent = formatTLWhole(
    result.degerlenecekTutar
  );
  node.querySelector(".stat-label-donem").textContent = `İlk ${result.gunSayisi} Günde Yaklaşık Getiri`;
  node.querySelector(".stat-otuzgun").textContent = formatTL(result.donemNetGetiri);

  return node;
}

function renderIneligibleCard(item, rank) {
  const node = ineligibleCardTemplate.content.cloneNode(true);

  node.querySelector(".rank-badge").textContent = String(rank);
  node.querySelector(".bank-name").textContent = formatBankCardName(item);
  node.querySelector(".ineligible-message").textContent = item.message;

  return node;
}

function getRateChart(id) {
  const root = document.getElementById(id);
  if (!root) return null;
  const part = (name) => document.getElementById(`${id}-${name}`);
  return {
    root, axis: part("axis"), list: part("list"), scroll: part("scroll"),
    summary: part("summary"), hint: part("hint"), prev: part("prev"), next: part("next"),
    title: part("title"), wide: part("wide"),
  };
}

function buildRateChart(items, field = "yillikBrutOran") {
  return items
    .filter(({ type, data }) => type === "eligible" && Number.isFinite(data[field]) && data[field] >= 0)
    .map(({ data }) => {
      const [label, logo] = CHART_BRANDS.get(data.banka) ?? [data.banka, null];
      return { label, logo, name: formatBankCardName(data), rate: data[field], pinned: data.banka === PINNED_BANK };
    })
    .sort((a, b) => b.rate - a.rate || a.name.localeCompare(b.name, "tr"));
}

function rateChartScale(rows) {
  const largestRate = Math.max(0, ...rows.map(({ rate }) => rate * 100));
  const target = Math.max(5, largestRate / 5);
  const unit = 10 ** Math.floor(Math.log10(target));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * unit).find((n) => n >= target);
  return { step, max: Math.max(step, Math.ceil(largestRate / step) * step) };
}

function updateRateChartHint({ scroll, hint, prev, next }) {
  const maxScroll = scroll.scrollWidth - scroll.clientWidth;
  hint.hidden = maxScroll <= 1;
  scroll.tabIndex = maxScroll > 1 ? 0 : -1;
  prev.disabled = scroll.scrollLeft <= 1;
  next.disabled = scroll.scrollLeft + 1 >= maxScroll;
}

function renderRateChart(chart, rows, { step, max }, principal, days) {
  if (!chart) return;
  const { root, list, axis, summary, scroll } = chart;
  root.hidden = rows.length === 0;
  list.replaceChildren();
  axis.replaceChildren();
  if (root.hidden) return;

  summary.textContent = `${formatTLWhole(principal)} · ${days.toLocaleString("tr-TR")} gün · ${rows.length} ürün`;
  list.style.setProperty("--grid-step", `${100 * step / max}%`);
  for (let i = 0; i <= Math.round(max / step); i++) {
    const tick = i * step;
    const label = document.createElement("span");
    label.textContent = `%${tick.toLocaleString("tr-TR")}`;
    label.style.bottom = `${100 * tick / max}%`;
    axis.append(label);
  }
  for (const row of rows) {
    const column = document.createElement("li");
    column.className = row.pinned ? "rate-chart-column rate-chart-column-pinned" : "rate-chart-column";
    column.title = row.name;
    const plot = document.createElement("div");
    plot.className = "rate-chart-plot";
    plot.style.setProperty("--bar-height", `${100 * (row.rate * 100) / max}%`);
    const bar = document.createElement("div");
    bar.className = "rate-chart-bar";
    bar.setAttribute("aria-hidden", "true");
    const value = document.createElement("span");
    value.className = "rate-chart-value";
    value.textContent = formatPercent(row.rate);
    plot.append(bar, value);
    const brand = document.createElement("div");
    brand.className = "rate-chart-brand";
    if (row.logo) {
      const image = document.createElement("img");
      image.className = "rate-chart-logo";
      image.alt = "";
      image.decoding = "async";
      image.addEventListener("error", () => image.remove(), { once: true });
      image.src = `./icons/banks/${row.logo}`;
      brand.append(image);
    }
    const name = document.createElement("span");
    name.textContent = row.label;
    brand.append(name);
    column.append(plot, brand);
    list.append(column);
  }
  scroll.scrollLeft = 0;
  updateRateChartHint(chart);
}

async function showWideRateChart(chart) {
  const { dialog, shell, title, summary, axis, list } = wideRateChart;
  if (!dialog?.showModal || dialog.open || chart.root.hidden) return;
  title.textContent = chart.title.textContent;
  summary.textContent = chart.summary.textContent;
  axis.replaceChildren(...Array.from(chart.axis.children, (label) => label.cloneNode(true)));
  list.replaceChildren(...Array.from(chart.list.children, (column) => column.cloneNode(true)));
  list.style.setProperty("--grid-step", chart.list.style.getPropertyValue("--grid-step"));
  shell.classList.toggle("equivalent-chart", chart === equivalentRateChart);
  const session = { trigger: chart.wide, locked: false };
  wideChartSession = session;
  dialog.showModal();

  // Bazı telefonlar yalnızca tam ekranda yön kilidine izin verir. İzin yoksa
  // dialog, portre ekranda CSS ile yatay dönmüş görünümünü korur.
  if (typeof matchMedia !== "function" || !matchMedia("(pointer: coarse) and (orientation: portrait)").matches ||
      typeof screen.orientation?.lock !== "function" || typeof shell.requestFullscreen !== "function" || document.fullscreenElement) return;
  try {
    await shell.requestFullscreen();
    if (wideChartSession !== session || !dialog.open) {
      if (document.fullscreenElement === shell) await document.exitFullscreen();
      return;
    }
    await screen.orientation.lock("landscape");
    if (wideChartSession === session && dialog.open) session.locked = true;
    else if (!wideChartSession) screen.orientation.unlock();
  } catch {
    if (wideChartSession === session && document.fullscreenElement === shell) {
      await document.exitFullscreen().catch(() => {});
    }
  }
}

function finishWideRateChart() {
  const session = wideChartSession;
  wideChartSession = null;
  if (session?.locked) screen.orientation.unlock();
  if (document.fullscreenElement === wideRateChart.shell) document.exitFullscreen().catch(() => {});
  session?.trigger.focus({ preventScroll: true });
}

function renderResults(items, principal, days) {
  resultsList.innerHTML = "";

  items.forEach((item, index) => {
    const rank = index + 1;
    const node =
      item.type === "eligible"
        ? renderEligibleCard(item.data, rank)
        : renderIneligibleCard(item.data, rank);
    resultsList.appendChild(node);
  });

  resultsSection.hidden = items.length === 0;
  const gross = buildRateChart(items);
  const equivalent = buildRateChart(items, "vadeliMevduatEsdegeri");
  const scale = rateChartScale([...gross, ...equivalent]);
  renderRateChart(grossRateChart, gross, scale, principal, days);
  renderRateChart(equivalentRateChart, equivalent, scale, principal, days);
}

function showInputError(message) {
  inputError.textContent = message;
  inputError.hidden = false;
}

function clearInputError() {
  inputError.hidden = true;
  inputError.textContent = "";
}

function showGunSayisiError(message) {
  gunSayisiError.textContent = message;
  gunSayisiError.hidden = false;
}

function clearGunSayisiError() {
  gunSayisiError.hidden = true;
  gunSayisiError.textContent = "";
}

async function handleCalculate() {
  clearInputError();
  clearGunSayisiError();
  resultsSection.hidden = true;

  const principal = parsePrincipalInput(principalInput.value);
  const gunSayisi = parsePrincipalInput(gunSayisiInput.value);

  if (!digitsOnly(principalInput.value)) {
    showInputError("Lütfen bir tutar girin.");
    return;
  }
  if (!Number.isFinite(principal) || principal <= 0) {
    showInputError("Lütfen geçerli bir tutar girin.");
    return;
  }

  if (!digitsOnly(gunSayisiInput.value)) {
    showGunSayisiError("Lütfen değerlendirme süresini gün olarak girin.");
    return;
  }
  if (!Number.isFinite(gunSayisi) || gunSayisi <= 0) {
    showGunSayisiError("Lütfen geçerli bir gün sayısı girin.");
    return;
  }
  if (gunSayisi > MAX_GUN_SAYISI) {
    showGunSayisiError(`Değerlendirme süresi en fazla ${MAX_GUN_SAYISI} gün olabilir.`);
    return;
  }

  calculateBtn.disabled = true;
  calculateBtn.textContent = "Hesaplanıyor...";

  try {
    const bankData = await loadBankData();
    const groups = groupByBank(bankData);

    const evaluateBank = (banka, entries) => {
      const band = findBandForBank(entries, principal);
      if (band && earningBalance(band,principal)>0) {
        return {
          type: "eligible",
          data: calculateResult(band, principal, gunSayisi),
        };
      }
      return {
        type: "ineligible",
        data: { banka, tanismaGun: entries[0].tanismaGun, message: band ? "Bu tutarda faiz işlemez." : buildIneligibleMessage(entries, principal) },
      };
    };

    const pinnedEntries = groups.get(PINNED_BANK);
    groups.delete(PINNED_BANK);
    const pinned = pinnedEntries ? [evaluateBank(PINNED_BANK,pinnedEntries)] : [];
    const others = [];
    for (const [banka, entries] of groups) {
      others.push(evaluateBank(banka, entries));
    }

    const eligibleOthers = others
      .filter((item) => item.type === "eligible")
      .sort((a, b) => b.data.gunlukNetGetiri - a.data.gunlukNetGetiri);

    const ineligibleOthers = others
      .filter((item) => item.type === "ineligible")
      .sort((a, b) => a.data.banka.localeCompare(b.data.banka, "tr"));

    if (!groups.size && !pinned.length) throw new Error("Doğrulanmış oran yüklenemedi.");
    renderResults([...pinned, ...eligibleOthers, ...ineligibleOthers], principal, gunSayisi);
  } catch (err) {
    console.error(err);
    showInputError("Banka verileri yüklenirken bir hata oluştu.");
  } finally {
    calculateBtn.disabled = false;
    calculateBtn.textContent = "Hesapla";
  }
}

calculateBtn.addEventListener("click", handleCalculate);
for (const chart of [grossRateChart, equivalentRateChart]) {
  if (!chart) continue;
  chart.wide?.addEventListener("click", () => showWideRateChart(chart));
  for (const [button, direction] of [[chart.prev, -1], [chart.next, 1]]) {
    button.addEventListener("click", () => chart.scroll.scrollBy(direction * chart.scroll.clientWidth * .8, 0));
  }
  const update = () => updateRateChartHint(chart);
  chart.scroll.addEventListener("scroll", update, { passive: true });
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(update).observe(chart.scroll);
}
wideRateChart.close?.addEventListener("click", () => wideRateChart.dialog.close());
wideRateChart.dialog?.addEventListener("close", finishWideRateChart);
wideRateChart.dialog?.addEventListener("click", (event) => {
  if (event.target === wideRateChart.dialog) wideRateChart.dialog.close();
});
principalInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    handleCalculate();
  }
});
gunSayisiInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    handleCalculate();
  }
});

principalInput.addEventListener("input", () => {
  const cursorPos = principalInput.selectionStart ?? principalInput.value.length;
  const digitsBeforeCursor = countDigitsBeforeIndex(principalInput.value, cursorPos);

  const formatted = formatPrincipalDisplay(principalInput.value);
  principalInput.value = formatted;

  const newCursorPos = indexAfterNthDigit(formatted, digitsBeforeCursor);
  principalInput.setSelectionRange(newCursorPos, newCursorPos);
});

gunSayisiInput.addEventListener("input", () => {
  const cursorPos = gunSayisiInput.selectionStart ?? gunSayisiInput.value.length;
  const digitsBeforeCursor = countDigitsBeforeIndex(gunSayisiInput.value, cursorPos);

  const cleaned = digitsOnly(gunSayisiInput.value);
  gunSayisiInput.value = cleaned;

  const newCursorPos = Math.min(digitsBeforeCursor, cleaned.length);
  gunSayisiInput.setSelectionRange(newCursorPos, newCursorPos);
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch((err) => {
      console.error("Service worker kaydı başarısız:", err);
    });
  });
}
