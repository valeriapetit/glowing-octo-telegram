// Smoke test: open the app like a phone would and click through every screen.
// Local:            npm test
// Against Vercel:   SMOKE_URL=https://your-app.vercel.app npm test   (checks the live site, sign-in screen only)
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { chromium, devices } from "playwright";
import { serve } from "./serve.mjs";

const local = process.env.SMOKE_URL ? null : await serve();
const URL_ = process.env.SMOKE_URL || local.url;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
after(async () => { await browser.close(); local?.close(); });

async function phone(name = "iPhone 13") {
  const ctx = await browser.newContext({ ...devices[name] });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => m.type() === "error" && errors.push(m.text()));
  page.on("response", r => r.status() >= 400 && !r.url().endsWith("favicon.ico") && errors.push(`${r.status()} ${r.url()}`));
  await page.goto(URL_);
  return { ctx, page, errors };
}

test("page loads in French with the version number and no errors", async () => {
  const { page, errors } = await phone();
  await page.waitForSelector("main h2");
  assert.equal(await page.getAttribute("html", "lang"), "fr");
  assert.match(await page.textContent("footer"), /Home Sweet Home alpha 0\.30/);
  const fb = new URL(await page.getAttribute("footer a.fb", "href"));
  assert.equal(fb.origin + fb.pathname, "https://form.jotform.com/263444800514048");
  assert.equal(fb.searchParams.get("version"), "alpha 0.30");
  assert.deepEqual(errors, []);
});

// GitHub Pages can't send headers: the next test checks the same rules inside the page instead.
const noHeaders = /\.github\.io$/.test(new URL(URL_).hostname) && "GitHub Pages sends no custom headers";
test("protective headers are sent", { skip: noHeaders }, async () => {
  const ctx = await browser.newContext();
  const res = await (await ctx.newPage()).goto(URL_);
  const h = res.headers();
  assert.match(h["x-robots-tag"] || "", /noindex/);
  assert.match(h["content-security-policy"] || "", /frame-ancestors 'none'/);
  assert.equal(h["x-frame-options"], "DENY");
});

test("the page itself carries the safety rules (for hosts like GitHub Pages that send no headers)", async () => {
  const { page } = await phone();
  assert.match(await page.getAttribute('meta[http-equiv="Content-Security-Policy"]', "content"), /script-src 'self'/);
  assert.match(await page.getAttribute('meta[name="robots"]', "content"), /noindex/);
});

test("private files are not served", async () => {
  const ctx = await browser.newContext();
  for (const p of ["vercel.json", "../supabase/schema.sql", "GUIDE.html", "supabase/seed.sql", ".git/config"]) {
    const r = await ctx.request.get(new URL(p, URL_).href);
    assert.notEqual(r.status(), 200, `${p} should not be public`);
  }
});

test("Android: Chrome says the app is installable", async () => {
  const { ctx, page } = await phone("Pixel 7");
  await page.waitForTimeout(800);
  const cdp = await ctx.newCDPSession(page);
  const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
  assert.deepEqual(installabilityErrors, []);
  await page.click("#installD summary");
  assert.match(await page.textContent("#installD h4"), /Android/);
});

test("add to home screen: one-tap Install on Android when Chrome offers it; gone once installed", async () => {
  const { ctx, page, errors } = await phone("Pixel 7");
  await page.evaluate(() => { const e = new Event("beforeinstallprompt"); e.prompt = () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: "accepted" }); dispatchEvent(e); });
  await page.click("#installD summary");
  assert.match(await page.textContent("#installGo"), /Installer/);
  assert.ok(await page.isVisible("#installD h4"), "the hand steps stay as a fallback");
  await page.click("#installGo");
  assert.equal(await page.evaluate(() => window.__prompted), true);
  await page.waitForFunction(() => !document.querySelector("#installGo"));
  assert.ok(await page.isVisible("#installD"), "still open after the prompt");
  assert.deepEqual(errors, []); await ctx.close();
  const c2 = await browser.newContext({ ...devices["iPhone 13"] }); const p2 = await c2.newPage();
  await p2.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
  await p2.goto(URL_); await p2.waitForSelector("#foot .ver");
  assert.equal(await p2.locator("#installD").count(), 0, "already on the home screen: no steps"); await c2.close();
  const c3 = await browser.newContext({ ...devices["iPhone 13"] }); const p3 = await c3.newPage(); await p3.goto(URL_);
  await p3.click("#installD summary"); assert.match(await p3.textContent("#installD li:nth-child(2)"), /⋯/); await c3.close();
});

