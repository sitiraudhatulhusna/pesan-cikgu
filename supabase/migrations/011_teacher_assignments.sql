-- ============================================================================
-- 011_teacher_assignments.sql — support ALL primary school teachers
--
-- Pesan Cikgu previously assumed every teacher is a class teacher
-- (classes.teacher_id). This migration adds:
--   1. academic_years          — one row per academic year, is_current flag
--   2. subjects                — seeded primary-school subject catalog
--   3. teacher_class_assignments — homeroom (guru kelas) roles per year
--   4. teacher_subject_assignments — subject × class grid per year
--   5. messages.subject_id     — NULL = class message, set = subject message
--   6. list_class_directory()  — safe class picker RPC (no join_code leak)
--   7. subject-teacher widening of three 001 policies (receipts, consent,
--      bag items)
--
-- Historical records are preserved: assignment rows are keyed by academic
-- year, so a new year simply adds new rows; nothing is overwritten.
-- classes.teacher_id remains the live homeroom link that existing RLS and
-- portal code depend on, kept in sync by the sync_class_teacher trigger.
--
-- Numbering note: 010 is reserved by feature/share-and-admin-fixes
-- (010_admin_notice_edit.sql, PR pending review).
--
-- RLS compatibility: replaces exactly these master policies —
--   messages:  "teachers insert class messages" (001),
--              "messages read school" (001)
--   message_reads: "message_reads read own or teacher or admin" (001/002)
--   consent_forms: "consent_forms teachers insert" (001)
--   bag_items: "bag_items teachers insert for class" (001)
-- All are dropped with `drop policy if exists` and re-created as supersets.
-- 007's admin policies are untouched. Fully idempotent.
--
-- CORRECTNESS NOTE: every column reference inside a policy subquery that
-- refers to the policy's own table is explicitly qualified with the table
-- name (e.g. messages.class_id). Unqualified references would bind to the
-- subquery's own table and silently turn the check into a tautology.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Academic years
-- ---------------------------------------------------------------------------
create table if not exists public.academic_years (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_current boolean not null default false,
  created_at timestamptz not null default now()
);

-- Only one current year at a time.
create unique index if not exists academic_years_one_current
  on public.academic_years (is_current)
  where is_current;

-- Seed the current Malaysian school session.
-- Safe when another year is already current: the partial unique index
-- academic_years_one_current allows only one is_current row, so inserting
-- a second true row would fail. Instead: if no year is current, insert as
-- current; if some year is already current, insert '2026/2027' as a plain
-- (non-current) row — flipping the current year is an explicit admin
-- decision, never a migration side effect.
insert into public.academic_years (name, is_current)
select '2026/2027', not exists (
  select 1 from public.academic_years where is_current
)
where not exists (
  select 1 from public.academic_years where name = '2026/2027'
);

alter table public.academic_years enable row level security;

drop policy if exists "academic years readable" on public.academic_years;
create policy "academic years readable" on public.academic_years
  for select to authenticated using (true);
drop policy if exists "admins manage academic years" on public.academic_years;
create policy "admins manage academic years" on public.academic_years
  for all to authenticated
  using (public.rls_my_role() = 'admin')
  with check (public.rls_my_role() = 'admin');

create or replace function public.rls_current_academic_year()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.academic_years where is_current limit 1;
$$;

-- Lock the helper down: functions default to EXECUTE granted to PUBLIC, so
-- without these revokes an anonymous (anon-key) caller could invoke them.
revoke execute on function public.rls_current_academic_year() from public;
revoke execute on function public.rls_current_academic_year() from anon;
grant execute on function public.rls_current_academic_year() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Subjects (catalog recreated here; the old subjects table was dropped
--    by 001_unified.sql). Seeded with the standard primary-school list.
-- ---------------------------------------------------------------------------
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

insert into public.subjects (name) values
  ('Bahasa Melayu'),
  ('Bahasa Inggeris'),
  ('Matematik'),
  ('Sains'),
  ('Sejarah'),
  ('Pendidikan Islam'),
  ('Pendidikan Moral'),
  ('Pendidikan Jasmani'),
  ('Pendidikan Kesihatan'),
  ('Seni Visual'),
  ('Muzik'),
  ('Reka Bentuk dan Teknologi'),
  ('Pendidikan Jawi')
