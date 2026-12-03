-- RC.26 additive release migration: not applied by development commit.
begin;
create table if not exists public.bc26_movements(
 id uuid primary key, family_id uuid not null references public.bc_families(id) on delete cascade,
 meal text not null check(meal in ('breakfast','lunch','dinner','other')),
 start_ms bigint not null, minutes integer not null check(minutes between 15 and 120),
 end_ms bigint not null check(end_ms>=start_ms and end_ms<=start_ms+minutes*60000),
 kicks bigint[] not null check(cardinality(kicks)<=2000),
 created_by uuid not null, created_at timestamptz not null default now()
);
create index if not exists bc26_movement_family_time on public.bc26_movements(family_id,start_ms desc,id desc);
alter table public.bc26_movements enable row level security;
revoke all on public.bc26_movements from public,anon,authenticated;
grant select on public.bc26_movements to authenticated;
drop policy if exists bc26_read_members on public.bc26_movements;
create policy bc26_read_members on public.bc26_movements for select to authenticated using (bc_private.is_member(family_id));
create or replace function bc_private.rc26_write(fid uuid,rid uuid,meal_arg text,start_arg bigint,minutes_arg integer,end_arg bigint,kicks_arg bigint[]) returns uuid language plpgsql security definer set search_path='' as $fn$
declare u uuid:=auth.uid(); r public.bc26_movements%rowtype; v bigint; last_v bigint; now_ms bigint:=floor(extract(epoch from clock_timestamp())*1000);
begin
 if u is null or fid is null or not bc_private.is_member(fid) then raise exception 'not authorized' using errcode='42501';end if;
 if rid is null or meal_arg is null or meal_arg not in ('breakfast','lunch','dinner','other') or minutes_arg is null or minutes_arg not between 15 and 120 or start_arg is null or start_arg<946684800000 or start_arg>now_ms or end_arg is null or end_arg<start_arg or end_arg>now_ms or end_arg>start_arg+minutes_arg*60000 or kicks_arg is null or cardinality(kicks_arg)>2000 then raise exception 'invalid observation' using errcode='22023';end if;
 foreach v in array kicks_arg loop
  if v is null or v<start_arg or v>=start_arg+minutes_arg*60000 or v>end_arg or (last_v is not null and v<last_v) then raise exception 'invalid movement timestamp' using errcode='22023';end if;last_v:=v;
 end loop;
 insert into public.bc26_movements(id,family_id,meal,start_ms,minutes,end_ms,kicks,created_by) values(rid,fid,meal_arg,start_arg,minutes_arg,end_arg,kicks_arg,u) on conflict(id) do nothing returning * into r;
 if not found then select * into r from public.bc26_movements where id=rid and family_id=fid and created_by=u;
 if not found or r.meal is distinct from meal_arg or r.start_ms is distinct from start_arg or r.minutes is distinct from minutes_arg or r.end_ms is distinct from end_arg or r.kicks is distinct from kicks_arg then raise exception 'mutation conflict' using errcode='23505';end if;end if;
 return r.id;
end $fn$;
revoke all on function bc_private.rc26_write(uuid,uuid,text,bigint,integer,bigint,bigint[]) from public,anon,authenticated;
grant execute on function bc_private.rc26_write(uuid,uuid,text,bigint,integer,bigint,bigint[]) to authenticated;
create or replace function public.bc26_write(fid uuid,rid uuid,meal_arg text,start_arg bigint,minutes_arg integer,end_arg bigint,kicks_arg bigint[]) returns uuid language sql security invoker set search_path='' as $fn$
 select bc_private.rc26_write(fid,rid,meal_arg,start_arg,minutes_arg,end_arg,kicks_arg)
$fn$;
revoke all on function public.bc26_write(uuid,uuid,text,bigint,integer,bigint,bigint[]) from public,anon,authenticated;
grant execute on function public.bc26_write(uuid,uuid,text,bigint,integer,bigint,bigint[]) to authenticated;
notify pgrst,'reload schema';
commit;
