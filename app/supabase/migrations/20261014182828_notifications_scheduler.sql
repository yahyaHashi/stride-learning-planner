-- Supabase Cron executes the private database function even when nobody has Stride open.
-- Kept separate from the core migration so the embedded PGlite test database can
-- exercise notification rules without the hosted pg_cron extension.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
select cron.schedule(
  'stride-due-notifications',
  '* * * * *',
  'select private.enqueue_due_notifications();'
);