test("focus view (HSH-60): one thing, one step at a time, then back where you were", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { ctx, page, errors } = await phone("iPhone SE");
  await page.clock.install({ time: new Date("2026-12-12T10:00:00") }); await page.reload(); // a day when something is due: the test doesn't depend on today
  await page.click("[data-stage=owner]"); await page.waitForSelector("#focusGo");
  const title = (await page.textContent(".c .ev b")).trim();
  await page.click("#focusGo"); await page.waitForSelector("dialog.focus[open]");
  assert.equal((await page.textContent("#focusT")).trim(), title, "the same first thing as on the screen");
  const r = await page.evaluate(() => { const d = document.querySelector("dialog.focus").getBoundingClientRect(); return [d.width, d.height, innerWidth, innerHeight, document.documentElement.scrollWidth]; });
  assert.ok(r[0] >= r[2] - 1 && r[1] >= r[3] - 1, "fills the screen"); assert.ok(r[4] <= r[2], "no sideways scroll");
  const n = await page.locator(".fdots i").count();
  for (let k = 0; k < n; k++) { assert.match(await page.textContent(".fcount"), new RegExp(`^${k + 1} sur ${n}$`)); await page.click(k % 2 ? "#fSkip" : "#fDone"); }
  assert.match(await page.textContent(".fitem"), /Bravo/);
  await page.click("#fClose"); await page.waitForSelector("dialog.focus", { state: "detached" });
  assert.equal(await page.evaluate(() => document.activeElement?.id), "focusGo", "focus goes back to the button");
  await page.click("#focusGo"); await page.keyboard.press("Escape"); await page.waitForSelector("dialog.focus", { state: "detached" });
  assert.deepEqual(errors, []); await ctx.close();
});

test("demo mode: fill in a home and an appliance, see reminders, switch language", { skip: !!process.env.SMOKE_URL && "live site needs sign-in" }, async () => {
  const { page, errors } = await phone();
  await page.click("[data-go=home]");
  await page.selectOption("#h_city", "montreal");
  const soon = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  await page.fill("#h_insurance_renewal", soon);
  await page.click("#saveHome");
  await page.click("[data-go=appl]");
  await page.selectOption("#a_kind", "fridge");
  await page.fill("#a_bought", "2026-11-01");
  await page.click("#saveAppl");
  assert.match(await page.textContent("main"), /6 ans/);
  await page.click("[data-del]"); await page.click("[data-del]");
  await page.click("[data-go=cal]");
  assert.match(await page.textContent("main"), /assurance condo/);
  await page.click("#lang");
  assert.match(await page.textContent("main"), /condo insurance/i);
  await page.click("[data-go=src]");
  assert.ok(await page.locator("main a[href^='https://']").count() >= 15);
  assert.deepEqual(errors, []);
});

test("demo mode: condo meeting, points to raise, reminder in the calendar, delete my data", { skip: !!process.env.SMOKE_URL && "live site needs sign-in" }, async () => {
  const { page, errors } = await phone();
  await page.click("[data-go=meet]");
  const soon = new Date(Date.now() + 5 * 864e5);
  const iso = `${soon.getFullYear()}-${String(soon.getMonth() + 1).padStart(2, "0")}-${String(soon.getDate()).padStart(2, "0")}`;
  await page.fill("#m_date", iso);
  await page.fill("#m_place", "Salle commune");
  await page.click("#saveMeet");
  await page.fill("#p_text", "Quand sera refait le toit ?");
  await page.press("#p_text", "Enter");
  await page.click(".ideas summary");
  await page.click("[data-idea]");
  assert.equal(await page.locator(".pts .pt").count(), 2);
  await page.click("[data-go=cal]");
  assert.match(await page.textContent("main"), /Assemblée annuelle/);
  assert.match(await page.textContent("main"), /2 points à soulever/);
  await page.click("[data-go=meet]");
  await page.click("[data-praise]");
  assert.equal(await page.locator(".c button.tick.on").count(), 1, "the raised point shows under its meeting, with a box for the answer");
  await page.fill("input.ans", "Au printemps");
  await page.press("input.ans", "Tab");
  await page.click("[data-go=cal]"); await page.click("[data-go=meet]");
  assert.equal(await page.inputValue("input.ans"), "Au printemps");
  assert.equal(await page.locator(".pts .pt:not(.done)").count(), 1, "one point left to raise");
  await page.click("[data-go=home]");
  await page.click(".install summary >> text=Effacer");
  await page.click("#wipe"); await page.click("#wipe");
  assert.match(await page.textContent("main"), /C'est effacé/);
  await page.click("[data-go=meet]");
  assert.equal(await page.locator(".pts .pt").count(), 0);
  assert.deepEqual(errors, []);
});

test("never wider than the phone, even with a wide font (big text, other systems)", async () => {
  const { page } = await phone();
  await page.waitForSelector("main h2");
  await page.addStyleTag({ content: `*{font-family:"DejaVu Sans",Verdana,sans-serif !important}` });
  for (const tab of ["cal", "home", "meet", "appl", "src"]) {
    if (process.env.SMOKE_URL && tab !== "cal") break; // live site: sign-in screen only
    await page.evaluate(t => document.querySelector(`nav [data-go=${t}]`)?.click(), tab);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, `${tab} screen is too wide`);
  }
});

test("sign-in: trial visitors load nothing extra; Google button says 'coming soon' while it's off", { skip: !!process.env.SMOKE_URL && "don't touch the real sign-in" }, async () => {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await ctx.newPage();
  const calls = [];
  page.on("request", r => /supabase|jsdelivr/.test(r.url()) && calls.push(r.url()));
  await page.route("**/auth/v1/settings", r => r.fulfill({ json: { external: { google: false } } }));
  await page.goto(URL_);
  assert.match(await page.textContent("footer"), /Mode essai/);
  await page.click(".trialine [data-go=home]"); // sign-in lives in Ma maison, linked from the footer (HSH-68)
  await page.waitForSelector("#google");
  assert.deepEqual(calls, [], "no sign-in library or database call before the button is tapped");
  assert.match(await page.textContent("footer"), /Mode essai/);
  await page.click("#google");
  await page.waitForFunction(() => /bientôt/.test(document.querySelector(".gmsg").textContent));
  assert.equal(await page.isEnabled("#google"), true);
  await ctx.close();
});

