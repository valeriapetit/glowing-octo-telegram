// Crash reports (HSH-73). Off unless CONFIG.CRASH_REPORTS is true.
// When something breaks, one calm line asks "Send a report?". Nothing leaves the phone without that tap.
// The report holds no personal data: no text the person typed, no emails, no numbers, no saved data.
// It goes to our own relay (a Supabase Edge Function), which holds the Jira key. The page never does.

const MAX = 1800;            // characters kept from a stack
const CRUMBS = 8;            // last few actions, by name only
const crumbs = [];
let ctx = null, shown = false;

// --- scrubbing: keep the shape of the error, drop anything that could be about a person ---
export function scrub(s = "") {
  return String(s)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/https?:\/\/[^\s)]+/g, u => { try { const x = new URL(u); return x.origin === location.origin ? x.pathname.split("/").pop() : "[url]"; } catch { return "[url]"; } })
    .replace(/(?<![:\d])\+?\d[\d\s().-]{5,}\d/g, "[n]")   // phone-like runs; keeps file:line:col
    .replace(/"[^"]{40,}"/g, '"[text]"')
    .slice(0, MAX);
}
const sigOf = (msg, stack) => { // short fingerprint: the same bug gets one Jira issue
  const s = msg + "|" + (stack.split("\n").find(l => /\.js:\d+/.test(l)) || "");
  let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
};
const device = () => {
  const u = navigator.userAgent;
  const os = /iPhone|iPad/.test(u) ? "iOS " + ((u.match(/OS (\d+)/) || [])[1] || "") : /Android (\d+)/.test(u) ? "Android " + RegExp.$1 : /Mac OS X/.test(u) ? "macOS" : /Windows/.test(u) ? "Windows" : "other";
  const br = /CriOS|Chrome\/(\d+)/.test(u) ? "Chrome " + (RegExp.$1 || "") : /Firefox\/(\d+)/.test(u) ? "Firefox " + RegExp.$1 : /Version\/(\d+).*Safari/.test(u) ? "Safari " + RegExp.$1 : "other";
  return `${br.trim()} · ${os.trim()} · ${innerWidth}×${innerHeight}${matchMedia("(display-mode: standalone)").matches ? " · home screen" : ""}`;
};
// Network hiccups (offline, a slow connection) are not bugs: don't ask about them.
const noise = m => /Failed to fetch|NetworkError|Load failed|AbortError|Script error\.?$|ResizeObserver loop/i.test(m);

// --- what was sent today: one report per bug per day, from this phone ---
const today = () => new Date().toISOString().slice(0, 10);
const sentToday = sig => { try { return JSON.parse(localStorage.getItem("hsh.crashSent") || "{}")[sig] === today(); } catch { return false; } };
const markSent = sig => { try { const m = JSON.parse(localStorage.getItem("hsh.crashSent") || "{}"); for (const k in m) if (m[k] !== today()) delete m[k]; m[sig] = today(); localStorage.setItem("hsh.crashSent", JSON.stringify(m)); } catch {} };

export function build(err) {
  const msg = scrub(err?.message || String(err)), stack = scrub(err?.stack || "");
  return { app: ctx.app, version: ctx.version, screen: ctx.screen(), message: msg, stack, device: device(),
    lang: document.documentElement.lang, at: new Date().toISOString(), crumbs: crumbs.slice(), sig: sigOf(msg, stack) };
}

export function report(err) {
  if (!ctx || shown) return;
  const msg = String(err?.message || err || "");
  if (!msg || noise(msg)) return;
  const r = build(err);
  if (sentToday(r.sig)) return;
  shown = true;
  const t = ctx.t, bar = document.createElement("div");
  bar.className = "crash"; bar.setAttribute("role", "status");
  bar.innerHTML = `<span>${t("crash_line")}<small>${t("crash_note")}</small></span> <button class="link" type="button" data-c="send">${t("crash_send")}</button><button class="link nx" type="button" data-c="x" aria-label="${t("close")}">✕</button>`;
  bar.addEventListener("click", async ev => {
    const b = ev.target.closest("[data-c]"); if (!b) return;
    if (b.dataset.c === "x") { bar.remove(); return; }
    b.disabled = true;
    let ok = false;
    try { ok = (await fetch(ctx.url, { method: "POST", headers: { "content-type": "application/json", apikey: ctx.key }, body: JSON.stringify(r) })).ok; } catch {}
    if (ok) markSent(r.sig);
    bar.innerHTML = `<span>${t(ok ? "crash_thanks" : "crash_fail")}</span>`;
    setTimeout(() => bar.remove(), 3500);
  });
  document.body.append(bar);
}

// --- set up: listen for crashes, and remember the last few taps by name (never their text) ---
export function installCrash({ app, version, url, key, t, screen }) {
  if (ctx) return;
  ctx = { app, version, url, key, t, screen };
  addEventListener("error", e => report(e.error || e.message));
  addEventListener("unhandledrejection", e => report(e.reason));
  document.addEventListener("click", e => {
    const el = e.target.closest("button,a,summary,[data-go]"); if (!el || el.closest(".crash")) return;
    const name = el.id ? "#" + el.id : Object.keys(el.dataset)[0] ? `${Object.keys(el.dataset)[0]}${/^(go|inv|stage|tab)$/.test(Object.keys(el.dataset)[0]) ? "=" + el.dataset[Object.keys(el.dataset)[0]] : ""}` : el.tagName.toLowerCase();
    crumbs.push(name); if (crumbs.length > CRUMBS) crumbs.shift();
  }, true);
}
