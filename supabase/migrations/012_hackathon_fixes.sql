-- ============================================================================
-- 012_hackathon_fixes.sql — security + correctness fixes found in review
-- (2026-12-08). Run AFTER 007_admin.sql and 011_teacher_assignments.sql.
-- Idempotent: safe to run more than once.
--
--  A. 011 follow-ups
--     A1. Creating a class in "Kelas Saya" also records the homeroom
--         assignment for the current year (otherwise the teacher could not
--         post to the class they just created).
--     A2. set_my_homeroom(class_id | null): atomic homeroom change
--         (previously delete-then-insert from the browser).
--     A3. Subject teachers can read the classes, children, parent links,
--         consent forms and consent responses they need for their own posts.
--  B. Security
--     B1. Teachers can no longer UPDATE arbitrary columns of their messages
--         (could flip audience to 'sekolah' or move to another class).
--         "Ingatkan" now goes through remind_message().
--     B2. Parents can no longer link themselves to any child_id directly;
--         join_class() is the only way in.
--     B3. Read receipts only for the parent's own child + a visible message.
--     B4. Consent responses only for a form of the child's own class.
--     B5. Internal helper functions are no longer callable by anon.
--     B6. Policies that applied to the PUBLIC role now apply to authenticated.
--  C. "DIKEMAS KINI" badge only when message content really changes.
--  D. update_my_message: checklist is jsonb (edit used to fail) and bag
--     items move with the new deadline.
--  E. join_class: parents only, trims input, no duplicate on double submit.
--  F. consent_responses.signature_path no longer required.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Shared helper: does the caller teach this class (homeroom via
-- classes.teacher_id, or a current-year subject assignment)?
-- ---------------------------------------------------------------------------
create or replace function public.rls_teaches_class (p_class uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.classes c
    where c.id = p_class and c.teacher_id = auth.uid ()
  )
  or exists (
    select 1 from public.teacher_subject_assignments tsa
    where tsa.class_id = p_class
      and tsa.teacher_id = auth.uid ()
      and tsa.academic_year_id = public.rls_current_academic_year ()
  );
$$;

-- ===========================================================================
-- A1. classes INSERT → homeroom assignment for the current year
-- ===========================================================================
create or replace function public.classes_auto_assign_homeroom ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_year uuid := public.rls_current_academic_year ();
begin
  if new.teacher_id is null or v_year is null then
    return new;
  end if;

  if exists (
    select 1 from public.teacher_class_assignments
    where teacher_id = new.teacher_id
      and academic_year_id = v_year
      and is_class_teacher
      and class_id <> new.id
  ) then
    raise exception
      'Cikgu sudah menjadi guru kelas bagi kelas lain tahun ini. Tukar kelas di halaman Tugasan Mengajar.';
  end if;

  insert into public.teacher_class_assignments
    (teacher_id, class_id, academic_year_id, is_class_teacher)
  values (new.teacher_id, new.id, v_year, true)
  on conflict (teacher_id, class_id, academic_year_id)
    do update set is_class_teacher = true;

  return new;
end;
$$;

drop trigger if exists classes_auto_assign_homeroom_trg on public.classes;
create trigger classes_auto_assign_homeroom_trg
  after insert on public.classes
  for each row execute function public.classes_auto_assign_homeroom ();

