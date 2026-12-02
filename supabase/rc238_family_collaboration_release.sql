-- RC.23.8 Family Collaboration. Apply only with approved release, after RC.23.6 migration.
-- Separate table; no migration of local lists or pregnancy records.
begin;
create table if not exists public.bc238_items (
 id uuid primary key,
 family_id uuid not null references public.bc_families(id) on delete cascade,
 kind text not null check(kind in ('task','hospital','shopping','note')),
 title text not null check(char_length(trim(title)) between 1 and 120),
 body text not null default '' check(char_length(body)<=1000),
 assignee text not null check(assignee in ('shared','owner','caregiver')),
 due_date date check(due_date is null or due_date>=date '2000-01-01'),
 done boolean not null default false,
 created_by uuid not null,
 author_role text not null check(author_role in ('owner','caregiver')),
 updated_by uuid not null,
 updated_role text not null check(updated_role in ('owner','caregiver')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 deleted_at timestamptz,
 version bigint not null default 1 check(version>0),
 check(kind<>'note' or (assignee='shared' and due_date is null and not done))
);
create index if not exists bc238_items_family_updated on public.bc238_items(family_id,updated_at desc,id desc) where deleted_at is null;
alter table public.bc238_items enable row level security;
revoke all on public.bc238_items from public,anon,authenticated;
grant select on public.bc238_items to authenticated;
drop policy if exists bc238_read_members on public.bc238_items;
create policy bc238_read_members on public.bc238_items for select to authenticated using (deleted_at is null and bc_private.is_member(family_id));
-- Writes only via a private checked RPC, with optimistic locking; notes author-only.
create or replace function bc_private.rc238_write(
 fid uuid,rid uuid,expected bigint,kind_arg text,title_arg text,body_arg text,assignee_arg text,due_arg date,done_arg boolean,remove_arg boolean
) returns uuid language plpgsql security definer set search_path='' as $fn$
declare u uuid:=auth.uid(); actor text; r public.bc238_items%rowtype;
begin
 if u is null or fid is null or not bc_private.is_member(fid) then raise exception 'not authorized' using errcode='42501'; end if;
 select m.role into actor from public.bc_family_members m where m.family_id=fid and m.user_id=u;
 if actor is null or actor not in ('owner','caregiver') then raise exception 'not authorized' using errcode='42501';end if;
 if rid is null or expected is null or expected<0 or kind_arg is null or kind_arg not in ('task','hospital','shopping','note') or remove_arg is null then raise exception 'invalid request' using errcode='22023';end if;
 if remove_arg then
  if expected=0 then raise exception 'invalid delete' using errcode='22023';end if;
  update public.bc238_items set deleted_at=now(),updated_at=now(),updated_by=u,updated_role=actor,version=version+1 where id=rid and family_id=fid and kind=kind_arg and version=expected and deleted_at is null and (kind<>'note' or created_by=u) returning * into r;
  if not found then raise exception 'version conflict or not authorized' using errcode='40001';end if;
  return r.id;
 end if;
 if title_arg is null or char_length(trim(title_arg)) not between 1 and 120 or body_arg is null or char_length(body_arg)>1000 or assignee_arg is null or assignee_arg not in ('shared','owner','caregiver') or done_arg is null or (due_arg is not null and due_arg<date '2000-01-01') or (kind_arg='note' and (assignee_arg<>'shared' or due_arg is not null or done_arg)) then raise exception 'invalid item' using errcode='22023';end if;
 if expected=0 then
  insert into public.bc238_items(id,family_id,kind,title,body,assignee,due_date,done,created_by,author_role,updated_by,updated_role) values(rid,fid,kind_arg,trim(title_arg),trim(body_arg),assignee_arg,due_arg,done_arg,u,actor,u,actor) on conflict(id) do nothing returning * into r;
  if not found then
   select * into r from public.bc238_items where id=rid and family_id=fid and created_by=u and deleted_at is null;
   if not found or r.kind is distinct from kind_arg or r.title is distinct from trim(title_arg) or r.body is distinct from trim(body_arg) or r.assignee is distinct from assignee_arg or r.due_date is distinct from due_arg or r.done is distinct from done_arg then raise exception 'mutation conflict' using errcode='23505';end if;
  end if;
 else
  update public.bc238_items set title=trim(title_arg),body=trim(body_arg),assignee=assignee_arg,due_date=due_arg,done=done_arg,updated_at=now(),updated_by=u,updated_role=actor,version=version+1 where id=rid and family_id=fid and kind=kind_arg and version=expected and deleted_at is null and (kind<>'note' or created_by=u) returning * into r;
  if not found then raise exception 'version conflict or not authorized' using errcode='40001';end if;
 end if;
 return r.id;
end $fn$;
revoke all on function bc_private.rc238_write(uuid,uuid,bigint,text,text,text,text,date,boolean,boolean) from public,anon,authenticated;
grant execute on function bc_private.rc238_write(uuid,uuid,bigint,text,text,text,text,date,boolean,boolean) to authenticated;
create or replace function public.bc238_write(fid uuid,rid uuid,expected bigint,kind_arg text,title_arg text,body_arg text,assignee_arg text,due_arg date,done_arg boolean,remove_arg boolean) returns uuid language sql security invoker set search_path='' as $fn$
 select bc_private.rc238_write(fid,rid,expected,kind_arg,title_arg,body_arg,assignee_arg,due_arg,done_arg,remove_arg)
$fn$;
revoke all on function public.bc238_write(uuid,uuid,bigint,text,text,text,text,date,boolean,boolean) from public,anon,authenticated;
grant execute on function public.bc238_write(uuid,uuid,bigint,text,text,text,text,date,boolean,boolean) to authenticated;
notify pgrst,'reload schema';
commit;
