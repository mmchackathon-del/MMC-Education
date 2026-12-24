-- =============================================================================
-- Siksha Nepal — Complete Consolidated Supabase Database Backend
-- =============================================================================
-- All PostgreSQL migrations (0001 through 0008) merged in execution order.
-- Run this single file in the Supabase SQL Editor on a fresh project.
--
-- Included Sections:
--   1. 0001_phase02_auth_rbac.sql (Phase 02 — Auth, RBAC, Institutions, Profiles, Memberships & Parent Links)
--   2. 0002_phase03_dashboards_institutions.sql (Phase 03 — Dashboards, Institution Profiles, Academic Structure & Activity Logs)
--   3. 0003_phase04_academic_management.sql (Phase 04 — Academic Management (Sections, Subjects, Admissions, Attendance & Timetables))
--   4. 0004_phase05_lms.sql (Phase 05 — Learning Management System (LMS) & Private Storage Buckets)
--   5. 0005_phase06_examinations.sql (Phase 06 — Examinations, Grading Configs, Marks, Results & Audit Logs)
--   6. 0006_phase07_finance_communication.sql (Phase 07 — Finance Schema, Notices, Messaging, Notifications & Realtime)
--   7. 0007_phase07_finance_demo_guard.sql (Phase 07 — Finance Demo Mode Hardening (Non-destructive Lockdown))
--   8. 0008_phase08_security_audit_fixes.sql (Phase 08 — Security Audit Fixes, RLS Hardening, Audit Triggers & Search Indexes)
--
-- Note: Keep supabase/migrations/ intact if using Supabase CLI or automated tests.
-- =============================================================================

-- =============================================================================
-- SECTION 1/8: Phase 02 — Auth, RBAC, Institutions, Profiles, Memberships & Parent Links
-- Source: supabase/migrations/0001_phase02_auth_rbac.sql
-- =============================================================================

-- Phase 02: Nepal Education Ecosystem Authentication, RBAC, and Institution Isolation Schema.
-- Run this migration inside your Supabase SQL Editor before enabling Phase 02 authentication.

-- Create enumerated types for the eight platform roles and lifecycle statuses.
CREATE TYPE public.app_role AS ENUM (
  'super_admin',
  'institution_admin',
  'principal',
  'teacher',
  'student',
  'parent',
  'accountant',
  'academic_staff'
);

CREATE TYPE public.account_status AS ENUM (
  'active',
  'pending',
  'suspended',
  'disabled'
);

CREATE TYPE public.membership_status AS ENUM (
  'active',
  'invited',
  'inactive'
);

-- Shared trigger helper to keep updated_at timestamps synchronized automatically.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Stores educational institutions (schools, colleges, community campuses).
CREATE TABLE public.institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  code text NOT NULL UNIQUE CHECK (char_length(trim(code)) >= 2),
  province text NOT NULL DEFAULT 'Bagmati',
  district text NOT NULL DEFAULT 'Kathmandu',
  address text,
  email text,
  phone text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Catalog of the eight system roles with hierarchy levels for escalation checks.
CREATE TABLE public.roles (
  key public.app_role PRIMARY KEY,
  label_en text NOT NULL,
  label_ne text NOT NULL,
  hierarchy_level integer NOT NULL CHECK (hierarchy_level BETWEEN 10 AND 100),
  description text NOT NULL
);

-- Catalog of granular platform permissions enforced alongside institution scoping.
CREATE TABLE public.permissions (
  key text PRIMARY KEY,
  resource text NOT NULL,
  action text NOT NULL,
  description text NOT NULL
);

-- Mapping between roles and granted permissions.
CREATE TABLE public.role_permissions (
  role_key public.app_role NOT NULL REFERENCES public.roles(key) ON DELETE CASCADE,
  permission_key text NOT NULL REFERENCES public.permissions(key) ON DELETE CASCADE,
  PRIMARY KEY (role_key, permission_key)
);

-- Application user profiles mapped 1-to-1 with Supabase auth.users records.
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  phone text,
  avatar_url text CHECK (avatar_url IS NULL OR avatar_url ~ '^https://'),
  address text,
  date_of_birth date,
  gender text CHECK (gender IS NULL OR gender IN ('female', 'male', 'other', 'prefer_not_to_say')),
  primary_role public.app_role NOT NULL REFERENCES public.roles(key) DEFAULT 'student',
  account_status public.account_status NOT NULL DEFAULT 'pending',
  bio text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Institution memberships linking users to one or more institutions with role-specific attributes.
CREATE TABLE public.institution_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  role_key public.app_role NOT NULL REFERENCES public.roles(key),
  status public.membership_status NOT NULL DEFAULT 'invited',
  student_id_number text,
  class_name text,
  section_name text,
  employee_id text,
  qualifications text,
  subjects text[] NOT NULL DEFAULT '{}',
  employment_info text,
  admin_notes text,
  joined_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, institution_id, role_key)
);

-- Explicit student-parent relationships scoped to an institution for strict privacy control.
CREATE TABLE public.student_parent_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  relationship text NOT NULL CHECK (relationship IN ('mother', 'father', 'guardian', 'other')),
  is_primary_contact boolean NOT NULL DEFAULT false,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (student_user_id <> parent_user_id),
  UNIQUE (student_user_id, parent_user_id)
);

-- Indexes supporting fast institution-scoped lookups and RLS evaluation.
CREATE INDEX idx_memberships_user ON public.institution_memberships(user_id);
CREATE INDEX idx_memberships_institution ON public.institution_memberships(institution_id);
CREATE INDEX idx_memberships_role ON public.institution_memberships(role_key);
CREATE INDEX idx_parent_links_student ON public.student_parent_links(student_user_id);
CREATE INDEX idx_parent_links_parent ON public.student_parent_links(parent_user_id);
CREATE INDEX idx_parent_links_institution ON public.student_parent_links(institution_id);

-- Attach automatic updated_at triggers to mutable tables.
CREATE TRIGGER trg_institutions_updated_at
  BEFORE UPDATE ON public.institutions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_memberships_updated_at
  BEFORE UPDATE ON public.institution_memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Seed the eight canonical roles for the Nepal Education Ecosystem.
INSERT INTO public.roles (key, label_en, label_ne, hierarchy_level, description) VALUES
  ('super_admin', 'Super Administrator', 'सुपर प्रशासक', 100, 'Platform-wide governance across all institutions.'),
  ('institution_admin', 'Institution Administrator', 'संस्था प्रशासक', 80, 'Administrative control within assigned institutions.'),
  ('principal', 'Principal / Head Teacher', 'प्रधानाध्यापक', 75, 'Academic and operational leadership within assigned institutions.'),
  ('teacher', 'Teacher', 'शिक्षक', 50, 'Instructional access to assigned classes, subjects, and learners.'),
  ('academic_staff', 'Academic Staff', 'शैक्षिक कर्मचारी', 45, 'Curriculum, library, and academic scheduling coordination.'),
  ('accountant', 'Accountant', 'लेखापाल', 45, 'Institutional financial records and fee administration.'),
  ('parent', 'Parent / Guardian', 'अभिभावक', 20, 'Read access limited strictly to linked student accounts.'),
  ('student', 'Student', 'विद्यार्थी', 10, 'Self-service access to personal profile and learning workspace.');

-- Seed granular permissions.
INSERT INTO public.permissions (key, resource, action, description) VALUES
  ('institutions:manage', 'institutions', 'manage', 'Create, update, and deactivate institutions.'),
  ('institutions:read', 'institutions', 'read', 'View assigned institution details.'),
  ('users:read_all', 'users', 'read_all', 'View user directory across all institutions.'),
  ('users:read_institution', 'users', 'read_institution', 'View members inside assigned institutions.'),
  ('users:manage_roles', 'users', 'manage_roles', 'Assign permitted institutional roles and statuses.'),
  ('users:manage_status', 'users', 'manage_status', 'Activate, suspend, or disable user accounts.'),
  ('relationships:manage', 'relationships', 'manage', 'Link and verify student-parent relationships.'),
  ('profile:read_self', 'profile', 'read_self', 'Read own profile details.'),
  ('profile:update_self', 'profile', 'update_self', 'Update own non-privileged profile fields.'),
  ('students:read_linked', 'students', 'read_linked', 'View basic profiles of linked children only.'),
  ('academics:manage', 'academics', 'manage', 'Manage subjects, schedules, and academic operations.'),
  ('finance:manage', 'finance', 'manage', 'Manage institutional billing and financial records.'),
  ('roles:read', 'roles', 'read', 'View role and permission definitions.');

-- Seed role-permission mappings adhering to least privilege.
INSERT INTO public.role_permissions (role_key, permission_key) VALUES
  -- Super Administrator
  ('super_admin', 'institutions:manage'),
  ('super_admin', 'institutions:read'),
  ('super_admin', 'users:read_all'),
  ('super_admin', 'users:read_institution'),
  ('super_admin', 'users:manage_roles'),
  ('super_admin', 'users:manage_status'),
  ('super_admin', 'relationships:manage'),
  ('super_admin', 'profile:read_self'),
  ('super_admin', 'profile:update_self'),
  ('super_admin', 'academics:manage'),
  ('super_admin', 'finance:manage'),
  ('super_admin', 'roles:read'),
  -- Institution Administrator
  ('institution_admin', 'institutions:read'),
  ('institution_admin', 'users:read_institution'),
  ('institution_admin', 'users:manage_roles'),
  ('institution_admin', 'users:manage_status'),
  ('institution_admin', 'relationships:manage'),
  ('institution_admin', 'profile:read_self'),
  ('institution_admin', 'profile:update_self'),
  ('institution_admin', 'academics:manage'),
  ('institution_admin', 'roles:read'),
  -- Principal / Head Teacher
  ('principal', 'institutions:read'),
  ('principal', 'users:read_institution'),
  ('principal', 'users:manage_roles'),
  ('principal', 'relationships:manage'),
  ('principal', 'profile:read_self'),
  ('principal', 'profile:update_self'),
  ('principal', 'academics:manage'),
  ('principal', 'roles:read'),
  -- Teacher
  ('teacher', 'institutions:read'),
  ('teacher', 'profile:read_self'),
  ('teacher', 'profile:update_self'),
  ('teacher', 'academics:manage'),
  ('teacher', 'roles:read'),
  -- Academic Staff
  ('academic_staff', 'institutions:read'),
  ('academic_staff', 'profile:read_self'),
  ('academic_staff', 'profile:update_self'),
  ('academic_staff', 'academics:manage'),
  ('academic_staff', 'roles:read'),
  -- Accountant
  ('accountant', 'institutions:read'),
  ('accountant', 'profile:read_self'),
  ('accountant', 'profile:update_self'),
  ('accountant', 'finance:manage'),
  ('accountant', 'roles:read'),
  -- Parent / Guardian
  ('parent', 'institutions:read'),
  ('parent', 'profile:read_self'),
  ('parent', 'profile:update_self'),
  ('parent', 'students:read_linked'),
  ('parent', 'roles:read'),
  -- Student
  ('student', 'institutions:read'),
  ('student', 'profile:read_self'),
  ('student', 'profile:update_self'),
  ('student', 'roles:read');

-- Security-definer helper verifying active super_admin status safely.
CREATE OR REPLACE FUNCTION public.current_user_is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.primary_role = 'super_admin'
      AND p.account_status = 'active'
  );
$$;

-- Security-definer helper verifying active account status for the caller.
CREATE OR REPLACE FUNCTION public.current_user_account_active()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.account_status = 'active'
  );
$$;

-- Security-definer helper confirming membership in a specific institution.
CREATE OR REPLACE FUNCTION public.user_belongs_to_institution(target_institution_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.institution_memberships m
    WHERE m.user_id = auth.uid()
      AND m.institution_id = target_institution_id
      AND m.status = 'active'
  );
$$;

-- Security-definer helper confirming specific role membership in an institution.
CREATE OR REPLACE FUNCTION public.user_has_institution_role(
  target_institution_id uuid,
  allowed_roles public.app_role[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.institution_memberships m
    JOIN public.profiles p ON p.id = m.user_id
    WHERE m.user_id = auth.uid()
      AND m.institution_id = target_institution_id
      AND m.status = 'active'
      AND p.account_status = 'active'
      AND m.role_key = ANY(allowed_roles)
  );
$$;

-- Security-definer helper confirming a parent is verified-linked to a student.
CREATE OR REPLACE FUNCTION public.parent_linked_to_student(student_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.student_parent_links l
    JOIN public.profiles p ON p.id = l.parent_user_id
    WHERE l.parent_user_id = auth.uid()
      AND l.student_user_id = student_uid
      AND l.verified = true
      AND p.account_status = 'active'
  );
$$;

-- Security-definer helper confirming caller administers an institution shared with target user.
CREATE OR REPLACE FUNCTION public.admin_shares_institution_with_user(target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.institution_memberships admin_m
    JOIN public.institution_memberships target_m
      ON admin_m.institution_id = target_m.institution_id
    JOIN public.profiles admin_p
      ON admin_p.id = admin_m.user_id
    WHERE admin_m.user_id = auth.uid()
      AND target_m.user_id = target_user_id
      AND admin_m.status = 'active'
      AND admin_p.account_status = 'active'
      AND admin_m.role_key IN ('institution_admin', 'principal')
  );
$$;

-- Automatically provision an unprivileged profile row whenever a new auth user signs up.
-- Client-supplied role metadata is intentionally ignored to prevent privilege escalation.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe_name text;
BEGIN
  safe_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1));
  IF char_length(safe_name) < 2 THEN
    safe_name := 'User';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, primary_role, account_status)
  VALUES (NEW.id, NEW.email, safe_name, 'student', 'pending')
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent non-super-admins from escalating primary_role or account_status on profiles.
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.primary_role IS DISTINCT FROM OLD.primary_role OR NEW.email IS DISTINCT FROM OLD.email)
     AND NOT public.current_user_is_super_admin() THEN
    RAISE EXCEPTION 'Only a super administrator may change role or email directly.';
  END IF;

  IF NEW.account_status IS DISTINCT FROM OLD.account_status
     AND NOT public.current_user_is_super_admin()
     AND NOT public.admin_shares_institution_with_user(OLD.id) THEN
    RAISE EXCEPTION 'You are not authorized to change account status.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_profile_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- Enable Row Level Security on every application table.
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_parent_links ENABLE ROW LEVEL SECURITY;

-- Catalog read-only policies for authenticated users.
CREATE POLICY "roles_select_authenticated"
  ON public.roles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "permissions_select_authenticated"
  ON public.permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "role_permissions_select_authenticated"
  ON public.role_permissions FOR SELECT
  TO authenticated
  USING (true);

-- Institution policies enforcing strict tenant boundaries.
CREATE POLICY "institutions_select_member_or_super"
  ON public.institutions FOR SELECT
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(id)
  );

CREATE POLICY "institutions_manage_super_only"
  ON public.institutions FOR ALL
  TO authenticated
  USING (public.current_user_is_super_admin())
  WITH CHECK (public.current_user_is_super_admin());

-- Profile policies preventing unauthorized exposure and cross-institution leaks.
CREATE POLICY "profiles_select_self_admin_or_linked"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.current_user_is_super_admin()
    OR public.admin_shares_institution_with_user(id)
    OR public.parent_linked_to_student(id)
  );

CREATE POLICY "profiles_update_self_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (
    id = auth.uid()
    OR public.current_user_is_super_admin()
    OR public.admin_shares_institution_with_user(id)
  )
  WITH CHECK (
    id = auth.uid()
    OR public.current_user_is_super_admin()
    OR public.admin_shares_institution_with_user(id)
  );

-- Institution membership policies blocking super_admin self-assignment or cross-tenant edits.
CREATE POLICY "memberships_select_self_or_admin"
  ON public.institution_memberships FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal']::public.app_role[])
  );

CREATE POLICY "memberships_insert_admin_only"
  ON public.institution_memberships FOR INSERT
  TO authenticated
  WITH CHECK (
    public.current_user_is_super_admin()
    OR (
      role_key <> 'super_admin'
      AND public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal']::public.app_role[])
    )
  );

CREATE POLICY "memberships_update_admin_only"
  ON public.institution_memberships FOR UPDATE
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR (
      role_key <> 'super_admin'
      AND public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal']::public.app_role[])
    )
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR (
      role_key <> 'super_admin'
      AND public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal']::public.app_role[])
    )
  );

CREATE POLICY "memberships_delete_admin_only"
  ON public.institution_memberships FOR DELETE
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR (
      role_key <> 'super_admin'
      AND public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal']::public.app_role[])
    )
  );

-- Student-parent relationship policies protecting minor student data.
CREATE POLICY "parent_links_select_scoped"
  ON public.student_parent_links FOR SELECT
  TO authenticated
  USING (
    student_user_id = auth.uid()
    OR parent_user_id = auth.uid()
    OR public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal']::public.app_role[])
  );

CREATE POLICY "parent_links_manage_admin_only"
  ON public.student_parent_links FOR ALL
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal']::public.app_role[])
  );

-- =============================================================================
-- SECTION 2/8: Phase 03 — Dashboards, Institution Profiles, Academic Structure & Activity Logs
-- Source: supabase/migrations/0002_phase03_dashboards_institutions.sql
-- =============================================================================

-- Phase 03: Nepal Education Ecosystem Dashboards, Institution Profiles, Academic Structure & Activity Logs.
-- Run this migration in your Supabase SQL Editor AFTER 0001_phase02_auth_rbac.sql.

-- Enumerated type classifying Nepalese educational institutions.
CREATE TYPE public.institution_type AS ENUM (
  'school',
  'higher_secondary',
  'college',
  'campus',
  'technical',
  'university'
);

-- Enumerated type for academic session lifecycle status.
CREATE TYPE public.session_status AS ENUM (
  'planned',
  'active',
  'completed'
);

-- Extend public.institutions with Phase 03 Nepal administrative and profile metadata.
ALTER TABLE public.institutions
  ADD COLUMN IF NOT EXISTS logo_url text CHECK (logo_url IS NULL OR logo_url ~ '^https://'),
  ADD COLUMN IF NOT EXISTS registration_number text,
  ADD COLUMN IF NOT EXISTS institution_type public.institution_type NOT NULL DEFAULT 'school',
  ADD COLUMN IF NOT EXISTS municipality text,
  ADD COLUMN IF NOT EXISTS ward text,
  ADD COLUMN IF NOT EXISTS website text CHECK (website IS NULL OR website ~ '^https://'),
  ADD COLUMN IF NOT EXISTS description text;

-- Stores per-institution operational and academic configuration settings.
CREATE TABLE public.institution_settings (
  institution_id uuid PRIMARY KEY REFERENCES public.institutions(id) ON DELETE CASCADE,
  calendar_system text NOT NULL DEFAULT 'bs' CHECK (calendar_system IN ('bs', 'ad')),
  default_language text NOT NULL DEFAULT 'ne' CHECK (default_language IN ('en', 'ne')),
  academic_year_start_month integer NOT NULL DEFAULT 1 CHECK (academic_year_start_month BETWEEN 1 AND 12),
  grading_scale text NOT NULL DEFAULT 'gpa_4' CHECK (grading_scale IN ('gpa_4', 'percentage', 'letter')),
  attendance_mode text NOT NULL DEFAULT 'daily' CHECK (attendance_mode IN ('daily', 'period')),
  timezone text NOT NULL DEFAULT 'Asia/Kathmandu',
  allow_self_registration boolean NOT NULL DEFAULT false,
  notification_email text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Stores academic years or semesters belonging to an institution.
CREATE TABLE public.academic_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  calendar_system text NOT NULL DEFAULT 'bs' CHECK (calendar_system IN ('bs', 'ad')),
  start_date date NOT NULL,
  end_date date NOT NULL,
  is_current boolean NOT NULL DEFAULT false,
  status public.session_status NOT NULL DEFAULT 'planned',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date > start_date),
  UNIQUE (institution_id, name)
);

-- Stores academic or administrative departments inside an institution.
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  code text NOT NULL CHECK (char_length(trim(code)) >= 1),
  head_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, code)
);

-- Stores classes, grades, and sections linked to sessions and departments.
CREATE TABLE public.academic_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) >= 1),
  grade_level text NOT NULL CHECK (char_length(trim(grade_level)) >= 1),
  section text NOT NULL DEFAULT 'A',
  class_teacher_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  capacity integer NOT NULL DEFAULT 40 CHECK (capacity BETWEEN 1 AND 500),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, session_id, name, section)
);

