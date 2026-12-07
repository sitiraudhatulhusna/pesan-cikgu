-- ============================================================================
-- 016_consent_values_and_bag_read.sql — found in the end-to-end test
-- 1. consent_responses.response only accepted 'allow'/'deny', but the app
--    saves 'Saya benarkan' / 'Tidak benarkan' → EVERY consent answer failed.
--    Accept both spellings.
-- 2. consent_responses.parent_phone had to match a phone pattern, so an
--    empty phone failed too. Phone is optional; +60 numbers accepted.
-- 3. Subject teachers could insert bag items for their classes but not read
--    them back (weekly "bag ready" count, edits). Read via rls_teaches_class.
-- Idempotent.
-- ============================================================================

alter table public.consent_responses drop constraint if exists consent_responses_response_check;
alter table public.consent_responses
  add constraint consent_responses_response_check
  check (response in ('Saya benarkan', 'Tidak benarkan', 'allow', 'deny'));

alter table public.consent_responses drop constraint if exists consent_responses_parent_phone_check;
alter table public.consent_responses
  add constraint consent_responses_parent_phone_check
  check (
    parent_phone is null
    or parent_phone = ''
    or parent_phone ~ '^(\+?60|0)1[0-9][- ]?[0-9]{3,4}[- ]?[0-9]{3,4}$'
  );

drop policy if exists "bag_items read parent or teacher or admin" on public.bag_items;
create policy "bag_items read parent or teacher or admin" on public.bag_items
  for select to authenticated using (
    public.is_admin ()
    or public.rls_is_my_child (child_id)
    or public.rls_teacher_owns_child (child_id)
  );

-- 4. Duplicate of the existing unique constraint consent_responses_form_id_child_id_key.
drop index if exists public.consent_responses_one_per_child;
