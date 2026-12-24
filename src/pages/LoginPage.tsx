// Module imports and dependencies.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertBanner,
  AppLink,
  Button,
  PasswordInput,
  TextInput,
} from '../components';
import { GoogleAuthButton } from '../components/GoogleAuthButton';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useRouter } from '../hooks/useRouter';
import { AuthLayout } from '../layouts/AuthLayout';
import { getAuthTranslations } from '../locales/auth';
import { signInWithEmail, signInWithGoogle } from '../services/auth';
import { resolveAuthErrorMessage } from '../utils/authErrors';
import { isValidEmail } from '../utils/authValidation';
import { getRoleRedirectPath, sanitizeRedirectPath } from '../utils/rbac';

/**
 * Email/password and Google OAuth login screen connected to Supabase Auth with safe redirect handling.
 */
export function LoginPage() {
  // Shared hooks for language, router, auth.
  const { language } = useLanguage();
  const { navigate, search } = useRouter();
  const { status, profile, refreshProfile } = useAuth();
  const authT = getAuthTranslations(language);

  // Component state for email, password, errors, submission states.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [authError, setAuthError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const googleStartRef = useRef(false);

  const getRequestedNextPath = () => new URLSearchParams(search).get('next');

  // Redirect already-authenticated sessions straight to their authorized workspace.
  useEffect(() => {
    if (status === 'authenticated') {
      const fallback = getRoleRedirectPath(profile?.primary_role ?? 'student');
      const target = sanitizeRedirectPath(new URLSearchParams(search).get('next'), fallback);
      navigate(target, { replace: true });
    }
  }, [status, profile, search, navigate]);

  // Handles email/password submit asynchronously.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError(undefined);
    const nextEmailErr = isValidEmail(email) ? undefined : authT.auth.errors.emailInvalid;
    const nextPassErr = password.length > 0 ? undefined : authT.auth.errors.passwordRequired;
    setEmailError(nextEmailErr);
    setPasswordError(nextPassErr);
    if (nextEmailErr || nextPassErr) {
      return;
    }

    setSubmitting(true);
    const result = await signInWithEmail(email, password);
    setSubmitting(false);

    if (!result.ok) {
      setAuthError(resolveAuthErrorMessage(result.errorCode, authT));
      return;
    }

    const refreshed = await refreshProfile(result.userId);
    const role = refreshed?.primary_role ?? profile?.primary_role ?? 'student';
    const fallback = getRoleRedirectPath(role);
    const target = sanitizeRedirectPath(getRequestedNextPath(), fallback);
    navigate(target, { replace: true });
  };

  // Handles Google OAuth sign-in via Supabase PKCE redirect.
  const handleGoogleSignIn = async () => {
    if (googleStartRef.current || submitting) {
      return;
    }
    googleStartRef.current = true;
    setAuthError(undefined);
    setGoogleLoading(true);
    const result = await signInWithGoogle(getRequestedNextPath());
    if (!result.ok) {
      googleStartRef.current = false;
      setGoogleLoading(false);
      setAuthError(resolveAuthErrorMessage(result.errorCode, authT));
    }
  };

  const busy = submitting || googleLoading;

  return (
    <AuthLayout title={authT.auth.loginTitle} subtitle={authT.auth.loginSubtitle}>
      <div className="space-y-4">
        {authError ? <AlertBanner tone="error">{authError}</AlertBanner> : null}

        <GoogleAuthButton
          label={authT.auth.googleContinue}
          loadingLabel={authT.auth.googleConnecting}
          loading={googleLoading}
          disabled={submitting}
          onClick={() => void handleGoogleSignIn()}
        />

        <div className="relative flex items-center py-1" aria-hidden="true">
          <div className="flex-1 border-t border-[var(--color-border)]" />
          <span className="px-3 text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
            {authT.auth.orDivider}
          </span>
          <div className="flex-1 border-t border-[var(--color-border)]" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <TextInput
            id="login-email"
            type="email"
            autoComplete="email"
            label={authT.auth.emailLabel}
            placeholder={authT.auth.emailPlaceholder}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(undefined);
            }}
            error={emailError}
            disabled={busy}
            required
          />

          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            label={authT.auth.passwordLabel}
            placeholder={authT.auth.passwordPlaceholder}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError(undefined);
            }}
            error={passwordError}
            disabled={busy}
            required
          />

          <div className="flex justify-end -my-1">
            <AppLink
              to="/forgot-password"
              className="inline-flex min-h-[44px] items-center text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              {authT.auth.forgotPasswordLink}
            </AppLink>
          </div>

          <Button type="submit" fullWidth disabled={busy}>
            {submitting ? authT.auth.loggingIn : authT.auth.loginButton}
          </Button>
        </form>

        <p className="border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-text-secondary)]">
          {authT.auth.noAccountPrompt}{' '}
          <AppLink
            to="/register"
            className="font-semibold text-[var(--color-primary)] hover:underline"
          >
            {authT.nav.register}
          </AppLink>
        </p>
      </div>
    </AuthLayout>
  );
}

// Default export for direct or lazy route imports.
export default LoginPage;