test("privacy page opens from the footer, in both languages, with no errors", async () => {
  const { page, errors } = await phone();
  await page.click("footer a[href='privacy.html']");
  await page.waitForSelector("#en");
  const txt = await page.textContent("main");
  assert.match(txt, /Google voit que tu t'es connecté·e/);
  assert.match(txt, /Google sees that you signed in/);
  assert.deepEqual(errors, []);
});

test("terms page: a small footer link next to Privacy, French first then English, nothing to accept", async () => {
  const { page, errors } = await phone();
  assert.equal(await page.locator("dialog[open], input[type=checkbox]").count(), 0, "no pop-up, no checkbox to accept");
  await page.click("footer a[href='terms.html']");
  await page.waitForSelector("#en");
  const txt = await page.textContent("main");
  assert.ok(txt.indexOf("Conditions d’utilisation") < txt.indexOf("Terms of use"), "French comes first");
  assert.match(txt, /Dernière mise à jour : 31 décembre 2026/); assert.match(txt, /Last updated: December 31, 2026/);
  assert.ok(!/\[date|go-live/.test(txt), "no placeholder left");
  assert.equal(await page.locator("#fr ol > li").count(), 11); assert.equal(await page.locator("#en ol > li").count(), 11);
  assert.ok(!/Riff\b.*tablatures|Pas la STM/.test(txt), "only Home Sweet Home's own part");
  assert.deepEqual(errors, []);
});

test("what changed in the terms: nothing on a first visit; one small card once after a change; nothing to accept", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page, errors, ctx } = await phone();
  await page.waitForTimeout(300);
  assert.equal(await page.locator(".tnote").count(), 0, "first visit: nothing shown");
  const v = await page.evaluate(() => JSON.parse(localStorage.getItem("hsh.termsSeen")));
  assert.match(v, /^\d{4}-\d{2}-\d{2}$/, "the version is saved quietly");
  await page.evaluate(() => localStorage.setItem("hsh.termsSeen", JSON.stringify("2026-12-29")));
  await page.reload(); await page.waitForSelector(".tnote");
  const txt = await page.textContent(".tnote");
  assert.match(txt, /Nouveautés dans les conditions · What changed in the terms/);
  assert.ok(txt.indexOf("adultes") < txt.indexOf("adults"), "French, then English");
  assert.equal(await page.getAttribute(".tnote a", "href"), "terms.html");
  assert.equal(await page.locator("dialog[open], .tnote input").count(), 0, "not a modal, no checkbox");
  await page.click("[data-go=cal]"); assert.equal(await page.locator(".tnote").count(), 1, "the app stays usable behind it");
  await page.click(".tnote [data-t=ok]"); assert.equal(await page.locator(".tnote").count(), 0);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("hsh.termsSeen"))), v);
  await page.reload(); await page.waitForTimeout(300);
  assert.equal(await page.locator(".tnote").count(), 0, "shown once");
  const terms = await (await page.request.get(page.url().replace(/[^/]*$/, "terms.html"))).text();
  assert.ok(terms.includes("Dernière mise à jour : 31 décembre 2026"), "terms.html date matches the version");
  assert.match(terms, /Pour les adultes\.<\/b> Les comptes sont pour les adultes \(18 ans et plus\)/);
  assert.deepEqual(errors, []); await ctx.close();
});

