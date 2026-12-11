// The buying quest (HSH-61): steps toward your keys, the "I got my keys" final boss,
// a fogged maintenance area you can peek into, and the unlock moment.
// Shown on the Calendar only for people who said they don't have their keys yet.

export const STEPS = ["preapproval", "visits", "offer", "inspection", "financing", "notary"];

// Clé, the guide (one line weight, one green accent, from the design book).
export const CLE = `<svg class="cle" viewBox="0 0 140 170" width="96" height="117" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<circle cx="70" cy="56" r="40"/><circle cx="56" cy="52" r="8"/><circle cx="84" cy="52" r="8"/><path d="M64 52h12"/>
<path d="M54 68c6 5 11 4 16 0c5 4 10 5 16 0"/><path d="M60 80c6 4 14 4 20 0"/>
<path d="M50 98c13 7 27 7 40 0" stroke="var(--acc)" stroke-width="8"/>
<path d="M70 100v62"/><path d="M70 132h16v10"/><path d="M70 150h11"/></svg>`;

const LOCK = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>`;

// "Do you already have your keys?" — the one question a new visitor gets (no settings screen).
export function keysQuestion(t) {
  return `<div class="c keysq"><b>${t("keys_q")}</b><p class="mut">${t("keys_q_sub")}</p>
    <div class="row2"><button class="p" data-stage="owner">${t("keys_yes")}</button><button class="ghost" data-stage="buying">${t("keys_not_yet")}</button></div></div>`;
}

export function viewJourney({ t, esc, home }) {
  const done = new Set(home.journey || []);
  const n = STEPS.filter(s => done.has(s)).length, next = STEPS.find(s => !done.has(s));
  const steps = STEPS.map(s => `<div class="pt ${done.has(s) ? "done" : ""} ${s === next ? "next" : ""}">
      <button class="tick ${done.has(s) ? "on" : ""}" data-step="${s}" aria-pressed="${done.has(s)}" aria-label="${esc(t("step_" + s))}"></button>
      <div class="bd">${done.has(s) ? `<s>${t("step_" + s)}</s>` : t("step_" + s)}${s === next ? `<div class="nexttag">${t("q_next")}</div>` : ""}</div></div>`).join("");
  return `<h2>🗺️ ${t("q_title")}</h2><p class="mut">${t("q_sub")}</p>
    <div class="xp" role="progressbar" aria-label="${esc(t("q_progress"))}" aria-valuemin="0" aria-valuemax="${STEPS.length + 1}" aria-valuenow="${n}">
      <div class="xpl"><span>${t("q_level", n + 1)}</span><span>${n}/${STEPS.length + 1}</span></div><div class="xpbar"><i style="width:${Math.round(100 * n / (STEPS.length + 1))}%"></i></div></div>
    <div class="c pts journey">${steps}</div>
    <div class="c boss"><div class="bosshead">${CLE}<div><span class="kick">${t("boss_kicker")}</span><h3>${t("boss_title")}</h3><p class="mut">${t("boss_text")}</p></div></div>
      <label>${t("boss_date")}<input id="keysDate" type="date" value="${esc(home.purchase_date ?? "")}"></label>
      <p><button class="p wide" id="gotKeys">${t("boss_btn")}</button></p></div>
    <button class="fog" id="peek" type="button"><span class="fogi">${LOCK}</span><span><b>${t("fog_title")}</b><span class="mut">${t("fog_text")}</span><span class="peeklink">🔭 ${t("peek_btn")}</span></span></button>
    <p class="mut small center"><button class="link" data-stage="owner">${t("q_already")}</button></p>`;
}

// The peek and the unlock share one list: what waits behind the fog.
// when: how often it comes back (kept general on purpose: real dates come from the calendar's sources).
const AHEAD = [
  { k: "welcome", when: "first" }, { k: "taxes", when: "yearly" }, { k: "insurance", when: "yearly" },
  { k: "warranties", when: "once" }, { k: "meetings", when: "yearly" }, { k: "monthly", when: "monthly" },
];
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// The rubber band Apple uses at edges: the further you pull, the less it follows.
const rubber = (x, dim, c = 0.55) => (x * dim * c) / (dim + c * x);

// The peek: a bottom sheet, read-only. Close it with the button, a tap outside, Escape,
// or by dragging it down (it follows the finger and keeps the speed of the throw).
export function openPeek(t) {
  const d = document.createElement("dialog");
  d.className = "sheet"; d.setAttribute("aria-labelledby", "peekT");
  d.innerHTML = `<div class="sheethead"><div class="grab" aria-hidden="true"></div>
    <h2 id="peekT" tabindex="-1" autofocus>🔭 ${t("peek_title")}</h2><p class="mut">${t("peek_sub")}</p></div>
    <ol class="peekl">${AHEAD.map((a, i) => `<li style="--i:${i}"><span class="dot" aria-hidden="true">${LOCK}</span><span class="pb"><span class="when">${t("when_" + a.when)}</span><b>${t("peek_" + a.k)}</b><span class="mut">${t("peek_" + a.k + "_d")}</span></span></li>`).join("")}</ol>
    <p class="calm">${t("peek_calm")}</p><p><button class="p wide" id="peekClose">${t("peek_close")}</button></p>`;
  document.body.append(d);

  let leaving = false;
  const leave = (ms = 260) => {
    if (leaving) return; leaving = true;
    if (reduced()) return d.close();
    d.classList.add("out");
    d.style.transition = `transform ${ms}ms cubic-bezier(.4,0,1,1)`;
    d.style.transform = `translateY(${d.offsetHeight + 24}px)`;
    const done = () => d.open && d.close();
    d.addEventListener("transitionend", done, { once: true }); setTimeout(done, ms + 80);
  };
  d.addEventListener("cancel", e => { e.preventDefault(); leave(); });
  d.addEventListener("close", () => { d.remove(); document.querySelector("#peek")?.focus(); });
  d.addEventListener("click", e => { if (!moved && (e.target === d || e.target.id === "peekClose")) leave(); });

  // Drag to dismiss, from the handle and title area (the list itself can still scroll).
  const head = d.querySelector(".sheethead");
  let y0 = null, dy = 0, moved = false, hist = [];
  head.addEventListener("pointerdown", e => {
    if (e.button > 0 || leaving) return;
    y0 = e.clientY; dy = 0; moved = false; hist = [[e.timeStamp, e.clientY]];
    head.setPointerCapture(e.pointerId);
    d.style.transition = "none";
  });
  head.addEventListener("pointermove", e => {
    if (y0 === null) return;
    const raw = e.clientY - y0;
    if (!moved && Math.abs(raw) < 6) return;
    moved = true;
    dy = raw >= 0 ? raw : -rubber(-raw, d.offsetHeight);
    d.style.transform = `translateY(${dy}px)`;
    hist.push([e.timeStamp, e.clientY]); if (hist.length > 6) hist.shift();
  });
  const release = e => {
    if (y0 === null) return; y0 = null;
    if (!moved) { d.style.transition = ""; return; }
    // Speed over the last 100 ms only: a finger that paused before letting go has thrown nothing.
    const recent = hist.filter(([ts]) => e.timeStamp - ts <= 100);
    const [t0, p0] = recent[0] || [0, 0], [t1, p1] = recent[recent.length - 1] || [0, 0];
    const v = recent.length > 1 && t1 > t0 ? ((p1 - p0) / (t1 - t0)) * 1000 : 0;  // px per second
    const projected = dy + (v / 1000) * 0.99 / (1 - 0.99);            // where the throw would land
    if (projected > d.offsetHeight * 0.35) {
      const rest = d.offsetHeight - dy;
      leave(Math.round(Math.min(320, Math.max(140, (rest / Math.max(v, 900)) * 1000))));
    } else {
      d.style.transition = "transform .42s cubic-bezier(.2,.9,.3,1)"; d.style.transform = "";
    }
    setTimeout(() => { moved = false; }, 0);
  };
  head.addEventListener("pointerup", release); head.addEventListener("pointercancel", release);

  d.showModal();
}

// The unlock moment, in three beats (tap anywhere to skip to the end):
// 1. Clé turns like a key in the lock. 2. Light spills out and the fog parts like a door.
// 3. Level up, and what was in the fog shows up, unlocked.
export function playUnlock(t, after) {
  const d = document.createElement("dialog");
  d.className = "unlock"; d.setAttribute("aria-labelledby", "unlT"); d.setAttribute("aria-describedby", "unlD");
  d.innerHTML = `<div class="fogh l" aria-hidden="true"></div><div class="fogh r" aria-hidden="true"></div>
    <div class="ub"><div class="keyw"><div class="glow" aria-hidden="true"></div>${CLE}</div>
    <span class="lvl">${t("unlock_badge", STEPS.length + 1)}</span>
    <h2 id="unlT">${t("unlock_title")}</h2><p id="unlD">${t("unlock_text")}</p>
    <div class="unl"><span class="kick">${t("unlock_kicker")}</span><ul>${AHEAD.map((a, i) => `<li style="--i:${i}">✓ ${t("short_" + a.k)}</li>`).join("")}</ul></div>
    <p class="go"><button class="p wide" id="unlockGo">${t("unlock_btn")}</button></p></div>`;
  document.body.append(d);
  d.addEventListener("close", () => { d.remove(); after(); });
  d.addEventListener("cancel", e => { if (!d.classList.contains("skip")) { e.preventDefault(); d.classList.add("skip"); } });
  d.addEventListener("click", e => { if (e.target.id === "unlockGo") d.close(); else d.classList.add("skip"); });
  d.showModal();
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
  // A tiny "click" on phones that can vibrate, at the moment the key turns home.
  if (!reduced()) setTimeout(() => { if (d.open && !d.classList.contains("skip")) navigator.vibrate?.([10, 60, 16]); }, 900);
}
