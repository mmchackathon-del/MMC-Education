// Module imports and dependencies.
import type { AuthTranslations } from '../locales/auth';
import type {
  AccountStatus,
  AppRole,
  ProfileFailureKind,
  ProfileLoadErrorDetail,
  UserProfile,
} from '../types';

/**
 * Minimal Supabase Auth user shape accepted by pure identity helpers.
 */
export interface AuthUserLike {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
}

/**
 * Normalized identity extracted strictly from the verified Supabase Auth session/user.
 */
export interface ResolvedAuthIdentity {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  emailVerified: boolean;
}

/**
 * Display-ready identity merging verified DB profile state with live Supabase Auth user metadata.
 * Authorization fields (`role`, `accountStatus`) are strictly DB-derived and never read from metadata.
 */
export interface DisplayIdentity {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: AppRole | null;
  accountStatus: AccountStatus | null;
  emailVerified: boolean;
}

const PLACEHOLDER_NAMES = new Set(['user', 'account & authorization', 'name@institution.edu.np']);

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Validates that an external avatar URL uses HTTPS strictly.
 */
export function normalizeHttpsAvatarUrl(raw: unknown): string | null {
  const value = nonEmptyString(raw);
  if (!value) {
    return null;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function isPlaceholderName(name: string | null): boolean {
  if (!name) {
    return true;
  }
  return PLACEHOLDER_NAMES.has(name.trim().toLowerCase());
}

/**
 * Extracts verified identity attributes (UUID, email, Google/signup full name, HTTPS avatar)
 * directly from a Supabase Auth user object without ever using demo identities.
 */
export function extractAuthUserIdentity(
  user: AuthUserLike | null | undefined
): ResolvedAuthIdentity | null {
  if (!user || !user.id) {
    return null;
  }
  const meta = user.user_metadata ?? {};
  const email = (
    nonEmptyString(user.email) ??
    nonEmptyString(meta.email) ??
    ''
  ).toLowerCase();

  const given = nonEmptyString(meta.given_name);
  const family = nonEmptyString(meta.family_name);
  const combined = [given, family].filter(Boolean).join(' ').trim() || null;
  const emailPrefix = email.includes('@') ? nonEmptyString(email.split('@')[0]) : null;

  const fullName =
    nonEmptyString(meta.full_name) ??
    nonEmptyString(meta.name) ??
    combined ??
    emailPrefix ??
    email;

  const avatarUrl =
    normalizeHttpsAvatarUrl(meta.avatar_url) ?? normalizeHttpsAvatarUrl(meta.picture);

  return {
    id: user.id,
    email,
    fullName,
    avatarUrl,
    emailVerified: Boolean(user.email_confirmed_at),
  };
}

/**
 * Merges DB profile fields with verified Supabase Auth user metadata for UI display.
 * User-edited profile values always win over OAuth metadata; authorization fields come solely from DB.
 */
export function deriveDisplayIdentity(
  profile: UserProfile | null | undefined,
  user: AuthUserLike | null | undefined
): DisplayIdentity | null {
  const authIdentity = extractAuthUserIdentity(user);
  if (!profile && !authIdentity) {
    return null;
  }

  const profileEmail = nonEmptyString(profile?.email);
  const email = profileEmail ?? authIdentity?.email ?? '';

  const profileName = nonEmptyString(profile?.full_name);
  const fullName =
    profileName && !isPlaceholderName(profileName)
      ? profileName
      : nonEmptyString(authIdentity?.fullName) ?? email;

  const avatarUrl =
    normalizeHttpsAvatarUrl(profile?.avatar_url) ?? authIdentity?.avatarUrl ?? null;

  return {
    id: profile?.id ?? authIdentity?.id ?? '',
    email,
    fullName,
    avatarUrl,
    role: profile?.primary_role ?? null,
    accountStatus: profile?.account_status ?? null,
    emailVerified: authIdentity?.emailVerified ?? false,
  };
}

/**
 * Keeps only short, non-sensitive Postgres/PostgREST error codes (e.g., 42501, PGRST205).
 */
export function sanitizeSafeErrorCode(rawCode: unknown): string | undefined {
  if (typeof rawCode !== 'string') {
    return undefined;
  }
  const upper = rawCode.trim().toUpperCase();
  return /^[A-Z0-9_]{2,24}$/.test(upper) ? upper : undefined;
}

/**
 * Classifies any Supabase/PostgREST/network error into one of the safe diagnostic categories
 * without leaking secrets, keys, connection strings, or raw SQL messages.
 */
export function classifyProfileError(
  error: unknown,
  options?: { rpcName?: string }
): ProfileLoadErrorDetail {
  if (!error || typeof error !== 'object') {
    return { kind: 'unknown' };
  }

  const errObj = error as {
    code?: unknown;
    message?: unknown;
    details?: unknown;
    hint?: unknown;
    status?: unknown;
    name?: unknown;
    failureKind?: unknown;
  };

  // Preserve already-classified ProfileServiceError payloads.
  if (typeof errObj.failureKind === 'string') {
    return {
      kind: errObj.failureKind as ProfileFailureKind,
      code: sanitizeSafeErrorCode(errObj.code),
      status: typeof errObj.status === 'number' ? errObj.status : undefined,
    };
  }

  const code = sanitizeSafeErrorCode(errObj.code);
  const status = typeof errObj.status === 'number' ? errObj.status : undefined;
  const msg = [errObj.message, errObj.details, errObj.hint]
    .filter((part): part is string => typeof part === 'string' && part.length > 0)
    .join(' ')
    .toLowerCase();
  const name = typeof errObj.name === 'string' ? errObj.name.toLowerCase() : '';
  const rpcName = options?.rpcName?.toLowerCase();

  // 1. Missing RPC function (for ensure_own_profile fallback/migration check)
  if (
    rpcName &&
    (code === '42883' ||
      code === 'PGRST202' ||
      (msg.includes(rpcName) && msg.includes('could not find')) ||
      (msg.includes('function') && msg.includes('does not exist')))
  ) {
    return { kind: 'missing_rpc', code, status };
  }

  // 2. Invalid Supabase configuration (bad URL, missing/invalid/secret API key)
  if (
    msg.includes('invalid api key') ||
    msg.includes('no api key found') ||
    msg.includes('apikey') ||
    msg.includes('invalid supabase') ||
    msg.includes('err_name_not_resolved') ||
    msg.includes('failed to construct') ||
    (status === 401 && msg.includes('key'))
  ) {
    return { kind: 'invalid_config', code, status };
  }

  // 3. Authentication or JWT session problems
  if (
    code === 'PGRST301' ||
    code === 'PGRST302' ||
    code === 'PGRST303' ||
    code === 'SESSION_NOT_FOUND' ||
    code === 'USER_NOT_FOUND' ||
    code === 'BAD_JWT' ||
    msg.includes('jwt expired') ||
    msg.includes('invalid jwt') ||
    msg.includes('jwt') && msg.includes('invalid') ||
    msg.includes('no suitable key') ||
    msg.includes('auth session missing') ||
    msg.includes('session_not_found') ||
    status === 401
  ) {
    return { kind: 'auth_session', code, status };
  }

  // 4. Schema, missing table, or missing column mismatch
  if (
    code === '42P01' ||
    code === '42703' ||
    code === '42883' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    code === 'PGRST106' ||
    code === 'PGRST200' ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache') ||
    msg.includes('does not exist')
  ) {
    return { kind: 'schema_mismatch', code, status };
  }

  // 5. Email uniqueness conflict during self-profile backfill/init
  if (
    code === '23505' ||
    msg.includes('already exists for this email') ||
    msg.includes('duplicate key value')
  ) {
    return { kind: 'email_conflict', code, status };
  }

  // 6. RLS policy denial or insufficient PostgreSQL privileges
  if (
    code === '42501' ||
    code === '42P17' ||
    status === 403 ||
    msg.includes('permission denied') ||
    msg.includes('row-level security') ||
    msg.includes('insufficient_privilege') ||
    msg.includes('infinite recursion')
  ) {
    return { kind: 'permission_denied', code, status };
  }

  // 7. Network or database connectivity error
  if (
    name === 'typeerror' && (msg.includes('fetch') || msg.includes('network')) ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('econnrefused') ||
    msg.includes('enotfound') ||
    msg.includes('connection') ||
    status === 0 ||
    (typeof status === 'number' && status >= 500)
  ) {
    return { kind: 'connection_failed', code, status };
  }

  return { kind: 'unknown', code, status };
}

/**
 * Classifies PostgREST/RPC errors during automatic profile provisioning (compat helper).
 */
export function classifyProfileSyncError(error: unknown): 'missing_rpc' | 'permission_denied' | 'failed' {
  const detail = classifyProfileError(error, { rpcName: 'ensure_own_profile' });
  if (detail.kind === 'missing_rpc') {
    return 'missing_rpc';
  }
  if (detail.kind === 'permission_denied') {
    return 'permission_denied';
  }
  return 'failed';
}

/**
 * Resolves a localized, non-sensitive error message and diagnostic reference for the active UI.
 */
export function resolveProfileErrorFeedback(
  detail: ProfileLoadErrorDetail | null | undefined,
  authT: AuthTranslations
): {
  tone: 'warning' | 'error';
  title: string;
  body: string;
  hint?: string;
  refCode?: string;
  requiresReauth: boolean;
} {
  const kind = detail?.kind ?? 'unknown';
  const refParts: string[] = [];
  if (detail?.code) {
    refParts.push(`Code ${detail.code}`);
  }
  if (typeof detail?.status === 'number' && detail.status > 0) {
    refParts.push(`HTTP ${detail.status}`);
  }
  const refCode = refParts.length > 0 ? refParts.join(' · ') : undefined;

  switch (kind) {
    case 'missing_rpc':
      return {
        tone: 'warning',
        title: authT.guards.profileMissingTitle,
        body: authT.guards.profileMissingBody,
        hint: authT.guards.profileMissingRpcHint,
        refCode,
        requiresReauth: false,
      };
    case 'profile_not_found':
      return {
        tone: 'warning',
        title: authT.guards.profileMissingTitle,
        body: authT.guards.profileMissingBody,
        refCode,
        requiresReauth: false,
      };
    case 'permission_denied':
      return {
        tone: 'error',
        title: authT.guards.profilePermissionTitle,
        body: authT.guards.profilePermissionBody,
        hint: authT.guards.profilePermissionHint,
        refCode,
        requiresReauth: false,
      };
    case 'schema_mismatch':
      return {
        tone: 'error',
        title: authT.guards.profileSchemaTitle,
        body: authT.guards.profileSchemaBody,
        hint: authT.guards.profileSchemaHint,
        refCode,
        requiresReauth: false,
      };
    case 'connection_failed':
      return {
        tone: 'error',
        title: authT.guards.profileConnectionTitle,
        body: authT.guards.profileConnectionBody,
        refCode,
        requiresReauth: false,
      };
    case 'invalid_config':
    case 'not_configured':
      return {
        tone: 'error',
        title: authT.guards.profileConfigTitle,
        body: authT.guards.profileConfigBody,
        refCode,
        requiresReauth: false,
      };
    case 'auth_session':
      return {
        tone: 'warning',
        title: authT.guards.profileSessionTitle,
        body: authT.guards.profileSessionBody,
        refCode,
        requiresReauth: true,
      };
    case 'email_conflict':
      return {
        tone: 'error',
        title: authT.guards.profileConflictTitle,
        body: authT.guards.profileConflictBody,
        refCode,
        requiresReauth: false,
      };
    default:
      return {
        tone: 'error',
        title: authT.guards.profileErrorTitle,
        body: authT.guards.profileErrorBody,
        refCode,
        requiresReauth: false,
      };
  }
}
