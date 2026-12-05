-- ============================================================================
-- 003_reminders.sql — teacher "Ingatkan" support.
-- Adds a reminded_at timestamp to messages so a teacher can nudge the
-- parents who haven't read a post yet. Simplest model: one timestamp per
-- message (each press re-reminds everyone who still hasn't read it).
-- Idempotent. REVIEW ONLY — do not run without the team's OK.
-- ============================================================================

alter table public.messages
  add column if not exists reminded_at timestamptz;

-- Teachers may stamp reminded_at only on their own class messages; admins
-- on any. INSERT/UPDATE policies for messages already exist from 001;
-- this narrows nothing, it only adds the column — but keep teachers able
-- to update their own messages (needed to flip reminded_at).
drop policy if exists "teachers update own messages" on public.messages;
create policy "teachers update own messages" on public.messages
  for update to authenticated
  using (
    sender_id = auth.uid ()
    or public.is_admin ()
  )
  with check (
    sender_id = auth.uid ()
    or public.is_admin ()
  );

-- ---------------------------------------------------------------------------
-- Classes: teachers may create a class they own (needed by "+ Cipta kelas").
-- 001 only allowed admins to insert; found missing during flow tracing.
-- ---------------------------------------------------------------------------
drop policy if exists "teachers insert own class" on public.classes;
create policy "teachers insert own class" on public.classes
  for insert to authenticated
  with check (teacher_id = auth.uid ());
