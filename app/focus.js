// HSH-60: focus view (ADHD-friendly). One thing on the screen, then one small step at a time.
// Nothing is saved: closing it changes nothing, so there is no wrong move.
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function openFocus({ t, esc, item, back }) {
  const list = item.list || [];
  let i = 0;
  const d = document.createElement("dialog");
  d.className = "focus"; d.setAttribute("aria-labelledby", "focusT");
  const head = `<div class="fhead"><button class="link" id="fExit" type="button">✕ ${t("focus_exit")}</button></div>
    <div class="fmain"><span class="fic" aria-hidden="true">${item.icon || "🎯"}</span>
      <h2 id="focusT" tabindex="-1">${esc(item.title)}</h2>
      ${item.when ? `<p class="fwhen">${esc(item.when)}</p>` : ""}
      ${item.why ? `<p class="fwhy">${esc(item.why)}</p>` : ""}
      <div class="fstep" aria-live="polite"></div></div>`;
  d.innerHTML = head;
  const box = d.querySelector(".fstep");
  const dots = () => `<div class="fdots" aria-hidden="true">${list.map((_, k) => `<i class="${k < i ? "on" : k === i ? "now" : ""}"></i>`).join("")}</div>`;
  const paint = () => {
    if (i < list.length) {
      box.innerHTML = `${dots()}<p class="fcount">${t("focus_count", i + 1, list.length)}</p><p class="fitem">${esc(list[i])}</p>
        <button class="p wide" id="fDone" type="button">✓ ${t("focus_done")}</button>
        <button class="link" id="fSkip" type="button">${t("focus_skip")}</button>`;
    } else {
      box.innerHTML = `${list.length ? dots() : ""}<p class="fitem">${list.length ? `🎉 ${t("focus_end")}` : ""}</p>
        <button class="p wide" id="fClose" type="button">${t(list.length ? "focus_close" : "focus_ok")}</button>`;
    }
    if (!reduced()) { box.classList.remove("in"); void box.offsetWidth; box.classList.add("in"); }
  };
  d.addEventListener("click", e => {
    const id = e.target.closest("button")?.id;
    if (id === "fDone" || id === "fSkip") { i++; paint(); d.querySelector("#fDone, #fClose")?.focus(); }
    if (id === "fExit" || id === "fClose") d.close();
  });
  d.addEventListener("close", () => { d.remove(); document.querySelector(back)?.focus(); });
  document.body.append(d);
  paint();
  d.showModal();
  d.querySelector("#fDone, #fClose")?.focus();
}
