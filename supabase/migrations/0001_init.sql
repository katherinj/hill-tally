-- Hilltally initial schema. Apply with `supabase db push` or paste into the SQL editor.

create extension if not exists "pgcrypto";

-- ── Profiles ──────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  locale text not null default 'en' check (locale in ('en', 'es')),
  zip text check (zip ~ '^[0-9]{5}$'),
  state char(2),
  district smallint,
  notify_email boolean not null default true,
  notify_frequency text not null default 'weekly' check (notify_frequency in ('off', 'daily', 'weekly')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, locale)
  values (new.id, new.raw_user_meta_data ->> 'name', coalesce(new.raw_user_meta_data ->> 'locale', 'en'));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Follows (saved bills, members, topics) ────────────────────────────────
create table public.follows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entity_type text not null check (entity_type in ('bill', 'member', 'topic')),
  entity_id text not null,          -- bill: "119-hr-1234", member: bioguide id, topic: policy area
  label text,                       -- cached display label, e.g. "H.R. 1234"
  created_at timestamptz not null default now(),
  unique (user_id, entity_type, entity_id)
);
create index follows_entity_idx on public.follows (entity_type, entity_id);

-- ── Notifications ─────────────────────────────────────────────────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('bill_action', 'bill_vote', 'member_vote', 'system')),
  entity_type text,
  entity_id text,
  payload jsonb not null default '{}',  -- localized strings are rendered client-side from payload
  source_url text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- ── AI explanations (grounded, auditable) ─────────────────────────────────
create table public.bill_explanations (
  id uuid primary key default gen_random_uuid(),
  bill_id text not null,                -- "119-hr-1234"
  locale text not null check (locale in ('en', 'es')),
  body jsonb not null,                  -- { summary, whyItMatters, keyProvisions[] }
  grounded_on text not null check (grounded_on in ('crs_summary', 'bill_text')),
  source_hash text not null,            -- sha256 of the source text used; regenerate when it changes
  model text not null,
  prompt_version text not null,
  reviewed_at timestamptz,              -- set when a human has reviewed it
  created_at timestamptz not null default now(),
  unique (bill_id, locale, source_hash)
);

-- ── Reference & ingest tables ─────────────────────────────────────────────
create table public.zip_districts (
  zcta char(5) not null,
  state char(2) not null,
  district smallint not null,           -- 0 = at-large
  land_share numeric(6, 5) not null,    -- share of the ZCTA's land area in this district
  congress smallint not null default 119,
  primary key (zcta, state, district, congress)
);

create table public.bill_snapshots (
  bill_id text primary key,
  latest_action_date date,
  latest_action_text text,
  status text,
  updated_at timestamptz not null default now()
);

create table public.ingest_runs (
  id bigint generated always as identity primary key,
  source text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  rows_written integer,
  error text
);

-- ── Row level security ────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.notifications enable row level security;
alter table public.bill_explanations enable row level security;
alter table public.zip_districts enable row level security;
alter table public.bill_snapshots enable row level security;
alter table public.ingest_runs enable row level security;

create policy "own profile read"   on public.profiles for select using (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);

create policy "own follows" on public.follows for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own notifications read" on public.notifications for select using (auth.uid() = user_id);
create policy "own notifications mark read" on public.notifications for update using (auth.uid() = user_id);

create policy "public read explanations" on public.bill_explanations for select using (true);
create policy "public read zip" on public.zip_districts for select using (true);
create policy "public read snapshots" on public.bill_snapshots for select using (true);
-- ingest_runs: service role only (no policies).
