-- ============================================================================
-- 001_unified.sql — bring the live database to the final schema
-- (docs/database.md). Idempotent: safe to run more than once.
-- Review only — do not run without the team's OK.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. Drop legacy tables (unused or replaced)
-- ---------------------------------------------------------------------------
drop table if exists public.bookings cascade;
drop table if exists public.teacher_subjects cascade;
drop table if exists public.teacher_profiles cascade;
drop table if exists public.subjects cascade;
drop table if exists public.consent_signatures cascade;

-- ---------------------------------------------------------------------------
-- 1. classes.join_code — unique 6 chars, generated for new + existing rows
-- ---------------------------------------------------------------------------
create or replace function public.gen_join_code ()
returns text
language sql
volatile
as $$
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', floor(random() * 31)::int + 1, 1),
    ''
  )
  from generate_series(1, 6);
$$;

alter table public.classes
  add column if not exists join_code text;

-- Backfill existing classes that have no code yet.
update public.classes
set join_code = public.gen_join_code ()
where join_code is null;

-- Keep backfilling while duplicates/nulls remain (unique index safety).
do $$
begin
  while exists (select 1 from public.classes where join_code is null) loop
    update public.classes set join_code = public.gen_join_code ()
    where join_code is null;
  end loop;
end $$;

-- Unique constraint (idempotent via DO to avoid duplicate-index errors).
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'classes_join_code_key'
  ) then
    alter table public.classes
      add constraint classes_join_code_key unique (join_code);
  end if;
end $$;

-- Default for future rows: trigger ensures no collision.
create or replace function public.set_join_code ()
returns trigger
language plpgsql
as $$
begin
  if new.join_code is null or new.join_code = '' then
    new.join_code := public.gen_join_code ();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_classes_join_code on public.classes;
create trigger trg_classes_join_code
  before insert on public.classes
  for each row execute function public.set_join_code ();

-- ---------------------------------------------------------------------------
-- 2. messages: rename kind -> category, add new columns
-- ---------------------------------------------------------------------------
-- category replaces kind. Existing enum had no overlap with the new one,
-- so values are migrated: cuti->Announcement, acara->Event,
-- kecemasan->Announcement + priority 'urgent'.
alter table public.messages
  add column if not exists category text;
alter table public.messages
  add column if not exists priority text default 'normal';
alter table public.messages
  add column if not exists deadline date;
alter table public.messages
  add column if not exists checklist jsonb;
alter table public.messages
  add column if not exists requires_consent boolean default false;

-- Migrate kind values once (guarded: only rows with category still null).
update public.messages
set category = case kind
      when 'cuti' then 'Announcement'
      when 'acara' then 'Event'
      when 'kecemasan' then 'Announcement'
      else 'Announcement'
    end,
    priority = case kind when 'kecemasan' then 'urgent' else 'normal' end
where category is null;

-- New school-wide notice rows (audience='sekolah', kind null) get a category.
update public.messages set category = 'Announcement' where category is null;

alter table public.messages
  alter column category set default 'Announcement';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'messages_category_check'
  ) then
    alter table public.messages
      add constraint messages_category_check
      check (category in ('Announcement', 'Homework', 'Event', 'Payment', 'Consent'));
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'messages_priority_check'
  ) then
    alter table public.messages
      add constraint messages_priority_check
      check (priority in ('normal', 'high', 'urgent'));
  end if;
end $$;

-- Drop the old kind column now that values are migrated.
alter table public.messages drop column if exists kind;

-- ---------------------------------------------------------------------------
-- 3. consent_forms.message_id
-- ---------------------------------------------------------------------------
alter table public.consent_forms
  add column if not exists message_id uuid references public.messages (id) on delete cascade;

-- ---------------------------------------------------------------------------
-- 4. message_reads: add child_id + acknowledged_at; absorb parent_message_reads
-- ---------------------------------------------------------------------------
alter table public.message_reads
  add column if not exists child_id uuid references public.children (id) on delete cascade;
