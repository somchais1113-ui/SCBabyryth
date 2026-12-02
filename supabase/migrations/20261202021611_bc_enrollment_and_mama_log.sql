begin;
create table bc_private.pending_members (
 email text primary key check(email=lower(trim(email))),
 family_id uuid not null references public.bc_families(id) on delete cascade,
 role text not null check(role in ('owner','caregiver')),
 display_name text not null check(char_length(display_name) between 1 and 100),
 claimed_by uuid references auth.users(id) on delete restrict,
 claimed_at timestamptz
);
alter table bc_private.pending_members enable row level security;
revoke all on bc_private.pending_members from public,anon,authenticated;
create function bc_private.claim_membership() returns boolean
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); e text; p bc_private.pending_members%rowtype;
begin
 if u is null then return false; end if;
 select lower(trim(email)) into e from auth.users where id=u and email_confirmed_at is not null and not coalesce(is_anonymous,false);
 if e is null then return false; end if;
 select * into p from bc_private.pending_members where email=e for update;
 if not found then return false; end if;
 if p.claimed_by is not null then return p.claimed_by=u; end if;
 insert into public.bc_family_members(family_id,user_id,role,display_name) values(p.family_id,u,p.role,p.display_name)
 on conflict(family_id,user_id) do nothing;
 update bc_private.pending_members set claimed_by=u,claimed_at=now() where email=e;
 return true;
end $$;
revoke all on function bc_private.claim_membership() from public,anon,authenticated;
grant execute on function bc_private.claim_membership() to authenticated;
create function public.bc_claim_membership() returns boolean language sql security invoker set search_path='' as $$select bc_private.claim_membership()$$;
revoke all on function public.bc_claim_membership() from public,anon,authenticated;
grant execute on function public.bc_claim_membership() to authenticated;

create function bc_private.add_mama_log(fid uuid,mid uuid,day date,weight numeric,mood text,note text) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); p jsonb; r public.bc_records%rowtype; ts timestamptz;
begin
 if u is null or not bc_private.is_member(fid) then raise exception 'not authorized' using errcode='42501'; end if;
 if mid is null or day is null or day>(now() at time zone 'Asia/Bangkok')::date or day<date '2000-01-01'
 or (weight is not null and (weight<1 or weight>500 or weight<>round(weight,1)))
 or mood is null or mood not in ('','สบายดี','เหนื่อย','กังวล','อื่น ๆ') or note is null or char_length(note)>500
 or (weight is null and mood='' and trim(note)='') then raise exception 'invalid log' using errcode='22023'; end if;
 ts:=day::timestamp at time zone 'Asia/Bangkok';
 p:=jsonb_build_object('at',day,'weight',weight,'mood',mood,'note',trim(note));
 insert into public.bc_records(family_id,kind,occurred_at,payload,created_by,updated_by,client_mutation_id)
 values(fid,'pregnancy_log',ts,p,u,u,mid) on conflict(family_id,client_mutation_id) do nothing returning * into r;
 if not found then
 select * into r from public.bc_records where family_id=fid and client_mutation_id=mid;
 if r.created_by<>u or r.kind<>'pregnancy_log' or r.payload<>p or r.occurred_at<>ts or r.deleted_at is not null then raise exception 'mutation conflict' using errcode='23505'; end if;
 end if;
 return r.id;
end $$;
revoke all on function bc_private.add_mama_log(uuid,uuid,date,numeric,text,text) from public,anon,authenticated;
grant execute on function bc_private.add_mama_log(uuid,uuid,date,numeric,text,text) to authenticated;
create function public.bc_add_mama_log(fid uuid,mid uuid,day date,weight numeric,mood text,note text) returns uuid
language sql security invoker set search_path='' as $$select bc_private.add_mama_log(fid,mid,day,weight,mood,note)$$;
revoke all on function public.bc_add_mama_log(uuid,uuid,date,numeric,text,text) from public,anon,authenticated;
grant execute on function public.bc_add_mama_log(uuid,uuid,date,numeric,text,text) to authenticated;
alter publication supabase_realtime add table public.bc_records;
commit;