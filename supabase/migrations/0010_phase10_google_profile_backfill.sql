-- =============================================================================
-- Migration 0010: Google OAuth Identity Sync, Safe Profile RPC & Backfill
-- Additive and non-destructive: preserves all existing tables, users, roles,
-- and customized profile fields while repairing missing profile rows.
-- =============================================================================

-- 1. Upgrade handle_new_user() to handle full Google OAuth metadata safely
-- (full_name, name, given_name + family_name, avatar_url, picture) and avoid
-- crashing auth signups on missing metadata or edge-case emails.
-- Never grants elevated roles: always forces 'student' and 'pending'.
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

-- 2. Server-verified self-healing RPC allowing an authenticated user to
-- initialize their missing public.profiles row directly from auth.users
-- without ever allowing role escalation, email spoofing, or overwriting edits.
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
    -- Fill only missing or placeholder profile metadata; preserve user-edited values and server roles.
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

-- 3. Idempotent non-destructive backfill for any existing auth.users lacking a profile row.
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

-- 4. Least-privilege client INSERT fallback policy allowing authenticated users
-- to initialize only their own pending student row if RPC migration lags.
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    id = auth.uid()
    AND primary_role = 'student'
    AND account_status = 'pending'
  );

