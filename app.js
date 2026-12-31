// Home Sweet Home — version "alpha 0.N": N goes up by one with every release (see LABELS.md)
// One small page: sign in by emailed link, save your condo's key dates, see a calendar
// of what's coming, each Quebec rule linked to its official source with a "checked" date.
import { CONFIG } from "./config.js";
import { setupFeedback, askVote } from "./feedback.js";
import { installCrash, report } from "./crash.js";
import { tipBlock, tipClick, tipInput, watchThanks } from "./tipjar.js";
import { STEPS, keysQuestion, viewJourney, openPeek, playUnlock, afterJourney, celebrate, openMortgageGuide } from "./journey.js";
import { icon, coverage, leftText, pickDefault } from "./inventory.js";
import { ROLES, character, slots, MEET_AT } from "./team.js";
import { makeBackup, readBackup, download } from "./backup.js";
import { downloadIcs } from "./ics.js";
import { openFocus } from "./focus.js";
import { showTermsNotice } from "./terms-notes.js";
import { SOURCES, YEARLY, SEASONS, CITIES, APPLIANCE_KINDS, LEGAL_WARRANTY_START } from "./seed.js";
import { T } from "./i18n.js";

const VERSION = "alpha 0.30";
// Accounts are optional: until someone signs in, everything stays on their phone ("trial" mode).
const HAS_BACKEND = !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
const LIVE_URL = "https://valeriapetit.github.io/glowing-octo-telegram/"; // where Google sends people back after sign-in
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- language ----------
const mem = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("hsh." + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("hsh." + k, JSON.stringify(v)); } catch {} },
};
let lang = mem.get("lang", "fr");
const t = (k, ...a) => { const v = T[lang][k] ?? T.fr[k] ?? k; return typeof v === "function" ? v(...a) : v; };
const L = (o, base) => o[`${base}_${lang}`] ?? o[`${base}_fr`];

// ---------- dates (always local calendar days, no time-zone surprises) ----------
const day0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const parse = s => { if (!s) return null; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysFrom = d => Math.round((d - day0()) / 864e5);
const loc = () => (lang === "fr" ? "fr-CA" : "en-CA");
const fmt = d => { const s = (typeof d === "string" ? parse(d) : d).toLocaleDateString(loc(), { day: "numeric", month: "long", year: "numeric" }); return lang === "fr" ? s.replace(/^1 /, "1er ") : s; };
const fmtShort = d => d.toLocaleDateString(loc(), { day: "numeric", month: "short" });

// ---------- data: Supabase when configured, this device when in demo mode ----------
let sb = null, user = null, teamOff = false, renoOff = false;
const local = () => !user; // not signed in: data lives on this device only
// The sign-in library is only downloaded when it's needed: coming back from Google,
// already signed in on this phone, or tapping "Continue with Google". Trial visitors load nothing extra.
const sessionHint = () => /access_token=|error_description=/.test(location.hash) ||
  Object.keys(localStorage).some(k => k.startsWith("sb-") && k.endsWith("-auth-token"));
async function loadSb() {
  if (sb) return sb;
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
    auth: { flowType: "implicit", persistSession: true, detectSessionInUrl: true },
  });
  return sb;
}
async function initBackend() {
  if (!HAS_BACKEND || !sessionHint()) return;
  await loadSb();
  const { data } = await sb.auth.getSession();
  user = data.session?.user ?? null;
  if (/access_token=|error_description=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
  sb.auth.onAuthStateChange((_e, s) => {
    const u = s?.user ?? null;
    if (u?.id !== user?.id) { user = u; start(); }
  });
}
// "Continue with Google". If Google sign-in isn't switched on yet in Supabase, say "coming soon" instead of showing an error page.
const framed = () => { try { return window.self !== window.top; } catch { return true; } };
async function signInWithGoogle(btn) {
  const say = k => { const m = btn.closest(".signin")?.querySelector(".gmsg"); if (m) m.textContent = t(k); };
  if (framed()) { say("google_framed"); return; }
  btn.disabled = true;
  try {
    const r = await fetch(CONFIG.SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: CONFIG.SUPABASE_ANON_KEY } });
    if (!r.ok || !(await r.json()).external?.google) throw new Error("google sign-in is off");
    await loadSb();
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: LIVE_URL, queryParams: { prompt: "select_account" } } });
    if (error) throw error;
  } catch (e) { console.warn(e); say("google_soon"); btn.disabled = false; }
}
// Email sign-in (HSH-57): one field, one tap, a link arrives. No password.
async function signInWithEmail(form) {
  const say = k => { form.closest(".signin").querySelector(".gmsg").textContent = t(k); };
  const email = form.mailIn.value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say("email_bad"); form.mailIn.focus(); return; }
  const btn = form.mailGo; btn.disabled = true;
  try {
    await loadSb();
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: LIVE_URL } });
    if (error) throw error;
    say("email_sent"); form.hidden = true;
  } catch (e) { console.warn(e); say(e?.status === 429 ? "email_wait" : "email_soon"); btn.disabled = false; }
}
// First sign-in on a phone that was used in trial mode: move what's there into the new account, so nothing is typed twice.
async function moveLocalData() {
  const h = mem.get("home", null), appl = mem.get("appl", []), meet = mem.get("meet", []), pts = mem.get("pts", []), team = mem.get("team", []), reno = mem.get("reno", []);
  if (!h && !appl.length && !meet.length && !pts.length && !team.length && !reno.length) return;
  if (S.home || S.appl.length || S.meet.length || S.pts.length || S.team.length || S.reno.length) return; // the account already has data: leave both alone
  const clean = ({ id, user_id, created_at, ...r }) => ({ ...r, user_id: user.id });
  if (h) ok(await sb.from("homes").upsert(clean(h), { onConflict: "user_id" }));
  if (appl.length) ok(await sb.from("appliances").insert(appl.map(clean)));
  const ids = {};
  for (const m of meet) ids[m.id] = ok(await sb.from("meetings").insert(clean(m)).select("id").single()).id;
  if (pts.length) ok(await sb.from("meeting_points").insert(pts.map(p => ({ ...clean(p), meeting_id: ids[p.meeting_id] ?? null }))));
  if (team.length && !teamOff) ok(await sb.from("associates").insert(team.map(clean)));
  if (reno.length && !renoOff) ok(await sb.from("renovations").insert(reno.map(clean)));
  for (const k of ["home", "appl", "meet", "pts", ...(teamOff ? [] : ["team"]), ...(renoOff ? [] : ["reno"])]) localStorage.removeItem("hsh." + k);
  return true;
}
const ok = ({ data, error }) => { if (error) throw error; return data; };
const store = {
  async sources() { return local() ? SOURCES : ok(await sb.from("sources").select("*")); },
  async yearly() { return local() ? YEARLY : ok(await sb.from("yearly_reminders").select("*")); },
  async home() { return local() ? mem.get("home", null) : ok(await sb.from("homes").select("*").maybeSingle()); },
  async saveHome(h) {
    if (local()) { mem.set("home", h); return h; }
    return ok(await sb.from("homes").upsert({ ...h, user_id: user.id }, { onConflict: "user_id" }).select().single());
  },
  async appliances() { return local() ? mem.get("appl", []) : ok(await sb.from("appliances").select("*").order("bought")); },
  async saveAppliance(a) {
    if (local()) {
      const all = mem.get("appl", []);
      if (a.id) all[all.findIndex(x => x.id === a.id)] = a; else all.push({ ...a, id: String(Date.now()) });
      mem.set("appl", all); return;
    }
    const { id, ...row } = a;
    if (id) ok(await sb.from("appliances").update(row).eq("id", id));
    else ok(await sb.from("appliances").insert({ ...row, user_id: user.id }));
  },
  async deleteAppliance(id) {
    if (local()) { mem.set("appl", mem.get("appl", []).filter(x => x.id !== id)); return; }
    ok(await sb.from("appliances").delete().eq("id", id));
  },
  meetings: () => rows("meetings", "meet", "date"),
  saveMeeting: m => saveRow("meetings", "meet", m),
  deleteMeeting: id => deleteRow("meetings", "meet", id),
  points: () => rows("meeting_points", "pts", "created_at"),
  savePoint: p => saveRow("meeting_points", "pts", p),
  deletePoint: id => deleteRow("meeting_points", "pts", id),
  // Your team (HSH-69). If the associates table isn't on the database yet, the team just stays empty for accounts.
  async team() {
    if (local()) return mem.get("team", []);
    const r = await sb.from("associates").select("*").order("created_at");
    teamOff = !!r.error; return r.error ? [] : r.data;
  },
  saveMate: a => saveRow("associates", "team", a),
  deleteMate: id => deleteRow("associates", "team", id),
  // Renovation log (HSH-42): same idea, its table may not be on the database yet.
  async renos() {
    const byDate = a => a.sort((x, y) => String(y.done_on ?? "").localeCompare(String(x.done_on ?? "")) || String(y.created_at ?? "").localeCompare(String(x.created_at ?? "")));
    if (local()) return byDate(mem.get("reno", []));
    const r = await sb.from("renovations").select("*");
    renoOff = !!r.error; return r.error ? [] : byDate(r.data);
  },
  saveReno: r => saveRow("renovations", "reno", r),
  deleteReno: id => deleteRow("renovations", "reno", id),
  // "Delete my data": everything this person saved (home, appliances, meetings, points).
  async wipe() {
    if (local()) { for (const k of ["home", "appl", "meet", "pts", "team", "reno"]) localStorage.removeItem("hsh." + k); return; }
    if (!teamOff) ok(await sb.from("associates").delete().eq("user_id", user.id));
    if (!renoOff) ok(await sb.from("renovations").delete().eq("user_id", user.id));
    for (const tb of ["meeting_points", "meetings", "appliances", "homes"]) ok(await sb.from(tb).delete().eq("user_id", user.id));
  },
};
// Small helpers for lists of rows: Supabase table when signed in, this device in demo mode.
async function rows(table, key, order) {
  if (local()) return mem.get(key, []).sort((a, b) => String(a[order] ?? "").localeCompare(String(b[order] ?? "")));
  return ok(await sb.from(table).select("*").order(order));
}
async function saveRow(table, key, r) {
  if (local()) {
    const all = mem.get(key, []);
    if (r.id) all[all.findIndex(x => x.id === r.id)] = { ...all.find(x => x.id === r.id), ...r };
    else all.push({ ...r, id: String(Date.now()) + Math.random().toString(36).slice(2, 6), created_at: new Date().toISOString() });
    mem.set(key, all); return;
  }
  const { id, created_at, user_id, ...row } = r;
  if (id) ok(await sb.from(table).update(row).eq("id", id));
  else ok(await sb.from(table).insert({ ...row, user_id: user.id }));
}
async function deleteRow(table, key, id) {
  if (local()) { mem.set(key, mem.get(key, []).filter(x => x.id !== id)); return; }
  ok(await sb.from(table).delete().eq("id", id));
}

