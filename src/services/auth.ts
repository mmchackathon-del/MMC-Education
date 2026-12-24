// Module imports and dependencies.
import { sanitizeRedirectPath } from '../utils/rbac';
import { supabase } from './supabase';

/**
 * Storage key holding the sanitized post-OAuth return path for the active browser tab.
 */
const PENDING_AUTH_REDIRECT_KEY = 'siksha_pending_auth_redirect';

/**
 * Normalized authentication error codes preventing raw provider messages from leaking to the UI.
 */
export type AuthErrorCode =
  | 'not_configured'
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'already_registered'
  | 'weak_password'
  | 'rate_limited'
  | 'oauth_denied'
  | 'oauth_provider_disabled'
  | 'session_missing'
  | 'unknown';

/**
 * Normalized authentication operation result preventing raw backend leaks.
 */
export interface AuthOperationResult {
  ok: boolean;
  errorCode?: AuthErrorCode;
  errorMessage?: string;
  userId?: string;
  requiresEmailConfirmation?: boolean;
}

/**
 * Maps Supabase Auth errors into safe, actionable application error codes.
 */
function normalizeAuthErrorCode(error: { message?: string; status?: number; code?: string }): AuthErrorCode {
  const msg = (error.message ?? '').toLowerCase();
  const code = (error.code ?? '').toLowerCase();

  if (error.status === 429 || code === 'over_request_rate_limit' || msg.includes('rate limit')) {
    return 'rate_limited';
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return 'email_not_confirmed';
  }
  if (
    code === 'invalid_credentials' ||
    msg.includes('invalid login credentials') ||
    msg.includes('invalid email or password')
  ) {
    return 'invalid_credentials';
  }
  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    msg.includes('already registered') ||
    msg.includes('already exists')
  ) {
    return 'already_registered';
  }
  if (code === 'weak_password' || msg.includes('password should') || msg.includes('weak password')) {
    return 'weak_password';
  }
  if (
    code === 'provider_disabled' ||
    msg.includes('provider is not enabled') ||
    msg.includes('unsupported provider')
  ) {
    return 'oauth_provider_disabled';
  }
  if (code === 'access_denied' || msg.includes('access_denied') || msg.includes('canceled')) {
    return 'oauth_denied';
  }
  if (msg.includes('auth session missing') || code === 'session_not_found') {
    return 'session_missing';
  }
  return 'unknown';
}

/**
 * Builds an origin-confined redirect URL for email verification, OAuth callbacks, and password resets.
 */
function buildRedirectUrl(path: string): string | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  return `${window.location.origin}${path}`;
}

/**
 * Persists a sanitized post-login relative path in tab-scoped sessionStorage across the OAuth hop.
 */
function savePendingAuthRedirect(rawNext?: string | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  const safe = sanitizeRedirectPath(rawNext, '');
  try {
    if (safe) {
      window.sessionStorage.setItem(PENDING_AUTH_REDIRECT_KEY, safe);
    } else {
      window.sessionStorage.removeItem(PENDING_AUTH_REDIRECT_KEY);
    }
  } catch {
    // Ignore restricted sessionStorage errors and fall back to role-based redirect.
  }
}

/**
 * Reads and removes the pending post-OAuth relative redirect path, guaranteeing safe origin confinement.
 */
export function consumePendingAuthRedirect(fallback: string): string {
  if (typeof window === 'undefined') {
    return fallback;
  }
  try {
    const raw = window.sessionStorage.getItem(PENDING_AUTH_REDIRECT_KEY);
    window.sessionStorage.removeItem(PENDING_AUTH_REDIRECT_KEY);
    return sanitizeRedirectPath(raw, fallback);
  } catch {
    return fallback;
  }
}

/**
 * Signs an existing user in using Supabase email and password authentication.
 */
export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthOperationResult> {
  if (!supabase) {
    return { ok: false, errorCode: 'not_configured', errorMessage: 'not_configured' };
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) {
    const errorCode = normalizeAuthErrorCode(error);
    return { ok: false, errorCode, errorMessage: errorCode };
  }
  return { ok: true, userId: data.user?.id };
}

/**
 * Initiates Google OAuth sign-in or registration through Supabase Auth using PKCE.
 * Google client credentials are configured strictly inside Supabase Auth (never in frontend code).
 */
export async function signInWithGoogle(nextPath?: string | null): Promise<AuthOperationResult> {
  if (!supabase) {
    return { ok: false, errorCode: 'not_configured', errorMessage: 'not_configured' };
  }
  const redirectTo = buildRedirectUrl('/auth/callback');
  if (!redirectTo) {
    return { ok: false, errorCode: 'unknown', errorMessage: 'unknown' };
  }
  savePendingAuthRedirect(nextPath);
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) {
    const errorCode = normalizeAuthErrorCode(error);
    return { ok: false, errorCode, errorMessage: errorCode };
  }
  return { ok: true };
}

