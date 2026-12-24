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