test("first sign-in: what was entered in trial mode moves into the account", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto(URL_);
  await page.evaluate(() => {
    localStorage.setItem("hsh.home", JSON.stringify({ city: "montreal", insurance_renewal: "2027-03-01" }));
    localStorage.setItem("hsh.meet", JSON.stringify([{ id: "m1", kind: "annual", date: "2027-05-20" }]));
    localStorage.setItem("hsh.pts", JSON.stringify([{ id: "p1", text: "Toit ?", raised: true, meeting_id: "m1" }, { id: "p2", text: "Budget ?", raised: false }]));
    localStorage.setItem("sb-test-auth-token", "{}"); // "already signed in on this phone"
  });
  await page.route("https://cdn.jsdelivr.net/**", r => r.fulfill({ path: new URL("./fake-supabase.js", import.meta.url).pathname, contentType: "text/javascript" }));
  await page.reload();
  await page.waitForFunction(() => window.__db?.meeting_points?.length === 2);
  const db = await page.evaluate(() => window.__db);
  assert.equal(db.homes[0].city, "montreal");
  assert.equal(db.homes[0].user_id, "u1");
  assert.equal(db.meeting_points.find(p => p.text === "Toit ?").meeting_id, db.meetings[0].id, "the raised point stays linked to its meeting");
  assert.equal(db.meeting_points.find(p => p.text === "Budget ?").meeting_id, null);
  assert.equal(await page.evaluate(() => localStorage.getItem("hsh.home")), null, "the phone's copy is cleared");
  assert.match(await page.textContent("footer"), /friend@example\.com/);
  assert.equal(await page.locator("#google").count(), 0, "no sign-in card once signed in");
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("buying quest: tick steps, peek ahead, beat the 'I got my keys' boss, maintenance unlocks", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page, errors } = await phone();
  await page.click("[data-stage=buying]");
  assert.match(await page.textContent("main h2"), /Ta quête vers tes clés/);
  assert.ok(await page.isVisible(".qmap svg.map"), "the quest map is the first thing on the screen");
  await page.click("#nextStep");
  assert.equal(await page.getAttribute(".xp", "aria-valuenow"), "1");
  assert.match(await page.textContent(".toast"), /\+100 XP.*Vallée du Budget/);
  assert.match(await page.textContent(".questc"), /Forêt des Visites/, "the next-step card moved on");
  await page.click(".qlist summary"); await page.click(".tick[data-step=preapproval]");
  assert.equal(await page.getAttribute(".xp", "aria-valuenow"), "0", "the full list can undo a step");
  await page.click(".tick[data-step=preapproval]");
  assert.match(await page.textContent(".pt.next"), /Visiter/, "the next step is highlighted");
  await page.click("#peek");
  assert.ok(await page.isVisible("dialog.sheet"));
  assert.match(await page.textContent("dialog.sheet"), /Pas de presse/);
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog.sheet", { state: "detached" });
  await page.click("#peek"); await page.click("#peekClose");
  await page.waitForSelector("dialog.sheet", { state: "detached" });
  await page.click("#bossD summary"); // got the keys before ticking every step: one tap away
  await page.fill("#keysDate", new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10));
  await page.click("#gotKeys");
  await page.waitForSelector("dialog.unlock.on");
  assert.match(await page.textContent("dialog.unlock"), /Bienvenue chez toi/);
  await page.click("#unlockGo");
  await page.waitForSelector("dialog", { state: "detached" });
  assert.match(await page.textContent("main"), /taxe de bienvenue/i, "the notary date already drives a reminder");
  assert.equal(await page.locator("#peek, [data-stage]").count(), 0, "the quest is done: no question, no fog");
  assert.deepEqual(errors, []);
});

test("'Yes, I'm home' goes straight to the regular calendar", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page } = await phone();
  await page.click("[data-stage=owner]");
  assert.match(await page.textContent("main"), /Remplir ma maison/);
  assert.equal(await page.locator("[data-stage]").count(), 0);
  // HSH-62: changed your mind? Ma maison has a small way back to the quest
  await page.click("[data-go=home]");
  await page.click("[data-stage=buying]");
  await page.waitForSelector(".map");
  assert.match(await page.textContent("main"), /Qu[eê]te|quête/i);
});

test("the peek follows the finger: a pause snaps it back, a flick closes it; the unlock can be skipped", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page, errors } = await phone();
  await page.click("[data-stage=buying]");
  await page.click("#peek"); await page.waitForTimeout(500);
  const drag = async (dist, steps, wait) => {
    const g = await page.locator(".grab").boundingBox();
    await page.mouse.move(g.x + 10, g.y + 2); await page.mouse.down();
    for (let i = 1; i <= steps; i++) { await page.mouse.move(g.x + 10, g.y + 2 + i * dist / steps); await page.waitForTimeout(wait); }
  };
  await drag(120, 8, 40); await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(600);
  assert.equal(await page.locator("dialog.sheet").count(), 1, "a slow drag that pauses snaps back");
  await drag(220, 5, 16); await page.mouse.up();
  await page.waitForSelector("dialog.sheet", { state: "detached" });
  await page.click("#bossD summary"); await page.click("#gotKeys"); await page.waitForTimeout(200);
  await page.mouse.click(20, 20); await page.waitForTimeout(60);
  assert.equal(await page.locator("#unlockGo").evaluate(b => getComputedStyle(b.closest(".go")).opacity), "1", "one tap shows the end right away");
  assert.deepEqual(errors, []);
});

test("mortgage guide: three ways in, broker vs. MCAP, lender pages as sources, no rates", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page, errors } = await phone();
  await page.click("[data-stage=buying]");
  await page.click(".qplus summary"); await page.click("#mortGuide");
  const txt = await page.textContent("dialog.sheet");
  for (const want of [/banques et les caisses/, /courtiers hypothécaires/, /passent par les courtiers/, /Courtier ou MCAP/, /Desjardins/, /First National/])
    assert.match(txt, want);
  assert.doesNotMatch(txt, /\d+[,.]\d+\s?%|meilleur/i, "no rates, no 'best'");
  assert.equal(await page.locator('dialog.sheet a[href^="https://www.mcap.com/"]').count(), 1);
  await page.click("#peekClose");
  await page.waitForSelector("dialog.sheet", { state: "detached" });
  assert.equal(await page.evaluate(() => document.activeElement?.id), "mortGuide", "focus goes back to the link");
  await page.click("#nextStep");
  assert.equal(await page.locator(".questc #mortGuide").count(), 0, "only on the money steps");
  await page.click("[data-go=home]");
  assert.equal(await page.locator("fieldset #mortGuide").count(), 1, "also next to the mortgage in My home");
  assert.deepEqual(errors, []);
});

