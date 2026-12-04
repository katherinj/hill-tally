-- Hilltally initial schema. Apply with `supabase db push` or paste into the SQL editor.
-- No user accounts: these tables hold shared, public civic data written only by the server.

create extension if not exists "pgcrypto";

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
alter table public.bill_explanations enable row level security;
alter table public.zip_districts enable row level security;
alter table public.bill_snapshots enable row level security;
alter table public.ingest_runs enable row level security;

create policy "public read explanations" on public.bill_explanations for select using (true);
create policy "public read zip" on public.zip_districts for select using (true);
create policy "public read snapshots" on public.bill_snapshots for select using (true);
-- ingest_runs: service role only (no policies).
