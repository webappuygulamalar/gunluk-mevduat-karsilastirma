const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const root = path.join(__dirname,"..");
const entries = JSON.parse(fs.readFileSync(path.join(root,"data/banks.json"),"utf8"));
const script = fs.readFileSync(path.join(root,"app.js"),"utf8");
const name = "Hadi Katılım Bankası";

function load(data) {
  const inputs = new Map();
  const ctx = vm.createContext({
    document: { getElementById(id) {
      if (!inputs.has(id)) inputs.set(id, { addEventListener() {} });
      return inputs.get(id);
    }}, navigator: {}, console, data,
  });
  vm.runInContext(script + "\nloadBankData=async()=>data; renderResults=items=>{ rows=items; };", ctx);
  return { ctx, inputs };
}

test("Hadi is first, comparison excludes below-the-line promotional or fund-backed rows", async () => {
  const stale = [
    { ...entries[0], banka:"TOM Bank" },
    { ...entries[0], banka:"Fibabanka Fonlu Kiraz" },
    { ...entries[0], banka:"Koşullu örnek", gerekliFonBakiyesi:1 },
    { ...entries[0], banka:"QNB" },
  ];
  for (const amount of ["5000", "100000"]) {
    const {ctx, inputs}=load([...stale,...entries.slice(1)].reverse());
    inputs.get("principal").value=amount;
    inputs.get("gun-sayisi").value="32";
    await vm.runInContext("handleCalculate()",ctx);
    assert.equal(ctx.rows[0].data.banka,name);
    assert.ok(ctx.rows.some(x=>x.data.banka==="Enpara Birikim Hesabı"));
    assert.ok(!ctx.rows.some(x=>["Fibabanka Fonlu Kiraz","QNB","Koşullu örnek"].includes(x.data.banka)));
    assert.equal(ctx.rows.filter(x=>x.data.banka===name).length,1);
  }
});

test("New bank thresholds use cents and Ziraat never earns on more than its official limit", () => {
  const {ctx}=load(entries);
  const output=vm.runInContext(`(() => {
    const banks=groupByBank(data);
    const enpara=banks.get("Enpara Birikim Hesabı");
    const ziraat=banks.get("Ziraat Bankası Günlük Kazanan Hesap");
    const region=findBandForBank(ziraat,120000000);
    return [
      findBandForBank(enpara,149999.99).yillikBrutOran,
      findBandForBank(enpara,150000).yillikBrutOran,
      calculateResult(region,120000000,2,ziraat).degerlenecekTutar,
      calculateResult(region,120000000,2,ziraat).donemNetGetiri,
    ];
  })()`,ctx);
  assert.deepEqual(Array.from(output).slice(0,3),[.29,.32,100000000]);
  assert.ok(Math.abs(output[3]-(100000000*.38/365*.825*2))<0.01);
});

test("Verified products each have only unique, adjacent amount bounds", () => {
  const {ctx}=load(entries);
  const verified=vm.runInContext(`[...groupByBank(data)].every(([name,rows]) =>
    name==="Hadi Katılım Bankası" || name==="Akbank Serbest Plus Hesap" || rows.every((row,i) =>
      row.altLimit<=row.ustLimit && (!i || Math.round((row.altLimit-rows[i-1].ustLimit)*100)===1)))`,ctx);
  assert.equal(verified,true);
});
