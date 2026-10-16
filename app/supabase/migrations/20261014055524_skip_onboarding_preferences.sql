-- Skip optional preferences in one owner-scoped checkpoint update.
-- Existing choices and completed onboarding are preserved; no learning credit is created.
create function public.skip_onboarding_preferences() returns integer
language plpgsql security definer set search_path = '' as $$
declare checkpoint integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  update public.profiles set onboarding_step = greatest(onboarding_step, 3)
    where id = auth.uid() returning onboarding_step into checkpoint;
  if not found then raise exception 'Profile unavailable'; end if;
  return checkpoint;
end;
$$;
revoke all on function public.skip_onboarding_preferences() from public, anon;
grant execute on function public.skip_onboarding_preferences() to authenticated;
