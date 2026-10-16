alter table public.resources
 add column description text not null default '' check(length(description)<=400),
 add column file_name text check(length(file_name) between 1 and 255),
 add column file_type text check(file_type in ('application/pdf','image/jpeg','image/png','image/webp','text/plain')),
 add column file_size bigint check(file_size between 1 and 20971520),
 add constraint resource_file_metadata check (
   (file_name is null and file_type is null and file_size is null)
   or (kind='file' and file_name is not null and file_type is not null and file_size is not null)
 );

create function private.guard_resource() returns trigger
language plpgsql set search_path='' as $$
begin
 if TG_OP='UPDATE' and (new.id,new.circle_id,new.user_id,new.kind,new.created_at)
   is distinct from (old.id,old.circle_id,old.user_id,old.kind,old.created_at) then
  raise exception 'Resource identity, author and type cannot be changed';
 end if;
 if new.kind='file' and (TG_OP='INSERT' or new.content is distinct from old.content) then
  if new.content not like new.circle_id::text||'/'||new.user_id::text||'/'||new.id::text||'/%'
     or new.file_name is null or new.file_type is null or new.file_size is null then
   raise exception 'Use an uploaded file for this resource';
  end if;
  perform 1 from storage.objects where bucket_id='circle-resources' and name=new.content;
  if not found then raise exception 'Resource file has not been uploaded'; end if;
 end if;
 return new;
end;
$$;
create trigger guard_resource before insert or update on public.resources
 for each row execute function private.guard_resource();

create table public.resource_bookmarks (
 resource_id uuid not null references public.resources(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(resource_id,user_id)
);
create index resource_bookmarks_user_idx on public.resource_bookmarks(user_id);
alter table public.resource_bookmarks enable row level security;
revoke all on public.resource_bookmarks from public,anon,authenticated;
grant select,insert,delete on public.resource_bookmarks to authenticated;
create policy resource_bookmarks_read on public.resource_bookmarks for select to authenticated
 using(user_id=(select auth.uid()) and exists(select 1 from public.resources r where r.id=resource_id));
create policy resource_bookmarks_create on public.resource_bookmarks for insert to authenticated
 with check(user_id=(select auth.uid()) and exists(select 1 from public.resources r where r.id=resource_id));
create policy resource_bookmarks_delete on public.resource_bookmarks for delete to authenticated
 using(user_id=(select auth.uid()));
