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

// The peek: read-only, one tap to close, nothing to fill in.
export function openPeek(t) {
  const items = ["welcome", "taxes", "insurance", "warranties", "meetings", "monthly"];
  const d = document.createElement("dialog");
  d.className = "sheet"; d.setAttribute("aria-labelledby", "peekT");
  d.innerHTML = `<h2 id="peekT" tabindex="-1" autofocus>🔭 ${t("peek_title")}</h2><p class="mut">${t("peek_sub")}</p>
    <ul class="peekl">${items.map(i => `<li><b>${t("peek_" + i)}</b><span class="mut">${t("peek_" + i + "_d")}</span></li>`).join("")}</ul>
    <p class="calm">${t("peek_calm")}</p><p><button class="p wide" id="peekClose">${t("peek_close")}</button></p>`;
  document.body.append(d);
  d.addEventListener("close", () => { d.remove(); document.querySelector("#peek")?.focus(); });
  d.addEventListener("click", e => { if (e.target === d || e.target.id === "peekClose") d.close(); });
  d.showModal();
}

// The unlock moment: Clé turns like a key in a lock, the fog lifts, the map opens.
export function playUnlock(t, after) {
  const d = document.createElement("dialog");
  d.className = "unlock"; d.setAttribute("aria-labelledby", "unlT");
  d.innerHTML = `<div class="fogl" aria-hidden="true"></div><div class="ub">${CLE}
    <h2 id="unlT">${t("unlock_title")}</h2><p>${t("unlock_text")}</p><p><button class="p wide" id="unlockGo">${t("unlock_btn")}</button></p></div>`;
  document.body.append(d);
  d.addEventListener("close", () => { d.remove(); after(); });
  d.querySelector("#unlockGo").addEventListener("click", () => d.close());
  d.showModal();
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
}
