-- =============================================================================
-- Migration 0012: Profile Permissions, Isolated Self-Read RLS & Schema Repair
-- Additive & non-destructive: preserves all existing users, roles, and data
-- while fixing schema/table/function privileges and decoupled self-read RLS.
-- =============================================================================

-- 1. Ensure schema usage and explicit authenticated table privileges exist.
-- Keeps Row Level Security strictly enabled on every table.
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

-- 2. Ensure all expected profile columns exist if an older profiles table existed.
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

-- 3. Grant EXECUTE on RLS helper functions evaluated during profile/membership queries.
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

-- 4. Decouple self-profile SELECT into its own permissive policy so own-profile reads
-- depend solely on id = auth.uid(), while preserving scoped admin/parent read access.
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Ensure self-insert and self/admin update policies exist cleanly without disabling RLS.
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    id = auth.uid()
    AND primary_role = 'student'
    AND account_status = 'pending'
  );

-- 5. Idempotent non-destructive backfill for any existing auth.users lacking a profile row.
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

-- Refresh PostgREST schema cache so newly granted columns/RPCs are immediately visible.
NOTIFY pgrst, 'reload schema';
