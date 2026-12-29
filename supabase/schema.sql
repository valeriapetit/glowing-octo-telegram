-- Home Sweet Home — database (team, renovations, close-my-account and crash reports included; safe to re-run)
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

-- 4a. Buying quest (alpha 0.07): where you are ('buying' = no keys yet, 'owner') and the steps you ticked.
alter table public.homes add column if not exists stage text check (stage in ('buying', 'owner'));
alter table public.homes add column if not exists journey text[] not null default '{}';

-- 4b. Condo owners' meetings (assemblées) and the points each person wants to raise (alpha 0.04).
create table if not exists public.meetings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null default 'annual' check (kind in ('annual', 'special')),
  date        date not null,
  time        text,
  place       text,
  notes       text,                                -- written after the meeting
  created_at  timestamptz not null default now()
);
create index if not exists meetings_user_idx on public.meetings(user_id);
create table if not exists public.meeting_points (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  meeting_id  uuid references public.meetings(id) on delete set null,  -- the meeting where it was raised
  text        text not null check (length(text) <= 300),
  raised      boolean not null default false,       -- not raised yet = carries over to the next meeting
  answer      text,
  created_at  timestamptz not null default now()
);
create index if not exists meeting_points_user_idx on public.meeting_points(user_id);
-- HSH-69: your team, the pros you meet along the way. Name, role, a way to reach them; no notes on purpose.
create table if not exists public.associates (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null check (role in ('realtor','mortgage','banker','inspector','notary','insurer','manager','contractor')),
  name        text not null check (length(name) between 1 and 100),
  phone       text check (length(phone) <= 40),
  email       text check (length(email) <= 200),
  created_at  timestamptz not null default now()
);
create index if not exists associates_user_idx on public.associates(user_id);

-- Renovation log (HSH-42): what was done, when, by whom, for how much.
create table if not exists public.renovations (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null check (length(title) between 1 and 120),
  done_on     date,
  who         text check (length(who) <= 100),
  cost        numeric(10,2) check (cost >= 0 and cost < 100000000),
  note        text check (length(note) <= 1000),
  created_at  timestamptz not null default now()
);
create index if not exists renovations_user_idx on public.renovations(user_id);

-- 5. The locks (Row Level Security). Turned on for every table.
alter table public.sources          enable row level security;
alter table public.yearly_reminders enable row level security;
alter table public.homes            enable row level security;
alter table public.appliances       enable row level security;
alter table public.meetings         enable row level security;
alter table public.meeting_points   enable row level security;
alter table public.associates       enable row level security;
alter table public.renovations      enable row level security;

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

drop policy if exists "own meetings" on public.meetings;
create policy "own meetings" on public.meetings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- A point can only be linked to one of your OWN meetings.
drop policy if exists "own team" on public.associates;
create policy "own team" on public.associates for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own renovations" on public.renovations;
create policy "own renovations" on public.renovations for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own points" on public.meeting_points;
create policy "own points" on public.meeting_points for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (meeting_id is null or exists (
    select 1 from public.meetings m where m.id = meeting_id and m.user_id = (select auth.uid()))));

revoke all on public.sources, public.yearly_reminders, public.homes, public.appliances, public.meetings, public.meeting_points, public.associates, public.renovations from anon;
grant select on public.sources, public.yearly_reminders to authenticated;
grant select, insert, update, delete on public.homes, public.appliances, public.meetings, public.meeting_points, public.associates, public.renovations to authenticated;

-- HSH-21: "Close my account". Deletes the signed-in person's own sign-in record, and with it every
-- row above (on delete cascade). It can only ever touch the caller's own id; nobody signed out can run it.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = (select auth.uid());
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- Anonymous feedback and use counts (shared by Home Sweet Home and Trajet) ----------
-- A 👍/👎 or a "the app was opened today" tick. No account, no device, no time of day, no free text:
-- only which app, which version, which screen, and the day. The apps can add a row; nobody can read
-- the rows back through the apps (only the owner, in the Supabase dashboard).
create table if not exists public.feedback_events (
  id bigint generated always as identity primary key,
  app text not null check (app in ('hsh', 'trajet')),
  version text not null check (char_length(version) between 1 and 20),
  screen text not null check (screen ~ '^[a-z0-9_/-]{1,40}$'),
  kind text not null check (kind in ('vote', 'use')),
  vote smallint check ((kind = 'vote' and vote is not null and vote in (-1, 1)) or (kind = 'use' and vote is null)),
  day date not null default current_date check (day between current_date - 1 and current_date + 1)
);
alter table public.feedback_events enable row level security;
drop policy if exists "anyone can add one" on public.feedback_events;
create policy "anyone can add one" on public.feedback_events for insert to anon, authenticated with check (true);
revoke all on public.feedback_events from anon, authenticated;
grant insert (app, version, screen, kind, vote, day) on public.feedback_events to anon, authenticated;

-- ---------- Crash reports (HSH-73), shared by Home Sweet Home and Trajet ----------
-- Private: only the crash-report Edge Function (service role) writes, through record_crash().
-- One row per bug per app per day, with a count. A nightly job files them in Jira (filed_as).
create table if not exists public.crash_reports (
  id        bigint generated always as identity primary key,
  app       text not null check (app in ('hsh', 'trajet')),
  sig       text not null check (sig ~ '^[a-z0-9]{1,10}$'),
  day       date not null default current_date,
  version   text check (char_length(version) <= 20),
  screen    text check (char_length(screen) <= 40),
  message   text check (char_length(message) <= 400),
  stack     text check (char_length(stack) <= 1800),
  device    text check (char_length(device) <= 120),
  lang      text check (char_length(lang) <= 5),
  crumbs    text check (char_length(crumbs) <= 400),
  seen      integer not null default 1,
  first_at  timestamptz not null default now(),
  last_at   timestamptz not null default now(),
  filed_as  text,
  unique (app, sig, day)
);
alter table public.crash_reports enable row level security; -- no policy: the apps can't read or write it
revoke all on public.crash_reports from anon, authenticated;

create or replace function public.record_crash(p_app text, p_sig text, p_version text, p_screen text, p_message text,
  p_stack text, p_device text, p_lang text, p_crumbs text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  -- safety cap: at most 200 different bugs a day across both apps
  if (select count(*) from public.crash_reports where day = current_date) >= 200
     and not exists (select 1 from public.crash_reports where app = p_app and sig = p_sig and day = current_date) then
    return 'full';
  end if;
  insert into public.crash_reports (app, sig, version, screen, message, stack, device, lang, crumbs)
  values (p_app, p_sig, left(p_version,20), left(p_screen,40), left(p_message,400), left(p_stack,1800), left(p_device,120), left(p_lang,5), left(p_crumbs,400))
  on conflict (app, sig, day) do update set seen = public.crash_reports.seen + 1, last_at = now(), version = excluded.version;
  return 'ok';
end $$;
revoke all on function public.record_crash(text, text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_crash(text, text, text, text, text, text, text, text, text) to service_role;
