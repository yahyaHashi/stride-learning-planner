-- Group planning stores intentions separately from personal study completion.
create table public.group_sessions (
 id uuid primary key default gen_random_uuid(),
 circle_id uuid not null references public.circles(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 title text not null check(length(trim(title)) between 3 and 160),
 focus text not null check(length(trim(focus)) between 1 and 2000),
 scheduled_at timestamptz not null, planned_minutes integer not null check(planned_minutes between 5 and 240),
 timezone text not null,meeting_url text check(meeting_url is null or (length(meeting_url)<=2000 and meeting_url ~* '^https?://')),
 resource_id uuid references public.resources(id) on delete set null,
 created_at timestamptz not null default now()
);
create index group_sessions_circle_time_idx on public.group_sessions(circle_id,scheduled_at);
create index group_sessions_author_idx on public.group_sessions(user_id);
create index group_sessions_resource_idx on public.group_sessions(resource_id);
create table public.group_attendees (
 session_id uuid not null references public.group_sessions(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 primary key(session_id,user_id)
);
create index group_attendees_user_idx on public.group_attendees(user_id);
create table public.shared_milestones (
 id uuid primary key default gen_random_uuid(),circle_id uuid not null references public.circles(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 title text not null check(length(trim(title)) between 3 and 160),description text not null default '' check(length(description)<=2000),
 target_date date,resource_id uuid references public.resources(id) on delete set null,created_at timestamptz not null default now()
);
create index shared_milestones_circle_idx on public.shared_milestones(circle_id,created_at desc);
create index shared_milestones_author_idx on public.shared_milestones(user_id);
create index shared_milestones_resource_idx on public.shared_milestones(resource_id);
create function private.guard_group_plan() returns trigger language plpgsql set search_path='' as $$
begin
 if TG_OP='UPDATE' and (new.id,new.circle_id,new.user_id,new.created_at) is distinct from (old.id,old.circle_id,old.user_id,old.created_at) then
  raise exception 'Planning identity and author cannot be changed';
 end if;
 if new.resource_id is not null then
  perform 1 from public.resources where id=new.resource_id and circle_id=new.circle_id;
  if not found then raise exception 'Choose a resource from this community'; end if;
 end if;
 if TG_TABLE_NAME='group_sessions' then
  perform 1 from pg_catalog.pg_timezone_names where name=new.timezone;
  if not found then raise exception 'Choose a valid timezone'; end if;
  if (TG_OP='INSERT' or new.scheduled_at is distinct from old.scheduled_at) and new.scheduled_at<=now() then
   raise exception 'Choose a future session time';
  end if;
 end if;
 return new;
end;
$$;
create trigger guard_group_session before insert or update on public.group_sessions for each row execute function private.guard_group_plan();
create trigger guard_shared_milestone before insert or update on public.shared_milestones for each row execute function private.guard_group_plan();
create function private.add_group_organizer() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.group_attendees(session_id,user_id) values(new.id,new.user_id) on conflict do nothing;
 return new;
end;
$$;
create trigger add_group_organizer after insert on public.group_sessions for each row execute function private.add_group_organizer();
create function private.guard_group_attendance() returns trigger language plpgsql set search_path='' as $$
begin
 if TG_OP='DELETE' and exists(select 1 from public.group_sessions where id=old.session_id and user_id=old.user_id) then raise exception 'The organizer remains an attendee'; end if;
 if TG_OP='INSERT' and exists(select 1 from public.group_sessions where id=new.session_id and scheduled_at<=now()) then raise exception 'This session has already started'; end if;
 if TG_OP='DELETE' then return old; end if;
 return new;
end;
$$;
create trigger guard_group_attendance before insert or delete on public.group_attendees for each row execute function private.guard_group_attendance();
alter table public.group_sessions enable row level security;
alter table public.group_attendees enable row level security;
alter table public.shared_milestones enable row level security;
revoke all on public.group_sessions,public.group_attendees,public.shared_milestones from public,anon,authenticated;
grant select,insert,update on public.group_sessions,public.shared_milestones to authenticated;
grant select,insert,delete on public.group_attendees to authenticated;
create policy group_sessions_read on public.group_sessions for select to authenticated using(private.is_circle_member(circle_id));
create policy group_sessions_create on public.group_sessions for insert to authenticated with check(user_id=(select auth.uid()) and private.is_circle_member(circle_id));
create policy group_sessions_edit on public.group_sessions for update to authenticated using(user_id=(select auth.uid()) and private.is_circle_member(circle_id)) with check(user_id=(select auth.uid()) and private.is_circle_member(circle_id));
create policy milestones_read on public.shared_milestones for select to authenticated using(private.is_circle_member(circle_id));
create policy milestones_create on public.shared_milestones for insert to authenticated with check(user_id=(select auth.uid()) and private.is_circle_member(circle_id));
create policy milestones_edit on public.shared_milestones for update to authenticated using(user_id=(select auth.uid()) and private.is_circle_member(circle_id)) with check(user_id=(select auth.uid()) and private.is_circle_member(circle_id));
create policy attendees_read on public.group_attendees for select to authenticated using(exists(select 1 from public.group_sessions s where s.id=session_id));
create policy attendees_create on public.group_attendees for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.group_sessions s where s.id=session_id and scheduled_at>now()));
create policy attendees_leave on public.group_attendees for delete to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.group_sessions s where s.id=session_id and s.user_id<>(select auth.uid())));
revoke all on function private.guard_group_plan(),private.add_group_organizer(),private.guard_group_attendance() from public,anon,authenticated;