on conflict (name) do nothing;

alter table public.subjects enable row level security;

drop policy if exists "subjects readable" on public.subjects;
create policy "subjects readable" on public.subjects
  for select to authenticated using (true);
drop policy if exists "admins manage subjects" on public.subjects;
create policy "admins manage subjects" on public.subjects
  for all to authenticated
  using (public.rls_my_role() = 'admin')
  with check (public.rls_my_role() = 'admin');

-- ---------------------------------------------------------------------------
-- 3. Teacher class assignments (guru kelas roles per academic year)
--    PK includes the year so past assignments survive year rollover.
-- ---------------------------------------------------------------------------
create table if not exists public.teacher_class_assignments (
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  academic_year_id uuid not null references public.academic_years (id) on delete cascade,
  is_class_teacher boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (teacher_id, class_id, academic_year_id)
);

-- One homeroom teacher per class per year; a teacher leads at most one class
-- per year (they may still teach many subjects).
create unique index if not exists teacher_class_one_per_class
  on public.teacher_class_assignments (class_id, academic_year_id)
  where is_class_teacher;
create unique index if not exists teacher_class_one_homeroom_per_year
  on public.teacher_class_assignments (teacher_id, academic_year_id)
  where is_class_teacher;

alter table public.teacher_class_assignments enable row level security;

drop policy if exists "teachers manage own class assignments"
  on public.teacher_class_assignments;
create policy "teachers manage own class assignments"
  on public.teacher_class_assignments
  for all to authenticated
  using (
    public.rls_my_role() = 'teacher'
    and teacher_id = auth.uid()
    -- only the current year is editable; past years are history
    and academic_year_id = public.rls_current_academic_year()
  )
  with check (
    public.rls_my_role() = 'teacher'
    and teacher_id = auth.uid()
    and academic_year_id = public.rls_current_academic_year()
  );
drop policy if exists "admins manage class assignments"
  on public.teacher_class_assignments;
create policy "admins manage class assignments"
  on public.teacher_class_assignments
  for all to authenticated
  using (public.rls_my_role() = 'admin')
  with check (public.rls_my_role() = 'admin');
drop policy if exists "teachers read own assignment history"
  on public.teacher_class_assignments;
