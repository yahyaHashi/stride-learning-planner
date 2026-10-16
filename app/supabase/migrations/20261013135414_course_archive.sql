-- Archiving keeps study history and can be reversed by the owner.
-- The foundation migration already enforces totals against completed units.
alter table public.courses add column archived_at timestamptz;
