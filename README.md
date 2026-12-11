# Home Sweet Home — alpha 0.01

Webapp to help first-time homebuyers: a companion for first-time condo owners in Quebec (French first, English).
Open `GUIDE.html` for the picture-book version.

- `app/` — the whole website (plain HTML/CSS/JS, no build). Vercel serves this folder.
  - `config.js` — Supabase address + public anon key. Empty = demo mode (data stays on the device).
  - `seed.js` — official sources (address + last-checked date) and yearly dates.
  - `i18n.js` — every sentence, in French and English.
- `supabase/schema.sql` — tables and privacy locks (Row Level Security). Run first.
- `supabase/seed.sql` — starter data, made by `node scripts/make-seed-sql.mjs`. Run second.