// ---------- state ----------
let tab = "cal", S = { home: null, appl: [], sources: [], yearly: [], meet: [], pts: [], team: [], reno: [] }, editing = null, editMeet = null, ideasOpen = false, selAppl = null, flash = "", tipOpen = false, invView = "items", teamSel = null, teamEdit = false, renoEdit = null, pending = null, bkOpen = false;
const srcById = id => S.sources.find(s => s.id === id);

function legalWarranty(a) {
  const k = APPLIANCE_KINDS.find(x => x.id === a.kind);
  if (!k?.years || !a.bought || a.bought < LEGAL_WARRANTY_START) return null;
  const b = parse(a.bought);
  return { years: k.years, until: new Date(b.getFullYear() + k.years, b.getMonth(), b.getDate()) };
}

// ---------- the calendar: everything coming up in the next 12 months ----------
function buildCalendar() {
  const h = S.home, out = [], from = addDays(day0(), -14), to = addDays(day0(), 365);
  const add = e => { if (e.date >= from && e.date <= to) out.push(e); };
  const y0 = day0().getFullYear();
  const cityOk = c => !c || (h?.city && (c === h.city || (c === "other" && h.city !== "montreal")));

  for (const r of S.yearly) if (cityOk(r.city)) for (const y of [y0, y0 + 1])
    add({ date: new Date(y, r.month - 1, r.day), approx: r.approx, icon: "🧾", title: L(r, "title"), nudge: L(r, "nudge"), lead: r.lead_days, sources: r.source_ids });

  for (const s of SEASONS) for (const y of [y0, y0 + 1])
    add({ date: new Date(y, s.month - 1, s.day), icon: s.icon, title: s[lang], nudge: t("season_nudge"), lead: 7, list: s[`items_${lang}`], sources: ["seasonal"] });

  if (h?.purchase_date) {
    const p = parse(h.purchase_date);
    add({ date: addDays(p, 30), approx: true, icon: "🏛️", title: t("wt_title"), nudge: t("wt_nudge"), lead: 21,
      sources: ["welcome-tax", ...(h.city === "montreal" ? ["welcome-tax-mtl"] : []), "first-home-credit"] });
    if (h.first_home && p.getFullYear() >= 2026)
      add({ date: new Date(p.getFullYear() + 1, 3, 30), icon: "💸", title: t("fhc_title"), nudge: t("fhc_nudge", p.getFullYear()), lead: 75, sources: ["first-home-credit"] });
  }
  if (h?.mortgage_renewal)
    add({ date: parse(h.mortgage_renewal), icon: "🏦", title: t("mort_title") + (h.mortgage_lender ? ` · ${h.mortgage_lender}` : ""), nudge: t("mort_nudge"), lead: 120, sources: ["mortgage-renewal", "boc-dates"] });
  if (h?.insurance_renewal) {
    let d = parse(h.insurance_renewal);
    while (d < addDays(day0(), -14)) d = new Date(d.getFullYear() + 1, d.getMonth(), d.getDate()); // renews every year
    add({ date: d, icon: "🛡️", title: t("ins_title") + (h.insurance_company ? ` · ${h.insurance_company}` : ""), nudge: t("ins_nudge"), lead: 45, sources: ["condo-insurance"] });
  }
  for (const m of S.meet) if (m.date) {
    const open = openPoints().length;
    add({ date: parse(m.date), icon: "🗳️", title: meetTitle(m), lead: 10, meet: true, open, sources: ["condo-rules"], time: m.time, place: m.place,
      nudge: daysFrom(parse(m.date)) > 2 ? t("meet_nudge_far", open) : t("meet_nudge_near", open) });
  }
  for (const a of S.appl) if (a.warranty_end)
    add({ date: parse(a.warranty_end), icon: "🔌", title: t("war_title", applName(a)), nudge: t("war_nudge"), lead: 60, sources: ["appliance-warranty"] });

  return out.sort((a, b) => a.date - b.date).map(e => ({ ...e, n: daysFrom(e.date) }));
}

// ---------- little building blocks ----------
function sourceLine(ids) {
  return (ids || []).map(srcById).filter(Boolean).map(s => {
    const old = daysFrom(parse(s.last_checked)) < -400;
    return `<div>${s.official ? t("official_source") : t("home_tip")}${lang === "fr" ? " :" : ":"} <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.owner)}, ${q(s.title)} ↗</a>
      <span class="ck">· ${t("checked_on", fmt(s.last_checked))}</span>${old ? ` <span class="old">· ${t("recheck")}</span>` : ""}</div>`;
  }).join("");
}
const whenText = e => e.n === 0 ? t("today") : e.n < 0 ? t("ago_days", -e.n) : t("in_days", e.n);
const dateText = e => (e.approx ? t("around") + " " : "") + fmt(e.date);
// Add to calendar (HSH-71): a date card, a meeting, every upcoming date, or a quest appointment, as an .ics file.
const icsKey = e => `${iso(e.date)}|${e.title}`;
const icsName = s => (s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "date") + ".ics";
const icsOf = e => ({ title: e.title, date: e.date, time: e.time, minutes: e.meet ? 120 : 60, location: e.place,
  description: [e.approx ? t("ics_approx") : "", e.nudge, ...(e.list || []).map(i => "• " + i), "— Home Sweet Home"].filter(Boolean).join("\n") });
