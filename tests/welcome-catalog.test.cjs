const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const root = path.join(__dirname,"..");
const entries = JSON.parse(fs.readFileSync(path.join(root,"data/banks.json"),"utf8"));
const script = fs.readFileSync(path.join(root,"app.js"),"utf8");

function load(data, globals = {}) {
  const inputs = new Map();
  const template = { content: { cloneNode() {
    const values = new Map();
    return { querySelector(selector) {
      if (!values.has(selector)) values.set(selector, {});
      return values.get(selector);
    }};
  }}};
  const ctx = vm.createContext({
    document: { getElementById(id) {
      if (id.endsWith("-template")) return template;
      if (!inputs.has(id)) inputs.set(id, { addEventListener() {} });
      return inputs.get(id);
    }}, navigator: {}, console, data, AbortSignal, ...globals,
  });
  vm.runInContext(script + (data ? "\nloadBankData=async()=>data;" : "") +
    "\nrenderResults=items=>{ rows=items; };", ctx);
  return { ctx, inputs };
}

test("Calculate identifies the unverified product without altering the displayed rates", async () => {
  const alternative = "Alternatifbank VOV Hesap — Tanışma";
  const example = name => ({ banks: { name, general_rate_fallback: name !== alternative,
    welcome_days: name === alternative ? 45 : null }, alt_limit: 1000, ust_limit: 1000000,
    yillik_brut_oran: .43, vadesizde_kalacak: 1000 });
  const response = { data: [{ product: "Hadi Katılım Bankası", verified: true },
    { product: alternative, verified: false }] };
  const { ctx, inputs } = load(null, { supabase: { createClient: () => ({
    from: () => ({ select: () => ({ eq: () => ({ eq: async () =>
      ({ data: [example("Hadi Katılım Bankası"), example(alternative)] }) }) }) }),
    rpc: (name) => { assert.equal(name, "public_rate_freshness"); return { abortSignal: async () => response }; },
  }) } });
  inputs.get("principal").value = "100000";
  inputs.get("gun-sayisi").value = "30";
  await vm.runInContext("handleCalculate()", ctx);
  const notice = inputs.get("rate-freshness-notice");
  assert.equal(notice.hidden, false);
  assert.match(notice.textContent, /Alternatifbank.*kayıtlı oran/);
  assert.doesNotMatch(notice.textContent, /Hadi/);
  assert.deepEqual(Array.from(ctx.rows, x => x.data.yillikBrutOran), [.43,.43]);
  response.data[1].verified = true;
  await vm.runInContext("handleCalculate()", ctx);
  assert.equal(notice.hidden, true);
  response.error = { message: "Unavailable" };
  await vm.runInContext("handleCalculate()", ctx);
  assert.match(notice.textContent, /güncelliği doğrulanamadı/);
  assert.equal(ctx.rows.length, 2);
});

test("Calculate labels the bundled JSON explicitly when live rates are unavailable", async () => {
  const { ctx, inputs } = load(null, { fetch: async () => ({ ok: true, json: async () => entries }),
    console: { ...console, warn() {} } });
  inputs.get("principal").value = "100000";
  inputs.get("gun-sayisi").value = "30";
  await vm.runInContext("handleCalculate()", ctx);
  assert.match(inputs.get("rate-freshness-notice").textContent, /Yedek oranlar kullanılıyor/);
  assert.ok(ctx.rows.length > 0);
});

test("Only the welcome product name has a suffix; rate cells contain just percentages", () => {
  const {ctx}=load(entries);
  const actual=vm.runInContext(`(() => {
    const common={yillikBrutOran:.42,vadeliMevduatEsdegeri:null,gunlukNetGetiri:1,
      vadesizdeKalan:1,degerlenecekTutar:99,donemNetGetiri:20,gunSayisi:32,not:"Kart altında gösterilmez."};
    const welcome=renderEligibleCard({...common,banka:"DenizBank Kaptan Hesap",tanismaGun:90},2);
    const general=renderEligibleCard({...common,banka:"Hadi Katılım Bankası",tanismaGun:null},1);
    const unavailable=renderIneligibleCard({banka:"DenizBank Kaptan Hesap",tanismaGun:90,message:"Limit"},3);
    return [welcome.querySelector(".bank-name").textContent,welcome.querySelector(".rate-value").textContent,
      general.querySelector(".bank-name").textContent,general.querySelector(".rate-value").textContent,
      unavailable.querySelector(".bank-name").textContent,welcome.querySelector(".bank-note").textContent,
      general.querySelector(".bank-note").textContent];
  })()`,ctx);
  assert.deepEqual(Array.from(actual),["DenizBank Kaptan Hesap - Tanışma","%42,00","Hadi Katılım Bankası","%42,00",
    "DenizBank Kaptan Hesap - Tanışma",undefined,undefined]);
});

