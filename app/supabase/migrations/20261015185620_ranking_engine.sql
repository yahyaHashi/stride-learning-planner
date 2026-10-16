-- Ranking rules v2: 5/module, 5/daily target, 8/peer-helpful contribution,
-- 15/first five consecutive actual study days. No automatic historical backfill.
create type public.learning_field as enum ('Arts and Humanities','Business','Computer Science','Data Science','Health','Information Technology','Language Learning','Math and Logic','Personal Development','Physical Science and Engineering','Social Sciences');
alter table public.courses add column field public.learning_field;
alter table public.study_sessions add column xp_field public.learning_field;
create table private.ranking_rules (singleton boolean primary key default true check(singleton), started_at timestamptz not null default now());
insert into private.ranking_rules(singleton) values(true);
revoke all on private.ranking_rules from public,anon,authenticated,service_role;

create table public.ranking_accounts (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 opted_in boolean not null default false,
 scoring_timezone text,
 created_at timestamptz not null default now()
);
create table public.ranking_days (
 user_id uuid not null references public.profiles(id) on delete cascade,
 study_date date not null,
 timezone text not null,
 target_minutes integer check(target_minutes between 1 and 480),
 selected_days integer[] not null,
 eligible boolean not null,
 actual_minutes bigint not null default 0,
 verified_modules integer not null default 0,
 primary key(user_id,study_date)
);
create table public.ranking_awards (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 kind text not null check(kind in ('module','daily_target','contribution','first_five_days')),
 source_key text not null,
 credited_date date not null,
 points integer not null,
 field public.learning_field,
 circle_id uuid,
 session_id uuid,
 eligible boolean not null,
 active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 rule_version text not null default 'ranking-v2' check(rule_version='ranking-v2'),
 unique(user_id,kind,source_key),
 check((kind in ('module','daily_target') and points=5) or (kind='contribution' and points=8) or (kind='first_five_days' and points=15))
);
create index ranking_awards_owner_date on public.ranking_awards(user_id,credited_date);
create index ranking_awards_group_date on public.ranking_awards(circle_id,credited_date) where circle_id is not null;
create table public.ranking_award_history (
 id bigint generated always as identity primary key,
 award_id uuid not null references public.ranking_awards(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 credited_date date not null, points integer not null, active boolean not null, eligible boolean not null,
 changed_at timestamptz not null default now()
);
create index ranking_award_history_owner on public.ranking_award_history(user_id);
create index ranking_award_history_award on public.ranking_award_history(award_id);
create table public.contribution_helpful (
 id uuid primary key default gen_random_uuid(),
 post_id uuid references public.posts(id) on delete cascade,
 resource_id uuid references public.resources(id) on delete cascade,
 marker_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 check(num_nonnulls(post_id,resource_id)=1),
 unique(post_id,marker_id), unique(resource_id,marker_id)
);
revoke all on sequence public.ranking_award_history_id_seq from public,anon,authenticated,service_role;
create index contribution_helpful_marker on public.contribution_helpful(marker_id);

alter table public.ranking_accounts enable row level security;
alter table public.ranking_days enable row level security;
alter table public.ranking_awards enable row level security;
alter table public.ranking_award_history enable row level security;
alter table public.contribution_helpful enable row level security;
revoke all on public.ranking_accounts,public.ranking_days,public.ranking_awards,public.ranking_award_history,public.contribution_helpful from public,anon,authenticated,service_role;
grant select on public.ranking_accounts,public.ranking_days,public.ranking_awards,public.ranking_award_history,public.contribution_helpful to authenticated;
create policy ranking_account_owner on public.ranking_accounts for select to authenticated using(user_id=(select auth.uid()));
create policy ranking_day_owner on public.ranking_days for select to authenticated using(user_id=(select auth.uid()));
create policy ranking_award_owner on public.ranking_awards for select to authenticated using(user_id=(select auth.uid()));
create policy ranking_history_owner on public.ranking_award_history for select to authenticated using(user_id=(select auth.uid()));
create policy helpful_marker_read on public.contribution_helpful for select to authenticated using(marker_id=(select auth.uid()));

create function private.audit_ranking_award() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='INSERT' or (new.active,new.eligible,new.credited_date,new.points,new.session_id) is distinct from (old.active,old.eligible,old.credited_date,old.points,old.session_id) then
  insert into public.ranking_award_history(award_id,user_id,credited_date,points,active,eligible) values(new.id,new.user_id,new.credited_date,new.points,new.active,new.eligible);
 end if;
 return new;
end; $$;
create trigger audit_ranking_award after insert or update on public.ranking_awards for each row execute function private.audit_ranking_award();

-- First scored activity freezes the ranking timezone. First activity each day freezes
-- that day's target and selected-day eligibility; later preference edits are prospective.
create function private.ensure_ranking_day(p_user uuid,p_at timestamptz) returns date language plpgsql security definer set search_path='' as $$
declare zone text; day date; prefs public.profiles%rowtype; days integer[];
begin
 select * into prefs from public.profiles where id=p_user;
 if not found then return null; end if;
 insert into public.ranking_accounts(user_id) values(p_user) on conflict do nothing;
 select scoring_timezone into zone from public.ranking_accounts where user_id=p_user for update;
 if zone is null then zone:=prefs.timezone; update public.ranking_accounts set scoring_timezone=zone where user_id=p_user; end if;
 day:=(p_at at time zone zone)::date; days:=coalesce(prefs.preferred_study_days,'{}');
 insert into public.ranking_days(user_id,study_date,timezone,target_minutes,selected_days,eligible)
 values(p_user,day,zone,prefs.daily_goal_minutes,days,cardinality(days)=0 or (extract(isodow from day)::integer-1)=any(days)) on conflict do nothing;
 return day;
end; $$;

create function private.refresh_learning_awards(p_user uuid) returns void language plpgsql security definer set search_path='' as $$
declare zone text; start_at timestamptz; d record; crossing record; fifth date; fifth_session uuid;
begin
 if not exists(select 1 from public.profiles where id=p_user) then return; end if;
 select scoring_timezone into zone from public.ranking_accounts where user_id=p_user for update;
 if zone is null then return; end if;
 select started_at into start_at from private.ranking_rules;
 for d in select * from public.ranking_days where user_id=p_user loop
  update public.ranking_days set actual_minutes=(select coalesce(sum(s.actual_minutes),0) from public.study_sessions s where s.user_id=p_user and s.completed_at>=start_at and (s.completed_at at time zone zone)::date=d.study_date),
   verified_modules=(select count(*) from public.provider_module_completions m where m.user_id=p_user and m.completed_at>=start_at and m.retracted_at is null and (m.completed_at at time zone zone)::date=d.study_date)
   where user_id=p_user and study_date=d.study_date;
  select q.id,q.xp_field into crossing from (
   select s.id,s.xp_field,s.completed_at,sum(s.actual_minutes) over(order by s.completed_at,s.id) as running
   from public.study_sessions s where s.user_id=p_user and s.completed_at>=start_at and (s.completed_at at time zone zone)::date=d.study_date
  ) q where q.running>=d.target_minutes order by q.completed_at,q.id limit 1;
  insert into public.ranking_awards(user_id,kind,source_key,credited_date,points,field,session_id,eligible,active)
   values(p_user,'daily_target',d.study_date::text,d.study_date,5,crossing.xp_field,crossing.id,d.eligible,crossing.id is not null)
   on conflict(user_id,kind,source_key) do update set active=excluded.active,session_id=excluded.session_id,field=excluded.field,updated_at=now();
 end loop;
 -- An allowed rest day preserves the separate habit display, but is not a study
 -- day for this five-calendar-day bonus. The sixth day creates no new award.
 select study_date into fifth from (
  select study_date,count(*) over(order by study_date range between interval '4 days' preceding and current row) as days
  from public.ranking_days where user_id=p_user and (actual_minutes>0 or verified_modules>0)
 ) streak where days=5 order by study_date limit 1;
 if fifth is null then update public.ranking_awards set active=false,updated_at=now() where user_id=p_user and kind='first_five_days';
 else
  select id into fifth_session from public.study_sessions where user_id=p_user and completed_at>=start_at and (completed_at at time zone zone)::date=fifth order by completed_at,id limit 1;
  insert into public.ranking_awards(user_id,kind,source_key,credited_date,points,session_id,eligible)
   values(p_user,'first_five_days','first-five',fifth,15,fifth_session,(select eligible from public.ranking_days where user_id=p_user and study_date=fifth))
   on conflict(user_id,kind,source_key) do update set active=true,credited_date=excluded.credited_date,eligible=excluded.eligible,session_id=excluded.session_id,updated_at=now();
 end if;
end; $$;

create function private.session_ranking_field() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.completed_at is not null and (TG_OP='INSERT' or old.completed_at is null) then select field into new.xp_field from public.courses where id=new.course_id and user_id=new.user_id; end if;
 return new;
end; $$;
create trigger session_ranking_field before insert or update on public.study_sessions for each row execute function private.session_ranking_field();
create function private.session_ranking_awards() returns trigger language plpgsql security definer set search_path='' as $$
declare u uuid; stamp timestamptz;
begin
 if TG_OP='DELETE' then u:=old.user_id;stamp:=old.completed_at; else u:=new.user_id;stamp:=new.completed_at; end if;
 if stamp is null or stamp<(select started_at from private.ranking_rules) then return null; end if;
 if TG_OP<>'DELETE' then perform private.ensure_ranking_day(u,stamp); end if;
 perform private.refresh_learning_awards(u); return null;
end; $$;
create trigger session_ranking_awards after insert or update or delete on public.study_sessions for each row execute function private.session_ranking_awards();

-- Bridge the approved connector ledger into the shared ranking ledger.
create function private.module_ranking_awards() returns trigger language plpgsql security definer set search_path='' as $$
declare completion public.provider_module_completions%rowtype; day date; source_field public.learning_field;
begin
 select * into completion from public.provider_module_completions where id=new.completion_id;
 if not found or completion.completed_at<(select started_at from private.ranking_rules) then return null; end if;
 day:=private.ensure_ranking_day(new.user_id,completion.completed_at); if day is null then return null; end if;
 if new.kind='module_completed' then
  select field into source_field from public.courses where id=completion.course_id and user_id=new.user_id;
  insert into public.ranking_awards(user_id,kind,source_key,credited_date,points,field,eligible)
   values(new.user_id,'module',completion.id::text,day,5,source_field,(select eligible from public.ranking_days where user_id=new.user_id and study_date=day)) on conflict do nothing;
 else update public.ranking_awards set active=false,updated_at=now() where user_id=new.user_id and kind='module' and source_key=completion.id::text;
 end if;
 perform private.refresh_learning_awards(new.user_id); return null;
end; $$;
create trigger module_ranking_awards after insert on public.learning_xp_events for each row execute function private.module_ranking_awards();

create function private.refresh_contribution_award(p_post uuid,p_resource uuid) returns void language plpgsql security definer set search_path='' as $$
declare author uuid; grp uuid; key text; useful boolean; day date; topic public.learning_field;
begin
 key:=case when p_post is not null then 'post:'||p_post::text else 'resource:'||p_resource::text end;
 if p_post is not null then select user_id,circle_id into author,grp from public.posts where id=p_post;
 else select user_id,circle_id into author,grp from public.resources where id=p_resource; end if;
 if author is null then update public.ranking_awards set active=false,updated_at=now() where kind='contribution' and source_key=key; return; end if;
 -- Account lock serializes marks by different members, including unmark retries.
 perform 1 from public.ranking_accounts where user_id=author for update;
 useful:=exists(select 1 from public.contribution_helpful h where h.post_id=p_post or h.resource_id=p_resource);
 if not useful then update public.ranking_awards set active=false,updated_at=now() where user_id=author and kind='contribution' and source_key=key; return; end if;
 if exists(select 1 from public.ranking_awards where user_id=author and kind='contribution' and source_key=key) then
  update public.ranking_awards set active=true,updated_at=now() where user_id=author and kind='contribution' and source_key=key; return;
 end if;
 day:=private.ensure_ranking_day(author,now()); if day is null then return; end if;
 select f into topic from public.circles c cross join unnest(enum_range(null::public.learning_field)) f where c.id=grp and f::text=c.topic;
 insert into public.ranking_awards(user_id,kind,source_key,credited_date,points,field,circle_id,eligible)
 values(author,'contribution',key,day,8,topic,grp,(select eligible from public.ranking_days where user_id=author and study_date=day)) on conflict do nothing;
end; $$;
create function private.helpful_ranking_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='DELETE' then perform private.refresh_contribution_award(old.post_id,old.resource_id);
 else perform private.refresh_contribution_award(new.post_id,new.resource_id); end if; return null;
end; $$;
create trigger helpful_ranking_change after insert or delete on public.contribution_helpful for each row execute function private.helpful_ranking_change();
create function private.deleted_contribution_award() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.ranking_awards set active=false,updated_at=now() where kind='contribution' and source_key=(case when TG_TABLE_NAME='posts' then 'post:' else 'resource:' end)||old.id::text;
 return null;
end; $$;
create trigger deleted_post_award after delete on public.posts for each row execute function private.deleted_contribution_award();
create trigger deleted_resource_award after delete on public.resources for each row execute function private.deleted_contribution_award();

create function private.set_contribution_helpful(p_post uuid,p_resource uuid,p_helpful boolean) returns void language plpgsql security definer set search_path='' as $$
declare author uuid; grp uuid;
begin
 if auth.uid() is null or num_nonnulls(p_post,p_resource)<>1 or p_helpful is null then raise exception 'Choose one contribution'; end if;
 if p_post is not null then select user_id,circle_id into author,grp from public.posts where id=p_post for update;
 else select user_id,circle_id into author,grp from public.resources where id=p_resource for update; end if;
 if author is null or author=auth.uid() or not exists(select 1 from public.circle_members where circle_id=grp and user_id=auth.uid()) then raise exception 'Only another group member can mark this helpful'; end if;
 insert into public.ranking_accounts(user_id) values(author) on conflict do nothing;
 perform 1 from public.ranking_accounts where user_id=author for update;
 if p_helpful then insert into public.contribution_helpful(post_id,resource_id,marker_id) values(p_post,p_resource,auth.uid()) on conflict do nothing;
 else delete from public.contribution_helpful where marker_id=auth.uid() and (post_id=p_post or resource_id=p_resource); end if;
end; $$;
create function private.contribution_helpful_summary() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Sign in'; end if;
 return coalesce((select jsonb_agg(to_jsonb(q)) from (
  select h.post_id,h.resource_id,count(*)::integer as count,bool_or(h.marker_id=auth.uid()) as marked
  from public.contribution_helpful h left join public.posts p on p.id=h.post_id left join public.resources r on r.id=h.resource_id
  where exists(select 1 from public.circle_members m where m.user_id=auth.uid() and m.circle_id=coalesce(p.circle_id,r.circle_id))
  group by h.post_id,h.resource_id limit 2000
 ) q),'[]'::jsonb);
end; $$;
create function private.set_ranking_participation(p_enabled boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_enabled is null then raise exception 'Sign in'; end if;
 insert into public.ranking_accounts(user_id,opted_in) values(auth.uid(),p_enabled) on conflict(user_id) do update set opted_in=excluded.opted_in;
end; $$;

create function private.ranking_personal_summary() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); start_at timestamptz; result jsonb;
begin
 if u is null then raise exception 'Sign in'; end if; select started_at into start_at from private.ranking_rules;
 select jsonb_build_object('since',start_at,'total',coalesce(sum(points) filter(where active and eligible),0),
 'modules',coalesce(sum(points) filter(where active and eligible and kind='module'),0),
 'daily_target',coalesce(sum(points) filter(where active and eligible and kind='daily_target'),0),
 'contributions',coalesce(sum(points) filter(where active and eligible and kind='contribution'),0),
 'streak_bonus',coalesce(sum(points) filter(where active and eligible and kind='first_five_days'),0)) into result from public.ranking_awards where user_id=u;
 return result||jsonb_build_object('opted_in',coalesce((select opted_in from public.ranking_accounts where user_id=u),false),
 'timezone',coalesce((select scoring_timezone from public.ranking_accounts where user_id=u),(select timezone from public.profiles where id=u)),
 'session_xp',coalesce((select jsonb_object_agg(session_id,xp) from (select session_id,sum(points)::integer xp from public.ranking_awards where user_id=u and active and eligible and session_id is not null group by session_id) q),'{}'::jsonb),
 'legacy_xp',(select coalesce(sum(10+completed_units*5),0) from public.study_sessions where user_id=u and completed_at<start_at));
end; $$;

create function private.ranking_standings(p_period text,p_field text,p_circle uuid,p_offset integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
 if u is null then raise exception 'Sign in'; end if;
 if p_period is null or p_period not in ('today','week','month','all-time') or p_offset is null or p_offset<0 or p_offset>100000 then raise exception 'Choose a valid ranking period/page'; end if;
 if p_field is not null and not exists(select 1 from unnest(enum_range(null::public.learning_field)) f where f::text=p_field) then raise exception 'Choose a valid field'; end if;
 if p_circle is not null and not exists(select 1 from public.circle_members where circle_id=p_circle and user_id=u) then raise exception 'Join this study group to see its standings'; end if;
 with totals as (
  select a.user_id,sum(a.points)::integer xp,
   coalesce(sum(a.points) filter(where a.kind='module'),0)::integer modules,
   coalesce(sum(a.points) filter(where a.kind='daily_target'),0)::integer daily_target,
   coalesce(sum(a.points) filter(where a.kind='contribution'),0)::integer contributions,
   coalesce(sum(a.points) filter(where a.kind='first_five_days'),0)::integer streak_bonus
  from public.ranking_awards a join public.ranking_accounts acct on acct.user_id=a.user_id
  cross join lateral(select (now() at time zone acct.scoring_timezone)::date today) t
  where a.active and a.eligible and (p_field is null or a.field::text=p_field)
   and (p_circle is null or (a.circle_id=p_circle and exists(select 1 from public.circle_members m where m.circle_id=p_circle and m.user_id=a.user_id)))
   and (p_period='all-time' or (p_period='today' and a.credited_date=t.today) or (p_period='week' and a.credited_date between date_trunc('week',t.today::timestamp)::date and t.today) or (p_period='month' and a.credited_date between date_trunc('month',t.today::timestamp)::date and t.today))
  group by a.user_id
 ), standings as (
  select t.user_id as id,p.display_name,t.xp,rank() over(order by t.xp desc)::integer as rank
  from totals t join public.profiles p on p.id=t.user_id join public.ranking_accounts ac on ac.user_id=t.user_id
  where ac.opted_in and t.xp>0
 ), page as (select * from standings order by xp desc,id limit 25 offset p_offset)
 select jsonb_build_object('rows',coalesce((select jsonb_agg(to_jsonb(page) order by xp desc,id) from page),'[]'::jsonb),
  'total_rows',(select count(*) from standings),'offset',p_offset,
  'me',coalesce((select to_jsonb(t)-'user_id' from totals t where user_id=u),'{"xp":0,"modules":0,"daily_target":0,"contributions":0,"streak_bonus":0}'::jsonb)||jsonb_build_object('rank',(select rank from standings where id=u))) into result;
 return result;
end; $$;

-- Curated invoker wrappers keep privileged code out of the exposed schema.
create function public.ranking_personal_summary() returns jsonb language sql stable security invoker set search_path='' as $$ select private.ranking_personal_summary(); $$;
create function public.ranking_standings(p_period text default 'week',p_field text default null,p_circle uuid default null,p_offset integer default 0) returns jsonb language sql stable security invoker set search_path='' as $$ select private.ranking_standings(p_period,p_field,p_circle,p_offset); $$;
create function public.set_ranking_participation(p_enabled boolean) returns void language sql security invoker set search_path='' as $$ select private.set_ranking_participation(p_enabled); $$;
create function public.set_contribution_helpful(p_post uuid default null,p_resource uuid default null,p_helpful boolean default true) returns void language sql security invoker set search_path='' as $$ select private.set_contribution_helpful(p_post,p_resource,p_helpful); $$;
create function public.contribution_helpful_summary() returns jsonb language sql stable security invoker set search_path='' as $$ select private.contribution_helpful_summary(); $$;
revoke all on function private.audit_ranking_award(),private.ensure_ranking_day(uuid,timestamptz),private.refresh_learning_awards(uuid),private.session_ranking_field(),private.session_ranking_awards(),private.module_ranking_awards(),private.refresh_contribution_award(uuid,uuid),private.helpful_ranking_change(),private.deleted_contribution_award(),private.set_contribution_helpful(uuid,uuid,boolean),private.contribution_helpful_summary(),private.set_ranking_participation(boolean),private.ranking_personal_summary(),private.ranking_standings(text,text,uuid,integer) from public,anon,authenticated,service_role;
revoke all on function public.ranking_personal_summary(),public.ranking_standings(text,text,uuid,integer),public.set_ranking_participation(boolean),public.set_contribution_helpful(uuid,uuid,boolean),public.contribution_helpful_summary() from public,anon,service_role;
grant execute on function private.set_contribution_helpful(uuid,uuid,boolean),private.contribution_helpful_summary(),private.set_ranking_participation(boolean),private.ranking_personal_summary(),private.ranking_standings(text,text,uuid,integer),public.ranking_personal_summary(),public.ranking_standings(text,text,uuid,integer),public.set_ranking_participation(boolean),public.set_contribution_helpful(uuid,uuid,boolean),public.contribution_helpful_summary() to authenticated;
