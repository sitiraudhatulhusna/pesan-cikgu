-- ============================================================================
-- 010_teacher_email_domain.sql — teacher sign-up email restriction
-- Only @moe-dl.edu.my emails (or allowlisted special emails) may sign up
-- as a teacher. Enforced in the DATABASE (handle_new_user trigger), so a
-- faked browser-side role metadata cannot bypass it.
-- Idempotent: safe to run more than once. REVIEW ONLY — do not run without
-- the team's OK.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Allowlist table (admin-managed)
-- ---------------------------------------------------------------------------
create table if not exists public.teacher_email_allowlist (
  email text primary key,
  note text,
  created_at timestamptz not null default now()
);

alter table public.teacher_email_allowlist enable row level security;

drop policy if exists "teacher_email_allowlist admin all" on public.teacher_email_allowlist;
create policy "teacher_email_allowlist admin all" on public.teacher_email_allowlist
  for all to authenticated
  using (public.is_admin ())
  with check (public.is_admin ());

-- No policies for anyone else: RLS denies anon/authenticated non-admins by
-- default (no select/insert/delete policy = no access).

-- ---------------------------------------------------------------------------
-- 2. Seed the developer's special email (lowercase; idempotent)
-- ---------------------------------------------------------------------------
insert into public.teacher_email_allowlist (email, note)
values (lower('EMAIL_KHAS_KAU@gmail.com'), 'Akaun khas pembangun')
on conflict (email) do nothing;

-- ---------------------------------------------------------------------------
-- 3. is_teacher_email_allowed(): @moe-dl.edu.my OR allowlisted.
--    SECURITY DEFINER + search_path = '' so it works for anon/authenticated
--    (the sign-up form calls it via RPC before submitting).
-- ---------------------------------------------------------------------------
create or replace function public.is_teacher_email_allowed (p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select lower(trim(p_email)) like '%@moe-dl.edu.my'
  or exists (
    select 1
    from public.teacher_email_allowlist a
    where a.email = lower(trim(p_email))
  );
$$;

grant execute on function public.is_teacher_email_allowed(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. handle_new_user(): reject teacher sign-ups from non-MOE emails.
--    Everything else stays exactly as in 001 (parent default, admin only
--    via SQL, full_name, on conflict do nothing).
-- ---------------------------------------------------------------------------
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

  -- Teacher sign-ups must come from an official MOE email or the allowlist.
  -- Blocks browser-faked metadata (role='teacher' with a gmail address).
  if requested_role = 'teacher'
     and public.is_teacher_email_allowed (new.email) is false then
    raise exception 'TEACHER_EMAIL_NOT_ALLOWED';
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

-- Trigger name matches 001 (on_auth_user_created); rebind to the updated fn.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user ();
