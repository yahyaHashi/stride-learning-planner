-- Community setup retains invite-only privacy until the owner chooses discovery.
alter table public.circles add column program_type text not null default 'course' check (program_type in ('course','certificate'));
alter table public.circles add column program_name text not null default '' check (length(program_name) <= 200);
alter table public.circles add column program_url text check (program_url is null or program_url ~* '^https?://');
alter table public.posts drop constraint posts_kind_check;
alter table public.posts add constraint posts_kind_check check (kind in ('question','discussion','check-in','goal'));
create index circles_public_created_idx on public.circles(created_at desc) where visibility='public';
create table public.circle_invites (
 token uuid primary key default gen_random_uuid(),
 circle_id uuid not null references public.circles(id) on delete cascade,
 created_by uuid not null references public.profiles(id) on delete cascade,
 expires_at timestamptz not null default now() + interval '7 days',
 created_at timestamptz not null default now()
);
create index circle_invites_circle_idx on public.circle_invites(circle_id);
create index circle_invites_creator_idx on public.circle_invites(created_by);
alter table public.circle_invites enable row level security;
revoke all on public.circle_invites from public,anon,authenticated;
-- Tokens are readable only by their owner, not by other community members.
grant select on public.circle_invites to authenticated;
create policy invites_owner_read on public.circle_invites for select to authenticated using (created_by=(select auth.uid()));
create function public.create_circle_invite(target uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 perform 1 from public.circles where id=target and owner_id=auth.uid() for update;
 if not found then raise exception 'Only the owner can invite friends'; end if;
 -- Reuse the latest unexpired token; old links naturally expire after seven days.
 select token into result from public.circle_invites where circle_id=target and created_by=auth.uid() and expires_at>now() order by created_at desc limit 1;
 if result is null then insert into public.circle_invites(circle_id,created_by) values(target,auth.uid()) returning token into result; end if;
 return result;
end;
$$;
create function public.accept_circle_invite(invite_token uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select circle_id into target from public.circle_invites where token=invite_token and expires_at>now() for share;
 if not found then raise exception 'Invite link is expired or unavailable'; end if;
 insert into public.circle_members(circle_id,user_id) values(target,auth.uid()) on conflict do nothing;
 return target;
end;
$$;
-- Reveal only the invite's community name, after login; never member/post data.
create function public.read_circle_invite(invite_token uuid) returns table(circle_id uuid,name text,topic text)
language sql stable security definer set search_path='' as $$
 select c.id,c.name,c.topic from public.circles c join public.circle_invites i on i.circle_id=c.id where i.token=invite_token and i.expires_at>now() and auth.uid() is not null;
$$;
revoke all on function public.create_circle_invite(uuid),public.accept_circle_invite(uuid),public.read_circle_invite(uuid) from public,anon;
grant execute on function public.create_circle_invite(uuid),public.accept_circle_invite(uuid),public.read_circle_invite(uuid) to authenticated;
-- INSERT ... RETURNING runs SELECT policies before the owner-member trigger is visible.
-- Direct ownership must be readable independently of the helper's membership lookup.
drop policy circles_read on public.circles;
create policy circles_read on public.circles for select to authenticated
 using (owner_id=(select auth.uid()) or visibility='public' or private.is_circle_member(id));
