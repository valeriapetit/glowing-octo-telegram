// What changed in the terms (terms.html). Same design in every app.
// TERMS_VERSION is the "last updated" date on terms.html. When it moves forward, the next open shows
// one small card, once: a short recap (French, then English), a link to the full page, and OK.
// Nothing to accept. A first-ever visit shows nothing: the version is saved quietly.
export const TERMS_VERSION = "2026-12-31";
export const RECAP = [
  ["Les comptes sont pour les adultes (18 ans et plus).", "Accounts are for adults (18 and over)."],
];

const KEY = "hsh.termsSeen";
const seen = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(TERMS_VERSION)); } catch {} };

export function showTermsNotice() {
  const was = seen();
  if (!was) { save(); return; }                  // first visit: nothing to show
  if (was >= TERMS_VERSION || document.querySelector(".tnote")) return;
  const card = document.createElement("aside");
  card.className = "tnote"; card.setAttribute("role", "status"); card.setAttribute("aria-labelledby", "tnoteT");
  card.innerHTML = `<div class="tn-h"><b id="tnoteT">Nouveautés dans les conditions · What changed in the terms</b>
    <button type="button" class="link nx" data-t="x" aria-label="Fermer · Close">✕</button></div>
    <ul>${RECAP.map(([fr, en]) => `<li lang="fr">${fr}</li><li lang="en" class="mut">${en}</li>`).join("")}</ul>
    <p><a href="terms.html">Lire tout · Read it all</a><button type="button" class="p" data-t="ok">OK</button></p>`;
  card.addEventListener("click", e => {
    if (e.target.closest("[data-t], a")) { save(); if (e.target.closest("[data-t]")) card.remove(); }
  });
  document.body.append(card);
}
