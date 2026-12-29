// A pretend supabase-js for tests: one signed-in user, tables kept in memory (window.__db).
export function createClient() {
  const db = (window.__db ||= { homes: [], appliances: [], meetings: [], meeting_points: [], sources: [], yearly_reminders: [], associates: [], renovations: [] });
  let n = 0;
  const q = table => {
    let rows = null, op = "select", one = false, single = false;
    const b = {
      select() { return b; }, order() { return b; }, eq() { return b; },
      maybeSingle() { one = true; return b; }, single() { single = true; return b; },
      insert(r) { op = "insert"; rows = [].concat(r); return b; },
      upsert(r) { op = "upsert"; rows = [].concat(r); return b; },
      update() { return b; }, delete() { op = "delete"; return b; },
      then(res) {
        if (!db[table]) { res({ data: null, error: { message: `relation "${table}" does not exist` } }); return; } // like a table not created yet
        let data = db[table];
        if (op === "insert" || op === "upsert") {
          data = rows.map(r => ({ ...r, id: "id" + ++n }));
          if (op === "upsert") db[table] = data; else db[table].push(...data);
        }
        if (op === "delete") { db[table] = []; data = []; }
        res({ data: one || single ? data[0] ?? null : data, error: null });
      },
    };
    return b;
  };
  let signedIn = true;
  return {
    from: q,
    // "Close my account": window.__rpcFails makes it behave like a database that hasn't got the function yet.
    rpc: async name => window.__rpcFails ? { data: null, error: { message: "function not found" } }
      : name === "delete_my_account" ? (db.deletedAccount = true, { data: null, error: null }) : { data: null, error: { message: "unknown" } },
    auth: {
      getSession: async () => ({ data: { session: signedIn ? { user: { id: "u1", email: "friend@example.com" } } : null } }),
      onAuthStateChange(cb) { this._cb = cb; },
      signInWithOtp: async ({ email, options }) => (window.__otp = { email, to: options?.emailRedirectTo }, email.endsWith("@slow.ca") ? { error: { status: 429, message: "rate limit" } } : { error: null }), signOut: async function () { signedIn = false; db.signedOut = true; this._cb?.("SIGNED_OUT", null); },
    },
  };
}
