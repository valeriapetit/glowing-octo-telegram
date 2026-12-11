# What Home Sweet Home costs (HSH-56)

**Goal: $0 a month.** The only things ever paid for are the Claude plan (already paid, used for everything) and, later, one cheap web host shared by all the apps.

Free-tier limits change: re-check each line when you open a new app or every 6 months. Last reviewed: December 2026.

| Piece | Service | Plan | Cost | What could make it cost money | What to do then |
|---|---|---|---|---|---|
| Website | GitHub Pages | Free (public repo) | $0 | Nothing for a small app. Pages needs a public repo on the free GitHub plan. | Move to Cloudflare Pages (free, can send security headers). See HSH-54. |
| Database + sign-in | Supabase | Free | $0 | Free plan: **2 active projects per account**; a project with no activity for about a week gets **paused** (it wakes up when you press Restore). Limited emails per hour with the built-in sender. | Share one project between small apps (one schema each), or one free account per app. See HSH-55. |
| Sign-in emails | Supabase built-in sender | Free | $0 | Only a few emails per hour: fine for a handful of testers, not for launch. | A free tier from an email service (e.g. Resend or Brevo) plugged into Supabase → HSH-15. |
| Library | jsDelivr CDN | Free | $0 | None. | — |
| Bug reports | Jotform | Free (Starter) | $0 | Free plan caps forms and submissions per month. | Plenty for alpha. Watch the count in Jotform. |
| Task board | Jira (Atlassian) | Free (up to 10 users) | $0 | More than 10 people on the site. | Not expected. |
| Tests and checks | GitHub Actions | Free (public repo) | $0 | Public repos have free minutes. | — |
| Tips coming in | Interac e-Transfer | Your bank account | $0 to receive (most Canadian banks) | Some bank plans charge for e-Transfers. | Check your bank plan. |
| Tips coming in | PayPal | Personal account | PayPal takes a fee on each payment received | Every tip by PayPal. | That's why the app recommends Interac in Canada. |
| Domain name (optional, later) | Any registrar | — | about $15–25/year | Only if you want a custom address. | Optional; can wait until tips cover it. |

## Watch-outs

- **Supabase pausing:** during a quiet week, the free project pauses and the app shows "can't reach the database". Open supabase.com → your project → **Restore**. Long term: a weekly ping from GitHub Actions keeps it awake, but it would need the project's public address and key stored as a GitHub secret; ask Claude to set it up once Supabase is live.
- **Never** turn on a paid add-on "to try it": Supabase, Jotform and Atlassian all ask for a card first. No card = no surprise bill.
