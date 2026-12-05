# Pesan Cikgu — Final Database Schema

This is the single source of truth for table and column names. The live
database already matches most of this; `supabase/migrations/001_unified.sql`
brings it fully in line. All tables live in the `public` schema with RLS
enabled.

## Identity & school structure

### profiles
Extends `auth.users`. Created automatically by the `handle_new_user` trigger.

| column | type | notes |
|---|---|---|
| id | uuid | PK = auth.users.id |
| full_name | text | user can update their own; role is admin-only |
| role | text | `parent` \| `teacher` (admin set manually in DB) |
| class_id | uuid | FK classes.id — homeroom class for teachers, class for parents; nullable |
| created_at | timestamptz | default now() |

### classes

| column | type | notes |
|---|---|---|
| id | uuid | PK default gen_random_uuid() |
| name | text | unique, e.g. "1 Arif" |
| level | int | 1–6 (Tahun 1–6) |
| teacher_id | uuid | FK profiles.id — homeroom teacher |
| join_code | text | **unique 6 chars**, auto-generated for new and existing rows |
| created_at | timestamptz | |

### children

| column | type | notes |
|---|---|---|
| id | uuid | PK |
| full_name | text | |
| class_id | uuid | FK classes.id |
| created_at | timestamptz | |

### parent_children (join table)

| column | type | notes |
|---|---|---|
| parent_id | uuid | FK profiles.id |
| child_id | uuid | FK children.id |
| created_at | timestamptz | |

PK: (parent_id, child_id). Created via `join_class(code, child_name)`.

## Messaging

### messages

| column | type | notes |
|---|---|---|
| id | uuid | PK |
| sender_id | uuid | FK profiles.id |
| category | text | `Announcement` \| `Homework` \| `Event` \| `Payment` \| `Consent` |
| priority | text | `normal` \| `high` \| `urgent` (default `normal`) |
| title | text | |
| body | text | default '' |
| deadline | date | nullable — used for "Beg untuk esok" and due labels |
| checklist | jsonb | nullable — array of item labels, e.g. `["Buku cerita","Botol air"]` |
| requires_consent | boolean | default false — true creates/links a consent form |
| audience | text | `kelas` \| `sekolah` |
| class_id | uuid | FK classes.id; NULL when audience = sekolah |
| created_at | timestamptz | |

The old `kind` column (cuti/acara/kecemasan) is **renamed to `category`**;
values are migrated: cuti→Announcement, acara→Event, kecemasan→Announcement
(with priority='urgent').

### message_reads

| column | type | notes |
|---|---|---|
| message_id | uuid | FK messages.id |
| reader_id | uuid | FK profiles.id |
| child_id | uuid | FK children.id — which child the read is for |
| read_at | timestamptz | default now() |
| acknowledged_at | timestamptz | nullable — "Dah baca" acknowledgement |

PK: (message_id, reader_id). Replaces `parent_message_reads` (rows copied,
then that table dropped).

### bag_items

| column | type | notes |
|---|---|---|
| id | uuid | PK |
| child_id | uuid | FK children.id — one row per item **per child** in the class |
| for_date | date | the message deadline ("Beg untuk esok" reads tomorrow) |
| label | text | the checklist item |
| source_message_id | uuid | FK messages.id |
| created_by | uuid | FK profiles.id (teacher) |
| is_packed | boolean | default false — parent ticks this |
| created_at | timestamptz | |

## Consent

### consent_forms

| column | type | notes |
|---|---|---|
| id | uuid | PK |
| message_id | uuid | FK messages.id — the form belongs to a message |
| title | text | |
| class_id | uuid | FK classes.id; NULL = whole school |
| created_by | uuid | FK profiles.id |
| created_at | timestamptz | |

### consent_responses

| column | type | notes |
|---|---|---|
| id | uuid | PK |
| form_id | uuid | FK consent_forms.id |
| child_id | uuid | FK children.id — response is per child |
| parent_id | uuid | FK profiles.id |
| response | text | `Saya benarkan` \| `Tidak benarkan` |
| parent_name | text | typed name |
| parent_phone | text | |
| signature_path | text | storage path of signature image |
| signed_at | timestamptz | default now() |

PK on (form_id, parent_id) does **not** exist here — one response per
(form, child) instead; enforce uniqueness in code. `consent_signatures`
is dropped by the migration.

## Admin only

### invites

| column | type | notes |
|---|---|---|
| id | uuid | PK |
| email | text | unique |
| role | text | `teacher` \| `parent` |
| class_id | uuid | FK classes.id, nullable |
| invited_by | uuid | FK profiles.id |
| status | text | `pending` \| `accepted` |
| created_at | timestamptz | |

## Helper functions & triggers

- `handle_new_user()` — trigger on auth.users insert; creates profiles row
  with role from `raw_user_meta_data ->> 'role'`; **only `parent` or
  `teacher` accepted** (anything else → `parent`). Admin is granted manually
  by SQL. Old trigger dropped first, then recreated.
- `join_class(code text, child_name text) returns uuid` — security definer;
  finds class by join_code, inserts child, links parent_children, sets
  child's class. Returns child id. Callable by authenticated parents.
- `is_admin()` — security definer role check used by RLS.
- `gen_join_code()` — internal random 6-char code generator used by the
  join_code default/backfill.

## Dropped tables

`bookings`, `subjects`, `teacher_profiles`, `teacher_subjects`,
`consent_signatures`, `parent_message_reads` — unused or replaced.

## RLS summary (every table)

- **parents**: see own profile only; children linked via parent_children;
  bag_items of their children; messages that are school-wide OR targeted at
  their children's classes; own message_reads and consent_responses.
- **teachers**: see own profile (and basic profiles of their class's
  parents); classes they teach; children in those classes; messages they
  sent or that target their classes; message_reads and consent_responses
  for their classes' messages.
- **admins** (`is_admin()`): everything.
- Writes: parents insert their own reads/responses and update own
  bag_items.is_packed; teachers insert messages for their own classes and
  bag_items for them; admins manage everything.
