-- ============================================================================
-- 007_admin.sql — admin portal finish
-- 1. class_reminders: admin "Ingatkan guru" persists per class.
-- 2. RLS: admins read/write everything they need through rls_my_role().
-- Idempotent. REVIEW ONLY — do not run without the team's OK.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. class_reminders table (one row per class; latest reminder wins)
-- ---------------------------------------------------------------------------
create table if not exists public.class_reminders (
  class_id uuid primary key references public.classes (id) on delete cascade,
  reminded_by uuid references public.profiles (id) on delete set null,
  reminded_at timestamptz not null default now ()
);

alter table public.class_reminders enable row level security;

drop policy if exists "class_reminders admin all" on public.class_reminders;
create policy "class_reminders admin all" on public.class_reminders
  for all to authenticated
  using (public.rls_my_role () = 'admin')
  with check (public.rls_my_role () = 'admin');

drop policy if exists "class_reminders teacher read own" on public.class_reminders;
create policy "class_reminders teacher read own" on public.class_reminders
  for select to authenticated
  using (
    exists (
      select 1 from public.classes c
      where c.id = class_reminders.class_id
        and c.teacher_id = auth.uid ()
    )
  );

-- ---------------------------------------------------------------------------
-- 2. Admin read/write policies via rls_my_role() (idempotent re-create).
--    005/006 already use rls_my_role(); this consolidates the admin branches
--    the dashboard queries need.
-- ---------------------------------------------------------------------------
drop policy if exists "admins read all profiles" on public.profiles;
create policy "admins read all profiles" on public.profiles
  for select to authenticated using (public.rls_my_role () = 'admin');

drop policy if exists "admins manage classes" on public.classes;
create policy "admins manage classes" on public.classes
  for all to authenticated
  using (public.rls_my_role () = 'admin')
  with check (public.rls_my_role () = 'admin');

drop policy if exists "admins manage messages" on public.messages;
create policy "admins manage messages" on public.messages
  for all to authenticated
  using (public.rls_my_role () = 'admin')
  with check (public.rls_my_role () = 'admin');

drop policy if exists "admins manage invites" on public.invites;
create policy "admins manage invites" on public.invites
  for all to authenticated
  using (public.rls_my_role () = 'admin')
  with check (public.rls_my_role () = 'admin');

-- Admins insert school-wide notices (keep explicit for clarity).
drop policy if exists "admins insert school messages" on public.messages;
create policy "admins insert school messages" on public.messages
  for insert to authenticated
  with check (
    public.rls_my_role () = 'admin' and audience = 'sekolah'
  );

-- Admins may see every read receipt (dashboard % calculation).
drop policy if exists "admins read receipts" on public.message_reads;
create policy "admins read receipts" on public.message_reads
  for select to authenticated using (public.rls_my_role () = 'admin');

-- Admins may see every consent response (dashboard % calculation).
drop policy if exists "admins read consent responses" on public.consent_responses;
create policy "admins read consent responses" on public.consent_responses
  for select to authenticated using (public.rls_my_role () = 'admin');

-- Admins may see every consent form.
drop policy if exists "admins read consent forms" on public.consent_forms;
create policy "admins read consent forms" on public.consent_forms
  for select to authenticated using (public.rls_my_role () = 'admin');
