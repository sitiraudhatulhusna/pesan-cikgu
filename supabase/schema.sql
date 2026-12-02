-- pesan-cikgu schema
-- Run in the Supabase SQL Editor or via `supabase db push`.
-- "pesan cikgu" = booking messages to teachers/tutors.

-- Profiles extend auth.users with app-specific fields.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('student', 'teacher')),
  created_at timestamptz not null default now()
);

-- Subjects a teacher can offer.
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

-- Teacher profiles: what they teach, rate, availability notes.
create table public.teacher_profiles (
  id uuid primary key references public.profiles (id) on delete cascade,
  bio text,
  hourly_rate numeric(10, 2),
  created_at timestamptz not null default now()
);

create table public.teacher_subjects (
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  primary key (teacher_id, subject_id)
);

-- Booking requests from students to teachers.
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  scheduled_at timestamptz,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'completed', 'cancelled')),
  message text,
  created_at timestamptz not null default now(),
  constraint booking_not_self check (student_id <> teacher_id)
);

create index bookings_teacher_idx on public.bookings (teacher_id, status);
create index bookings_student_idx on public.bookings (student_id, status);

-- Messages threaded on a booking.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index messages_booking_idx on public.messages (booking_id, created_at);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.teacher_profiles enable row level security;
alter table public.teacher_subjects enable row level security;
alter table public.bookings enable row level security;
alter table public.messages enable row level security;

-- profiles: users read their own; all authenticated users can read others
-- (needed to browse teachers).
create policy "read own profile" on public.profiles
  for select using (auth.uid () = id);
create policy "read any profile (authenticated)" on public.profiles
  for select to authenticated using (true);
create policy "insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid () = id);
create policy "update own profile" on public.profiles
  for update to authenticated using (auth.uid () = id);

create policy "subjects are readable" on public.subjects
  for select to authenticated using (true);

create policy "read teacher profiles" on public.teacher_profiles
  for select to authenticated using (true);
create policy "manage own teacher profile" on public.teacher_profiles
  for all to authenticated using (auth.uid () = id) with check (auth.uid () = id);

create policy "read teacher subjects" on public.teacher_subjects
  for select to authenticated using (true);
create policy "manage own teacher subjects" on public.teacher_subjects
  for all to authenticated using (teacher_id = auth.uid ()) with check (teacher_id = auth.uid ());

create policy "participants read booking" on public.bookings
  for select to authenticated
  using (auth.uid () in (student_id, teacher_id));
create policy "students create bookings" on public.bookings
  for insert to authenticated with check (auth.uid () = student_id);
create policy "participants update booking" on public.bookings
  for update to authenticated using (auth.uid () in (student_id, teacher_id));

create policy "participants read messages" on public.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.bookings b
      where b.id = booking_id and auth.uid () in (b.student_id, b.teacher_id)
    )
  );
create policy "participants send messages" on public.messages
  for insert to authenticated with check (auth.uid () = sender_id);

-- Auto-create a profile when a user signs up.
create or replace function public.handle_new_user ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce (new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user ();