-- ===========================================================================
-- A2. set_my_homeroom: one atomic call for "Saya guru kelas" on/off/change
-- ===========================================================================
create or replace function public.set_my_homeroom (p_class_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid ();
  v_year uuid := public.rls_current_academic_year ();
begin
  if v_uid is null or public.rls_my_role () is distinct from 'teacher' then
    raise exception 'Hanya cikgu boleh menetapkan kelas.';
  end if;
  if v_year is null then
    raise exception 'Tiada tahun persekolahan semasa. Hubungi admin sekolah.';
  end if;

  if p_class_id is not null and exists (
    select 1 from public.classes
    where id = p_class_id
      and teacher_id is not null
      and teacher_id <> v_uid
  ) then
    raise exception 'Kelas ini sudah ada guru kelas.';
  end if;

  -- Release any other current-year homeroom first (sync_class_teacher
  -- clears classes.teacher_id), then claim the new class.
  delete from public.teacher_class_assignments
  where teacher_id = v_uid
    and academic_year_id = v_year
    and is_class_teacher
    and class_id is distinct from p_class_id;

  if p_class_id is not null then
    insert into public.teacher_class_assignments
      (teacher_id, class_id, academic_year_id, is_class_teacher)
    values (v_uid, p_class_id, v_year, true)
    on conflict (teacher_id, class_id, academic_year_id)
      do update set is_class_teacher = true;
  end if;
end;
$$;

revoke execute on function public.set_my_homeroom (uuid) from public, anon;
grant execute on function public.set_my_homeroom (uuid) to authenticated;

-- ===========================================================================
-- A3. Subject teachers: read what their own posts need
-- ===========================================================================
drop policy if exists "classes read school" on public.classes;
create policy "classes read school" on public.classes
  for select to authenticated using (
    teacher_id = auth.uid ()
    or public.rls_my_role () = 'admin'
    or id in (select public.rls_my_children_class_ids ())
    or public.rls_teaches_class (id)
  );

drop policy if exists "children teachers read class" on public.children;
create policy "children teachers read class" on public.children
  for select to authenticated using (public.rls_teaches_class (class_id));

create or replace function public.rls_teacher_owns_child (p_child uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.children ch
    where ch.id = p_child and public.rls_teaches_class (ch.class_id)
  );
$$;

drop policy if exists "consent_forms read school" on public.consent_forms;
create policy "consent_forms read school" on public.consent_forms
  for select to authenticated using (
    public.is_admin ()
    or class_id is null
    or created_by = auth.uid ()
    or public.rls_teaches_class (class_id)
    or class_id in (select public.rls_my_children_class_ids ())
  );

drop policy if exists "consent_responses read own or teacher or admin" on public.consent_responses;
create policy "consent_responses read own or teacher or admin" on public.consent_responses
  for select to authenticated using (
    public.is_admin ()
    or parent_id = auth.uid ()
    or exists (
      select 1 from public.consent_forms f
      where f.id = consent_responses.form_id
        and (f.created_by = auth.uid () or public.rls_teaches_class (f.class_id))
    )
  );

-- ===========================================================================
-- B1. Messages: no free-form UPDATE for teachers; reminders via RPC
-- ===========================================================================
drop policy if exists "teachers update own messages" on public.messages;

create or replace function public.remind_message (p_message_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sender uuid;
begin
  select sender_id into v_sender
  from public.messages
  where id = p_message_id and deleted_at is null;

  if not found then
    raise exception 'Pesanan tidak dijumpai.';
  end if;
  if v_sender is distinct from auth.uid ()
     and public.rls_my_role () is distinct from 'admin' then
    raise exception 'Anda tidak dibenarkan menghantar peringatan untuk pesanan ini.';
  end if;

  update public.messages set reminded_at = now () where id = p_message_id;
end;
$$;

revoke execute on function public.remind_message (uuid) from public, anon;
grant execute on function public.remind_message (uuid) to authenticated;

-- ===========================================================================
-- B2. parent_children: join_class() (security definer) is the only way in
-- ===========================================================================
drop policy if exists "parent_children insert own" on public.parent_children;

-- ===========================================================================
-- B3. message_reads: own child + a message the parent can actually see
-- ===========================================================================
drop policy if exists "message_reads insert own" on public.message_reads;
create policy "message_reads insert own" on public.message_reads
  for insert to authenticated with check (
    reader_id = auth.uid ()
    and public.rls_is_my_child (child_id)
    and exists (select 1 from public.messages m where m.id = message_reads.message_id)
  );

-- ===========================================================================
-- B4. consent_responses: only for forms of the child's own class
-- ===========================================================================
drop policy if exists "consent_parent_insert" on public.consent_responses;
drop policy if exists "consent_responses insert own" on public.consent_responses;
create policy "consent_responses insert own" on public.consent_responses
  for insert to authenticated with check (
    parent_id = auth.uid ()
    and public.rls_is_my_child (child_id)
    and exists (
      select 1
      from public.consent_forms f
      join public.children ch on ch.id = consent_responses.child_id
      where f.id = consent_responses.form_id
        and (f.class_id is null or f.class_id = ch.class_id)
    )
  );

-- One answer per child per form.
create unique index if not exists consent_responses_one_per_child
  on public.consent_responses (form_id, child_id);

-- ===========================================================================
-- B5. Internal helpers: not callable without signing in
--     (is_teacher_email_allowed stays public: the sign-up form needs it.)
-- ===========================================================================
revoke execute on function public.is_admin () from public, anon;
revoke execute on function public.rls_my_role () from public, anon;
revoke execute on function public.rls_is_my_child (uuid) from public, anon;
revoke execute on function public.rls_teacher_owns_child (uuid) from public, anon;
revoke execute on function public.rls_teacher_sees_profile (uuid) from public, anon;
revoke execute on function public.rls_my_children_class_ids () from public, anon;
revoke execute on function public.rls_teaches_class (uuid) from public, anon;
grant execute on function public.is_admin () to authenticated;
grant execute on function public.rls_my_role () to authenticated;
grant execute on function public.rls_is_my_child (uuid) to authenticated;
grant execute on function public.rls_teacher_owns_child (uuid) to authenticated;
grant execute on function public.rls_teacher_sees_profile (uuid) to authenticated;
grant execute on function public.rls_my_children_class_ids () to authenticated;
grant execute on function public.rls_teaches_class (uuid) to authenticated;

do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'is_parent_of') then
    execute 'revoke execute on function public.is_parent_of (uuid) from public, anon';
    execute 'grant execute on function public.is_parent_of (uuid) to authenticated';
  end if;
end $$;

-- Trigger function: fired by Postgres, never called through the API.
revoke execute on function public.handle_new_user () from public, anon, authenticated;
grant execute on function public.handle_new_user () to supabase_auth_admin;
revoke execute on function public.classes_auto_assign_homeroom () from public, anon, authenticated;
revoke execute on function public.sync_class_teacher () from public, anon, authenticated;

alter function public.gen_join_code () set search_path = public;
alter function public.set_join_code () set search_path = public;

-- ===========================================================================
-- B6. Policies created for PUBLIC → authenticated only
-- ===========================================================================
alter policy "children read own" on public.children to authenticated;
alter policy "parent_children teachers read class" on public.parent_children to authenticated;
alter policy "profiles teachers read class profiles" on public.profiles to authenticated;
alter policy "users update own name" on public.profiles to authenticated;

-- ===========================================================================
-- C. updated_at only when the content a parent reads changes
-- ===========================================================================
create or replace function public.messages_touch_updated_at ()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.title, new.body, new.category, new.priority, new.deadline,
      new.end_date, new.checklist, new.requires_consent)
     is distinct from
     (old.title, old.body, old.category, old.priority, old.deadline,
      old.end_date, old.checklist, old.requires_consent) then
    new.updated_at := now ();
  else
    new.updated_at := old.updated_at;
  end if;
  return new;
