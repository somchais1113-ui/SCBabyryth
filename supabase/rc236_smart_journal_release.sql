-- RC.23.6 Smart Journal — reviewed deployment SQL, apply before new frontend.
-- Additive journal-specific RPC. No table or RLS changes. Existing RPC remains.
begin;
create or replace function bc_private.rc236_journal(
 fid uuid,rid uuid,expected bigint,kind_arg text,day_arg date,time_arg text,
 weight_arg numeric,mood_arg text,note_arg text,title_arg text,done_arg boolean,remove_arg boolean,
 recorded_arg text,start_arg text,end_arg text,severity_arg integer
) returns uuid language plpgsql security definer set search_path='' as $fn$
declare
 u uuid:=auth.uid(); p jsonb; r public.bc_records%rowtype; ts timestamptz;
 local_now timestamp:=now() at time zone 'Asia/Bangkok'; a timestamp; b timestamp; minutes integer;
begin
 if u is null or not bc_private.is_member(fid) then raise exception 'not authorized' using errcode='42501'; end if;
 if rid is null or expected is null or expected<0 or kind_arg is distinct from 'pregnancy_log' or remove_arg is distinct from false or time_arg is not null or title_arg is not null or done_arg is not null then raise exception 'invalid request' using errcode='22023'; end if;
 if day_arg is null or day_arg<date '2000-01-01' or day_arg>local_now::date or note_arg is null or char_length(note_arg)>500
 or (weight_arg is not null and (weight_arg<1 or weight_arg>500 or weight_arg<>round(weight_arg,1)))
 or mood_arg is null or mood_arg not in ('','สบายดี','เหนื่อย','กังวล','อื่น ๆ')
 or (severity_arg is not null and severity_arg not between 1 and 5)
 or (weight_arg is null and mood_arg='' and trim(note_arg)='' and start_arg is null and severity_arg is null)
 then raise exception 'invalid journal' using errcode='22023'; end if;
 if recorded_arg is not null and (recorded_arg !~ '^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$' or day_arg+recorded_arg::time>local_now) then raise exception 'invalid recorded time' using errcode='22023';end if;
 if start_arg is not null then
  if start_arg !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'invalid start' using errcode='22023';end if;
  a:=start_arg::timestamp;
  if a<timestamp '2000-01-01' or a>local_now or to_char(a,'YYYY-MM-DD"T"HH24:MI')<>start_arg then raise exception 'invalid start' using errcode='22023';end if;
 end if;
 if end_arg is not null then
  if a is null or end_arg !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'invalid end' using errcode='22023';end if;
  b:=end_arg::timestamp;
  if b<a or b>local_now or to_char(b,'YYYY-MM-DD"T"HH24:MI')<>end_arg then raise exception 'invalid end' using errcode='22023';end if;
  minutes:=(extract(epoch from b-a)/60)::integer;
 end if;
 p:=jsonb_build_object('source','rc21','at',day_arg,'weight',weight_arg,'mood',mood_arg,'note',trim(note_arg),'journal_v2',true,'recorded_time',recorded_arg,'symptom_start',start_arg,'symptom_end',end_arg,'severity',severity_arg,'duration_min',minutes);
 ts:=(day_arg+coalesce(recorded_arg::time,time '00:00')) at time zone 'Asia/Bangkok';
 if expected=0 then
  insert into public.bc_records(id,family_id,kind,occurred_at,payload,created_by,updated_by,client_mutation_id) values(rid,fid,'pregnancy_log',ts,p,u,u,rid) on conflict(family_id,client_mutation_id) do nothing returning * into r;
  if not found then select * into r from public.bc_records where family_id=fid and client_mutation_id=rid;
   if not found or r.created_by<>u or r.kind<>'pregnancy_log' or r.payload<>p or r.deleted_at is not null then raise exception 'mutation conflict' using errcode='23505';end if;
  end if;
 else
  update public.bc_records set occurred_at=ts,payload=p,updated_by=u,updated_at=now(),version=version+1 where id=rid and family_id=fid and kind='pregnancy_log' and payload->>'source'='rc21' and version=expected and deleted_at is null returning * into r;
  if not found then raise exception 'version conflict' using errcode='40001';end if;
 end if;
 return r.id;
end $fn$;
revoke all on function bc_private.rc236_journal(uuid,uuid,bigint,text,date,text,numeric,text,text,text,boolean,boolean,text,text,text,integer) from public,anon,authenticated;
grant execute on function bc_private.rc236_journal(uuid,uuid,bigint,text,date,text,numeric,text,text,text,boolean,boolean,text,text,text,integer) to authenticated;
create or replace function public.bc236_journal(
 fid uuid,rid uuid,expected bigint,kind_arg text,day_arg date,time_arg text,weight_arg numeric,mood_arg text,note_arg text,title_arg text,done_arg boolean,remove_arg boolean,recorded_arg text,start_arg text,end_arg text,severity_arg integer
) returns uuid language sql security invoker set search_path='' as $fn$
 select bc_private.rc236_journal(fid,rid,expected,kind_arg,day_arg,time_arg,weight_arg,mood_arg,note_arg,title_arg,done_arg,remove_arg,recorded_arg,start_arg,end_arg,severity_arg)
$fn$;
revoke all on function public.bc236_journal(uuid,uuid,bigint,text,date,text,numeric,text,text,text,boolean,boolean,text,text,text,integer) from public,anon,authenticated;
grant execute on function public.bc236_journal(uuid,uuid,bigint,text,date,text,numeric,text,text,text,boolean,boolean,text,text,text,integer) to authenticated;
-- Protect richer journal records from silent metadata loss in older clients.
create or replace function bc_private.rc236_preserve_journal() returns trigger language plpgsql security invoker set search_path='' as $fn$
begin
 if old.kind='pregnancy_log' and old.payload->>'source'='rc21' and old.payload->>'journal_v2'='true'
 and new.payload->>'journal_v2' is distinct from 'true' then
  raise exception 'journal requires newer client' using errcode='40001';
 end if;
 return new;
end $fn$;
revoke all on function bc_private.rc236_preserve_journal() from public,anon,authenticated;
drop trigger if exists rc236_preserve_journal on public.bc_records;
create trigger rc236_preserve_journal before update of payload on public.bc_records for each row execute function bc_private.rc236_preserve_journal();
notify pgrst,'reload schema';
commit;
