// Anonymous 👍/👎 and "used today" counts (shared table with Trajet: public.feedback_events).
// What's sent: the app, its version, which screen, and (server side) the day. Nothing else:
// no account, no device, no time of day, no text. The app can add a row but never read one back.
// If the browser asks not to be tracked (Global Privacy Control or Do Not Track), nothing is sent or asked.
// Robots (automated test browsers, like our own checks) are not counted either.
let cfg = null;
const quiet = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || navigator.webdriver === true;
const mem = { get: k => { try { return JSON.parse(localStorage.getItem("hsh." + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem("hsh." + k, JSON.stringify(v)); } catch {} } };

function send(kind, screen, vote = null) {
  if (!cfg || quiet()) return;
  fetch(cfg.url + "/rest/v1/feedback_events", { method: "POST", keepalive: true,
    headers: { apikey: cfg.key, "content-type": "application/json", prefer: "return=minimal" },
    body: JSON.stringify({ app: "hsh", version: cfg.version, screen, kind, vote }) }).catch(() => {});
}

export function setupFeedback({ url, key, version }) {
  cfg = { url, key, version };
  const today = new Date().toLocaleDateString("en-CA");
  if (mem.get("usedDay") !== today) { mem.set("usedDay", today); send("use", "open"); } // once a day per phone
}

// One quiet question at a natural end point. Asked at most once per version; gone by itself if ignored.
export function askVote(screen, t, reportHref) {
  if (!cfg || quiet() || mem.get("voted") === cfg.version || document.querySelector(".vote")) return;
  mem.set("voted", cfg.version);
  const bar = document.createElement("div");
  bar.className = "vote"; bar.setAttribute("role", "status");
  bar.innerHTML = `<span>${t("vote_q")}</span><button type="button" data-v="1" aria-label="${t("vote_up")}">👍</button><button type="button" data-v="-1" aria-label="${t("vote_down")}">👎</button>`;
  let timer = setTimeout(() => bar.remove(), 12000);
  bar.addEventListener("click", e => {
    const b = e.target.closest("[data-v]"); if (!b) return;
    clearTimeout(timer); send("vote", screen, +b.dataset.v);
    bar.innerHTML = +b.dataset.v > 0 ? `<span>${t("vote_thanks")}</span>`
      : `<span>${t("vote_thanks_down")} <a href="${reportHref}" target="_blank" rel="noopener">${t("vote_why")}&nbsp;↗</a></span>`;
    timer = setTimeout(() => bar.remove(), +b.dataset.v > 0 ? 2500 : 9000);
  });
  document.body.append(bar);
}
