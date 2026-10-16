-- Approved server connectors only. No provider credentials or raw payloads belong here.
create table public.learning_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('coursera', 'udemy')),
  external_account_id text not null check (length(trim(external_account_id)) between 1 and 300),
  status text not null default 'disconnected' check (status in ('connected', 'paused', 'error', 'disconnected')),
  module_completion_enabled boolean not null default false,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, provider),
  unique (provider, external_account_id),
  unique (id, user_id)
);

create table public.provider_module_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  connection_id uuid not null,
  course_id uuid,
  external_course_id text not null check (length(trim(external_course_id)) between 1 and 300),
  external_module_id text not null check (length(trim(external_module_id)) between 1 and 300),
  module_title text not null check (length(trim(module_title)) between 1 and 300),
  completed_at timestamptz not null,
  recorded_at timestamptz not null default now(),
  retracted_at timestamptz,
  retraction_reason text check (length(trim(retraction_reason)) between 1 and 500),
  foreign key (connection_id, user_id) references public.learning_connections(id, user_id) on delete cascade,
  foreign key (course_id, user_id) references public.courses(id, user_id) on delete set null (course_id),
  unique (connection_id, external_course_id, external_module_id),
  unique (id, user_id),
  check ((retracted_at is null) = (retraction_reason is null))
);
create index provider_module_completions_course_owner on public.provider_module_completions(course_id, user_id);
create index provider_module_completions_owner_date on public.provider_module_completions(user_id, completed_at desc);

-- Separate from legacy session XP until ranking eligibility/timezone rules are agreed.
create table public.learning_xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  completion_id uuid not null,
  kind text not null check (kind in ('module_completed', 'module_completion_reversed')),
  points smallint not null,
  rule_version text not null default 'verified-module-v1' check (rule_version = 'verified-module-v1'),
  awarded_at timestamptz not null default now(),
  foreign key (completion_id, user_id) references public.provider_module_completions(id, user_id) on delete cascade,
  unique (completion_id, kind),
  check ((kind = 'module_completed' and points = 5) or (kind = 'module_completion_reversed' and points = -5))
);
create index learning_xp_events_owner_date on public.learning_xp_events(user_id, awarded_at desc);

alter table public.learning_connections enable row level security;
alter table public.provider_module_completions enable row level security;
alter table public.learning_xp_events enable row level security;
revoke all on public.learning_connections, public.provider_module_completions, public.learning_xp_events from public, anon, authenticated;
grant select on public.learning_connections, public.provider_module_completions, public.learning_xp_events to authenticated;
grant select, insert, update on public.learning_connections, public.provider_module_completions to service_role;
grant select, insert on public.learning_xp_events to service_role;
grant select on public.courses to service_role;
create policy connection_owner_read on public.learning_connections for select to authenticated using (user_id = (select auth.uid()));
create policy module_completion_owner_read on public.provider_module_completions for select to authenticated using (user_id = (select auth.uid()));
create policy xp_event_owner_read on public.learning_xp_events for select to authenticated using (user_id = (select auth.uid()));

-- Caller must first validate provider authorization, learner mapping and true module semantics.
-- A course percentage, typed topic, watched lecture or certificate is not a module event.
create function public.record_provider_module(
  p_connection_id uuid, p_course_id uuid, p_external_course_id text,
  p_external_module_id text, p_module_title text, p_completed_at timestamptz
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  connection public.learning_connections%rowtype;
  completion public.provider_module_completions%rowtype;
begin
  select * into connection from public.learning_connections where id = p_connection_id for update;
  if not found or connection.status <> 'connected' or not connection.module_completion_enabled then
    raise exception 'An approved module-capable connection is required';
  end if;
  if p_completed_at is null or p_completed_at > now() or p_completed_at < '2000-01-01'::timestamptz then
    raise exception 'Invalid module completion time';
  end if;
  if not exists (select 1 from public.courses where id = p_course_id and user_id = connection.user_id
    and lower(trim(platform)) = connection.provider) then
    raise exception 'Course must belong to the connected learner and provider';
  end if;
  update public.learning_connections set last_synced_at = now() where id = connection.id;
  -- Normalize surrounding whitespace so a retry cannot manufacture a new identity.
  select * into completion from public.provider_module_completions where connection_id = p_connection_id
    and external_course_id = trim(p_external_course_id) and external_module_id = trim(p_external_module_id);
  if found then
    if completion.retracted_at is not null then raise exception 'Completion was retracted; manual review is required'; end if;
    return completion.id;
  end if;
  insert into public.provider_module_completions(user_id, connection_id, course_id, external_course_id,
    external_module_id, module_title, completed_at)
  values (connection.user_id, connection.id, p_course_id, trim(p_external_course_id), trim(p_external_module_id),
    trim(p_module_title), p_completed_at) returning * into completion;
  insert into public.learning_xp_events(user_id, completion_id, kind, points)
    values (connection.user_id, completion.id, 'module_completed', 5);
  return completion.id;
end;
$$;

-- Corrections are append-only XP reversals, never deletion/re-award of the source event.
create function public.retract_provider_module(p_completion_id uuid, p_reason text)
returns void language plpgsql security invoker set search_path = '' as $$
declare completion public.provider_module_completions%rowtype;
begin
  if p_reason is null or length(trim(p_reason)) not between 1 and 500 then raise exception 'A correction reason is required'; end if;
  select * into completion from public.provider_module_completions where id = p_completion_id for update;
  if not found then raise exception 'Unknown module completion'; end if;
  if completion.retracted_at is not null then return; end if;
  update public.provider_module_completions set retracted_at = now(), retraction_reason = trim(p_reason) where id = completion.id;
  insert into public.learning_xp_events(user_id, completion_id, kind, points)
    values (completion.user_id, completion.id, 'module_completion_reversed', -5);
end;
$$;
revoke all on function public.record_provider_module(uuid, uuid, text, text, text, timestamptz),
  public.retract_provider_module(uuid, text) from public, anon, authenticated;
grant execute on function public.record_provider_module(uuid, uuid, text, text, text, timestamptz),
  public.retract_provider_module(uuid, text) to service_role;

-- Narrow owner action: stop ingestion without granting clients connection write access.
create function private.disconnect_learning_connection(p_connection_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in to disconnect a learning platform'; end if;
  update public.learning_connections set status = 'disconnected', module_completion_enabled = false
    where id = p_connection_id and user_id = auth.uid();
  if not found then raise exception 'Connection unavailable'; end if;
end;
$$;
revoke all on function private.disconnect_learning_connection(uuid) from public, anon;
grant execute on function private.disconnect_learning_connection(uuid) to authenticated;
create function public.disconnect_learning_connection(p_connection_id uuid)
returns void language sql security invoker set search_path = '' as $$
  select private.disconnect_learning_connection(p_connection_id);
$$;
revoke all on function public.disconnect_learning_connection(uuid) from public, anon;
grant execute on function public.disconnect_learning_connection(uuid) to authenticated;
