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
