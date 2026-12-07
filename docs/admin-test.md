# Admin Portal — Manual Test Checklist

Branch `fix/admin` · Requires migrations `001`–`007` applied (**`007_admin.sql` is new**).

Setup: one admin account
(`update public.profiles set role='admin' where id = (select id from auth.users where email='<ADMIN_EMAIL>');`),
plus ideally one teacher with a class and one parent (see docs/test-checklist.md sections A–B).

## 1. Access

- [ ] Log in as admin → lands on `/admin`; header shows the admin's own name (not "MOD DEMO").
- [ ] Sidebar has exactly 3 tabs: Papan pemuka, Kelas & akaun, Notis sekolah — **no** "Portal ibu bapa/cikgu" links; Log keluar works.
- [ ] As teacher or parent, opening `/admin` redirects to their own portal. Logged out → `/`.

## 2. Dashboard (Papan pemuka) — all real data

- [ ] Week label shows the **current** Monday–Friday in Malaysian time, e.g. "Minggu 7 – 11 Dis 2026" (not a hardcoded prototype date).
- [ ] **Purata kadar bacaan**: with no class messages anywhere → "—" with note "Belum ada pesanan". After the teacher sends a message and a parent reads it → a real %.
- [ ] **Ibu bapa berdaftar**: shows "N ibu bapa · M murid" from real counts.
- [ ] **Borang ditandatangani**: "Tiada borang lagi" when no consent forms this month; a real % otherwise.
- [ ] **Pesanan minggu ini**: counts messages created this week (class + school-wide).
- [ ] **Kadar bacaan ikut kelas**: one bar per real class; classes with no messages show "—"; filter Semua / Tahun 1–3 / Tahun 4–6 works off class level; "Belum ada kelas." when the school has no classes.
- [ ] **Perlu perhatian**: lists only classes *with messages* under 75%, with the teacher's real name.
- [ ] **Ingatkan guru**: click → button flips to "Dihantar"; **refresh the page — still "Dihantar"** (saved in `class_reminders`).
- [ ] **Notis terkini**: shows real school-wide notices (or "Belum ada notis sekolah.") with real dates and read %; no fake prototype notices ("Cuti Peristiwa: Isnin, 7 Disember" from the prototype must NOT appear unless actually sent).

## 3. Kelas & akaun

- [ ] Table shows real classes with real teacher name, real student count, parents/students ratio like "3/5" with an amber "x belum daftar" badge when incomplete; read-rate pill green ≥75% / amber <75% / "—" when no messages.
- [ ] Search filters by class or teacher; "Tiada kelas sepadan." when nothing matches.
- [ ] **+ Tambah akaun**: enter email + role (Cikgu / Ibu bapa) + optional class → saved; appears in the "Jemputan" list with status "Menunggu".
- [ ] **Salin pautan jemputan** copies a BM message with the site URL and the invitee's email.
- [ ] No role changes happen automatically (invite list is informational).

## 4. Notis sekolah

- [ ] Form starts empty (no prototype prefilled text).
- [ ] Kecemasan warning says the notice is **pinned with a red label** — no claim about silent phones/sounds.
- [ ] Send a Cuti notice and a Kecemasan notice.
- [ ] After sending: success screen with "Lihat papan pemuka" and "Tulis notis lain"; "Tulis notis lain" opens an empty form.
- [ ] Back on the dashboard, both notices appear at the top of Notis terkini with real dates.
- [ ] As a **parent** (other browser): /parent/messages shows both notices; the Kecemasan one is pinned at the very top with a red **KECEMASAN** label and red-tinted card.
- [ ] Parent taps "Dah baca · {child}" on the Cuti notice → dashboard read % goes up.

## 5. Consistency & responsive

- [ ] Fonts/colors/cards match /teacher and /parent (Nunito/Baloo, same card radius, same pill styles).
- [ ] On a phone (≤ lg): tabs become a top row; **no horizontal page scroll** (only the kelas table scrolls internally); all buttons ≥44px tall.
