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
