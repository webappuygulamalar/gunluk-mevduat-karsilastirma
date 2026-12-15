const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("The notification worker is silent on healthy or unrelated data and opens only the admin panel", async () => {
  const handlers = {};
  const shown = [];
  const opened = [];
  const scope = "https://example.test/rates/";
  const ctx = {
    URL,
    self: {
      addEventListener: (event, handler) => { handlers[event] = handler; },
      registration: { scope, showNotification: async (...args) => { shown.push(args); } },
      clients: {
        matchAll: async () => [],
        openWindow: async (url) => { opened.push(url); },
      },
    },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8"), ctx);
  const fire = async (type, props) => {
    const pending = [];
    handlers[type]({ ...props, waitUntil: (promise) => pending.push(promise) });
    await Promise.all(pending);
  };
  const data = (type, count) => ({ data: { json: () => ({ type, count, url: "https://example.org/" }) } });
  await fire("push", data("unresolved-bank-rate-alerts", 0));
  await fire("push", data("other", 3));
  assert.equal(shown.length, 0);
  await fire("push", data("unresolved-bank-rate-alerts", 1));
  assert.equal(shown.length, 1);
  assert.equal(shown[0][1].tag, "unresolved-bank-rate-alerts");
  await fire("notificationclick", { notification: { tag: shown[0][1].tag, close() {} } });
  assert.deepEqual(opened, [scope + "admin.html"]);
});
