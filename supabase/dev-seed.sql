-- ============================================================================
-- 011_dev_seed.sql — DEVELOPMENT-ONLY seed for previewing/testing the
-- Tugasan Mengajar feature on a Supabase BRANCH or throwaway project.
--
-- DO NOT run on the production project. It inserts fake teachers, a class,
-- subjects (already seeded by 011), an academic year (already seeded by 011)
-- and assignment rows you can poke at in the UI.
--
-- Assumes migration 011_teacher_assignments.sql has already been applied.
-- Auth users are created via Supabase Auth admin API — see the companion
-- instructions (create users "cikgu.test@sekolah.test" and
-- "cikgu.subjek@sekolah.test" in Authentication → Users, any password;
-- their profiles rows are auto-created by the handle_new_user trigger).
-- This file then wires those profiles to classes/subjects.
--
-- NOTE: teacher sign-up only accepts @moe-dl.edu.my emails (migration 010).
-- Allowlist the test emails BEFORE creating the auth users:
--   insert into public.teacher_email_allowlist (email, note) values
--     ('cikgu.test@sekolah.test', 'dev seed'),
--     ('cikgu.subjek@sekolah.test', 'dev seed')
--   on conflict do nothing;
-- ============================================================================

-- 1. A class to assign (skip if it already exists from your branch copy).
insert into public.classes (name, level)
values ('1 Amanah', 1)
on conflict (name) do nothing;

-- 2. A second class so the class picker has a choice.
insert into public.classes (name, level)
values ('2 Bijak', 2)
on conflict (name) do nothing;

-- 3. Wire whichever auth users you created in the branch.
--    Replace the emails below with the test users you actually created.
--    Class-teacher assignment for cikgu.test@sekolah.test → 1 Amanah.
with t as (
  select id from public.profiles
  where id in (select id from auth.users where email = 'cikgu.test@sekolah.test')
    and role = 'teacher'
  limit 1
), y as (
  select id from public.academic_years where is_current limit 1
), c as (
  select id from public.classes where name = '1 Amanah' limit 1
)
insert into public.teacher_class_assignments
  (teacher_id, class_id, academic_year_id, is_class_teacher)
select t.id, c.id, y.id, true from t, c, y
on conflict (teacher_id, class_id, academic_year_id) do nothing;

-- 4. Subject assignments for the second test teacher (subject-only teacher):
--    Matematik → 1 Amanah + 2 Bijak, Sains → 2 Bijak.
with t as (
  select id from public.profiles
  where id in (select id from auth.users where email = 'cikgu.subjek@sekolah.test')
    and role = 'teacher'
  limit 1
), y as (
  select id from public.academic_years where is_current limit 1
)
insert into public.teacher_subject_assignments
  (teacher_id, subject_id, class_id, academic_year_id)
select t.id, s.id, c.id, y.id
from t, y, public.subjects s, public.classes c
where (s.name = 'Matematik' and c.name in ('1 Amanah', '2 Bijak'))
   or (s.name = 'Sains' and c.name = '2 Bijak')
on conflict (teacher_id, subject_id, class_id, academic_year_id) do nothing;