-- Append-only platform and institution activity records for authorized audit views.
CREATE TABLE public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid REFERENCES public.institutions(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action_type text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  summary text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes supporting paginated queries, aggregations, and RLS lookups.
CREATE INDEX idx_institutions_active ON public.institutions(is_active);
CREATE INDEX idx_institutions_province ON public.institutions(province);
CREATE INDEX idx_institutions_type ON public.institutions(institution_type);
CREATE INDEX idx_sessions_institution ON public.academic_sessions(institution_id);
CREATE INDEX idx_sessions_current ON public.academic_sessions(institution_id, is_current);
CREATE INDEX idx_departments_institution ON public.departments(institution_id);
CREATE INDEX idx_classes_institution ON public.academic_classes(institution_id);
CREATE INDEX idx_classes_session ON public.academic_classes(session_id);
CREATE INDEX idx_classes_department ON public.academic_classes(department_id);
CREATE INDEX idx_classes_teacher ON public.academic_classes(class_teacher_id);
CREATE INDEX idx_activity_institution_time ON public.activity_logs(institution_id, created_at DESC);
CREATE INDEX idx_activity_time ON public.activity_logs(created_at DESC);

-- Attach updated_at triggers to new mutable tables.
CREATE TRIGGER trg_institution_settings_updated_at
  BEFORE UPDATE ON public.institution_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_academic_sessions_updated_at
  BEFORE UPDATE ON public.academic_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_academic_classes_updated_at
  BEFORE UPDATE ON public.academic_classes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper function ensuring default institution settings exist when an institution is created.
CREATE OR REPLACE FUNCTION public.initialize_institution_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.institution_settings (institution_id, notification_email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (institution_id) DO NOTHING;

  INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
  VALUES (NEW.id, auth.uid(), 'institution.created', 'institution', NEW.id, 'Registered institution: ' || NEW.name);

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_institution_after_insert
  AFTER INSERT ON public.institutions
  FOR EACH ROW EXECUTE FUNCTION public.initialize_institution_settings();

-- Prevent institution administrators from toggling institution active status globally.
CREATE OR REPLACE FUNCTION public.protect_institution_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.is_active IS DISTINCT FROM OLD.is_active OR NEW.code IS DISTINCT FROM OLD.code)
     AND NOT public.current_user_is_super_admin() THEN
    RAISE EXCEPTION 'Only a super administrator may change institution code or active status.';
  END IF;

  INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
  VALUES (NEW.id, auth.uid(), 'institution.updated', 'institution', NEW.id, 'Updated institution profile: ' || NEW.name);

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_institution_before_update
  BEFORE UPDATE ON public.institutions
  FOR EACH ROW EXECUTE FUNCTION public.protect_institution_privileged_fields();

-- Record academic structure mutations into activity_logs automatically.
CREATE OR REPLACE FUNCTION public.log_academic_structure_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
  VALUES (
    NEW.institution_id,
    auth.uid(),
    TG_TABLE_NAME || '.' || lower(TG_OP),
    TG_TABLE_NAME,
    NEW.id,
    CASE TG_OP
      WHEN 'INSERT' THEN 'Created ' || TG_TABLE_NAME || ': ' || NEW.name
      ELSE 'Updated ' || TG_TABLE_NAME || ': ' || NEW.name
    END
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_log_sessions
  AFTER INSERT OR UPDATE ON public.academic_sessions
  FOR EACH ROW EXECUTE FUNCTION public.log_academic_structure_activity();

CREATE TRIGGER trg_log_departments
  AFTER INSERT OR UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.log_academic_structure_activity();

CREATE TRIGGER trg_log_classes
  AFTER INSERT OR UPDATE ON public.academic_classes
  FOR EACH ROW EXECUTE FUNCTION public.log_academic_structure_activity();

-- Ensure only one academic session per institution is flagged as current.
CREATE OR REPLACE FUNCTION public.ensure_single_current_session()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_current THEN
    UPDATE public.academic_sessions
    SET is_current = false
    WHERE institution_id = NEW.institution_id
      AND id <> NEW.id
      AND is_current = true;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_single_current_session
  BEFORE INSERT OR UPDATE ON public.academic_sessions
  FOR EACH ROW EXECUTE FUNCTION public.ensure_single_current_session();

-- Allow institution_admin to update their own assigned institution profile metadata.
CREATE POLICY "institutions_update_assigned_admin"
  ON public.institutions FOR UPDATE
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(id, ARRAY['institution_admin']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(id, ARRAY['institution_admin']::public.app_role[])
  );

-- Enable Row Level Security on all Phase 03 tables.
ALTER TABLE public.institution_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Policies for institution_settings.
CREATE POLICY "institution_settings_select_member"
  ON public.institution_settings FOR SELECT
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(institution_id)
  );

CREATE POLICY "institution_settings_manage_admin"
  ON public.institution_settings FOR ALL
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal']::public.app_role[])
  );

-- Policies for academic_sessions.
CREATE POLICY "sessions_select_member"
  ON public.academic_sessions FOR SELECT
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(institution_id)
  );

CREATE POLICY "sessions_manage_admin"
  ON public.academic_sessions FOR ALL
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  );

-- Policies for departments.
CREATE POLICY "departments_select_member"
  ON public.departments FOR SELECT
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(institution_id)
  );

CREATE POLICY "departments_manage_admin"
  ON public.departments FOR ALL
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  );

-- Policies for academic_classes.
CREATE POLICY "classes_select_member"
  ON public.academic_classes FOR SELECT
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(institution_id)
  );

CREATE POLICY "classes_manage_admin"
  ON public.academic_classes FOR ALL
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  );

-- Append-only read policies for activity_logs (no direct client UPDATE/DELETE permitted).
CREATE POLICY "activity_logs_select_authorized"
  ON public.activity_logs FOR SELECT
  TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR (
      institution_id IS NOT NULL
      AND public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'accountant', 'academic_staff']::public.app_role[])
    )
  );

CREATE POLICY "activity_logs_insert_authorized"
  ON public.activity_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    actor_user_id = auth.uid()
    AND (
      public.current_user_is_super_admin()
      OR (
        institution_id IS NOT NULL
        AND public.user_belongs_to_institution(institution_id)
      )
    )
  );

-- Seed permission for updating own institution profile separately from global create/delete.
INSERT INTO public.permissions (key, resource, action, description)
VALUES ('institutions:update_own', 'institutions', 'update_own', 'Edit profile and settings of assigned institution.')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.role_permissions (role_key, permission_key) VALUES
  ('super_admin', 'institutions:update_own'),
  ('institution_admin', 'institutions:update_own')
ON CONFLICT (role_key, permission_key) DO NOTHING;

-- Server-verified aggregated statistics for the Super Administrator dashboard.
CREATE OR REPLACE FUNCTION public.get_platform_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT public.current_user_is_super_admin() THEN
    RAISE EXCEPTION 'Forbidden: super administrator access required.';
  END IF;

  SELECT jsonb_build_object(
    'total_institutions', (SELECT count(*) FROM public.institutions),
    'active_institutions', (SELECT count(*) FROM public.institutions WHERE is_active = true),
    'inactive_institutions', (SELECT count(*) FROM public.institutions WHERE is_active = false),
    'total_users', (SELECT count(*) FROM public.profiles),
    'active_users', (SELECT count(*) FROM public.profiles WHERE account_status = 'active'),
    'pending_users', (SELECT count(*) FROM public.profiles WHERE account_status = 'pending'),
    'total_classes', (SELECT count(*) FROM public.academic_classes WHERE is_active = true),
    'total_departments', (SELECT count(*) FROM public.departments WHERE is_active = true),
    'by_province', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('label', province, 'count', cnt) ORDER BY cnt DESC)
      FROM (
        SELECT province, count(*) AS cnt
        FROM public.institutions
        GROUP BY province
      ) p
    ), '[]'::jsonb),
    'by_type', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('label', institution_type::text, 'count', cnt) ORDER BY cnt DESC)
      FROM (
        SELECT institution_type, count(*) AS cnt
        FROM public.institutions
        GROUP BY institution_type
      ) t
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

-- Server-verified aggregated statistics scoped strictly to an authorized institution.
CREATE OR REPLACE FUNCTION public.get_institution_dashboard_stats(target_institution_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT public.current_user_is_super_admin()
     AND NOT public.user_belongs_to_institution(target_institution_id) THEN
    RAISE EXCEPTION 'Forbidden: institution access denied.';
  END IF;

  SELECT jsonb_build_object(
    'institution_id', target_institution_id,
    'total_students', (
      SELECT count(*) FROM public.institution_memberships
      WHERE institution_id = target_institution_id AND role_key = 'student' AND status = 'active'
    ),
    'total_teachers', (
      SELECT count(*) FROM public.institution_memberships
      WHERE institution_id = target_institution_id AND role_key = 'teacher' AND status = 'active'
    ),
    'total_staff', (
      SELECT count(*) FROM public.institution_memberships
      WHERE institution_id = target_institution_id
        AND role_key IN ('institution_admin', 'principal', 'academic_staff', 'accountant')
        AND status = 'active'
    ),
    'total_parents', (
      SELECT count(*) FROM public.institution_memberships
      WHERE institution_id = target_institution_id AND role_key = 'parent' AND status = 'active'
    ),
    'total_classes', (
      SELECT count(*) FROM public.academic_classes
      WHERE institution_id = target_institution_id AND is_active = true
    ),
    'total_departments', (
      SELECT count(*) FROM public.departments
      WHERE institution_id = target_institution_id AND is_active = true
    ),
    'active_sessions', (
      SELECT count(*) FROM public.academic_sessions
      WHERE institution_id = target_institution_id AND status = 'active'
    ),
    'pending_members', (
      SELECT count(*) FROM public.institution_memberships
      WHERE institution_id = target_institution_id AND status = 'invited'
    ),
    'current_session_name', (
      SELECT name FROM public.academic_sessions
      WHERE institution_id = target_institution_id AND is_current = true
      LIMIT 1
    ),
    'role_breakdown', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('label', role_key::text, 'count', cnt) ORDER BY cnt DESC)
      FROM (
        SELECT role_key, count(*) AS cnt
        FROM public.institution_memberships
        WHERE institution_id = target_institution_id AND status = 'active'
        GROUP BY role_key
      ) r
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

-- =============================================================================
-- SECTION 3/8: Phase 04 — Academic Management (Sections, Subjects, Admissions, Attendance & Timetables)
-- Source: supabase/migrations/0003_phase04_academic_management.sql
-- =============================================================================

-- Phase 04: Nepal Education Ecosystem Academic Management System.
-- Run this migration in your Supabase SQL Editor AFTER 0001_phase02_auth_rbac.sql and 0002_phase03_dashboards_institutions.sql.

-- Enumerated types for configurable educational levels and academic lifecycles.
CREATE TYPE public.education_level AS ENUM (
  'early_childhood',
  'basic',
  'secondary',
  'higher_secondary',
  'college_university'
);

CREATE TYPE public.subject_type AS ENUM (
  'compulsory',
  'optional'
);

CREATE TYPE public.admission_status AS ENUM (
  'submitted',
  'under_review',
  'accepted',
  'rejected',
  'enrolled'
);

CREATE TYPE public.enrollment_status AS ENUM (
  'active',
  'promoted',
  'transferred',
  'withdrawn'
);

CREATE TYPE public.attendance_status AS ENUM (
  'present',
  'absent',
  'late',
  'excused'
);

-- Extend academic_classes with configurable education level and room metadata.
ALTER TABLE public.academic_classes
  ADD COLUMN IF NOT EXISTS education_level public.education_level NOT NULL DEFAULT 'basic',
  ADD COLUMN IF NOT EXISTS room_number text;

-- Stores sections belonging to a class with individual room, capacity, and class teacher.
CREATE TABLE public.class_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.academic_classes(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 1),
  room_number text,
  capacity integer NOT NULL DEFAULT 40 CHECK (capacity BETWEEN 1 AND 500),
  class_teacher_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, name)
);

-- Stores institution-specific subjects with codes, credit hours, and compulsory/optional flag.
CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  code text NOT NULL CHECK (char_length(trim(code)) >= 1),
  education_level public.education_level NOT NULL DEFAULT 'basic',
  credit_hours numeric(4,1) NOT NULL DEFAULT 4.0 CHECK (credit_hours > 0 AND credit_hours <= 20),
  subject_type public.subject_type NOT NULL DEFAULT 'compulsory',
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, code)
);

-- Maps subjects and assigned teachers to classes and optional sections.
CREATE TABLE public.class_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.academic_classes(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.class_sections(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  teacher_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  weekly_periods integer NOT NULL DEFAULT 5 CHECK (weekly_periods BETWEEN 1 AND 25),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_class_subjects_unique_section
  ON public.class_subjects (class_id, section_id, subject_id)
  WHERE section_id IS NOT NULL;

CREATE UNIQUE INDEX idx_class_subjects_unique_class
  ON public.class_subjects (class_id, subject_id)
  WHERE section_id IS NULL;

-- Tracks admission applications before formal enrollment.
CREATE TABLE public.admission_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  applicant_name text NOT NULL CHECK (char_length(trim(applicant_name)) >= 2),
  date_of_birth date,
  gender text CHECK (gender IS NULL OR gender IN ('female', 'male', 'other', 'prefer_not_to_say')),
  guardian_name text NOT NULL CHECK (char_length(trim(guardian_name)) >= 2),
  guardian_phone text NOT NULL,
  guardian_email text,
  target_class_id uuid REFERENCES public.academic_classes(id) ON DELETE SET NULL,
  previous_school text,
  address text,
  status public.admission_status NOT NULL DEFAULT 'submitted',
  student_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Stores student enrollments preventing duplicate active enrollment per session.
CREATE TABLE public.student_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.academic_classes(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.class_sections(id) ON DELETE SET NULL,
  student_id_number text NOT NULL CHECK (char_length(trim(student_id_number)) >= 2),
  roll_number integer CHECK (roll_number IS NULL OR roll_number > 0),
  enrollment_date date NOT NULL DEFAULT CURRENT_DATE,
  status public.enrollment_status NOT NULL DEFAULT 'active',
  promoted_from_id uuid REFERENCES public.student_enrollments(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, student_id_number)
);

-- Prevent duplicate active enrollments for the same student within the same institution & session.
CREATE UNIQUE INDEX idx_enrollments_unique_active_session
  ON public.student_enrollments (institution_id, session_id, student_user_id)
  WHERE status = 'active' AND session_id IS NOT NULL;

CREATE UNIQUE INDEX idx_enrollments_unique_active_no_session
  ON public.student_enrollments (institution_id, class_id, student_user_id)
  WHERE status = 'active' AND session_id IS NULL;

-- Stores daily and subject-wise attendance records with duplicate prevention.
CREATE TABLE public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  class_id uuid NOT NULL REFERENCES public.academic_classes(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.class_sections(id) ON DELETE SET NULL,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  enrollment_id uuid REFERENCES public.student_enrollments(id) ON DELETE SET NULL,
  attendance_date date NOT NULL,
  bs_date_label text,
  status public.attendance_status NOT NULL,
  marked_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Prevent duplicate daily attendance per student/class/date.
CREATE UNIQUE INDEX idx_attendance_unique_daily
  ON public.attendance_records (class_id, student_user_id, attendance_date)
  WHERE subject_id IS NULL;

-- Prevent duplicate subject-wise attendance per student/class/subject/date.
CREATE UNIQUE INDEX idx_attendance_unique_subject
  ON public.attendance_records (class_id, subject_id, student_user_id, attendance_date)
  WHERE subject_id IS NOT NULL;

-- Stores configurable period and break definitions per institution.
CREATE TABLE public.timetable_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 1),
  period_number integer NOT NULL CHECK (period_number BETWEEN 1 AND 20),
  start_time time NOT NULL,
  end_time time NOT NULL,
  is_break boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time > start_time),
  UNIQUE (institution_id, period_number)
);

-- Stores weekly timetable assignments (day_of_week: 0=Sunday .. 6=Saturday for Nepal week).
CREATE TABLE public.timetable_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  class_id uuid NOT NULL REFERENCES public.academic_classes(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.class_sections(id) ON DELETE CASCADE,
  day_of_week integer NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  period_id uuid NOT NULL REFERENCES public.timetable_periods(id) ON DELETE CASCADE,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  teacher_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  room_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_timetable_unique_slot_section
  ON public.timetable_entries (class_id, section_id, day_of_week, period_id)
  WHERE section_id IS NOT NULL;

CREATE UNIQUE INDEX idx_timetable_unique_slot_class
  ON public.timetable_entries (class_id, day_of_week, period_id)
  WHERE section_id IS NULL;

-- Performance indexes for academic filters, reports, and RLS policy lookups.
CREATE INDEX idx_sections_institution ON public.class_sections(institution_id);
CREATE INDEX idx_sections_class ON public.class_sections(class_id);
CREATE INDEX idx_subjects_institution ON public.subjects(institution_id);
CREATE INDEX idx_class_subjects_teacher ON public.class_subjects(teacher_user_id);
CREATE INDEX idx_class_subjects_institution ON public.class_subjects(institution_id);
CREATE INDEX idx_admissions_institution ON public.admission_applications(institution_id, status);
CREATE INDEX idx_enrollments_institution ON public.student_enrollments(institution_id, status);
CREATE INDEX idx_enrollments_student ON public.student_enrollments(student_user_id);
CREATE INDEX idx_enrollments_class ON public.student_enrollments(class_id, section_id);
CREATE INDEX idx_attendance_institution_date ON public.attendance_records(institution_id, attendance_date DESC);
CREATE INDEX idx_attendance_class_date ON public.attendance_records(class_id, attendance_date DESC);
CREATE INDEX idx_attendance_student_date ON public.attendance_records(student_user_id, attendance_date DESC);
CREATE INDEX idx_timetable_institution_day ON public.timetable_entries(institution_id, day_of_week);
CREATE INDEX idx_timetable_teacher_day ON public.timetable_entries(teacher_user_id, day_of_week);

-- Attach updated_at triggers.
CREATE TRIGGER trg_class_sections_updated_at BEFORE UPDATE ON public.class_sections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_subjects_updated_at BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_class_subjects_updated_at BEFORE UPDATE ON public.class_subjects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_admissions_updated_at BEFORE UPDATE ON public.admission_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_enrollments_updated_at BEFORE UPDATE ON public.student_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_attendance_updated_at BEFORE UPDATE ON public.attendance_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_periods_updated_at BEFORE UPDATE ON public.timetable_periods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_timetable_updated_at BEFORE UPDATE ON public.timetable_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger preventing teacher or room double-booking on the same day and period.
CREATE OR REPLACE FUNCTION public.prevent_timetable_conflict()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.teacher_user_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.timetable_entries te
    WHERE te.institution_id = NEW.institution_id
      AND te.day_of_week = NEW.day_of_week
      AND te.period_id = NEW.period_id
      AND te.teacher_user_id = NEW.teacher_user_id
      AND te.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
  ) THEN
    RAISE EXCEPTION 'Scheduling conflict: teacher is already assigned during this period.';
  END IF;

  IF NULLIF(trim(NEW.room_number), '') IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.timetable_entries te
    WHERE te.institution_id = NEW.institution_id
      AND te.day_of_week = NEW.day_of_week
      AND te.period_id = NEW.period_id
      AND lower(trim(te.room_number)) = lower(trim(NEW.room_number))
      AND te.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
  ) THEN
    RAISE EXCEPTION 'Scheduling conflict: room is already booked during this period.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_timetable_conflict
  BEFORE INSERT OR UPDATE ON public.timetable_entries
  FOR EACH ROW EXECUTE FUNCTION public.prevent_timetable_conflict();

-- Security helper checking whether the caller teaches a given class or subject.
CREATE OR REPLACE FUNCTION public.teacher_assigned_to_class_or_subject(
  target_institution_id uuid,
  target_class_id uuid,
  target_subject_id uuid DEFAULT NULL
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.academic_classes c
    WHERE c.id = target_class_id
      AND c.institution_id = target_institution_id
      AND c.class_teacher_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1
    FROM public.class_sections s
    WHERE s.class_id = target_class_id
      AND s.institution_id = target_institution_id
      AND s.class_teacher_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1
    FROM public.class_subjects cs
    WHERE cs.institution_id = target_institution_id
      AND cs.class_id = target_class_id
      AND cs.teacher_user_id = auth.uid()
      AND (target_subject_id IS NULL OR cs.subject_id = target_subject_id)
  );
$$;

-- Enable Row Level Security on every Phase 04 table.
ALTER TABLE public.class_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_entries ENABLE ROW LEVEL SECURITY;

-- Class sections policies.
CREATE POLICY "sections_select_member"
  ON public.class_sections FOR SELECT TO authenticated
  USING (public.current_user_is_super_admin() OR public.user_belongs_to_institution(institution_id));

CREATE POLICY "sections_manage_staff"
  ON public.class_sections FOR ALL TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  );

-- Subjects policies.
CREATE POLICY "subjects_select_member"
  ON public.subjects FOR SELECT TO authenticated
  USING (public.current_user_is_super_admin() OR public.user_belongs_to_institution(institution_id));

