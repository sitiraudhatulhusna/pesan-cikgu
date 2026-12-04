# Pesan Cikgu

School–parent communication platform for Malaysian primary schools (hackathon prototype).

Stack: **Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · mock auth (localStorage)**.

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## WebHome module (landing + auth)

- `/` — landing page (BM default, BM/EN toggle in header & modal)
- `/login`, `/daftar` — same auth modal, reachable as routes
- `/parent`, `/teacher`, `/admin` — **placeholders only** (route-guarded)

### Demo accounts

| Role | Email |
|---|---|
| Parent (Puan Aminah) | `aminah.yusof@gmail.com` |
| Teacher (Cikgu Nurul) | `nurul.huda@moe-dl.edu.my` |

Use the "Log masuk demo" buttons in the login modal to prefill them.

### Demo OTP

The mock auth logs the generated 6-digit code to the browser console and shows it in a
dev-only toast. The code **`482915`** always works (or use the dashed "Isi kod demo" button).
OTP expires after 5 minutes; max 5 wrong attempts.

### Demo data

- School: SK Taman Ceria, Kuala Lumpur — code `SKTC2026`
- Child link codes: `SKTC-1A-024` → Abu Bakar, 1 Arif · `SKTC-4B-011` → Siti Aisyah, 4 Bestari

### Plugging in the real backend (Supabase / Firebase email OTP)

All auth logic lives in **`src/services/auth.ts`** behind a single service object
(`sendOtp / verifyOtp / register / login / getSession / logout`). Swap the mock
implementation for Supabase (`supabase.auth.signInWithOtp({ email })` +
`verifyOtp`) or Firebase (`sendSignInLinkToEmail`) without touching any UI code.
Session state is exposed to the portals via the `AuthProvider` / `useAuth()` hook
(`src/services/AuthProvider.tsx`). Supabase client stubs already exist in `lib/supabase/`.

### Structure

```
src/
  components/landing/   # header, hero, sections, footer
  components/auth/      # AuthModal (role → details → OTP → success), OTP input, modal shell
  services/             # auth.ts (swap for real backend), AuthProvider.tsx (useAuth)
  mock/                 # demo school / children / accounts
  i18n/                 # bm.ts (default), en.ts, LanguageProvider
  routes/               # guards + portal placeholders
```
