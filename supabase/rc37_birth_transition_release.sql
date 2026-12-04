-- RC37 candidate only. Review and execute on isolated staging first.
-- Existing one-profile-per-family schema; no new profile, deletion, or data conversion.
begin;
create function bc_private.rc37_birth(fid uuid, expected bigint, birth_arg date)
returns bigint language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); p public.bc_child_profiles%rowtype;
begin
 if u is null or not exists(select 1 from public.bc_family_members m where m.family_id=fid and m.user_id=u and m.role='owner') then
   raise exception 'not authorized' using errcode='42501';
 end if;
 if expected is null or expected<1 or expected>=9007199254740991 or birth_arg is null or birth_arg<date '2000-01-01' or birth_arg>(now() at time zone 'Asia/Bangkok')::date then
   raise exception 'invalid birth request' using errcode='22023';
 end if;
 select * into p from public.bc_child_profiles where family_id=fid for update;
 if not found then raise exception 'missing profile' using errcode='22023';end if;
 -- Re-check authorization after acquiring the profile lock.
 if not exists(select 1 from public.bc_family_members m where m.family_id=fid and m.user_id=u and m.role='owner') then raise exception 'not authorized' using errcode='42501';end if;
 -- A retry after a lost response with the identical payload is harmless.
 if p.lifecycle='baby' and p.birth_date=birth_arg and p.version=expected+1 then return p.version;end if;
 if p.lifecycle<>'pregnancy' or p.version<>expected or (p.birth_date is not null and p.birth_date<>birth_arg) then raise exception 'version or lifecycle conflict' using errcode='40001';end if;
 update public.bc_child_profiles set lifecycle='baby',birth_date=birth_arg,version=version+1,updated_at=now(),updated_by=u where family_id=fid returning * into p;
 return p.version;
end $$;
revoke all on function bc_private.rc37_birth(uuid,bigint,date) from public,anon,authenticated;
grant execute on function bc_private.rc37_birth(uuid,bigint,date) to authenticated;
create function public.bc37_birth(fid uuid,expected bigint,birth_arg date) returns bigint language sql security invoker set search_path='' as $$select bc_private.rc37_birth(fid,expected,birth_arg)$$;
revoke all on function public.bc37_birth(uuid,bigint,date) from public,anon,authenticated;
grant execute on function public.bc37_birth(uuid,bigint,date) to authenticated;
commit;