test("inventory: appliances are slots with a protection bar; the item card keeps the facts", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page, errors } = await phone();
  await page.click("[data-go=appl]");
  assert.match(await page.textContent("main h2"), /inventaire/i);
  const iso = d => { const x = new Date(Date.now() + d * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  await page.click("#addSlot");
  assert.equal(await page.evaluate(() => document.activeElement?.id), "a_kind", "the + slot goes straight to the form");
  await page.selectOption("#a_kind", "fridge"); await page.fill("#a_bought", "2026-11-01"); await page.click("#saveAppl");
  await page.selectOption("#a_kind", "dishwasher"); await page.fill("#a_name", "Bosch 300"); await page.fill("#a_warranty_end", iso(40)); await page.click("#saveAppl");
  assert.equal(await page.locator(".inv .slot[data-sel]").count(), 2);
  assert.equal(await page.locator(".inv .slot.soon").count(), 1, "the one ending soon glows");
  assert.match(await page.textContent(".slot.soon"), /Bosch 300[\s\S]*encore 40 jours/);
  assert.match(await page.textContent("#fiche"), /Bosch 300/, "the new item is shown in the card");
  await page.click(".slot:not(.soon)[data-sel]");
  const card = await page.textContent("#fiche");
  assert.match(card, /Réfrigérateur/); assert.match(card, /1er novembre 2026/); assert.match(card, /6 ans/);
  assert.match(await page.textContent(".invstats"), /2 objets[\s\S]*2 protégés[\s\S]*1 bientôt/);
  assert.deepEqual(errors, []);
});

for (const fails of [false, true]) test(`close my account (${fails ? "not switched on yet" : "works"}): two taps, data then account, a kind message`, { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto(URL_);
  await page.evaluate(f => { localStorage.setItem("sb-test-auth-token", "{}"); if (f) localStorage.setItem("rpcFails", "1"); }, fails);
  await page.addInitScript(() => { if (localStorage.getItem("rpcFails")) window.__rpcFails = true; });
  await page.route("https://cdn.jsdelivr.net/**", r => r.fulfill({ path: new URL("./fake-supabase.js", import.meta.url).pathname, contentType: "text/javascript" }));
  await page.reload();
  await page.waitForFunction(() => /friend@example\.com/.test(document.querySelector("footer")?.textContent || ""));
  await page.click("[data-go=home]");
  await page.click("details.install summary:has-text(\"🗑️\")");
  await page.click("#closeAcct");
  assert.match(await page.textContent("#closeAcct"), /Touche encore/, "first tap only asks");
  await page.click("#closeAcct");
  await page.waitForFunction(() => document.querySelector("#msg")?.textContent.length > 0);
  const db = await page.evaluate(() => window.__db);
  if (fails) {
    assert.match(await page.textContent("#msg"), /pas encore activée.*🐞/);
    assert.ok(!db.deletedAccount && !db.signedOut, "the account stays, and the person is told how to ask");
  } else {
    assert.ok(db.deletedAccount && db.signedOut);
    assert.match(await page.textContent("#msg"), /ton compte est fermé/);
    assert.equal(await page.locator("#closeAcct").count(), 0, "back in trial mode");
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("signed in (HSH-69, HSH-42): team and renovations work in the account, no 'coming soon' note", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] }); const page = await ctx.newPage();
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto(URL_); await page.evaluate(() => localStorage.setItem("sb-test-auth-token", "{}"));
  await page.route("https://cdn.jsdelivr.net/**", r => r.fulfill({ path: new URL("./fake-supabase.js", import.meta.url).pathname, contentType: "text/javascript" }));
  await page.reload(); await page.waitForFunction(() => /friend@example\.com/.test(document.querySelector("footer")?.textContent || ""));
  await page.click("[data-go=appl]");
  for (const v of ["team", "reno"]) {
    await page.click(`[data-inv=${v}]`);
    const txt = await page.textContent("#v");
    assert.ok(!/bientôt dans les comptes|n'arrive pas à charger/.test(txt), v + ": no 'coming soon' note");
  }
  assert.equal(await page.locator("#renoForm").count(), 1, "the renovation form is there");
  await page.fill("#r_title", "Peinture du salon"); await page.click("#saveReno");
  await page.waitForFunction(() => window.__db.renovations.length === 1);
  assert.deepEqual(errors, []); await ctx.close();
});

test("a calm first screen: one question, one main action, the rest one tap away", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page } = await phone();
  await page.waitForSelector("main h2");
  assert.equal(await page.locator("main button.p").count(), 1, "one main button on a first visit");
  assert.equal(await page.locator("main #google, main .c:has-text('Bon à savoir')").count(), 0);
  assert.equal(await page.isVisible("#tip [data-amt]"), false, "the tip jar is one line until tapped");
  await page.click("[data-stage=owner]");
  assert.equal(await page.locator("main button.p").count(), 1, "owners: one main button too");
  assert.equal(await page.isVisible("details.year details.month"), false, "the year is folded");
  await page.click("[data-go=src]");
  assert.match(await page.textContent("main"), /Bon à savoir/, "good-to-know facts live with the sources");
});

