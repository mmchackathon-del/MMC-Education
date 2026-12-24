# Siksha Nepal — Production Deployment & Operations Guide

## 1. Architecture Overview

Siksha Nepal is a bilingual (English / Nepali Unicode) single-page application built with React 19, Vite, TypeScript, Tailwind CSS v4, and Supabase (PostgreSQL, Row-Level Security, Auth, Storage, and Realtime).

- **Frontend Hosting**: Static SPA hosted on Vercel (or any CDN supporting `vercel.json` rewrites and security headers).
- **Backend Platform**: Supabase (PostgreSQL + RLS + RPCs + Auth + Storage + Realtime).
- **Finance Module Scope**: Production builds connect directly to RLS-protected PostgreSQL tables and manual counter/bank-voucher RPCs (`fee_structures`, `student_fee_accounts`, `fee_payments`, `payment_receipts`, `fee_refunds`). External payment gateways remain permanently disabled (`payment_gateway_configs`). Isolated in-memory Demo Mode (`src/utils/demoFinance.ts`) runs **only** in unconfigured local non-production development (`VITE_APP_ENV !== 'production'` and `!import.meta.env.PROD`).

---

## 2. Environment Variables

Configure public client variables via `.env` (local) or Vercel Project Environment Variables. Never expose `SUPABASE_SERVICE_ROLE_KEY` or database passwords in `VITE_*` variables.

| Variable | Scope | Required | Description |
| :--- | :--- | :--- | :--- |
| `VITE_APP_NAME` | Client (`VITE_`) | No (default: `Siksha Nepal`) | Display name fallback |
| `VITE_APP_ENV` | Client (`VITE_`) | Yes (`production`) | Set to `production` on Vercel to strictly disable dev Demo Mode |
| `VITE_SUPABASE_URL` | Client (`VITE_`) | Yes (live DB) | Supabase project HTTPS URL (`https://<ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Client (`VITE_`) | Yes (live DB) | Public Supabase `anon` key (safe for browser alongside RLS) |
| `APP_URL` | Server / Platform | Optional | Canonical application origin |
| `GEMINI_API_KEY` | Server Only | Optional | Only required if server-side AI features are enabled |

---

## 3. Supabase Database & Security Setup

Execute `supabase/complete_schema.sql` inside the Supabase SQL Editor for a single-file setup, or apply the individual SQL migrations **in exact numerical order** via `supabase db push`:

1. `supabase/migrations/0001_phase02_auth_rbac.sql` — Institutions, roles, permissions, profiles, memberships, parent links, and core RLS helpers.
2. `supabase/migrations/0002_phase03_dashboards_institutions.sql` — Institution settings, academic sessions, departments, classes, and `activity_logs` triggers.
3. `supabase/migrations/0003_phase04_academic_management.sql` — Sections, subjects, admissions, student enrollments, attendance, and timetables.
4. `supabase/migrations/0004_phase05_lms.sql` — LMS courses, modules, chapters, lessons, resources, progress, assignments, and discussions.
5. `supabase/migrations/0005_phase06_examinations.sql` — Grading configs, examinations, schedules, marks, results, report card lock, and `exam_audit_logs`.
6. `supabase/migrations/0006_phase07_finance_communication.sql` — Finance schema, notices, conversations, messages, notifications, and realtime publication.
7. `supabase/migrations/0007_phase07_finance_demo_guard.sql` — Removes gateway credential columns and locks external gateway tables.
8. `supabase/migrations/0008_phase08_security_audit_fixes.sql` — Hardens `conversations` and `class_specific` notice RLS, adds security/exam/subject audit triggers, and creates search indexes.
9. `supabase/migrations/0009_phase09_auth_inquiries_hardening.sql` — Upgrades `handle_new_user()` for Google OAuth metadata (`name` / `picture`) and creates the RLS-protected `institution_inquiries` table.
10. `supabase/migrations/0010_phase10_google_profile_backfill.sql` — Adds `ensure_own_profile()` self-healing RPC, least-privilege `profiles_insert_own` policy, and backfills missing profiles from `auth.users`.
11. `supabase/migrations/0011_phase11_live_manual_finance.sql` — Restores authenticated manual counter/bank-voucher finance RPCs and RLS ledger policies while keeping `payment_gateway_configs` disabled.
12. `supabase/migrations/0012_phase12_profile_rls_grants_repair.sql` — Grants explicit schema/table/function privileges, decouples self-profile `SELECT` RLS (`profiles_select_own`), and refreshes the PostgREST schema cache.

### Supabase Auth Configuration
In **Authentication -> URL Configuration**:
- Set **Site URL** to your production domain (e.g., `https://sikshanepal.example`).
- Add Redirect URLs:
  - `https://<your-domain>/auth/callback`
  - `https://<your-domain>/verify-email`
  - `https://<your-domain>/reset-password`
  - `https://<your-domain>/login`

### Google OAuth Provider Setup (No Frontend Secrets)
1. In Google Cloud Console (**APIs & Services -> Credentials**), create an **OAuth 2.0 Client ID (Web application)**.
2. Add your app origin(s) to **Authorized JavaScript origins** (e.g., `https://<your-domain>`, `http://localhost:3000`).
3. Add your Supabase callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`) to **Authorized redirect URIs**.
4. In the Supabase Dashboard (**Authentication -> Providers -> Google**), enable Google and paste the **Client ID** and **Client Secret** there (never into `VITE_*` frontend variables).

### Supabase Storage & Realtime Verification
Verify the storage buckets provisioned by migrations (`0001`, `0002`, `0004`, `0006`) exist and respect private signed-URL access:
- Avatars & institution logos
- LMS learning materials & student assignment submissions
- Notice/communication attachments

Verify `public.messages` and `public.notifications` are listed under **Database -> Replication (`supabase_realtime`)**.

---

## 4. Vercel Production Deployment

`vercel.json` is pre-configured at the repository root with:
- History API SPA rewrite (`/(.*) -> /index.html`, excluding `/assets/`, `/src/assets/`, `/robots.txt`, `/sitemap.xml`)
- Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`)
- Long-term immutable caching for `/assets/*` and `must-revalidate` for `/index.html`