CREATE POLICY "subjects_manage_staff"
  ON public.subjects FOR ALL TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  );

-- Class subjects policies.
CREATE POLICY "class_subjects_select_member"
  ON public.class_subjects FOR SELECT TO authenticated
  USING (public.current_user_is_super_admin() OR public.user_belongs_to_institution(institution_id));

CREATE POLICY "class_subjects_manage_staff"
  ON public.class_subjects FOR ALL TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  );

-- Admissions policies (strictly authorized staff only).
CREATE POLICY "admissions_manage_staff"
  ON public.admission_applications FOR ALL TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  );

-- Student enrollments policies.
CREATE POLICY "enrollments_select_scoped"
  ON public.student_enrollments FOR SELECT TO authenticated
  USING (
    student_user_id = auth.uid()
    OR public.current_user_is_super_admin()
    OR public.parent_linked_to_student(student_user_id)
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff', 'teacher', 'accountant']::public.app_role[])
  );

CREATE POLICY "enrollments_manage_staff"
  ON public.student_enrollments FOR ALL TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  );

-- Attendance policies enforcing teacher class/subject assignment and student/parent read scope.
CREATE POLICY "attendance_select_scoped"
  ON public.attendance_records FOR SELECT TO authenticated
  USING (
    student_user_id = auth.uid()
    OR public.current_user_is_super_admin()
    OR public.parent_linked_to_student(student_user_id)
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
    OR public.teacher_assigned_to_class_or_subject(institution_id, class_id, subject_id)
  );

CREATE POLICY "attendance_insert_authorized"
  ON public.attendance_records FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
    OR public.teacher_assigned_to_class_or_subject(institution_id, class_id, subject_id)
  );

CREATE POLICY "attendance_update_authorized"
  ON public.attendance_records FOR UPDATE TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
    OR public.teacher_assigned_to_class_or_subject(institution_id, class_id, subject_id)
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
    OR public.teacher_assigned_to_class_or_subject(institution_id, class_id, subject_id)
  );

-- Timetable periods and entries policies.
CREATE POLICY "periods_select_member"
  ON public.timetable_periods FOR SELECT TO authenticated
  USING (public.current_user_is_super_admin() OR public.user_belongs_to_institution(institution_id));

CREATE POLICY "periods_manage_staff"
  ON public.timetable_periods FOR ALL TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  );

CREATE POLICY "timetable_select_member"
  ON public.timetable_entries FOR SELECT TO authenticated
  USING (public.current_user_is_super_admin() OR public.user_belongs_to_institution(institution_id));

CREATE POLICY "timetable_manage_staff"
  ON public.timetable_entries FOR ALL TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  )
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
  );

-- Atomic transaction RPC: promote a student enrollment to a new class/session.
CREATE OR REPLACE FUNCTION public.promote_student_enrollment(
  p_enrollment_id uuid,
  p_target_session_id uuid,
  p_target_class_id uuid,
  p_target_section_id uuid DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old public.student_enrollments%ROWTYPE;
  v_new_id uuid;
BEGIN
  SELECT * INTO v_old FROM public.student_enrollments WHERE id = p_enrollment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Enrollment record not found.';
  END IF;

  IF NOT public.current_user_is_super_admin()
     AND NOT public.user_has_institution_role(v_old.institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[]) THEN
    RAISE EXCEPTION 'Forbidden: insufficient permission to promote student.';
  END IF;

  IF v_old.status <> 'active' THEN
    RAISE EXCEPTION 'Only active enrollments can be promoted.';
  END IF;

  UPDATE public.student_enrollments
  SET status = 'promoted', notes = COALESCE(p_notes, notes)
  WHERE id = p_enrollment_id;

  INSERT INTO public.student_enrollments (
    institution_id, session_id, student_user_id, class_id, section_id,
    student_id_number, status, promoted_from_id, notes
  )
  VALUES (
    v_old.institution_id, p_target_session_id, v_old.student_user_id, p_target_class_id, p_target_section_id,
    v_old.student_id_number, 'active', v_old.id, p_notes
  )
  RETURNING id INTO v_new_id;

  INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
  VALUES (v_old.institution_id, auth.uid(), 'enrollment.promoted', 'student_enrollments', v_new_id, 'Promoted student ' || v_old.student_id_number);

  RETURN v_new_id;
END;
$$;

-- Atomic transaction RPC: transfer student enrollment to another section inside the same class.
CREATE OR REPLACE FUNCTION public.transfer_student_section(
  p_enrollment_id uuid,
  p_new_section_id uuid,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old public.student_enrollments%ROWTYPE;
BEGIN
  SELECT * INTO v_old FROM public.student_enrollments WHERE id = p_enrollment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Enrollment record not found.';
  END IF;

  IF NOT public.current_user_is_super_admin()
     AND NOT public.user_has_institution_role(v_old.institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[]) THEN
    RAISE EXCEPTION 'Forbidden: insufficient permission to transfer student.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.class_sections s
    WHERE s.id = p_new_section_id AND s.class_id = v_old.class_id AND s.institution_id = v_old.institution_id
  ) THEN
    RAISE EXCEPTION 'Target section does not belong to the same class and institution.';
  END IF;

  UPDATE public.student_enrollments
  SET section_id = p_new_section_id, notes = COALESCE(p_notes, notes)
  WHERE id = p_enrollment_id;

  INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
  VALUES (v_old.institution_id, auth.uid(), 'enrollment.transferred', 'student_enrollments', p_enrollment_id, 'Transferred section for student ' || v_old.student_id_number);
END;
$$;

-- Server-verified attendance summary aggregation RPC.
CREATE OR REPLACE FUNCTION public.get_attendance_summary(
  p_institution_id uuid,
  p_class_id uuid DEFAULT NULL,
  p_student_id uuid DEFAULT NULL,
  p_from_date date DEFAULT NULL,
  p_to_date date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total integer;
  v_present integer;
  v_absent integer;
  v_late integer;
  v_excused integer;
BEGIN
  IF NOT public.current_user_is_super_admin()
     AND NOT public.user_belongs_to_institution(p_institution_id) THEN
    RAISE EXCEPTION 'Forbidden: institution access denied.';
  END IF;

  SELECT
    count(*),
    count(*) FILTER (WHERE status = 'present'),
    count(*) FILTER (WHERE status = 'absent'),
    count(*) FILTER (WHERE status = 'late'),
    count(*) FILTER (WHERE status = 'excused')
  INTO v_total, v_present, v_absent, v_late, v_excused
  FROM public.attendance_records ar
  WHERE ar.institution_id = p_institution_id
    AND (p_class_id IS NULL OR ar.class_id = p_class_id)
    AND (p_student_id IS NULL OR ar.student_user_id = p_student_id)
    AND (p_from_date IS NULL OR ar.attendance_date >= p_from_date)
    AND (p_to_date IS NULL OR ar.attendance_date <= p_to_date)
    AND (
      public.current_user_is_super_admin()
      OR public.user_has_institution_role(p_institution_id, ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[])
      OR ar.student_user_id = auth.uid()
      OR public.parent_linked_to_student(ar.student_user_id)
      OR public.teacher_assigned_to_class_or_subject(p_institution_id, ar.class_id, ar.subject_id)
    );

  RETURN jsonb_build_object(
    'total', v_total,
    'present', v_present,
    'absent', v_absent,
    'late', v_late,
    'excused', v_excused,
    'rate_percent', CASE WHEN v_total = 0 THEN 0 ELSE round(((v_present + v_late)::numeric / v_total::numeric) * 100, 1) END
  );
END;
$$;

-- =============================================================================
-- SECTION 4/8: Phase 05 — Learning Management System (LMS) & Private Storage Buckets
-- Source: supabase/migrations/0004_phase05_lms.sql
-- =============================================================================

-- Phase 05: Nepal Education Ecosystem Learning Management System (LMS).
-- Run this migration in your Supabase SQL Editor AFTER 0001, 0002, and 0003 migrations.

-- Enumerated types for LMS course lifecycle, lesson content types, resources, and submissions.
CREATE TYPE public.course_status AS ENUM (
  'draft',
  'published',
  'archived'
);

CREATE TYPE public.lesson_content_type AS ENUM (
  'video',
  'text',
  'pdf',
  'image',
  'presentation',
  'resource',
  'embed'
);

CREATE TYPE public.lms_resource_type AS ENUM (
  'pdf',
  'image',
  'presentation',
  'document',
  'external_link',
  'video_embed'
);

CREATE TYPE public.submission_status AS ENUM (
  'draft',
  'submitted',
  'late',
  'returned',
  'graded'
);

-- Core LMS courses linked to institution, class, optional subject, and instructor.
CREATE TABLE public.lms_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.academic_classes(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.class_sections(id) ON DELETE SET NULL,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  instructor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  code text NOT NULL CHECK (char_length(trim(code)) >= 2),
  description text,
  thumbnail_url text,
  status public.course_status NOT NULL DEFAULT 'draft',
  available_from date,
  available_until date,
  discussions_enabled boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (available_until IS NULL OR available_from IS NULL OR available_until >= available_from),
  UNIQUE (institution_id, code)
);

-- Optional explicit course enrollments (supplementing active class student_enrollments).
CREATE TABLE public.lms_course_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  last_lesson_id uuid,
  UNIQUE (course_id, student_user_id)
);

-- Top-level modules organizing a course.
CREATE TABLE public.lms_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  description text,
  sort_order integer NOT NULL DEFAULT 1 CHECK (sort_order >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Chapters subdividing a module.
CREATE TABLE public.lms_chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES public.lms_modules(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  sort_order integer NOT NULL DEFAULT 1 CHECK (sort_order >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Individual lessons inside a chapter supporting text, video, PDF, image, presentation, and embeds.
CREATE TABLE public.lms_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES public.lms_modules(id) ON DELETE CASCADE,
  chapter_id uuid NOT NULL REFERENCES public.lms_chapters(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  content_type public.lesson_content_type NOT NULL DEFAULT 'text',
  body_text text,
  video_url text,
  transcript text,
  duration_minutes integer CHECK (duration_minutes IS NULL OR duration_minutes BETWEEN 1 AND 600),
  sort_order integer NOT NULL DEFAULT 1 CHECK (sort_order >= 1),
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Downloadable or external learning materials attached to a course or lesson.
CREATE TABLE public.lms_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
  lesson_id uuid REFERENCES public.lms_lessons(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  resource_type public.lms_resource_type NOT NULL,
  storage_path text,
  file_name text,
  file_size_bytes bigint CHECK (file_size_bytes IS NULL OR (file_size_bytes > 0 AND file_size_bytes <= 26214400)),
  mime_type text,
  external_url text,
  alt_text text,
  allow_download boolean NOT NULL DEFAULT true,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Per-student lesson completion and resume tracking.
CREATE TABLE public.lms_lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.lms_lessons(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  last_accessed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lesson_id, student_user_id)
);

-- Course assignments with optional reference storage attachment, deadline, and marks.
CREATE TABLE public.lms_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
  lesson_id uuid REFERENCES public.lms_lessons(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  description text,
  reference_storage_path text,
  reference_file_name text,
  due_at timestamptz,
  max_marks numeric(6,2) NOT NULL DEFAULT 100.00 CHECK (max_marks > 0 AND max_marks <= 1000),
  allow_resubmission boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Student assignment submissions, private attachment path, teacher feedback, and grades.
CREATE TABLE public.lms_assignment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
  assignment_id uuid NOT NULL REFERENCES public.lms_assignments(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answer_text text,
  storage_path text,
  file_name text,
  file_size_bytes bigint CHECK (file_size_bytes IS NULL OR (file_size_bytes > 0 AND file_size_bytes <= 10485760)),
  mime_type text,
  attempt_number integer NOT NULL DEFAULT 1 CHECK (attempt_number >= 1),
  status public.submission_status NOT NULL DEFAULT 'submitted',
  submitted_at timestamptz NOT NULL DEFAULT now(),
  score numeric(6,2) CHECK (score IS NULL OR score >= 0),
  feedback text,
  graded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  graded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, student_user_id)
);

-- Course-level discussion posts gated by institution/course discussions_enabled flag.
CREATE TABLE public.lms_discussions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.lms_discussions(id) ON DELETE CASCADE,
  author_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text,
  body text NOT NULL CHECK (char_length(trim(body)) >= 2),
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Performance indexes for course browsing, pagination, progress, and RLS lookups.
CREATE INDEX idx_lms_courses_institution_status ON public.lms_courses(institution_id, status);
CREATE INDEX idx_lms_courses_class ON public.lms_courses(class_id, section_id);
CREATE INDEX idx_lms_courses_instructor ON public.lms_courses(instructor_id);
CREATE INDEX idx_lms_modules_course ON public.lms_modules(course_id, sort_order);
CREATE INDEX idx_lms_chapters_module ON public.lms_chapters(module_id, sort_order);
CREATE INDEX idx_lms_lessons_chapter ON public.lms_lessons(chapter_id, sort_order);
CREATE INDEX idx_lms_lessons_course ON public.lms_lessons(course_id);
CREATE INDEX idx_lms_resources_lesson ON public.lms_resources(lesson_id);
CREATE INDEX idx_lms_resources_course ON public.lms_resources(course_id);
CREATE INDEX idx_lms_progress_student_course ON public.lms_lesson_progress(student_user_id, course_id);
CREATE INDEX idx_lms_assignments_course_due ON public.lms_assignments(course_id, due_at);
CREATE INDEX idx_lms_submissions_assignment ON public.lms_assignment_submissions(assignment_id, submitted_at DESC);
CREATE INDEX idx_lms_submissions_student ON public.lms_assignment_submissions(student_user_id);
CREATE INDEX idx_lms_discussions_course ON public.lms_discussions(course_id, created_at DESC);

-- Attach updated_at triggers reusing public.set_updated_at() from Phase 02.
CREATE TRIGGER trg_lms_courses_updated_at BEFORE UPDATE ON public.lms_courses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_lms_modules_updated_at BEFORE UPDATE ON public.lms_modules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_lms_chapters_updated_at BEFORE UPDATE ON public.lms_chapters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_lms_lessons_updated_at BEFORE UPDATE ON public.lms_lessons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_lms_assignments_updated_at BEFORE UPDATE ON public.lms_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_lms_submissions_updated_at BEFORE UPDATE ON public.lms_assignment_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_lms_discussions_updated_at BEFORE UPDATE ON public.lms_discussions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper verifying whether the caller can manage a given LMS course.
CREATE OR REPLACE FUNCTION public.can_manage_lms_course(target_course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.lms_courses c
    WHERE c.id = target_course_id
      AND (
        public.current_user_is_super_admin()
        OR public.user_has_institution_role(
          c.institution_id,
          ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[]
        )
        OR c.instructor_id = auth.uid()
      )
  );
$$;

-- Helper verifying whether the caller is an authorized learner (or parent of learner) for a course.
CREATE OR REPLACE FUNCTION public.can_access_lms_course(target_course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.lms_courses c
    WHERE c.id = target_course_id
      AND (
        public.can_manage_lms_course(c.id)
        OR (
          c.status = 'published'
          AND (c.available_from IS NULL OR c.available_from <= CURRENT_DATE)
          AND (c.available_until IS NULL OR c.available_until >= CURRENT_DATE)
          AND (
            EXISTS (
              SELECT 1 FROM public.lms_course_enrollments ce
              WHERE ce.course_id = c.id AND ce.student_user_id = auth.uid()
            )
            OR EXISTS (
              SELECT 1 FROM public.student_enrollments se
              WHERE se.institution_id = c.institution_id
                AND se.class_id = c.class_id
                AND (c.section_id IS NULL OR se.section_id = c.section_id)
                AND se.student_user_id = auth.uid()
                AND se.status = 'active'
            )
            OR EXISTS (
              SELECT 1 FROM public.student_enrollments se
              WHERE se.institution_id = c.institution_id
                AND se.class_id = c.class_id
                AND (c.section_id IS NULL OR se.section_id = c.section_id)
                AND se.status = 'active'
                AND public.parent_linked_to_student(se.student_user_id)
            )
          )
        )
      )
  );
$$;

-- Trigger preventing students from modifying grades, feedback, or grading metadata.
CREATE OR REPLACE FUNCTION public.protect_submission_grading()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT public.can_manage_lms_course(NEW.course_id) THEN
      NEW.score := NULL;
      NEW.feedback := NULL;
      NEW.graded_by := NULL;
      NEW.graded_at := NULL;
      IF NEW.status = 'graded' OR NEW.status = 'returned' THEN
        NEW.status := 'submitted';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF NOT public.can_manage_lms_course(NEW.course_id) THEN
    IF NEW.score IS DISTINCT FROM OLD.score
       OR NEW.feedback IS DISTINCT FROM OLD.feedback
       OR NEW.graded_by IS DISTINCT FROM OLD.graded_by
       OR NEW.graded_at IS DISTINCT FROM OLD.graded_at
       OR (OLD.status = 'graded' AND NEW.status <> OLD.status) THEN
      RAISE EXCEPTION 'Forbidden: students cannot modify grades or teacher feedback.';
    END IF;
  END IF;

  -- Verify grade does not exceed assignment max_marks.
  IF NEW.score IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.lms_assignments a
    WHERE a.id = NEW.assignment_id AND NEW.score > a.max_marks
  ) THEN
    RAISE EXCEPTION 'Score cannot exceed assignment maximum marks.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_submission_grading
  BEFORE INSERT OR UPDATE ON public.lms_assignment_submissions
  FOR EACH ROW EXECUTE FUNCTION public.protect_submission_grading();

-- Enable Row Level Security across every LMS table.
ALTER TABLE public.lms_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_course_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_discussions ENABLE ROW LEVEL SECURITY;

-- Courses policies.
CREATE POLICY "lms_courses_select"
  ON public.lms_courses FOR SELECT TO authenticated
  USING (public.can_access_lms_course(id));

CREATE POLICY "lms_courses_insert"
  ON public.lms_courses FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(
      institution_id,
      ARRAY['institution_admin', 'principal', 'academic_staff', 'teacher']::public.app_role[]
    )
  );

CREATE POLICY "lms_courses_update"
  ON public.lms_courses FOR UPDATE TO authenticated
  USING (public.can_manage_lms_course(id))
  WITH CHECK (public.can_manage_lms_course(id));

CREATE POLICY "lms_courses_delete"
  ON public.lms_courses FOR DELETE TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_has_institution_role(
      institution_id,
      ARRAY['institution_admin', 'principal']::public.app_role[]
    )
  );

-- Course enrollments policies.
CREATE POLICY "lms_enrollments_select"
  ON public.lms_course_enrollments FOR SELECT TO authenticated
  USING (student_user_id = auth.uid() OR public.can_manage_lms_course(course_id));

CREATE POLICY "lms_enrollments_manage"
  ON public.lms_course_enrollments FOR ALL TO authenticated
  USING (public.can_manage_lms_course(course_id))
  WITH CHECK (public.can_manage_lms_course(course_id));

-- Modules, chapters, lessons, and resources policies.
CREATE POLICY "lms_modules_select"
  ON public.lms_modules FOR SELECT TO authenticated
  USING (public.can_access_lms_course(course_id));

CREATE POLICY "lms_modules_manage"
  ON public.lms_modules FOR ALL TO authenticated
  USING (public.can_manage_lms_course(course_id))
  WITH CHECK (public.can_manage_lms_course(course_id));

CREATE POLICY "lms_chapters_select"
  ON public.lms_chapters FOR SELECT TO authenticated
  USING (public.can_access_lms_course(course_id));

CREATE POLICY "lms_chapters_manage"
  ON public.lms_chapters FOR ALL TO authenticated
  USING (public.can_manage_lms_course(course_id))
  WITH CHECK (public.can_manage_lms_course(course_id));

CREATE POLICY "lms_lessons_select"
  ON public.lms_lessons FOR SELECT TO authenticated
  USING (
    public.can_manage_lms_course(course_id)
    OR (is_published AND public.can_access_lms_course(course_id))
  );

CREATE POLICY "lms_lessons_manage"
  ON public.lms_lessons FOR ALL TO authenticated
  USING (public.can_manage_lms_course(course_id))
  WITH CHECK (public.can_manage_lms_course(course_id));

CREATE POLICY "lms_resources_select"
  ON public.lms_resources FOR SELECT TO authenticated
  USING (public.can_access_lms_course(course_id));

CREATE POLICY "lms_resources_manage"
  ON public.lms_resources FOR ALL TO authenticated
  USING (public.can_manage_lms_course(course_id))
  WITH CHECK (public.can_manage_lms_course(course_id));

-- Lesson progress policies scoped strictly to the learner and course managers/parents.
CREATE POLICY "lms_progress_select"
  ON public.lms_lesson_progress FOR SELECT TO authenticated
  USING (
    student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
    OR public.can_manage_lms_course(course_id)
  );

CREATE POLICY "lms_progress_insert_self"
  ON public.lms_lesson_progress FOR INSERT TO authenticated
  WITH CHECK (
    student_user_id = auth.uid()
    AND public.can_access_lms_course(course_id)
  );

CREATE POLICY "lms_progress_update_self"
  ON public.lms_lesson_progress FOR UPDATE TO authenticated
  USING (student_user_id = auth.uid())
  WITH CHECK (student_user_id = auth.uid() AND public.can_access_lms_course(course_id));

-- Assignments policies.
CREATE POLICY "lms_assignments_select"
  ON public.lms_assignments FOR SELECT TO authenticated
  USING (
    public.can_manage_lms_course(course_id)
    OR (is_published AND public.can_access_lms_course(course_id))
  );

CREATE POLICY "lms_assignments_manage"
  ON public.lms_assignments FOR ALL TO authenticated
  USING (public.can_manage_lms_course(course_id))
  WITH CHECK (public.can_manage_lms_course(course_id));

-- Assignment submissions policies enforcing ownership and resubmission rules.
CREATE POLICY "lms_submissions_select"
  ON public.lms_assignment_submissions FOR SELECT TO authenticated
  USING (
    student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
    OR public.can_manage_lms_course(course_id)
  );

CREATE POLICY "lms_submissions_insert_student"
  ON public.lms_assignment_submissions FOR INSERT TO authenticated
  WITH CHECK (
    student_user_id = auth.uid()
    AND public.can_access_lms_course(course_id)
  );

CREATE POLICY "lms_submissions_update"
  ON public.lms_assignment_submissions FOR UPDATE TO authenticated
  USING (
    public.can_manage_lms_course(course_id)
    OR (
      student_user_id = auth.uid()
      AND (
        status IN ('draft', 'returned')
        OR EXISTS (
          SELECT 1 FROM public.lms_assignments a
          WHERE a.id = assignment_id AND a.allow_resubmission = true
        )
      )
    )
  )
  WITH CHECK (
    public.can_manage_lms_course(course_id)
    OR student_user_id = auth.uid()
  );

-- Discussions policies respecting the course discussions_enabled flag.
CREATE POLICY "lms_discussions_select"
  ON public.lms_discussions FOR SELECT TO authenticated
  USING (
    public.can_access_lms_course(course_id)
    AND EXISTS (
      SELECT 1 FROM public.lms_courses c
      WHERE c.id = course_id AND c.discussions_enabled = true
    )
  );

CREATE POLICY "lms_discussions_insert"
  ON public.lms_discussions FOR INSERT TO authenticated
  WITH CHECK (
    author_user_id = auth.uid()
    AND public.can_access_lms_course(course_id)
    AND EXISTS (
      SELECT 1 FROM public.lms_courses c
      WHERE c.id = course_id AND c.discussions_enabled = true
    )
  );

CREATE POLICY "lms_discussions_delete"
  ON public.lms_discussions FOR DELETE TO authenticated
  USING (author_user_id = auth.uid() OR public.can_manage_lms_course(course_id));

-- Server-verified course progress calculation RPC.
CREATE OR REPLACE FUNCTION public.get_lms_course_progress(
  p_course_id uuid,
  p_student_id uuid DEFAULT auth.uid()
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_lessons integer;
  v_completed_lessons integer;
  v_total_assignments integer;
  v_submitted_assignments integer;
  v_last_lesson_id uuid;
BEGIN
  IF NOT public.can_access_lms_course(p_course_id) THEN
    RAISE EXCEPTION 'Forbidden: course access denied.';
  END IF;

  IF p_student_id <> auth.uid()
     AND NOT public.parent_linked_to_student(p_student_id)
     AND NOT public.can_manage_lms_course(p_course_id) THEN
    RAISE EXCEPTION 'Forbidden: cannot inspect another student progress.';
  END IF;

  SELECT count(*) INTO v_total_lessons
  FROM public.lms_lessons
  WHERE course_id = p_course_id AND is_published = true;

  SELECT count(*) INTO v_completed_lessons
  FROM public.lms_lesson_progress lp
  JOIN public.lms_lessons l ON l.id = lp.lesson_id
  WHERE lp.course_id = p_course_id
    AND lp.student_user_id = p_student_id
    AND lp.is_completed = true
    AND l.is_published = true;

  SELECT lp.lesson_id INTO v_last_lesson_id
  FROM public.lms_lesson_progress lp
  WHERE lp.course_id = p_course_id AND lp.student_user_id = p_student_id
  ORDER BY lp.last_accessed_at DESC
  LIMIT 1;

  SELECT count(*) INTO v_total_assignments
  FROM public.lms_assignments
  WHERE course_id = p_course_id AND is_published = true;

  SELECT count(*) INTO v_submitted_assignments
  FROM public.lms_assignment_submissions s
  WHERE s.course_id = p_course_id
    AND s.student_user_id = p_student_id
    AND s.status IN ('submitted', 'late', 'graded');

  RETURN jsonb_build_object(
    'total_lessons', v_total_lessons,
    'completed_lessons', v_completed_lessons,
    'progress_percent', CASE WHEN v_total_lessons = 0 THEN 0 ELSE round((v_completed_lessons::numeric / v_total_lessons::numeric) * 100, 1) END,
    'total_assignments', v_total_assignments,
    'submitted_assignments', v_submitted_assignments,
    'last_lesson_id', v_last_lesson_id
  );
END;
$$;

-- Create private Supabase Storage buckets with strict size and MIME restrictions.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'lms-materials',
    'lms-materials',
    false,
    26214400,
    ARRAY[
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'text/csv'
    ]
  ),
  (
    'lms-submissions',
    'lms-submissions',
    false,
    10485760,
    ARRAY[
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/webp',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain'
    ]
  )
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies enforcing path convention: {institution_id}/{course_id}/...
-- Submissions convention: {institution_id}/{course_id}/{assignment_id}/{student_user_id}/...
DROP POLICY IF EXISTS "lms_materials_select" ON storage.objects;
CREATE POLICY "lms_materials_select"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'lms-materials'
    AND (storage.foldername(name))[2] IS NOT NULL
    AND public.can_access_lms_course(((storage.foldername(name))[2])::uuid)
  );

DROP POLICY IF EXISTS "lms_materials_insert" ON storage.objects;
CREATE POLICY "lms_materials_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'lms-materials'
    AND (storage.foldername(name))[2] IS NOT NULL
    AND public.can_manage_lms_course(((storage.foldername(name))[2])::uuid)
  );

