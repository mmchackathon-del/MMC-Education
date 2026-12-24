# Siksha Nepal (शिक्षा नेपाल)

**Siksha Nepal** is a comprehensive bilingual (Nepali & English) digital platform designed to unify school management, academic administration, Learning Management Systems (LMS), examinations, demo fee accounting, and school communication across educational institutions in Nepal.

---

## 🌟 Core Working Features

### 1. Multi-Role Authentication & Access Control (RBAC)
- Supports **8 canonical institutional roles**:
  - **Super Admin**: Full platform oversight and system-wide management.
  - **Institution Admin**: Institutional configuration and membership management.
  - **Principal**: Academic leadership, reporting, and staff oversight.
  - **Teacher**: Lesson planning, grading, assignment publishing, and attendance tracking.
  - **Student**: Course enrollment, lesson viewer, assignment submissions, and grade viewing.
  - **Parent / Guardian**: Linked student performance tracking and fee monitoring.
  - **Accountant**: Fee structures, payment verification, demo ledgers, and financial reports.
  - **Academic Staff**: Timetable, subject, and enrollment administration.
- **Authentication**: Powered by **Supabase Auth** (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`). Protected routes require a verified Supabase session before allowing live access.

### 2. Institutional Administration & Directory
- Multi-institution directory management.
- Member search, role updating, and account status toggling (active, suspended, disabled).
- Verified student-parent relationship linking by email lookup.

### 3. Academics & Curriculum Hub
- Class and section organization.
- Subject cataloging and credit hour tracking.
- Timetable scheduling and student enrollment management.
- Academic performance reporting.

### 4. Learning Management System (LMS)
- Course catalogue and creation.
- Structured modules, chapters, and rich lesson viewer.
- Assignment publishing, student file submissions, and grading.
- Interactive course discussions and threaded communication.

### 5. Examinations & Grading Suite
- Examination schedule planning.
- Grading configuration (GPA scale 4.0 / percentage).
- Marks entry panels and result approval workflows.
- Student report card generation.

### 6. Financial Administration & Demo Ledger
- Fee structure creation and assignment to classes/students.
- Discount rules and scholarship program management.
- Payment recording, verification/rejection workflow, and official receipt generation.
- Audit trails, refund previews, and spreadsheet-ready CSV reporting using non-transactional sample records (live payment writes are locked at the database layer via `supabase/migrations/0007_phase07_finance_demo_guard.sql`).

### 7. Communication & Notice Board
- Institutional and targeted announcements.
- Messaging and real-time notification bell.

### 8. Bilingual Localization (English & Nepali)
- Instant language switcher supporting English and Nepali (`ne`) localization across all screens, navigation, and reports.

### 9. Planned AI Assistance (Not Yet Wired)
- `@google/genai` and `express` are present as template dependencies in `package.json`, with no active server entry point or runtime AI calls wired inside `src/` yet.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide React icons.
- **Build Tool**: Vite with React plugin and Tailwind v4.
- **Backend / Database**: Supabase (Auth, PostgreSQL with RLS, Storage, and Realtime).
- **Testing**: Node.js test runner & TypeScript strict type checking.

---

## 🚀 Getting Started

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run Development Server**:
   ```bash
   npm run dev
   ```
   The application will start on port `3000` (`http://localhost:3000`).

3. **Build for Production**:
   ```bash
   npm run build
   ```

4. **Type Check / Lint**:
   ```bash
   npm run lint
   ```

---

## ☁️ Deploy on Vercel

This repository is pre-configured with `vercel.json` (Vite build, SPA route rewrites, security headers, and asset caching).

1. Import the repository into **Vercel** (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
2. Add environment variables in Vercel Project Settings:
   - `VITE_APP_ENV=production`
   - `VITE_SUPABASE_URL` (your Supabase project URL)
   - `VITE_SUPABASE_ANON_KEY` (your Supabase public `anon` key)
3. Apply the database backend by running `supabase/complete_schema.sql` in the Supabase SQL Editor.
4. Update `public/robots.txt` and `public/sitemap.xml` with your production domain. See `DEPLOYMENT.md` for full operations guidance.
