-- Initial PostgreSQL foundation. User data starts empty; no sample records.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Learner' check (length(trim(display_name)) between 1 and 60),
  timezone text not null default 'Africa/Mogadishu',
  weekly_goal_minutes integer not null default 150 check (weekly_goal_minutes between 15 and 3000),
  onboarding_step integer not null default 0 check (onboarding_step between 0 and 4),
  interests text[] not null default '{}',
  created_at timestamptz not null default now()
);
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  platform text not null check (length(trim(platform)) between 1 and 80),
  url text not null check (url ~ '^https?://' and length(url) <= 2000),
  total_units integer not null check (total_units between 1 and 10000),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index courses_user_idx on public.courses(user_id);
create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null,
  topic text not null check (length(trim(topic)) between 1 and 200),
  scheduled_at timestamptz not null,
  planned_minutes integer not null check (planned_minutes between 1 and 480),
  completed_at timestamptz,
  completed_date date,
  actual_minutes integer not null default 0 check (actual_minutes between 0 and 480),
  completed_units integer not null default 0 check (completed_units between 0 and 10000),
  reflection text not null default '' check (length(reflection) <= 2000),
  created_at timestamptz not null default now(),
  foreign key (course_id, user_id) references public.courses(id, user_id) on delete cascade,
  check ((completed_at is null and completed_date is null and actual_minutes = 0 and completed_units = 0)
    or (completed_at is not null and completed_date is not null and actual_minutes >= 1))
);
create index sessions_user_schedule_idx on public.study_sessions(user_id, scheduled_at);
create index sessions_course_idx on public.study_sessions(course_id, user_id);
create function private.validate_course_total() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.total_units < (select coalesce(sum(completed_units), 0) from public.study_sessions where course_id = new.id and completed_at is not null) then
    raise exception 'Course total cannot be less than completed units';
  end if;
  return new;
end;
$$;
create trigger course_total_progress before update of total_units on public.courses
  for each row execute function private.validate_course_total();
create table public.rest_days (
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  week_start date not null,
  primary key (user_id, week_start),
  check (week_start = date_trunc('week', date::timestamp)::date)
);
create table public.circles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(trim(name)) between 3 and 80),
  topic text not null check (length(trim(topic)) between 1 and 60),
  description text not null default '' check (length(description) <= 400),
  visibility text not null default 'private' check (visibility in ('public', 'private')),
  created_at timestamptz not null default now()
);
create index circles_owner_idx on public.circles(owner_id);
create table public.circle_members (
  circle_id uuid not null references public.circles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index circle_members_user_idx on public.circle_members(user_id, circle_id);
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid,
  body text not null check (length(trim(body)) between 1 and 4000),
  kind text not null default 'discussion' check (kind in ('discussion', 'check-in', 'goal')),
  created_at timestamptz not null default now(),
  unique (id, circle_id),
  foreign key (parent_id, circle_id) references public.posts(id, circle_id) on delete cascade
);
create index posts_circle_time_idx on public.posts(circle_id, created_at desc);
create index posts_user_idx on public.posts(user_id);
create index posts_parent_idx on public.posts(parent_id, circle_id);
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  kind text not null check (kind in ('link', 'note', 'file')),
  content text not null check (length(content) between 1 and 20000),
  created_at timestamptz not null default now(),
  check (kind <> 'link' or content ~ '^https?://'),
  check (kind <> 'file' or content like circle_id::text || '/' || user_id::text || '/%')
);
create index resources_circle_time_idx on public.resources(circle_id, created_at desc);
create index resources_user_idx on public.resources(user_id);

create function private.create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id) values (new.id);
  return new;
end;
$$;
create trigger auth_user_profile after insert on auth.users for each row execute function private.create_profile();
-- Supports existing Auth users when the migration is applied to a new app schema.
insert into public.profiles(id) select id from auth.users on conflict (id) do nothing;

create function private.validate_profile_timezone() returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Invalid timezone';
  end if;
  return new;
end;
$$;
create trigger profile_timezone before insert or update of timezone on public.profiles
  for each row execute function private.validate_profile_timezone();

-- The helper bypasses membership RLS to avoid recursive policy evaluation.
-- It can answer only for the authenticated caller; no arbitrary user parameter.
create function private.is_circle_member(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.circle_members where circle_id = target and user_id = (select auth.uid()))
    or exists (select 1 from public.circles where id = target and owner_id = (select auth.uid()));
$$;
create function private.add_circle_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.circle_members(circle_id, user_id) values (new.id, new.owner_id);
  return new;
