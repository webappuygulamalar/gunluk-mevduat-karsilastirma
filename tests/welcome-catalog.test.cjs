const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const root = path.join(__dirname,"..");
const entries = JSON.parse(fs.readFileSync(path.join(root,"data/banks.json"),"utf8"));
const script = fs.readFileSync(path.join(root,"app.js"),"utf8");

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

test("Welcome is the only comparison: old rates and fund-backed rows cannot appear", async () => {
  const stale = [
    { ...entries[0], banka:"DenizBank Kaptan Hesap" },
    { ...entries[0], banka:"Hadi Katılım Bankası" },
    { ...entries[0], banka:"Fibabanka Fonlu Kiraz" },
    { ...entries[0], banka:"Koşullu örnek — Tanışma", gerekliFonBakiyesi:1 },
    { ...entries[0], banka:"Standart örnek — Tanışma", tanismaGun:null },
  ];
  for (const amount of ["5000", "100000"]) {
    const {ctx, inputs}=load([...stale,...entries.slice(1)].reverse());
    inputs.get("principal").value=amount;
    inputs.get("gun-sayisi").value="32";
    await vm.runInContext("handleCalculate()",ctx);
    assert.ok(ctx.rows.some(x=>x.data.banka==="QNB Kazandıran Günlük Hesap"));
    assert.ok(!ctx.rows.some(x=>["Fibabanka Fonlu Kiraz","Hadi Katılım Bankası","Koşullu örnek","Standart örnek"].includes(x.data.banka)));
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
    const day30=calculateResult(first,100000,30,yapi);
    const day32=calculateResult(first,100000,32,yapi);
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

test("Verified products each have only unique, adjacent amount bounds", () => {
  const {ctx}=load(entries);
  const verified=vm.runInContext(`[...groupByBank(data)].every(([name,rows]) =>
    rows.every((row,i) =>
      row.altLimit<=row.ustLimit && (!i || Math.round((row.altLimit-rows[i-1].ustLimit)*100)===1)))`,ctx);
  assert.equal(verified,true);
});
