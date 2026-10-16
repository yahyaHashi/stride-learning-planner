-- Keep the opt-in weekly recap grammatically correct for one completed session.
create or replace function private.enqueue_due_notifications(at_time timestamptz default now())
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
         totals.minutes::text || ' minutes across ' || totals.sessions::text || ' study ' ||
         case when totals.sessions = 1 then 'session' else 'sessions' end || ' last week.',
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

