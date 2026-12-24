// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { AlertBanner, AppLink, Button, TextInput } from '../components';
import { useLanguage } from '../hooks/useLanguage';
import { AuthLayout } from '../layouts/AuthLayout';
import { getAuthTranslations } from '../locales/auth';
import { requestPasswordReset } from '../services/auth';
import { isValidEmail } from '../utils/authValidation';

/**
 * Password recovery request page using non-enumerating confirmation messaging.
 */
export function ForgotPasswordPage() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const authT = getAuthTranslations(language);

  // Component state for email, error, auth error, sent, submitting.
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [authError, setAuthError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Handles submit event asynchronously.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError(undefined);
    if (!isValidEmail(email)) {
      setError(authT.auth.errors.emailInvalid);
      return;
    }
    setError(undefined);
    setSubmitting(true);
    const result = await requestPasswordReset(email);
    setSubmitting(false);

    if (!result.ok && (result.errorCode === 'not_configured' || result.errorCode === 'rate_limited')) {
      setAuthError(
        result.errorCode === 'not_configured'
          ? authT.auth.errors.notConfiguredError
          : authT.auth.errors.rateLimited
      );
      return;
    }
    // Always display neutral success copy to prevent account enumeration.
    setSent(true);
  };

  return (
    <AuthLayout title={authT.auth.forgotTitle} subtitle={authT.auth.forgotSubtitle}>
      {sent ? (
        <div className="space-y-5">
          <AlertBanner tone="success" title={authT.auth.forgotSuccessTitle}>
            <p>{authT.auth.forgotSuccessBody}</p>
          </AlertBanner>
          <AppLink
            to="/login"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
          >
            {authT.auth.backToLogin}
          </AppLink>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {authError ? <AlertBanner tone="error">{authError}</AlertBanner> : null}

          <TextInput
            id="forgot-email"
            type="email"
            autoComplete="email"
            label={authT.auth.emailLabel}
            placeholder={authT.auth.emailPlaceholder}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(undefined);
              if (authError) setAuthError(undefined);
            }}
            error={error}
            required
          />

          <Button type="submit" fullWidth disabled={submitting}>
            {submitting ? authT.auth.sending : authT.auth.forgotButton}
          </Button>

          <p className="border-t border-[var(--color-border)] pt-4 text-center text-sm">
            <AppLink
              to="/login"
              className="font-medium text-[var(--color-primary)] hover:underline"
            >
              {authT.auth.backToLogin}
            </AppLink>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

// Default export for direct or lazy route imports.
export default ForgotPasswordPage;
