import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { handle } from "../src/index.js";
import { stepsDone, stage, setupsFrom, openVault, checkAndAlert, cleanStrategy, DEFAULT_STRATEGY } from "../src/logic.js";

const TOKEN = "123:test-token";
const scan = {
  time: "2026-12-21T21:00+00:00",
  markets: {
    "USD/JPY": [{ side: "sell", step: 10, poi_zone: [150.1, 150.4], next_step: null, valid: true,
      trade: { entry: 150.3, stop: 150.5, tp: 149.2, rr_tp: 5.5 }, chart_check: "TAKE: clean", daily_structure_aligned: true }],
    "Gold": [{ side: "buy", step: 5, poi_zone: [2600, 2610], next_step: "price to break the 15-min high", valid: true }],
    "EUR/USD": [{ status: "SKIP" }, { side: "buy", step: 3, zone_broke: true }],
  },
};

// Lock the scan the same way setup-guard/guard/vault.py does.
async function lock(obj, token) {
  const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode("setup-guard-vault:" + token));
  const key = await webcrypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt"]);
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await webcrypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(obj))));
  const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
  return "SGV1:" + Buffer.from(all).toString("base64");
}

function memoryKV() {
  const m = new Map();
  return { m, get: async (k) => (m.has(k) ? JSON.parse(m.get(k)) : null), put: async (k, v) => { m.set(k, v); } };
}

function fakeFetch(locked, sent) {
  return async (url, opts) => {
    if (String(url).includes("raw.githubusercontent.com") && String(url).endsWith("latest.json.enc"))
      return new Response(locked);
    if (String(url).includes("api.telegram.org")) { sent.push(JSON.parse(opts.body).text); return new Response("{}"); }
    return new Response("", { status: 404 });
  };
}

const env = (extra = {}) => ({ APP_KEY: "k".repeat(32), TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_CHAT_ID: "42", APP: memoryKV(), ...extra });
const withCookie = (path, e, init = {}) => new Request("https://app.example" + path, { ...init, headers: { cookie: "sg_key=" + e.APP_KEY, ...(init.headers || {}) } });

test("scan steps become the 5 plain steps", () => {
  assert.equal(stepsDone(2), 2); assert.equal(stepsDone(5), 3); assert.equal(stepsDone(8), 4); assert.equal(stepsDone(10), 5);
  assert.equal(stage(4), "zone"); assert.equal(stage(9), "nearly"); assert.equal(stage(10), "ready");
});

test("only live setups show, closest to ready first", () => {
  const s = setupsFrom(scan);
  assert.deepEqual(s.map((x) => x.market), ["USD/JPY", "Gold"]);
  assert.equal(s[0].label, "Setup ready");
  assert.equal(s[0].trade.entry, 150.3);
});

test("opens the scan locked by setup-guard", async () => {
  const locked = await lock(scan, TOKEN);
  assert.deepEqual(JSON.parse(await openVault(locked, TOKEN)), scan);
});

test("the app is private without the key", async () => {
  const e = env();
  const r = await handle(new Request("https://app.example/"), e);
  assert.equal(r.status, 401);
  const api = await handle(new Request("https://app.example/api/setups"), e);
  assert.equal(api.status, 401);
  const noKey = await handle(withCookie("/", { APP_KEY: "x".repeat(32) }), { ...e });
  assert.equal(noKey.status, 401);
});

test("the private link remembers this phone", async () => {
  const e = env();
  const r = await handle(new Request("https://app.example/?key=" + e.APP_KEY), e);
  assert.equal(r.status, 302);
  assert.match(r.headers.get("set-cookie"), /sg_key=.*HttpOnly; Secure/);
  const page = await handle(withCookie("/", e), e);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Today's setups/);
});

test("Home lists setups from the locked scan", async () => {
  const e = env(); const sent = [];
  const r = await handle(withCookie("/api/setups", e), e, fakeFetch(await lock(scan, TOKEN), sent));
  const d = await r.json();
  assert.equal(d.ok, true); assert.equal(d.setups.length, 2); assert.equal(d.steps.length, 5);
});

test("strategy steps can be edited and saved", async () => {
  const e = env();
  const put = await handle(withCookie("/api/strategy", e, { method: "PUT", body: JSON.stringify({ steps: [" One ", "", "Two"] }) }), e);
  assert.deepEqual((await put.json()).strategy.steps, ["One", "Two"]);
  const get = await handle(withCookie("/api/strategy", e), e);
  assert.deepEqual((await get.json()).strategy.steps, ["One", "Two"]);
  assert.throws(() => cleanStrategy({ steps: [] }));
  assert.equal(DEFAULT_STRATEGY.steps.length, 5);
});

test("test alert goes to Telegram", async () => {
  const e = env(); const sent = [];
  const r = await handle(withCookie("/api/test-alert", e, { method: "POST" }), e, fakeFetch("", sent));
  assert.equal((await r.json()).ok, true);
  assert.equal(sent.length, 1);
});

test("timer alerts: off by default, then once per stage", async () => {
  const e = env(); const sent = []; const f = fakeFetch(await lock(scan, TOKEN), sent);
  assert.equal((await checkAndAlert(e, f)).sent, 0);
  await e.APP.put("alerts", JSON.stringify({ telegram: true, zone: true, nearly: true, ready: true }));
  assert.equal((await checkAndAlert(e, f)).sent, 2);
  assert.match(sent[0], /USD\/JPY sell: Setup ready/);
  assert.equal((await checkAndAlert(e, f)).sent, 0);
});
