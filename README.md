# Pesan Cikgu

Platform komunikasi sekolah–ibu bapa untuk sekolah rendah Malaysia (prototaip hackathon).
Cikgu hantar pesanan, kerja rumah, senarai barang dan borang kebenaran; ibu bapa
nampak semuanya dalam satu tempat — termasuk **"Beg untuk esok"**.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 ·
Supabase (Auth, Postgres, Row Level Security)

## Mula

```bash
npm install
cp .env.example .env.local   # atau cipta sendiri, lihat di bawah
npm run dev
```

Buka http://localhost:3000.

`.env.local` (jangan commit — sudah dalam `.gitignore`):

```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon / publishable key>
```

Kedua-dua nilai ada di Supabase Dashboard → Project Settings → API.

## Portal

| Laluan | Untuk | Isi |
|---|---|---|
| `/` | semua | Landing page (BM/EN) + modal daftar / log masuk |
| `/teacher` | cikgu | Papan pemuka, Pesanan Saya, Cipta pesanan, Kelas Saya, Tugasan Mengajar |
| `/parent` | ibu bapa | Papan pemuka, Anak Saya, Beg Esok, Mesej, Kalendar, Borang Kebenaran |
| `/admin` | admin | Statistik sekolah, kelas, notis seluruh sekolah |

Setiap portal dilindungi di server (`requireRole` dalam `lib/auth/gate.ts`), dan
semua data dilindungi oleh RLS dalam Supabase.

## Akaun & peranan

- **Daftar** guna e-mel + kata laluan; Supabase hantar kod 6 digit untuk sahkan e-mel.
- **Cikgu** mesti guna e-mel `@moe-dl.edu.my` (atau e-mel dalam `teacher_email_allowlist`).
- **Admin** ditetapkan secara manual dalam SQL:
  ```sql
  update public.profiles set role = 'admin'
  where id = (select id from auth.users where email = 'admin@contoh.com');
  ```

## Aliran utama (untuk demo)

1. Cikgu daftar → **Kelas Saya → + Cipta kelas** → dapat **kod kelas 6 aksara**
   (butang WhatsApp untuk kongsi). Cikgu subjek tetapkan subjek × kelas di
   **Tugasan Mengajar**.
2. Ibu bapa daftar → **Anak Saya → + Tambah anak** dengan kod kelas
   (atau buka pautan `/parent/children?kod=XXXXXX`).
3. Cikgu **Cipta pesanan** (kategori, tarikh akhir, senarai barang, borang kebenaran).
4. Ibu bapa nampak pesanan di **Mesej**, barang di **Beg Esok**, borang di
   **Borang Kebenaran**, dan tarikh di **Kalendar**. Tekan **Dah baca** untuk setiap anak.
5. Cikgu nampak kiraan dibaca, tekan **Ingatkan** untuk yang belum baca, dan
   lihat jawapan borang.
6. Admin hantar **notis seluruh sekolah** → semua ibu bapa nampak.

## Pangkalan data

Migration dalam `supabase/migrations/` — jalankan **mengikut nombor** dalam
Supabase SQL Editor (semua idempotent). Projek live sudah ada 001–012.

| Fail | Isi |
|---|---|
| 001–006 | Skema utama, RLS, kod kelas, `join_class()` |
| 007 | Peringatan admin (`class_reminders`) |
| 008–009 | Kalendar, edit/padam pesanan |
| 010 | Had e-mel cikgu (@moe-dl.edu.my) |
| 011 | Tahun persekolahan, subjek, tugasan guru kelas & guru subjek |
| 012 | Pembetulan keselamatan & pepijat (lihat komen dalam fail) |

`supabase/dev-seed.sql` ialah data ujian — **jangan** jalankan pada projek production.

## Struktur

```
app/            # laluan Next.js: /, /teacher, /parent, /admin, /auth/callback
components/     # komponen kongsi (BrandMark, LogoutButton)
lib/
  auth/gate.ts  # requireRole() — semakan peranan di server
  supabase/     # klien Supabase (server + browser)
  teacher/      # lapisan data portal cikgu
  i18n/         # teks BM/EN
  date.ts       # tarikh waktu Malaysia (jangan guna toISOString untuk "hari ini")
  errors.ts     # friendlyError(): ralat Supabase → mesej BM
src/
  components/   # landing page + modal auth
  services/     # auth.ts (Supabase Auth), AuthProvider (useAuth)
supabase/migrations/
```