test("The rate chart reuses the current eligible results and every catalog product has a local logo", async () => {
  const { ctx, inputs } = load(entries);
  inputs.get("principal").value = "100000";
  inputs.get("gun-sayisi").value = "32";
  await vm.runInContext("handleCalculate()", ctx);
  const chart = vm.runInContext("buildRateChart(rows)", ctx);
  const equivalent = vm.runInContext('buildRateChart(rows, "vadeliMevduatEsdegeri")', ctx);
  assert.equal(chart.find(row => row.name === "Hadi Katılım Bankası").pinned, true);
  const eligible = ctx.rows.filter(row => row.type === "eligible");
  for (const [rows, field] of [[chart, "yillikBrutOran"], [equivalent, "vadeliMevduatEsdegeri"]]) {
    assert.deepEqual(Array.from(rows, row => row.rate),
      Array.from(eligible, row => row.data[field]).sort((a, b) => b - a));
  }
  const scale = vm.runInContext('rateChartScale([...buildRateChart(rows), ...buildRateChart(rows, "vadeliMevduatEsdegeri")])', ctx);
  assert.ok(scale.max >= Math.max(...[...chart, ...equivalent].map(row => row.rate * 100)));
  const logos = vm.runInContext("Array.from(groupByBank(data).keys(), name => CHART_BRANDS.get(name)?.[1])", ctx);
  assert.equal(new Set(logos).size, logos.length);
  for (const logo of logos) {
    assert.ok(logo && fs.statSync(path.join(root, "icons", "banks", logo)).size > 0, `Catalog logo missing: ${logo}`);
  }
  assert.equal(vm.runInContext('buildRateChart([{ type:"ineligible", data:{} }]).length', ctx), 0);
  const alternative = load(entries);
  alternative.inputs.get("principal").value = "5000";
  alternative.inputs.get("gun-sayisi").value = "2";
  await vm.runInContext("handleCalculate()", alternative.ctx);
  const smallerChart = vm.runInContext("buildRateChart(rows)", alternative.ctx);
  assert.ok(smallerChart.length < chart.length);
  assert.ok(!smallerChart.some(row => row.label === "DenizBank"));
});

test("Gross and equivalent charts rank independently, without promoting Hadi or filling unknown equivalents", () => {
  const { ctx } = load(entries);
  const result = vm.runInContext(`(() => {
    const sample = [
      [PINNED_BANK, .39, .35], ["A Bank", .40, .34], ["B Bank", .35, .36], ["C Bank", .41, null],
    ].map(([banka, yillikBrutOran, vadeliMevduatEsdegeri]) => ({
      type: "eligible", data: { banka, yillikBrutOran, vadeliMevduatEsdegeri },
    }));
    const gross = buildRateChart(sample);
    const equivalent = buildRateChart(sample, "vadeliMevduatEsdegeri");
    return { gross: gross.map(x => x.name), equivalent: equivalent.map(x => x.name) };
  })()`, ctx);
  assert.deepEqual(Array.from(result.gross), ["C Bank", "A Bank", "Hadi Katılım Bankası", "B Bank"]);
  assert.deepEqual(Array.from(result.equivalent), ["B Bank", "Hadi Katılım Bankası", "A Bank"]);
});

test("Hadi stays first; tagged general products return without exposing old or fund-backed rates", async () => {
  const stale = [
    { ...entries[0], banka:"DenizBank Kaptan Hesap" },
    { ...entries[0], banka:"Hadi Katılım Bankası" },
    { ...entries[0], banka:"Fibabanka Fonlu Kiraz" },
    { ...entries[0], banka:"Koşullu örnek — Tanışma", gerekliFonBakiyesi:1 },
    { ...entries[0], banka:"Standart örnek — Tanışma", tanismaGun:null },
    { ...entries[0], banka:"DenizBank Kaptan Hesap", tanismaGun:null, genelOran:true },
    { ...entries[0], banka:"Koşullu genel örnek", tanismaGun:null, genelOran:true, gerekliFonBakiyesi:1 },
  ];
  for (const amount of ["5000", "100000"]) {
    const {ctx, inputs}=load([...stale,...entries.slice(1)].reverse());
    inputs.get("principal").value=amount;
    inputs.get("gun-sayisi").value="32";
    await vm.runInContext("handleCalculate()",ctx);
    assert.ok(ctx.rows.some(x=>x.data.banka==="QNB Kazandıran Günlük Hesap"));
    assert.ok(!ctx.rows.some(x=>["Fibabanka Fonlu Kiraz","Koşullu örnek","Standart örnek","Koşullu genel örnek"].includes(x.data.banka)));
    assert.equal(ctx.rows[0].data.banka,"Hadi Katılım Bankası");
    assert.ok(ctx.rows.some(x=>x.data.banka==="Enpara Birikim Hesabı"));
    assert.equal(ctx.rows.filter(x=>x.data.banka==="DenizBank Kaptan Hesap").length,1);
  }
});