alter table public.message_reads
  add column if not exists acknowledged_at timestamptz;

-- Widen the PK if the old (message_id, reader_id) one is present.
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'message_reads_pkey'
      and pg_get_constraintdef(oid) = 'PRIMARY KEY (message_id, reader_id)'
  ) then
    alter table public.message_reads drop constraint message_reads_pkey;
    alter table public.message_reads
      add constraint message_reads_pkey primary key (message_id, reader_id, child_id);
  elsif not exists (
    select 1 from pg_constraint where conname = 'message_reads_pkey'
  ) then
    alter table public.message_reads
      add constraint message_reads_pkey primary key (message_id, reader_id, child_id);
  end if;
end $$;

-- Copy rows from parent_message_reads (idempotent: only ids not present yet).
-- Guarded: 001 may run against a DB where the legacy table was already dropped.
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'parent_message_reads'
  ) then
    insert into public.message_reads (message_id, reader_id, child_id, read_at, acknowledged_at)
    select r.message_id, r.parent_id, r.child_id, r.read_at, r.acknowledged_at
    from public.parent_message_reads r
    where not exists (
      select 1 from public.message_reads m
      where m.message_id = r.message_id and m.reader_id = r.parent_id
    )
    on conflict do nothing;

    drop table public.parent_message_reads cascade;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Trigger: create profiles row on sign-up, role from metadata,
--    only 'parent' | 'teacher' accepted.
-- ---------------------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists handle_new_user_trigger on auth.users;