end;
$$;

-- ===========================================================================
-- D. update_my_message: jsonb checklist + bag items follow the deadline
-- ===========================================================================
create or replace function public.update_my_message (
  p_message_id uuid,
  p_title text,
  p_body text,
  p_category text,
  p_priority text,
  p_deadline date,
  p_checklist text[],
  p_requires_consent boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender uuid;
  v_old_consent boolean;
  v_class_id uuid;
  v_responses int;
begin
  select sender_id, coalesce(requires_consent, false), class_id
    into v_sender, v_old_consent, v_class_id
  from public.messages
  where id = p_message_id and deleted_at is null;

  if not found then
    raise exception 'Pesanan tidak dijumpai.';
  end if;

  if v_sender is distinct from auth.uid ()
     and public.rls_my_role () is distinct from 'admin' then
    raise exception 'Anda tidak dibenarkan mengedit pesanan ini.';
  end if;

  if v_old_consent and p_requires_consent = false then
    select count(*) into v_responses
    from public.consent_responses cr
    join public.consent_forms cf on cf.id = cr.form_id
    where cf.message_id = p_message_id;

    if v_responses > 0 then
      raise exception
        'Borang kebenaran ini sudah dijawab % ibu bapa. Ia tidak boleh ditarik balik.',
        v_responses;
    end if;
  end if;

  update public.messages
  set title = p_title,
      body = p_body,
      category = p_category,
      priority = p_priority,
      deadline = p_deadline,
      checklist = case
        when p_checklist is null or cardinality(p_checklist) = 0 then null
        else to_jsonb (p_checklist)
      end,
      requires_consent = p_requires_consent
  where id = p_message_id;

  update public.consent_forms
  set title = p_title
  where message_id = p_message_id;

  if p_requires_consent and not v_old_consent then
    insert into public.consent_forms (message_id, title, class_id, created_by)
    select p_message_id, p_title, class_id, sender_id
    from public.messages
    where id = p_message_id
      and not exists (select 1 from public.consent_forms where message_id = p_message_id);
  end if;

  -- Consent turned off with no responses: remove the unused form.
  if v_old_consent and p_requires_consent = false then
    delete from public.consent_forms where message_id = p_message_id;
  end if;

  if p_checklist is not null and cardinality(p_checklist) > 0
     and p_deadline is not null and v_class_id is not null then
    delete from public.bag_items
    where source_message_id = p_message_id
      and label <> all (p_checklist);

    -- Items that stay keep is_packed but move to the new deadline.
    update public.bag_items
    set for_date = p_deadline
    where source_message_id = p_message_id
      and for_date is distinct from p_deadline;

    insert into public.bag_items (child_id, for_date, label, source_message_id, created_by)
    select ch.id, p_deadline, item, p_message_id, v_sender
    from public.children ch
    cross join unnest (p_checklist) as item
    where ch.class_id = v_class_id
      and not exists (
        select 1 from public.bag_items bi
        where bi.source_message_id = p_message_id
          and bi.child_id = ch.id
          and bi.label = item
      );
  else
    delete from public.bag_items where source_message_id = p_message_id;
  end if;
end;
$$;

revoke execute on function public.update_my_message (
  uuid, text, text, text, text, date, text[], boolean) from public, anon;
grant execute on function public.update_my_message (
  uuid, text, text, text, text, date, text[], boolean) to authenticated;

-- ===========================================================================
-- E. join_class: parents only, clean input, idempotent per parent
-- ===========================================================================
create or replace function public.join_class (code text, child_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_class_id uuid;
  v_child_id uuid;
  v_name text := regexp_replace(trim(coalesce(child_name, '')), '\s+', ' ', 'g');
begin
  if public.rls_my_role () is distinct from 'parent' then
    raise exception 'Hanya ibu bapa boleh mendaftar anak ke kelas.';
  end if;
  if length(v_name) < 2 then
    raise exception 'Sila masukkan nama penuh anak.';
  end if;

  select id into v_class_id
  from public.classes
  where join_code = upper(trim(coalesce(code, '')));
  if not found then
    raise exception 'Kod kelas tidak sah. Semak semula kod daripada cikgu.';
  end if;

  -- Same parent, same class, same name: return the existing child
  -- (double tap / re-submit) instead of creating a duplicate.
  select ch.id into v_child_id
  from public.children ch
  join public.parent_children pc on pc.child_id = ch.id
  where pc.parent_id = auth.uid ()
    and ch.class_id = v_class_id
    and lower(ch.full_name) = lower(v_name)
  limit 1;
  if found then
    return v_child_id;
  end if;

  insert into public.children (full_name, class_id)
  values (v_name, v_class_id)
  returning id into v_child_id;

  insert into public.parent_children (parent_id, child_id)
  values (auth.uid (), v_child_id)
  on conflict do nothing;

  return v_child_id;
end;
$$;

revoke execute on function public.join_class (text, text) from public, anon;
grant execute on function public.join_class (text, text) to authenticated;

-- ===========================================================================
-- F. Signature is optional (the UI only asks for a typed name)
-- ===========================================================================
alter table public.consent_responses alter column signature_path drop not null;

-- ===========================================================================
-- G. bag_items: the live DB had a unique index on
--    (child_id, for_date, source_message_id), which allowed only ONE item
--    per child per message — a checklist with 2+ lines failed to save.
--    Unique per label instead.
-- ===========================================================================
drop index if exists public.bag_items_source_uniq;
create unique index if not exists bag_items_source_label_uniq
  on public.bag_items (child_id, source_message_id, label)
  where source_message_id is not null;