function eventCard(e, big) {
  return `<div class="ev"><div class="ic">${e.icon}</div><div class="bd">
    <b>${esc(e.title)}</b>
    <div class="when">${dateText(e)} ${big ? `<span class="chip ${e.n <= 14 ? "w" : ""}">${whenText(e)}</span>` : ""}</div>
    ${big ? `<div>${esc(e.nudge)}</div>${e.list ? `<ul class="chk">${e.list.map(i => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}` : ""}
    ${big && e.meet ? `<p><button class="link" data-go="meet">${t("meet_open")}</button></p>` : ""}
    ${big && e.n >= 0 ? `<p><button class="link icsb" data-ics="${esc(icsKey(e))}" type="button">📅 ${t("ics_add")}</button></p>` : ""}
    ${big ? `<div class="src">${sourceLine(e.sources)}</div>` : ""}
  </div></div>`;
}
const q = s => lang === "fr" ? `« ${esc(s)} »` : `“${esc(s)}”`;
const applName = a => a.name || (APPLIANCE_KINDS.find(k => k.id === a.kind) || {})[lang] || "";

// ---------- screens ----------
function viewCal() {
  if (S.home?.stage === "buying") return viewJourney({ t, esc, home: S.home, team: S.team });
  const hello = `<h2>${t("hello")}</h2><p class="mut">${t("hello_sub")}</p>`;
  // A first visit: one question, nothing else (HSH-68). Once something is entered elsewhere, its dates show under the question.
  if (!S.home && !S.meet.length && !S.appl.length && !S.pts.length) return hello + keysQuestion(t);
  const cal = buildCalendar();
  const soon = cal.filter(e => e.n <= e.lead);
  const later = cal.filter(e => e.n > e.lead);
  const months = {};
  for (const e of later) { const k = e.date.toLocaleDateString(loc(), { month: "long", year: "numeric" }); (months[k] ||= []).push(e); }
  const homeEmpty = S.home && !S.home.mortgage_renewal && !S.home.insurance_renewal;
  const card = e => `<div class="c ${e.n <= 14 ? "w" : ""}">${eventCard(e, true)}</div>`;
  return `${hello}${S.home ? "" : keysQuestion(t)}
    ${homeEmpty ? `<div class="c hi">${t("start_here")}<p><button class="p" data-go="home">${t("start_btn")}</button></p></div>` : ""}
    <h3 class="nowh"><span>⏰ ${t("now")}</span>${soon.length ? `<button class="ghost small" id="focusGo" type="button">🎯 ${t("focus_btn")}</button>` : ""}</h3>
    ${soon.length ? card(soon[0]) : `<p class="mut">${t("nothing_now")}</p>`}
    ${soon.length > 1 ? `<details class="more"><summary>${t("more_now", soon.length - 1)}</summary>${soon.slice(1).map(card).join("")}</details>` : ""}
    <details class="c year"><summary><span>📅 ${t("next12")}</span><span class="mut">${t("n_dates", later.length)}</span></summary>
    <p class="icsall"><button class="link" id="icsAll" type="button">📅 ${t("ics_all")}</button></p>
    ${Object.entries(months).map(([m, es]) => `<details class="month"><summary><span>${m.charAt(0).toUpperCase() + m.slice(1)}</span><span class="mut">${es.map(e => e.icon).join(" ")}</span></summary>
      ${es.map(e => `<div class="row">${eventCard(e, true)}</div>`).join("")}</details>`).join("")}</details>`;
}

function viewHome() {
  const h = S.home || { first_home: true };
  const inp = (id, label, type = "text") => `<label>${label}<input id="h_${id}" type="${type}" value="${esc(h[id] ?? "")}"></label>`;
  return `<h2>🏡 ${t("home_title")}</h2><p class="mut">${t("home_sub")}</p>${signInCard()}
    <fieldset><legend>🏠 ${esc(h.name || t("home_title"))}</legend><div class="fm">
      ${inp("name", t("home_name"))}
      <label>${t("city")}<select id="h_city"><option value=""></option>${CITIES.map(c => `<option value="${c.id}" ${c.id === h.city ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
      ${inp("purchase_date", t("purchase"), "date")}
      <label class="check"><input id="h_first_home" type="checkbox" ${h.first_home ? "checked" : ""}> ${t("first_home")}</label>
    </div></fieldset>
    <fieldset><legend>🏦 ${t("mortgage")}</legend><div class="fm">${inp("mortgage_lender", t("lender"))}${inp("mortgage_renewal", t("mortgage_renewal"), "date")}</div>
      <div class="src">${sourceLine(["mortgage-renewal"])}</div>
      <p><button class="link mglink" id="mortGuide" type="button">🏦 ${t("mg_title")}${t("qmark")}</button></p></fieldset>
    <fieldset><legend>🛡️ ${t("insurance")}</legend><div class="fm">${inp("insurance_company", t("insurer"))}${inp("insurance_renewal", t("insurance_renewal"), "date")}</div>
      <div class="src">${sourceLine(["condo-insurance"])}</div></fieldset>
    <p><button class="p" id="saveHome">${t("save")}</button> <span id="msg" class="ok" role="status">${esc(flash)}</span></p>
    ${S.home && S.home.stage !== "buying" ? `<p class="mut small"><button class="link" data-stage="buying" data-tab="cal" type="button">🗺️ ${t("back_to_quest")}</button></p>` : ""}
    <details class="install" id="bkD" ${bkOpen || pending ? "open" : ""}><summary>💾 ${t("bk_title")}</summary><p>${t("bk_text")}</p>
      <p class="row2"><button class="ghost" id="bkSave" type="button">⬇️ ${t("bk_save")}</button><button class="ghost" id="bkPrint" type="button">🖨️ ${t("bk_print")}</button></p>
      <p class="mut small">${t("bk_print_hint")}</p>
      ${pending ? `<div class="c w" role="alert"><p>${t("bk_confirm", pending.saved ? fmt(pending.saved) : "?")}</p>
        <p class="row2"><button class="p" id="bkGo" type="button">${t("bk_replace")}</button><button class="ghost" id="bkCancel" type="button">${t("cancel")}</button></p></div>`
        : `<p><button class="link" id="bkLoad" type="button">⬆️ ${t("bk_restore")}</button></p>`}
      <input type="file" id="bkFile" accept=".json,application/json" hidden></details>
    <details class="install"><summary>🗑️ ${t("wipe_title")}</summary><p>${t(local() ? "wipe_text_demo" : "wipe_text")}</p>
      <p><button class="ghost" id="wipe">${t("wipe_btn")}</button></p>
      ${local() ? "" : `<p class="mut small">${t("close_acct_text")}</p><p><button class="ghost" id="closeAcct">${t("close_acct_btn")}</button></p>`}</details>`;
}

// Items | Team: two views of one inventory, so the team adds no new tab (HSH-69).
const invTabs = () => `<div class="seg" role="tablist" aria-label="${esc(t("inv_title"))}">${["items", "team", "reno"].map(v =>
  `<button role="tab" data-inv="${v}" aria-selected="${invView === v}" class="${invView === v ? "on" : ""}">${t("inv_tab_" + v)}${v === "team" && S.team.length ? ` <span class="mut">${S.team.length}</span>` : ""}${v === "reno" && S.reno.length ? ` <span class="mut">${S.reno.length}</span>` : ""}</button>`).join("")}</div>`;
function viewTeam() {
  const sl = slots(S.team), key = x => x.a ? x.a.id : "role:" + x.role;
  const cur = sl.find(x => key(x) === teamSel) || (teamSel ? null : sl.find(x => x.a)) || null;
  const slot = x => { const on = cur && key(x) === key(cur);
    return `<button class="slot mate ${x.a ? "" : "open"} ${on ? "on" : ""}" data-tsel="${esc(key(x))}" aria-pressed="${!!on}" aria-controls="tfiche">
      <span class="ic">${character(x.role)}</span><span class="nm">${x.a ? esc(x.a.name) : "+ " + t("inv_add")}</span><span class="lf">${t("role_" + x.role)}</span></button>`; };
  let fiche = `<p class="mut">${t("team_pick")}</p>`;
  if (cur?.a && !teamEdit) {
    const a = cur.a;
    fiche = `<div class="c fiche" id="tfiche" aria-live="polite"><div class="fh"><span class="ic big">${character(a.role, 52)}</span><div><b>${esc(a.name)}</b><div class="mut">${t("role_" + a.role)}</div></div></div>
      <p class="about">${t("about_" + a.role)}</p>
      <dl class="facts"><dt>${t("team_phone")}</dt><dd>${a.phone ? `<a href="tel:${esc(a.phone.replace(/[^\d+]/g, ""))}">${esc(a.phone)}</a>` : "—"}</dd>
        <dt>${t("team_email")}</dt><dd>${a.email ? `<a href="mailto:${esc(a.email)}">${esc(a.email)}</a>` : "—"}</dd></dl>
      <button class="link" data-tedit="${esc(a.id)}">${t("edit")}</button><button class="link" data-tdel="${esc(a.id)}">${t("del")}</button></div>`;
  } else if (cur) {
    const a = cur.a || {};
    fiche = `<div class="c fiche" id="tfiche"><div class="fh"><span class="ic big">${character(cur.role, 52)}</span><div><b>${t("role_" + cur.role)}</b></div></div>
      <p class="about">${t("about_" + cur.role)}</p><p class="mut small">${t("team_hint")}</p>
      <div class="fm"><label>${t("team_name")}<input id="t_name" maxlength="100" autocomplete="off" value="${esc(a.name ?? "")}"></label>
        <label>${t("team_phone")} <span class="mut">${t("optional")}</span><input id="t_phone" type="tel" maxlength="40" autocomplete="off" value="${esc(a.phone ?? "")}"></label>
        <label>${t("team_email")} <span class="mut">${t("optional")}</span><input id="t_email" type="email" maxlength="200" autocomplete="off" value="${esc(a.email ?? "")}"></label></div>
      <p><button class="p" id="saveTeam" data-role="${cur.role}" ${a.id ? `data-id="${esc(a.id)}"` : ""}>${t("save")}</button>${a.id ? ` <button class="ghost" id="cancelTeam">${t("cancel")}</button>` : ""}</p></div>`;
  }
  return `<h2>🎒 ${t("inv_title")}</h2>${invTabs()}<p class="mut">${t("team_sub")}</p>
    ${teamOff ? `<div class="c w">${t("team_off")}</div>` : ""}
    <div class="inv team">${sl.map(slot).join("")}</div>${fiche}`;
}
// Renovation log (HSH-42): what was done, when, by whom, for how much. Newest first.
const money = n => Number(n).toLocaleString(loc(), { style: "currency", currency: "CAD", maximumFractionDigits: Number(n) % 1 ? 2 : 0 });
function viewReno() {
  const e = renoEdit ? S.reno.find(r => r.id === renoEdit) : null, r = e || {};
  const total = S.reno.reduce((a, x) => a + (Number(x.cost) || 0), 0);
  const card = x => `<div class="c reno" id="reno-${esc(x.id)}"><div class="rh"><span class="ic" aria-hidden="true">🔨</span><div><b>${esc(x.title)}</b>
      <div class="mut">${[x.done_on && fmt(x.done_on), x.who && esc(x.who)].filter(Boolean).join(" · ")}</div></div>${x.cost != null && x.cost !== "" ? `<span class="chip">${money(x.cost)}</span>` : ""}</div>
      ${x.note ? `<p class="small">${esc(x.note)}</p>` : ""}
      <button class="link" data-redit="${esc(x.id)}">${t("edit")}</button><button class="link" data-rdel="${esc(x.id)}">${t("del")}</button></div>`;
  return `<h2>🎒 ${t("inv_title")}</h2>${invTabs()}<p class="mut">${t("reno_sub")}</p>
    ${renoOff ? `<div class="c w">${t("reno_off")}</div>` : ""}
    ${S.reno.length ? `${total ? `<p class="small mut">${t("reno_total", money(total), S.reno.length)}</p>` : ""}${S.reno.map(card).join("")}` : `<p class="mut">${t("reno_none")}</p>`}
    ${renoOff ? "" : `<fieldset id="renoForm"><legend>${e ? t("edit") : t("reno_add")}</legend><div class="fm">
      <label>${t("reno_what")}<input id="r_title" maxlength="120" autocomplete="off" placeholder="${esc(t("reno_what_ph"))}" value="${esc(r.title ?? "")}"></label>
      <label>${t("reno_when")}<input id="r_done_on" type="date" value="${esc(r.done_on ?? "")}"></label>
      <div class="row2"><label>${t("reno_who")}<input id="r_who" maxlength="100" autocomplete="off" placeholder="${esc(t("optional_ph"))}" value="${esc(r.who ?? "")}"></label>
      <label>${t("reno_cost")}<input id="r_cost" type="number" inputmode="decimal" min="0" step="0.01" placeholder="${esc(t("optional_ph"))}" value="${esc(r.cost ?? "")}"></label></div>
      <label>${t("reno_note")}<textarea id="r_note" maxlength="1000" rows="2" placeholder="${esc(t("optional_ph"))}">${esc(r.note ?? "")}</textarea></label></div>
      <p><button class="p" id="saveReno" ${e ? `data-id="${esc(e.id)}"` : ""}>${t("save")}</button>${e ? ` <button class="ghost" id="cancelReno">${t("cancel")}</button>` : ""}
      <span class="ok" role="status">${esc(flash)}</span></p></fieldset>`}`;
}
function viewAppl() {
  if (invView === "team") return viewTeam();
  if (invView === "reno") return viewReno();
  const e = editing ? S.appl.find(a => a.id === editing) : null, a = e || {};
  const today = day0(), cov = x => coverage(x, legalWarranty(x), today);
  const sel = S.appl.find(x => x.id === selAppl) || (S.appl.length ? pickDefault(S.appl, cov) : null);
  const label = c => c.state === "unknown" ? t("inv_unknown") : c.state === "ended" ? t("inv_ended") : leftText(t, c.left);
  const slot = x => {
    const c = cov(x), on = sel && x.id === sel.id;
    return `<button class="slot ${c.state} ${on ? "on" : ""}" data-sel="${esc(x.id)}" aria-pressed="${on}" aria-controls="fiche" aria-label="${esc(applName(x))}, ${esc(label(c))}">
      <span class="ic">${icon(x.kind)}</span><span class="nm">${esc(applName(x))}</span>
      <span class="bar" aria-hidden="true"><i style="width:${c.state === "ok" || c.state === "soon" ? c.pct : 0}%"></i></span><span class="lf">${esc(label(c))}</span></button>`;
  };
  const fiche = x => {
    const lw = legalWarranty(x), k = APPLIANCE_KINDS.find(k => k.id === x.kind), c = cov(x);
    return `<div class="c fiche" id="fiche" aria-live="polite"><div class="fh"><span class="ic big">${icon(x.kind, 44)}</span><div>
        <b>${esc(applName(x))}</b>${x.name && k ? `<div class="mut">${esc(k[lang])}</div>` : ""}
        <span class="chip ${c.state === "soon" ? "w" : ""}">${c.state === "ok" || c.state === "soon" ? t("inv_covered_until", fmt(c.end)) : esc(label(c))}</span></div></div>
      <dl class="facts">
        <dt>${t("bought")}</dt><dd>${x.bought ? fmt(x.bought) : "—"}</dd>
        <dt>${t("warranty_end")}</dt><dd>${x.warranty_end ? fmt(x.warranty_end) : "—"}</dd>
      </dl>
      ${lw ? `<div class="ok">${t("legal_warranty", fmt(lw.until), lw.years)}</div><div class="src">${sourceLine(["appliance-warranty"])}</div>` : ""}
      ${x.note ? `<div class="mut">📝 ${esc(x.note)}</div>` : ""}
      <button class="link" data-edit="${esc(x.id)}">${t("edit")}</button><button class="link" data-del="${esc(x.id)}">${t("del")}</button></div>`;
  };
  const n = S.appl.length, nSoon = S.appl.filter(x => cov(x).state === "soon").length, nOk = S.appl.filter(x => ["ok", "soon"].includes(cov(x).state)).length;
  const ghosts = Math.max(0, (3 - ((n + 1) % 3)) % 3);
  return `<h2>🎒 ${t("inv_title")}</h2>${invTabs()}<p class="mut">${t("appl_sub")}</p>
    ${n ? `<p class="invstats"><span>${t("inv_items", n)}</span><span>🛡️ ${t("inv_covered", nOk)}</span>${nSoon ? `<span class="w">✨ ${t("inv_soon", nSoon)}</span>` : ""}</p>` : ""}
    <div class="inv">${S.appl.map(slot).join("")}<button class="slot add" id="addSlot" type="button" aria-label="${esc(t("appl_add"))}"><span class="ic">+</span><span class="nm">${t("inv_add")}</span></button>${'<span class="slot ghost" aria-hidden="true"></span>'.repeat(ghosts)}</div>
    ${sel ? fiche(sel) : `<p class="mut">${t("appl_none")}</p>`}
    <fieldset id="applForm"><legend>${e ? t("edit") : t("appl_add")}</legend><div class="fm">
      <label>${t("kind")}<select id="a_kind">${APPLIANCE_KINDS.map(k => `<option value="${k.id}" ${k.id === a.kind ? "selected" : ""}>${esc(k[lang])}</option>`).join("")}</select></label>
      <label>${t("appl_name")}<input id="a_name" value="${esc(a.name ?? "")}"></label>
      <label>${t("bought")}<input id="a_bought" type="date" value="${esc(a.bought ?? "")}"></label>
      <label>${t("warranty_end")}<input id="a_warranty_end" type="date" value="${esc(a.warranty_end ?? "")}"></label>
      <label>${t("note")}<input id="a_note" value="${esc(a.note ?? "")}"></label>
    </div><p class="mut" style="font-size:14px">${t("legal_hint")}</p>
    <p><button class="p" id="saveAppl">${t("save")}</button> ${e ? `<button class="ghost" id="cancelAppl">${t("cancel")}</button>` : ""}</p></fieldset>`;
}

// A clean summary for paper or the phone's "Save as PDF" (HSH-70). No PDF library: the print styles do the work.
function printSummary() {
  const h = S.home || {}, row = (k, v) => v ? `<tr><th>${k}</th><td>${esc(v)}</td></tr>` : "";
  const city = CITIES.find(c => c.id === h.city)?.name;
  const sec = (title, body) => body ? `<h2>${title}</h2>${body}` : "";
  const homeT = [row(t("home_name"), h.name), row(t("city"), city), row(t("purchase"), h.purchase_date && fmt(h.purchase_date)),
    row(`${t("mortgage")} · ${t("lender")}`, h.mortgage_lender), row(`${t("mortgage")} · ${t("mortgage_renewal")}`, h.mortgage_renewal && fmt(h.mortgage_renewal)),
    row(`${t("insurance")} · ${t("insurer")}`, h.insurance_company), row(`${t("insurance")} · ${t("insurance_renewal")}`, h.insurance_renewal && fmt(h.insurance_renewal))].join("");
  const quest = h.stage === "buying" ? `<ul>${STEPS.map(s => `<li>${(h.journey || []).includes(s) ? "✓" : "○"} ${t("step_" + s)}</li>`).join("")}</ul>` : "";
  const dates = S.home ? buildCalendar().filter(e => e.n >= 0).map(e => `<tr><th>${esc(dateText(e))}</th><td>${e.icon} ${esc(e.title)}</td></tr>`).join("") : "";
  const appl = S.appl.map(a => { const lw = legalWarranty(a);
    return `<tr><th>${esc(applName(a))}</th><td>${[a.bought && `${t("bought")} : ${fmt(a.bought)}`, a.warranty_end && `${t("warranty_end")} : ${fmt(a.warranty_end)}`,
      lw && t("legal_warranty", fmt(lw.until), lw.years).replace(/<[^>]+>/g, ""), a.note].filter(Boolean).map(esc).join("<br>")}</td></tr>`; }).join("");
  const meet = S.meet.map(m => `<tr><th>${m.date ? fmt(m.date) : ""}</th><td>${esc(meetTitle(m))}${m.place ? `<br>📍 ${esc(m.place)}` : ""}${m.notes ? `<br>📝 ${esc(m.notes)}` : ""}</td></tr>`).join("");
  const pts = S.pts.map(p => `<li>${p.raised ? "✓" : "○"} ${esc(p.text)}${p.answer ? ` — ${esc(p.answer)}` : ""}</li>`).join("");
  const reno = S.reno.map(x => `<tr><th>${x.done_on ? fmt(x.done_on) : ""}</th><td>${esc(x.title)}${x.who ? ` · ${esc(x.who)}` : ""}${x.cost != null ? ` · ${money(x.cost)}` : ""}${x.note ? `<br>${esc(x.note)}` : ""}</td></tr>`).join("");
  const team = S.team.map(a => `<tr><th>${t("role_" + a.role)}</th><td>${esc(a.name)}${a.phone ? `<br>${esc(a.phone)}` : ""}${a.email ? `<br>${esc(a.email)}` : ""}</td></tr>`).join("");
  const el = document.createElement("section");
  el.id = "print";
  el.innerHTML = `<h1>🏡 ${esc(h.name || "Home Sweet Home")}</h1><p class="pm">${t("bk_printed", fmt(day0()))} · Home Sweet Home ${VERSION}</p>
    ${sec("🏡 " + t("home_title"), homeT && `<table>${homeT}</table>`)}
    ${sec("🗺️ " + t("q_title"), quest)}
    ${sec("📅 " + t("next12"), dates && `<table>${dates}</table>`)}
    ${sec("🎒 " + t("inv_tab_items"), appl && `<table>${appl}</table>`)}
    ${sec("🗳️ " + t("meet_title"), (meet && `<table>${meet}</table>`) + (pts && `<h3>✋ ${t("pts_title")}</h3><ul>${pts}</ul>`))}
    ${sec("🤝 " + t("inv_tab_team"), team && `<table>${team}</table>`)}
    ${sec("🔨 " + t("inv_tab_reno"), reno && `<table>${reno}</table>`)}
    <p class="pm">${t("footer")}</p>`;
  document.getElementById("print")?.remove();
  document.body.append(el);
  addEventListener("afterprint", () => el.remove(), { once: true });
  print();
}

// ---------- condo meetings (assemblées de copropriétaires) ----------
const openPoints = () => S.pts.filter(p => !p.raised);
const meetTitle = m => (m.kind === "special" ? t("meet_special") : t("meet_annual")) + (m.time ? ` · ${m.time}` : "");
const nextMeeting = () => S.meet.find(m => m.date && daysFrom(parse(m.date)) >= 0);
function viewMeet() {
  const m = editMeet ? S.meet.find(x => x.id === editMeet) || {} : {};
  const up = S.meet.filter(x => !x.date || daysFrom(parse(x.date)) >= 0), past = S.meet.filter(x => x.date && daysFrom(parse(x.date)) < 0).reverse();
  const meetCard = (x, isPast) => `<div class="c"><b>🗳️ ${esc(meetTitle(x))}</b>
    ${x.date ? `<div class="when">${fmt(x.date)} ${isPast ? "" : `<span class="chip ${daysFrom(parse(x.date)) <= 10 ? "w" : ""}">${whenText({ n: daysFrom(parse(x.date)) })}</span>`}</div>` : ""}
    ${x.place ? `<div>📍 ${esc(x.place)}</div>` : ""}
    ${x.notes ? `<div class="mut">📝 ${esc(x.notes)}</div>` : isPast ? `<div class="mut">${t("meet_after")}</div>` : ""}
    ${raisedAt(x.id)}
    ${!isPast && x.date ? `<button class="link" data-icsm="${esc(x.id)}" type="button">📅 ${t("ics_add")}</button>` : ""}
    <button class="link" data-medit="${esc(x.id)}">${isPast && !x.notes ? t("meet_add_notes") : t("edit")}</button><button class="link" data-mdel="${esc(x.id)}">${t("del")}</button></div>`;
  const open = openPoints();
  const used = new Set(S.pts.map(p => p.text));
  const ideas = t("meet_ideas").filter(i => !used.has(i));
  return `<h2>🗳️ ${t("meet_title")}</h2><p class="mut">${t("meet_sub")}</p>
    <h3>📅 ${t("meet_next")}</h3>
    ${up.length ? up.map(x => meetCard(x, false)).join("") : `<p class="mut">${t("meet_none")}</p>`}
    <h3>✋ ${t("pts_title")}</h3><p class="mut">${t("pts_sub")}</p>
    ${open.length ? `<div class="c pts">${open.map(p => `<div class="pt">
      <button class="tick" data-praise="${esc(p.id)}" aria-label="${esc(t("pts_raised"))}"></button>
      <div class="bd">${esc(p.text)}</div><button class="link" data-pdel="${esc(p.id)}">${t("del")}</button></div>`).join("")}</div>` : `<p class="mut">${t("pts_none")}</p>`}
    <form id="ptForm" class="row2"><input id="p_text" maxlength="300" placeholder="${esc(t("pts_ph"))}" aria-label="${esc(t("pts_add"))}"><button class="p" type="submit">${t("pts_add")}</button></form>
    ${ideas.length ? `<details class="install ideas" ${ideasOpen ? "open" : ""}><summary>💡 ${t("pts_ideas")}</summary><p class="mut">${t("pts_ideas_sub")}</p>
      ${ideas.map(i => `<div class="pt"><div class="bd">${esc(i)}</div><button class="link" data-idea="${esc(i)}">+ ${t("pts_add")}</button></div>`).join("")}</details>` : ""}
    <fieldset><legend>${editMeet ? t("edit") : t("meet_add")}</legend><div class="fm">
      <label>${t("meet_kind")}<select id="m_kind"><option value="annual" ${m.kind !== "special" ? "selected" : ""}>${t("meet_annual")}</option><option value="special" ${m.kind === "special" ? "selected" : ""}>${t("meet_special")}</option></select></label>
      <label>${t("meet_date")}<input id="m_date" type="date" value="${esc(m.date ?? "")}"></label>
      <label>${t("meet_time")}<input id="m_time" type="time" value="${esc(m.time ?? "")}"></label>
      <label>${t("meet_place")}<input id="m_place" maxlength="200" value="${esc(m.place ?? "")}"></label>
      <label>${t("meet_notes")}<textarea id="m_notes" rows="3" maxlength="2000">${esc(m.notes ?? "")}</textarea></label>
    </div><p><button class="p" id="saveMeet">${t("save")}</button> ${editMeet ? `<button class="ghost" id="cancelMeet">${t("cancel")}</button>` : ""}</p></fieldset>
    ${past.length ? `<h3>🗂️ ${t("meet_past")}</h3>${past.map(x => meetCard(x, true)).join("")}` : ""}
    ${S.pts.some(p => p.raised && !p.meeting_id) ? `<h3>✅ ${t("pts_done")}</h3>${raisedAt(null)}` : ""}
    <div class="c">${t("meet_gtk")}<div class="src">${sourceLine(["condo-rules", "condolegal", "law-legisquebec"])}</div></div>`;
}
function raisedAt(meetingId) {
  const done = S.pts.filter(p => p.raised && (p.meeting_id ?? null) === meetingId);
  if (!done.length) return "";
  return `<div class="pts">${done.map(p => `<div class="pt done">
    <button class="tick on" data-punraise="${esc(p.id)}" aria-label="${esc(t("pts_reopen"))}"></button>
    <div class="bd"><s>${esc(p.text)}</s><input class="ans" data-pans="${esc(p.id)}" maxlength="500" value="${esc(p.answer ?? "")}" placeholder="${esc(t("pts_answer"))}" aria-label="${esc(t("pts_answer"))}"></div></div>`).join("")}</div>`;
}

function viewSrc() {
  const block = cat => S.sources.filter(s => s.category === cat).map(s => `<div class="c"><b>${esc(L(s, "topic"))}</b>
    <div class="src" style="border:0;margin:0"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.owner)}, ${q(s.title)} ↗</a>
    <div class="ck">${s.page_updated ? t("page_updated", fmt(s.page_updated)) : t("no_page_date")} · ${t("checked_on", fmt(s.last_checked))}${s.lang ? ` · ${esc(s.lang)}` : ""}</div>
    ${s.official ? "" : `<div class="old">${t("home_tip")}</div>`}</div></div>`).join("");
  const gtk = [["gtk_condo", "condo-rules"], ["gtk_warranty", "appliance-warranty"], ["gtk_rates", "boc-dates"]].map(([k, s]) =>
    `<div class="c">${t(k)}<div class="src">${sourceLine([s])}</div></div>`).join("");
  return `<h2>📚 ${t("src_title")}</h2><p class="mut">${t("src_sub")}</p>
    <details class="c lex" id="lex"><summary><span>📖 ${t("lex_title")}</span><span class="mut">${t("lex_sub")}</span></summary>
      ${[["lex_game", "lex_g"], ["lex_condo", "lex_c"]].map(([h, k]) => `<h4>${t(h)}</h4><dl>${t(k).map(([w, d]) => `<dt>${esc(w)}</dt><dd>${esc(d)}</dd>`).join("")}</dl>`).join("")}</details>
    <h3>💡 ${t("good_to_know")}</h3>${gtk}
    <h3>${t("src_home")}</h3>${block("home")}<h3>${t("src_law")}</h3>${block("law")}`;
}

const GOOGLE_G = `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 2.9-2.2 5.4-4.7 7.1l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.5z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>`;
// Shown to people who aren't signed in: one button, no form, no password.
function signInCard() {
  if (!HAS_BACKEND || user) return "";
  return `<div class="c signin"><b>💾 ${t("signin_card_title")}</b><p class="mut">${t("signin_card_text")}</p>
    <button class="gbtn" id="google" type="button">${GOOGLE_G}<span>${t("google_btn")}</span></button>
    ${CONFIG.EMAIL_LINK ? `<div class="or"><span>${t("or")}</span></div>
    <form class="mailrow" id="mailForm" novalidate><input id="mailIn" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="${t("email_ph")}" aria-label="${t("email_ph")}" required>
      <button class="ghost" type="submit" id="mailGo">${t("email_btn")}</button></form>` : ""}
    <p class="gmsg mut small" role="status"></p>
    <p class="small mut">${t("signin_card_privacy")} <a href="privacy.html">${t("privacy_link")}</a></p></div>`;
}

// ---------- drawing the page ----------
const TABS = [["cal", "📅", "tab_cal"], ["home", "🏡", "tab_home"], ["meet", "🗳️", "tab_meet"], ["appl", "🎒", "tab_appl"], ["src", "📚", "tab_src"]];
function chrome() {
  document.documentElement.lang = lang;
  $("#tagline").textContent = t("tagline");
  $("#lang").textContent = lang === "fr" ? "EN" : "FR";
  // HSH-76: trial mode only, once a few things are entered: one quiet "keep a copy?" line, until used or closed.
  const entries = S.appl.length + S.meet.length + S.pts.length + S.team.length + S.reno.length + (S.home && (S.home.name || S.home.city || S.home.purchase_date || S.home.mortgage_renewal || S.home.insurance_renewal) ? 1 : 0);
  const nudge = local() && entries >= 3 && !mem.get("bkNudge", false);
  $("#foot").innerHTML = `${nudge ? `<p class="nudge">💾 ${t("bk_nudge")} <button class="link" id="nudgeGo" type="button">${t("bk_nudge_go")}</button><button class="link nx" id="nudgeX" type="button" aria-label="${esc(t("close"))}">✕</button></p>` : ""}${local() ? `<p class="trialine">${t(HAS_BACKEND ? "trial_short" : "demo")}${HAS_BACKEND ? ` <button class="link" data-go="home">${t("trial_save")}</button>` : ""}</p>` : ""}
    ${user ? `<div>${esc(t("signed_in_as", user.email))} · <button class="link" id="signout">${t("signout")}</button></div>` : ""}
    <details class="install tipd keep" id="tipD" ${tipOpen ? "open" : ""}><summary>🫙 ${t("tip_title")}</summary>${tipBlock(t, lang)}</details>
    ${installBlock()}
    <p><a class="fb" href="${feedbackUrl()}" target="_blank" rel="noopener">${t("feedback")} ↗</a></p>
    <p class="alphanote">${t("alpha_note")}</p>
    <p>${t("footer")}</p><p><a href="privacy.html">${t("privacy_link")}</a> · <a href="terms.html">${t("terms_link")}</a></p><p class="ver">Home Sweet Home ${VERSION}</p><p>${t("copyright")}</p>`;
  const td = $("#tipD"); td.ontoggle = () => { tipOpen = td.open; };
  const idt = $("#installD"); if (idt) idt.ontoggle = () => { installOpen = idt.open; };
  const bd = $("#bkD"); if (bd) bd.ontoggle = () => { bkOpen = bd.open; };
}
// Tester reports go to the Jotform "Home Sweet Home — rapports / reports" form.
// Only the app version, language, screen size and browser are filled in: no personal data.
const FEEDBACK_FORM = "https://form.jotform.com/263444800514048";
function feedbackUrl() {
  const device = `${navigator.userAgent} · ${screen.width}x${screen.height} · ${lang}`.slice(0, 250);
  return `${FEEDBACK_FORM}?version=${encodeURIComponent(VERSION)}&device=${encodeURIComponent(device)}`;
}
// "Add to your home screen": the steps for this phone come first; hidden once installed.
// Android/Chrome: one "Install" tap when the browser offers it (beforeinstallprompt); the steps stay as a fallback.
let installEvt = null, installOpen = false;
const reFoot = () => { try { chrome(); } catch {} };
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; reFoot(); });
addEventListener("appinstalled", () => { installEvt = null; reFoot(); });
const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function installBlock() {
  if (installed()) return "";
  const ua = navigator.userAgent, android = /Android/i.test(ua);
  const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();
  const part = k => `<h4>${t("install_" + k)}</h4><ol>${t("install_" + k + "_steps").map(x => `<li>${esc(x)}</li>`).join("")}</ol>`;
  const parts = android ? [part("android"), part("ios")] : [part("ios"), part("android")];
  const oneTap = installEvt ? `<button class="p" id="installGo" type="button">${t("install_go")}</button><p class="mut">${t("install_or")}</p>` : "";
  return `<details class="install" id="installD" ${installOpen ? "open" : ""}><summary>${t("install_title")}</summary><p>${t("install_intro")}</p>${oneTap}${parts.join("")}
    ${framed ? `<p class="mut">${t("install_framed")}</p>` : ""}</details>`;
}
function draw() {
  chrome();
  $("#nav").innerHTML = TABS.map(([id, ic, k]) => `<button class="${id === tab ? "on" : ""}" data-go="${id}"><span class="i">${ic}</span>${t(k)}</button>`).join("");
  $("#v").innerHTML = tab === "home" ? viewHome() : tab === "appl" ? viewAppl() : tab === "meet" ? viewMeet() : tab === "src" ? viewSrc() : viewCal();
  afterJourney();
}

