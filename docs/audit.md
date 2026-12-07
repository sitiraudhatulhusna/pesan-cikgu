> **⚠️ Dokumen lama (4 Dis 2026).** Kebanyakan isu di bawah sudah dibetulkan (auth Supabase, gate peranan, log keluar, flow cikgu/ibu bapa). Rujuk `README.md` dan `supabase/migrations/012_hackathon_fixes.sql` untuk status terkini.

# Pesan Cikgu — Integration Audit

Date: 2026-12-04 · Branch audited: `master` (merge of feature/admin, feature/webhome, feature/teacher-portal, feature/parent-portal) · Build: ✅ clean · Lint: ❌ 1 error, 3 warnings · TypeScript: ✅ clean

`docs/brief.md` and `docs/design.md` do not exist in the repo; this audit is based on the codebase, `docs/prototype/*.dc.html`, and `supabase/*.sql`.

---

## 1. Route map

| Route | Audience | Protected? | Reachable from nav? |
|---|---|---|---|
| `/` | guest | public | — (landing page) |
| `/login` | guest | public | Landing header buttons open auth modal on `/` instead; `/login` only via `portalPath` redirects and manual URL |
| `/daftar` | guest | public | Same as above — modal-first flow; `/daftar` exists but nothing links to it directly |
| `/parent` + `/parent/{children,bag,messages,calendar,consent}` | parent | ⚠️ **NO** | Parent sidebar links all 5 sub-pages ✅ |
| `/teacher` + `/teacher/{posts,class}` | teacher | ⚠️ **NO** | Teacher sidebar has 4 items, but **`/teacher/create` does not exist** — "Cipta pesanan" link 404s |
| `/admin`, `/admin/kelas`, `/admin/notis` | admin | ✅ `requireAdmin()` gate | Admin side menu ✅ |
| `/test-supabase` | dev | public | Not linked (debug page) |

**Two route-name conflicts between teams:** teacher portal built at `/teacher/*` (code) vs `/cikgu` (gate redirect + prototype name). Parent portal at `/parent` (consistent). Admin gate redirects teachers to `/cikgu` — which **does not exist** (404).

## 2. Broken / missing links

- **`/teacher/create` — 404.** Sidebar "Cipta pesanan" links to a page that was never built. Core flow (d) depends on it.
- **Admin layout portal links are all `href="#"`** (`app/admin/layout.tsx:53-60`): "Portal ibu bapa ›", "Portal cikgu ›", "Log keluar ›" go nowhere. Log keluar is not wired to any logout.
- **Teacher sidebar has no logout button** (`app/teacher/components/Sidebar.tsx` only has brand + "Portal cikgu" label). No logout found anywhere in teacher portal.
- **Parent sidebar** (`ParentSidebar.tsx`) — links are correct, but no logout button either; the only working logout is the one in `PortalPlaceholder` (which no live route uses).
- **Admin nav "Papan pemuka" dots/links** are fine; admin dashboard's "+ Notis seluruh sekolah" → `/admin/notis` ✅.
- `/login` (password page) hard-codes `window.location.href = "/admin"` — a **teacher or parent** logging in there lands on the admin gate and gets bounced to `/cikgu` (404).

## 3. Auth and roles — three parallel, incompatible systems

1. **`src/services/auth.ts` (WebHome team)** — full OTP signup/login flow, but **localStorage-only mock**: users, OTP codes (`DEMO_OTP` bypass), sessions all in `localStorage`. No Supabase. Role is chosen in the modal and saved in the mock session.
2. **`app/login/page.tsx` (admin team)** — real Supabase `signInWithPassword`, always redirects to `/admin`. No sign-up, no OTP, no role routing.
3. **Per-portal gates** — admin: server-side `requireAdmin()` (real, checks `profiles.role`); teacher/parent: **none** — pages render for anyone; only `PortalPlaceholder` (unused) has a client-side role guard.

**Can a parent open `/cikgu` or `/admin`?** `/admin` — no (server gate). `/teacher` and `/parent` — yes, completely unprotected.
**Redirect after login:** broken — WebHome modal → `portalPath()` (`/parent`, `/teacher`, `/admin` ✅ concept) but the standalone `/login` page → always `/admin`.
**Logout:** only `auth.logout()` (localStorage) in unused `PortalPlaceholder`; admin's "Log keluar" is `href="#"`; no Supabase `signOut()` call exists anywhere.

