// The whole app screen: 3 tabs, big buttons, plain words. No outside files.
export const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0e1116">
<title>Setup Guard</title>
<style>
:root{--bg:#0e1116;--card:#171b22;--line:#262c36;--text:#f2f4f7;--soft:#9aa4b2;--accent:#22c08a;--accent-ink:#06281c;--warn:#f0b43c;--radius:18px}
@media (prefers-color-scheme:light){:root{--bg:#f5f6f8;--card:#ffffff;--line:#e3e6eb;--text:#12161c;--soft:#5d6876;--accent:#109a6c;--accent-ink:#ffffff;--warn:#b7791f}}
*{box-sizing:border-box;margin:0}
body{background:var(--bg);color:var(--text);font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Inter,sans-serif;-webkit-font-smoothing:antialiased;padding-bottom:calc(92px + env(safe-area-inset-bottom))}
header{padding:28px 20px 8px;max-width:640px;margin:0 auto}
h1{font-size:28px;letter-spacing:-.02em;font-weight:700}
.sub{color:var(--soft);font-size:15px;margin-top:4px}
main{max-width:640px;margin:0 auto;padding:12px 16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:18px;margin-bottom:14px;animation:in .25s ease}
@keyframes in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.market{font-size:20px;font-weight:700;letter-spacing:-.01em}
.pill{font-size:13px;font-weight:700;padding:5px 12px;border-radius:999px;border:1px solid var(--line);color:var(--soft)}
.pill.ready{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.bar{height:10px;background:var(--line);border-radius:99px;overflow:hidden;margin:14px 0 8px}
.bar>i{display:block;height:100%;background:var(--accent);border-radius:99px;transition:width .4s ease}
.label{font-weight:600}
.next{color:var(--soft);font-size:15px;margin-top:6px}
.levels{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px}
.levels div{background:var(--bg);border-radius:12px;padding:10px;text-align:center}
.levels b{display:block;font-size:12px;color:var(--soft);font-weight:600}
.check{margin-top:12px;font-size:14px;color:var(--soft)}
.empty{text-align:center;padding:48px 20px;color:var(--soft)}
.empty strong{display:block;color:var(--text);font-size:19px;margin-bottom:6px}
.btn{display:block;width:100%;border:0;border-radius:16px;padding:17px;font-size:17px;font-weight:700;background:var(--accent);color:var(--accent-ink);cursor:pointer;margin-top:14px}
.btn.ghost{background:transparent;color:var(--text);border:1px solid var(--line)}
.btn:active{transform:scale(.99)}
.btn:disabled{opacity:.6}
ol.steps{padding-left:0;list-style:none;counter-reset:s}
ol.steps li{counter-increment:s;display:flex;gap:14px;padding:14px 0;border-top:1px solid var(--line)}
ol.steps li:first-child{border-top:0}
ol.steps li:before{content:counter(s);flex:0 0 30px;height:30px;border-radius:50%;background:var(--bg);display:grid;place-items:center;font-weight:700;font-size:14px}
textarea{width:100%;font:inherit;color:var(--text);background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:12px;min-height:64px;resize:vertical}
.note{color:var(--soft);font-size:14px;margin-top:12px}
.toggle{display:flex;align-items:center;justify-content:space-between;padding:16px 0;border-top:1px solid var(--line);gap:16px}
.toggle:first-of-type{border-top:0}
.toggle input{appearance:none;width:52px;height:32px;border-radius:99px;background:var(--line);position:relative;cursor:pointer;flex:0 0 auto;transition:background .2s}
.toggle input:after{content:"";position:absolute;top:3px;left:3px;width:26px;height:26px;border-radius:50%;background:#fff;transition:left .2s}
.toggle input:checked{background:var(--accent)}
.toggle input:checked:after{left:23px}
.toggle small{display:block;color:var(--soft);font-size:14px}
nav{position:fixed;left:0;right:0;bottom:0;background:var(--card);border-top:1px solid var(--line);display:flex;justify-content:center;padding:8px 8px calc(8px + env(safe-area-inset-bottom))}
nav button{flex:1;max-width:200px;background:none;border:0;color:var(--soft);font:inherit;font-size:13px;font-weight:600;padding:8px 4px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer}
nav button svg{width:26px;height:26px}
nav button[aria-current=page]{color:var(--accent)}
.toast{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);background:var(--text);color:var(--bg);padding:12px 18px;border-radius:12px;font-weight:600;font-size:15px;opacity:0;transition:opacity .2s;pointer-events:none;max-width:90%}
.toast.show{opacity:1}
</style>
</head>
<body>
<header><h1 id="title">Today's setups</h1><p class="sub" id="sub"></p></header>
<main id="view"></main>
<nav>
  <button data-tab="home" aria-current="page"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>Home</button>
  <button data-tab="strategy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>Strategy</button>
  <button data-tab="alerts"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>Alerts</button>
</nav>
<div class="toast" id="toast"></div>
<script>
const view = document.getElementById("view");
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const toast = (msg) => { const t = document.getElementById("toast"); t.textContent = msg; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2400); };
const api = async (path, opts = {}) => {
  const r = await fetch(path, { ...opts, headers: { "content-type": "application/json" } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.error || "Something went wrong. Try again.");
  return d;
};
const head = (title, sub) => { document.getElementById("title").textContent = title; document.getElementById("sub").textContent = sub || ""; };
const ago = (iso) => { if (!iso) return ""; const m = Math.round((Date.now() - new Date(iso)) / 60000); return m < 2 ? "Checked just now" : m < 60 ? "Checked " + m + " min ago" : "Checked " + Math.round(m / 60) + " h ago"; };
const num = (x) => x == null ? "-" : String(+Number(x).toPrecision(6));

async function home() {
  head("Today's setups", "Loading...");
  view.replaceChildren();
  try {
    const d = await api("/api/setups");
    head("Today's setups", ago(d.time));
    if (!d.setups.length) {
      const e = el("div", "card empty"); e.append(el("strong", null, "No setups right now"), el("span", null, "Setup Guard checks the markets every hour. You'll get a message when one moves."));
      view.append(e);
    }
    for (const s of d.setups) {
      const c = el("div", "card");
      const top = el("div", "row"); top.append(el("span", "market", s.market), el("span", "pill" + (s.stage === "ready" ? " ready" : ""), s.side));
      const bar = el("div", "bar"); const fill = el("i"); fill.style.width = (s.done / s.total * 100) + "%"; bar.append(fill);
      const step = d.steps[Math.min(s.done, d.steps.length) - 1];
      c.append(top, bar, el("div", "label", s.done + " of " + s.total + " steps done · " + s.label));
      if (s.stage !== "ready" && s.next) c.append(el("div", "next", "Waiting for: " + s.next));
      else if (step) c.append(el("div", "next", "Last step done: " + step));
      if (s.trade) {
        const g = el("div", "levels");
        for (const [k, v] of [["Entry", s.trade.entry], ["Stop", s.trade.stop], ["Target", s.trade.tp]]) { const b = el("div"); b.append(el("b", null, k), el("span", null, num(v))); g.append(b); }
        c.append(g);
      }
      if (s.chartCheck) c.append(el("div", "check", "Chart check: " + s.chartCheck));
      view.append(c);
    }
    const r = el("button", "btn ghost", "Refresh"); r.onclick = home; view.append(r);
    view.append(el("p", "note", "Alerts only. Not financial advice: every trade decision is yours."));
  } catch (e) { head("Today's setups", ""); const c = el("div", "card empty"); c.append(el("strong", null, "Couldn't load your setups"), el("span", null, e.message)); view.append(c); }
}

async function strategy(editing = false) {
  head("Strategy", "One strategy is active at a time.");
  view.replaceChildren();
  try {
    const d = await api("/api/strategy");
    const c = el("div", "card");
    const top = el("div", "row"); top.append(el("span", "market", d.strategy.name), el("span", "pill ready", "Active"));
    c.append(top);
    if (!editing) {
      const ol = el("ol", "steps"); for (const s of d.strategy.steps) ol.append(el("li", null, s));
      c.append(ol);
      const b = el("button", "btn", "Edit steps"); b.onclick = () => strategy(true); c.append(b);
    } else {
      const boxes = d.strategy.steps.map((s) => { const t = el("textarea"); t.value = s; return t; });
      const list = el("div"); boxes.forEach((t, i) => { const w = el("div"); w.style.marginTop = "12px"; w.append(el("div", "label", "Step " + (i + 1)), t); list.append(w); });
      c.append(list);
      const save = el("button", "btn", "Save steps");
      save.onclick = async () => { save.disabled = true; try { await api("/api/strategy", { method: "PUT", body: JSON.stringify({ steps: boxes.map((t) => t.value) }) }); toast("Saved"); strategy(); } catch (e) { toast(e.message); save.disabled = false; } };
      const reset = el("button", "btn ghost", "Go back to the built-in steps");
      reset.onclick = async () => { try { await api("/api/strategy", { method: "PUT", body: JSON.stringify(d.builtIn) }); toast("Built-in steps are back"); strategy(); } catch (e) { toast(e.message); } };
      const cancel = el("button", "btn ghost", "Cancel"); cancel.onclick = () => strategy();
      c.append(save, reset, cancel);
    }
    view.append(c);
    view.append(el("p", "note", "Your edits are saved here. The scanner still checks the markets with its built-in rules until the strategy learner is added in the next milestone."));
  } catch (e) { const c = el("div", "card empty"); c.append(el("strong", null, "Couldn't load your strategy"), el("span", null, e.message)); view.append(c); }
}

async function alerts() {
  head("Alerts", "How the app tells you when a setup moves.");
  view.replaceChildren();
  try {
    const d = await api("/api/alerts");
    const a = d.alerts;
    const c = el("div", "card");
    const rows = [
      ["telegram", "Telegram alerts from the app", "Turn this on to get the app's own alerts."],
      ["zone", "Price is in the zone", "When price reaches your zone."],
      ["nearly", "Nearly ready", "When the break of structure is done."],
      ["ready", "Setup ready", "When every step is done."],
    ];
    for (const [k, title, help] of rows) {
      const lab = el("label", "toggle"); const txt = el("span"); txt.append(el("span", "label", title), el("small", null, help));
      const box = el("input"); box.type = "checkbox"; box.checked = !!a[k];
      box.onchange = async () => { a[k] = box.checked; try { await api("/api/alerts", { method: "PUT", body: JSON.stringify(a) }); toast("Saved"); } catch (e) { box.checked = !box.checked; a[k] = box.checked; toast(e.message); } };
      lab.append(txt, box); c.append(lab);
    }
    view.append(c);
    const t = el("button", "btn", "Send me a test alert");
    t.onclick = async () => { t.disabled = true; try { await api("/api/test-alert", { method: "POST" }); toast("Sent. Check Telegram."); } catch (e) { toast(e.message); } t.disabled = false; };
    view.append(t);
    view.append(el("p", "note", "Setup Guard already sends you full alerts on Telegram, so the app's own alerts start off. Loud push alerts and the call alarm come in a later milestone."));
  } catch (e) { const c = el("div", "card empty"); c.append(el("strong", null, "Couldn't load your alerts"), el("span", null, e.message)); view.append(c); }
}

const tabs = { home, strategy, alerts };
document.querySelectorAll("nav button").forEach((b) => b.onclick = () => {
  document.querySelectorAll("nav button").forEach((x) => x.removeAttribute("aria-current"));
  b.setAttribute("aria-current", "page"); scrollTo(0, 0); tabs[b.dataset.tab]();
});
home();
</script>
</body>
</html>`;