// ---------- taps and clicks ----------
document.addEventListener("click", async ev => {
  const el = ev.target.closest("button");
  if (!el) return;
  if (el.id !== "closeAcct") flash = ""; // a message stays until the next tap
  if (el.closest("#tip") || el.id === "thanksX") { if (await tipClick(el, t, chrome)) chrome(); return; }
  if (el.id === "lang") { lang = lang === "fr" ? "en" : "fr"; mem.set("lang", lang); draw(); return; }
  if (el.dataset.go) { tab = el.dataset.go; editing = null; editMeet = null; ideasOpen = false; draw(); scrollTo(0, 0); return; }
  if (el.id === "google") { await signInWithGoogle(el); return; }
  // buying quest (HSH-61)
  if (el.dataset.stage) { await guard(async () => { S.home = await store.saveHome({ ...(S.home || { first_home: true }), stage: el.dataset.stage }); if (el.dataset.tab) tab = el.dataset.tab; draw(); scrollTo(0, 0); }); return; }
  if (el.dataset.step) {
    const j = new Set(S.home?.journey || []), s = el.dataset.step;
    const adding = !j.has(s), fromCard = el.id === "nextStep";
    adding ? j.add(s) : j.delete(s);
    await guard(async () => {
      S.home = await store.saveHome({ ...S.home, journey: STEPS.filter(x => j.has(x)) }); draw();
      (fromCard ? $("#nextStep") || $("#toBoss") : $(`.tick[data-step="${s}"]`))?.focus({ preventScroll: fromCard });
      if (adding) { celebrate(t, s); setTimeout(() => askVote("quest/" + s, t, feedbackUrl()), 2600); } // one quiet 👍 👎, once per version
    });
    return;
  }
  if (el.id === "peek" || el.id === "peekMap") { openPeek(t); return; }
  if (el.id === "mortGuide") { openMortgageGuide(t, sourceLine); return; }
  if (el.id === "toBoss") { $("#bossCard").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" }); $("#gotKeys").focus({ preventScroll: true }); return; }
  if (el.id === "gotKeys") {
    const date = $("#keysDate").value || S.home?.purchase_date || null;
    await guard(async () => { S.home = await store.saveHome({ ...S.home, stage: "owner", purchase_date: date, journey: STEPS }); playUnlock(t, () => { draw(); scrollTo(0, 0); }); });
    return;
  }
  if (el.id === "signout") { await sb.auth.signOut(); return; }
  if (el.id === "saveHome") {
    const v = id => $("#h_" + id).value.trim() || null;
    const h = { ...(S.home || {}), name: v("name"), city: v("city"), purchase_date: v("purchase_date"), first_home: $("#h_first_home").checked,
      mortgage_lender: v("mortgage_lender"), mortgage_renewal: v("mortgage_renewal"), insurance_company: v("insurance_company"), insurance_renewal: v("insurance_renewal") };
    await guard(async () => { S.home = await store.saveHome(h); draw(); $("#msg").textContent = t("saved"); setTimeout(() => askVote("home", t, feedbackUrl()), 1200); });
    return;
  }
  // add to calendar (HSH-71)
  if (el.dataset.ics) { const e = buildCalendar().find(x => icsKey(x) === el.dataset.ics); if (e) { downloadIcs([icsOf(e)], icsName(e.title)); el.textContent = "✓ " + t("ics_done"); } return; }
  if (el.id === "icsAll") { downloadIcs(buildCalendar().filter(e => e.n >= 0).map(icsOf), "home-sweet-home.ics"); el.textContent = "✓ " + t("ics_done"); return; }
  if (el.dataset.icsm) {
    const m = S.meet.find(x => x.id === el.dataset.icsm);
    if (m) { downloadIcs([{ title: meetTitle(m).replace(/ · .*$/, ""), date: parse(m.date), time: m.time, minutes: 120, location: m.place, description: m.notes || t("meet_sub") }], icsName(t("meet_annual"))); el.textContent = "✓ " + t("ics_done"); }
    return;
  }
  if (el.id === "qCal") { const r = $("#qcalRow"); r.hidden = !r.hidden; if (!r.hidden) $("#qc_date").focus(); return; }
  if (el.id === "qcGo") {
    const date = $("#qc_date").value, time = $("#qc_time").value, s = el.dataset.qstep;
    if (!date) { $("#qc_date").focus(); return; }
    const pro = S.team.find(a => a.role === MEET_AT[s]);
    downloadIcs([{ title: t("encounter") + t("step_" + s) + (pro ? ` · ${pro.name}` : ""), date: parse(date), time, minutes: s === "notary" ? 120 : 90,
      description: [pro?.phone, pro?.email, "— Home Sweet Home"].filter(Boolean).join("\n") }], icsName(t("step_" + s)));
    el.textContent = "✓ " + t("ics_done");
    return;
  }
  // back up / restore / print (HSH-70), and its one-time nudge (HSH-76)
  if (el.id === "installGo" && installEvt) { const e = installEvt; installEvt = null; e.prompt(); await e.userChoice.catch(() => null); chrome(); return; }
  if (el.id === "focusGo") { const e = buildCalendar().find(x => x.n <= x.lead); if (e) openFocus({ t, esc, back: "#focusGo", item: { icon: e.icon, title: e.title, when: `${dateText(e)} · ${whenText(e)}`, why: e.nudge, list: e.list } }); return; }
  if (el.id === "nudgeX") { mem.set("bkNudge", true); chrome(); return; }
  if (el.id === "nudgeGo") { mem.set("bkNudge", true); tab = "home"; bkOpen = true; draw(); $("#bkD")?.scrollIntoView({ block: "center" }); $("#bkSave")?.focus({ preventScroll: true }); return; }
  if (el.id === "bkSave") { mem.set("bkNudge", true); }
  if (el.id === "bkSave") { download(makeBackup(S, VERSION), `home-sweet-home-${iso(day0())}.json`); flash = t("bk_saved"); bkOpen = true; draw(); return; }
  if (el.id === "bkPrint") { printSummary(); return; }
  if (el.id === "bkLoad") { $("#bkFile").click(); return; }
  if (el.id === "bkCancel") { pending = null; draw(); return; }
  if (el.id === "bkGo") {
    const d = pending; pending = null;
    await guard(async () => {
      await store.wipe(); S.home = null; S.appl = []; S.meet = []; S.pts = []; S.team = []; S.reno = [];
      if (d.home) mem.set("home", d.home);
      for (const [k, v] of [["appl", d.appl], ["meet", d.meet], ["pts", d.pts], ["team", d.team], ["reno", d.reno]]) mem.set(k, v);
      if (user) await moveLocalData(); // signed in: the copy goes into the account (and leaves the phone)
      flash = t("bk_done"); bkOpen = false; await start();
    });
    return;
  }
  // team (HSH-69)
  if (el.dataset.inv) { invView = el.dataset.inv; teamEdit = false; draw(); return; }
  if (el.dataset.teamRole) { tab = "appl"; invView = "team"; teamSel = "role:" + el.dataset.teamRole; teamEdit = false; draw(); scrollTo(0, 0); $("#t_name")?.focus(); return; }
  if (el.dataset.tsel) {
    teamSel = el.dataset.tsel; teamEdit = false; draw(); $(`[data-tsel="${el.dataset.tsel}"]`)?.focus({ preventScroll: true });
    const f = $("#tfiche"), r = f?.getBoundingClientRect(), navTop = $("#nav")?.getBoundingClientRect().top ?? innerHeight;
    if (r && r.top > navTop - 80) f.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
    if (teamSel.startsWith("role:")) $("#t_name")?.focus({ preventScroll: true });
    return;
  }
  if (el.dataset.tedit) { teamSel = el.dataset.tedit; teamEdit = true; draw(); $("#t_name")?.focus(); return; }
  if (el.id === "cancelTeam") { teamEdit = false; draw(); return; }
  if (el.id === "saveTeam") {
    const v = id => $("#t_" + id).value.trim() || null;
    if (!v("name")) { $("#t_name").focus(); return; }
    const a = { role: el.dataset.role, name: v("name"), phone: v("phone"), email: v("email") };
    if (el.dataset.id) a.id = el.dataset.id;
    await guard(async () => {
      const before = new Set(S.team.map(x => x.id));
      await store.saveMate(a); S.team = await store.team(); teamEdit = false;
      teamSel = a.id || S.team.find(x => !before.has(x.id))?.id || null; draw();
    });
    return;
  }
  if (el.dataset.tdel) {
    if (!el.dataset.armed) { el.dataset.armed = "1"; el.textContent = t("sure_delete"); el.classList.add("danger"); return; }
    await guard(async () => { await store.deleteMate(el.dataset.tdel); S.team = await store.team(); teamSel = null; draw(); });
    return;
  }
  // renovation log (HSH-42)
  if (el.dataset.redit) { renoEdit = el.dataset.redit; draw(); $("#renoForm")?.scrollIntoView({ block: "center" }); $("#r_title")?.focus({ preventScroll: true }); return; }
  if (el.id === "cancelReno") { renoEdit = null; draw(); return; }
  if (el.id === "saveReno") {
    const v = id => $("#r_" + id).value.trim() || null;
    if (!v("title")) { $("#r_title").focus(); return; }
    const c = v("cost"), cost = c == null ? null : Math.round(Math.max(0, Number(c.replace(",", "."))) * 100) / 100;
    const r = { title: v("title"), done_on: v("done_on"), who: v("who"), cost: Number.isFinite(cost) ? cost : null, note: v("note") };
    if (el.dataset.id) r.id = el.dataset.id;
    await guard(async () => { await store.saveReno(r); S.reno = await store.renos(); renoEdit = null; flash = t("saved"); draw(); flash = ""; });
    return;
  }
  if (el.dataset.rdel) {
    if (!el.dataset.armed) { el.dataset.armed = "1"; el.textContent = t("sure_delete"); el.classList.add("danger"); return; }
    await guard(async () => { await store.deleteReno(el.dataset.rdel); S.reno = await store.renos(); renoEdit = null; draw(); });
    return;
  }
  if (el.id === "saveAppl") {
    const v = id => $("#a_" + id).value.trim() || null;
    const a = { kind: v("kind"), name: v("name"), bought: v("bought"), warranty_end: v("warranty_end"), note: v("note") };
    if (editing) a.id = editing;
    await guard(async () => {
      const before = new Set(S.appl.map(x => x.id));
      await store.saveAppliance(a); editing = null; S.appl = await store.appliances();
      selAppl = a.id || S.appl.find(x => !before.has(x.id))?.id || null; draw();
    });
    return;
  }
  if (el.id === "cancelAppl") { editing = null; draw(); return; }
  if (el.dataset.sel) { // pick an item: its card glides into view if it's below the screen
    selAppl = el.dataset.sel; draw(); $(`[data-sel="${el.dataset.sel}"]`)?.focus({ preventScroll: true });
    const f = $("#fiche"), r = f?.getBoundingClientRect(), navTop = $("#nav")?.getBoundingClientRect().top ?? innerHeight;
    if (r && r.top > navTop - 80) f.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
    return;
  }
  if (el.id === "addSlot") { editing = null; draw(); $("#applForm").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" }); $("#a_kind").focus({ preventScroll: true }); return; }
  if (el.dataset.edit) { editing = el.dataset.edit; draw(); $("#a_kind").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  if (el.dataset.del) { // tap once: "Sure?" — tap again: delete (no pop-ups, they're blocked in some apps)
    if (!el.dataset.armed) { el.dataset.armed = "1"; el.textContent = t("sure_delete"); el.classList.add("danger"); return; }
    await guard(async () => { await store.deleteAppliance(el.dataset.del); S.appl = await store.appliances(); draw(); });
    return;
  }
  // condo meetings
  const reload = async () => { [S.meet, S.pts] = await Promise.all([store.meetings(), store.points()]); draw(); };
  if (el.id === "saveMeet") {
    const v = id => $("#m_" + id).value.trim() || null;
    if (!v("date")) { $("#m_date").focus(); $("#m_date").insertAdjacentHTML("afterend", `<span class="old">${t("need_first")}</span>`); return; }
    const m = { kind: v("kind"), date: v("date"), time: v("time"), place: v("place"), notes: v("notes") };
    if (editMeet) m.id = editMeet;
    await guard(async () => { await store.saveMeeting(m); editMeet = null; await reload(); });
    return;
  }
  if (el.id === "cancelMeet") { editMeet = null; draw(); return; }
  if (el.dataset.medit) { editMeet = el.dataset.medit; draw(); $("#m_kind").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  if (el.dataset.idea) { ideasOpen = true; await guard(async () => { await store.savePoint({ text: el.dataset.idea, raised: false }); await reload(); }); return; }
  if (el.dataset.praise) { // ticked = raised at the next (or most recent) meeting; unticked points carry forward
    const m = nextMeeting() || S.meet.filter(x => x.date && daysFrom(parse(x.date)) < 0).at(-1);
    await guard(async () => { await store.savePoint({ id: el.dataset.praise, raised: true, meeting_id: m?.id ?? null }); await reload(); });
    return;
  }
  if (el.dataset.punraise) { await guard(async () => { await store.savePoint({ id: el.dataset.punraise, raised: false, meeting_id: null }); await reload(); }); return; }
  if (el.id === "closeAcct") { // HSH-21: tap once, "Sure?"; tap again: data, then the account itself
    if (!el.dataset.armed) { el.dataset.armed = "1"; el.textContent = t("close_acct_sure"); el.classList.add("danger"); return; }
    await guard(async () => {
      await store.wipe();
      const { error } = await sb.rpc("delete_my_account");
      S.home = null; S.appl = []; S.meet = []; S.pts = []; S.team = []; S.reno = [];
      if (error) { flash = t("close_acct_later"); draw(); return; }
      flash = t("close_acct_done"); await sb.auth.signOut(); // signing out redraws the app in trial mode
      if (user) { user = null; await start(); }
    });
    return;
  }
  if (el.dataset.mdel || el.dataset.pdel || el.id === "wipe") { // tap once: "Sure?" — tap again: delete
    if (!el.dataset.armed) { el.dataset.armed = "1"; el.textContent = t(el.id === "wipe" ? "wipe_sure" : "sure_delete"); el.classList.add("danger"); return; }
    if (el.id === "wipe") {
      await guard(async () => { await store.wipe(); S.home = null; S.appl = []; S.meet = []; S.pts = []; S.team = []; S.reno = []; draw(); $("#msg").textContent = t("wipe_done"); });
      return;
    }
    await guard(async () => {
      if (el.dataset.mdel) { // its points go back to the open list
        for (const p of S.pts.filter(p => p.meeting_id === el.dataset.mdel)) await store.savePoint({ id: p.id, meeting_id: null, raised: false });
        await store.deleteMeeting(el.dataset.mdel);
      } else await store.deletePoint(el.dataset.pdel);
      await reload();
    });
  }
});
// A backup file was picked: check it, then ask before replacing anything (HSH-70).
document.addEventListener("change", async ev => {
  if (ev.target.id !== "bkFile" || !ev.target.files?.[0]) return;
  const d = readBackup(await ev.target.files[0].text().catch(() => ""));
  bkOpen = true;
  if (!d) { flash = t("bk_bad"); draw(); return; }
  pending = d; draw(); $("#bkGo")?.focus();
});
// An answer typed next to a raised point is saved when you leave the box.
document.addEventListener("change", async ev => {
  const id = ev.target.dataset?.pans;
  if (!id) return;
  await guard(async () => { await store.savePoint({ id, answer: ev.target.value.trim() || null }); S.pts = await store.points(); });
});
document.addEventListener("input", ev => { tipInput(ev.target, t, lang); });
watchThanks(t);
document.addEventListener("submit", async ev => {
  if (ev.target.id === "mailForm") { ev.preventDefault(); await signInWithEmail(ev.target); return; }
  if (ev.target.id === "ptForm") {
    ev.preventDefault();
    const text = $("#p_text").value.trim();
    if (!text) { $("#p_text").focus(); return; }
    await guard(async () => { await store.savePoint({ text, raised: false }); [S.meet, S.pts] = await Promise.all([store.meetings(), store.points()]); draw(); $("#p_text").focus(); });
    return;
  }
});
async function guard(fn) {
  try { await fn(); } catch (e) {
    console.error(e); report(e);
    $("#v").insertAdjacentHTML("afterbegin", `<div class="c w">${t("load_error")}</div>`); scrollTo(0, 0);
  }
}

// ---------- start ----------
async function start() {
  try {
    const load = async () => { [S.sources, S.yearly, S.home, S.appl, S.meet, S.pts, S.team, S.reno] = await Promise.all([store.sources(), store.yearly(), store.home(), store.appliances(), store.meetings(), store.points(), store.team(), store.renos()]); };
    await load();
    if (user && await moveLocalData()) await load();
  } catch (e) { console.error(e); report(e); $("#v").innerHTML = `<div class="c w">${t("load_error")}</div>`; chrome(); return; }
  draw();
  showTermsNotice(); // once, after a change to terms.html; nothing to accept
}
if (HAS_BACKEND) setupFeedback({ url: CONFIG.SUPABASE_URL, key: CONFIG.SUPABASE_ANON_KEY, version: VERSION }); // anonymous: see feedback.js
// Crash reports (HSH-73): only when switched on in config.js, and only through our relay.
if (CONFIG.CRASH_REPORTS && HAS_BACKEND) installCrash({ app: "hsh", version: VERSION, url: CONFIG.SUPABASE_URL + "/functions/v1/crash-report", key: CONFIG.SUPABASE_ANON_KEY, t,
  screen: () => tab + (S.home?.stage === "buying" ? "/quest" : "") + (tab === "appl" ? "/" + invView : "") });
initBackend().then(start).catch(e => { console.error(e); report(e); $("#v").innerHTML = `<div class="c w">${t("load_error")}</div>`; });
