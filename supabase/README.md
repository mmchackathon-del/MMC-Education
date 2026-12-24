# Supabase Setup Guide — Phase 02

This folder contains the PostgreSQL migration and security policies for Phase 02 Authentication and User Management.

## 1. Create a Supabase Project
1. Create a project in your Supabase dashboard.
2. Open **Project Settings -> API** and copy:
   - **Project URL** -> `VITE_SUPABASE_URL`
   - **Anon Public Key** -> `VITE_SUPABASE_ANON_KEY`
3. Never copy or expose the `service_role` key in frontend code or `VITE_*` variables.

## 2. Configure Environment Variables
Add these values in AI Studio **Settings -> Secrets** (or your local `.env`):

```env
VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
VITE_SUPABASE_ANON_KEY="your-public-anon-key"
```

## 3. Apply Database Migration & RLS Policies
**One-shot setup (recommended):** Open the Supabase **SQL Editor** and run the single consolidated file `supabase/complete_schema.sql` (which merges all 9 migrations `0001` through `0009` in exact execution order).

Alternatively, to apply migrations individually in sequence, start with `supabase/migrations/0001_phase02_auth_rbac.sql` and follow Sections 6–11 below.

This creates:
- `institutions`, `roles`, `permissions`, `role_permissions`
- `profiles`, `institution_memberships`, `student_parent_links`
- Automatic profile provisioning trigger (`on_auth_user_created`) that assigns the unprivileged `student` role and `pending` status regardless of client metadata
- Anti-privilege-escalation trigger (`trg_prevent_profile_escalation`)
- Strict Row Level Security (RLS) policies on every table

## 4. Configure Authentication Redirect URLs
In **Authentication -> URL Configuration**:
- Set **Site URL** to your deployed app URL.
- Add allowed **Redirect URLs**:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/reset-password`
  - `http://localhost:3000/verify-email`
  - `<YOUR_DEPLOYED_URL>/auth/callback`
  - `<YOUR_DEPLOYED_URL>/reset-password`
  - `<YOUR_DEPLOYED_URL>/verify-email`

To enable Google Sign-In, open **Authentication -> Providers -> Google**, toggle it on, and add your Google Cloud OAuth 2.0 Web Client ID and Client Secret there (never place OAuth secrets in frontend code or `VITE_*` variables). Configure your Google OAuth Authorized Redirect URI to `https://<your-project-ref>.supabase.co/auth/v1/callback`.

## 5. Promote the First Super Administrator
After signing up with your own account through `/register` and confirming your email, promote it safely via SQL Editor:

```sql
UPDATE public.profiles
SET primary_role = 'super_admin',
    account_status = 'active'
WHERE email = 'your-admin-email@example.com';
```

Create your first institution and membership row via the SQL Editor or the `/dashboard/users` console once logged in as `super_admin`.

## 6. Apply Phase 03 Migration (Dashboards & Institution Management)
After running `0001_phase02_auth_rbac.sql`, execute `supabase/migrations/0002_phase03_dashboards_institutions.sql` in the Supabase **SQL Editor**.

This adds:
- Extended Nepal institution fields (`logo_url`, `registration_number`, `institution_type`, `municipality`, `ward`, `website`, `description`)
- `institution_settings`, `academic_sessions`, `departments`, `academic_classes`, `activity_logs`
- Automatic triggers to initialize settings, guard privileged institution fields, enforce a single current session, and record audit activity
- Institution-scoped RLS policies and `institutions:update_own` permission
- Server-side aggregation RPCs: `get_platform_dashboard_stats()` and `get_institution_dashboard_stats(target_institution_id)`

## 7. Apply Phase 04 Migration (Academic Management System)
After running `0001_phase02_auth_rbac.sql` and `0002_phase03_dashboards_institutions.sql`, execute `supabase/migrations/0003_phase04_academic_management.sql` in the Supabase **SQL Editor**.

This adds:
- Configurable education levels and classroom metadata on `public.academic_classes` (`education_level`, `room_number`)
- `class_sections`, `subjects`, `class_subjects` (with unique assignment partial indexes)
- `admission_applications` and `student_enrollments` (duplicate-safe active enrollment partial indexes)
- `attendance_records` (daily & subject-wise duplicate prevention indexes)
- `timetable_periods` (`end_time > start_time` check) and `timetable_entries` (Nepal Sunday–Saturday `day_of_week 0..6`)
- `prevent_timetable_conflict()` trigger blocking teacher and room double-booking
- Institution-scoped RLS policies and `teacher_assigned_to_class_or_subject()` helper
- Transactional/server RPCs: `promote_student_enrollment(...)`, `transfer_student_section(...)`, and `get_attendance_summary(...)`

