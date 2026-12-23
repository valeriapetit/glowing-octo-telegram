// The weekly source check (HSH-43): reading a page's own date, and what each answer means.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pageDate, verdict } from "../scripts/check-sources.mjs";

test("reads the page's own 'last updated' date in the usual forms", () => {
  assert.equal(pageDate('<meta name="dcterms.modified" title="W3CDTF" content="2025-10-15"/>'), "2025-10-15");
  assert.equal(pageDate('<script type="application/ld+json">{"dateModified": "2026-03-04T10:00"}</script>'), "2026-03-04");
  assert.equal(pageDate("<p>Dernière mise à jour&nbsp;: 20 mai 2026</p>"), "2026-05-20");
  assert.equal(pageDate("<p>Mise à jour : 1er août 2025</p>"), "2025-08-01");
  assert.equal(pageDate("<dt>Date de modification :</dt><dd><time>2024-11-29</time></dd>"), "2024-11-29");
  assert.equal(pageDate("<p>Last updated: March 3, 2026</p>"), "2026-03-03");
  assert.equal(pageDate("<p>Bonjour</p>"), null);
});

test("says what each answer means, without guessing", () => {
  const src = { url: "https://www.quebec.ca/a/b", page_updated: "2026-05-20" };
  assert.equal(verdict(src, { status: 200, finalUrl: "https://www.quebec.ca/a/b", date: "2026-05-20" }).level, "ok");
  assert.equal(verdict(src, { status: 200, finalUrl: "https://www.quebec.ca/a/b/", date: null }).level, "ok", "a trailing slash is not a move");
  assert.equal(verdict(src, { status: 200, finalUrl: "https://www.quebec.ca/a/b", date: "2026-11-02" }).level, "changed");
  assert.equal(verdict(src, { status: 200, finalUrl: "https://www.quebec.ca/c", date: null }).level, "moved");
  assert.equal(verdict(src, { status: 404 }).level, "broken");
  assert.equal(verdict(src, { status: 403 }).level, "unknown", "a site that refuses robots is not called broken");
  assert.equal(verdict(src, { error: "timeout" }).level, "unknown");
});
