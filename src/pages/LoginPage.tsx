// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import {
  AlertBanner,
  AppLink,
  Button,
  PasswordInput,
  TextInput,
} from '../components';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useRouter } from '../hooks/useRouter';
import { AuthLayout } from '../layouts/AuthLayout';
import { getAuthTranslations } from '../locales/auth';
import { signInWithEmail } from '../services/auth';
import { supabase } from '../services/supabase';
import { DEMO_PROFILES } from '../utils/previewMock';
import { isValidEmail } from '../utils/authValidation';
import { getRoleRedirectPath, sanitizeRedirectPath } from '../utils/rbac';

/**
 * Email and password login screen connected to Supabase Auth with safe redirect handling.
 */
export function LoginPage() {
  // Shared hooks for language, router, auth.
  const { language } = useLanguage();
  const { navigate } = useRouter();
  const { profile, refreshProfile } = useAuth();
  const authT = getAuthTranslations(language);

  // Component state for email, password, email error, password error, auth error, and 1 more.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [authError, setAuthError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  // Handles submit event asynchronously.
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
      setAuthError(
        result.errorMessage === 'not_configured'
          ? authT.auth.errors.notConfiguredError
          : authT.auth.errors.genericAuthError
      );
      return;
    }

    const refreshed = await refreshProfile(result.userId);
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const role = refreshed?.primary_role ?? profile?.primary_role ?? 'student';
    const fallback = getRoleRedirectPath(role);
    const target = sanitizeRedirectPath(params?.get('next'), fallback);
    navigate(target);
  };

  return (
    <AuthLayout title={authT.auth.loginTitle} subtitle={authT.auth.loginSubtitle}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {authError ? <AlertBanner tone="error">{authError}</AlertBanner> : null}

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
          required
        />

        <div className="flex justify-end">
          <AppLink
            to="/forgot-password"
            className="text-xs font-medium text-[var(--color-primary)] hover:underline"
          >
            {authT.auth.forgotPasswordLink}
          </AppLink>
        </div>

        <Button type="submit" fullWidth disabled={submitting}>
          {submitting ? authT.auth.loggingIn : authT.auth.loginButton}
        </Button>

        <p className="border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-text-secondary)]">
          {authT.auth.noAccountPrompt}{' '}
          <AppLink
            to="/register"
            className="font-semibold text-[var(--color-primary)] hover:underline"
          >
            {authT.nav.register}
          </AppLink>
        </p>

        {!supabase && (
          <div className="border-t border-[var(--color-border)] pt-4">
            <p className="mb-2 text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider text-center">
              Quick Preview Role Login (Demo Mode)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(DEMO_PROFILES).map((item) => (
                <button
                  key={item.profile.id}
                  type="button"
                  onClick={() => {
                    setEmail(item.profile.email);
                    setPassword('password123');
                  }}
                  className="rounded-lg border border-[var(--color-border)] p-2 text-left text-xs hover:bg-[var(--color-surface-hover)] transition-colors"
                >
                  <div className="font-semibold text-[var(--color-text)] truncate">{item.profile.full_name}</div>
                  <div className="text-[var(--color-text-secondary)] capitalize">{item.profile.primary_role.replace('_', ' ')}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </AuthLayout>
  );
}

// Default export for direct or lazy route imports.
export default LoginPage;
