-- Expose only the profile fields authored for the learning community.
-- Personal courses, timezone, email, goals and study history remain private.
create function public.learner_public_profile(target uuid)
returns table(id uuid, display_name text, bio text, interests text[])
language sql stable security definer set search_path = '' as $$
  select p.id, p.display_name, p.bio, p.interests
  from public.profiles p
  where p.id = target and (select auth.uid()) is not null;
$$;
revoke all on function public.learner_public_profile(uuid) from public, anon;
grant execute on function public.learner_public_profile(uuid) to authenticated;
