-- ============================================================================
-- 009_edit_delete_messages.sql — edit + soft delete for teacher messages
-- 1. messages.updated_at / messages.deleted_at columns (+ trigger).
-- 2. SECURITY DEFINER functions:
--      update_my_message(...)  — edits a message the caller sent (or admin)
--      delete_my_message(id)   — soft deletes (deleted_at = now())
--    Each checks sender_id = auth.uid() OR rls_my_role() = 'admin', so related
--    rows (bag_items, consent_forms) change together and RLS never blocks them.
-- 3. bag_items sync on checklist edit: keep is_packed for unchanged labels,
--    remove removed labels, add new ones.
-- 4. consent_forms: title kept in sync; turning consent OFF is blocked when
--    responses exist (the function raises an exception).
-- Idempotent. REVIEW ONLY — do not run without the team's OK.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------------
alter table public.messages
  add column if not exists updated_at timestamptz;
alter table public.messages
  add column if not exists deleted_at timestamptz;

-- updated_at is maintained by a trigger on every row update.
create or replace function public.messages_touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists messages_touch_updated_at_trg on public.messages;
create trigger messages_touch_updated_at_trg
  before update on public.messages
  for each row execute function public.messages_touch_updated_at();

-- ---------------------------------------------------------------------------
-- 2a. update_my_message: edit title/body/category/priority/deadline/checklist/
--     requires_consent. Caller must be the sender or an admin.
-- ---------------------------------------------------------------------------
create or replace function public.update_my_message (
  p_message_id uuid,
  p_title text,
  p_body text,
  p_category text,
  p_priority text,
  p_deadline date,           -- null clears the deadline
  p_checklist text[],        -- null = no checklist
  p_requires_consent boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender uuid;
  v_old_deadline date;
  v_old_consent boolean;
  v_class_id uuid;
  v_responses int;
begin
  select sender_id, deadline, requires_consent, class_id
    into v_sender, v_old_deadline, v_old_consent, v_class_id
  from public.messages
  where id = p_message_id and deleted_at is null;

  if not found then
    raise exception 'Pesanan tidak dijumpai.';
  end if;

  -- Permission: sender or admin.
  if v_sender is distinct from auth.uid()
     and public.rls_my_role() <> 'admin' then
    raise exception 'Anda tidak dibenarkan mengedit pesanan ini.';
  end if;

  -- Consent form already answered: cannot turn "Perlu persetujuan" off.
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
      checklist = p_checklist,
      requires_consent = p_requires_consent
  where id = p_message_id;

  -- Keep the consent form title in sync with the message title.
  update public.consent_forms
  set title = p_title
  where message_id = p_message_id;

  -- Consent ON newly: create the missing form.
  if p_requires_consent and not v_old_consent then
    insert into public.consent_forms (message_id, title, class_id, created_by)
    select p_message_id, p_title, class_id, sender_id
    from public.messages where id = p_message_id
    on conflict do nothing;
  end if;

  -- Sync bag_items with the edited checklist (source_message_id).
  if p_checklist is not null and p_deadline is not null and v_class_id is not null then
    -- Remove items whose label was deleted from the checklist.
    delete from public.bag_items
    where source_message_id = p_message_id
      and label not in (select unnest(p_checklist));

    -- Re-add items for children in the class that don't exist yet
    -- (label + child); keep is_packed for items that remain.
    insert into public.bag_items (child_id, for_date, label, source_message_id, created_by)
    select ch.id, p_deadline, item, p_message_id, v_sender
    from public.children ch
    cross join unnest(p_checklist) as item
    where ch.class_id = v_class_id
      and not exists (
        select 1 from public.bag_items bi
        where bi.source_message_id = p_message_id
          and bi.child_id = ch.id
          and bi.label = item
      );
  elsif p_checklist is null or p_deadline is null then
    -- Checklist removed (or deadline cleared): bag items go away with it.
    delete from public.bag_items where source_message_id = p_message_id;
  end if;
end;
$$;

revoke execute on function public.update_my_message(
  uuid, text, text, text, text, date, text[], boolean) from public, anon;
grant execute on function public.update_my_message(
  uuid, text, text, text, text, date, text[], boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 2b. delete_my_message: soft delete. Related rows hidden everywhere because
--     every reader filters deleted_at is null; data stays in the database.
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_message (p_message_id uuid)
returns void
language plpgsql
security definer
set search_path = public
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

  if v_sender is distinct from auth.uid()
     and public.rls_my_role() <> 'admin' then
    raise exception 'Anda tidak dibenarkan memadam pesanan ini.';
  end if;

  update public.messages
  set deleted_at = now()
  where id = p_message_id;
end;
$$;

revoke execute on function public.delete_my_message(uuid) from public, anon;
grant execute on function public.delete_my_message(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Helper for the UI: what a delete affects (reads + consent responses).
-- ---------------------------------------------------------------------------
create or replace function public.message_delete_impact (p_message_id uuid)
returns table (reads int, form_responses int)
language sql stable security definer
set search_path = public
as $$
  select
    (select count(*)::int from public.message_reads mr
      where mr.message_id = p_message_id),
    (select count(*)::int from public.consent_responses cr
      join public.consent_forms cf on cf.id = cr.form_id
      where cf.message_id = p_message_id);
$$;

revoke execute on function public.message_delete_impact(uuid) from public, anon;
grant execute on function public.message_delete_impact(uuid) to authenticated;