## 4. Data sources per page

| Page | Data |
|---|---|
| `/` landing, `/login`, `/daftar`, AuthModal | **Mock** (`src/mock/data.ts` DEMO_OTP; localStorage users) |
| `/parent` dashboard, bag, messages, calendar, consent | **Empty shells / mock i18n strings only** — no data at all |
| `/parent/children` | **Real Supabase** (`parent_children`, `children` tables) |
| `/teacher` dashboard, posts, class | **Mock** (`lib/teacher/data.ts`, all getters) |
| `/admin` dashboard, kelas | **Real Supabase** (`classes`, `profiles`, `messages`, `consent_*`, `message_reads`, `invites`) |
| `/admin/notis` | **Real Supabase insert** + mock seed (`LATEST_NOTICES`) in context |
| `/test-supabase` | Real (debug) |

Mock files still imported: `lib/mock-admin.ts` (admin Dashboard, ClassesPage, NoticesContext — thresholds/seed/week label), `lib/teacher/data.ts` (all 3 teacher pages), `src/mock/data.ts` (`src/services/auth.ts`).

## 5. Duplicates and conflicts

- **Two `LanguageProvider`s with different APIs**: `src/i18n/LanguageProvider.tsx` (`useLang()` → `t.xyz`) used by landing/auth, and `lib/i18n/LanguageProvider.tsx` (`useLanguage()` → `t("xyz")`) used by parent portal. Root layout mounts the **lib** one; src components import the **src** one — the src provider is never mounted, so `useLang()` inside AuthModal likely throws or returns defaults.
- **Two `Message` shapes**: `lib/types.ts` `Message` (admin: kind/title/body/audience) vs `lib/teacher/types.ts` `TeacherPost` (category/dueLabel/read/done) — same domain concept, no bridge.
- **Two auth systems** (see §3) + `PortalPlaceholder`/`AuthGatePage` route helpers used by only one team.
- **Fonts**: root layout registers Baloo/Nunito for everything, but teacher portal ships its own `teacher.css` and parent portal uses raw hex classes (`#6D28D9` purple theme) vs admin's blue (`#2563EB`) — three visually different nav systems (AdminNav / SidebarNav / ParentSidebar) with no shared component.
- **Route naming**: `/teacher` vs `/cikgu`, `/login` vs prototype's single-modal flow, `PortalPlaceholder` roles vs `profiles.role`.

## 6. Database vs code

SQL files: `supabase/schema.sql` (profiles/subjects/teacher_profiles/teacher_subjects/bookings/messages) + `supabase/admin.sql` (classes, messages w/ audience, message_reads, consent_forms/signatures, invites, RLS).

- **Missing tables used by code**: `parent_children` and `children` (parent portal queries both) exist in **no SQL file**.
- **Missing columns**: teacher flow needs class **join code** (flow b/c) — no `join_code` column anywhere; teacher portal's read/done counters need per-parent read receipts tied to posts — `message_reads` exists but teacher code never reads it.
- **Tables nobody uses**: `subjects`, `teacher_subjects`, `bookings` (schema.sql leftover of an earlier concept), `invites` (only admin "+ Tambah akaun" inserts; nothing consumes), `consent_forms`/`consent_signatures` (admin counts them; parent consent page is a static shell; no teacher flow creates forms).
- **RLS gaps**: no policies can exist for `children`/`parent_children` (tables undefined); admin.sql policies assume `profiles.role` check works, but nothing in WebHome's signup ever inserts into `profiles` (mock auth bypasses DB entirely).

## 7. Core flows

