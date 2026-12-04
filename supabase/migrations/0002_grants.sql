-- Newer Supabase projects don't grant API roles access to tables created in SQL.
-- HillTally reads and writes only from the server, with the service-role key.
grant usage on schema public to service_role;
grant select, insert, update, delete on
  public.bill_explanations,
  public.zip_districts,
  public.bill_snapshots,
  public.ingest_runs
to service_role;
grant usage, select on all sequences in schema public to service_role;
