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
