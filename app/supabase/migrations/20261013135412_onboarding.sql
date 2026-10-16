-- Persist the four setup screens atomically, without inventing a target or unit total.
alter table public.profiles add column learning_goal text check (learning_goal in ('skill','course','job','curiosity'));
alter table public.profiles add column daily_goal_minutes integer check (daily_goal_minutes in (15,30,45,60));
alter table public.profiles add column onboarding_course_id uuid;
alter table public.courses alter column url drop not null;
alter table public.courses alter column total_units drop not null;
alter table public.profiles add constraint onboarding_course_owner foreign key (onboarding_course_id,id) references public.courses(id,user_id) on delete set null (onboarding_course_id);
revoke update(onboarding_step,interests) on public.profiles from authenticated;
grant update(learning_goal,daily_goal_minutes) on public.profiles to authenticated;

create function public.save_onboarding(target_step integer, payload jsonb) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare p public.profiles; c jsonb; course_id uuid; chosen text[];
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'Profile unavailable'; end if;
  if target_step is null or target_step not between 1 and 4 or target_step > p.onboarding_step + 1
    or payload is null or jsonb_typeof(payload) <> 'object' then raise exception 'Invalid onboarding step'; end if;
  if target_step = 1 then
    if jsonb_typeof(payload->'interests') is distinct from 'array' or jsonb_array_length(payload->'interests') > 6 then raise exception 'Invalid interests'; end if;
    select coalesce(array_agg(distinct value), '{}') into chosen from jsonb_array_elements_text(payload->'interests');
    if not chosen <@ array['technology','design','business','languages','science','personal-growth']::text[] then raise exception 'Invalid interests'; end if;
    update public.profiles set interests = chosen where id = p.id;
  elsif target_step = 2 then
    if not (payload ? 'learning_goal') or ((payload->>'learning_goal') is not null and (payload->>'learning_goal') not in ('skill','course','job','curiosity')) then raise exception 'Invalid learning goal'; end if;
    update public.profiles set learning_goal = payload->>'learning_goal' where id = p.id;
  elsif target_step = 3 then
    if not (payload ? 'daily_goal_minutes') or ((payload->>'daily_goal_minutes') is not null and (payload->>'daily_goal_minutes') not in ('15','30','45','60')) then raise exception 'Invalid daily goal'; end if;
    update public.profiles set daily_goal_minutes = (payload->>'daily_goal_minutes')::integer where id = p.id;
  else
    if not (payload ? 'course') then raise exception 'Course choice required'; end if;
    c := payload->'course';
    if c <> 'null'::jsonb then
      if jsonb_typeof(c) <> 'object' or length(trim(coalesce(c->>'title',''))) not between 1 and 200
        or length(trim(coalesce(c->>'platform',''))) not between 1 and 80
        or (coalesce(c->>'url','') <> '' and ((c->>'url') !~ '^https?://[^[:space:]]+$' or length(c->>'url') > 2000)) then raise exception 'Invalid course'; end if;
      -- A repeated submission cannot create duplicate first courses.
      if p.onboarding_course_id is null and p.onboarding_step < 4 then
        insert into public.courses(user_id,title,platform,url) values (p.id,trim(c->>'title'),trim(c->>'platform'),nullif(trim(c->>'url'),'')) returning id into course_id;
        update public.profiles set onboarding_course_id = course_id where id = p.id;
      end if;
    end if;
  end if;
  update public.profiles set onboarding_step = greatest(onboarding_step,target_step) where id = p.id returning * into p;
  return p;
end;
$$;
revoke all on function public.save_onboarding(integer,jsonb) from public,anon;
grant execute on function public.save_onboarding(integer,jsonb) to authenticated;
