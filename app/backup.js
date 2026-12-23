// Back up your data (HSH-70): one small file on your phone, and a way to read it back.
// Everything happens in the browser: nothing is sent anywhere.
import { STEPS } from "./journey.js";
import { ROLES } from "./team.js";

const APP = "home-sweet-home";
const str = (v, max) => typeof v === "string" && v.trim() ? v.slice(0, max) : null;
const day = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
const id = v => typeof v === "string" || typeof v === "number" ? String(v).slice(0, 64) : null;
const list = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object").slice(0, 500) : [];

// What goes in the file: your rows, without account ids.
export function makeBackup(S, version) {
  const strip = r => { if (!r) return r; const { user_id, ...rest } = r; return rest; };
  return { app: APP, format: 1, version, saved: new Date().toISOString(),
    home: strip(S.home), appl: S.appl.map(strip), meet: S.meet.map(strip), pts: S.pts.map(strip), team: S.team.map(strip), reno: (S.reno || []).map(strip) };
}

// Read a file back. Only the fields the app knows are kept, each checked; anything else is dropped.
export function readBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { return null; }
  if (!d || d.app !== APP || d.format !== 1) return null;
  const h = d.home && typeof d.home === "object" ? d.home : null;
  const home = h && {
    name: str(h.name, 100), city: str(h.city, 40), purchase_date: day(h.purchase_date), first_home: h.first_home !== false,
    mortgage_lender: str(h.mortgage_lender, 100), mortgage_renewal: day(h.mortgage_renewal),
    insurance_company: str(h.insurance_company, 100), insurance_renewal: day(h.insurance_renewal),
    stage: ["buying", "owner"].includes(h.stage) ? h.stage : null,
    journey: Array.isArray(h.journey) ? STEPS.filter(s => h.journey.includes(s)) : [],
  };
  const meet = list(d.meet).map(m => ({ id: id(m.id), kind: m.kind === "special" ? "special" : "annual", date: day(m.date),
    time: str(m.time, 20), place: str(m.place, 200), notes: str(m.notes, 2000) })).filter(m => m.id && m.date);
  const ids = new Set(meet.map(m => m.id));
  return {
    saved: typeof d.saved === "string" ? d.saved.slice(0, 10) : null,
    home,
    appl: list(d.appl).map(a => ({ id: id(a.id) || String(Math.random()).slice(2), kind: str(a.kind, 40), name: str(a.name, 100),
      bought: day(a.bought), warranty_end: day(a.warranty_end), note: str(a.note, 500) })),
    meet,
    pts: list(d.pts).map(p => ({ id: id(p.id) || String(Math.random()).slice(2), text: str(p.text, 300), raised: p.raised === true,
      answer: str(p.answer, 500), meeting_id: ids.has(id(p.meeting_id)) ? id(p.meeting_id) : null,
      created_at: typeof p.created_at === "string" ? p.created_at.slice(0, 40) : new Date().toISOString() })).filter(p => p.text),
    team: list(d.team).map(a => ({ id: id(a.id) || String(Math.random()).slice(2), role: a.role, name: str(a.name, 100),
      phone: str(a.phone, 40), email: str(a.email, 200), created_at: typeof a.created_at === "string" ? a.created_at.slice(0, 40) : new Date().toISOString() }))
      .filter(a => ROLES.includes(a.role) && a.name),
    reno: list(d.reno).map(r => { const c = Number(r.cost); return { id: id(r.id) || String(Math.random()).slice(2), title: str(r.title, 120), done_on: day(r.done_on),
      who: str(r.who, 100), cost: r.cost != null && Number.isFinite(c) && c >= 0 && c < 1e8 ? Math.round(c * 100) / 100 : null, note: str(r.note, 1000),
      created_at: typeof r.created_at === "string" ? r.created_at.slice(0, 40) : new Date().toISOString() }; }).filter(r => r.title),
  };
}

// Hand the file to the phone ("Download" / "Save to Files").
export function download(data, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
