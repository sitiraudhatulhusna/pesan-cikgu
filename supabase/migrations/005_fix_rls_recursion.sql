create or replace function public.rls_my_role()
returns text
language sql stable security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.rls_is_my_child(p_child uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.parent_children pc
    where pc.child_id = p_child and pc.parent_id = auth.uid()
  );
$$;

create or replace function public.rls_teacher_owns_child(p_child uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.children ch
    join public.classes c on c.id = ch.class_id
    where ch.id = p_child and c.teacher_id = auth.uid()
  );
$$;

create or replace function public.rls_teacher_sees_profile(p_profile uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.classes c
    where c.teacher_id = auth.uid()
      and (
        exists (select 1 from public.profiles p
                where p.id = p_profile and p.class_id = c.id)
        or exists (select 1 from public.parent_children pc
                   join public.children ch on ch.id = pc.child_id
                   where pc.parent_id = p_profile and ch.class_id = c.id)
      )
  );
$$;

grant execute on function public.rls_my_role() to authenticated;
grant execute on function public.rls_is_my_child(uuid) to authenticated;
grant execute on function public.rls_teacher_owns_child(uuid) to authenticated;
grant execute on function public.rls_teacher_sees_profile(uuid) to authenticated;

drop policy if exists "parent_children teachers read class" on public.parent_children;
create policy "parent_children teachers read class" on public.parent_children
  for select using (public.rls_teacher_owns_child(child_id));

drop policy if exists "children read own" on public.children;
create policy "children read own" on public.children
  for select using (public.rls_is_my_child(id));

drop policy if exists "profiles teachers read class profiles" on public.profiles;
create policy "profiles teachers read class profiles" on public.profiles
  for select using (
    public.rls_my_role() = 'admin'
    or public.rls_teacher_sees_profile(id)
  );

drop policy if exists "users update own name" on public.profiles;
create policy "users update own name" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = public.rls_my_role());