test("your team: the quest offers to add the pro you meet; they live in the inventory with a character", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page, errors } = await phone();
  await page.click("[data-stage=buying]");
  await page.click("#nextStep"); // pre-approval done; next: visits, where you meet the realtor
  await page.click(".qplus summary"); await page.click("[data-team-role=realtor]");
  assert.equal(await page.getAttribute("[data-inv=team]", "aria-selected"), "true", "lands on the team, in the inventory tab");
  assert.match(await page.textContent("#tfiche"), /OACIQ/, "each character says what this pro does");
  await page.fill("#t_name", "Marc Tremblay"); await page.fill("#t_phone", "514 555-0199");
  await page.fill("#t_email", "marc.tremblay.courtier.immobilier@exemple-tres-long.ca");
  await page.click("#saveTeam");
  const fits = await page.evaluate(() => { const c = document.querySelector("#tfiche").getBoundingClientRect(); return [...document.querySelectorAll("#tfiche dd")].every(d => d.getBoundingClientRect().right <= c.right); });
  assert.ok(fits, "a long email wraps inside the card");
  assert.match(await page.textContent("#tfiche"), /Marc Tremblay[\s\S]*Courtier·ère immobilier/);
  assert.equal(await page.getAttribute("#tfiche a[href^=tel]", "href"), "tel:5145550199");
  assert.equal(await page.locator(".slot.mate").count(), 8, "one slot per role");
  await page.click("[data-go=cal]");
  assert.equal(await page.locator("[data-team-role]").count(), 0, "once added, the quest stops asking");
  await page.click("[data-go=appl]"); await page.click("[data-inv=items]");
  assert.ok(await page.isVisible("#addSlot"), "items are one tap away");
  assert.deepEqual(errors, []);
});

test("save a copy: download a backup, restore it (after asking), print a clean summary", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page, errors } = await phone();
  await page.click("[data-stage=owner]");
  await page.click("[data-go=home]");
  await page.fill("#h_name", "Le Rosemont"); await page.click("#saveHome");
  await page.click("[data-go=appl]"); await page.click("[data-inv=team]"); await page.click("[data-tsel='role:notary']");
  await page.fill("#t_name", "Me Roy"); await page.click("#saveTeam");
  await page.click("[data-inv=reno]"); await page.fill("#r_title", "Plancher de la cuisine"); await page.fill("#r_cost", "1200"); await page.click("#saveReno");
  await page.click("[data-go=home]");
  await page.click("#bkD summary");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#bkSave")]);
  assert.match(dl.suggestedFilename(), /^home-sweet-home-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await dl.path();
  // print: a summary with the home and the team, nothing else on the page
  await page.evaluate(() => { window.print = () => { window.__printed = document.querySelector("#print")?.textContent; }; });
  await page.click("#bkPrint");
  assert.match(await page.evaluate(() => window.__printed), /Le Rosemont[\s\S]*Notaire[\s\S]*Me Roy[\s\S]*Plancher de la cuisine/);
  // wipe, then restore
  await page.click(".install summary >> text=Effacer"); await page.click("#wipe"); await page.click("#wipe");
  await page.click("#bkD summary");
  await page.setInputFiles("#bkFile", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("{nope") });
  await page.waitForFunction(() => /pas une copie/.test(document.querySelector("#msg")?.textContent || ""));
  await page.setInputFiles("#bkFile", file);
  await page.waitForSelector("#bkGo");
  assert.match(await page.textContent("#bkD"), /va remplacer/, "it asks before replacing");
  await page.click("#bkGo");
  await page.waitForFunction(() => /restauré/.test(document.querySelector("#msg")?.textContent || ""));
  assert.equal(await page.inputValue("#h_name"), "Le Rosemont");
  await page.click("[data-go=appl]"); await page.click("[data-inv=team]");
  assert.match(await page.textContent(".inv.team"), /Me Roy/);
  await page.click("[data-inv=reno]"); assert.match(await page.textContent("main"), /Plancher de la cuisine/);
  assert.deepEqual(errors, []);
});

test("renovation log (HSH-42): add, see the total, edit, delete; fits a small phone", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page, errors, ctx } = await phone("iPhone SE");
  await page.click("[data-stage=owner]"); await page.click("[data-go=appl]"); await page.click("[data-inv=reno]");
  assert.match(await page.textContent("main"), /Rien encore/);
  await page.click("#saveReno"); assert.equal(await page.evaluate(() => document.activeElement.id), "r_title", "a title is needed: the field gets the focus");
  await page.fill("#r_title", "Peinture du salon"); await page.fill("#r_done_on", "2026-05-02"); await page.fill("#r_who", "Moi"); await page.fill("#r_cost", "350.50"); await page.click("#saveReno");
  await page.fill("#r_title", "Robinet de la salle de bain, remplacé par un plombier certifié avec un très long nom d'entreprise"); await page.fill("#r_done_on", "2026-09-10"); await page.fill("#r_cost", "1200"); await page.click("#saveReno");
  const cards = await page.locator(".c.reno b").allTextContents();
  assert.match(cards[0], /Robinet/, "newest first"); assert.match(cards[1], /Peinture/);
  assert.match(await page.textContent("main"), /Total\u00a0: 1\s?550,50\s?\$ pour 2 projets/);
  assert.match(await page.textContent("[data-inv=reno]"), /2/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll");
  await page.locator("[data-redit]").nth(1).click(); assert.equal(await page.inputValue("#r_title"), "Peinture du salon");
  await page.fill("#r_title", "Peinture du salon et du couloir"); await page.click("#saveReno");
  assert.match((await page.locator(".c.reno b").allTextContents())[1], /couloir/);
  const del = page.locator("[data-rdel]").first(); await del.click(); await page.locator("[data-rdel]").first().click();
  assert.equal(await page.locator(".c.reno").count(), 1);
  await page.reload(); await page.click("[data-go=appl]"); await page.click("[data-inv=reno]");
  assert.equal(await page.locator(".c.reno").count(), 1, "kept on this phone");
  assert.deepEqual(errors, []); await ctx.close();
});

