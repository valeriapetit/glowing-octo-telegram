// The buying quest (HSH-61): steps toward your keys, the "I got my keys" final boss,
// a fogged maintenance area you can peek into, and the unlock moment.
// Shown on the Calendar only for people who said they don't have their keys yet.
import { MEET_AT } from "./team.js";
const APPT = ["preapproval", "inspection", "notary"]; // steps that are an appointment: they can go in your calendar, with a time

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const STEPS = ["preapproval", "visits", "offer", "inspection", "financing", "notary"];

// The quest pin: the same pin as the app icon (logo B), in the app's line style. It replaces Clé.
// The final step ("I got my keys"): a calm gold key, its loop shaped like a lightbulb, a small sparkle inside.
// Original drawing, in the clean flat style of the owner's reference.
export const KEY = `<svg class="key" viewBox="0 0 100 160" width="80" height="128" fill="none" stroke="var(--gold)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<path d="M40 96C40 84 22 76 18 58A34 34 0 1 1 82 58C78 76 60 84 60 96V138L50 150L40 138Z"/><path d="M60 110h15M60 122h15M60 133h7"/><path d="M50 33Q52.5 49.5 69 52Q52.5 54.5 50 71Q47.5 54.5 31 52Q47.5 49.5 50 33Z" fill="var(--gold)" stroke-width="2"/></svg>`;
export const PIN = `<svg class="pin" viewBox="0 0 120 150" width="96" height="120" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<ellipse cx="60" cy="140" rx="16" ry="5" fill="currentColor" fill-opacity=".12" stroke="none"/>
<path d="M60 132C38 108 14 80 14 54A46 46 0 0 1 106 54C106 80 82 108 60 132Z" fill="var(--card)"/>
<path d="M38 58L60 40L82 58M45 52V78H75V52" stroke="var(--acc)" stroke-width="7"/>
<circle cx="60" cy="64" r="5" fill="#f2b25c" stroke="none"/></svg>`;

const LOCK = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>`;

// "Do you already have your keys?" — the one question a new visitor gets (no settings screen).
export function keysQuestion(t) {
  return `<div class="c keysq"><b>${t("keys_q")}</b><p class="mut">${t("keys_q_sub")}</p>
    <div class="row2"><button class="p" data-stage="owner">${t("keys_yes")}</button><button class="ghost" data-stage="buying">${t("keys_not_yet")}</button></div></div>`;
}

// ---------- The map (a game-like overview of the whole journey, original line art) ----------
// Zones go from the bottom of the map to the top: the six steps, the Door (final boss), then the fogged lands.
const XP = 100;
// Drawn on a 340 x 300 sketch, then squeezed to 340 x 250 so the next-step button stays above the fold.
const Y = y => Math.round(10 + (y - 10) * 0.82), H = 256, TOP = 42; // TOP: a clear band above the map for the level pill (HSH-66)
const PTS = [[48, 262], [150, 268], [262, 242], [238, 178], [128, 170], [62, 118], [176, 84], [272, 46]].map(([x, y]) => [x, Y(y)]);
const up = y0 => `transform="translate(0 ${Y(y0) - y0})"`; // move a sketch drawn at y0 to its squeezed spot
// Where the pin stands: just above the zone; at the Door, beside it so the building stays visible.
const TOK = PTS.map(([x, y], i) => i === 6 ? [x - 34, y - 8] : i === 2 ? [x + 27, y - 4] : [x, y - 31]);
let shownAt = null, listOpen = false, drawnOnce = false, plusOpen = false; // where the pin stood the last time the map was drawn, so it can walk to the new spot

// A smooth path through the points (Catmull-Rom turned into curves), one piece per segment.
function seg(i) {
  const p = k => PTS[Math.max(0, Math.min(PTS.length - 1, k))];
  const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
  return `M${p1}C${c1} ${c2} ${p2}`;
}
const CHECK = `<path d="M-5 0l3.5 3.5L5-4" class="ck"/>`;
// Little landmarks, one per zone (same line weight as the pin).
const MARKS = `<g class="mk">
  <g ${up(250)}><path pathLength="1" d="M6 250q18-24 36 0q14-16 28 0"/></g>
  <g transform="translate(118 -16)"><path pathLength="1" d="M184 262l8-18 8 18zM198 258l7-15 7 15zM176 254l6-13 6 13M192 262v5M205 258v5"/></g>
  <g ${up(252)}><path pathLength="1" d="M238 252q24-18 48 0M241 249v7M283 249v7"/><path pathLength="1" d="M236 266q6-4 12 0t12 0t12 0t12 0" class="water"/></g>
  <g ${up(180)}><path pathLength="1" d="M276 186v-11a13 13 0 0 1 26 0v11"/></g>
  <g transform="translate(-8 ${Y(110) - 110})"><path pathLength="1" d="M16 106l18-12 18 12zM20 106v14M30 106v14M40 106v14M48 106v14M14 121h40"/></g>
