-- ============================================================================
-- 010_admin_notice_edit.sql — admin edit of school-wide notices
-- update_my_message() (009) predates messages.end_date (008) and does not
-- accept an audience/end_date, so editing a school-wide notice would lose
-- its date range. This adds p_end_date to the function (idempotent re-create
-- with the same permission rules: sender or admin).
-- No new RLS policies needed: school notices are visible via
-- "messages read school" and editable via update_my_message / delete_my_message
-- (sender_id = auth.uid() OR rls_my_role() = 'admin').
-- Idempotent. REVIEW ONLY — do not run without the team's OK.
-- ============================================================================

create or replace function public.update_my_message (
  p_message_id uuid,
  p_title text,
  p_body text,
  p_category text,
  p_priority text,
  p_deadline date,           -- null clears the deadline
  p_checklist text[],        -- null = no checklist
  p_requires_consent boolean,
  p_end_date date default null  -- 008 column; null clears the end date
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
      requires_consent = p_requires_consent,
      end_date = p_end_date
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

  -- Sync bag_items with the edited checklist (only class messages have them).
  if p_checklist is not null and p_deadline is not null and v_class_id is not null then
    delete from public.bag_items
    where source_message_id = p_message_id
      and label not in (select unnest(p_checklist));

    insert into public.bag_items (child_id, for_date, label, source_message_id, created_by)
    select ch.id, p_deadline, item, p_message_id, v_sender
    from public.children ch
    cross join unnest(p_checklist) as item
    where ch.class_id = v_class_id
    on conflict do nothing;
  elsif p_checklist is null or p_deadline is null then
    -- Checklist removed (or deadline cleared): bag items go away with it.
    delete from public.bag_items
    where source_message_id = p_message_id;
  end if;
end;
$$;

revoke execute on function public.update_my_message(uuid, text, text, text, text, date, text[], boolean, date) from public, anon;
grant execute on function public.update_my_message(uuid, text, text, text, text, date, text[], boolean, date) to authenticated;