test("add to calendar: a date card, every upcoming date, and a quest appointment with a time", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page, errors } = await phone();
  await page.click("[data-stage=buying]");
  await page.click(".qplus summary"); await page.click("#qCal");
  await page.fill("#qc_date", "2027-04-10"); await page.fill("#qc_time", "18:30");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#qcGo")]);
  assert.match(dl.suggestedFilename(), /\.ics$/);
  const ics = await (await import("node:fs/promises")).readFile(await dl.path(), "utf8");
  assert.match(ics, /DTSTART;TZID=America\/Toronto:20270410T183000/);
  await page.click("#bossD summary"); await page.fill("#keysDate", "2026-11-20"); await page.click("#gotKeys");
  await page.waitForSelector("dialog.unlock.on"); await page.click("#unlockGo"); await page.waitForSelector("dialog", { state: "detached" });
  await page.evaluate(() => document.querySelectorAll("main details").forEach(d => { d.open = true; })); // past dates have no button; open the folds
  const [one] = await Promise.all([page.waitForEvent("download"), page.locator("[data-ics]:visible").first().click()]);
  assert.match(await (await import("node:fs/promises")).readFile(await one.path(), "utf8"), /BEGIN:VEVENT[\s\S]*END:VEVENT/);
  const [all] = await Promise.all([page.waitForEvent("download"), page.click("#icsAll")]);
  const n = ((await (await import("node:fs/promises")).readFile(await all.path(), "utf8")).match(/BEGIN:VEVENT/g) || []).length;
  assert.ok(n >= 10, `all upcoming dates in one file (${n})`);
  assert.deepEqual(errors, []);
});

test("trial mode: after a few entries, one quiet 'keep a copy?' line, gone once used or closed; the glossary lives in Sources", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const { page, errors } = await phone();
  await page.click("[data-stage=owner]");
  assert.equal(await page.locator(".nudge").count(), 0, "not on a first visit");
  await page.evaluate(() => { localStorage.setItem("hsh.appl", JSON.stringify([{ id: "1", kind: "fridge" }, { id: "2", kind: "stove" }, { id: "3", kind: "washer" }])); });
  await page.reload(); await page.waitForSelector(".nudge");
  await page.click("#nudgeX");
  assert.equal(await page.locator(".nudge").count(), 0);
  await page.reload(); await page.waitForSelector("main h2");
  assert.equal(await page.locator(".nudge").count(), 0, "closed for good");
  await page.click("[data-go=src]"); await page.click("#lex summary");
  assert.match(await page.textContent("#lex"), /Rencontre[\s\S]*Conseil d'administration[\s\S]*Fonds de prévoyance/);
  assert.deepEqual(errors, []);
});

test("map labels (KAN-35): plain text on capsules, all inside the map, none on top of another", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  for (const name of ["iPhone SE", "iPhone 13"]) {
    const { page, errors, ctx } = await phone(name);
    await page.click("[data-stage=buying]"); await page.waitForSelector(".mlabels .ml");
    const r = await page.evaluate(() => {
      const m = document.querySelector(".qmap").getBoundingClientRect();
      const b = [...document.querySelectorAll(".mlabels .ml")].map(e => e.getBoundingClientRect());
      const hit = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
      return { n: b.length, inside: b.every(x => x.left >= m.left - 1 && x.right <= m.right + 1 && x.top >= m.top && x.bottom <= m.bottom),
        overlap: b.some((x, i) => b.some((y, j) => j > i && hit(x, y))), svgText: document.querySelectorAll(".map text.lbl").length };
    });
    assert.equal(r.n, 8, "six steps, the Door, the fog"); assert.ok(r.inside, name + ": every label inside the map");
    assert.ok(!r.overlap, name + ": no label on top of another"); assert.equal(r.svgText, 0, "no outlined SVG labels left");
    assert.deepEqual(errors, []); await ctx.close();
  }
});

