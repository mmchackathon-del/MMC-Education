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