| Flow | Status | Missing |
|---|---|---|
| a) Teacher signup/login (email OTP) → /cikgu | ❌ | OTP is localStorage mock, never hits Supabase Auth; landing portal is `/teacher` but admin gate redirects to `/cikgu` (404); no `profiles` row written |
| b) Teacher creates class → join code | ❌ | No create-class UI or code column; teacher portal is read-only mock |
| c) Parent signup → add child w/ code → /parent | ⚠️ partial | `/parent/children` reads real DB but **has no "add child" UI**; signup modal collects children as form text, saves to localStorage only, no join-code check |
| d) Teacher message (category/deadline/checklist/consent) → parent "Beg" | ❌ | No create-message page (`/teacher/create` 404); teacher data is mock; parent bag/messages are empty shells; no shared message table mapping (TeacherPost vs Message) |
| e) Parent "Dah baca" → teacher read count, "Ingatkan" | ❌ | No read button in parent portal; `message_reads` table exists but no client writes/reads it except admin stats; "Ingatkan" is admin-only demo |
| f) Parent consent (Saya benarkan/Tidak + signature) → teacher sees | ❌ | Parent consent page is an empty shell; no signature UI; teacher never displays responses |
| g) Admin real stats + school-wide notice → all parents | ⚠️ partial | Admin insert works (`messages`, audience=sekolah), but parent portal never queries `messages`, so parents never see it |
| h) Everyone can log out | ❌ | Only localStorage logout in an unused component; admin "Log keluar" is `href="#"`; no Supabase `auth.signOut()` anywhere |

## 8. Dead code (safe to delete)

- `app/test-supabase/page.tsx` — debug page.
- `src/routes/PortalPlaceholder.tsx` — superseded by real portals, unused.
- `supabase/schema.sql` tables `subjects`, `teacher_subjects`, `bookings` (concept abandoned) — after team review.
- `lib/teacher/data.ts` + `lib/teacher/types.ts` mock getters — once teacher portal is wired to DB (keep types).
- Duplicate `src/i18n/` or `lib/i18n/` (pick one — see §5).
- `DEMO_OTP` bypass + seeded demo users in `src/services/auth.ts` before any real deployment.

## 9. Build / lint / TypeScript

- `npm run build`: ✅ all 19 pages compile (◐ partial-prerender on dynamic routes).
- `npm run lint`: ❌ **1 error** — `lib/i18n/LanguageProvider.tsx:300` `react-hooks/set-state-in-effect` (setState directly in mount effect when reading saved language). 3 warnings: `app/login/page.tsx:23` `no-location-assign-relative-destination`; `app/parent/children/page.tsx:85` missing `supabase` dep; unused `IconName` import in `ParentSidebar.tsx:5`.
- `npx tsc --noEmit`: ✅ clean.

## 10. Prioritised fix list

**MUST FIX (demo-blocking)**
1. Unify auth: pick Supabase Auth end-to-end; port the OTP modal to `signInWithOtp`/`verifyOtp`, write `profiles` row on signup, delete localStorage mock.
2. Fix route names: choose `/teacher` or `/cikgu` everywhere (gate redirect, nav, docs); build `/teacher/create`.
3. Protect `/teacher` and `/parent` with the same server gate pattern as admin (role check + redirect).
4. Wire logout in all three portals (Supabase `signOut()` + redirect `/`).
5. Create `children` + `parent_children` SQL (with RLS), add "add child with class code" UI to `/parent/children`, add `join_code` to classes.
6. Build teacher create-message flow writing to `messages` (with category/deadline/checklist columns added), and make parent bag/messages read them.
7. Replace teacher mock data with Supabase queries (keep `lib/teacher/types.ts`).

**SHOULD FIX**
8. Add read receipts: parent "Dah baca" writes `message_reads`; teacher post cards read counts; "Ingatkan" button.
9. Consent flow end-to-end (teacher creates form → parent answers → both sides read `consent_*`).
10. Merge the two i18n providers into one; fix the lint error in the survivor.
11. Fix `/login` password page (redirect by role or remove in favour of the modal flow); fix admin `href="#"` links.
12. Parent dashboard counts (registered children etc.) from real data instead of `--`.

**NICE TO HAVE**
13. Shared nav/portal-shell component with one colour system (admin blue vs parent purple vs teacher purple).
14. Delete dead code (§8), remove `test-supabase` from prod build.
15. Admin "Ingatkan guru" persistence (currently client-state only).
16. Bilingual coverage for teacher/admin portals (parent portal already bilingual).