end;
$$;
create trigger circle_owner_member after insert on public.circles for each row execute function private.add_circle_owner();
revoke all on all functions in schema private from public;
grant execute on function private.is_circle_member(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.study_sessions enable row level security;
alter table public.rest_days enable row level security;
alter table public.circles enable row level security;
alter table public.circle_members enable row level security;
alter table public.posts enable row level security;
alter table public.resources enable row level security;

-- Explicit grants also protect server-computed fields from direct SDK writes.
revoke all on public.profiles, public.courses, public.study_sessions, public.rest_days,
  public.circles, public.circle_members, public.posts, public.resources from anon, authenticated;
grant select on public.profiles to authenticated;
grant update(display_name, timezone, weekly_goal_minutes, onboarding_step, interests) on public.profiles to authenticated;
grant select, insert, update, delete on public.courses, public.circles, public.posts, public.resources to authenticated;
grant select, delete on public.study_sessions to authenticated;
grant insert(id, user_id, course_id, topic, scheduled_at, planned_minutes) on public.study_sessions to authenticated;
grant update(topic, scheduled_at, planned_minutes) on public.study_sessions to authenticated;
grant select on public.rest_days, public.circle_members to authenticated;

create policy own_profile_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy own_profile_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy own_courses on public.courses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_sessions_read on public.study_sessions for select to authenticated using (user_id = (select auth.uid()));
create policy own_sessions_insert on public.study_sessions for insert to authenticated with check (user_id = (select auth.uid()));
create policy own_pending_sessions_update on public.study_sessions for update to authenticated
  using (user_id = (select auth.uid()) and completed_at is null) with check (user_id = (select auth.uid()) and completed_at is null);
create policy own_pending_sessions_delete on public.study_sessions for delete to authenticated
  using (user_id = (select auth.uid()) and completed_at is null);
create policy own_rests_read on public.rest_days for select to authenticated using (user_id = (select auth.uid()));
create policy circles_read on public.circles for select to authenticated
  using (visibility = 'public' or private.is_circle_member(id));
create policy circles_create on public.circles for insert to authenticated with check (owner_id = (select auth.uid()));
create policy circles_update on public.circles for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy circles_delete on public.circles for delete to authenticated using (owner_id = (select auth.uid()));
create policy members_read on public.circle_members for select to authenticated using (private.is_circle_member(circle_id));
create policy posts_read on public.posts for select to authenticated using (private.is_circle_member(circle_id));
create policy posts_create on public.posts for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy posts_update on public.posts for update to authenticated
  using (user_id = (select auth.uid()) and private.is_circle_member(circle_id))
  with check (user_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy posts_delete on public.posts for delete to authenticated
  using (user_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy resources_read on public.resources for select to authenticated using (private.is_circle_member(circle_id));
create policy resources_write on public.resources for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy resources_update on public.resources for update to authenticated
  using (user_id = (select auth.uid()) and private.is_circle_member(circle_id))
  with check (user_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy resources_delete on public.resources for delete to authenticated
  using (user_id = (select auth.uid()) and private.is_circle_member(circle_id));

create function public.join_circle(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  -- Serialize with visibility changes: a private circle cannot be joined by guessing its ID.
  perform 1 from public.circles where id = target and visibility = 'public' for update;
  if not found then raise exception 'Circle is unavailable'; end if;
  insert into public.circle_members(circle_id, user_id) values (target, auth.uid()) on conflict do nothing;
end;
$$;
create function public.leave_circle(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if exists (select 1 from public.circles where id = target and owner_id = auth.uid()) then
    raise exception 'The owner must retain circle membership';
  end if;
  delete from public.circle_members where circle_id = target and user_id = auth.uid();
end;
$$;

create function public.complete_session(target uuid, minutes integer, units integer, note text default '')
returns public.study_sessions language plpgsql security definer set search_path = '' as $$
declare
  session_row public.study_sessions;
  course_row public.courses;
  already_completed bigint;
  zone text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into session_row from public.study_sessions where id = target and user_id = auth.uid() for update;
  if not found then raise exception 'Session is unavailable'; end if;
  if session_row.completed_at is not null then return session_row; end if;
  if minutes is null or minutes not between 1 and 480 or units is null or units not between 0 and 10000
    or note is null or length(note) > 2000 then raise exception 'Invalid completion values'; end if;
  -- Serialize completions for one course, so concurrent sessions cannot over-credit units.
  select * into course_row from public.courses where id = session_row.course_id for update;
  select coalesce(sum(completed_units), 0) into already_completed from public.study_sessions
    where course_id = course_row.id and completed_at is not null;
  if already_completed + units > course_row.total_units then raise exception 'Completed units exceed course total'; end if;
  select timezone into zone from public.profiles where id = auth.uid();
  update public.study_sessions set completed_at = now(), completed_date = (now() at time zone zone)::date,
    actual_minutes = minutes, completed_units = units, reflection = note where id = target returning * into session_row;
  return session_row;
end;
$$;
create function public.record_rest_day() returns public.rest_days
language plpgsql security definer set search_path = '' as $$
declare today date; start_of_week date; result public.rest_days;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select (now() at time zone timezone)::date into today from public.profiles where id = auth.uid();
  start_of_week := date_trunc('week', today::timestamp)::date;
  insert into public.rest_days(user_id, date, week_start) values (auth.uid(), today, start_of_week)
    on conflict (user_id, week_start) do nothing;
  select * into result from public.rest_days where user_id = auth.uid() and week_start = start_of_week;
  return result;
end;
$$;
revoke all on function public.join_circle(uuid), public.leave_circle(uuid),
  public.complete_session(uuid, integer, integer, text), public.record_rest_day() from public, anon;
grant execute on function public.join_circle(uuid), public.leave_circle(uuid),
  public.complete_session(uuid, integer, integer, text), public.record_rest_day() to authenticated;
