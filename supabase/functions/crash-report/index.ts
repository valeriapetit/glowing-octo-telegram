// Crash-report relay (HSH-73), shared by Home Sweet Home and Trajet. No Jira key anywhere.
// The apps POST a scrubbed report here (same format as app/crash.js on the crash-log branch).
// This function only checks it and files it in the private crash_reports table (one row per bug per day,
// with a count). A nightly job reads that table and files or updates the Jira issue.
// Verify JWT is OFF: the apps send only their public key; the checks below do the guarding.

const ORIGINS = ["https://valeriapetit.github.io"];
const APPS = ["hsh", "trajet"];
const PER_IP_HOUR = 5, hits = new Map<string, number[]>(); // simple rate limit (per running copy)

const cors = (o: string) => ({ "access-control-allow-origin": o, "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type, apikey, authorization", vary: "origin" });

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  const ok = ORIGINS.includes(origin);
  if (req.method === "OPTIONS") return new Response(null, { status: ok ? 204 : 403, headers: ok ? cors(origin) : {} });
  if (req.method !== "POST" || !ok) return new Response("no", { status: 403 });
  const h = cors(origin);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "?";
  const now = Date.now(), recent = (hits.get(ip) || []).filter((t) => now - t < 3600e3);
  if (recent.length >= PER_IP_HOUR) return new Response("slow down", { status: 429, headers: h });
  hits.set(ip, [...recent, now]);

  const raw = await req.text();
  if (raw.length > 8000) return new Response("too big", { status: 413, headers: h });
  let r: Record<string, unknown>;
  try { r = JSON.parse(raw); } catch { return new Response("bad", { status: 400, headers: h }); }
  if (!APPS.includes(String(r.app)) || !/^[a-z0-9]{1,10}$/.test(String(r.sig))) return new Response("bad", { status: 400, headers: h });

  const clip = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").slice(0, n);
  // belt and braces: scrub emails and long digit runs again, in case an old app version skipped it
  const scrub = (s: string) => s.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]").replace(/(?<![:\d])\+?\d[\d\s().-]{5,}\d/g, "[n]");
  const crumbs = Array.isArray(r.crumbs) ? r.crumbs.slice(-8).map((c) => clip(c, 40)).join(" > ") : "";

  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/record_crash`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}` },
    body: JSON.stringify({ p_app: String(r.app), p_sig: String(r.sig), p_version: clip(r.version, 20), p_screen: clip(r.screen, 40),
      p_message: scrub(clip(r.message, 400)), p_stack: scrub(clip(r.stack, 1800)), p_device: clip(r.device, 120),
      p_lang: clip(r.lang, 5), p_crumbs: clip(crumbs, 400) }),
  });
  return new Response(res.ok ? "{}" : "not saved", { status: res.ok ? 200 : 502, headers: { ...h, "content-type": "application/json" } });
});
