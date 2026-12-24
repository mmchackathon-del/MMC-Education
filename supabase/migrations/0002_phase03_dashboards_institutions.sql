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
