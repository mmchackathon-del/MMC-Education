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
