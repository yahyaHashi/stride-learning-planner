-- Supabase default privileges can grant service_role ALL on new tables.
-- Reset them explicitly before granting the connector's required operations.
revoke all on public.learning_connections, public.provider_module_completions, public.learning_xp_events from service_role;
grant select, insert on public.learning_connections, public.provider_module_completions, public.learning_xp_events to service_role;
grant update(status, module_completion_enabled, last_synced_at) on public.learning_connections to service_role;
grant update(retracted_at, retraction_reason) on public.provider_module_completions to service_role;