create policy "teachers read own assignment history"
  on public.teacher_class_assignments
  for select to authenticated using (teacher_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 4. Teacher subject assignments (subject × class grid per academic year)
-- ---------------------------------------------------------------------------
create table if not exists public.teacher_subject_assignments (
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  academic_year_id uuid not null references public.academic_years (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (teacher_id, subject_id, class_id, academic_year_id)
);

alter table public.teacher_subject_assignments enable row level security;

drop policy if exists "teachers manage own subject assignments"
  on public.teacher_subject_assignments;
create policy "teachers manage own subject assignments"
  on public.teacher_subject_assignments
  for all to authenticated
  using (
    public.rls_my_role() = 'teacher'
    and teacher_id = auth.uid()
    and academic_year_id = public.rls_current_academic_year()
  )
  with check (
    public.rls_my_role() = 'teacher'
    and teacher_id = auth.uid()
    and academic_year_id = public.rls_current_academic_year()
  );
drop policy if exists "admins manage subject assignments"
  on public.teacher_subject_assignments;
create policy "admins manage subject assignments"
  on public.teacher_subject_assignments
  for all to authenticated
  using (public.rls_my_role() = 'admin')
  with check (public.rls_my_role() = 'admin');
drop policy if exists "teachers read own subject assignment history"
  on public.teacher_subject_assignments;
create policy "teachers read own subject assignment history"
  on public.teacher_subject_assignments
  for select to authenticated using (teacher_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Class-teacher sync trigger.
-- Keeps classes.teacher_id (the live homeroom link existing RLS relies on)
-- in step with CURRENT-YEAR assignments only:
--   INSERT claiming homeroom               → claim the class (raises if the
--                                            class is still claimed by a
--                                            different teacher)
--   UPDATE claiming/clearing/moving        → release old claim only if this
--                                            teacher still holds it, then
--                                            claim the new class
--   DELETE of a current-year row           → release only this teacher's claim
-- Rules enforced in every branch:
--   - only current-year rows affect the live link (historical changes are
--     no-ops for classes)
--   - the release branch matches classes.teacher_id = the acting teacher,
--     so one teacher's row can never clear another teacher's claim
--     (e.g. after an admin re-assigns the class to someone else)
-- ---------------------------------------------------------------------------
create or replace function public.sync_class_teacher()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current uuid := public.rls_current_academic_year();
begin
  -- INSERT: claim the class for the new current-year homeroom teacher.
  -- The unique index teacher_class_one_per_class prevents a duplicate
  -- assignment row, but classes.teacher_id could still hold a claim from
  -- an admin-side edit. Overwriting another teacher's live claim silently
  -- would hide a reassignment mistake, so raise instead — reassignment
  -- goes through UPDATE (release old claim, then claim), or the admin
  -- clears classes.teacher_id first.
  if tg_op = 'INSERT' then
    if new.is_class_teacher
       and new.academic_year_id = v_current
       and exists (
         select 1 from public.classes
         where id = new.class_id
           and teacher_id is not null
           and teacher_id is distinct from new.teacher_id
       ) then
      raise exception
        'Kelas sudah ditugaskan kepada cikgu lain. Jalankan penugasan semula melalui kemas kini (UPDATE), bukan kemasukan baharu (INSERT).';
    end if;

    if new.is_class_teacher and new.academic_year_id = v_current then
      update public.classes
      set teacher_id = new.teacher_id
      where id = new.class_id;
    end if;

  -- UPDATE: release the old class if the row previously claimed it and the
  -- row no longer does (cleared flag, moved to another class, or another
  -- year) — then claim the new class if the row still claims homeroom now.
  elsif tg_op = 'UPDATE' then
    if old.is_class_teacher
       and old.academic_year_id = v_current
       and (
         not new.is_class_teacher
         or new.class_id is distinct from old.class_id
         or new.teacher_id is distinct from old.teacher_id
         or new.academic_year_id is distinct from old.academic_year_id
       )
       and exists (
         select 1 from public.classes
         where id = old.class_id and teacher_id = old.teacher_id
       ) then
      update public.classes
      set teacher_id = null
      where id = old.class_id and teacher_id = old.teacher_id;
    end if;

    if new.is_class_teacher
       and new.academic_year_id = v_current
       and (
         not old.is_class_teacher
         or old.class_id is distinct from new.class_id
         or old.teacher_id is distinct from new.teacher_id
         or old.academic_year_id is distinct from new.academic_year_id
       ) then
      -- Same overwrite guard as INSERT: the class may be claimed by
      -- another teacher via an admin-side edit that has no assignment row.
      if exists (
        select 1 from public.classes
        where id = new.class_id
          and teacher_id is not null
          and teacher_id is distinct from new.teacher_id
      ) then
        raise exception
          'Kelas sudah ditugaskan kepada cikgu lain. Jalankan penugasan semula melalui kemas kini (UPDATE), bukan kemasukan baharu (INSERT).';
      end if;

      update public.classes
      set teacher_id = new.teacher_id
      where id = new.class_id;
    end if;

  -- DELETE: release the class only if it is a current-year row and this
  -- teacher still holds the live link.
  elsif tg_op = 'DELETE' then
    if old.is_class_teacher
       and old.academic_year_id = v_current
       and exists (
         select 1 from public.classes
         where id = old.class_id and teacher_id = old.teacher_id
       ) then
      update public.classes
      set teacher_id = null
      where id = old.class_id and teacher_id = old.teacher_id;
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  else
    return new;
  end if;
end;
$$;

drop trigger if exists sync_class_teacher_on_assignment
  on public.teacher_class_assignments;
create trigger sync_class_teacher_on_assignment
  after insert or update or delete
  on public.teacher_class_assignments
  for each row
  execute function public.sync_class_teacher();


-- Backfill existing live class-teacher links into the current academic year.
-- This preserves access for teachers already assigned through classes.teacher_id
-- before the new assignment-based RLS policies take effect. Subject assignments
-- are intentionally not backfilled because the legacy schema has no reliable
-- teacher-to-subject mapping.
insert into public.teacher_class_assignments (
  teacher_id,
  class_id,
  academic_year_id,
  is_class_teacher
)
select
  c.teacher_id,
  c.id,
  ay.id,
  true
from public.classes c
join public.profiles p
  on p.id = c.teacher_id
 and p.role = 'teacher'
join public.academic_years ay
  on ay.is_current = true
where c.teacher_id is not null
on conflict (teacher_id, class_id, academic_year_id) do nothing;

-- ---------------------------------------------------------------------------
-- 5. messages.subject_id — class message (NULL) vs subject message (set)
-- ---------------------------------------------------------------------------
alter table public.messages
  add column if not exists subject_id uuid references public.subjects (id)
  on delete set null;

-- ---------------------------------------------------------------------------
-- 6. Message policies covering both announcement types.
--    Replaces master's "teachers insert class messages" and
--    "messages read school" policies (001). All references to the messages
--    row are explicitly qualified as messages.<column>.
-- ---------------------------------------------------------------------------
drop policy if exists "teachers insert class messages" on public.messages;
drop policy if exists "teachers insert own class" on public.messages;
drop policy if exists "teachers insert assigned class messages" on public.messages;

create policy "teachers insert assigned class messages" on public.messages
  for insert to authenticated
  with check (
    public.is_admin ()
    or (
      messages.audience = 'kelas'
      and messages.class_id is not null
      and messages.sender_id = auth.uid()
      and (
        -- Pesanan Guru Kelas: homeroom teacher of the class
        exists (
          select 1
          from public.teacher_class_assignments tca
          where tca.class_id = messages.class_id
            and tca.teacher_id = auth.uid()
            and tca.is_class_teacher
            and tca.academic_year_id = public.rls_current_academic_year()
        )
        or (
          -- Pesanan Guru Subjek: assigned subject × class, subject must match
          messages.subject_id is not null
          and exists (
            select 1
            from public.teacher_subject_assignments tsa
            where tsa.class_id = messages.class_id
              and tsa.subject_id = messages.subject_id
              and tsa.teacher_id = auth.uid()
              and tsa.academic_year_id = public.rls_current_academic_year()
          )
        )
      )
    )
  );

-- Subject teachers may read messages in classes they teach (for the posts
-- list and receipts) even without a homeroom assignment. Replaces master's
-- "messages read school" policy (001), keeping all of its existing branches
-- (admin, sekolah, homeroom teacher, parents-of-children) and adding the
-- subject-assignment branch.
drop policy if exists "messages read school" on public.messages;
drop policy if exists "teachers read assigned class messages" on public.messages;
-- (the second drop makes re-running this migration idempotent)

create policy "teachers read assigned class messages" on public.messages
  for select to authenticated
  using (
    public.is_admin ()
    or messages.audience = 'sekolah'
    or messages.sender_id = auth.uid()
    or (
      messages.audience = 'kelas'
      and messages.class_id is not null
      and (
        -- Homeroom branch: any current or historical teacher_class_assignments
        -- row with is_class_teacher proves this teacher led the class at some
        -- point, so they retain read access to that class's messages (their
        -- own historical posts stay visible after year rollover).
        -- INTENTIONAL: no academic_year_id filter here — messages carry no
        -- academic-year column, so era-level scoping is not possible; access
        -- is limited to classes the teacher actually led, never the whole
        -- school. If the product later wants current-homeroom-only access,
        -- add `and tca.academic_year_id = rls_current_academic_year()`.
        exists (
          select 1
          from public.teacher_class_assignments tca
          where tca.class_id = messages.class_id
            and tca.teacher_id = auth.uid()
            and tca.is_class_teacher
        )
        -- Subject teacher: must hold the EXACT subject × class assignment
        -- for the current academic year, and the message must itself be a
        -- subject message (subject_id IS NOT NULL). Ordinary class-teacher
        -- messages (subject_id NULL) in that class are visible only via the
        -- homeroom branch above.
        or (
          messages.subject_id is not null
          and exists (
            select 1
            from public.teacher_subject_assignments tsa
            where tsa.class_id = messages.class_id
              and tsa.subject_id = messages.subject_id
              and tsa.teacher_id = auth.uid()
              and tsa.academic_year_id = public.rls_current_academic_year()
          )
        )
        or exists (
          -- parents read messages of their children's classes
          select 1
          from public.parent_children pc
          join public.children c on c.id = pc.child_id
          where pc.parent_id = auth.uid()
            and c.class_id = messages.class_id
        )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 7. Safe class picker: returns id/name/level of every class without
--    exposing join_code (classes SELECT RLS is deliberately tighter).
-- ---------------------------------------------------------------------------
create or replace function public.list_class_directory()
returns table (id uuid, name text, level int)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name, c.level
  from public.classes c
  order by c.level, c.name;
$$;

-- Same hardening as above: PUBLIC/anon cannot call the class directory.
revoke execute on function public.list_class_directory() from public;
revoke execute on function public.list_class_directory() from anon;
grant execute on function public.list_class_directory() to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Subject-teacher compatibility for existing policies.
--    Three master policies (001) authorise teachers via classes.teacher_id
--    only. Subject teachers must get the same abilities for classes they are
--    assigned to teach, or their message flows would half-fail:
--      - message_reads SELECT  → teacher cannot see read receipts of the
--        subject messages they sent (teacher receipts view / Remind button)
--      - consent_forms INSERT  → "requires consent" subject messages would
--        save the message then fail creating the form
--      - bag_items INSERT      → checklist + deadline subject messages would
--        fail creating the per-child bag rows
--    Homeroom and parent branches are preserved verbatim; only the teacher
--    branch is widened with an OR over teacher_subject_assignments. Subject
--    teachers see nothing outside their own assigned class × subject rows.
-- ---------------------------------------------------------------------------

drop policy if exists "message_reads read own or teacher or admin"
  on public.message_reads;
-- Product rule: receipt visibility follows message authorship. The UI shows
-- read counts only on the teacher's own posts (Pesanan Saya, dashboard), so
-- a teacher may read receipts of (a) messages they sent — via the sender
-- branch — and (b) as homeroom teacher, receipts within their own class
-- (pre-existing master behaviour, kept). The subject-teacher branch only
-- widens (b) to their exact assigned subject × class rows for the current
-- year; it never exposes receipts for ordinary class-teacher messages
-- (subject_id IS NULL) or other subjects' messages.
create policy "message_reads read own or teacher or admin"
  on public.message_reads
  for select to authenticated using (
    public.is_admin ()
    or message_reads.reader_id = auth.uid ()
    or exists (
      -- sender: any message the teacher sent (class or subject)
      select 1
      from public.messages m
      where m.id = message_reads.message_id
        and m.sender_id = auth.uid ()
    )
    or exists (
      select 1
      from public.messages m
      join public.classes c on c.id = m.class_id
      where m.id = message_reads.message_id
        and c.teacher_id = auth.uid ()
    )
    or exists (
      -- subject teacher: exact assigned subject × class, current year,
      -- and the message itself carries that subject (never NULL)
      select 1
      from public.messages m
      join public.teacher_subject_assignments tsa
        on tsa.class_id = m.class_id
        and tsa.subject_id = m.subject_id
        and tsa.teacher_id = auth.uid ()
        and tsa.academic_year_id = public.rls_current_academic_year()
      where m.id = message_reads.message_id
        and m.subject_id is not null
    )
  );

drop policy if exists "consent_forms teachers insert" on public.consent_forms;
create policy "consent_forms teachers insert" on public.consent_forms
  for insert to authenticated with check (
    public.is_admin ()
    or consent_forms.class_id in (
      select c.id from public.classes c where c.teacher_id = auth.uid ()
      union
      select tsa.class_id from public.teacher_subject_assignments tsa
      where tsa.teacher_id = auth.uid ()
        and tsa.academic_year_id = public.rls_current_academic_year()
    )
  );

drop policy if exists "bag_items teachers insert for class" on public.bag_items;
create policy "bag_items teachers insert for class" on public.bag_items
  for insert to authenticated with check (
    public.is_admin ()
    or exists (
      select 1 from public.children ch
      join public.classes c on c.id = ch.class_id
      where ch.id = bag_items.child_id and c.teacher_id = auth.uid ()
    )
    or exists (
      select 1 from public.children ch
      join public.teacher_subject_assignments tsa on tsa.class_id = ch.class_id
      where ch.id = bag_items.child_id
        and tsa.teacher_id = auth.uid ()
        and tsa.academic_year_id = public.rls_current_academic_year()
    )
  );