Deploy steps:
1. Import the repository into Vercel with **Framework Preset: Vite**.
2. Build command: `npm run build` · Output directory: `dist`.
3. Add `VITE_APP_ENV=production`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables.
4. Update `public/robots.txt` and `public/sitemap.xml` URLs to your verified custom domain before go-live.

---

## 5. Backup, Recovery & Error Monitoring

- **Database Backups**: Enable Supabase Daily Automated Backups and Point-in-Time Recovery (PITR) on production plans. Test restoration quarterly to a staging project.
- **Monitoring Recommendations**:
  - Integrate `@sentry/react` (browser SDK initialized in `src/main.tsx` gated by `VITE_SENTRY_DSN`) with `beforeSend` scrubbing email/phone fields so PII is never logged.
  - Monitor Supabase **Auth Logs**, **Postgres Slow Query Logs**, and **RLS Policy Violation Logs** weekly.
  - Review `/dashboard/audit` weekly for unexpected `profile.role_updated`, `profile.status_updated`, or `exam.published` entries.

---

## 6. Pre-Launch & Maintenance Checklist

- [ ] Run `npm run lint && npm run build` with zero errors.
- [ ] Run `npx tsx --test src/utils/*.test.ts src/locales/locales.test.ts` with 100% pass rate.
- [ ] Run `bun audit` / `npm audit` and verify zero known high/critical dependency vulnerabilities.
- [ ] Confirm `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` point to the production project.
- [ ] Bootstrap the initial `super_admin` profile securely in SQL after first user registration.
- [ ] Verify `/robots.txt` and `<meta name="robots" content="noindex, nofollow">` on `/dashboard*` routes.
