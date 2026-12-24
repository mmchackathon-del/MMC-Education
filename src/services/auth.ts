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
  | 'oauth_pkce_missing'
  | 'oauth_code_exchange_failed'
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
  if (
    msg.includes('code verifier') ||
    msg.includes('pkce') && msg.includes('verifier') ||
    code === 'pkce_code_verifier_missing'
  ) {
    return 'oauth_pkce_missing';
  }
  if (
    code === 'bad_oauth_callback' ||
    code === 'flow_state_not_found' ||
    code === 'flow_state_expired' ||
    code === 'invalid_grant' ||
    msg.includes('invalid flow state') ||
    msg.includes('flow state') ||
    msg.includes('authorization code') ||
    msg.includes('invalid grant')
  ) {
    return 'oauth_code_exchange_failed';
  }
  if (msg.includes('auth session missing') || code === 'session_not_found') {
    return 'session_missing';
  }
  return 'unknown';
}

/**
 * Module-level guards preventing duplicate PKCE redirects or double-consumed auth codes.
 */
let oauthRedirectInFlight = false;
let pendingOAuthCallback: Promise<AuthOperationResult> | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      oauthRedirectInFlight = false;
    }
  });
}

/**
 * Sensitive OAuth parameters stripped from the browser URL once the callback is processed.
 */
const OAUTH_URL_PARAMS = [
  'code',
  'sb_flow_id',
  'error',
  'error_code',
  'error_description',
  'access_token',
  'refresh_token',
  'provider_token',
  'provider_refresh_token',
  'expires_at',
  'expires_in',
  'token_type',
] as const;

/**
 * Detects whether a URL search or hash string carries Supabase OAuth callback parameters.
 */
export function hasOAuthCallbackParams(search: string, hash = ''): boolean {
  const params = new URLSearchParams(search);
  const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
  if (params.has('code') || hashParams.has('code')) {
    return true;
  }
  if (hashParams.has('access_token') && hashParams.has('refresh_token')) {
    return true;
  }
  const hasErrorDetail =
    params.has('error_description') ||
    params.has('error_code') ||
    hashParams.has('error_description') ||
    hashParams.has('error_code');
  return hasErrorDetail && (params.has('error') || hashParams.has('error'));
}

/**
 * Removes sensitive or one-time OAuth query/hash parameters from the active URL bar safely.
 */
function scrubOAuthUrlParams(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const url = new URL(window.location.href);
    let mutated = false;
    for (const key of OAUTH_URL_PARAMS) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        mutated = true;
      }
    }
    if (url.hash && url.hash.length > 1) {
      const hashParams = new URLSearchParams(url.hash.slice(1));
      let hashMutated = false;
      for (const key of OAUTH_URL_PARAMS) {
        if (hashParams.has(key)) {
          hashParams.delete(key);
          hashMutated = true;
        }
      }
      if (hashMutated) {
        const remaining = hashParams.toString();
        url.hash = remaining ? `#${remaining}` : '';
        mutated = true;
      }
    }
    if (mutated) {
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    }
  } catch {
    // Ignore history API errors in restricted browsing contexts.
  }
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
  if (oauthRedirectInFlight) {
    return { ok: true };
  }
  const redirectTo = buildRedirectUrl('/auth/callback');
  if (!redirectTo) {
    return { ok: false, errorCode: 'unknown', errorMessage: 'unknown' };
  }
  oauthRedirectInFlight = true;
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
    oauthRedirectInFlight = false;
    const errorCode = normalizeAuthErrorCode(error);
    return { ok: false, errorCode, errorMessage: errorCode };
  }
  return { ok: true };
}

/**
 * Completes the PKCE OAuth redirect callback once, normalizes errors safely, and cleans URL params.
 */
export function completeOAuthCallback(): Promise<AuthOperationResult> {
  if (pendingOAuthCallback) {
    return pendingOAuthCallback;
  }

  const run = async (): Promise<AuthOperationResult> => {
    if (!supabase) {
      return { ok: false, errorCode: 'not_configured', errorMessage: 'not_configured' };
    }
    if (typeof window === 'undefined') {
      return { ok: false, errorCode: 'unknown', errorMessage: 'unknown' };
    }

    const initialParams = new URLSearchParams(window.location.search);
    const initialHashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const providerError = initialParams.get('error') ?? initialHashParams.get('error');
    const providerErrorCode =
      initialParams.get('error_code') ?? initialHashParams.get('error_code') ?? '';
    const providerErrorDesc =
      initialParams.get('error_description') ?? initialHashParams.get('error_description') ?? '';

    if (providerError || providerErrorCode) {
      scrubOAuthUrlParams();
      const errorCode = normalizeAuthErrorCode({
        code: providerErrorCode || providerError || undefined,
        message: providerErrorDesc,
      });
      return { ok: false, errorCode, errorMessage: errorCode };
    }

    // Supabase client automatically handles detectSessionInUrl for PKCE codes during initialization,
    // so await getSession() first to prevent double-consuming one-time authorization codes.
    const { data: existingSessionData, error: sessionError } = await supabase.auth.getSession();
    if (existingSessionData.session?.user) {
      scrubOAuthUrlParams();
      return { ok: true, userId: existingSessionData.session.user.id };
    }
    if (sessionError) {
      scrubOAuthUrlParams();
      const errorCode = normalizeAuthErrorCode(sessionError);
      return { ok: false, errorCode, errorMessage: errorCode };
    }

    // Check live query params in case detectSessionInUrl already stripped the consumed code.
    const currentParams = new URLSearchParams(window.location.search);
    const code = currentParams.get('code');
    if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      scrubOAuthUrlParams();
      if (error) {
        const errorCode = normalizeAuthErrorCode(error);
        return { ok: false, errorCode, errorMessage: errorCode };
      }
      return { ok: true, userId: data.user?.id };
    }

    scrubOAuthUrlParams();
    return { ok: false, errorCode: 'session_missing', errorMessage: 'session_missing' };
  };

  pendingOAuthCallback = run().finally(() => {
    pendingOAuthCallback = null;
  });
  return pendingOAuthCallback;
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
