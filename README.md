# Home Sweet Home (alpha)

> ⚠️ **Alpha prototype.** Things will break and dates are reminders, not legal advice — always check the official source linked on each reminder.
> Found a bug or have an idea? Use **🐞** at the bottom of the app.

Current version: **alpha 0.19** (shown at the bottom of the app and added to every report).

Webapp to help first-time homebuyers: a companion for first-time condo owners in Quebec (French first, English).
Open `GUIDE.html` for the picture-book version.

- `app/` — the whole website (plain HTML/CSS/JS, no build). Vercel serves this folder.
  - `config.js` — Supabase address + public anon key. Empty = demo mode (data stays on the device).
  - `seed.js` — official sources (address + last-checked date) and yearly dates.
  - `i18n.js` — every sentence, in French and English.
- `supabase/schema.sql` — tables and privacy locks (Row Level Security). Run first.
- `supabase/seed.sql` — starter data, made by `npm run seed`. Run second.
- `tests/` — smoke test (clicks through the app on a simulated phone) and privacy test (database locks). Run with `npm install` then `npm test`; GitHub runs them on every push.
- `ROADMAP.md` — internal to-dos, mirrored in Jira.
