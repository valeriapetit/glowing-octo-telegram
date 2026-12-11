# Home Sweet Home — roadmap (internal)

How a typical web developer gets a prototype in front of testers quickly: put it online first, lock down
the data, test automatically on every change, then invite a few people and listen.
Everything here stays at $0. Each line is one Jira task in the HSH space of VP Personal Roadmap; the headings are the epics (HSH-1 to HSH-8).
Board: https://trajet-alpha.atlassian.net/jira/software/projects/HSH/boards/3

Owner: **V** = Valeria (needs your sign-in), **C** = Claude.  Status: ✅ done · ⏳ next · ⬜ later

## Epic 1 — Put the test version online (this week)
| # | Task | Owner | Status |
|---|------|-------|--------|
| 1 | Push first version to GitHub (private repo) | C | ✅ |
| 2 | Put it online: GitHub Pages at https://valeriapetit.github.io/glowing-octo-telegram/ (branch `gh-pages`, updated with `scripts/publish-pages.sh`). Vercel stays an option | C | ✅ |
| 3 | Supabase: new project (Canada), run `schema.sql` then `seed.sql` | V | ⏳ |
| 4 | Put Supabase URL + public key in `app/config.js`, push | C | ⏳ (needs 3) |
| 5 | Supabase → Authentication → URL Configuration: Site URL + Redirect URLs = the live address | V | ⏳ (needs 3) |
| 6 | Sign in on your own phone, enter real dates, check from a second device | V | ⏳ |

## Epic 2 — Invite the first testers (friends)
| # | Task | Owner | Status |
|---|------|-------|--------|
| 7 | Email sign-in without Google: once there is a domain, set Resend (free plan) as Supabase's email sender (Supabase → Authentication → SMTP), key stored in Supabase settings only. Not built yet: for now the built-in sender only reaches the Supabase team | V + C | ⬜ (needs a domain) |
| 7b | "Continue with Google" sign-in; trial mode (data on the phone) for everyone else; trial data moves into the account on first sign-in; privacy page | C (code) + V (Google Cloud + Supabase settings) | ✅ code, alpha 0.05 · ⏳ your settings |
| 8 | Invite-only alpha: turn off open sign-ups in Supabase, invite friends by email from the dashboard | V | ⬜ |
| 9 | In-app feedback link (FR/EN) to the Jotform "Home Sweet Home — rapports / reports" form, like Trajet's; fills in version + device | C | ✅ |
| 9b | Jotform → Jira: each tester report creates a Jira issue automatically (Jotform Settings → Integrations → Jira) | V | ⏳ |
| 10 | Tester one-pager: what to try, how to report (from GUIDE.html "What to test") | C | ✅ draft in `docs/TESTERS.md` |
| 11 | Privacy notice FR/EN for Quebec's Law 25: what's collected, why, who's responsible, how to delete; mention that reports go to Jotform | C (draft) + V (approve) | ⏳ draft in `docs/PRIVACY-DRAFT.md`, waiting for your approval (HSH-20) |
| 12 | "Delete my data" button (removes home + appliances + account) | C | ✅ data; ⏳ account itself (see HSH-21) |

## Epic 3 — Testing on every change (smoke tests)
| # | Task | Owner | Status |
|---|------|-------|--------|
| 13 | Smoke test: open on a simulated iPhone/Pixel, click every screen, no errors, installable | C | ✅ `tests/smoke.test.mjs` |
| 14 | Privacy test: two pretend users can't see or change each other's data; public key reads nothing | C | ✅ `tests/rls.test.mjs` |
| 15 | Run both on every push (GitHub Actions) | C | ✅ `.github/workflows/test.yml` |
| 16 | After each publish, run the smoke test against the live address (`SMOKE_URL=…`) | C | ✅ `.github/workflows/live.yml` checks the GitHub Pages address after each publish and every Monday |
| 17 | Real-device check: install on your iPhone; borrow one Android phone | V | ⬜ |

## Epic 4 — Security and pen tests
| # | Task | Owner | Status |
|---|------|-------|--------|
| 18 | Protective headers (no framing, strict content rules, no search indexing) in `app/vercel.json` | C | ✅ |
| 19 | Source map readable only when signed in (no bulk download with the public key) | C | ✅ |
| 20 | Supabase Security Advisor (Dashboard → Advisors): fix every warning | V + C | ⬜ (needs 3) |
| 21 | Pen test, automated: OWASP ZAP baseline scan against the Vercel address (free, passive) | C | ⬜ (needs 2) |
| 22 | Pen test, by hand: try another user's data through the API, sign-in link reuse/expiry, email spam via sign-in form, rate limits | C | ⬜ (needs 3) |
| 23 | Header grade check (Mozilla Observatory) — aim for A | C | ⬜ (needs 2) |
| 24 | GitHub: turn on Dependabot alerts and secret scanning push protection | V | ⬜ |

