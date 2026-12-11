-- Home Sweet Home — database, alpha 0.01
-- Paste this whole file into Supabase → SQL Editor → New query → Run. Then do the same with seed.sql.
-- Safe to run twice.

-- 1. Official sources: WHERE to find each rule, and when we last checked it. No copies of the text.
create table if not exists public.sources (
  id            text primary key,
  category      text not null default 'home',      -- 'home' = shown in the app, 'law' = watched for law changes
  topic_fr      text not null,
  topic_en      text not null,
  title         text not null,                     -- the page's own title
  url           text not null,
  owner         text not null,                     -- who publishes it
  lang          text,
  page_updated  date,                              -- the "last updated" date printed on the page
  last_checked  date not null,                     -- the day a person last checked it
  official      boolean not null default true
);

-- 2. Dates that come back every year (tax bills and instalments), each pointing to its sources.
create table if not exists public.yearly_reminders (
  id          text primary key,
  city        text,                                -- null = everyone, 'montreal', or 'other' (= not Montreal)
  month       int  not null check (month between 1 and 12),
  day         int  not null check (day between 1 and 31),
  approx      boolean not null default true,       -- "around this date, confirm on your bill"
  lead_days   int  not null default 21,            -- how many days ahead to start nudging
  title_fr    text not null, title_en text not null,
  nudge_fr    text not null, nudge_en text not null,
  source_ids  text[] not null default '{}'
);

-- 3. Each person's condo (one per person in 0.01).
create table if not exists public.homes (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null unique references auth.users(id) on delete cascade,
  name               text,
  city               text,
  purchase_date      date,
  first_home         boolean not null default true,
  mortgage_lender    text,
  mortgage_renewal   date,
  insurance_company  text,
  insurance_renewal  date,
  created_at         timestamptz not null default now()
);

-- 4. Each person's appliances and warranties.
create table if not exists public.appliances (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  kind          text,
  name          text,
  bought        date,
  warranty_end  date,
  note          text,
  created_at    timestamptz not null default now()
);
create index if not exists appliances_user_idx on public.appliances(user_id);

-- 5. The locks (Row Level Security). Turned on for every table.
alter table public.sources          enable row level security;
alter table public.yearly_reminders enable row level security;
alter table public.homes            enable row level security;
alter table public.appliances       enable row level security;

-- Only SIGNED-IN people may read sources and yearly dates, so nobody can download the
-- whole source map with the public key alone. Nobody can change them from the app
-- (you change them in the Supabase dashboard).
drop policy if exists "read sources" on public.sources;
create policy "read sources" on public.sources for select to authenticated using (true);
drop policy if exists "read yearly" on public.yearly_reminders;
create policy "read yearly" on public.yearly_reminders for select to authenticated using (true);

-- A signed-in person sees and changes ONLY their own home and appliances.
drop policy if exists "own home" on public.homes;
create policy "own home" on public.homes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own appliances" on public.appliances;
create policy "own appliances" on public.appliances for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.sources, public.yearly_reminders, public.homes, public.appliances from anon;
grant select on public.sources, public.yearly_reminders to authenticated;
grant select, insert, update, delete on public.homes, public.appliances to authenticated;