DROP POLICY IF EXISTS "lms_materials_delete" ON storage.objects;
CREATE POLICY "lms_materials_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'lms-materials'
    AND (storage.foldername(name))[2] IS NOT NULL
    AND public.can_manage_lms_course(((storage.foldername(name))[2])::uuid)
  );

DROP POLICY IF EXISTS "lms_submissions_select" ON storage.objects;
CREATE POLICY "lms_submissions_select"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'lms-submissions'
    AND (storage.foldername(name))[2] IS NOT NULL
    AND (storage.foldername(name))[4] IS NOT NULL
    AND (
      ((storage.foldername(name))[4])::uuid = auth.uid()
      OR public.parent_linked_to_student(((storage.foldername(name))[4])::uuid)
      OR public.can_manage_lms_course(((storage.foldername(name))[2])::uuid)
    )
  );

DROP POLICY IF EXISTS "lms_submissions_insert" ON storage.objects;
CREATE POLICY "lms_submissions_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'lms-submissions'
    AND (storage.foldername(name))[2] IS NOT NULL
    AND (storage.foldername(name))[4] IS NOT NULL
    AND ((storage.foldername(name))[4])::uuid = auth.uid()
    AND public.can_access_lms_course(((storage.foldername(name))[2])::uuid)
  );

DROP POLICY IF EXISTS "lms_submissions_delete" ON storage.objects;
CREATE POLICY "lms_submissions_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'lms-submissions'
    AND (storage.foldername(name))[4] IS NOT NULL
    AND ((storage.foldername(name))[4])::uuid = auth.uid()
  );

-- =============================================================================
-- SECTION 5/8: Phase 06 — Examinations, Grading Configs, Marks, Results & Audit Logs
-- Source: supabase/migrations/0005_phase06_examinations.sql
-- =============================================================================

-- Phase 06: Nepal Education Ecosystem Examination and Results Management.
-- Run this migration in your Supabase SQL Editor AFTER 0001, 0002, 0003, and 0004 migrations.

-- Enumerated types for examination lifecycle, marks workflow, and grading modes.
CREATE TYPE public.exam_type AS ENUM (
  'class_test',
  'unit_test',
  'first_term',
  'second_term',
  'terminal',
  'pre_board',
  'final',
  'practical',
  'custom'
);

CREATE TYPE public.exam_status AS ENUM (
  'draft',
  'scheduled',
  'marks_entry',
  'submitted',
  'approved',
  'published',
  'archived'
);

CREATE TYPE public.grading_mode AS ENUM (
  'percentage',
  'letter_grade',
  'gpa',
  'cgpa',
  'pass_fail'
);

CREATE TYPE public.marks_status AS ENUM (
  'draft',
  'submitted',
  'approved',
  'locked'
);

CREATE TYPE public.result_status AS ENUM (
  'pass',
  'fail',
  'absent',
  'incomplete',
  'withheld'
);

-- Institution-configurable grading schemes (no single grading policy hardcoded globally).
CREATE TABLE public.grading_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  description text,
  mode public.grading_mode NOT NULL DEFAULT 'gpa',
  gpa_scale numeric(4,2) CHECK (gpa_scale IS NULL OR (gpa_scale > 0 AND gpa_scale <= 10)),
  pass_percentage numeric(5,2) NOT NULL DEFAULT 35.00 CHECK (pass_percentage >= 0 AND pass_percentage <= 100),
  require_component_pass boolean NOT NULL DEFAULT true,
  use_credit_weighted_gpa boolean NOT NULL DEFAULT true,
  enable_ranking boolean NOT NULL DEFAULT false,
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, name)
);

-- Configurable percentage-to-grade boundaries belonging to a grading scheme.
CREATE TABLE public.grade_boundaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  grading_config_id uuid NOT NULL REFERENCES public.grading_configs(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(trim(label)) >= 1),
  min_percentage numeric(5,2) NOT NULL CHECK (min_percentage >= 0 AND min_percentage <= 100),
  max_percentage numeric(5,2) NOT NULL CHECK (max_percentage >= 0 AND max_percentage <= 100),
  grade_point numeric(4,2) CHECK (grade_point IS NULL OR (grade_point >= 0 AND grade_point <= 10)),
  is_passing boolean NOT NULL DEFAULT true,
  description text,
  sort_order integer NOT NULL DEFAULT 1 CHECK (sort_order >= 1),
  CHECK (max_percentage >= min_percentage),
  UNIQUE (grading_config_id, label)
);

