// Crash-report relay (HSH-73), shared by Home Sweet Home and Trajet.
// The apps POST a scrubbed report here; this function holds the Jira key (as a Supabase secret)
// and files it in Jira. The Jira key is NEVER in the apps' pages.
//
// Secrets to set (Supabase → Edge Functions → Secrets): JIRA_SITE, JIRA_EMAIL, JIRA_TOKEN
// Deploy with "Verify JWT" OFF: the apps send only their public key; the checks below do the guarding.

const PROJECT: Record<string, string> = { hsh: "HSH", trajet: "KAN" };
const ORIGINS = ["https://valeriapetit.github.io"];
const FIELDS = ["app", "version", "screen", "message", "stack", "device", "lang", "at", "crumbs", "sig"];
const PER_IP_HOUR = 5, hits = new Map<string, number[]>(); // simple rate limit (per running copy)

const cors = (o: string) => ({ "access-control-allow-origin": o, "access-control-allow-methods": "POST",
  "access-control-allow-headers": "content-type, apikey, authorization", vary: "origin" });

Deno.serve(async req => {
  const origin = req.headers.get("origin") || "";
  const ok = ORIGINS.includes(origin);
  if (req.method === "OPTIONS") return new Response(null, { status: ok ? 204 : 403, headers: ok ? cors(origin) : {} });
  if (req.method !== "POST" || !ok) return new Response("no", { status: 403 });
  const h = cors(origin);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "?";
  const now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (recent.length >= PER_IP_HOUR) return new Response("slow down", { status: 429, headers: h });
  hits.set(ip, [...recent, now]);

  const raw = await req.text();
  if (raw.length > 8000) return new Response("too big", { status: 413, headers: h });
  let r: Record<string, unknown>;
  try { r = JSON.parse(raw); } catch { return new Response("bad", { status: 400, headers: h }); }
  const key = PROJECT[String(r.app)];
  if (!key || !/^[a-z0-9]{1,10}$/.test(String(r.sig))) return new Response("bad", { status: 400, headers: h });
  const clip = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").slice(0, n);
  const crumbs = Array.isArray(r.crumbs) ? r.crumbs.slice(-8).map(c => clip(c, 40)).join(" → ") : "";

  const site = Deno.env.get("JIRA_SITE"), auth = "Basic " + btoa(`${Deno.env.get("JIRA_EMAIL")}:${Deno.env.get("JIRA_TOKEN")}`);
  const jira = (path: string, init: RequestInit = {}) => fetch(`${site?.startsWith("http") ? site : "https://" + site}/rest/api/2/${path}`,
    { ...init, headers: { authorization: auth, "content-type": "application/json", accept: "application/json" } });
  const label = `crash-${r.app}-${r.sig}`;

  // Already filed? Add a short "seen again" comment instead of a new issue.
  const found = await (await jira(`search/jql?fields=key&maxResults=1&jql=${encodeURIComponent(`labels = "${label}"`)}`)).json().catch(() => ({}));
  const existing = found?.issues?.[0]?.key;
  const lines = [`App: ${clip(r.app, 10)} ${clip(r.version, 20)}`, `Screen: ${clip(r.screen, 40)}`, `Device: ${clip(r.device, 120)}`,
    `Language: ${clip(r.lang, 5)}`, `When: ${clip(r.at, 30)}`, `Last taps: ${crumbs || "—"}`, "", `Error: ${clip(r.message, 400)}`, "", "{noformat}", clip(r.stack, 1800), "{noformat}"];
  const res = existing
    ? await jira(`issue/${existing}/comment`, { method: "POST", body: JSON.stringify({ body: "Seen again.\n" + lines.join("\n") }) })
    : await jira("issue", { method: "POST", body: JSON.stringify({ fields: {
        project: { key }, issuetype: { name: "Task" }, labels: ["crash", label],
        summary: `Crash: ${clip(r.message, 120)}`, description: "Sent from the app after the person tapped \"Send\". No personal data.\n\n" + lines.join("\n") } }) });
  return new Response(res.ok ? "{}" : "jira said no", { status: res.ok ? 200 : 502, headers: h });
});
