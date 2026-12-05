-- ============================================================================
-- 002_drop_parent_message_reads.sql
-- Consolidates read receipts into message_reads (message_id, reader_id,
-- child_id, read_at, acknowledged_at) and drops the legacy
-- parent_message_reads table. Idempotent: safe to run more than once.
-- REVIEW ONLY — do not run without the team's OK.
-- ============================================================================

-- 0. Make sure message_reads has the final columns (no-ops if 001 already ran).
alter table public.message_reads
  add column if not exists child_id uuid references public.children (id) on delete cascade;
alter table public.message_reads
  add column if not exists acknowledged_at timestamptz;

-- 1. Widen the primary key to include child_id if the old one is still there.
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'message_reads_pkey'
      and pg_get_constraintdef(oid) = 'PRIMARY KEY (message_id, reader_id)'
  ) then
    alter table public.message_reads drop constraint message_reads_pkey;
    alter table public.message_reads
      add constraint message_reads_pkey primary key (message_id, reader_id, child_id);
  elsif not exists (
    select 1 from pg_constraint where conname = 'message_reads_pkey'
  ) then
    alter table public.message_reads
      add constraint message_reads_pkey primary key (message_id, reader_id, child_id);
  end if;
end $$;

-- 2. Copy any rows across (only if the legacy table still exists), then drop it.
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'parent_message_reads'
  ) then
    -- child_id is nullable in message_reads, so rows with a NULL child copy as-is.
    insert into public.message_reads (message_id, reader_id, child_id, read_at, acknowledged_at)
    select r.message_id, r.parent_id, r.child_id, r.read_at, r.acknowledged_at
    from public.parent_message_reads r
    where not exists (
      select 1 from public.message_reads m
      where m.message_id = r.message_id and m.reader_id = r.parent_id
    )
    on conflict do nothing;

    drop table public.parent_message_reads cascade;
  end if;
end $$;

-- 3. RLS on message_reads (no-ops if 001 already created these policies).
alter table public.message_reads enable row level security;

drop policy if exists "message_reads insert own" on public.message_reads;
create policy "message_reads insert own" on public.message_reads
  for insert to authenticated with check (reader_id = auth.uid ());

drop policy if exists "message_reads update own" on public.message_reads;
create policy "message_reads update own" on public.message_reads
  for update to authenticated
  using (reader_id = auth.uid ())
  with check (reader_id = auth.uid ());

drop policy if exists "message_reads read own or teacher or admin" on public.message_reads;
create policy "message_reads read own or teacher or admin" on public.message_reads
  for select to authenticated using (
    public.is_admin ()
    or reader_id = auth.uid ()
    or exists (
      select 1 from public.messages m
      join public.classes c on c.id = m.class_id
      where m.id = message_reads.message_id and c.teacher_id = auth.uid ()
    )
  );
