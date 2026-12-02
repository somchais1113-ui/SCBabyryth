begin;
create function bc_private.rc21_profile(fid uuid, expected bigint, due date) returns bigint
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); v bigint; today date:=(now() at time zone 'Asia/Bangkok')::date;
begin
 if u is null or not bc_private.is_member(fid) then raise exception 'not authorized' using errcode='42501'; end if;
 if expected is null or expected<0 or due is null or due<today-20 or due>today+280 then raise exception 'invalid profile' using errcode='22023'; end if;
 if expected=0 then
 insert into public.bc_child_profiles(family_id,lifecycle,due_date,updated_by) values(fid,'pregnancy',due,u) on conflict(family_id) do nothing returning version into v;
 else
 update public.bc_child_profiles set due_date=due,version=version+1,updated_at=now(),updated_by=u where family_id=fid and lifecycle='pregnancy' and version=expected returning version into v;
 end if;
 if v is null then raise exception 'version conflict' using errcode='40001'; end if;
 return v;
end $$;
revoke all on function bc_private.rc21_profile(uuid,bigint,date) from public,anon,authenticated;
grant execute on function bc_private.rc21_profile(uuid,bigint,date) to authenticated;
create function public.bc21_profile(fid uuid,expected bigint,due date) returns bigint language sql security invoker set search_path='' as $$select bc_private.rc21_profile(fid,expected,due)$$;
revoke all on function public.bc21_profile(uuid,bigint,date) from public,anon,authenticated;
grant execute on function public.bc21_profile(uuid,bigint,date) to authenticated;

create function bc_private.rc21_record(fid uuid,rid uuid,expected bigint,kind_arg text,day_arg date,time_arg text,weight_arg numeric,mood_arg text,note_arg text,title_arg text,done_arg boolean,remove_arg boolean) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); p jsonb; r public.bc_records%rowtype; ts timestamptz; today date:=(now() at time zone 'Asia/Bangkok')::date;
begin
 if u is null or not bc_private.is_member(fid) then raise exception 'not authorized' using errcode='42501';end if;
 if rid is null or expected is null or expected<0 or kind_arg is null or kind_arg not in ('pregnancy_log','event') or remove_arg is null then raise exception 'invalid request' using errcode='22023';end if;
 if remove_arg then
 if expected=0 then raise exception 'invalid delete' using errcode='22023';end if;
 update public.bc_records set deleted_at=now(),updated_at=now(),updated_by=u,version=version+1 where id=rid and family_id=fid and kind=kind_arg and payload->>'source'='rc21' and version=expected and deleted_at is null returning * into r;
 if not found then raise exception 'version conflict' using errcode='40001';end if;
 return r.id;
 end if;
 if day_arg is null or day_arg<date '2000-01-01' or note_arg is null or char_length(note_arg)>500 then raise exception 'invalid record' using errcode='22023';end if;
 if kind_arg='pregnancy_log' then
 if day_arg>today or (weight_arg is not null and (weight_arg<1 or weight_arg>500 or weight_arg<>round(weight_arg,1))) or mood_arg is null or mood_arg not in ('','สบายดี','เหนื่อย','กังวล','อื่น ๆ') or (weight_arg is null and mood_arg='' and trim(note_arg)='') then raise exception 'invalid journal' using errcode='22023';end if;
 p:=jsonb_build_object('source','rc21','at',day_arg,'weight',weight_arg,'mood',mood_arg,'note',trim(note_arg));ts:=day_arg::timestamp at time zone 'Asia/Bangkok';
 else
 if day_arg>today+730 or time_arg is null or time_arg !~ '^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$' or title_arg is null or char_length(trim(title_arg)) not between 1 and 100 or done_arg is null then raise exception 'invalid appointment' using errcode='22023';end if;
 p:=jsonb_build_object('source','rc21','date',day_arg,'time',time_arg,'name',trim(title_arg),'note',trim(note_arg),'done',done_arg);ts:=(day_arg+time_arg::time) at time zone 'Asia/Bangkok';
 end if;
 if expected=0 then
 insert into public.bc_records(id,family_id,kind,occurred_at,payload,created_by,updated_by,client_mutation_id) values(rid,fid,kind_arg,ts,p,u,u,rid) on conflict(family_id,client_mutation_id) do nothing returning * into r;
 if not found then select * into r from public.bc_records where family_id=fid and client_mutation_id=rid;
 if r.created_by<>u or r.kind<>kind_arg or r.payload<>p or r.deleted_at is not null then raise exception 'mutation conflict' using errcode='23505';end if;end if;
 else
 update public.bc_records set occurred_at=ts,payload=p,updated_by=u,updated_at=now(),version=version+1 where id=rid and family_id=fid and kind=kind_arg and payload->>'source'='rc21' and version=expected and deleted_at is null returning * into r;
 if not found then raise exception 'version conflict' using errcode='40001';end if;
 end if;
 return r.id;
end $$;
revoke all on function bc_private.rc21_record(uuid,uuid,bigint,text,date,text,numeric,text,text,text,boolean,boolean) from public,anon,authenticated;
grant execute on function bc_private.rc21_record(uuid,uuid,bigint,text,date,text,numeric,text,text,text,boolean,boolean) to authenticated;
create function public.bc21_record(fid uuid,rid uuid,expected bigint,kind_arg text,day_arg date,time_arg text,weight_arg numeric,mood_arg text,note_arg text,title_arg text,done_arg boolean,remove_arg boolean) returns uuid language sql security invoker set search_path='' as $$select bc_private.rc21_record(fid,rid,expected,kind_arg,day_arg,time_arg,weight_arg,mood_arg,note_arg,title_arg,done_arg,remove_arg)$$;
revoke all on function public.bc21_record(uuid,uuid,bigint,text,date,text,numeric,text,text,text,boolean,boolean) from public,anon,authenticated;
grant execute on function public.bc21_record(uuid,uuid,bigint,text,date,text,numeric,text,text,text,boolean,boolean) to authenticated;
commit;