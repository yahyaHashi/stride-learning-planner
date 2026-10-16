-- Titles are blank for existing legacy posts; new composers require a title.
alter table public.posts add column title text not null default '' check (length(title) <= 160);

-- Replies stay in the same community and attach only to a root post.
-- A member cannot move an authored post/reply to a different identity or thread.
create function private.guard_post_thread() returns trigger
language plpgsql set search_path='' as $$
begin
 if TG_OP='UPDATE' and (new.id,new.circle_id,new.user_id,new.parent_id,new.created_at)
    is distinct from (old.id,old.circle_id,old.user_id,old.parent_id,old.created_at) then
  raise exception 'Post identity and thread cannot be changed';
 end if;
 if new.parent_id is not null then
  if new.title<>'' or new.kind<>'discussion' then raise exception 'Replies have no title or post type'; end if;
  perform 1 from public.posts where id=new.parent_id and circle_id=new.circle_id and parent_id is null;
  if not found then raise exception 'Reply to a root post in this community'; end if;
 end if;
 return new;
end;
$$;
create trigger guard_post_thread before insert or update on public.posts
 for each row execute function private.guard_post_thread();

create table public.post_bookmarks (
 post_id uuid not null references public.posts(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(post_id,user_id)
);
create index post_bookmarks_user_idx on public.post_bookmarks(user_id);
alter table public.post_bookmarks enable row level security;
revoke all on public.post_bookmarks from public,anon,authenticated;
grant select,insert,delete on public.post_bookmarks to authenticated;
create policy bookmarks_read on public.post_bookmarks for select to authenticated
 using(user_id=(select auth.uid()) and exists(select 1 from public.posts p where p.id=post_id and p.parent_id is null));
create policy bookmarks_create on public.post_bookmarks for insert to authenticated
 with check(user_id=(select auth.uid()) and exists(select 1 from public.posts p where p.id=post_id and p.parent_id is null));
create policy bookmarks_delete on public.post_bookmarks for delete to authenticated
 using(user_id=(select auth.uid()));
