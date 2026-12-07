# Pesan Cikgu — Manual Test Checklist

One teacher account, one parent account, one admin. Use two browsers (or
normal + incognito) so both sessions stay alive. All text in the app is BM;
this checklist is written in English for the testers.

**Before you start**

- [ ] Migrations `001_unified.sql` + `002` (already run) and **`003_reminders.sql`** are applied on the live DB.
- [ ] One admin profile exists: `update public.profiles set role='admin' where id = (select id from auth.users where email='<ADMIN_EMAIL>');`
- [ ] App running (`npm run dev`), signed out in both browsers.

---

## A. Teacher account — signup, class creation, messaging

| # | Step | Expected |
|---|---|---|
| A1 | On `/`, click **Daftar** → role card **Cikgu** | Details step opens |
| A2 | Fill name + school email → **Hantar kod OTP** | "Kod OTP" step; email arrives within a minute |
| A3 | Enter the 6-digit code from the email | Success screen "✓"; button to portal |
| A4 | Click the portal button | Lands on **/teacher**; sidebar shows the teacher's own name and "Kelas saya: —" |
| A5 | Kelas Saya → **+ Cipta kelas** → name `3 Amanah`, Tahun 3 → Cipta | Class card appears with a 6-char **KOD KELAS** shown big |
| A6 | Click **Salin kod** | Button flashes "✓ Disalin"; clipboard contains the code |
| A7 | Click **WhatsApp** | wa.me opens with a BM message containing the code and `…/parent/children?kod=XXXXXX` |
| A8 | Cipta pesanan → category **Kerja rumah**, title + body, deadline = **tomorrow**, checklist 2 lines (`Buku latihan`, `Botol air`) → **Hantar kepada kelas** | Redirect to /teacher/posts; new post listed with 0/0 dibaca |
| A9 | Same again but category **Borang kebenaran** + tick **Perlukan borang kebenaran** | Post appears on Pesanan Saya |
| A10 | On the homework post card, press **Ingatkan 0 ibu bapa** | *(0 parents until the parent registers — retry after section B)* Button turns green "Peringatan dihantar" |

## B. Parent account — signup, join class, bag, reads

| # | Step | Expected |
|---|---|---|
| B1 | In browser 2, on `/` click **Daftar** → **Ibu bapa** → name + email → OTP → verify | Success screen → **/parent**; sidebar shows the parent's name and "Belum ada anak didaftarkan." |
| B2 | Paste the WhatsApp link (`/parent/children?kod=…`) or click "+ Tambah anak" and type the code from A5 + child name `Adam` → Simpan | Dialog closes; child card "Adam" with class `3 Amanah` appears; sidebar now lists Adam · 3 Amanah |
| B3 | `/parent/bag` | Two rows for tomorrow (Buku latihan, Botol air) — from A8's checklist; unticked |
| B4 | Tick one item | Stays ticked after refresh (`is_packed` saved) |
| B5 | `/parent/messages` | Homework post (A8) and consent post (A9) listed with category chips |
| B6 | Tap **Dah baca · Adam** on the homework post | Button becomes "✓ Dah baca" |

## C. Teacher sees reads, sends reminder, sees consent

| # | Step | Expected |
|---|---|---|
| C1 | Browser 1, /teacher (refresh) | Homework post shows **1/1 dibaca**; "Perlu tindakan" is empty (everyone read) |
| C2 | Create another post (any category, deadline tomorrow) — do NOT read it as the parent | Pesanan Saya shows 0/1 dibaca; "Perlu tindakan" lists it |
| C3 | Press **Ingatkan 1 ibu bapa** | Button → "Peringatan dihantar" |
| C4 | Browser 2, /parent/messages | That post has the amber **PERINGATAN** badge and sits at the top |
| C5 | /parent/consent | The A9 form listed per child with **Jawab** |
| C6 | Jawab → name + phone → **Saya benarkan** | Dialog closes; child chip shows "Saya benarkan" |
| C7 | Browser 1, /teacher posts — expand "Jawapan borang kebenaran" on the consent post | `1 benarkan / 0 tidak benarkan / 0 belum jawab` + Adam's row with the signed name and time |
| C8 | Sidebar "Minggu ini" | Borang ditandatangani shows `1/1 borang` |

## D. Admin — stats + school-wide notice

| # | Step | Expected |
|---|---|---|
| D1 | Browser 3 (or after logging out), sign in as the admin via the modal (login mode → admin link) | Lands on **/admin**; header shows the admin's own name |
| D2 | Dashboard | KPIs from real data (1 kelas, 1 murid, purata bacaan from real reads) |
| D3 | **+ Notis seluruh sekolah** → category Pengumuman, title "Cuti peristiwa", Hantar | Success screen "Notis dihantar kepada …" |
| D4 | Browser 2, /parent/messages | School notice at/near the top with the Pengumuman chip |

## E. Role protection & logout

| # | Step | Expected |
|---|---|---|
| E1 | As parent, open `/admin` | Redirected to **/parent** |
| E2 | As parent, open `/teacher` | Redirected to **/parent** |
| E3 | As teacher, open `/parent` | Redirected to **/teacher** |
| E4 | Logged out, open `/admin`, `/teacher`, `/parent` | All redirect to **/** (landing) |
| E5 | Press **Log keluar** in each portal | Returns to `/`; portal routes now redirect to `/` |

## F. Known cosmetic gaps (not blockers)

- `/parent` dashboard KPI cards still show `--` (pages themselves are live).
- `getTeacher().school` is "SK Tengku Budriah" from `lib/school.ts` (no schools table).
- OTP emails: check Supabase Auth → Email templates; in local dev the code
  appears in Supabase Dashboard → Authentication → Logs.