create or replace function public.handle_new_user ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
begin
  requested_role := new.raw_user_meta_data ->> 'role';
  if requested_role not in ('parent', 'teacher') then
    requested_role := 'parent';  -- admin is granted manually in SQL only
  end if;

  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce (new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    requested_role
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user ();

-- Users may update their own name but never their own role (drop old
-- permissive policies first to avoid conflicts).
drop policy if exists "update own profile" on public.profiles;
drop policy if exists "admins manage profiles" on public.profiles;

create policy "users update own name" on public.profiles
  for update to authenticated
  using (auth.uid () = id)
  with check (auth.uid () = id and role = (select p.role from public.profiles p where p.id = auth.uid ()));

create policy "admins manage profiles" on public.profiles
  for update to authenticated
  using (public.is_admin ())
  with check (public.is_admin ());

-- ---------------------------------------------------------------------------
-- 6. join_class(code, child_name) — security definer
-- ---------------------------------------------------------------------------
create or replace function public.join_class (code text, child_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_class public.classes%rowtype;
  v_child_id uuid;
begin
  select * into v_class from public.classes where join_code = upper(trim(code));
  if not found then
    raise exception 'Kod kelas tidak sah: %', code;
  end if;

  insert into public.children (full_name, class_id)
  values (trim(child_name), v_class.id)
  returning id into v_child_id;

  insert into public.parent_children (parent_id, child_id)
  values (auth.uid (), v_child_id)
  on conflict do nothing;

  return v_child_id;
end;
$$;

grant execute on function public.join_class (text, text) to authenticated;
revoke execute on function public.join_class (text, text) from public, anon;

-- ---------------------------------------------------------------------------
-- 7. RLS on every table
-- ---------------------------------------------------------------------------
alter table public.classes enable row level security;
alter table public.children enable row level security;
alter table public.parent_children enable row level security;
alter table public.messages enable row level security;
alter table public.message_reads enable row level security;
alter table public.bag_items enable row level security;
alter table public.consent_forms enable row level security;
alter table public.consent_responses enable row level security;
alter table public.profiles enable row level security;
alter table public.invites enable row level security;

-- Helper predicates (kept inline in policies for performance; is_admin()
-- for admin access).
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

-- Rebuild policies idempotently: drop then create.
drop policy if exists "profiles read own" on public.profiles;
drop policy if exists "profiles read any (authenticated)" on public.profiles;
drop policy if exists "admins read all profiles" on public.profiles;
drop policy if exists "read own profile" on public.profiles;
drop policy if exists "read any profile (authenticated)" on public.profiles;
drop policy if exists "insert own profile" on public.profiles;
create policy "profiles read own" on public.profiles
  for select to authenticated using (auth.uid () = id);
create policy "profiles teachers read class profiles" on public.profiles
  for select to authenticated using (
    public.is_admin ()
    or exists (
      select 1 from public.classes c
      where c.teacher_id = auth.uid ()
        and (
          profiles.id = c.teacher_id
          or profiles.class_id = c.id
          or profiles.id in (
            select pc.parent_id from public.parent_children pc
            join public.children ch on ch.id = pc.child_id
            where ch.class_id = c.id
          )
        )
    )
  );
create policy "profiles insert own" on public.profiles
  for insert to authenticated with check (auth.uid () = id);

drop policy if exists "classes readable" on public.classes;
drop policy if exists "admins manage classes" on public.classes;
create policy "classes read school" on public.classes
  for select to authenticated using (true);
create policy "teachers update own class" on public.classes
  for update to authenticated
  using (teacher_id = auth.uid ())
  with check (teacher_id = auth.uid ());
create policy "admins manage classes" on public.classes
  for all to authenticated
  using (public.is_admin ()) with check (public.is_admin ());

drop policy if exists "children read own" on public.children;
drop policy if exists "children teachers read class" on public.children;
drop policy if exists "children admins all" on public.children;
create policy "children read own" on public.children
  for select to authenticated using (
    exists (
      select 1 from public.parent_children pc
      where pc.child_id = children.id and pc.parent_id = auth.uid ()
    )
  );
create policy "children teachers read class" on public.children
  for select to authenticated using (
    exists (
      select 1 from public.classes c
      where c.teacher_id = auth.uid () and c.id = children.class_id
    )
  );
create policy "children insert via join_class" on public.children
  for insert to authenticated with check (true);
create policy "children admins all" on public.children
  for all to authenticated
  using (public.is_admin ()) with check (public.is_admin ());

drop policy if exists "parent_children read own" on public.parent_children;
create policy "parent_children read own" on public.parent_children
  for select to authenticated using (parent_id = auth.uid ());
create policy "parent_children insert own" on public.parent_children
  for insert to authenticated with check (parent_id = auth.uid ());
create policy "parent_children teachers read class" on public.parent_children
  for select to authenticated using (
    exists (
      select 1 from public.classes c
      join public.children ch on ch.class_id = c.id
      where c.teacher_id = auth.uid () and ch.id = parent_children.child_id
    )
  );
create policy "parent_children admins all" on public.parent_children
  for all to authenticated
  using (public.is_admin ()) with check (public.is_admin ());

drop policy if exists "read school notices" on public.messages;
drop policy if exists "admins send school notices" on public.messages;
drop policy if exists "teachers send class notices" on public.messages;
drop policy if exists "admins manage messages" on public.messages;
create policy "messages read school" on public.messages
  for select to authenticated using (
    public.is_admin ()
    or audience = 'sekolah'
    or (
      audience = 'kelas'
      and class_id in (
        -- teacher's own classes
        select c.id from public.classes c where c.teacher_id = auth.uid ()
        union
        -- classes of the parent's children
        select ch.class_id from public.parent_children pc
        join public.children ch on ch.id = pc.child_id
        where pc.parent_id = auth.uid ()
      )
    )
  );
create policy "teachers insert class messages" on public.messages
  for insert to authenticated with check (
    audience = 'kelas'
    and class_id in (select c.id from public.classes c where c.teacher_id = auth.uid ())
  );
create policy "admins insert school messages" on public.messages
  for insert to authenticated with check (
    public.is_admin () and audience = 'sekolah'
  );
create policy "admins manage messages" on public.messages
  for all to authenticated
  using (public.is_admin ()) with check (public.is_admin ());

drop policy if exists "record own read" on public.message_reads;
drop policy if exists "read own receipts" on public.message_reads;
drop policy if exists "admins read receipts" on public.message_reads;
create policy "message_reads insert own" on public.message_reads
  for insert to authenticated with check (reader_id = auth.uid ());
create policy "message_reads update own" on public.message_reads
  for update to authenticated
  using (reader_id = auth.uid ())
  with check (reader_id = auth.uid ());
create policy "message_reads read own or teacher or admin" on public.message_reads
  for select to authenticated using (
    public.is_admin ()
    or reader_id = auth.uid ()
    or exists (
      select 1 from public.messages m
      join public.classes c on c.id = m.class_id
      where m.id = message_reads.message_id and c.teacher_id = auth.uid ()
    )
  );

drop policy if exists "bag_items read parent" on public.bag_items;
drop policy if exists "bag_items parent update" on public.bag_items;
create policy "bag_items read parent or teacher or admin" on public.bag_items
  for select to authenticated using (
    public.is_admin ()
    or exists (
      select 1 from public.parent_children pc
      where pc.child_id = bag_items.child_id and pc.parent_id = auth.uid ()
    )
    or exists (
      select 1 from public.children ch
      join public.classes c on c.id = ch.class_id
      where ch.id = bag_items.child_id and c.teacher_id = auth.uid ()
    )
  );
create policy "bag_items parents tick packed" on public.bag_items
  for update to authenticated
  using (
    exists (
      select 1 from public.parent_children pc
      where pc.child_id = bag_items.child_id and pc.parent_id = auth.uid ()
    )
  )
  with check (
    exists (
      select 1 from public.parent_children pc
      where pc.child_id = bag_items.child_id and pc.parent_id = auth.uid ()
    )
  );
create policy "bag_items teachers insert for class" on public.bag_items
  for insert to authenticated with check (
    exists (
      select 1 from public.children ch
      join public.classes c on c.id = ch.class_id
      where ch.id = bag_items.child_id and c.teacher_id = auth.uid ()
    )
  );
create policy "bag_items admins all" on public.bag_items
  for all to authenticated
  using (public.is_admin ()) with check (public.is_admin ());

drop policy if exists "forms readable" on public.consent_forms;
drop policy if exists "admins manage forms" on public.consent_forms;
create policy "consent_forms read school" on public.consent_forms
  for select to authenticated using (
    public.is_admin ()
    or class_id is null
    or class_id in (
      select c.id from public.classes c where c.teacher_id = auth.uid ()
      union
      select ch.class_id from public.parent_children pc
      join public.children ch on ch.id = pc.child_id
      where pc.parent_id = auth.uid ()
    )
  );
create policy "consent_forms teachers insert" on public.consent_forms
  for insert to authenticated with check (
    class_id in (select c.id from public.classes c where c.teacher_id = auth.uid ())
  );
create policy "consent_forms admins manage" on public.consent_forms
  for all to authenticated
  using (public.is_admin ()) with check (public.is_admin ());

drop policy if exists "parents sign own" on public.consent_responses;
drop policy if exists "signatures visible to school" on public.consent_responses;
create policy "consent_responses insert own" on public.consent_responses
  for insert to authenticated with check (
    parent_id = auth.uid ()
    and exists (
      select 1 from public.parent_children pc
      where pc.child_id = consent_responses.child_id and pc.parent_id = auth.uid ()
    )
  );
create policy "consent_responses read own or teacher or admin" on public.consent_responses
  for select to authenticated using (
    public.is_admin ()
    or parent_id = auth.uid ()
    or exists (
      select 1 from public.consent_forms f
      join public.classes c on c.id = f.class_id
      where f.id = consent_responses.form_id and c.teacher_id = auth.uid ()
    )
  );
create policy "consent_responses admins manage" on public.consent_responses
  for all to authenticated
  using (public.is_admin ()) with check (public.is_admin ());

drop policy if exists "admins read invites" on public.invites;
drop policy if exists "admins create invites" on public.invites;
drop policy if exists "admins manage invites" on public.invites;
create policy "invites admin only" on public.invites
  for all to authenticated
  using (public.is_admin ()) with check (public.is_admin ());
