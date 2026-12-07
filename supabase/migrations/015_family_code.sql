-- ============================================================================
-- 015_family_code.sql — second parent links to the SAME child
-- The first parent adds a child with the class code (join_class). Each child
-- gets a private family code (8 chars). The other parent enters it in
-- "Anak Saya" → link_child_by_family_code() links them to the existing
-- child record instead of creating a duplicate.
-- Name matching is deliberately NOT used: anyone with the class code and a
-- child's name could otherwise attach themselves to someone else's child.
-- Idempotent.
-- ============================================================================

create or replace function public.gen_family_code ()
returns text
language sql
volatile
set search_path = public
as $$
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', floor(random() * 31)::int + 1, 1),
    ''
  )
  from generate_series(1, 8);
$$;

alter table public.children add column if not exists family_code text;

update public.children set family_code = public.gen_family_code ()
where family_code is null;

alter table public.children alter column family_code set default public.gen_family_code ();
alter table public.children alter column family_code set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'children_family_code_key') then
    alter table public.children add constraint children_family_code_key unique (family_code);
  end if;
end $$;

create or replace function public.link_child_by_family_code (p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_child uuid;
  v_parents int;
begin
  if public.rls_my_role () is distinct from 'parent' then
    raise exception 'Hanya ibu bapa boleh menghubungkan anak.';
  end if;

  select id into v_child
  from public.children
  where family_code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if not found then
    raise exception 'Kod keluarga tidak sah. Minta kod daripada pasangan anda (Anak Saya → Kod keluarga).';
  end if;

  if exists (
    select 1 from public.parent_children
    where child_id = v_child and parent_id = auth.uid ()
  ) then
    return v_child;
  end if;

  select count(*) into v_parents from public.parent_children where child_id = v_child;
  if v_parents >= 3 then
    raise exception 'Anak ini sudah dihubungkan dengan 3 penjaga. Hubungi cikgu kelas.';
  end if;

  insert into public.parent_children (parent_id, child_id)
  values (auth.uid (), v_child);

  return v_child;
end;
$$;

revoke execute on function public.link_child_by_family_code (text) from public, anon;
grant execute on function public.link_child_by_family_code (text) to authenticated;
revoke execute on function public.gen_family_code () from public, anon;
grant execute on function public.gen_family_code () to authenticated;

-- Both parents see the consent answer for their shared child (one answer per
-- child per form — the other parent sees it instead of a duplicate error).
drop policy if exists "consent_responses parents read own children" on public.consent_responses;
create policy "consent_responses parents read own children" on public.consent_responses
  for select to authenticated using (public.rls_is_my_child (child_id));
