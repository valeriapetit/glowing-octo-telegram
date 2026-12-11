// A pretend supabase-js for tests: one signed-in user, tables kept in memory (window.__db).
export function createClient() {
  const db = (window.__db ||= { homes: [], appliances: [], meetings: [], meeting_points: [], sources: [], yearly_reminders: [] });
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
  return {
    from: q,
    auth: {
      getSession: async () => ({ data: { session: { user: { id: "u1", email: "friend@example.com" } } } }),
      onAuthStateChange() {}, signOut: async () => {},
    },
  };
}