-- Examinations configured per institution, session, and optional grading scheme.
CREATE TABLE public.examinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  academic_session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  grading_config_id uuid REFERENCES public.grading_configs(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  exam_type public.exam_type NOT NULL DEFAULT 'terminal',
  custom_type_label text,
  description text,
  start_date date,
  end_date date,
  notice_title text,
  notice_body text,
  notice_published_at timestamptz,
  enable_ranking boolean NOT NULL DEFAULT false,
  status public.exam_status NOT NULL DEFAULT 'draft',
  result_published_at timestamptz,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

-- Classes assigned to a given examination.
CREATE TABLE public.exam_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  examination_id uuid NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.academic_classes(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.class_sections(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_exam_classes_with_section
  ON public.exam_classes(examination_id, class_id, section_id)
  WHERE section_id IS NOT NULL;
CREATE UNIQUE INDEX uq_exam_classes_all_sections
  ON public.exam_classes(examination_id, class_id)
  WHERE section_id IS NULL;

-- Subject examination schedule with configurable full marks, pass marks, and theory/practical splits.
CREATE TABLE public.exam_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  examination_id uuid NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.academic_classes(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.class_sections(id) ON DELETE SET NULL,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  exam_date date,
  start_time time,
  end_time time,
  room_label text,
  theory_full_marks numeric(6,2) NOT NULL DEFAULT 100.00 CHECK (theory_full_marks >= 0 AND theory_full_marks <= 500),
  theory_pass_marks numeric(6,2) NOT NULL DEFAULT 35.00 CHECK (theory_pass_marks >= 0),
  practical_full_marks numeric(6,2) NOT NULL DEFAULT 0.00 CHECK (practical_full_marks >= 0 AND practical_full_marks <= 500),
  practical_pass_marks numeric(6,2) NOT NULL DEFAULT 0.00 CHECK (practical_pass_marks >= 0),
  total_full_marks numeric(6,2) GENERATED ALWAYS AS (theory_full_marks + practical_full_marks) STORED,
  total_pass_marks numeric(6,2) GENERATED ALWAYS AS (theory_pass_marks + practical_pass_marks) STORED,
  credit_hours numeric(4,2) NOT NULL DEFAULT 1.00 CHECK (credit_hours > 0 AND credit_hours <= 20),
  instructions text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (theory_pass_marks <= theory_full_marks),
  CHECK (practical_pass_marks <= practical_full_marks),
  CHECK ((theory_full_marks + practical_full_marks) > 0),
  CHECK (end_time IS NULL OR start_time IS NULL OR end_time > start_time)
);

CREATE UNIQUE INDEX uq_exam_schedules_with_section
  ON public.exam_schedules(examination_id, class_id, subject_id, section_id)
  WHERE section_id IS NOT NULL;
CREATE UNIQUE INDEX uq_exam_schedules_all_sections
  ON public.exam_schedules(examination_id, class_id, subject_id)
  WHERE section_id IS NULL;

-- Optional granular assessment components (e.g., Internal Viva, Lab Work, Project) per schedule.
CREATE TABLE public.exam_assessment_components (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  exam_schedule_id uuid NOT NULL REFERENCES public.exam_schedules(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  component_kind text NOT NULL DEFAULT 'theory' CHECK (component_kind IN ('theory', 'practical', 'internal')),
  full_marks numeric(6,2) NOT NULL CHECK (full_marks > 0 AND full_marks <= 500),
  pass_marks numeric(6,2) NOT NULL DEFAULT 0.00 CHECK (pass_marks >= 0),
  weight_percentage numeric(5,2) CHECK (weight_percentage IS NULL OR (weight_percentage > 0 AND weight_percentage <= 100)),
  sort_order integer NOT NULL DEFAULT 1 CHECK (sort_order >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (pass_marks <= full_marks)
);

-- Student subject marks entered by authorized teachers with draft/submitted/approved/locked workflow.
CREATE TABLE public.student_exam_marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  examination_id uuid NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
  exam_schedule_id uuid NOT NULL REFERENCES public.exam_schedules(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.academic_classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  theory_marks numeric(6,2) CHECK (theory_marks IS NULL OR theory_marks >= 0),
  practical_marks numeric(6,2) CHECK (practical_marks IS NULL OR practical_marks >= 0),
  component_marks jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_absent boolean NOT NULL DEFAULT false,
  remarks text,
  status public.marks_status NOT NULL DEFAULT 'draft',
  entered_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  submitted_at timestamptz,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (exam_schedule_id, student_user_id)
);

-- Processed per-student overall examination results (recomputed transactionally when marks change).
CREATE TABLE public.exam_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  examination_id uuid NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.academic_classes(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.class_sections(id) ON DELETE SET NULL,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_full_marks numeric(8,2) NOT NULL DEFAULT 0.00,
  total_obtained_marks numeric(8,2) NOT NULL DEFAULT 0.00,
  percentage numeric(6,2) NOT NULL DEFAULT 0.00,
  gpa numeric(4,2),
  overall_grade text,
  result_status public.result_status NOT NULL DEFAULT 'incomplete',
  class_rank integer,
  subject_count integer NOT NULL DEFAULT 0,
  passed_subjects integer NOT NULL DEFAULT 0,
  failed_subjects integer NOT NULL DEFAULT 0,
  attendance_present integer,
  attendance_total integer,
  teacher_remarks text,
  principal_remarks text,
  source_hash text NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  processed_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (examination_id, student_user_id)
);

-- Immutable record of each result publication event preventing duplicate publication.
CREATE TABLE public.result_publications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  examination_id uuid NOT NULL UNIQUE REFERENCES public.examinations(id) ON DELETE CASCADE,
  published_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  student_count integer NOT NULL DEFAULT 0,
  pass_count integer NOT NULL DEFAULT 0,
  fail_count integer NOT NULL DEFAULT 0,
  notes text
);

-- Immutable audit trail capturing mark edits, approvals, publications, and remark changes.
CREATE TABLE public.exam_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  examination_id uuid REFERENCES public.examinations(id) ON DELETE SET NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  action text NOT NULL,
  actor_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  previous_data jsonb,
  next_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes supporting paginated result views, teacher marks entry, and RLS checks.
CREATE INDEX idx_grading_configs_institution ON public.grading_configs(institution_id, is_active);
CREATE INDEX idx_grade_boundaries_config ON public.grade_boundaries(grading_config_id, sort_order);
CREATE INDEX idx_examinations_institution_status ON public.examinations(institution_id, status);
CREATE INDEX idx_exam_classes_exam ON public.exam_classes(examination_id, class_id);
CREATE INDEX idx_exam_schedules_exam_class ON public.exam_schedules(examination_id, class_id, exam_date);
CREATE INDEX idx_exam_schedules_subject ON public.exam_schedules(subject_id);
CREATE INDEX idx_student_exam_marks_schedule ON public.student_exam_marks(exam_schedule_id, student_user_id);
CREATE INDEX idx_student_exam_marks_exam_student ON public.student_exam_marks(examination_id, student_user_id);
CREATE INDEX idx_exam_results_exam_class ON public.exam_results(examination_id, class_id, class_rank);
CREATE INDEX idx_exam_results_student ON public.exam_results(student_user_id, is_published);
CREATE INDEX idx_exam_audit_logs_exam ON public.exam_audit_logs(examination_id, created_at DESC);

-- Reuse Phase 02 updated_at trigger helper across editable tables.
CREATE TRIGGER trg_grading_configs_updated_at BEFORE UPDATE ON public.grading_configs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_examinations_updated_at BEFORE UPDATE ON public.examinations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_exam_schedules_updated_at BEFORE UPDATE ON public.exam_schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_student_exam_marks_updated_at BEFORE UPDATE ON public.student_exam_marks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_exam_results_updated_at BEFORE UPDATE ON public.exam_results
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper verifying whether caller can manage examination structures in an institution.
CREATE OR REPLACE FUNCTION public.can_manage_exams(target_institution_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_is_super_admin()
    OR public.user_has_institution_role(
      target_institution_id,
      ARRAY['institution_admin', 'principal', 'academic_staff']::public.app_role[]
    );
$$;

-- Helper verifying whether caller can approve or publish examination results.
CREATE OR REPLACE FUNCTION public.can_approve_exam_results(target_institution_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_is_super_admin()
    OR public.user_has_institution_role(
      target_institution_id,
      ARRAY['institution_admin', 'principal']::public.app_role[]
    );
$$;

-- Trigger ensuring only one default grading configuration exists per institution.
CREATE OR REPLACE FUNCTION public.ensure_single_default_grading_config()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_default = true THEN
    UPDATE public.grading_configs
    SET is_default = false
    WHERE institution_id = NEW.institution_id
      AND id <> NEW.id
      AND is_default = true;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_single_default_grading_config
  BEFORE INSERT OR UPDATE ON public.grading_configs
  FOR EACH ROW EXECUTE FUNCTION public.ensure_single_default_grading_config();

-- Trigger validating mark ranges, blocking edits after approval/publication, and recording audit logs.
CREATE OR REPLACE FUNCTION public.protect_and_audit_exam_marks()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sched public.exam_schedules%ROWTYPE;
  v_exam public.examinations%ROWTYPE;
  v_is_approver boolean;
BEGIN
  SELECT * INTO v_sched FROM public.exam_schedules WHERE id = NEW.exam_schedule_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Exam schedule not found.';
  END IF;

  SELECT * INTO v_exam FROM public.examinations WHERE id = v_sched.examination_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Examination not found.';
  END IF;

  -- Keep derived foreign keys consistent with the schedule.
  NEW.institution_id := v_sched.institution_id;
  NEW.examination_id := v_sched.examination_id;
  NEW.class_id := v_sched.class_id;
  NEW.subject_id := v_sched.subject_id;

  v_is_approver := public.can_approve_exam_results(v_sched.institution_id);

  -- Block unauthorized edits once results are approved or published.
  IF v_exam.status IN ('approved', 'published', 'archived') AND NOT public.current_user_is_super_admin() THEN
    RAISE EXCEPTION 'Forbidden: marks cannot be modified after examination results are approved or published.';
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status IN ('approved', 'locked') AND NOT v_is_approver THEN
    RAISE EXCEPTION 'Forbidden: approved or locked marks cannot be modified.';
  END IF;

  -- Only approvers may mark rows as approved or locked.
  IF NEW.status IN ('approved', 'locked') AND NOT v_is_approver THEN
    RAISE EXCEPTION 'Forbidden: only authorized administrators or principals can approve marks.';
  END IF;

  -- Validate mark ranges against schedule full marks.
  IF NEW.is_absent = true THEN
    NEW.theory_marks := NULL;
    NEW.practical_marks := NULL;
  ELSE
    IF NEW.theory_marks IS NOT NULL AND NEW.theory_marks > v_sched.theory_full_marks THEN
      RAISE EXCEPTION 'Theory marks exceed configured full marks (%).', v_sched.theory_full_marks;
    END IF;
    IF NEW.practical_marks IS NOT NULL AND NEW.practical_marks > v_sched.practical_full_marks THEN
      RAISE EXCEPTION 'Practical marks exceed configured full marks (%).', v_sched.practical_full_marks;
    END IF;
  END IF;

  IF NEW.status = 'submitted' AND (TG_OP = 'INSERT' OR OLD.status <> 'submitted') THEN
    NEW.submitted_at := now();
  END IF;

  IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status <> 'approved') THEN
    NEW.approved_by := auth.uid();
    NEW.approved_at := now();
  END IF;

  IF NEW.entered_by IS NULL THEN
    NEW.entered_by := auth.uid();
  END IF;

  -- Record audit entry for insertions and value/status changes.
  IF TG_OP = 'INSERT' OR ROW(NEW.theory_marks, NEW.practical_marks, NEW.is_absent, NEW.status)
     IS DISTINCT FROM ROW(OLD.theory_marks, OLD.practical_marks, OLD.is_absent, OLD.status) THEN
    INSERT INTO public.exam_audit_logs (
      institution_id,
      examination_id,
      entity_type,
      entity_id,
      action,
      actor_user_id,
      previous_data,
      next_data
    ) VALUES (
      NEW.institution_id,
      NEW.examination_id,
      'student_exam_marks',
      NEW.id,
      CASE WHEN TG_OP = 'INSERT' THEN 'marks_created' ELSE 'marks_updated' END,
      auth.uid(),
      CASE WHEN TG_OP = 'UPDATE' THEN jsonb_build_object(
        'theory_marks', OLD.theory_marks,
        'practical_marks', OLD.practical_marks,
        'is_absent', OLD.is_absent,
        'status', OLD.status
      ) ELSE NULL END,
      jsonb_build_object(
        'theory_marks', NEW.theory_marks,
        'practical_marks', NEW.practical_marks,
        'is_absent', NEW.is_absent,
        'status', NEW.status,
        'student_user_id', NEW.student_user_id
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_and_audit_exam_marks
  BEFORE INSERT OR UPDATE ON public.student_exam_marks
  FOR EACH ROW EXECUTE FUNCTION public.protect_and_audit_exam_marks();

-- Trigger locking published result numeric totals and status while still permitting remarks before archive.
CREATE OR REPLACE FUNCTION public.protect_published_exam_results()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.is_published = true AND NOT public.current_user_is_super_admin() THEN
    IF NEW.total_full_marks IS DISTINCT FROM OLD.total_full_marks
       OR NEW.total_obtained_marks IS DISTINCT FROM OLD.total_obtained_marks
       OR NEW.percentage IS DISTINCT FROM OLD.percentage
       OR NEW.gpa IS DISTINCT FROM OLD.gpa
       OR NEW.overall_grade IS DISTINCT FROM OLD.overall_grade
       OR NEW.result_status IS DISTINCT FROM OLD.result_status
       OR NEW.class_rank IS DISTINCT FROM OLD.class_rank
       OR NEW.is_published IS DISTINCT FROM OLD.is_published THEN
      RAISE EXCEPTION 'Forbidden: published examination results cannot be altered.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_published_exam_results
  BEFORE UPDATE ON public.exam_results
  FOR EACH ROW EXECUTE FUNCTION public.protect_published_exam_results();

-- Enable Row Level Security on every Phase 06 table.
ALTER TABLE public.grading_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grade_boundaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_assessment_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_exam_marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.result_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_audit_logs ENABLE ROW LEVEL SECURITY;

-- Grading configurations & boundaries: readable by institution members, editable by managers.
CREATE POLICY "grading_configs_select"
  ON public.grading_configs FOR SELECT TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(institution_id)
  );

CREATE POLICY "grading_configs_manage"
  ON public.grading_configs FOR ALL TO authenticated
  USING (public.can_approve_exam_results(institution_id))
  WITH CHECK (public.can_approve_exam_results(institution_id));

CREATE POLICY "grade_boundaries_select"
  ON public.grade_boundaries FOR SELECT TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(institution_id)
  );

CREATE POLICY "grade_boundaries_manage"
  ON public.grade_boundaries FOR ALL TO authenticated
  USING (public.can_approve_exam_results(institution_id))
  WITH CHECK (public.can_approve_exam_results(institution_id));

-- Examinations, classes, schedules, and assessment components.
CREATE POLICY "examinations_select"
  ON public.examinations FOR SELECT TO authenticated
  USING (
    public.can_manage_exams(institution_id)
    OR public.user_has_institution_role(institution_id, ARRAY['teacher']::public.app_role[])
    OR (
      status IN ('scheduled', 'marks_entry', 'submitted', 'approved', 'published')
      AND public.user_belongs_to_institution(institution_id)
    )
  );

CREATE POLICY "examinations_manage"
  ON public.examinations FOR ALL TO authenticated
  USING (public.can_manage_exams(institution_id))
  WITH CHECK (public.can_manage_exams(institution_id));

CREATE POLICY "exam_classes_select"
  ON public.exam_classes FOR SELECT TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(institution_id)
  );

CREATE POLICY "exam_classes_manage"
  ON public.exam_classes FOR ALL TO authenticated
  USING (public.can_manage_exams(institution_id))
  WITH CHECK (public.can_manage_exams(institution_id));

CREATE POLICY "exam_schedules_select"
  ON public.exam_schedules FOR SELECT TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(institution_id)
  );

CREATE POLICY "exam_schedules_manage"
  ON public.exam_schedules FOR ALL TO authenticated
  USING (public.can_manage_exams(institution_id))
  WITH CHECK (public.can_manage_exams(institution_id));

CREATE POLICY "exam_components_select"
  ON public.exam_assessment_components FOR SELECT TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(institution_id)
  );

CREATE POLICY "exam_components_manage"
  ON public.exam_assessment_components FOR ALL TO authenticated
  USING (public.can_manage_exams(institution_id))
  WITH CHECK (public.can_manage_exams(institution_id));

-- Marks policies: teachers only modify marks for assigned classes/subjects.
CREATE POLICY "student_exam_marks_select"
  ON public.student_exam_marks FOR SELECT TO authenticated
  USING (
    public.can_manage_exams(institution_id)
    OR public.teacher_assigned_to_class_or_subject(institution_id, class_id, subject_id)
    OR (
      student_user_id = auth.uid()
      AND EXISTS (
        SELECT 1 FROM public.examinations e
        WHERE e.id = examination_id AND e.status = 'published'
      )
    )
    OR (
      public.parent_linked_to_student(student_user_id)
      AND EXISTS (
        SELECT 1 FROM public.examinations e
        WHERE e.id = examination_id AND e.status = 'published'
      )
    )
  );

CREATE POLICY "student_exam_marks_insert"
  ON public.student_exam_marks FOR INSERT TO authenticated
  WITH CHECK (
    public.can_manage_exams(institution_id)
    OR public.teacher_assigned_to_class_or_subject(institution_id, class_id, subject_id)
  );

CREATE POLICY "student_exam_marks_update"
  ON public.student_exam_marks FOR UPDATE TO authenticated
  USING (
    public.can_manage_exams(institution_id)
    OR public.teacher_assigned_to_class_or_subject(institution_id, class_id, subject_id)
  )
  WITH CHECK (
    public.can_manage_exams(institution_id)
    OR public.teacher_assigned_to_class_or_subject(institution_id, class_id, subject_id)
  );

CREATE POLICY "student_exam_marks_delete"
  ON public.student_exam_marks FOR DELETE TO authenticated
  USING (public.can_approve_exam_results(institution_id));

-- Processed results policies: students and linked parents only read published rows.
CREATE POLICY "exam_results_select"
  ON public.exam_results FOR SELECT TO authenticated
  USING (
    public.can_manage_exams(institution_id)
    OR public.user_has_institution_role(institution_id, ARRAY['teacher']::public.app_role[])
    OR (is_published = true AND student_user_id = auth.uid())
    OR (is_published = true AND public.parent_linked_to_student(student_user_id))
  );

CREATE POLICY "exam_results_update_remarks"
  ON public.exam_results FOR UPDATE TO authenticated
  USING (public.can_manage_exams(institution_id))
  WITH CHECK (public.can_manage_exams(institution_id));

-- Publication log policies.
CREATE POLICY "result_publications_select"
  ON public.result_publications FOR SELECT TO authenticated
  USING (
    public.current_user_is_super_admin()
    OR public.user_belongs_to_institution(institution_id)
  );

-- Audit logs: append-only via triggers/RPCs; readable by approvers and super admins.
CREATE POLICY "exam_audit_logs_select"
  ON public.exam_audit_logs FOR SELECT TO authenticated
  USING (public.can_approve_exam_results(institution_id));

-- Transactional RPC: compute and upsert exam_results efficiently, skipping unchanged student rows.
CREATE OR REPLACE FUNCTION public.process_exam_results(p_examination_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exam public.examinations%ROWTYPE;
  v_cfg public.grading_configs%ROWTYPE;
  v_has_cfg boolean := false;
  v_student record;
  v_processed integer := 0;
  v_skipped integer := 0;
  v_source_hash text;
  v_existing_hash text;
  v_total_full numeric(8,2);
  v_total_obtained numeric(8,2);
  v_pct numeric(6,2);
  v_weighted_gp_sum numeric(12,4);
  v_credit_sum numeric(8,2);
  v_gpa numeric(4,2);
  v_overall_grade text;
  v_subject_count integer;
  v_passed_subjects integer;
  v_failed_subjects integer;
  v_any_absent boolean;
  v_all_failed boolean;
  v_status public.result_status;
  v_subj record;
  v_subj_pct numeric(6,2);
  v_subj_passed boolean;
  v_subj_gp numeric(4,2);
  v_att_present integer;
  v_att_total integer;
  v_rank_row record;
BEGIN
  SELECT * INTO v_exam FROM public.examinations WHERE id = p_examination_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Examination not found.';
  END IF;

  IF NOT public.can_manage_exams(v_exam.institution_id) THEN
    RAISE EXCEPTION 'Forbidden: insufficient permission to process results.';
  END IF;

  IF v_exam.status = 'published' THEN
    RAISE EXCEPTION 'Cannot reprocess results after publication.';
  END IF;

  IF v_exam.grading_config_id IS NOT NULL THEN
    SELECT * INTO v_cfg FROM public.grading_configs WHERE id = v_exam.grading_config_id;
    v_has_cfg := FOUND;
  ELSE
    SELECT * INTO v_cfg FROM public.grading_configs
    WHERE institution_id = v_exam.institution_id AND is_default = true AND is_active = true
    LIMIT 1;
    v_has_cfg := FOUND;
  END IF;

  FOR v_student IN
    SELECT DISTINCT m.student_user_id, m.class_id, se.section_id
    FROM public.student_exam_marks m
    LEFT JOIN public.student_enrollments se
      ON se.student_user_id = m.student_user_id
      AND se.class_id = m.class_id
      AND se.institution_id = m.institution_id
      AND se.status = 'active'
    WHERE m.examination_id = p_examination_id
  LOOP
    -- Compute deterministic source hash to avoid recalculating unchanged records.
    SELECT md5(string_agg(
      concat_ws(':', m.id::text, COALESCE(m.theory_marks::text, ''), COALESCE(m.practical_marks::text, ''),
                m.is_absent::text, m.status::text, s.theory_full_marks::text, s.practical_full_marks::text,
                s.theory_pass_marks::text, s.practical_pass_marks::text, s.credit_hours::text),
      '|' ORDER BY m.exam_schedule_id
    ) || ':' || COALESCE(v_cfg.updated_at::text, 'none'))
    INTO v_source_hash
    FROM public.student_exam_marks m
    JOIN public.exam_schedules s ON s.id = m.exam_schedule_id
    WHERE m.examination_id = p_examination_id
      AND m.student_user_id = v_student.student_user_id;

    SELECT source_hash INTO v_existing_hash
    FROM public.exam_results
    WHERE examination_id = p_examination_id AND student_user_id = v_student.student_user_id;

    IF v_existing_hash IS NOT NULL AND v_existing_hash = v_source_hash THEN
      v_skipped := v_skipped + 1;
      CONTINUE;
    END IF;

    v_total_full := 0;
    v_total_obtained := 0;
    v_weighted_gp_sum := 0;
    v_credit_sum := 0;
    v_subject_count := 0;
    v_passed_subjects := 0;
    v_failed_subjects := 0;
    v_any_absent := false;

    FOR v_subj IN
      SELECT m.*, s.theory_full_marks, s.theory_pass_marks,
             s.practical_full_marks, s.practical_pass_marks,
             s.total_full_marks, s.total_pass_marks, s.credit_hours
      FROM public.student_exam_marks m
      JOIN public.exam_schedules s ON s.id = m.exam_schedule_id
      WHERE m.examination_id = p_examination_id
        AND m.student_user_id = v_student.student_user_id
    LOOP
      v_subject_count := v_subject_count + 1;
      v_total_full := v_total_full + v_subj.total_full_marks;

      IF v_subj.is_absent THEN
        v_any_absent := true;
        v_subj_passed := false;
        v_subj_pct := 0;
      ELSE
        v_total_obtained := v_total_obtained + COALESCE(v_subj.theory_marks, 0) + COALESCE(v_subj.practical_marks, 0);
        v_subj_pct := CASE WHEN v_subj.total_full_marks > 0
          THEN round(((COALESCE(v_subj.theory_marks, 0) + COALESCE(v_subj.practical_marks, 0)) / v_subj.total_full_marks) * 100, 2)
          ELSE 0 END;

        IF v_has_cfg AND v_cfg.require_component_pass THEN
          v_subj_passed :=
            (v_subj.theory_full_marks = 0 OR COALESCE(v_subj.theory_marks, 0) >= v_subj.theory_pass_marks)
            AND (v_subj.practical_full_marks = 0 OR COALESCE(v_subj.practical_marks, 0) >= v_subj.practical_pass_marks);
        ELSE
          v_subj_passed := (COALESCE(v_subj.theory_marks, 0) + COALESCE(v_subj.practical_marks, 0)) >= v_subj.total_pass_marks;
        END IF;
      END IF;

      IF v_subj_passed THEN
        v_passed_subjects := v_passed_subjects + 1;
      ELSE
        v_failed_subjects := v_failed_subjects + 1;
      END IF;

      IF v_has_cfg AND v_cfg.mode IN ('gpa', 'cgpa') THEN
        SELECT gb.grade_point INTO v_subj_gp
        FROM public.grade_boundaries gb
        WHERE gb.grading_config_id = v_cfg.id
          AND v_subj_pct >= gb.min_percentage
          AND v_subj_pct <= gb.max_percentage
        ORDER BY gb.min_percentage DESC
        LIMIT 1;

        IF NOT v_subj_passed THEN
          v_subj_gp := 0;
        END IF;

        IF v_cfg.use_credit_weighted_gpa THEN
          v_weighted_gp_sum := v_weighted_gp_sum + (COALESCE(v_subj_gp, 0) * v_subj.credit_hours);
          v_credit_sum := v_credit_sum + v_subj.credit_hours;
        ELSE
          v_weighted_gp_sum := v_weighted_gp_sum + COALESCE(v_subj_gp, 0);
          v_credit_sum := v_credit_sum + 1;
        END IF;
      END IF;
    END LOOP;

    v_pct := CASE WHEN v_total_full > 0 THEN round((v_total_obtained / v_total_full) * 100, 2) ELSE 0 END;
    v_gpa := CASE WHEN v_has_cfg AND v_cfg.mode IN ('gpa', 'cgpa') AND v_credit_sum > 0
      THEN round(v_weighted_gp_sum / v_credit_sum, 2)
      ELSE NULL END;

    v_overall_grade := NULL;
    IF v_has_cfg THEN
      SELECT gb.label INTO v_overall_grade
      FROM public.grade_boundaries gb
      WHERE gb.grading_config_id = v_cfg.id
        AND v_pct >= gb.min_percentage
        AND v_pct <= gb.max_percentage
      ORDER BY gb.min_percentage DESC
      LIMIT 1;
    END IF;

    v_all_failed := (v_failed_subjects > 0);
    IF v_subject_count = 0 THEN
      v_status := 'incomplete';
    ELSIF v_any_absent AND v_passed_subjects = 0 THEN
      v_status := 'absent';
    ELSIF v_all_failed THEN
      v_status := 'fail';
    ELSE
      v_status := 'pass';
    END IF;

    -- Fetch attendance snapshot for report card summary if date range is configured.
    v_att_present := NULL;
    v_att_total := NULL;
    IF v_exam.start_date IS NOT NULL THEN
      SELECT
        count(*) FILTER (WHERE ar.status IN ('present', 'late', 'excused')),
        count(*)
      INTO v_att_present, v_att_total
      FROM public.attendance_records ar
      WHERE ar.institution_id = v_exam.institution_id
        AND ar.student_user_id = v_student.student_user_id
        AND ar.attendance_date <= COALESCE(v_exam.end_date, CURRENT_DATE);
    END IF;

    INSERT INTO public.exam_results (
      institution_id, examination_id, class_id, section_id, student_user_id,
      total_full_marks, total_obtained_marks, percentage, gpa, overall_grade,
      result_status, subject_count, passed_subjects, failed_subjects,
      attendance_present, attendance_total, source_hash, processed_at
    ) VALUES (
      v_exam.institution_id, p_examination_id, v_student.class_id, v_student.section_id, v_student.student_user_id,
      v_total_full, v_total_obtained, v_pct, v_gpa, v_overall_grade,
      v_status, v_subject_count, v_passed_subjects, v_failed_subjects,
      v_att_present, v_att_total, v_source_hash, now()
    )
    ON CONFLICT (examination_id, student_user_id) DO UPDATE SET
      total_full_marks = EXCLUDED.total_full_marks,
      total_obtained_marks = EXCLUDED.total_obtained_marks,
      percentage = EXCLUDED.percentage,
      gpa = EXCLUDED.gpa,
      overall_grade = EXCLUDED.overall_grade,
      result_status = EXCLUDED.result_status,
      subject_count = EXCLUDED.subject_count,
      passed_subjects = EXCLUDED.passed_subjects,
      failed_subjects = EXCLUDED.failed_subjects,
      attendance_present = EXCLUDED.attendance_present,
      attendance_total = EXCLUDED.attendance_total,
      source_hash = EXCLUDED.source_hash,
      processed_at = now();

    v_processed := v_processed + 1;
  END LOOP;

  -- Compute competition rankings per class only when ranking is enabled on exam or grading scheme.
  IF v_exam.enable_ranking OR (v_has_cfg AND v_cfg.enable_ranking) THEN
    FOR v_rank_row IN
      SELECT id,
             CASE WHEN result_status = 'pass' THEN
               RANK() OVER (PARTITION BY class_id ORDER BY percentage DESC, COALESCE(gpa, 0) DESC)
             ELSE NULL END AS computed_rank
      FROM public.exam_results
      WHERE examination_id = p_examination_id
    LOOP
      UPDATE public.exam_results SET class_rank = v_rank_row.computed_rank WHERE id = v_rank_row.id;
    END LOOP;
  ELSE
    UPDATE public.exam_results SET class_rank = NULL WHERE examination_id = p_examination_id;
  END IF;

  INSERT INTO public.exam_audit_logs (
    institution_id, examination_id, entity_type, entity_id, action, actor_user_id, next_data
  ) VALUES (
    v_exam.institution_id, p_examination_id, 'examinations', p_examination_id, 'results_processed', auth.uid(),
    jsonb_build_object('processed', v_processed, 'skipped', v_skipped)
  );

  RETURN jsonb_build_object('processed', v_processed, 'skipped', v_skipped);
END;
$$;

-- Transactional RPC: approve examination results and lock student marks.
CREATE OR REPLACE FUNCTION public.approve_exam_results(p_examination_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exam public.examinations%ROWTYPE;
  v_count integer;
BEGIN
  SELECT * INTO v_exam FROM public.examinations WHERE id = p_examination_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Examination not found.';
  END IF;

  IF NOT public.can_approve_exam_results(v_exam.institution_id) THEN
    RAISE EXCEPTION 'Forbidden: only administrators or principals can approve results.';
  END IF;

  IF v_exam.status = 'published' THEN
    RAISE EXCEPTION 'Results are already published.';
  END IF;

  SELECT count(*) INTO v_count FROM public.exam_results WHERE examination_id = p_examination_id;
  IF v_count = 0 THEN
    RAISE EXCEPTION 'Process examination results before approving.';
  END IF;

  UPDATE public.student_exam_marks
  SET status = 'approved', approved_by = auth.uid(), approved_at = now()
  WHERE examination_id = p_examination_id AND status <> 'approved';

  UPDATE public.examinations
  SET status = 'approved', approved_by = auth.uid(), approved_at = now()
  WHERE id = p_examination_id;

  INSERT INTO public.exam_audit_logs (
    institution_id, examination_id, entity_type, entity_id, action, actor_user_id, next_data
  ) VALUES (
    v_exam.institution_id, p_examination_id, 'examinations', p_examination_id, 'results_approved', auth.uid(),
    jsonb_build_object('result_count', v_count)
  );

  RETURN jsonb_build_object('status', 'approved', 'result_count', v_count);
END;
$$;

-- Transactional RPC: publish approved results once and block duplicate publication.
CREATE OR REPLACE FUNCTION public.publish_exam_results(
  p_examination_id uuid,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exam public.examinations%ROWTYPE;
  v_total integer;
  v_passed integer;
  v_failed integer;
  v_now timestamptz := now();
BEGIN
  SELECT * INTO v_exam FROM public.examinations WHERE id = p_examination_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Examination not found.';
  END IF;

  IF NOT public.can_approve_exam_results(v_exam.institution_id) THEN
    RAISE EXCEPTION 'Forbidden: only administrators or principals can publish results.';
  END IF;

  IF v_exam.status = 'published' OR EXISTS (
    SELECT 1 FROM public.result_publications WHERE examination_id = p_examination_id
  ) THEN
    RAISE EXCEPTION 'Results have already been published for this examination.';
  END IF;

  IF v_exam.status <> 'approved' THEN
    RAISE EXCEPTION 'Results must be approved before publication.';
  END IF;

  SELECT
    count(*),
    count(*) FILTER (WHERE result_status = 'pass'),
    count(*) FILTER (WHERE result_status = 'fail')
  INTO v_total, v_passed, v_failed
  FROM public.exam_results
  WHERE examination_id = p_examination_id;

  UPDATE public.student_exam_marks
  SET status = 'locked'
  WHERE examination_id = p_examination_id;

  UPDATE public.exam_results
  SET is_published = true, published_at = v_now
  WHERE examination_id = p_examination_id;

  UPDATE public.examinations
  SET status = 'published', result_published_at = v_now
  WHERE id = p_examination_id;

  INSERT INTO public.result_publications (
    institution_id, examination_id, published_by, published_at, student_count, pass_count, fail_count, notes
  ) VALUES (
    v_exam.institution_id, p_examination_id, auth.uid(), v_now, v_total, v_passed, v_failed, p_notes
  );

  INSERT INTO public.exam_audit_logs (
    institution_id, examination_id, entity_type, entity_id, action, actor_user_id, next_data
  ) VALUES (
    v_exam.institution_id, p_examination_id, 'result_publications', p_examination_id, 'results_published', auth.uid(),
    jsonb_build_object('student_count', v_total, 'pass_count', v_passed, 'fail_count', v_failed)
  );

  RETURN jsonb_build_object(
    'status', 'published',
    'published_at', v_now,
    'student_count', v_total,
    'pass_count', v_passed,
    'fail_count', v_failed
  );
END;
$$;

-- =============================================================================
-- SECTION 6/8: Phase 07 — Finance Schema, Notices, Messaging, Notifications & Realtime
-- Source: supabase/migrations/0006_phase07_finance_communication.sql
-- =============================================================================

-- Phase 07: Nepal Education Ecosystem Finance and Communication System.
-- Run this migration in your Supabase SQL Editor AFTER 0001, 0002, 0003, 0004, and 0005 migrations.

-- Enumerated types for fee categories, payment workflows, refunds, notices, and notifications.
CREATE TYPE public.fee_category AS ENUM (
  'admission',
  'tuition',
  'examination',
  'transportation',
  'hostel',
  'library',
  'laboratory',
  'sports',
  'other'
);

CREATE TYPE public.fee_billing_frequency AS ENUM (
  'one_time',
  'monthly',
  'quarterly',
  'term',
  'semester',
  'annual'
);

CREATE TYPE public.fee_account_status AS ENUM (
  'pending',
  'partial',
  'paid',
  'overdue',
  'waived',
  'cancelled'
);

CREATE TYPE public.installment_status AS ENUM (
  'pending',
  'partial',
  'paid',
  'overdue',
  'waived'
);

CREATE TYPE public.payment_method AS ENUM (
  'cash',
  'bank_transfer',
  'esewa',
  'khalti',
  'fonepay',
  'cheque',
  'other'
);

CREATE TYPE public.payment_status AS ENUM (
  'pending',
  'awaiting_verification',
  'completed',
  'failed',
  'rejected',
  'refunded'
);

CREATE TYPE public.discount_value_type AS ENUM (
  'percentage',
  'fixed'
);

CREATE TYPE public.refund_status AS ENUM (
  'requested',
  'approved',
  'processed',
  'rejected'
);

CREATE TYPE public.gateway_provider AS ENUM (
  'esewa',
  'khalti',
  'fonepay'
);

CREATE TYPE public.notice_audience AS ENUM (
  'institution_all',
  'teachers',
  'students',
  'parents',
  'class_specific'
);

CREATE TYPE public.notice_status AS ENUM (
  'draft',
  'scheduled',
  'published',
  'archived'
);

CREATE TYPE public.conversation_type AS ENUM (
  'direct_teacher_student',
  'direct_parent_teacher',
  'admin_announcement',
  'staff_group'
);

CREATE TYPE public.notification_category AS ENUM (
  'assignment',
  'examination',
  'result',
  'attendance',
  'fee',
  'announcement',
  'message',
  'system'
);

-- Institution-scoped fee structure catalog defaulting to NPR currency.
CREATE TABLE public.fee_structures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  academic_session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  class_id uuid REFERENCES public.academic_classes(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  category public.fee_category NOT NULL DEFAULT 'tuition',
  frequency public.fee_billing_frequency NOT NULL DEFAULT 'monthly',
  amount_npr numeric(12,2) NOT NULL CHECK (amount_npr >= 0),
  currency text NOT NULL DEFAULT 'NPR' CHECK (currency = 'NPR'),
  due_date date,
  description text,
  is_optional boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Discounts and concession rules maintained per institution.
CREATE TABLE public.fee_discounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  value_type public.discount_value_type NOT NULL DEFAULT 'percentage',
  value numeric(12,2) NOT NULL CHECK (value >= 0),
  description text,
  requires_approval boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (value_type <> 'percentage' OR value <= 100)
);

-- Scholarship programs and awards linked to students.
CREATE TABLE public.scholarships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  academic_session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  value_type public.discount_value_type NOT NULL DEFAULT 'percentage',
  value numeric(12,2) NOT NULL CHECK (value >= 0),
  eligibility_notes text,
  budget_npr numeric(12,2) CHECK (budget_npr IS NULL OR budget_npr >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (value_type <> 'percentage' OR value <= 100)
);

CREATE TABLE public.student_scholarships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  scholarship_id uuid NOT NULL REFERENCES public.scholarships(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  academic_session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'revoked')),
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, scholarship_id, student_user_id)
);

-- Individual student fee accounts linking fee structures, discounts, scholarships, and balances.
CREATE TABLE public.student_fee_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  fee_structure_id uuid REFERENCES public.fee_structures(id) ON DELETE SET NULL,
  academic_session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  class_id uuid REFERENCES public.academic_classes(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  category public.fee_category NOT NULL DEFAULT 'tuition',
  base_amount_npr numeric(12,2) NOT NULL CHECK (base_amount_npr >= 0),
  discount_id uuid REFERENCES public.fee_discounts(id) ON DELETE SET NULL,
  discount_amount_npr numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount_npr >= 0),
  scholarship_id uuid REFERENCES public.scholarships(id) ON DELETE SET NULL,
  scholarship_amount_npr numeric(12,2) NOT NULL DEFAULT 0 CHECK (scholarship_amount_npr >= 0),
  net_amount_npr numeric(12,2) NOT NULL CHECK (net_amount_npr >= 0),
  paid_amount_npr numeric(12,2) NOT NULL DEFAULT 0 CHECK (paid_amount_npr >= 0),
  refunded_amount_npr numeric(12,2) NOT NULL DEFAULT 0 CHECK (refunded_amount_npr >= 0),
  balance_npr numeric(12,2) GENERATED ALWAYS AS (GREATEST(net_amount_npr - paid_amount_npr + refunded_amount_npr, 0)) STORED,
  currency text NOT NULL DEFAULT 'NPR' CHECK (currency = 'NPR'),
  due_date date,
  status public.fee_account_status NOT NULL DEFAULT 'pending',
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_amount_npr + scholarship_amount_npr <= base_amount_npr),
  CHECK (net_amount_npr <= base_amount_npr)
);

