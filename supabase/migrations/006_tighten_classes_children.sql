-- 006_tighten_classes_children.sql
-- Fixes two RLS gaps:
--   1. "classes read school" was USING (true): every authenticated user could
--      read every class, including join_code. Now a user can only read classes
--      they teach, classes of their own children, or (as admin) all classes.
--   2. "children insert via join_class" was WITH CHECK (true): any logged-in
--      user could insert children into any class. Direct inserts are now
--      admin-only. Parents still add children through join_class(), which is
--      SECURITY DEFINER and therefore unaffected by this policy.
--
-- Uses security definer helpers to avoid RLS recursion (same pattern as
-- 005_fix_rls_recursion.sql): the classes policy never queries children
-- directly; it goes through rls_my_children_class_ids().

create or replace function public.rls_my_children_class_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select ch.class_id
  from public.parent_children pc
  join public.children ch on ch.id = pc.child_id
  where pc.parent_id = auth.uid();
$$;

grant execute on function public.rls_my_children_class_ids() to authenticated;

drop policy if exists "classes read school" on public.classes;
create policy "classes read school" on public.classes
  for select to authenticated using (
    teacher_id = auth.uid()
    or public.rls_my_role() = 'admin'
    or id in (select public.rls_my_children_class_ids())
  );

drop policy if exists "children insert via join_class" on public.children;
create policy "children insert admins only" on public.children
  for insert to authenticated
  with check (public.rls_my_role() = 'admin');