test("anonymous 👍 👎: one quiet question after a quest step, once per version; only app, version, screen; robots never counted", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  { const { page, ctx } = await phone(); const hits = [];
    page.on("request", r => r.url().includes("feedback_events") && hits.push(1));
    await page.click("[data-stage=buying]"); await page.click("#nextStep"); await page.waitForTimeout(3000);
    assert.equal(hits.length, 0, "a robot (this test browser) is never counted"); assert.equal(await page.locator(".vote").count(), 0); await ctx.close(); }
  const ctx = await browser.newContext({ ...devices["iPhone 13"] }); const page = await ctx.newPage(); const sent = [];
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }));
  await page.route("**/rest/v1/feedback_events", r => { sent.push({ body: r.request().postDataJSON(), h: r.request().headers() }); r.fulfill({ status: 201, body: "" }); });
  await page.goto(URL_); await page.waitForSelector("main h2");
  await page.waitForFunction(() => true); await page.waitForTimeout(300);
  assert.deepEqual(sent.map(x => x.body), [{ app: "hsh", version: "alpha 0.30", screen: "open", kind: "use", vote: null }], "one 'used today' tick");
  await page.reload(); await page.waitForSelector("main h2"); await page.waitForTimeout(300);
  assert.equal(sent.length, 1, "once a day, not once per visit");
  await page.click("[data-stage=buying]"); await page.click("#nextStep"); await page.waitForSelector(".vote", { timeout: 5000 });
  assert.equal(sent.length, 1, "asking sends nothing");
  await page.click(".vote [data-v='-1']"); await page.waitForSelector(".vote a");
  assert.match(await page.getAttribute(".vote a", "href"), /jotform/, "a thumbs down offers the report form, optional");
  assert.deepEqual(sent[1].body, { app: "hsh", version: "alpha 0.30", screen: "quest/preapproval", kind: "vote", vote: -1 });
  assert.ok(!JSON.stringify(sent.map(x => x.body)).match(/user|device|Mozilla|iPhone|@/), "nothing about the person or the phone");
  await page.click("[data-go=home]"); await page.click("[data-go=cal]"); await page.click("#nextStep"); await page.waitForTimeout(3000);
  assert.equal(await page.locator(".vote button").count(), 0, "asked once per version");
  await ctx.close();
});

test("email sign-in link: hidden until switched on; then one field, one tap, a clear 'check your email'", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  { const { page, ctx } = await phone(); await page.click("[data-go=home]");
    assert.equal(await page.locator("#mailForm").count(), 0, "off by default: no half-working field"); await ctx.close(); }
  const ctx = await browser.newContext({ ...devices["iPhone 13"] }); const page = await ctx.newPage(); const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/config.js", async r => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace("EMAIL_LINK: false", "EMAIL_LINK: true") }); });
  await page.route("https://cdn.jsdelivr.net/**", r => r.fulfill({ path: new URL("./fake-supabase.js", import.meta.url).pathname, contentType: "text/javascript" }));
  await page.goto(URL_); await page.click("[data-go=home]");
  assert.equal(await page.getAttribute("#mailIn", "type"), "email"); assert.equal(await page.getAttribute("#mailIn", "autocomplete"), "email");
  await page.fill("#mailIn", "pas-un-courriel"); await page.click("#mailGo");
  assert.match(await page.textContent(".signin .gmsg"), /pas complet/);
  await page.fill("#mailIn", "  Ami@Exemple.CA "); await page.press("#mailIn", "Enter");
  await page.waitForFunction(() => /C'est parti/.test(document.querySelector(".signin .gmsg").textContent));
  assert.deepEqual(await page.evaluate(() => window.__otp), { email: "ami@exemple.ca", to: "https://valeriapetit.github.io/glowing-octo-telegram/" });
  assert.ok(await page.isHidden("#mailForm"), "the field steps aside once the link is sent");
  assert.deepEqual(errors, []); await ctx.close();
});
test("crash reports: one calm line, nothing sent before the tap, nothing personal, once a day", { skip: !!process.env.SMOKE_URL && "local only" }, async () => {
  const boom = p => p.evaluate(() => setTimeout(() => { throw new Error("boom for marie@exemple.ca 514 555 0199"); }));
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await ctx.newPage(); const sent = [];
  await page.route("**/functions/v1/crash-report", r => { sent.push(r.request().postDataJSON()); r.fulfill({ status: 200, body: "{}" }); });
  await page.goto(URL_); await page.waitForSelector("main h2");
  await page.click("[data-go=home]"); await page.click("[data-go=cal]");
  await boom(page); await page.waitForSelector(".crash");
  assert.match(await page.textContent(".crash"), /rapport/);
  assert.match(await page.textContent(".crash small"), /courriels et les numéros sont retirés/, "says, in plain words, what is removed");
  assert.equal(sent.length, 0, "nothing leaves the phone before the tap");
  await page.click(".crash [data-c=send]"); await page.waitForSelector(".crash >> text=Merci");
  assert.equal(sent.length, 1);
  const r = sent[0], all = JSON.stringify(r);
  assert.equal(r.app, "hsh"); assert.match(r.version, /alpha/); assert.equal(r.screen, "cal");
  assert.deepEqual(r.crumbs.slice(-2), ["go=home", "go=cal"], "the last taps, by name");
  assert.ok(!/marie|exemple|555/.test(all), "no email, no phone number: " + all);
  assert.match(r.message, /boom for \[email\] \[n\]/);
  await page.reload(); await page.waitForSelector("main h2"); await boom(page); await page.waitForTimeout(400);
  assert.equal(await page.locator(".crash").count(), 0, "the same bug isn't asked about twice in a day");
  await ctx.close();
});