## Epic 5 — Keep the code from being copied easily
Honest limit: a browser must download a web page's code to run it, so anyone determined can read it
(the same is true of every website). What we can do is keep everything valuable off the web and make copying effortful.
| # | Task | Owner | Status |
|---|------|-------|--------|
| 25 | Repository made public on Dec 11, 2026 for GitHub Pages: code, tests, database setup and roadmap are now readable by anyone. Consider moving back to private + Vercel before strangers use it | V | ⚠️ |
| 26 | Only the `app/` folder is published: database files, tests, guide and roadmap never go online | C | ✅ |
| 27 | Ask search engines and AI crawlers not to index or copy (`robots.txt`, `X-Robots-Tag`) | C | ✅ |
| 28 | Minify the app on each deploy (one-line build step) so the published code is hard to reuse | C | ⬜ |
| 29 | Copyright notice + "all rights reserved" licence in the repo and footer | C | ✅ |
| 30 | Keep valuable logic server-side as it grows (weekly source check, summaries) | C | ⬜ |

## Epic 6 — After the first testers (from the original plan)
| # | Task | Owner | Status |
|---|------|-------|--------|
| 31 | Email reminders (Supabase scheduled function + free email sender) | C | ⬜ |
| 32 | Photo log with IDs (HSH-0001) | C | ⬜ |
| 33 | Renovation log | C | ⬜ |
| 34 | Weekly official-source check: page date → fingerprint → free model summary → your approval before going live | C | ⬜ |
| 35 | iPhone / iPad app | C | ⬜ |
| 36 | Monthly check-ups (12, FR/EN, written for condos in Quebec's climate) replace the 4 seasonal ones | C | ✅ |

## Epic 7 — Syndicate general assemblies (assemblée des copropriétaires)
Goal: never walk into the annual meeting unprepared. Keep the meeting dates and a running list of points to raise, with reminders before and during the meeting.

| # | Task | Owner | Status |
|---|------|-------|--------|
| 37 | "Assemblées" screen: add a meeting (date, time, place or video link, annual or special) | C | ✅ alpha 0.04 |
| 38 | "Points to raise" list: add a point any time of year (e.g. water stain in the hallway, ask about the contingency fund study), tick it as "raised" and note the answer | C | ✅ alpha 0.04 |
| 39 | Calendar reminders: when the notice arrives (about 10 days before, the legal minimum notice), 2 days before ("review your points"), and on the day (shows the open points list) | C | ✅ alpha 0.04 |
| 40 | Suggested points the app proposes: maintenance log (carnet d'entretien), contingency fund study, budget and fee increase, insurance deductibles, upcoming work | C | ✅ alpha 0.04 |
| 41 | Official sources for the rules (Civil Code articles on the assembly and notice, Bill 16 / Law 2019-28 obligations), each with a "last checked" date | C | ⏳ links to the official condo page + LégisQuébec; exact Civil Code article links to add (HSH-50) |
| 42 | After the meeting: note decisions, link the minutes (procès-verbal) received, and carry unanswered points to the next meeting | C | ✅ alpha 0.04 |
| 43 | Database: `meetings` and `meeting_points` tables, each person sees only their own (privacy test added to `rls.test.mjs`) | C | ✅ alpha 0.04 |

## Epic 8 — Tips and keeping costs near $0 (shared by all apps)
Goal: many small, useful apps, paid for by tips. Only paid items: the Claude plan, and later maybe one cheap host for everything.

| # | Task | Owner | Status |
|---|------|-------|--------|
| 44 | Tip jar in Home Sweet Home, same as Trajet's (amounts, links, wording, privacy line) | C | ✅ alpha 0.04 |
| 45 | Free hosting that allows private code and tips: Cloudflare Pages free plan with a private repo (GitHub Pages needs a public repo on the free plan; Vercel's free plan is for non-commercial use) | V + C | ⬜ |
| 46 | Supabase free plan allows only 2 active projects: share one Supabase project across apps (one schema per app), or keep small apps account-free (data stays on the phone) | C | ⬜ |
| 47 | One page listing every app, what it costs per month (target $0) and tips received | C | ⏳ `docs/COSTS.md` for Home Sweet Home; tips column when tips arrive |
