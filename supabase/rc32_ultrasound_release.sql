-- RC.32 release candidate. REVIEW and test in a dedicated development DB before applying.
-- No images, raw OCR text, anatomy conclusions, or automatic changes to pregnancy profile.
begin;
create table public.bc32_ultrasound (
 id uuid primary key,
 family_id uuid not null references public.bc_families(id) on delete cascade,
 created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
 exam_date date not null check (exam_date >= date '2000-01-01'),
 ga_days integer check (ga_days between 0 and 315),
 edd date check (edd between date '2000-01-01' and date '2100-01-01'),
 sex text check (sex in ('male','female','unspecified')),
 efw_g numeric(8,3) check (efw_g > 0 and efw_g <= 10000),
 fhr_bpm numeric(6,3) check (fhr_bpm > 0 and fhr_bpm <= 500),
 bpd_mm numeric(7,3) check (bpd_mm > 0 and bpd_mm <= 1000),
 hc_mm numeric(7,3) check (hc_mm > 0 and hc_mm <= 2000),
 ac_mm numeric(7,3) check (ac_mm > 0 and ac_mm <= 2000),
 fl_mm numeric(7,3) check (fl_mm > 0 and fl_mm <= 1000),
 source text not null check (source in ('manual_review','ocr_text_review','vision_ocr_review')),
 created_at timestamptz not null default now(),
 check (num_nonnulls(efw_g,fhr_bpm,bpd_mm,hc_mm,ac_mm,fl_mm)>0)
);
create index bc32_ultrasound_family_date on public.bc32_ultrasound(family_id,exam_date desc,id desc);
alter table public.bc32_ultrasound enable row level security;
revoke all on public.bc32_ultrasound from public,anon,authenticated;
grant select on public.bc32_ultrasound to authenticated;
-- Client writes denied: reviewed RPC only.
create policy bc32_read on public.bc32_ultrasound for select to authenticated using (auth.uid() is not null and bc_private.is_member(family_id));
create policy bc32_insert on public.bc32_ultrasound for insert to authenticated with check (created_by=auth.uid() and bc_private.is_member(family_id) and exam_date <= (now() at time zone 'Asia/Bangkok')::date);
create policy bc32_remove on public.bc32_ultrasound for delete to authenticated using (created_by=auth.uid() and bc_private.is_member(family_id));
-- Replacement RPC block for the UNAPPLIED RC32 schema candidate. Not a standalone migration.
-- No direct table writes for authenticated; public wrappers invoker; private helpers definer.
-- Review private schema exposure, function owners and RLS in isolated staging before use.
create function bc_private.rc40_ultrasound_create(fid uuid,rid uuid,exam_date date,ga_days integer,edd date,sex text,efw_g numeric,fhr_bpm numeric,bpd_mm numeric,hc_mm numeric,ac_mm numeric,fl_mm numeric,source text,reviewed boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare oldrow public.bc32_ultrasound%rowtype; u uuid:=auth.uid();
begin
 if u is null or fid is null or bc_private.is_member(fid) is not true then raise exception 'not authorized' using errcode='42501'; end if;
 if reviewed is not true then raise exception 'review attestation required' using errcode='22023';end if;
 if rid is null or exam_date is null or exam_date<date '2000-01-01' or exam_date>(now() at time zone 'Asia/Bangkok')::date then raise exception 'invalid exam date' using errcode='22023';end if;
 if exists(select 1 from unnest(array[efw_g,fhr_bpm,bpd_mm,hc_mm,ac_mm,fl_mm]) as t(v) where v is not null and (v::text in ('NaN','Infinity','-Infinity') or v<>round(v,3))) then raise exception 'invalid numeric precision' using errcode='22023';end if;
 insert into public.bc32_ultrasound(id,family_id,created_by,exam_date,ga_days,edd,sex,efw_g,fhr_bpm,bpd_mm,hc_mm,ac_mm,fl_mm,source)
 values(rid,fid,u,exam_date,ga_days,edd,sex,efw_g,fhr_bpm,bpd_mm,hc_mm,ac_mm,fl_mm,source)
 on conflict(id) do nothing;
 select * into oldrow from public.bc32_ultrasound t where t.id=rid and t.family_id=fid and t.created_by=u;
 if not found or row(oldrow.exam_date,oldrow.ga_days,oldrow.edd,oldrow.sex,oldrow.efw_g,oldrow.fhr_bpm,oldrow.bpd_mm,oldrow.hc_mm,oldrow.ac_mm,oldrow.fl_mm,oldrow.source) is distinct from row(exam_date,ga_days,edd,sex,efw_g,fhr_bpm,bpd_mm,hc_mm,ac_mm,fl_mm,source) then raise exception 'mutation conflict' using errcode='23505';end if;
 return rid;
end $$;
revoke all on function bc_private.rc40_ultrasound_create(uuid,uuid,date,integer,date,text,numeric,numeric,numeric,numeric,numeric,numeric,text,boolean) from public,anon,authenticated;
grant execute on function bc_private.rc40_ultrasound_create(uuid,uuid,date,integer,date,text,numeric,numeric,numeric,numeric,numeric,numeric,text,boolean) to authenticated;
create function public.bc32_create(fid uuid,rid uuid,exam_date date,ga_days integer,edd date,sex text,efw_g numeric,fhr_bpm numeric,bpd_mm numeric,hc_mm numeric,ac_mm numeric,fl_mm numeric,source text,reviewed boolean) returns uuid language sql security invoker set search_path='' as $$select bc_private.rc40_ultrasound_create(fid,rid,exam_date,ga_days,edd,sex,efw_g,fhr_bpm,bpd_mm,hc_mm,ac_mm,fl_mm,source,reviewed)$$;
revoke all on function public.bc32_create(uuid,uuid,date,integer,date,text,numeric,numeric,numeric,numeric,numeric,numeric,text,boolean) from public,anon,authenticated;
grant execute on function public.bc32_create(uuid,uuid,date,integer,date,text,numeric,numeric,numeric,numeric,numeric,numeric,text,boolean) to authenticated;
create function bc_private.rc40_ultrasound_remove(fid uuid,rid uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or fid is null or bc_private.is_member(fid) is not true then raise exception 'not authorized' using errcode='42501';end if;
 delete from public.bc32_ultrasound t where t.family_id=fid and t.id=rid and t.created_by=auth.uid();
 return found;
end $$;
revoke all on function bc_private.rc40_ultrasound_remove(uuid,uuid) from public,anon,authenticated;
grant execute on function bc_private.rc40_ultrasound_remove(uuid,uuid) to authenticated;
create function public.bc32_remove(fid uuid,rid uuid) returns boolean language sql security invoker set search_path='' as $$select bc_private.rc40_ultrasound_remove(fid,rid)$$;
revoke all on function public.bc32_remove(uuid,uuid) from public,anon,authenticated;
grant execute on function public.bc32_remove(uuid,uuid) to authenticated;

commit;
