-- ============================================================================
-- 013_teacher_role_checks.sql — only (approved) teachers may create classes
-- and post class messages. Before this, a PARENT could insert a class with
-- teacher_id = themselves and then post messages to it.
-- Idempotent. Applied to the live project 2026-12-08.
-- ============================================================================

drop policy if exists "teachers insert own class" on public.classes;
create policy "teachers insert own class" on public.classes
  for insert to authenticated
  with check (teacher_id = auth.uid () and public.rls_my_role () = 'teacher');

drop policy if exists "teachers update own class" on public.classes;
create policy "teachers update own class" on public.classes
  for update to authenticated
  using (teacher_id = auth.uid () and public.rls_my_role () = 'teacher')
  with check (teacher_id = auth.uid () and public.rls_my_role () = 'teacher');

drop policy if exists "teachers insert assigned class messages" on public.messages;
create policy "teachers insert assigned class messages" on public.messages
  for insert to authenticated
  with check (
    public.is_admin ()
    or (
      public.rls_my_role () = 'teacher'
      and messages.audience = 'kelas'
      and messages.class_id is not null
      and messages.sender_id = auth.uid ()
      and (
        exists (
          select 1 from public.teacher_class_assignments tca
          where tca.class_id = messages.class_id
            and tca.teacher_id = auth.uid ()
            and tca.is_class_teacher
            and tca.academic_year_id = public.rls_current_academic_year ()
        )
        or (
          messages.subject_id is not null
          and exists (
            select 1 from public.teacher_subject_assignments tsa
            where tsa.class_id = messages.class_id
              and tsa.subject_id = messages.subject_id
              and tsa.teacher_id = auth.uid ()
              and tsa.academic_year_id = public.rls_current_academic_year ()
          )
        )
      )
    )
  );
