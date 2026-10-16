-- Preserve reviewed user/owner checks and function OIDs in a non-exposed schema.
-- Public RPCs retain their signatures but always run with caller privileges.
-- No learner rows are modified.

alter function public.accept_circle_invite(uuid) set schema private;
revoke all on function private.accept_circle_invite(uuid) from public, anon;
grant execute on function private.accept_circle_invite(uuid) to authenticated;
create function public.accept_circle_invite(invite_token uuid) returns uuid
language sql security invoker set search_path = '' as $$
  select private.accept_circle_invite($1);
$$;
revoke all on function public.accept_circle_invite(uuid) from public, anon;
grant execute on function public.accept_circle_invite(uuid) to authenticated;

alter function public.community_member_directory() set schema private;
revoke all on function private.community_member_directory() from public, anon;
grant execute on function private.community_member_directory() to authenticated;
create function public.community_member_directory() returns table(circle_id uuid, user_id uuid, display_name text, joined_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select * from private.community_member_directory();
$$;
revoke all on function public.community_member_directory() from public, anon;
grant execute on function public.community_member_directory() to authenticated;

alter function public.complete_session(uuid,integer,integer,text) set schema private;
revoke all on function private.complete_session(uuid,integer,integer,text) from public, anon;
grant execute on function private.complete_session(uuid,integer,integer,text) to authenticated;
create function public.complete_session(target uuid, minutes integer, units integer, note text default '') returns public.study_sessions
language sql security invoker set search_path = '' as $$
  select private.complete_session($1,$2,$3,$4);
$$;
revoke all on function public.complete_session(uuid,integer,integer,text) from public, anon;
grant execute on function public.complete_session(uuid,integer,integer,text) to authenticated;

alter function public.create_circle_invite(uuid) set schema private;
revoke all on function private.create_circle_invite(uuid) from public, anon;
grant execute on function private.create_circle_invite(uuid) to authenticated;
create function public.create_circle_invite(target uuid) returns uuid
language sql security invoker set search_path = '' as $$
  select private.create_circle_invite($1);
$$;
revoke all on function public.create_circle_invite(uuid) from public, anon;
grant execute on function public.create_circle_invite(uuid) to authenticated;

alter function public.join_circle(uuid) set schema private;
revoke all on function private.join_circle(uuid) from public, anon;
grant execute on function private.join_circle(uuid) to authenticated;
create function public.join_circle(target uuid) returns void
language sql security invoker set search_path = '' as $$
  select private.join_circle($1);
$$;
revoke all on function public.join_circle(uuid) from public, anon;
grant execute on function public.join_circle(uuid) to authenticated;

alter function public.learner_public_profile(uuid) set schema private;
revoke all on function private.learner_public_profile(uuid) from public, anon;
grant execute on function private.learner_public_profile(uuid) to authenticated;
create function public.learner_public_profile(target uuid) returns table(id uuid, display_name text, bio text, interests text[])
language sql stable security invoker set search_path = '' as $$
  select * from private.learner_public_profile($1);
$$;
revoke all on function public.learner_public_profile(uuid) from public, anon;
grant execute on function public.learner_public_profile(uuid) to authenticated;

alter function public.leave_circle(uuid) set schema private;
revoke all on function private.leave_circle(uuid) from public, anon;
grant execute on function private.leave_circle(uuid) to authenticated;
create function public.leave_circle(target uuid) returns void
language sql security invoker set search_path = '' as $$
  select private.leave_circle($1);
$$;
revoke all on function public.leave_circle(uuid) from public, anon;
grant execute on function public.leave_circle(uuid) to authenticated;

alter function public.read_circle_invite(uuid) set schema private;
revoke all on function private.read_circle_invite(uuid) from public, anon;
grant execute on function private.read_circle_invite(uuid) to authenticated;
create function public.read_circle_invite(invite_token uuid) returns table(circle_id uuid, name text, topic text)
language sql stable security invoker set search_path = '' as $$
  select * from private.read_circle_invite($1);
$$;
revoke all on function public.read_circle_invite(uuid) from public, anon;
grant execute on function public.read_circle_invite(uuid) to authenticated;

alter function public.record_rest_day() set schema private;
revoke all on function private.record_rest_day() from public, anon;
grant execute on function private.record_rest_day() to authenticated;
create function public.record_rest_day() returns public.rest_days
language sql security invoker set search_path = '' as $$
  select private.record_rest_day();
$$;
revoke all on function public.record_rest_day() from public, anon;
grant execute on function public.record_rest_day() to authenticated;

alter function public.save_onboarding(integer,jsonb) set schema private;
revoke all on function private.save_onboarding(integer,jsonb) from public, anon;
grant execute on function private.save_onboarding(integer,jsonb) to authenticated;
create function public.save_onboarding(target_step integer, payload jsonb) returns public.profiles
language sql security invoker set search_path = '' as $$
  select private.save_onboarding($1,$2);
$$;
revoke all on function public.save_onboarding(integer,jsonb) from public, anon;
grant execute on function public.save_onboarding(integer,jsonb) to authenticated;

alter function public.skip_onboarding_preferences() set schema private;
revoke all on function private.skip_onboarding_preferences() from public, anon;
grant execute on function private.skip_onboarding_preferences() to authenticated;
create function public.skip_onboarding_preferences() returns integer
language sql security invoker set search_path = '' as $$
  select private.skip_onboarding_preferences();
$$;
revoke all on function public.skip_onboarding_preferences() from public, anon;
grant execute on function public.skip_onboarding_preferences() to authenticated;

-- Internal rule constants have no client grants; RLS provides defense in depth.
alter table private.ranking_rules enable row level security;
notify pgrst, 'reload schema';