-- Installment schedules attached to a student fee account.
CREATE TABLE public.fee_installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  fee_account_id uuid NOT NULL REFERENCES public.student_fee_accounts(id) ON DELETE CASCADE,
  installment_number integer NOT NULL CHECK (installment_number >= 1),
  label text NOT NULL CHECK (char_length(trim(label)) >= 1),
  amount_npr numeric(12,2) NOT NULL CHECK (amount_npr > 0),
  paid_amount_npr numeric(12,2) NOT NULL DEFAULT 0 CHECK (paid_amount_npr >= 0),
  due_date date NOT NULL,
  status public.installment_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fee_account_id, installment_number)
);

-- Payment ledger with idempotency and provider reference uniqueness.
CREATE TABLE public.fee_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  fee_account_id uuid NOT NULL REFERENCES public.student_fee_accounts(id) ON DELETE RESTRICT,
  installment_id uuid REFERENCES public.fee_installments(id) ON DELETE SET NULL,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount_npr numeric(12,2) NOT NULL CHECK (amount_npr > 0),
  currency text NOT NULL DEFAULT 'NPR' CHECK (currency = 'NPR'),
  method public.payment_method NOT NULL DEFAULT 'cash',
  status public.payment_status NOT NULL DEFAULT 'awaiting_verification',
  idempotency_key text NOT NULL CHECK (char_length(trim(idempotency_key)) >= 8),
  transaction_reference text,
  provider_txn_id text,
  provider_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  signature_verified boolean NOT NULL DEFAULT false,
  paid_at timestamptz NOT NULL DEFAULT now(),
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  rejection_reason text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, idempotency_key)
);

CREATE UNIQUE INDEX idx_fee_payments_provider_txn_unique
  ON public.fee_payments (institution_id, method, provider_txn_id)
  WHERE provider_txn_id IS NOT NULL;

-- Immutable payment receipts generated upon payment completion.
CREATE TABLE public.payment_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  payment_id uuid NOT NULL UNIQUE REFERENCES public.fee_payments(id) ON DELETE RESTRICT,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  receipt_number text NOT NULL,
  amount_npr numeric(12,2) NOT NULL CHECK (amount_npr > 0),
  currency text NOT NULL DEFAULT 'NPR' CHECK (currency = 'NPR'),
  issued_at timestamptz NOT NULL DEFAULT now(),
  issued_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (institution_id, receipt_number)
);

-- Refund requests and processed refund ledger.
CREATE TABLE public.fee_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  payment_id uuid NOT NULL REFERENCES public.fee_payments(id) ON DELETE RESTRICT,
  fee_account_id uuid NOT NULL REFERENCES public.student_fee_accounts(id) ON DELETE RESTRICT,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount_npr numeric(12,2) NOT NULL CHECK (amount_npr > 0),
  reason text NOT NULL CHECK (char_length(trim(reason)) >= 3),
  status public.refund_status NOT NULL DEFAULT 'requested',
  refund_reference text,
  requested_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  processed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Public-only gateway readiness configuration (no secrets stored in database client tables).
CREATE TABLE public.payment_gateway_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  provider public.gateway_provider NOT NULL,
  environment text NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
  merchant_code_label text,
  is_enabled boolean NOT NULL DEFAULT false,
  server_verified boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, provider)
);

-- Append-only financial audit ledger for compliance and reconciliation.
CREATE TABLE public.finance_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  action text NOT NULL,
  amount_npr numeric(12,2),
  previous_state jsonb,
  new_state jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Institution-scoped notices and announcements.
CREATE TABLE public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  body text NOT NULL CHECK (char_length(trim(body)) >= 2),
  audience public.notice_audience NOT NULL DEFAULT 'institution_all',
  target_class_id uuid REFERENCES public.academic_classes(id) ON DELETE SET NULL,
  status public.notice_status NOT NULL DEFAULT 'draft',
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  scheduled_for timestamptz,
  published_at timestamptz,
  expires_at timestamptz,
  attachment_name text,
  attachment_path text,
  attachment_url text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (audience <> 'class_specific' OR target_class_id IS NOT NULL)
);

