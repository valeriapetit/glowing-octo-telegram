// Weekly official-source check (HSH-43). Read-only: it changes nothing in the app.
// For each official source: does the page still answer, did it move, and did the page's own
// "last updated" date change since we checked it? It writes a short report; a person decides.
// Sites that refuse robots are reported as "couldn't check": we never try to get around that.
import { SOURCES, LAST_CHECKED } from "../app/seed.js";

const MONTHS = { janvier: 1, "février": 2, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, "août": 8, aout: 8, septembre: 9, octobre: 10, novembre: 11, "décembre": 12, decembre: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
const pad = n => String(n).padStart(2, "0");

// The page's own "last updated" date, in the forms Quebec and Canada sites use. Returns YYYY-MM-DD or null.
export function pageDate(html) {
  // 1. A machine-readable date in the page head (canada.ca and many others).
  for (const tag of html.match(/<meta\b[^>]*>/gi) || [])
    if (/(dcterms\.modified|article:modified_time|last-modified|dateModified)/i.test(tag)) { const d = tag.match(/content="(\d{4}-\d{2}-\d{2})/i); if (d) return d[1]; }
  const ld = html.match(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})/); if (ld) return ld[1];
  // 2. The date printed on the page.
  const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;|\u00a0/g, " ").replace(/\s+/g, " ");
  let m = text.match(/(?:Date (?:de )?modifi\w*|Date modified|Last updated|Updated on|Mise à jour)\s*:?\s*(\d{4})-(\d{2})-(\d{2})/i);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = text.match(/(?:Dernière mise à jour|Mise à jour|Mis à jour le|Last updated|Updated on)\s*:?\s*(?:le\s+)?(\d{1,2})(?:er)?\s+([a-zéû]+)\s+(\d{4})/i);
  if (m && MONTHS[m[2].toLowerCase()]) return `${m[3]}-${pad(MONTHS[m[2].toLowerCase()])}-${pad(m[1])}`;
  m = text.match(/(?:Last updated|Updated on|Last modified)\s*:?\s*([A-Z][a-z]+)\s+(\d{1,2}),\s*(\d{4})/);
  if (m && MONTHS[m[1].toLowerCase()]) return `${m[3]}-${pad(MONTHS[m[1].toLowerCase()])}-${pad(m[2])}`;
  return null;
}

// What one answer means, in plain words.
export function verdict(src, { status, finalUrl, error, date }) {
  if (error) return { level: "unknown", note: `couldn't reach the site (${error})` };
  if ([401, 403, 429].includes(status)) return { level: "unknown", note: `the site refuses robots (${status}); check by hand` };
  if (status >= 400) return { level: "broken", note: `the page answers ${status}` };
  const moved = finalUrl && new URL(finalUrl).pathname.replace(/\/$/, "") !== new URL(src.url).pathname.replace(/\/$/, "");
  if (date && src.page_updated && date > src.page_updated) return { level: "changed", note: `the page says it changed on ${date} (we checked the ${src.page_updated} version)${moved ? `; it now lives at ${finalUrl}` : ""}` };
  if (moved) return { level: "moved", note: `it now lives at ${finalUrl}` };
  return { level: "ok", note: date ? `page date ${date}` : "answers" };
}

async function check(src) {
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 20000);
  try {
    const r = await fetch(src.url, { redirect: "follow", signal: ac.signal, headers: { "user-agent": "HomeSweetHome-source-check/1.0 (weekly link check)", "accept-language": "fr-CA,fr;q=0.9,en;q=0.8" } });
    const html = r.ok ? await r.text() : "";
    return { status: r.status, finalUrl: r.url, date: html ? pageDate(html) : null };
  } catch (e) { return { error: e.name === "AbortError" ? "timeout" : e.cause?.code || e.message }; }
  finally { clearTimeout(timer); }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = [];
  for (const src of SOURCES.filter(s => s.official !== false)) rows.push({ src, ...verdict(src, await check(src)) });
  const order = ["broken", "changed", "moved", "unknown", "ok"], icon = { broken: "🔴", changed: "🟠", moved: "🟡", unknown: "⚪", ok: "🟢" };
  rows.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
  const need = rows.filter(r => ["broken", "changed", "moved"].includes(r.level));
  const md = [`# Weekly source check — ${new Date().toISOString().slice(0, 10)}`, "",
    need.length ? `**${need.length} source(s) to look at.** Nothing in the app changed: review each one, then update app/seed.js (and the date) if needed.` : "All official sources answer and none says it changed. Nothing to do.",
    `Source map last checked by a person: ${LAST_CHECKED}.`, "", "| | Source | What we saw |", "|---|---|---|",
    ...rows.map(r => `| ${icon[r.level]} | [${r.src.title}](${r.src.url}) (${r.src.id}) | ${r.note} |`)].join("\n");
  console.log(md);
  const fs = await import("node:fs");
  fs.writeFileSync(process.env.REPORT || "source-report.md", md + "\n");
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `need=${need.length}\n`);
}
