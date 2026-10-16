-- Private, durable in-app notifications. Clients may read their own rows and mark them read;
-- only trusted database events and the scheduler may create them.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('planned', 'group', 'replies', 'weekly')),
  source_key text not null check (length(source_key) between 1 and 180),
  title text not null check (length(title) between 1 and 160),
  body text not null check (length(body) between 1 and 300),
  href text not null check (href ~ '^/[a-zA-Z0-9/?=&_-]+$' and length(href) <= 240),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, kind, source_key)
);
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index notifications_unread_idx on public.notifications(user_id, created_at desc) where read_at is null;
alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant select, update(read_at) on public.notifications to authenticated;
create policy notification_owner_read on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notification_owner_mark_read on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and read_at is not null);

-- A missing preference means enabled for core in-app activity. Weekly summaries require opt-in.
create function private.notification_enabled(prefs jsonb, category text)
returns boolean language sql stable set search_path = '' as $$
  select case when category = 'weekly' then
    prefs -> category ->> 'in_app' = 'true'
  else coalesce(prefs -> category ->> 'in_app', 'true') <> 'false' end;
$$;

create function private.notify_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
declare recipient uuid;
begin
  if new.parent_id is null then return new; end if;
  select p.user_id into recipient from public.posts p where p.id = new.parent_id;
  if recipient is null or recipient = new.user_id then return new; end if;
  insert into public.notifications(user_id, kind, source_key, title, body, href)
  select recipient, 'replies', 'reply:' || new.id::text, 'New reply in your study group',
         'Someone replied to your discussion. Open it to continue the conversation.',
         '/community/' || new.circle_id::text || '/posts/' || new.parent_id::text
    from public.profiles pr
   where pr.id = recipient and private.notification_enabled(pr.notification_preferences, 'replies')
  on conflict (user_id, kind, source_key) do nothing;
  return new;
end;
$$;
create trigger notify_post_reply after insert on public.posts
  for each row execute function private.notify_reply();

create function private.notify_group_session() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications(user_id, kind, source_key, title, body, href)
  select cm.user_id, 'group', 'group-new:' || new.id::text,
         'New group study session', left(c.name || ' · ' || new.title, 300),
         '/community/' || new.circle_id::text || '/study-plan'
    from public.circle_members cm
    join public.circles c on c.id = cm.circle_id
    join public.profiles pr on pr.id = cm.user_id
   where cm.circle_id = new.circle_id and cm.user_id <> new.user_id
     and private.notification_enabled(pr.notification_preferences, 'group')
  on conflict (user_id, kind, source_key) do nothing;
  return new;
end;
$$;
create trigger notify_new_group_session after insert on public.group_sessions
  for each row execute function private.notify_group_session();

create function private.clear_changed_reminders() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    delete from public.notifications
     where kind = 'planned' and source_key = 'study-soon:' || old.id::text;
    return old;
  end if;
  if new.scheduled_at is distinct from old.scheduled_at
     or new.completed_at is distinct from old.completed_at then
    delete from public.notifications
     where kind = 'planned' and source_key = 'study-soon:' || old.id::text;
  end if;
  return new;
end;
$$;
create trigger clear_personal_reminder after update or delete on public.study_sessions
  for each row execute function private.clear_changed_reminders();

create function private.clear_changed_group_reminders() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.scheduled_at is distinct from old.scheduled_at then
    delete from public.notifications
     where kind = 'group' and source_key = 'group-soon:' || old.id::text;
  end if;
  return new;
end;
$$;
create trigger clear_group_reminder after update on public.group_sessions
  for each row execute function private.clear_changed_group_reminders();

create function private.enqueue_due_notifications(at_time timestamptz default now())
returns integer language plpgsql security definer set search_path = '' as $$
declare added integer := 0;
declare changed integer;
begin
  insert into public.notifications(user_id, kind, source_key, title, body, href)
  select s.user_id, 'planned', 'study-soon:' || s.id::text,
         'Your study session starts soon', left(c.title || ' · ' || s.topic, 300),
         '/planner/sessions/' || s.id::text
    from public.study_sessions s
    join public.courses c on c.id = s.course_id
    join public.profiles pr on pr.id = s.user_id
   where s.completed_at is null and s.scheduled_at > at_time
     and s.scheduled_at <= at_time + interval '30 minutes'
     and private.notification_enabled(pr.notification_preferences, 'planned')
  on conflict (user_id, kind, source_key) do nothing;
  get diagnostics changed = row_count;
  added := added + changed;

  insert into public.notifications(user_id, kind, source_key, title, body, href)
  select ga.user_id, 'group', 'group-soon:' || gs.id::text,
         'Group study starts soon', left(c.name || ' · ' || gs.title, 300),
         '/community/' || gs.circle_id::text || '/study-plan'
    from public.group_attendees ga
    join public.group_sessions gs on gs.id = ga.session_id
    join public.circles c on c.id = gs.circle_id
    join public.profiles pr on pr.id = ga.user_id
   where gs.scheduled_at > at_time and gs.scheduled_at <= at_time + interval '30 minutes'
     and private.notification_enabled(pr.notification_preferences, 'group')
  on conflict (user_id, kind, source_key) do nothing;
  get diagnostics changed = row_count;
  added := added + changed;

  insert into public.notifications(user_id, kind, source_key, title, body, href)
  select pr.id, 'weekly', 'week:' || week_start.local_day::text,
         'Your week in learning',
         totals.minutes::text || ' minutes across ' || totals.sessions::text || ' study sessions last week.',
         '/dashboard'
    from public.profiles pr
    cross join lateral (select (at_time at time zone pr.timezone)::date as local_day) week_start
    cross join lateral (
      select coalesce(sum(s.actual_minutes), 0)::integer as minutes, count(*)::integer as sessions
        from public.study_sessions s
       where s.user_id = pr.id and s.completed_at is not null
         and s.completed_date >= week_start.local_day - 7
         and s.completed_date < week_start.local_day
    ) totals
   where extract(isodow from week_start.local_day) = 1
     and extract(hour from at_time at time zone pr.timezone) = 9
     and extract(minute from at_time at time zone pr.timezone) = 0
     and totals.sessions > 0
     and private.notification_enabled(pr.notification_preferences, 'weekly')
  on conflict (user_id, kind, source_key) do nothing;
  get diagnostics changed = row_count;
  return added + changed;
end;
$$;

revoke all on function private.notification_enabled(jsonb, text), private.notify_reply(),
  private.notify_group_session(), private.clear_changed_reminders(),
  private.clear_changed_group_reminders(), private.enqueue_due_notifications(timestamptz)
  from public, anon, authenticated;