-- Institution-scoped persistent messaging conversations.
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  subject text NOT NULL CHECK (char_length(trim(subject)) >= 2),
  conversation_type public.conversation_type NOT NULL DEFAULT 'direct_parent_teacher',
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.conversation_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_read_at timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, user_id)
);

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  body text NOT NULL CHECK (char_length(trim(body)) >= 1 AND char_length(body) <= 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Persistent user-scoped notifications with deduplication key.
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid REFERENCES public.institutions(id) ON DELETE CASCADE,
  recipient_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category public.notification_category NOT NULL DEFAULT 'announcement',
  title text NOT NULL CHECK (char_length(trim(title)) >= 1),
  body text NOT NULL CHECK (char_length(trim(body)) >= 1),
  action_url text,
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_notifications_dedupe_unique
  ON public.notifications (recipient_user_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;

-- Performance indexes for pagination, reporting, messaging, and notifications.
CREATE INDEX idx_fee_structures_inst ON public.fee_structures (institution_id, is_active);
CREATE INDEX idx_student_fee_accounts_inst_status ON public.student_fee_accounts (institution_id, status, due_date);
CREATE INDEX idx_student_fee_accounts_student ON public.student_fee_accounts (student_user_id, institution_id);
CREATE INDEX idx_fee_installments_account ON public.fee_installments (fee_account_id, installment_number);
CREATE INDEX idx_fee_payments_inst_status ON public.fee_payments (institution_id, status, paid_at DESC);
CREATE INDEX idx_fee_payments_student ON public.fee_payments (student_user_id, paid_at DESC);
CREATE INDEX idx_fee_refunds_inst ON public.fee_refunds (institution_id, status, created_at DESC);
CREATE INDEX idx_finance_audit_logs_inst ON public.finance_audit_logs (institution_id, created_at DESC);
CREATE INDEX idx_notices_inst_status ON public.notices (institution_id, status, published_at DESC);
CREATE INDEX idx_conversations_inst_last ON public.conversations (institution_id, last_message_at DESC);
CREATE INDEX idx_conv_participants_user ON public.conversation_participants (user_id, conversation_id);
CREATE INDEX idx_messages_conv_created ON public.messages (conversation_id, created_at ASC);
CREATE INDEX idx_notifications_recipient ON public.notifications (recipient_user_id, read_at, created_at DESC);

-- Authorization helper functions reusing Phase 02 helpers.
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_is_super_admin();
$$;

CREATE OR REPLACE FUNCTION public.can_manage_finance(target_institution_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin()
    OR public.user_has_institution_role(
      target_institution_id,
      ARRAY['institution_admin', 'accountant']::public.app_role[]
    );
$$;

CREATE OR REPLACE FUNCTION public.can_view_institution_finance(target_institution_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin()
    OR public.user_has_institution_role(
      target_institution_id,
      ARRAY['institution_admin', 'accountant', 'principal']::public.app_role[]
    );
$$;

CREATE OR REPLACE FUNCTION public.can_publish_notices(target_institution_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin()
    OR public.user_has_institution_role(
      target_institution_id,
      ARRAY['institution_admin', 'principal', 'academic_staff', 'teacher']::public.app_role[]
    );
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_member(target_conversation_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_participants cp
    WHERE cp.conversation_id = target_conversation_id
      AND cp.user_id = auth.uid()
  );
$$;

-- Helper recalculating student fee account status from net, paid, refunded, and due date.
CREATE OR REPLACE FUNCTION public.recalculate_fee_account_status(target_account_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_acc record;
  v_effective_paid numeric(12,2);
  v_new_status public.fee_account_status;
BEGIN
  SELECT * INTO v_acc FROM public.student_fee_accounts WHERE id = target_account_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  IF v_acc.status = 'cancelled' OR v_acc.status = 'waived' THEN
    RETURN;
  END IF;

  v_effective_paid := GREATEST(v_acc.paid_amount_npr - v_acc.refunded_amount_npr, 0);
  IF v_acc.net_amount_npr <= 0 OR v_effective_paid >= v_acc.net_amount_npr THEN
    v_new_status := 'paid';
  ELSIF v_effective_paid > 0 THEN
    v_new_status := 'partial';
  ELSIF v_acc.due_date IS NOT NULL AND v_acc.due_date < CURRENT_DATE THEN
    v_new_status := 'overdue';
  ELSE
    v_new_status := 'pending';
  END IF;

  UPDATE public.student_fee_accounts
  SET status = v_new_status, updated_at = now()
  WHERE id = target_account_id;
END;
$$;

-- Protect completed payments from tampering before update runs.
CREATE OR REPLACE FUNCTION public.protect_fee_payments_before_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status = 'completed' AND (
    NEW.amount_npr IS DISTINCT FROM OLD.amount_npr OR
    NEW.fee_account_id IS DISTINCT FROM OLD.fee_account_id OR
    NEW.student_user_id IS DISTINCT FROM OLD.student_user_id OR
    NEW.method IS DISTINCT FROM OLD.method OR
    NEW.idempotency_key IS DISTINCT FROM OLD.idempotency_key
  ) THEN
    RAISE EXCEPTION 'Completed payment ledger fields cannot be modified.';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_fee_payments_before_update
  BEFORE UPDATE ON public.fee_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_fee_payments_before_update();

-- Record append-only audit logs after every payment insert or update.
CREATE OR REPLACE FUNCTION public.audit_fee_payments_after_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.finance_audit_logs (
    institution_id,
    actor_user_id,
    entity_type,
    entity_id,
    action,
    amount_npr,
    previous_state,
    new_state
  ) VALUES (
    NEW.institution_id,
    auth.uid(),
    'fee_payment',
    NEW.id,
    TG_OP || '_' || NEW.status::text,
    NEW.amount_npr,
    CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE NULL END,
    to_jsonb(NEW)
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_audit_fee_payments_after_change
  AFTER INSERT OR UPDATE ON public.fee_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_fee_payments_after_change();

-- Keep conversation timestamp fresh whenever a new message arrives.
CREATE OR REPLACE FUNCTION public.touch_conversation_on_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.conversations
  SET last_message_at = NEW.created_at, updated_at = now()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_touch_conversation_on_message
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_conversation_on_message();

-- Transactional RPC: assign a fee structure to all actively enrolled students in a class.
CREATE OR REPLACE FUNCTION public.assign_fee_structure_to_class(
  p_fee_structure_id uuid,
  p_class_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fee record;
  v_inserted integer := 0;
BEGIN
  SELECT * INTO v_fee FROM public.fee_structures WHERE id = p_fee_structure_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Fee structure not found.';
  END IF;
  IF NOT public.can_manage_finance(v_fee.institution_id) THEN
    RAISE EXCEPTION 'Unauthorized to assign fees.';
  END IF;

  INSERT INTO public.student_fee_accounts (
    institution_id,
    student_user_id,
    fee_structure_id,
    academic_session_id,
    class_id,
    title,
    category,
    base_amount_npr,
    net_amount_npr,
    due_date,
    created_by
  )
  SELECT
    v_fee.institution_id,
    se.student_user_id,
    v_fee.id,
    v_fee.academic_session_id,
    p_class_id,
    v_fee.name,
    v_fee.category,
    v_fee.amount_npr,
    v_fee.amount_npr,
    v_fee.due_date,
    auth.uid()
  FROM public.student_enrollments se
  WHERE se.institution_id = v_fee.institution_id
    AND se.class_id = p_class_id
    AND se.status = 'active'
    AND NOT EXISTS (
      SELECT 1 FROM public.student_fee_accounts sfa
      WHERE sfa.institution_id = v_fee.institution_id
        AND sfa.fee_structure_id = v_fee.id
        AND sfa.student_user_id = se.student_user_id
        AND sfa.status <> 'cancelled'
    );

  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  INSERT INTO public.finance_audit_logs (
    institution_id, actor_user_id, entity_type, entity_id, action, amount_npr, new_state
  ) VALUES (
    v_fee.institution_id,
    auth.uid(),
    'fee_structure',
    v_fee.id,
    'BULK_ASSIGN_CLASS',
    v_fee.amount_npr,
    jsonb_build_object('class_id', p_class_id, 'assigned_count', v_inserted)
  );

  RETURN v_inserted;
END;
$$;

-- Transactional RPC: manually verify a pending payment, update balances, and issue receipt atomically.
CREATE OR REPLACE FUNCTION public.verify_manual_payment(
  p_payment_id uuid,
  p_approve boolean,
  p_rejection_reason text DEFAULT NULL
)
RETURNS public.fee_payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pay public.fee_payments;
  v_acc public.student_fee_accounts;
  v_receipt_no text;
BEGIN
  SELECT * INTO v_pay FROM public.fee_payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found.';
  END IF;
  IF NOT public.can_manage_finance(v_pay.institution_id) THEN
    RAISE EXCEPTION 'Unauthorized to verify payment.';
  END IF;
  IF v_pay.status NOT IN ('pending', 'awaiting_verification') THEN
    RAISE EXCEPTION 'Payment is already finalized with status %.', v_pay.status;
  END IF;

  IF NOT p_approve THEN
    UPDATE public.fee_payments
    SET
      status = 'rejected',
      rejection_reason = COALESCE(NULLIF(trim(p_rejection_reason), ''), 'Rejected by accountant'),
      verified_by = auth.uid(),
      verified_at = now()
    WHERE id = p_payment_id
    RETURNING * INTO v_pay;
    RETURN v_pay;
  END IF;

  SELECT * INTO v_acc FROM public.student_fee_accounts WHERE id = v_pay.fee_account_id FOR UPDATE;
  IF v_pay.amount_npr > (v_acc.balance_npr + 0.01) THEN
    RAISE EXCEPTION 'Payment amount exceeds remaining fee balance.';
  END IF;

  UPDATE public.fee_payments
  SET
    status = 'completed',
    verified_by = auth.uid(),
    verified_at = now()
  WHERE id = p_payment_id
  RETURNING * INTO v_pay;

  UPDATE public.student_fee_accounts
  SET paid_amount_npr = paid_amount_npr + v_pay.amount_npr
  WHERE id = v_pay.fee_account_id;

  IF v_pay.installment_id IS NOT NULL THEN
    UPDATE public.fee_installments
    SET
      paid_amount_npr = paid_amount_npr + v_pay.amount_npr,
      status = CASE
        WHEN paid_amount_npr + v_pay.amount_npr >= amount_npr THEN 'paid'::public.installment_status
        ELSE 'partial'::public.installment_status
      END,
      updated_at = now()
    WHERE id = v_pay.installment_id;
  END IF;

  PERFORM public.recalculate_fee_account_status(v_pay.fee_account_id);

  v_receipt_no := 'RCP-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(v_pay.id::text, '-', ''), 1, 8));

  INSERT INTO public.payment_receipts (
    institution_id, payment_id, student_user_id, receipt_number, amount_npr, issued_by, snapshot
  ) VALUES (
    v_pay.institution_id,
    v_pay.id,
    v_pay.student_user_id,
    v_receipt_no,
    v_pay.amount_npr,
    auth.uid(),
    jsonb_build_object(
      'fee_title', v_acc.title,
      'category', v_acc.category,
      'method', v_pay.method,
      'transaction_reference', v_pay.transaction_reference,
      'verified_at', now()
    )
  )
  ON CONFLICT (payment_id) DO NOTHING;

  INSERT INTO public.notifications (
    institution_id, recipient_user_id, category, title, body, action_url, dedupe_key
  ) VALUES (
    v_pay.institution_id,
    v_pay.student_user_id,
    'fee',
    'Payment Verified',
    'Your payment of NPR ' || v_pay.amount_npr::text || ' (' || v_receipt_no || ') has been verified.',
    '/dashboard/finance',
    'fee_payment_verified_' || v_pay.id::text
  )
  ON CONFLICT (recipient_user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING;

  RETURN v_pay;
END;
$$;

-- Transactional RPC: process a refund against a completed payment and update balances.
CREATE OR REPLACE FUNCTION public.process_fee_refund(
  p_payment_id uuid,
  p_amount_npr numeric,
  p_reason text,
  p_refund_reference text DEFAULT NULL
)
RETURNS public.fee_refunds
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pay public.fee_payments;
  v_already_refunded numeric(12,2);
  v_refund public.fee_refunds;
BEGIN
  SELECT * INTO v_pay FROM public.fee_payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found.';
  END IF;
  IF NOT public.can_manage_finance(v_pay.institution_id) THEN
    RAISE EXCEPTION 'Unauthorized to process refund.';
  END IF;
  IF v_pay.status <> 'completed' THEN
    RAISE EXCEPTION 'Only completed payments can be refunded.';
  END IF;

  SELECT COALESCE(SUM(amount_npr), 0) INTO v_already_refunded
  FROM public.fee_refunds
  WHERE payment_id = p_payment_id AND status IN ('approved', 'processed');

  IF p_amount_npr <= 0 OR (v_already_refunded + p_amount_npr) > v_pay.amount_npr THEN
    RAISE EXCEPTION 'Refund amount exceeds refundable balance.';
  END IF;

  INSERT INTO public.fee_refunds (
    institution_id, payment_id, fee_account_id, student_user_id,
    amount_npr, reason, status, refund_reference, requested_by, processed_by, processed_at
  ) VALUES (
    v_pay.institution_id, v_pay.id, v_pay.fee_account_id, v_pay.student_user_id,
    p_amount_npr, p_reason, 'processed', p_refund_reference, auth.uid(), auth.uid(), now()
  )
  RETURNING * INTO v_refund;

  UPDATE public.student_fee_accounts
  SET refunded_amount_npr = refunded_amount_npr + p_amount_npr
  WHERE id = v_pay.fee_account_id;

  IF (v_already_refunded + p_amount_npr) >= v_pay.amount_npr THEN
    UPDATE public.fee_payments SET status = 'refunded' WHERE id = p_payment_id;
  END IF;

  PERFORM public.recalculate_fee_account_status(v_pay.fee_account_id);

  INSERT INTO public.finance_audit_logs (
    institution_id, actor_user_id, entity_type, entity_id, action, amount_npr, new_state
  ) VALUES (
    v_pay.institution_id, auth.uid(), 'fee_refund', v_refund.id, 'REFUND_PROCESSED', p_amount_npr, to_jsonb(v_refund)
  );

  RETURN v_refund;
END;
$$;

-- Server-aggregated financial dashboard summary RPC.
CREATE OR REPLACE FUNCTION public.get_institution_finance_summary(target_institution_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_billed numeric(14,2) := 0;
  v_total_collected numeric(14,2) := 0;
  v_total_outstanding numeric(14,2) := 0;
  v_total_refunded numeric(14,2) := 0;
  v_pending_verifications integer := 0;
  v_overdue_accounts integer := 0;
  v_category_breakdown jsonb := '[]'::jsonb;
BEGIN
  IF NOT public.can_view_institution_finance(target_institution_id) THEN
    RAISE EXCEPTION 'Unauthorized to view institution financial summary.';
  END IF;

  SELECT
    COALESCE(SUM(net_amount_npr), 0),
    COALESCE(SUM(paid_amount_npr), 0),
    COALESCE(SUM(balance_npr), 0),
    COALESCE(SUM(refunded_amount_npr), 0),
    COUNT(*) FILTER (WHERE status = 'overdue')
  INTO v_total_billed, v_total_collected, v_total_outstanding, v_total_refunded, v_overdue_accounts
  FROM public.student_fee_accounts
  WHERE institution_id = target_institution_id
    AND status <> 'cancelled';

  SELECT COUNT(*) INTO v_pending_verifications
  FROM public.fee_payments
  WHERE institution_id = target_institution_id
    AND status IN ('pending', 'awaiting_verification');

  SELECT COALESCE(jsonb_agg(jsonb_build_object('label', category::text, 'value', total)), '[]'::jsonb)
  INTO v_category_breakdown
  FROM (
    SELECT category, SUM(net_amount_npr) AS total
    FROM public.student_fee_accounts
    WHERE institution_id = target_institution_id AND status <> 'cancelled'
    GROUP BY category
    ORDER BY total DESC
  ) t;

  RETURN jsonb_build_object(
    'currency', 'NPR',
    'total_billed_npr', v_total_billed,
    'total_collected_npr', v_total_collected,
    'total_outstanding_npr', v_total_outstanding,
    'total_refunded_npr', v_total_refunded,
    'pending_verifications', v_pending_verifications,
    'overdue_accounts', v_overdue_accounts,
    'category_breakdown', v_category_breakdown
  );
END;
$$;

-- Enable Row Level Security on every Phase 07 table.
ALTER TABLE public.fee_structures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_fee_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_gateway_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Fee catalog policies.
CREATE POLICY fee_structures_select ON public.fee_structures
  FOR SELECT USING (public.user_belongs_to_institution(institution_id) OR public.is_super_admin());
CREATE POLICY fee_structures_manage ON public.fee_structures
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY fee_discounts_select ON public.fee_discounts
  FOR SELECT USING (public.can_view_institution_finance(institution_id));
CREATE POLICY fee_discounts_manage ON public.fee_discounts
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY scholarships_select ON public.scholarships
  FOR SELECT USING (public.user_belongs_to_institution(institution_id) OR public.is_super_admin());
CREATE POLICY scholarships_manage ON public.scholarships
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY student_scholarships_select ON public.student_scholarships
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
  );
CREATE POLICY student_scholarships_manage ON public.student_scholarships
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

-- Student fee account policies (strictly read-only for students & linked parents).
CREATE POLICY student_fee_accounts_select ON public.student_fee_accounts
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
  );
CREATE POLICY student_fee_accounts_manage ON public.student_fee_accounts
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY fee_installments_select ON public.fee_installments
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR EXISTS (
      SELECT 1 FROM public.student_fee_accounts sfa
      WHERE sfa.id = fee_installments.fee_account_id
        AND (sfa.student_user_id = auth.uid() OR public.parent_linked_to_student(sfa.student_user_id))
    )
  );
CREATE POLICY fee_installments_manage ON public.fee_installments
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

-- Payment ledger policies (students/parents can view only; accountants/admins record & verify).
CREATE POLICY fee_payments_select ON public.fee_payments
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
  );
CREATE POLICY fee_payments_insert ON public.fee_payments
  FOR INSERT WITH CHECK (public.can_manage_finance(institution_id));
CREATE POLICY fee_payments_update ON public.fee_payments
  FOR UPDATE USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY payment_receipts_select ON public.payment_receipts
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
  );
CREATE POLICY payment_receipts_insert ON public.payment_receipts
  FOR INSERT WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY fee_refunds_select ON public.fee_refunds
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
  );
CREATE POLICY fee_refunds_manage ON public.fee_refunds
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY payment_gateway_configs_select ON public.payment_gateway_configs
  FOR SELECT USING (public.can_view_institution_finance(institution_id));
CREATE POLICY payment_gateway_configs_manage ON public.payment_gateway_configs
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

-- Append-only financial audit log policies.
CREATE POLICY finance_audit_logs_select ON public.finance_audit_logs
  FOR SELECT USING (public.can_view_institution_finance(institution_id));
CREATE POLICY finance_audit_logs_insert ON public.finance_audit_logs
  FOR INSERT WITH CHECK (public.can_manage_finance(institution_id));

-- Notice audience-scoped policies.
CREATE POLICY notices_select ON public.notices
  FOR SELECT USING (
    public.can_publish_notices(institution_id)
    OR (
      status = 'published'
      AND (scheduled_for IS NULL OR scheduled_for <= now())
      AND public.user_belongs_to_institution(institution_id)
      AND (
        audience = 'institution_all'
        OR (audience = 'teachers' AND public.user_has_institution_role(institution_id, ARRAY['teacher']::public.app_role[]))
        OR (audience = 'students' AND public.user_has_institution_role(institution_id, ARRAY['student']::public.app_role[]))
        OR (audience = 'parents' AND public.user_has_institution_role(institution_id, ARRAY['parent']::public.app_role[]))
        OR audience = 'class_specific'
      )
    )
  );
CREATE POLICY notices_manage ON public.notices
  FOR ALL USING (public.can_publish_notices(institution_id))
  WITH CHECK (public.can_publish_notices(institution_id));

-- Private conversation & message policies.
CREATE POLICY conversations_select ON public.conversations
  FOR SELECT USING (
    public.is_conversation_member(id)
    OR created_by = auth.uid()
    OR public.is_super_admin()
  );
CREATE POLICY conversations_insert ON public.conversations
  FOR INSERT WITH CHECK (
    created_by = auth.uid()
    AND public.user_belongs_to_institution(institution_id)
  );
CREATE POLICY conversations_update ON public.conversations
  FOR UPDATE USING (public.is_conversation_member(id) OR public.is_super_admin());

CREATE POLICY conv_participants_select ON public.conversation_participants
  FOR SELECT USING (public.is_conversation_member(conversation_id) OR user_id = auth.uid() OR public.is_super_admin());
CREATE POLICY conv_participants_insert ON public.conversation_participants
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_participants.conversation_id
        AND c.created_by = auth.uid()
    )
  );
CREATE POLICY conv_participants_update_self ON public.conversation_participants
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY messages_select ON public.messages
  FOR SELECT USING (public.is_conversation_member(conversation_id) OR public.is_super_admin());
CREATE POLICY messages_insert ON public.messages
  FOR INSERT WITH CHECK (
    sender_user_id = auth.uid()
    AND public.is_conversation_member(conversation_id)
  );

-- User-scoped notifications policies.
CREATE POLICY notifications_select_self ON public.notifications
  FOR SELECT USING (recipient_user_id = auth.uid());
CREATE POLICY notifications_update_self ON public.notifications
  FOR UPDATE USING (recipient_user_id = auth.uid())
  WITH CHECK (recipient_user_id = auth.uid());
CREATE POLICY notifications_insert_staff ON public.notifications
  FOR INSERT WITH CHECK (
    public.is_super_admin()
    OR (
      institution_id IS NOT NULL
      AND (public.can_publish_notices(institution_id) OR public.can_manage_finance(institution_id))
    )
  );

-- Enable Supabase Realtime replication idempotently for messages and notifications.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END;
$$;

-- =============================================================================
-- SECTION 7/8: Phase 07 — Finance Demo Mode Hardening (Non-destructive Lockdown)
-- Source: supabase/migrations/0007_phase07_finance_demo_guard.sql
-- =============================================================================

-- Phase 07 Demo Mode Hardening (Non-destructive).
-- Preserves all existing financial tables and historical records while disabling gateway configuration access
-- and preventing accidental live payment or refund RPC execution from client roles.

-- Lock down legacy gateway configuration table without dropping rows or schema.
REVOKE ALL ON TABLE public.payment_gateway_configs FROM anon, authenticated;

DROP POLICY IF EXISTS payment_gateway_configs_select ON public.payment_gateway_configs;
DROP POLICY IF EXISTS payment_gateway_configs_manage ON public.payment_gateway_configs;

CREATE POLICY payment_gateway_configs_disabled ON public.payment_gateway_configs
  FOR ALL USING (false)
  WITH CHECK (false);

-- Disable client invocation of real financial payment/refund mutation RPCs in Demo Mode.
REVOKE EXECUTE ON FUNCTION public.assign_fee_structure_to_class(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.verify_manual_payment(uuid, boolean, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.process_fee_refund(uuid, numeric, text, text) FROM PUBLIC, anon, authenticated;

-- Prevent direct client writes to payment ledger and refund tables while keeping existing rows readable by authorized roles.
DROP POLICY IF EXISTS fee_payments_insert ON public.fee_payments;
DROP POLICY IF EXISTS fee_payments_update ON public.fee_payments;
DROP POLICY IF EXISTS payment_receipts_insert ON public.payment_receipts;
DROP POLICY IF EXISTS fee_refunds_manage ON public.fee_refunds;

-- =============================================================================
-- SECTION 8/8: Phase 08 — Security Audit Fixes, RLS Hardening, Audit Triggers & Search Indexes
-- Source: supabase/migrations/0008_phase08_security_audit_fixes.sql
-- =============================================================================

-- Phase 08: Security Hardening, Audit Log Triggers, Scoped Notice RLS, and Search Indexes
-- Non-destructive incremental migration safe to apply on top of Phases 01-07.

-- Ensure public.is_super_admin() alias exists for all RLS policies.
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_is_super_admin();
$$;

-- Tighten conversations UPDATE policy with an explicit WITH CHECK guard preventing institution reassignment.
DROP POLICY IF EXISTS conversations_update ON public.conversations;
CREATE POLICY conversations_update ON public.conversations
  FOR UPDATE
  USING (public.is_conversation_member(id) OR public.is_super_admin())
  WITH CHECK (public.is_conversation_member(id) OR public.is_super_admin());

-- Tighten notices SELECT policy so class_specific notices scope strictly to enrolled students and linked parents.
DROP POLICY IF EXISTS notices_select ON public.notices;
CREATE POLICY notices_select ON public.notices
  FOR SELECT USING (
    public.can_publish_notices(institution_id)
    OR (
      status = 'published'
      AND (scheduled_for IS NULL OR scheduled_for <= now())
      AND public.user_belongs_to_institution(institution_id)
      AND (
        audience = 'institution_all'
        OR (audience = 'teachers' AND public.user_has_institution_role(institution_id, ARRAY['teacher']::public.app_role[]))
        OR (audience = 'students' AND public.user_has_institution_role(institution_id, ARRAY['student']::public.app_role[]))
        OR (audience = 'parents' AND public.user_has_institution_role(institution_id, ARRAY['parent']::public.app_role[]))
        OR (
          audience = 'class_specific'
          AND target_class_id IS NOT NULL
          AND (
            public.user_has_institution_role(
              institution_id,
              ARRAY['institution_admin', 'principal', 'academic_staff', 'teacher', 'accountant']::public.app_role[]
            )
            OR EXISTS (
              SELECT 1
              FROM public.student_enrollments se
              WHERE se.class_id = notices.target_class_id
                AND se.institution_id = notices.institution_id
                AND se.status = 'active'
                AND (
                  se.student_user_id = auth.uid()
                  OR public.parent_linked_to_student(se.student_user_id)
                )
            )
          )
        )
      )
    )
  );

-- Audit trigger: capture profile role and account_status transitions into activity_logs.
CREATE OR REPLACE FUNCTION public.audit_profile_privilege_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_institution_id uuid;
BEGIN
  IF (NEW.primary_role IS NOT DISTINCT FROM OLD.primary_role)
     AND (NEW.account_status IS NOT DISTINCT FROM OLD.account_status) THEN
    RETURN NEW;
  END IF;

  SELECT im.institution_id INTO v_institution_id
  FROM public.institution_memberships im
  WHERE im.user_id = NEW.id AND im.status = 'active'
  ORDER BY im.created_at ASC
  LIMIT 1;

  IF NEW.primary_role IS DISTINCT FROM OLD.primary_role THEN
    INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
    VALUES (
      v_institution_id,
      auth.uid(),
      'profile.role_updated',
      'profile',
      NEW.id,
      'Changed role for ' || COALESCE(NULLIF(NEW.full_name, ''), NEW.email) || ': ' || OLD.primary_role::text || ' -> ' || NEW.primary_role::text
    );
  END IF;

  IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
    VALUES (
      v_institution_id,
      auth.uid(),
      'profile.status_updated',
      'profile',
      NEW.id,
      'Updated account status for ' || COALESCE(NULLIF(NEW.full_name, ''), NEW.email) || ': ' || OLD.account_status::text || ' -> ' || NEW.account_status::text
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_profile_privilege_changes ON public.profiles;
CREATE TRIGGER trg_audit_profile_privilege_changes
  AFTER UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_profile_privilege_changes();

-- Audit trigger: capture institution membership assignments and status changes.
CREATE OR REPLACE FUNCTION public.audit_membership_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
    VALUES (
      NEW.institution_id,
      auth.uid(),
      'membership.created',
      'institution_membership',
      NEW.id,
      'Assigned membership role ' || NEW.role_key::text || ' (' || NEW.status::text || ')'
    );
    RETURN NEW;
  END IF;

  IF (NEW.role_key IS DISTINCT FROM OLD.role_key) OR (NEW.status IS DISTINCT FROM OLD.status) THEN
    INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
    VALUES (
      NEW.institution_id,
      auth.uid(),
      'membership.updated',
      'institution_membership',
      NEW.id,
      'Updated membership role=' || NEW.role_key::text || ', status=' || NEW.status::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_membership_changes ON public.institution_memberships;
CREATE TRIGGER trg_audit_membership_changes
  AFTER INSERT OR UPDATE ON public.institution_memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_membership_changes();

-- Audit trigger: record subject creations/updates in activity_logs alongside sessions/departments/classes.
DROP TRIGGER IF EXISTS trg_log_subjects ON public.subjects;
CREATE TRIGGER trg_log_subjects
  AFTER INSERT OR UPDATE ON public.subjects
  FOR EACH ROW
  EXECUTE FUNCTION public.log_academic_structure_activity();

-- Audit trigger: record examination lifecycle transitions in activity_logs as well as exam_audit_logs.
CREATE OR REPLACE FUNCTION public.audit_exam_lifecycle_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
    VALUES (NEW.institution_id, auth.uid(), 'exam.created', 'examination', NEW.id, 'Created examination: ' || NEW.name);
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.activity_logs (institution_id, actor_user_id, action_type, entity_type, entity_id, summary)
    VALUES (
      NEW.institution_id,
      auth.uid(),
      'exam.' || NEW.status::text,
      'examination',
      NEW.id,
      'Examination "' || NEW.name || '" status: ' || OLD.status::text || ' -> ' || NEW.status::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_exam_lifecycle_activity ON public.examinations;
CREATE TRIGGER trg_audit_exam_lifecycle_activity
  AFTER INSERT OR UPDATE ON public.examinations
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_exam_lifecycle_activity();

-- Helpful B-tree indexes for institution-scoped centralized platform search.
CREATE INDEX IF NOT EXISTS idx_profiles_full_name_lower ON public.profiles (lower(full_name));
CREATE INDEX IF NOT EXISTS idx_subjects_institution_name ON public.subjects (institution_id, lower(name));
CREATE INDEX IF NOT EXISTS idx_lms_courses_institution_title ON public.lms_courses (institution_id, lower(title));
CREATE INDEX IF NOT EXISTS idx_lms_assignments_institution_title ON public.lms_assignments (institution_id, lower(title));
CREATE INDEX IF NOT EXISTS idx_examinations_institution_name ON public.examinations (institution_id, lower(name));
CREATE INDEX IF NOT EXISTS idx_notices_institution_title ON public.notices (institution_id, lower(title));
CREATE INDEX IF NOT EXISTS idx_activity_logs_institution_created ON public.activity_logs (institution_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 0009_phase09_auth_inquiries_hardening.sql
-- -----------------------------------------------------------------------------
-- =============================================================================
-- Migration 0009: Google OAuth Profile Sync & Persistent Institution Inquiries
-- Additive and non-destructive: preserves all existing tables, rows, and policies.
-- =============================================================================

-- 1. Upgrade handle_new_user() to support Google OAuth profile metadata safely
-- while strictly locking initial role to 'student' and status to 'pending'.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe_name text;
  safe_avatar text;
BEGIN
  safe_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'name'), ''),
    split_part(COALESCE(NEW.email, ''), '@', 1)
  );
  IF safe_name IS NULL OR char_length(safe_name) < 2 THEN
    safe_name := 'User';
  END IF;

  safe_avatar := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'avatar_url'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'picture'), '')
  );
  IF safe_avatar IS NOT NULL AND safe_avatar !~ '^https://' THEN
    safe_avatar := NULL;
  END IF;

  INSERT INTO public.profiles (id, email, full_name, avatar_url, primary_role, account_status)
  VALUES (NEW.id, NEW.email, safe_name, safe_avatar, 'student', 'pending')
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- 2. Persistent public institution inquiry table (write-only dropbox for visitors,
-- full management strictly restricted to active super administrators).
CREATE TABLE IF NOT EXISTS public.institution_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2 AND char_length(full_name) <= 120),
  institution_name text NOT NULL CHECK (char_length(trim(institution_name)) >= 2 AND char_length(institution_name) <= 160),
  email text NOT NULL CHECK (
    char_length(trim(email)) >= 5
    AND char_length(email) <= 254
    AND email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'
  ),
  phone text CHECK (
    phone IS NULL
    OR (char_length(trim(phone)) = 0)
    OR phone ~ '^[+\d\s\-()]{7,20}$'
  ),
  role text NOT NULL CHECK (role IN ('administrator', 'teacher', 'student', 'parent')),
  message text NOT NULL CHECK (char_length(trim(message)) >= 10 AND char_length(message) <= 2000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'contacted', 'archived')),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_institution_inquiries_status_created
  ON public.institution_inquiries (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_institution_inquiries_updated_at ON public.institution_inquiries;
CREATE TRIGGER trg_institution_inquiries_updated_at
  BEFORE UPDATE ON public.institution_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.institution_inquiries ENABLE ROW LEVEL SECURITY;

-- Public & signed-in visitors may only insert new inquiries without spoofing review fields.
DROP POLICY IF EXISTS institution_inquiries_insert_public ON public.institution_inquiries;
CREATE POLICY institution_inquiries_insert_public
  ON public.institution_inquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

-- Only active super administrators can read, update, or delete submitted inquiries.
DROP POLICY IF EXISTS institution_inquiries_select_super_admin ON public.institution_inquiries;
CREATE POLICY institution_inquiries_select_super_admin
  ON public.institution_inquiries
  FOR SELECT
  TO authenticated
  USING (public.current_user_is_super_admin());

DROP POLICY IF EXISTS institution_inquiries_update_super_admin ON public.institution_inquiries;
CREATE POLICY institution_inquiries_update_super_admin
  ON public.institution_inquiries
  FOR UPDATE
  TO authenticated
  USING (public.current_user_is_super_admin())
  WITH CHECK (public.current_user_is_super_admin());

DROP POLICY IF EXISTS institution_inquiries_delete_super_admin ON public.institution_inquiries;
CREATE POLICY institution_inquiries_delete_super_admin
  ON public.institution_inquiries
  FOR DELETE
  TO authenticated
  USING (public.current_user_is_super_admin());

-- -----------------------------------------------------------------------------
-- 0010_phase10_google_profile_backfill.sql
-- -----------------------------------------------------------------------------
-- =============================================================================
-- Migration 0010: Google OAuth Identity Sync, Safe Profile RPC & Backfill
-- Additive and non-destructive: preserves all existing tables, users, roles,
-- and customized profile fields while repairing missing profile rows.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
  v_given text;
  v_family text;
  v_combined_name text;
  safe_name text;
  safe_avatar text;
BEGIN
  v_email := lower(NULLIF(trim(COALESCE(NEW.email, NEW.raw_user_meta_data ->> 'email', '')), ''));
  IF v_email IS NULL THEN
    v_email := NEW.id::text || '@users.local';
  END IF;

  v_given := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'given_name', '')), '');
  v_family := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'family_name', '')), '');
  v_combined_name := NULLIF(trim(concat_ws(' ', v_given, v_family)), '');

  safe_name := COALESCE(
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), ''),
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'name', '')), ''),
    v_combined_name,
    NULLIF(trim(split_part(v_email, '@', 1)), '')
  );
  IF safe_name IS NULL OR char_length(safe_name) < 2 THEN
    safe_name := 'Student Member';
  END IF;

  safe_avatar := COALESCE(
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', '')), ''),
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'picture', '')), '')
  );
  IF safe_avatar IS NOT NULL AND safe_avatar !~ '^https://' THEN
    safe_avatar := NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = NEW.id)
     AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE lower(p.email) = v_email) THEN
    INSERT INTO public.profiles (id, email, full_name, avatar_url, primary_role, account_status)
    VALUES (NEW.id, v_email, left(safe_name, 120), safe_avatar, 'student', 'pending')
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.ensure_own_profile()
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid;
  v_auth_email text;
  v_meta jsonb;
  v_given text;
  v_family text;
  v_combined_name text;
  v_meta_name text;
  v_meta_avatar text;
  v_profile public.profiles;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to initialize profile.';
  END IF;

  SELECT
    lower(NULLIF(trim(COALESCE(u.email, u.raw_user_meta_data ->> 'email', '')), '')),
    COALESCE(u.raw_user_meta_data, '{}'::jsonb)
  INTO v_auth_email, v_meta
  FROM auth.users u
  WHERE u.id = v_uid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Authenticated user record was not found.';
  END IF;

  IF v_auth_email IS NULL THEN
    v_auth_email := v_uid::text || '@users.local';
  END IF;

  v_given := NULLIF(trim(COALESCE(v_meta ->> 'given_name', '')), '');
  v_family := NULLIF(trim(COALESCE(v_meta ->> 'family_name', '')), '');
  v_combined_name := NULLIF(trim(concat_ws(' ', v_given, v_family)), '');

  v_meta_name := COALESCE(
    NULLIF(trim(COALESCE(v_meta ->> 'full_name', '')), ''),
    NULLIF(trim(COALESCE(v_meta ->> 'name', '')), ''),
    v_combined_name,
    NULLIF(trim(split_part(v_auth_email, '@', 1)), '')
  );
  IF v_meta_name IS NULL OR char_length(v_meta_name) < 2 THEN
    v_meta_name := 'Student Member';
  END IF;
  v_meta_name := left(v_meta_name, 120);

  v_meta_avatar := COALESCE(
    NULLIF(trim(COALESCE(v_meta ->> 'avatar_url', '')), ''),
    NULLIF(trim(COALESCE(v_meta ->> 'picture', '')), '')
  );
  IF v_meta_avatar IS NOT NULL AND v_meta_avatar !~ '^https://' THEN
    v_meta_avatar := NULL;
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;

  IF NOT FOUND THEN
    IF EXISTS (SELECT 1 FROM public.profiles WHERE lower(email) = v_auth_email AND id <> v_uid) THEN
      RAISE EXCEPTION 'A profile already exists for this email address under a different user ID.';
    END IF;

    INSERT INTO public.profiles (id, email, full_name, avatar_url, primary_role, account_status)
    VALUES (v_uid, v_auth_email, v_meta_name, v_meta_avatar, 'student', 'pending')
    ON CONFLICT (id) DO NOTHING;

    SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  ELSE
    IF (
      v_profile.full_name IS NULL
      OR char_length(trim(v_profile.full_name)) < 2
      OR trim(v_profile.full_name) IN ('User', 'Account & Authorization')
    )
    OR ((v_profile.avatar_url IS NULL OR trim(v_profile.avatar_url) = '') AND v_meta_avatar IS NOT NULL) THEN
      UPDATE public.profiles
      SET
        full_name = CASE
          WHEN v_profile.full_name IS NULL
            OR char_length(trim(v_profile.full_name)) < 2
            OR trim(v_profile.full_name) IN ('User', 'Account & Authorization')
          THEN v_meta_name
          ELSE v_profile.full_name
        END,
        avatar_url = CASE
          WHEN (v_profile.avatar_url IS NULL OR trim(v_profile.avatar_url) = '') AND v_meta_avatar IS NOT NULL
          THEN v_meta_avatar
          ELSE v_profile.avatar_url
        END
      WHERE id = v_uid
      RETURNING * INTO v_profile;
    END IF;
  END IF;

  RETURN v_profile;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_own_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_own_profile() TO authenticated;