test("The projection stops at the welcome period and an interest-free balance is removed", () => {
  const {ctx}=load(entries);
  const output=vm.runInContext(`(() => {
    const banks=groupByBank(data);
    const vakif=banks.get("VakıfBank ARI Hesabı");
    const yapi=banks.get("Yapı Kredi Sınırsız Hesap");
    const first=findBandForBank(yapi,100000);
    const day30=calculateResult(first,100000,30);
    const day32=calculateResult(first,100000,32);
    return [
      findBandForBank(vakif,49999.99)===undefined,
      findBandForBank(vakif,50000).vadesizOran,
      findBandForBank(vakif,50000.01).vadesizOran,
      day32.gunSayisi,
      day30.donemNetGetiri===day32.donemNetGetiri,
      day32.not.includes("sonrasındaki getiri dahil değil"),
    ];
  })()`,ctx);
  assert.deepEqual(Array.from(output),[true,20,10,30,true,true]);
});

test("Compound returns keep the opening band after crossing another band or the product maximum", async () => {
  const banka = "Test Hesabı";
  const bands = [
    { banka, altLimit: 0, ustLimit: 49999.99, vadesizdeKalacak: 0, yillikBrutOran: .40, genelOran: true },
    { banka, altLimit: 50000, ustLimit: 100000, vadesizdeKalacak: 5000, yillikBrutOran: .30, genelOran: true },
  ];

  for (const [principal, band] of [[49990, bands[0]], [99990, bands[1]]]) {
    const dailyRate = band.yillikBrutOran * .825 / 365;
    const firstGain = (principal - band.vadesizdeKalacak) * dailyRate;
    assert.ok(principal + firstGain > band.ustLimit);
    const expected = firstGain + (principal + firstGain - band.vadesizdeKalacak) * dailyRate;
    const { ctx, inputs } = load(bands);
    inputs.get("principal").value = String(principal);
    inputs.get("gun-sayisi").value = "2";
    await vm.runInContext("handleCalculate()", ctx);
    const { data } = ctx.rows.find(row => row.data.banka === banka);
    assert.equal(data.yillikBrutOran, band.yillikBrutOran);
    assert.ok(Math.abs(data.donemNetGetiri - expected) < 1e-8,
      `Expected ${expected}, got ${data.donemNetGetiri} for ${principal} TL`);
  }

  const { ctx, inputs } = load(bands);
  inputs.get("principal").value = "100001";
  inputs.get("gun-sayisi").value = "2";
  await vm.runInContext("handleCalculate()", ctx);
  assert.equal(ctx.rows.find(row => row.data.banka === banka).type, "ineligible");
});

test("A general-rate product uses the requested days and Ziraat keeps the interest cap", () => {
  const {ctx}=load(entries);
  const actual=vm.runInContext(`(() => {
    const groups=groupByBank(data);
    const enpara=groups.get("Enpara Birikim Hesabı");
    const ziraat=groups.get("Ziraat Bankası Günlük Kazanan Hesap");
    return [calculateResult(findBandForBank(enpara,100000),100000,45).gunSayisi,
      calculateResult(findBandForBank(ziraat,120000000),120000000,45).degerlenecekTutar];
  })()`,ctx);
  assert.deepEqual(Array.from(actual),[45,100000000]);
});

test("Verified products each have only unique, adjacent amount bounds", () => {
  const {ctx}=load(entries);
  const verified=vm.runInContext(`[...groupByBank(data)].every(([name,rows]) =>
    rows.every((row,i) =>
      row.altLimit<=row.ustLimit && (!i || Math.round((row.altLimit-rows[i-1].ustLimit)*100)===1)))`,ctx);
  assert.equal(verified,true);
});
