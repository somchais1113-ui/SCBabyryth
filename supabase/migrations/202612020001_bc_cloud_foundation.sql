-- RC.19 phase A: private family database foundation.
-- Apply to a dedicated development Supabase project first.
begin;
create schema if not exists bc_private;
revoke all on schema bc_private from public, anon, authenticated;
grant usage on schema bc_private to authenticated;

create table public.bc_families (
 id uuid primary key default gen_random_uuid(),
 label text not null check (char_length(label) between 1 and 100),
 created_at timestamptz not null default now()
);
create table public.bc_family_members (
 family_id uuid not null references public.bc_families(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('owner','caregiver')),
 display_name text not null check (char_length(display_name) between 1 and 100),
 created_at timestamptz not null default now(),
 primary key (family_id,user_id)
);
create index bc_members_user_idx on public.bc_family_members(user_id,family_id);
create unique index bc_one_owner_per_family on public.bc_family_members(family_id) where role='owner';
create function bc_private.is_member(fid uuid)
 returns boolean language sql stable security definer set search_path = ''
 as $$ select exists(select 1 from public.bc_family_members m where m.family_id=fid and m.user_id=(select auth.uid())) $$;
revoke all on function bc_private.is_member(uuid) from public, anon, authenticated;
grant execute on function bc_private.is_member(uuid) to authenticated;

create table public.bc_child_profiles (
 family_id uuid primary key references public.bc_families(id) on delete cascade,
 name_th text not null default '' check(char_length(name_th)<=100),
 name_en text not null default '' check(char_length(name_en)<=100),
 birth_date date,
 sex text not null default '' check(sex in ('','female','male')),
 lifecycle text not null default 'pregnancy' check(lifecycle in ('pregnancy','baby')),
 due_date date,
 corrected_note text not null default '' check(char_length(corrected_note)<=500),
 version bigint not null default 1 check(version>0),
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null,
 check(lifecycle<>'pregnancy' or due_date is not null),
 check(lifecycle<>'baby' or birth_date is not null)
);

-- One record per activity, not one whole-family JSON snapshot.
-- Payload fields will receive per-kind validation in phase B before write APIs open.
create table public.bc_records (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.bc_families(id) on delete cascade,
 kind text not null check(kind in ('milk','sleep','diaper','other','growth','health','vaccine','observation','pregnancy_log','pregnancy_check','event','task','shopping','stock','expense','wellness','journal','handover','milestone_check')),
 occurred_at timestamptz not null,
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=32768),
 created_by uuid not null references auth.users(id) on delete restrict,
 updated_by uuid references auth.users(id) on delete set null,
 version bigint not null default 1 check(version>0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 deleted_at timestamptz,
 client_mutation_id uuid not null,
 unique(family_id,client_mutation_id)
);
create index bc_records_family_kind_time on public.bc_records(family_id,kind,occurred_at desc);
create index bc_records_family_updated on public.bc_records(family_id,updated_at,id);

-- Explicit grants: no public/anonymous access, no direct client writes yet.
alter table public.bc_families enable row level security;
alter table public.bc_family_members enable row level security;
alter table public.bc_child_profiles enable row level security;
alter table public.bc_records enable row level security;
revoke all on table public.bc_families, public.bc_family_members, public.bc_child_profiles, public.bc_records from public, anon, authenticated;
grant select on table public.bc_families, public.bc_family_members, public.bc_child_profiles, public.bc_records to authenticated;
create policy bc_family_read on public.bc_families for select to authenticated using (bc_private.is_member(id));
create policy bc_members_read on public.bc_family_members for select to authenticated using (bc_private.is_member(family_id));
create policy bc_child_read on public.bc_child_profiles for select to authenticated using (bc_private.is_member(family_id));
create policy bc_records_read on public.bc_records for select to authenticated using (bc_private.is_member(family_id));

-- Private image bucket. No client object policies yet: uploads/downloads are denied
-- until membership-scoped Storage policies and signed-URL tests are implemented.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('bc-family-media','bc-family-media',false,5242880,array['image/jpeg','image/png','image/webp']);
commit;
