// Setup Guard app: a private web app on Cloudflare Workers' free plan.
// Home (today's setups), Strategy (Top-down analysis, editable) and Alerts (Telegram).
import { PAGE } from "./ui.js";
import {
  DEFAULT_STRATEGY, DEFAULT_ALERTS, loadScan, setupsFrom, kvGet, kvPut,
  cleanStrategy, cleanAlerts, sendTelegram, checkAndAlert,
} from "./logic.js";

const COOKIE = "sg_key";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function sameText(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function cookieKey(request) {
  const c = request.headers.get("cookie") || "";
  const m = c.match(/(?:^|;\s*)sg_key=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

// Only you can open the app: your private link sets a cookie on your phone.
export function allowed(request, env) {
  return !!env.APP_KEY && sameText(cookieKey(request), env.APP_KEY);
}

const LOCKED = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Setup Guard</title><body style="font-family:system-ui;padding:40px 24px;text-align:center;color:#444">
<h1 style="font-size:22px">This app is private</h1>
<p>Open it with your private link from Telegram.</p></body>`;

export async function handle(request, env, fetchImpl = fetch) {
  const url = new URL(request.url);

  // First visit from the private link: remember this phone, then hide the key from the address.
  const key = url.searchParams.get("key");
  if (key && env.APP_KEY && sameText(key, env.APP_KEY)) {
    return new Response(null, {
      status: 302,
      headers: {
        location: "/",
        "set-cookie": `${COOKIE}=${encodeURIComponent(key)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  if (!allowed(request, env)) {
    if (url.pathname.startsWith("/api/")) return json({ error: "private" }, 401);
    return new Response(LOCKED, { status: 401, headers: { "content-type": "text/html; charset=utf-8" } });
  }

  if (url.pathname === "/" && request.method === "GET") {
    return new Response(PAGE, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store",
        "x-frame-options": "DENY", "referrer-policy": "no-referrer" },
    });
  }

  try {
    if (url.pathname === "/api/setups" && request.method === "GET") {
      const scan = await loadScan(env, fetchImpl);
      if (!scan) return json({ ok: false, error: "Couldn't read the last scan right now." });
      const strategy = await kvGet(env, "strategy", DEFAULT_STRATEGY);
      return json({ ok: true, time: scan.time || null, setups: setupsFrom(scan), steps: strategy.steps });
    }
    if (url.pathname === "/api/strategy") {
      if (request.method === "GET") return json({ ok: true, strategy: await kvGet(env, "strategy", DEFAULT_STRATEGY), builtIn: DEFAULT_STRATEGY });
      if (request.method === "PUT") {
        const s = cleanStrategy(await request.json());
        await kvPut(env, "strategy", s);
        return json({ ok: true, strategy: s });
      }
    }
    if (url.pathname === "/api/alerts") {
      if (request.method === "GET") return json({ ok: true, alerts: await kvGet(env, "alerts", DEFAULT_ALERTS) });
      if (request.method === "PUT") {
        const a = cleanAlerts(await request.json());
        await kvPut(env, "alerts", a);
        return json({ ok: true, alerts: a });
      }
    }
    if (url.pathname === "/api/test-alert" && request.method === "POST") {
      await sendTelegram(env, "✅ Test alert from your Setup Guard app. Alerts are working.", fetchImpl);
      return json({ ok: true });
    }
  } catch (e) {
    return json({ ok: false, error: String(e.message || e).slice(0, 200) }, 400);
  }
  return json({ error: "not found" }, 404);
}

export default {
  fetch: (request, env) => handle(request, env),
  scheduled: (_event, env, ctx) => ctx.waitUntil(checkAndAlert(env)),
};
