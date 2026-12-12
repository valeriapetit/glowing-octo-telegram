// Tip jar: amounts, PayPal link, Interac e-Transfer address (hidden until "Show"), thank-you.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { chromium, devices } from "playwright";
import { serve } from "./serve.mjs";

const local = await serve();
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
after(async () => { await browser.close(); local.close(); });

async function open() {
  const ctx = await browser.newContext({ ...devices["iPhone 13"], permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  await page.goto(local.url);
  await page.waitForSelector("#tip", { state: "attached" });
  await page.click("#tipD summary"); // the jar is one line in the footer until tapped (HSH-68)
  return { ctx, page };
}

test("amounts change the PayPal button and the link", async () => {
  const { ctx, page } = await open();
  assert.match(await page.textContent("#payPP"), /PayPal 3 \$/);
  await page.click('#tip [data-amt="5"]');
  assert.match(await page.textContent("#payPP"), /PayPal 5 \$/);
  await page.fill("#amtC", "7.5");
  assert.match(await page.textContent("#payPP"), /PayPal 7,50 \$/);
  await page.click("#payPP");
  const opened = await page.evaluate(() => window.__opened);
  assert.equal(opened.length, 1);
  assert.match(opened[0], /^https:\/\/paypal\.me\/[A-Za-z0-9]+\/7\.50CAD$/);
  await ctx.close();
});

test("the e-Transfer address stays hidden until Show, then copies", async () => {
  const { ctx, page } = await open();
  assert.equal(await page.isVisible("#etp"), false);
  await page.click("#payET");
  assert.equal(await page.textContent("#etMail"), "••••••@••••••");
  assert.equal(await page.locator("#tip").innerHTML().then(h => /@gmail|@[a-z]+\.[a-z]+/.test(h.replace("••••••@••••••", ""))), false, "address not in the page before Show");
  await page.click("#cpMail");
  assert.match(await page.textContent("#etMail"), /^[^@\s]+@[^@\s]+\.[^@\s]+$/);
  await page.click("#cpMail");
  await page.waitForFunction(() => /Copié|Sélectionné/.test(document.querySelector("#cpMail")?.textContent || ""));
  await ctx.close();
});

test("English labels", async () => {
  const { ctx, page } = await open();
  await page.click("#lang");
  assert.match(await page.textContent("#tip h3"), /Tip jar/);
  assert.match(await page.textContent("#payET"), /Interac e-Transfer/);
  await ctx.close();
});
