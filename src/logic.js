// Setup Guard app: the parts with no screens (reading the scan, steps, alerts).
// Kept separate from the screens so it can be tested on its own.

// The built-in strategy. Every step can be edited in the Strategy tab.
export const DEFAULT_STRATEGY = {
  name: "Top-down analysis",
  steps: [
    "Daily and 4-hour chart: find the trend direction.",
    "1-hour chart: mark the key zone where price may turn.",
    "15-minute chart: price comes back to the zone and grabs the liquidity there.",
    "Lower chart: a break of structure in the trend direction.",
    "Setup ready: entry on the pullback, stop beyond the liquidity grab, target the next zone.",
  ],
};

export const DEFAULT_ALERTS = { telegram: false, zone: false, nearly: true, ready: true };

// Setup Guard's scan counts its own steps from 2 to 10. This turns that into
// the 5 plain steps of Top-down analysis.
export function stepsDone(step) {
  const s = Number(step) || 0;
  if (s >= 10) return 5;
  if (s >= 8) return 4;
  if (s >= 5) return 3;
  if (s >= 2) return 2;
  return 1;
}

// One word for where a setup stands. Used for the card label and for alerts.
export function stage(step) {
  const s = Number(step) || 0;
  if (s >= 10) return "ready";
  if (s >= 8) return "nearly";
  if (s >= 4) return "zone";
  return "waiting";
}

export const STAGE_LABEL = {
  waiting: "Waiting for price",
  zone: "Price is in the zone",
  nearly: "Nearly ready",
  ready: "Setup ready",
};

// The scan saves latest.json locked (SGV1: + base64(nonce + AES-GCM data)), with a
// key made from the Telegram bot token. Same lock as setup-guard/guard/vault.py.
export async function openVault(text, token) {
  if (!text || !text.startsWith("SGV1:")) return text;
  const digest = await crypto.subtle.digest(
    "SHA-256", new TextEncoder().encode("setup-guard-vault:" + (token || "").trim()));
  const key = await crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["decrypt"]);
  const bytes = Uint8Array.from(atob(text.slice(5).trim()), (c) => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, key, bytes.slice(12));
  return new TextDecoder().decode(plain);
}

// Reads the last scan from the setup-guard repo. Setup Guard itself is not changed.
export async function loadScan(env, fetchImpl = fetch) {
  const repo = env.SCANNER_REPO || "Austin-B-spec/setup-guard";
  for (const file of ["latest.json.enc", "latest.json"]) {
    try {
      const r = await fetchImpl(`https://raw.githubusercontent.com/${repo}/main/${file}`,
        { cf: { cacheTtl: 60 } });
      if (!r.ok) continue;
      const text = await r.text();
      const plain = text.startsWith("SGV1:") ? await openVault(text, env.TELEGRAM_BOT_TOKEN) : text;
      return JSON.parse(plain);
    } catch {
      // try the next file
    }
  }
  return null;
}

// Turns the scan into simple cards for the Home tab, closest to ready first.
export function setupsFrom(scan) {
  const out = [];
  if (!scan || !scan.markets) return out;
  for (const [market, items] of Object.entries(scan.markets)) {
    for (const it of items || []) {
      if (!it || !it.side || it.zone_broke || it.valid === false) continue;
      const done = stepsDone(it.step);
      out.push({
        id: `${market}|${it.side}|${(it.poi_zone || []).join("-")}`,
        market,
        side: it.side === "sell" ? "Sell" : "Buy",
        done,
        total: 5,
        stage: stage(it.step),
        label: STAGE_LABEL[stage(it.step)],
        next: it.next_step || null,
        zone: it.poi_zone || null,
        price: it.price ?? null,
        trade: it.trade || null,
        chartCheck: it.chart_check || null,
        aligned: !!it.daily_structure_aligned,
      });
    }
  }
  out.sort((a, b) => b.done - a.done || a.market.localeCompare(b.market));
  return out;
}

// Small helpers around Cloudflare KV, so the app still opens without it.
export async function kvGet(env, key, fallback) {
  if (!env.APP) return fallback;
  const v = await env.APP.get(key, "json");
  return v ?? fallback;
}

export async function kvPut(env, key, value) {
  if (!env.APP) throw new Error("storage is not set up yet");
  await env.APP.put(key, JSON.stringify(value));
}

export function cleanStrategy(body) {
  const steps = Array.isArray(body?.steps) ? body.steps : [];
  const clean = steps.map((s) => String(s ?? "").trim().slice(0, 300)).filter(Boolean).slice(0, 12);
  if (!clean.length) throw new Error("A strategy needs at least one step.");
  return { name: DEFAULT_STRATEGY.name, steps: clean };
}

export function cleanAlerts(body) {
  const a = { ...DEFAULT_ALERTS };
  for (const k of Object.keys(a)) if (typeof body?.[k] === "boolean") a[k] = body[k];
  return a;
}

export async function sendTelegram(env, text, fetchImpl = fetch) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) throw new Error("Telegram is not set up yet");
  const r = await fetchImpl(
    `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN.trim()}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
    });
  if (!r.ok) throw new Error("Telegram did not accept the message");
  return true;
}

const ICON = { zone: "🟡", nearly: "🟠", ready: "🟢" };

// Runs on a timer: tells you on Telegram when a setup moves to a stage you chose.
// Each setup is announced once per stage, so you never get the same alert twice.
export async function checkAndAlert(env, fetchImpl = fetch) {
  const alerts = await kvGet(env, "alerts", DEFAULT_ALERTS);
  if (!alerts.telegram) return { sent: 0, reason: "alerts off" };
  const scan = await loadScan(env, fetchImpl);
  if (!scan) return { sent: 0, reason: "no scan" };
  const seen = await kvGet(env, "seen", {});
  const next = {};
  let sent = 0;
  for (const s of setupsFrom(scan)) {
    next[s.id] = s.stage;
    if (seen[s.id] === s.stage || s.stage === "waiting" || !alerts[s.stage]) continue;
    const link = env.APP_URL ? `\nOpen the app: ${env.APP_URL}` : "";
    await sendTelegram(env,
      `${ICON[s.stage]} ${s.market} ${s.side.toLowerCase()}: ${s.label}. ${s.done} of ${s.total} steps done.${link}`,
      fetchImpl);
    sent++;
  }
  if (JSON.stringify(next) !== JSON.stringify(seen)) await kvPut(env, "seen", next);
  return { sent };
}
