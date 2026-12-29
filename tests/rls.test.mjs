// Privacy test: the database locks (Row Level Security) in supabase/schema.sql.
// Runs the real SQL in a throwaway Postgres (PGlite), with two pretend users.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role;
  create schema auth; create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true),'')::uuid $$;
  grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
  insert into auth.users values ('${A}'),('${B}');`);
const sql = f => readFile(new URL(`../supabase/${f}`, import.meta.url), "utf8");
for (const f of ["schema.sql", "schema.sql", "seed.sql", "seed.sql"]) await db.exec(await sql(f)); // twice: safe to re-run

async function as(who, q) {
  await db.exec(`set role ${who === "anon" ? "anon" : "authenticated"}; select set_config('request.jwt.sub', '${who === "anon" ? "" : who}', false);`);
  try { return { rows: (await db.query(q)).rows }; } catch (e) { return { error: e.message }; } finally { await db.exec("reset role"); }
}

test("someone with only the public key can't read or change anything", async () => {
  assert.ok((await as("anon", "select * from sources")).error);
  assert.ok((await as("anon", "select * from homes")).error);
  assert.ok((await as("anon", "update sources set url = 'x'")).error);
});
test("a signed-in person can read the sources but not change them", async () => {
  assert.equal((await as(A, "select count(*)::int n from sources")).rows[0].n, 20);
  assert.ok((await as(A, "update sources set url = 'x'")).error);
});
test("each person sees and changes only their own home", async () => {
  assert.equal((await as(A, `insert into homes(user_id, city) values ('${A}', 'montreal') returning city`)).rows[0].city, "montreal");
  assert.ok((await as(B, `insert into homes(user_id, city) values ('${A}', 'laval')`)).error, "B can't write as A");
  assert.deepEqual((await as(B, "select * from homes")).rows, [], "B can't see A's home");
  assert.equal((await as(B, "update homes set city = 'laval' returning id")).rows.length, 0, "B can't edit A's home");
  assert.equal((await as(B, "delete from homes returning id")).rows.length, 0, "B can't delete A's home");
});
test("same for appliances", async () => {
  await as(A, `insert into appliances(user_id, name) values ('${A}', 'Frigo')`);
  assert.deepEqual((await as(B, "select * from appliances")).rows, []);
  assert.equal((await as(A, "select count(*)::int n from appliances")).rows[0].n, 1);
});
test("meetings and points to raise are private too", async () => {
  const m = (await as(A, `insert into meetings(user_id, date) values ('${A}', '2027-05-20') returning id`)).rows[0].id;
  assert.ok((await as(A, `insert into meeting_points(user_id, meeting_id, text) values ('${A}', '${m}', 'Toit ?') returning id`)).rows[0].id);
  assert.deepEqual((await as(B, "select * from meetings")).rows, [], "B can't see A's meetings");
  assert.deepEqual((await as(B, "select * from meeting_points")).rows, [], "B can't see A's points");
  assert.ok((await as(B, `insert into meeting_points(user_id, meeting_id, text) values ('${B}', '${m}', 'x')`)).error, "B can't attach a point to A's meeting");
  assert.equal((await as(B, "update meeting_points set answer = 'x' returning id")).rows.length, 0);
  assert.ok((await as("anon", "select * from meetings")).error);
  assert.equal((await as(A, `delete from meetings where id = '${m}' returning id`)).rows.length, 1);
  assert.equal((await as(A, "select meeting_id from meeting_points")).rows[0].meeting_id, null, "deleting a meeting keeps its points");
});

test("my renovation log is private, and costs can't go negative", async () => {
  assert.ok((await as("anon", "select * from renovations")).error);
  assert.ok(!(await as(A, `insert into renovations(user_id, title, done_on, who, cost) values ('${A}', 'Peinture', '2026-05-01', 'Moi', 350.5)`)).error);
  assert.ok((await as(B, `insert into renovations(user_id, title) values ('${A}', 'x')`)).error, "B can't add to A's log");
  assert.deepEqual((await as(B, "select * from renovations")).rows, [], "B can't see A's log");
  assert.equal((await as(B, "delete from renovations returning id")).rows.length, 0, "B can't delete A's log");
  assert.ok((await as(A, `insert into renovations(user_id, title, cost) values ('${A}', 'x', -1)`)).error, "negative cost refused");
  assert.ok((await as(A, `insert into renovations(user_id, title) values ('${A}', '')`)).error, "a title is needed");
});

test("my team (associates) is private, and only known roles are allowed", async () => {
  assert.ok((await as("anon", "select * from associates")).error);
  assert.ok(!(await as(A, `insert into associates(user_id, role, name, phone) values ('${A}', 'inspector', 'Julie', '514 555-0101')`)).error);
  assert.ok((await as(B, `insert into associates(user_id, role, name) values ('${A}', 'notary', 'x')`)).error, "B can't add to A's team");
  assert.deepEqual((await as(B, "select * from associates")).rows, [], "B can't see A's team");
  assert.equal((await as(B, "update associates set name = 'x' returning id")).rows.length, 0);
  assert.ok((await as(A, `insert into associates(user_id, role, name) values ('${A}', 'spy', 'x')`)).error, "unknown role refused");
  assert.ok((await as(A, `insert into associates(user_id, role, name) values ('${A}', 'notary', '')`)).error, "a name is needed");
});

test("close my account: only my own account goes, with all my data; nobody signed out can run it", async () => {
  assert.ok((await as("anon", "select public.delete_my_account()")).error, "the public key alone can't call it");
  await as(A, "insert into homes (user_id, city) values ('" + A + "', 'montreal')");
  await as(B, "insert into homes (user_id, city) values ('" + B + "', 'quebec')");
  assert.ok(!(await as(A, "select public.delete_my_account()")).error);
  assert.equal((await db.query(`select count(*)::int n from auth.users where id = '${A}'`)).rows[0].n, 0, "A's account is gone");
  assert.equal((await db.query(`select count(*)::int n from homes where user_id = '${A}'`)).rows[0].n, 0, "and A's home with it");
  assert.equal((await db.query(`select count(*)::int n from auth.users where id = '${B}'`)).rows[0].n, 1, "B is untouched");
  assert.equal((await db.query(`select count(*)::int n from homes where user_id = '${B}'`)).rows[0].n, 1);
});


test("crash reports (HSH-73): a private table, written only through record_crash by the relay", async () => {
  const call = "select public.record_crash('hsh','abc1','alpha','home','boom','','','fr','')";
  assert.ok((await as("anon", call)).error, "the public key can't write a report directly");
  assert.ok((await as("anon", "select * from public.crash_reports")).error, "nor read them");
  assert.ok((await as(A, "select * from public.crash_reports")).error, "a signed-in person can't read them either");
});test("feedback: anyone can add an anonymous vote or use tick, nobody can read, change or stuff it", async () => {
  for (const who of ["anon", A]) {
    assert.ok(!(await as(who, "insert into feedback_events(app, version, screen, kind, vote) values ('hsh', 'alpha 0.22', 'quest/visits', 'vote', 1)")).error, who + " can vote");
    assert.ok(!(await as(who, "insert into feedback_events(app, version, screen, kind) values ('trajet', '1.0', 'open', 'use')")).error, who + " can tick a use");
    assert.ok((await as(who, "select * from feedback_events")).error, who + " can't read");
    assert.ok((await as(who, "update feedback_events set vote = -1")).error, who + " can't change");
    assert.ok((await as(who, "delete from feedback_events")).error, who + " can't delete");
  }
  for (const bad of ["'x','1','open','use',null", "'hsh','1','Rue Saint-Denis','use',null", "'hsh','1','open','vote',5", "'hsh','1','open','use',1", "'hsh','1','open','vote',null"])
    assert.ok((await as("anon", `insert into feedback_events(app, version, screen, kind, vote) values (${bad})`)).error, "refused: " + bad);
  assert.ok((await as("anon", "insert into feedback_events(app, version, screen, kind, day) values ('hsh','1','open','use','2020-01-01')")).error, "no back-dating");
});
