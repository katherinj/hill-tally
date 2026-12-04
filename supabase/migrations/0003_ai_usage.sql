-- One row per AI explanation call, with its cost, so a daily spending cap can be enforced.
create table public.ai_usage (
  id bigint generated always as identity primary key,
  bill_id text not null,
  trigger text not null check (trigger in ('button', 'auto')),
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_usd numeric(10, 4) not null default 0,
  ok boolean not null default true,
  created_at timestamptz not null default now()
);
create index ai_usage_created_at on public.ai_usage (created_at);

-- Private: only the server (service role) reads or writes it.
alter table public.ai_usage enable row level security;
grant select, insert on public.ai_usage to service_role;
grant usage, select on all sequences in schema public to service_role;