INSERT INTO public.profiles (id, email, full_name, avatar_url, primary_role, account_status)
SELECT
  u.id,
  COALESCE(
    lower(NULLIF(trim(COALESCE(u.email, u.raw_user_meta_data ->> 'email', '')), '')),
    u.id::text || '@users.local'
  ),
  left(
    CASE
      WHEN char_length(COALESCE(
        NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'full_name', '')), ''),
        NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'name', '')), ''),
        NULLIF(trim(concat_ws(' ', NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'given_name', '')), ''), NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'family_name', '')), ''))), ''),
        NULLIF(trim(split_part(COALESCE(u.email, ''), '@', 1)), ''),
        ''
      )) >= 2
      THEN COALESCE(
        NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'full_name', '')), ''),
        NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'name', '')), ''),
        NULLIF(trim(concat_ws(' ', NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'given_name', '')), ''), NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'family_name', '')), ''))), ''),
        NULLIF(trim(split_part(COALESCE(u.email, ''), '@', 1)), '')
      )
      ELSE 'Student Member'
    END,
    120
  ),
  CASE
    WHEN COALESCE(
      NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'avatar_url', '')), ''),
      NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'picture', '')), '')
    ) ~ '^https://'
    THEN COALESCE(
      NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'avatar_url', '')), ''),
      NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'picture', '')), '')
    )
    ELSE NULL
  END,
  'student',
  'pending'
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles p WHERE p.id = u.id
)
AND NOT EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE lower(p.email) = COALESCE(
    lower(NULLIF(trim(COALESCE(u.email, u.raw_user_meta_data ->> 'email', '')), '')),
    u.id::text || '@users.local'
  )
)
ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    id = auth.uid()
    AND primary_role = 'student'
    AND account_status = 'pending'
  );

-- =============================================================================
-- SECTION 11: Phase 11 — Live Manual Financial Ledger Activation
-- Source: supabase/migrations/0011_phase11_live_manual_finance.sql
-- =============================================================================

REVOKE ALL ON TABLE public.payment_gateway_configs FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS payment_gateway_configs_select ON public.payment_gateway_configs;
DROP POLICY IF EXISTS payment_gateway_configs_manage ON public.payment_gateway_configs;
DROP POLICY IF EXISTS payment_gateway_configs_disabled ON public.payment_gateway_configs;

CREATE POLICY payment_gateway_configs_disabled ON public.payment_gateway_configs
  FOR ALL USING (false)
  WITH CHECK (false);

CREATE OR REPLACE FUNCTION public.get_institution_finance_summary(target_institution_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_billed numeric(14,2) := 0;
  v_total_collected numeric(14,2) := 0;
  v_total_outstanding numeric(14,2) := 0;
  v_total_refunded numeric(14,2) := 0;
  v_pending_verifications integer := 0;
  v_overdue_accounts integer := 0;
  v_students_with_fee_records integer := 0;
  v_category_breakdown jsonb := '[]'::jsonb;
BEGIN
  IF NOT public.can_view_institution_finance(target_institution_id) THEN
    RAISE EXCEPTION 'Unauthorized to view institution financial summary.';
  END IF;

  SELECT
    COALESCE(SUM(net_amount_npr), 0),
    COALESCE(SUM(paid_amount_npr), 0),
    COALESCE(SUM(balance_npr), 0),
    COALESCE(SUM(refunded_amount_npr), 0),
    COUNT(*) FILTER (WHERE status = 'overdue'),
    COUNT(DISTINCT student_user_id)
  INTO
    v_total_billed,
    v_total_collected,
    v_total_outstanding,
    v_total_refunded,
    v_overdue_accounts,
    v_students_with_fee_records
  FROM public.student_fee_accounts
  WHERE institution_id = target_institution_id
    AND status <> 'cancelled';

  SELECT COUNT(*) INTO v_pending_verifications
  FROM public.fee_payments
  WHERE institution_id = target_institution_id
    AND status IN ('pending', 'awaiting_verification');

  SELECT COALESCE(jsonb_agg(jsonb_build_object('label', category::text, 'value', total)), '[]'::jsonb)
  INTO v_category_breakdown
  FROM (
    SELECT category, SUM(net_amount_npr) AS total
    FROM public.student_fee_accounts
    WHERE institution_id = target_institution_id AND status <> 'cancelled'
    GROUP BY category
    ORDER BY total DESC
  ) t;

  RETURN jsonb_build_object(
    'currency', 'NPR',
    'total_billed_npr', v_total_billed,
    'total_collected_npr', v_total_collected,
    'total_outstanding_npr', v_total_outstanding,
    'total_refunded_npr', v_total_refunded,
    'pending_verifications', v_pending_verifications,
    'overdue_accounts', v_overdue_accounts,
    'students_with_fee_records', v_students_with_fee_records,
    'category_breakdown', v_category_breakdown
  );
END;
$$;

REVOKE ALL ON FUNCTION public.assign_fee_structure_to_class(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_fee_structure_to_class(uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.verify_manual_payment(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_manual_payment(uuid, boolean, text) TO authenticated;

REVOKE ALL ON FUNCTION public.process_fee_refund(uuid, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_fee_refund(uuid, numeric, text, text) TO authenticated;

DROP POLICY IF EXISTS fee_payments_insert ON public.fee_payments;
DROP POLICY IF EXISTS fee_payments_insert_manual ON public.fee_payments;
CREATE POLICY fee_payments_insert_manual ON public.fee_payments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.can_manage_finance(institution_id)
    AND status IN ('pending', 'awaiting_verification')
  );

DROP POLICY IF EXISTS fee_payments_update ON public.fee_payments;
CREATE POLICY fee_payments_update ON public.fee_payments
  FOR UPDATE TO authenticated
  USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

DROP POLICY IF EXISTS payment_receipts_insert ON public.payment_receipts;
CREATE POLICY payment_receipts_insert ON public.payment_receipts
  FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_finance(institution_id));

DROP POLICY IF EXISTS fee_refunds_manage ON public.fee_refunds;
CREATE POLICY fee_refunds_manage ON public.fee_refunds
  FOR ALL TO authenticated
  USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

-- =============================================================================
-- Migration 0012: Profile Permissions, Isolated Self-Read RLS & Schema Repair
-- =============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT ON TABLE
  public.roles,
  public.permissions,
  public.role_permissions,
  public.institutions,
  public.institution_memberships,
  public.student_parent_links
TO authenticated;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS date_of_birth date,
  ADD COLUMN IF NOT EXISTS gender text,
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF to_regprocedure('public.current_user_is_super_admin()') IS NOT NULL THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.current_user_is_super_admin() TO authenticated';
  END IF;
  IF to_regprocedure('public.current_user_account_active()') IS NOT NULL THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.current_user_account_active() TO authenticated';
  END IF;
  IF to_regprocedure('public.user_belongs_to_institution(uuid)') IS NOT NULL THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.user_belongs_to_institution(uuid) TO authenticated';
  END IF;
  IF to_regprocedure('public.user_has_institution_role(uuid, public.app_role[])') IS NOT NULL THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.user_has_institution_role(uuid, public.app_role[]) TO authenticated';
  END IF;
  IF to_regprocedure('public.parent_linked_to_student(uuid)') IS NOT NULL THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.parent_linked_to_student(uuid) TO authenticated';
  END IF;
  IF to_regprocedure('public.admin_shares_institution_with_user(uuid)') IS NOT NULL THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.admin_shares_institution_with_user(uuid) TO authenticated';
  END IF;
  IF to_regprocedure('public.is_super_admin()') IS NOT NULL THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated';
  END IF;
  IF to_regprocedure('public.ensure_own_profile()') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.ensure_own_profile() FROM PUBLIC';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.ensure_own_profile() TO authenticated';
  END IF;
END $$;

DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    id = auth.uid()
    AND primary_role = 'student'
    AND account_status = 'pending'
  );

INSERT INTO public.profiles (id, email, full_name, avatar_url, primary_role, account_status)
SELECT
  u.id,
  COALESCE(
    lower(NULLIF(trim(COALESCE(u.email, u.raw_user_meta_data ->> 'email', '')), '')),
    u.id::text || '@users.local'
  ),
  left(
    CASE
      WHEN char_length(COALESCE(
        NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'full_name', '')), ''),
        NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'name', '')), ''),
        NULLIF(trim(concat_ws(' ', NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'given_name', '')), ''), NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'family_name', '')), ''))), ''),
        NULLIF(trim(split_part(COALESCE(u.email, ''), '@', 1)), ''),
        ''
      )) >= 2
      THEN COALESCE(
        NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'full_name', '')), ''),
        NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'name', '')), ''),
        NULLIF(trim(concat_ws(' ', NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'given_name', '')), ''), NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'family_name', '')), ''))), ''),
        NULLIF(trim(split_part(COALESCE(u.email, ''), '@', 1)), '')
      )
      ELSE 'Student Member'
    END,
    120
  ),
  CASE
    WHEN COALESCE(
      NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'avatar_url', '')), ''),
      NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'picture', '')), '')
    ) ~ '^https://'
    THEN COALESCE(
      NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'avatar_url', '')), ''),
      NULLIF(trim(COALESCE(u.raw_user_meta_data ->> 'picture', '')), '')
    )
    ELSE NULL
  END,
  'student',
  'pending'
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles p WHERE p.id = u.id
)
AND NOT EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE lower(p.email) = COALESCE(
    lower(NULLIF(trim(COALESCE(u.email, u.raw_user_meta_data ->> 'email', '')), '')),
    u.id::text || '@users.local'
  )
)
ON CONFLICT DO NOTHING;

NOTIFY pgrst, 'reload schema';


