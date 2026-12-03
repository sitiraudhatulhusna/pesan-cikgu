-- pesan-cikgu admin portal schema + Row Level Security
-- REVIEW ONLY – do not run yet. Complements supabase/schema.sql.
--
-- Notes for the team:
-- * Run supabase/schema.sql FIRST (this script alters public.profiles,
--   which schema.sql creates).
-- * profiles.role is extended with 'admin' and 'parent' (schema.sql only had
--   'student'/'teacher'; parents are the primary audience of this app).
-- * The booking-thread `messages` table from schema.sql is replaced by a
--   unified `messages` table with an audience column (whole school or one
--   class). If we later want booking chat back, re-add it as
--   `booking_messages` so the two don't collide.

-- ---------------------------------------------------------------- roles
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('admin', 'teacher', 'parent'));

-- New signups (from the auth trigger in schema.sql) land as parents by
-- default; schema.sql's default 'student' no longer satisfies the check.
alter table public.profiles alter column role set default 'parent';

-- ---------------------------------------------------------------- tables
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid (),
  name text not null unique,
  level int not null check (level between 1 and 6),
  teacher_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now ()
);

-- Which class a parent belongs to (null for admins/teachers).
alter table public.profiles
  add column if not exists class_id uuid references public.classes (id) on delete set null;

drop table if exists public.messages;
create table public.messages (
  id uuid primary key default gen_random_uuid (),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('cuti', 'acara', 'kecemasan')),
  title text not null,
  body text not null default '',
  audience text not null check (audience in ('kelas', 'sekolah')),
  class_id uuid references public.classes (id) on delete cascade, -- null when audience = 'sekolah'
  created_at timestamptz not null default now ()
);

create table if not exists public.message_reads (
  message_id uuid not null references public.messages (id) on delete cascade,
  reader_id uuid not null references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now (),
  primary key (message_id, reader_id)
);

create table if not exists public.consent_forms (
  id uuid primary key default gen_random_uuid (),
  title text not null,
  class_id uuid references public.classes (id) on delete cascade, -- null = whole school
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now ()
);

create table if not exists public.consent_signatures (
  form_id uuid not null references public.consent_forms (id) on delete cascade,
  parent_id uuid not null references public.profiles (id) on delete cascade,
  signed_at timestamptz not null default now (),
  primary key (form_id, parent_id)
);

-- "+ Tambah akaun" creates an invite; the actual profile row only exists
-- once the invited person signs up.
create table if not exists public.invites (
  id uuid primary key default gen_random_uuid (),
  email text not null unique,
  role text not null check (role in ('teacher', 'parent')),
  class_id uuid references public.classes (id) on delete set null,
  invited_by uuid references public.profiles (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now ()
);

create index if not exists messages_class_idx on public.messages (class_id, created_at desc);
create index if not exists messages_audience_idx on public.messages (audience, created_at desc);
create index if not exists profiles_class_idx on public.profiles (class_id);

-- ---------------------------------------------------------------- helper
create or replace function public.is_admin ()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid () and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------- RLS
alter table public.classes enable row level security;
alter table public.messages enable row level security;
alter table public.message_reads enable row level security;
alter table public.consent_forms enable row level security;
alter table public.consent_signatures enable row level security;
alter table public.invites enable row level security;

-- profiles (adds to the policies in schema.sql)
create policy "admins read all profiles" on public.profiles
  for select to authenticated using (public.is_admin ());
create policy "admins manage profiles" on public.profiles
  for all to authenticated using (public.is_admin ()) with check (public.is_admin ());

-- classes: readable by the school community, writable by admins only
create policy "classes readable" on public.classes
  for select to authenticated using (true);
create policy "admins manage classes" on public.classes
  for all to authenticated using (public.is_admin ()) with check (public.is_admin ());

-- messages: school-wide visible to everyone in the school, class messages
-- only to that class's members; only admins may send school-wide notices.
create policy "read school notices" on public.messages
  for select to authenticated
  using (
    audience = 'sekolah'
    or public.is_admin ()
    or class_id is null
    or class_id = (select class_id from public.profiles where id = auth.uid ())
    or class_id = (select c.id from public.classes c where c.teacher_id = auth.uid ())
  );
create policy "admins send school notices" on public.messages
  for insert to authenticated
  with check (public.is_admin () and audience = 'sekolah');
create policy "teachers send class notices" on public.messages
  for insert to authenticated
  with check (
    audience = 'kelas'
    and class_id = (
      select c.id from public.classes c where c.teacher_id = auth.uid ()
    )
  );
create policy "admins manage messages" on public.messages
  for all to authenticated using (public.is_admin ()) with check (public.is_admin ());

-- read receipts: users record their own reads; admins and the sender can
-- see who read a notice (needed for the read-% stats).
create policy "record own read" on public.message_reads
  for insert to authenticated with check (auth.uid () = reader_id);
create policy "read own receipts" on public.message_reads
  for select to authenticated using (auth.uid () = reader_id);
create policy "admins read receipts" on public.message_reads
  for select to authenticated using (public.is_admin ());

-- consent forms / signatures
create policy "forms readable" on public.consent_forms
  for select to authenticated using (true);
create policy "admins manage forms" on public.consent_forms
  for all to authenticated using (public.is_admin ()) with check (public.is_admin ());
create policy "parents sign own" on public.consent_signatures
  for insert to authenticated with check (auth.uid () = parent_id);
create policy "signatures visible to school" on public.consent_signatures
  for select to authenticated using (true);

-- invites: admin-only, school-wide stats live behind this too
create policy "admins read invites" on public.invites
  for select to authenticated using (public.is_admin ());
create policy "admins create invites" on public.invites
  for insert to authenticated with check (public.is_admin ());
create policy "admins manage invites" on public.invites
  for all to authenticated using (public.is_admin ()) with check (public.is_admin ());