/**
 * Completes the PKCE OAuth redirect callback and normalizes provider errors cleanly.
 */
export async function completeOAuthCallback(): Promise<AuthOperationResult> {
  if (!supabase) {
    return { ok: false, errorCode: 'not_configured', errorMessage: 'not_configured' };
  }
  if (typeof window === 'undefined') {
    return { ok: false, errorCode: 'unknown', errorMessage: 'unknown' };
  }

  const params = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const providerError = params.get('error') ?? hashParams.get('error');
  const providerErrorDesc =
    params.get('error_description') ?? hashParams.get('error_description') ?? '';

  if (providerError) {
    const errorCode = normalizeAuthErrorCode({
      code: providerError,
      message: providerErrorDesc,
    });
    return { ok: false, errorCode, errorMessage: errorCode };
  }

  // Supabase client automatically handles detectSessionInUrl for PKCE codes,
  // so verify the resulting session first to prevent double-consuming one-time codes.
  const { data: existingSessionData, error: sessionError } = await supabase.auth.getSession();
  if (existingSessionData.session?.user) {
    return { ok: true, userId: existingSessionData.session.user.id };
  }
  if (sessionError) {
    const errorCode = normalizeAuthErrorCode(sessionError);
    return { ok: false, errorCode, errorMessage: errorCode };
  }

  const code = params.get('code');
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const errorCode = normalizeAuthErrorCode(error);
      return { ok: false, errorCode, errorMessage: errorCode };
    }
    return { ok: true, userId: data.user?.id };
  }

  return { ok: false, errorCode: 'session_missing', errorMessage: 'session_missing' };
}

/**
 * Registers a new user while withholding privileged role fields from client metadata.
 */
export async function signUpWithEmail(
  fullName: string,
  email: string,
  password: string
): Promise<AuthOperationResult> {
  if (!supabase) {
    return { ok: false, errorCode: 'not_configured', errorMessage: 'not_configured' };
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      emailRedirectTo: buildRedirectUrl('/verify-email'),
      data: {
        full_name: fullName.trim(),
      },
    },
  });
  if (error) {
    const errorCode = normalizeAuthErrorCode(error);
    return { ok: false, errorCode, errorMessage: errorCode };
  }
  // Supabase returns an obfuscated user with empty identities when email already exists.
  const identities = data.user?.identities;
  if (Array.isArray(identities) && identities.length === 0) {
    return { ok: false, errorCode: 'already_registered', errorMessage: 'already_registered' };
  }
  return {
    ok: true,
    userId: data.user?.id,
    requiresEmailConfirmation: !data.session,
  };
}

/**
 * Ends the active Supabase session and clears session tokens securely.
 */
export async function signOutCurrentUser(): Promise<AuthOperationResult> {
  if (!supabase) {
    return { ok: true };
  }
  const { error } = await supabase.auth.signOut();
  if (error) {
    const errorCode = normalizeAuthErrorCode(error);
    return { ok: false, errorCode, errorMessage: errorCode };
  }
  return { ok: true };
}

/**
 * Requests a password recovery email pointing to the origin-verified reset route.
 */
export async function requestPasswordReset(email: string): Promise<AuthOperationResult> {
  if (!supabase) {
    return { ok: false, errorCode: 'not_configured', errorMessage: 'not_configured' };
  }
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo: buildRedirectUrl('/reset-password') }
  );
  if (error) {
    const errorCode = normalizeAuthErrorCode(error);
    return { ok: false, errorCode, errorMessage: errorCode };
  }
  return { ok: true };
}

/**
 * Updates the password of the currently authenticated recovery session.
 */
export async function updateCurrentPassword(newPassword: string): Promise<AuthOperationResult> {
  if (!supabase) {
    return { ok: false, errorCode: 'not_configured', errorMessage: 'not_configured' };
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    const errorCode = normalizeAuthErrorCode(error);
    return { ok: false, errorCode, errorMessage: errorCode };
  }
  return { ok: true };
}

/**
 * Re-sends a signup confirmation email when verification is still pending.
 */
export async function resendVerificationEmail(email: string): Promise<AuthOperationResult> {
  if (!supabase) {
    return { ok: false, errorCode: 'not_configured', errorMessage: 'not_configured' };
  }
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: buildRedirectUrl('/verify-email') },
  });
  if (error) {
    const errorCode = normalizeAuthErrorCode(error);
    return { ok: false, errorCode, errorMessage: errorCode };
  }
  return { ok: true };
}
