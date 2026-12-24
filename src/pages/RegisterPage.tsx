// Module imports and dependencies.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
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
import { signInWithGoogle, signUpWithEmail } from '../services/auth';
import { resolveAuthErrorMessage } from '../utils/authErrors';
import { evaluatePasswordStrength, isValidEmail } from '../utils/authValidation';
import { getRoleRedirectPath } from '../utils/rbac';

/**
 * Self-registration form supporting email/password and Google OAuth while preventing client-supplied roles.
 */
export function RegisterPage() {
  // Shared hooks for language, auth, router.
  const { language } = useLanguage();
  const { navigate, search } = useRouter();
  const { status, profile, refreshProfile } = useAuth();
  const authT = getAuthTranslations(language);

  // Component state for full name, email, password, confirm password, errors.
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirm?: string;
    auth?: string;
  }>({});
  // Component state for submitting, google loading, registered.
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const googleStartRef = useRef(false);

  const strength = evaluatePasswordStrength(password);

  // Redirect already-authenticated users to their assigned workspace.
  useEffect(() => {
    if (status === 'authenticated') {
      navigate(getRoleRedirectPath(profile?.primary_role ?? 'student'), { replace: true });
    }
  }, [status, profile, navigate]);

  // Handles submit event asynchronously.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};

    if (fullName.trim().length < 2) {
      nextErrors.name = authT.auth.errors.nameRequired;
    }
    if (!isValidEmail(email)) {
      nextErrors.email = authT.auth.errors.emailInvalid;
    }
    if (!strength.isValid) {
      nextErrors.password = authT.auth.errors.passwordWeak;
    }
    if (password !== confirmPassword) {
      nextErrors.confirm = authT.auth.errors.passwordMismatch;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    const result = await signUpWithEmail(fullName, email, password);
    setSubmitting(false);

    if (!result.ok) {
      setErrors({
        auth: resolveAuthErrorMessage(result.errorCode, authT),
      });
      return;
    }

    // When email confirmation is disabled in Supabase, session starts immediately.
    if (!result.requiresEmailConfirmation && result.userId) {
      const refreshed = await refreshProfile(result.userId);
      navigate(getRoleRedirectPath(refreshed?.primary_role ?? 'student'), { replace: true });
      return;
    }

    setRegistered(true);
  };

  // Handles Google OAuth registration/sign-in via Supabase PKCE redirect.
  const handleGoogleSignUp = async () => {
    if (googleStartRef.current || submitting) {
      return;
    }
    googleStartRef.current = true;
    setErrors({});
    setGoogleLoading(true);
    const requestedNext = new URLSearchParams(search).get('next');
    const result = await signInWithGoogle(requestedNext || '/dashboard/profile');
    if (!result.ok) {
      googleStartRef.current = false;
      setGoogleLoading(false);
      setErrors({ auth: resolveAuthErrorMessage(result.errorCode, authT) });
    }
  };

  const rules = [
    { met: strength.minLength, label: authT.auth.ruleMinLength },
    { met: strength.hasUpper, label: authT.auth.ruleUpper },
    { met: strength.hasLower, label: authT.auth.ruleLower },
    { met: strength.hasNumber, label: authT.auth.ruleNumber },
  ];

  const busy = submitting || googleLoading;

  return (
    <AuthLayout title={authT.auth.registerTitle} subtitle={authT.auth.registerSubtitle}>
      {registered ? (
        <div className="space-y-5">
          <AlertBanner tone="success" title={authT.auth.registerSuccessTitle}>
            <p>{authT.auth.registerSuccessBody}</p>
          </AlertBanner>
          <AppLink
            to="/login"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
          >
            {authT.auth.backToLogin}
          </AppLink>
        </div>
      ) : (
        <div className="space-y-4">
          <AlertBanner tone="info">{authT.auth.registerRoleNotice}</AlertBanner>
          {errors.auth ? <AlertBanner tone="error">{errors.auth}</AlertBanner> : null}

          <GoogleAuthButton
            label={authT.auth.googleContinue}
            loadingLabel={authT.auth.googleConnecting}
            loading={googleLoading}
            disabled={submitting}
            onClick={() => void handleGoogleSignUp()}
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
              id="register-name"
              autoComplete="name"
              label={authT.auth.fullNameLabel}
              placeholder={authT.auth.fullNamePlaceholder}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              error={errors.name}
              disabled={busy}
              required
            />

            <TextInput
              id="register-email"
              type="email"
              autoComplete="email"
              label={authT.auth.emailLabel}
              placeholder={authT.auth.emailPlaceholder}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              error={errors.email}
              disabled={busy}
              required
            />

            <PasswordInput
              id="register-password"
              autoComplete="new-password"
              label={authT.auth.passwordLabel}
              placeholder={authT.auth.passwordPlaceholder}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              error={errors.password}
              disabled={busy}
              required
            />

            <ul
              aria-label={authT.auth.passwordRulesTitle}
              className="grid grid-cols-1 gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3 text-xs sm:grid-cols-2"
            >
              {rules.map((rule) => (
                <li
                  key={rule.label}
                  className={[
                    'flex items-center gap-1.5',
                    rule.met ? 'text-[var(--color-success)]' : 'text-[var(--color-text-muted)]',
                  ].join(' ')}
                >
                  {rule.met ? (
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{rule.label}</span>
                </li>
              ))}
            </ul>

            <PasswordInput
              id="register-confirm"
              autoComplete="new-password"
              label={authT.auth.confirmPasswordLabel}
              placeholder={authT.auth.confirmPasswordPlaceholder}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errors.confirm) setErrors((prev) => ({ ...prev, confirm: undefined }));
              }}
              error={errors.confirm}
              disabled={busy}
              required
            />

            <Button type="submit" fullWidth disabled={busy}>
              {submitting ? authT.auth.registering : authT.auth.registerButton}
            </Button>
          </form>

          <p className="border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-text-secondary)]">
            {authT.auth.hasAccountPrompt}{' '}
            <AppLink
              to="/login"
              className="font-semibold text-[var(--color-primary)] hover:underline"
            >
              {authT.nav.signIn}
            </AppLink>
          </p>
        </div>
      )}
    </AuthLayout>
  );
}

// Default export for direct or lazy route imports.
export default RegisterPage;