</g>`;
// La Porte (the last step): the same gold key, standing where the door is.
const BOSS = `<g class="bossb" transform="translate(159 ${Y(72) - 72 + 1}) scale(.36)">
  <path class="star" d="M50 33Q52.5 49.5 69 52Q52.5 54.5 50 71Q47.5 54.5 31 52Q47.5 49.5 50 33Z"/><path pathLength="1" d="M40 96C40 84 22 76 18 58A34 34 0 1 1 82 58C78 76 60 84 60 96V138L50 150L40 138Z"/><path pathLength="1" d="M60 110h15M60 122h15M60 133h7"/></g>`;
const FOG = `<g class="fogz" ${up(46)}><path d="M214 70q-10-16 8-22q2-18 22-14q10-16 30-6q20-8 28 10q22 2 18 22q10 14-8 22H222q-16 0-8-12z"/></g>`;

// KAN-35: labels are plain page text on a small solid capsule, laid over the drawing.
// SVG text with an outline drew broken letters on some iPhones; this reads the same everywhere.
const lab = (cls, x, y, txt) => `<span class="ml ${cls}" style="left:${(x / 340 * 100).toFixed(2)}%;top:${((y + TOP) / (H + TOP) * 100).toFixed(2)}%">${txt}</span>`;

function mapSvg(t, n) {
  const ready = n === STEPS.length, labels = [];
  const nodes = STEPS.map((s, i) => {
    const [x, y] = PTS[i], st = i < n ? "done" : i === n ? "next" : "todo";
    labels.push(lab(st, Math.max(40, Math.min(300, x)), Math.min(y + 27, H - 14), t("mz_" + s))); // HSH-74: short labels; the full zone name is on the card
    return `<g class="nd ${st}" transform="translate(${x} ${y})"><circle r="13"/>${st === "done" ? CHECK : `<text class="num" y="4.5">${i + 1}</text>`}</g>`;
  }).join("");
  // HSH-67: the finished road draws itself: all of it the first time the map opens, then only the new stretch, in step with the pin.
  const fresh = i => shownAt !== null && i >= shownAt && i < n;
  const segs = PTS.slice(0, -1).map((_, i) => `<path class="road ${i < n ? "done" : i === 7 - 1 ? "fogroad" : ""}${fresh(i) ? " fresh" : ""}" ${i < n ? `pathLength="1" style="--i:${i}"` : ""} d="${seg(i)}"/>`).join("");
  const first = !drawnOnce; drawnOnce = true;
  const [bx, by] = PTS[6], [fx, fy] = PTS[7];
  return `<svg class="map${first ? " drawin" : ""}" viewBox="0 -${TOP} 340 ${H + TOP}" role="img" aria-label="${t("map_aria", n, STEPS.length)}">
    <defs><pattern id="mg" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" class="grid"/></pattern>
      <pattern id="mf" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V10" class="fogl2"/></pattern></defs>
    <rect y="-${TOP}" width="340" height="${H + TOP}" fill="url(#mg)"/>${MARKS}${segs}${BOSS}
    <g class="nd boss ${ready ? "next" : "todo"}" transform="translate(${bx} ${by})"><circle r="14"/><path d="M0-5a3 3 0 1 1 0.01 0M0-2v6" class="kh"/></g>
    ${FOG}<rect x="208" y="${Y(16)}" width="128" height="68" rx="28" fill="url(#mf)" class="fogp"/>
    <g class="lockz" transform="translate(${fx} ${fy + 2})"><rect x="-8" y="-2" width="16" height="12" rx="3"/><path d="M-5-2v-4a5 5 0 0 1 10 0v4"/></g>
    ${nodes}
    <g class="token" data-at="${n}" style="transform:translate(${TOK[shownAt ?? n][0]}px,${TOK[shownAt ?? n][1]}px)">
      <ellipse cx="0" cy="20" rx="5" ry="1.8" class="shadow"/><path d="M0 19C-7 12 -12 6 -12 -1A12 12 0 0 1 12 -1C12 6 7 12 0 19Z" class="head"/><path d="M-5.5 0L0-4.5L5.5 0M-4-1.2V5H4V-1.2" class="house"/></g>
  </svg><div class="mlabels" aria-hidden="true">${labels.join("")}${lab("boss" + (ready ? " next" : ""), bx, by + 31, t("mz_boss"))}${lab("fogt", fx - 4, fy + 32, t("mz_fog"))}</div>`;
}

export function viewJourney({ t, esc, home, team = [] }) {
  const done = new Set(home.journey || []);
  const n = STEPS.filter(s => done.has(s)).length, next = STEPS.find(s => !done.has(s));
  const steps = STEPS.map(s => `<div class="pt ${done.has(s) ? "done" : ""} ${s === next ? "next" : ""}">
      <button class="tick ${done.has(s) ? "on" : ""}" data-step="${s}" aria-pressed="${done.has(s)}" aria-label="${esc(t("step_" + s))}"></button>
      <div class="bd"><span class="zk">${t("zone_" + s)}</span>${done.has(s) ? `<s>${t("step_" + s)}</s>` : t("step_" + s)}${s === next ? `<div class="nexttag">${t("q_next")}</div>` : ""}</div></div>`).join("");
  const quest = next
    ? `<div class="c questc"><span class="kick">📍 ${t("zone_" + next)}</span><b>${t("step_" + next)}</b>
        <button class="p wide" id="nextStep" data-step="${next}">${t("q_done_btn", XP)}</button>
        ${(() => { // HSH-75: the extras fold into one quiet "⋯ Plus" row, so the card keeps one main action
          const extra = [
            next === "preapproval" || next === "financing" ? `<button class="link mglink" id="mortGuide" type="button">🏦 ${t("mg_title")}${t("qmark")}</button>` : "",
            APPT.includes(next) ? `<button class="link mglink" id="qCal" type="button" aria-controls="qcalRow">📅 ${t("ics_appt")}</button>
              <div class="qcal" id="qcalRow" hidden><div class="row2"><label>${t("ics_date")}<input type="date" id="qc_date"></label><label>${t("ics_time")}<input type="time" id="qc_time"></label></div>
              <button class="ghost wide" id="qcGo" data-qstep="${next}" type="button">📅 ${t("ics_add")}</button></div>` : "",
            MEET_AT[next] && !team.some(a => a.role === MEET_AT[next]) ? `<button class="link mglink" data-team-role="${MEET_AT[next]}" type="button">🤝 ${t("q_team", t("role_" + MEET_AT[next]))}</button>` : "",
          ].filter(Boolean);
          return extra.length ? `<details class="qplus" ${plusOpen ? "open" : ""}><summary>⋯ ${t("q_plus")}</summary>${extra.join("")}</details>` : "";
        })()}</div>`
    : `<div class="c questc ready"><span class="kick">${t("zone_boss")}</span><b>${t("q_boss_ready")}</b>
        <button class="p wide" id="toBoss">${t("q_boss_btn")}</button></div>`;
  // HSH-68: one main action (the quest card). Getting the keys early, and the peek, sit one tap away.
  const boss = `<div class="bosshead">${KEY}<div><span class="kick">${t("boss_kicker")}</span><h3>${t("boss_title")}</h3><p class="mut">${t("boss_text")}</p></div></div>
      <label>${t("boss_date")}<input id="keysDate" type="date" value="${esc(home.purchase_date ?? "")}"></label>
      <p><button class="p wide" id="gotKeys">${t("boss_btn")}</button></p>`;
  return `<h2 class="qh">🗺️ ${t("q_title")}</h2>
    <div class="qwrap"><div class="qmap">
      <div class="hud"><div class="xp" role="progressbar" aria-label="${esc(t("q_progress"))}" aria-valuemin="0" aria-valuemax="${STEPS.length + 1}" aria-valuenow="${n}">
        <div class="xpl"><span>${t("q_level", n + 1)}</span><span>${n * XP} XP</span></div><div class="xpbar"><i style="width:${Math.round(100 * n / (STEPS.length + 1))}%"></i></div></div></div>
      ${mapSvg(t, n)}
      <button class="mapfog" id="peekMap" type="button" aria-label="${esc(t("peek_btn"))} : ${esc(t("zone_fog"))}"></button>
    </div>
    ${quest}</div>
    <details class="c qlist" ${listOpen ? "open" : ""}><summary>${t("q_all_steps")} <span class="mut">${n}/${STEPS.length}</span></summary><div class="pts journey">${steps}</div></details>
    ${next ? `<details class="c bossd" id="bossD"><summary>🔑 ${t("q_already")}</summary>${boss}</details>` : `<div class="c boss" id="bossCard">${boss}</div>`}
    <p class="mut small center"><button class="link" id="peek" type="button">🔭 ${t("peek_btn")} : ${t("zone_fog")}</button></p>`;
}

// After the map is drawn: the pin glides from where it stood to the new zone.
export function afterJourney() {
  const list = document.querySelector(".qlist");
  if (list) list.ontoggle = () => { listOpen = list.open; };
  const plus = document.querySelector(".qplus");
  if (plus) plus.ontoggle = () => { plusOpen = plus.open; };
  const tok = document.querySelector(".map .token");
  if (!tok) { shownAt = null; return; }
  const to = +tok.dataset.at;
  if (shownAt !== null && shownAt !== to && !reduced()) {
    requestAnimationFrame(() => requestAnimationFrame(() => { tok.style.transform = `translate(${TOK[to][0]}px,${TOK[to][1]}px)`; }));
  } else tok.style.transform = `translate(${TOK[to][0]}px,${TOK[to][1]}px)`;
  shownAt = to;
}

// A small reward when a zone is cleared: "+100 XP", and the zone's name.
export function celebrate(t, step) {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div");
  el.className = "toast"; el.setAttribute("role", "status");
  el.innerHTML = `<b>+${XP} XP</b><span>${t("q_cleared", t("zone_" + step))}</span>`;
  document.body.append(el);
  navigator.vibrate?.(8);
  setTimeout(() => { el.classList.add("bye"); setTimeout(() => el.remove(), 400); }, 2200);
}

// The peek and the unlock share one list: what waits behind the fog.
// when: how often it comes back (kept general on purpose: real dates come from the calendar's sources).
const AHEAD = [
  { k: "welcome", when: "first" }, { k: "taxes", when: "yearly" }, { k: "insurance", when: "yearly" },
  { k: "warranties", when: "once" }, { k: "meetings", when: "yearly" }, { k: "monthly", when: "monthly" },
];

// The rubber band Apple uses at edges: the further you pull, the less it follows.
const rubber = (x, dim, c = 0.55) => (x * dim * c) / (dim + c * x);

// The peek: a bottom sheet, read-only. Close it with the button, a tap outside, Escape,
// or by dragging it down (it follows the finger and keeps the speed of the throw).
export function openPeek(t) {
  openSheet(`<div class="sheethead"><div class="grab" aria-hidden="true"></div>
    <h2 id="sheetT" tabindex="-1" autofocus>🔭 ${t("peek_title")}</h2><p class="mut">${t("peek_sub")}</p></div>
    <ol class="peekl">${AHEAD.map((a, i) => `<li style="--i:${i}"><span class="dot" aria-hidden="true">${LOCK}</span><span class="pb"><span class="when">${t("when_" + a.when)}</span><b>${t("peek_" + a.k)}</b><span class="mut">${t("peek_" + a.k + "_d")}</span></span></li>`).join("")}</ol>
    <p class="calm">${t("peek_calm")}</p><p><button class="p wide" id="peekClose">${t("peek_close")}</button></p>`, "#peek");
}

// "Where to get your mortgage": three doors in, and broker vs. a lender like MCAP (HSH-64).
// Neutral on purpose: names in alphabetical-ish order, no rates, no "best".
export function openMortgageGuide(t, sourceLine) {
  const chips = list => `<ul class="names">${list.map(n => `<li>${n}</li>`).join("")}</ul>`;
  openSheet(`<div class="sheethead"><div class="grab" aria-hidden="true"></div>
    <h2 id="sheetT" tabindex="-1" autofocus>🏦 ${t("mg_title")}</h2><p class="mut">${t("mg_sub")}</p></div>
    <div class="mg"><span class="mgn">1</span><div><b>${t("mg_banks")}</b><p class="mut">${t("mg_banks_d")}</p>
      ${chips(["Desjardins", t("mg_bn"), "BMO", "CIBC", "RBC", t("mg_scotia"), "TD"])}</div></div>
    <div class="mg"><span class="mgn">2</span><div><b>${t("mg_brokers")}</b><p class="mut">${t("mg_brokers_d")}</p></div></div>
    <div class="mg"><span class="mgn">3</span><div><b>${t("mg_mono")}</b><p class="mut">${t("mg_mono_d")}</p>
      ${chips(["First National", "MCAP"])}<div class="src">${sourceLine(["mcap-brokers", "firstnational-brokers"])}</div></div></div>
    <div class="c hi vs"><b>${t("mg_vs_title")}</b><p>${t("mg_vs")}</p></div>
    <p class="mut small">${t("mg_note")}</p><p><button class="p wide" id="peekClose">${t("peek_close")}</button></p>`, "#mortGuide");
}

// One bottom sheet for both: enters and leaves from the bottom, drag the top to dismiss.
function openSheet(inner, back) {
  const d = document.createElement("dialog");
  d.className = "sheet"; d.setAttribute("aria-labelledby", "sheetT");
  d.innerHTML = inner;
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
  d.addEventListener("close", () => { d.remove(); document.querySelector(back)?.focus(); });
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
// 1. The key drops into place. 2. Light spills out and the fog parts like a door.
// 3. Level up, and what was in the fog shows up, unlocked.
export function playUnlock(t, after) {
  const d = document.createElement("dialog");
  d.className = "unlock"; d.setAttribute("aria-labelledby", "unlT"); d.setAttribute("aria-describedby", "unlD");
  d.innerHTML = `<div class="fogh l" aria-hidden="true"></div><div class="fogh r" aria-hidden="true"></div>
    <div class="ub"><div class="keyw"><div class="glow" aria-hidden="true"></div>${KEY}</div>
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
  // A tiny "tap" on phones that can vibrate, at the moment the key lands.
  if (!reduced()) setTimeout(() => { if (d.open && !d.classList.contains("skip")) navigator.vibrate?.([10, 60, 16]); }, 900);
}
