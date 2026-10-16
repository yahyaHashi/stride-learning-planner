-- Expose a community member's chosen name and joined date, never their account email or learning history.
create function public.community_member_directory() returns table(circle_id uuid,user_id uuid,display_name text,joined_at timestamptz)
language sql stable security definer set search_path='' as $$
 select m.circle_id,m.user_id,p.display_name,m.joined_at
 from public.circle_members m join public.profiles p on p.id=m.user_id
 where private.is_circle_member(m.circle_id);
$$;
revoke all on function public.community_member_directory() from public,anon;
grant execute on function public.community_member_directory() to authenticated;