## 8. Apply Phase 05 Migration (Learning Management System & Storage)
After running `0001`, `0002`, and `0003`, execute `supabase/migrations/0004_phase05_lms.sql` in the Supabase **SQL Editor**.

This adds:
- LMS schema: `lms_courses`, `lms_course_enrollments`, `lms_modules`, `lms_chapters`, `lms_lessons`, `lms_resources`, `lms_lesson_progress`, `lms_assignments`, `lms_assignment_submissions`, `lms_discussions`
- Security helpers: `can_manage_lms_course(course_id)` and `can_access_lms_course(course_id)` enforcing institution isolation, class enrollment checks, and course publication dates
- Anti-tamper trigger `protect_submission_grading()` blocking students from modifying grades, feedback, or marks above `max_marks`
- Progress RPC: `get_lms_course_progress(course_id, student_id)`
- Two **private** Supabase Storage buckets (`public = false`):
  - `lms-materials` (25 MB limit, PDF/images/Office docs/plain text/CSV; path `{institution_id}/{course_id}/...`)
  - `lms-submissions` (10 MB limit, PDF/images/DOCX/PPTX/plain text; path `{institution_id}/{course_id}/{assignment_id}/{student_user_id}/...`)
- Note: Private downloads are served strictly through short-lived signed URLs (`createSignedUrl`) after RLS verification.

## 9. Apply Phase 06 Migration (Examinations & Results Management)
After running `0001`, `0002`, `0003`, and `0004`, execute `supabase/migrations/0005_phase06_examinations.sql` in the Supabase **SQL Editor**.

This adds:
- Institution-configurable grading schema: `grading_configs` and `grade_boundaries` (no single grading policy hardcoded globally)
- Examination management: `examinations`, `exam_classes`, `exam_schedules` (with generated total marks & theory/practical splits), `exam_assessment_components`
- Marks & results: `student_exam_marks`, `exam_results` (with `source_hash` skip-unchanged optimization), `result_publications` (unique `examination_id` preventing duplicate publication), and append-only `exam_audit_logs`
- Security triggers: `protect_and_audit_exam_marks()` (blocks edits after approval/publication, enforces full marks caps, writes audit entries), `protect_published_exam_results()` (locks published scores/grades/ranks), and `ensure_single_default_grading_config()`
- Strict RLS policies ensuring teachers only manage marks for assigned classes/subjects, students see only their own published results, and parents see only linked children's published results
- Transactional PostgreSQL RPCs: `process_exam_results(p_examination_id)`, `approve_exam_results(p_examination_id)`, and `publish_exam_results(p_examination_id, p_notes)`

## 10. Apply Phase 07 Migrations (Finance Demo Guard & Communication System)
After running `0001` through `0005`, execute `supabase/migrations/0006_phase07_finance_communication.sql` and `supabase/migrations/0007_phase07_finance_demo_guard.sql` in the Supabase **SQL Editor**.

This configures:
- Communication schema (fully active): `notices`, `conversations`, `conversation_participants`, `messages`, and `notifications` (with partial unique `(recipient_user_id, dedupe_key)` deduplication index)
- Realtime replication enabled idempotently on `public.messages` and `public.notifications`
- Financial schema preserved non-destructively in `0006` while `0007` disables `payment_gateway_configs` client access and revokes client execution of transactional payment/refund RPCs so the application operates strictly in Finance DEMO MODE with zero real financial transactions or third-party payment gateways.

## 11. Apply Phase 09 Migration (Google OAuth Profile Sync & Persistent Inquiries)
After running `0001` through `0008`, execute `supabase/migrations/0009_phase09_auth_inquiries_hardening.sql` in the Supabase **SQL Editor** (already included in `supabase/complete_schema.sql`).

This additive, non-destructive migration adds:
- Upgraded `public.handle_new_user()` trigger that reads `full_name` or `name` and validated `https://`-only `avatar_url` or `picture` metadata from Google OAuth sign-ups while strictly locking initial `primary_role` to `'student'` and `account_status` to `'pending'`
- Persistent `public.institution_inquiries` table with server-side validation constraints, `updated_at` trigger, and strict RLS allowing public/authenticated submission strictly with `status = 'new'` and `reviewed_by IS NULL`, while restricting `SELECT`, `UPDATE`, and `DELETE` exclusively to active `super_admin` accounts

