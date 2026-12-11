// Tip jar — same as Trajet's (amounts, PayPal + Interac e-Transfer, wording, privacy line).
// When it changes here, the same change should go to Trajet (see LABELS.md, "every app gets a tip jar").
const TIP = {
  // PayPal.Me handle and Interac Autodeposit email, ENCODED so bots scanning the page can't spot them.
  // To make a code: btoa('value'.split('').reverse().join(''))   ('' turns that way of tipping off)
  paypalCode: "dGl0ZXBhaXJlbGF2",
  etransferCode: "ZW0uZWxwbWlzaHRsYWV3QHRpdGVwYWlyZWxhdg==",
};
const AMT_MAX = 500;
const st = { chip: 3, amt: 3, custom: false, open: false, revealed: false, copied: "", tipAt: 0, leftAt: 0 };
const dec = c => { try { return atob(c || "").split("").reverse().join(""); } catch { return ""; } };
export const tipMail = () => { const m = dec(TIP.etransferCode); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m) ? m : ""; };
const ppHandle = () => { const h = dec(TIP.paypalCode); return /^[A-Za-z0-9]{1,20}$/.test(h) ? h : ""; };
const amtTxt = (lang) => (Number.isInteger(st.amt) ? String(st.amt) : st.amt.toFixed(2).replace(".", lang === "fr" ? "," : ".")) + (lang === "fr" ? " $" : "$");
const parseAmt = v => { const n = Math.round(parseFloat(String(v).replace(",", ".")) * 100) / 100; return Number.isFinite(n) && n >= 0.01 ? Math.min(n, AMT_MAX) : null; };

export function tipBlock(t, lang) {
  const chips = [2, 3, 5].map(a => { const on = !st.custom && st.chip === a;
    return `<button class="chip${on ? " on" : ""}" data-amt="${a}" aria-pressed="${on}">${a}${lang === "fr" ? " $" : "$"}</button>`; }).join("");
  const pp = ppHandle(), mail = tipMail();
  return `<section class="c tip" id="tip" aria-labelledby="tipH">
    <h3 id="tipH">🫙 ${t("tip_title")}</h3>
    <p>${t("tip_text")}</p>
    <div class="amts">${chips}<label class="cust"><input id="amtC" type="number" min="1" max="${AMT_MAX}" step="0.01" inputmode="decimal" placeholder="${t("tip_other")}" aria-label="${t("tip_other")}" value="${st.custom ? st.amt : ""}">$</label></div>
    <div class="pay">
      <button class="pbtn" id="payPP" ${pp ? "" : "disabled"}>${pp ? `PayPal ${amtTxt(lang)}` : t("tip_soon", "PayPal")}</button>
      <button class="pbtn alt" id="payET" aria-expanded="${st.open}" aria-controls="etp" ${mail ? "" : "disabled"}>${t("tip_interac")}</button>
    </div>
    <p class="paynote">${t("tip_paynote")}</p>
    <div class="etp" id="etp" ${st.open && mail ? "" : "hidden"}>
      <p>${t("tip_send", `<b>${amtTxt(lang)}</b>`)}</p>
      <div class="krow"><code id="etMail" aria-live="polite">${st.revealed ? mail : "••••••@••••••"}</code><button class="chip" id="cpMail">${st.copied || (st.revealed ? t("tip_copy") : t("tip_show"))}</button></div>
      <p class="mut small">${t("tip_auto")}</p>
    </div>
    <p class="mut small">${t("tip_privacy")}</p>
  </section>`;
}

// Returns true when the click was for the tip jar (the caller then redraws the footer).
export async function tipClick(el, t, redraw) {
  if (el.dataset.amt) { st.chip = st.amt = +el.dataset.amt; st.custom = false; return true; }
  if (el.id === "payPP") { const h = ppHandle(); if (h) { away(); window.open(`https://paypal.me/${h}/${st.amt.toFixed(2).replace(/\.00$/, "")}CAD`, "_blank", "noopener"); } return true; }
  if (el.id === "payET") { st.open = !st.open; return true; }
  if (el.id === "cpMail") {
    if (!st.revealed) { st.revealed = true; return true; }
    try { await navigator.clipboard.writeText(tipMail()); st.copied = t("tip_copied"); }
    catch { st.copied = t("tip_hold"); const r = document.createRange(), c = document.getElementById("etMail"); if (c) { r.selectNodeContents(c); getSelection().removeAllRanges(); getSelection().addRange(r); } }
    away(); setTimeout(() => { st.copied = ""; redraw(); }, 2500); return true;
  }
  if (el.id === "thanksX") { document.getElementById("thanks")?.remove(); return true; }
  return false;
}
// Typing an amount updates the buttons in place (a full redraw would close the keyboard).
export function tipInput(el, t, lang) {
  if (el.id !== "amtC") return false;
  const v = parseAmt(el.value); st.custom = v != null; st.amt = v ?? st.chip;
  const pp = document.getElementById("payPP"); if (pp && ppHandle()) pp.textContent = `PayPal ${amtTxt(lang)}`;
  const b = document.querySelector("#etp b"); if (b) b.textContent = amtTxt(lang);
  document.querySelectorAll("#tip [data-amt]").forEach(c => { const on = !st.custom && +c.dataset.amt === st.chip; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); });
  return true;
}
// The app can't see whether a tip went through, so it says thank you when people come back
// after tapping PayPal or copying the e-Transfer address (gone for 3 s to 30 min).
function away() { st.tipAt = Date.now(); st.leftAt = 0; }
export function watchThanks(t) {
  document.addEventListener("visibilitychange", () => {
    if (!st.tipAt) return;
    if (document.hidden) { st.leftAt = Date.now(); return; }
    const gone = st.leftAt ? Date.now() - st.leftAt : 0;
    if (Date.now() - st.tipAt < 30 * 60000 && gone >= 3000) {
      st.tipAt = 0;
      document.getElementById("thanks")?.remove();
      document.body.insertAdjacentHTML("beforeend", `<div id="thanks" role="status"><span class="e" aria-hidden="true">🙏</span><span><b>${t("tip_thanks")}</b><small>${t("tip_thanks2")}</small></span><button id="thanksX" aria-label="✕">✕</button></div>`);
      setTimeout(() => document.getElementById("thanks")?.remove(), 8000);
    }
  });
}
