-- Staging candidate only. Depends on existing bc_private.is_member and bc_families.
-- Durable per-family quota across serverless instances; contains no document data.
begin;
create table bc_private.rc322_ocr_quota (
 family_id uuid primary key references public.bc_families(id) on delete cascade,
 minute_bucket timestamptz not null,
 minute_count integer not null check (minute_count between 1 and 4),
 utc_day date not null,
 day_count integer not null check (day_count between 1 and 20)
);
alter table bc_private.rc322_ocr_quota enable row level security;
revoke all on bc_private.rc322_ocr_quota from public,anon,authenticated;
create function bc_private.rc322_reserve(fid uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare m timestamptz:=date_trunc('minute',statement_timestamp()); d date:=(statement_timestamp() at time zone 'UTC')::date;
begin
 if auth.uid() is null or fid is null or not bc_private.is_member(fid) then raise exception 'not authorized' using errcode='42501';end if;
 insert into bc_private.rc322_ocr_quota as q(family_id,minute_bucket,minute_count,utc_day,day_count)
 values(fid,m,1,d,1)
 on conflict(family_id) do update set
 minute_bucket=m,minute_count=case when q.minute_bucket=m then q.minute_count+1 else 1 end,
 utc_day=d,day_count=case when q.utc_day=d then q.day_count+1 else 1 end
 where q.minute_bucket<=m and q.utc_day<=d
   and (q.minute_bucket<m or q.minute_count<4) and (q.utc_day<d or q.day_count<20);
 return found;
end $$;
revoke all on function bc_private.rc322_reserve(uuid) from public,anon,authenticated;
grant execute on function bc_private.rc322_reserve(uuid) to authenticated;
create function public.bc322_ocr_reserve(fid uuid) returns boolean
language sql security invoker set search_path='' as $$select bc_private.rc322_reserve(fid)$$;
revoke all on function public.bc322_ocr_reserve(uuid) from public,anon,authenticated;
grant execute on function public.bc322_ocr_reserve(uuid) to authenticated;
commit;
