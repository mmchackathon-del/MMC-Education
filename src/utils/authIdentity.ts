// Module imports and dependencies.
import type { AccountStatus, AppRole, UserProfile } from '../types';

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
 * Classifies PostgREST/RPC errors during automatic profile provisioning.
 */
export function classifyProfileSyncError(error: unknown): 'missing_rpc' | 'permission_denied' | 'failed' {
  if (!error || typeof error !== 'object') {
    return 'failed';
  }
  const errObj = error as { code?: unknown; message?: unknown; status?: unknown };
  const code = typeof errObj.code === 'string' ? errObj.code.toUpperCase() : '';
  const msg = typeof errObj.message === 'string' ? errObj.message.toLowerCase() : '';

  if (
    code === '42883' ||
    code === 'PGRST202' ||
    (msg.includes('ensure_own_profile') && msg.includes('could not find')) ||
    (msg.includes('function') && msg.includes('does not exist'))
  ) {
    return 'missing_rpc';
  }
  if (code === '42501' || errObj.status === 403 || msg.includes('permission denied')) {
    return 'permission_denied';
  }
  return 'failed';
}
