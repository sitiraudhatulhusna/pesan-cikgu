-- ============================================================================
-- 014_teacher_approval.sql — admin must approve teacher accounts
--   * profiles.status: pending | approved | rejected
--   * new teacher sign-ups start as 'pending'; parents are approved at once;
--     every existing account is approved (no demo breakage)
--   * rls_my_role() returns 'pending' for a teacher who is not approved, so
--     every teacher-only RLS rule / RPC refuses them server-side
--   * admin RPCs: list_teacher_accounts(), set_teacher_status()
-- Idempotent.
-- ============================================================================

alter table public.profiles
  add column if not exists status text not null default 'approved';
alter table public.profiles
  add column if not exists status_changed_at timestamptz;
alter table public.profiles
  add column if not exists status_changed_by uuid references public.profiles (id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_status_check') then
    alter table public.profiles
      add constraint profiles_status_check check (status in ('pending', 'approved', 'rejected'));
  end if;
end $$;

-- Raw role/status helpers (no approval logic) for the profile self-update rule.
create or replace function public.rls_my_raw_role ()
returns text language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = auth.uid (); $$;

create or replace function public.rls_my_status ()
returns text language sql stable security definer set search_path = ''
as $$ select status from public.profiles where id = auth.uid (); $$;

-- Effective role: an unapproved teacher is just 'pending'.
create or replace function public.rls_my_role ()
returns text language sql stable security definer set search_path = ''
as $$
  select case
    when role = 'teacher' and status <> 'approved' then 'pending'
    else role
  end
  from public.profiles where id = auth.uid ();
$$;

revoke execute on function public.rls_my_raw_role () from public, anon;
revoke execute on function public.rls_my_status () from public, anon;
revoke execute on function public.rls_my_role () from public, anon;
grant execute on function public.rls_my_raw_role () to authenticated;
grant execute on function public.rls_my_status () to authenticated;
grant execute on function public.rls_my_role () to authenticated;

-- Users may edit their own name, never their own role or status.
drop policy if exists "users update own name" on public.profiles;
create policy "users update own name" on public.profiles
  for update to authenticated
  using (auth.uid () = id)
  with check (
    auth.uid () = id
    and role = public.rls_my_raw_role ()
    and status = public.rls_my_status ()
  );

-- New sign-ups: teachers wait for approval.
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
    requested_role := 'parent';
  end if;

  if requested_role = 'teacher'
     and public.is_teacher_email_allowed (new.email) is false then
    raise exception 'TEACHER_EMAIL_NOT_ALLOWED';
  end if;

  insert into public.profiles (id, full_name, role, status)
  values (
    new.id,
    coalesce (new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    requested_role,
    case when requested_role = 'teacher' then 'pending' else 'approved' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user () from public, anon, authenticated;
grant execute on function public.handle_new_user () to supabase_auth_admin;

-- Admin: teacher accounts with e-mail (auth.users is not reachable via API).
create or replace function public.list_teacher_accounts ()
returns table (
  id uuid,
  full_name text,
  email text,
  status text,
  created_at timestamptz,
  status_changed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin () then
    raise exception 'Hanya admin boleh melihat senarai ini.';
  end if;
  return query
    select p.id, p.full_name, u.email::text, p.status, p.created_at, p.status_changed_at
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.role = 'teacher'
    order by (p.status = 'pending') desc, p.created_at desc;
end;
$$;

create or replace function public.set_teacher_status (p_teacher uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin () then
    raise exception 'Hanya admin boleh mengesahkan akaun cikgu.';
  end if;
  if p_status not in ('pending', 'approved', 'rejected') then
    raise exception 'Status tidak sah.';
  end if;
  update public.profiles
  set status = p_status,
      status_changed_at = now (),
      status_changed_by = auth.uid ()
  where id = p_teacher and role = 'teacher';
  if not found then
    raise exception 'Akaun cikgu tidak dijumpai.';
  end if;
end;
$$;

revoke execute on function public.list_teacher_accounts () from public, anon;
revoke execute on function public.set_teacher_status (uuid, text) from public, anon;
grant execute on function public.list_teacher_accounts () to authenticated;
grant execute on function public.set_teacher_status (uuid, text) to authenticated;
