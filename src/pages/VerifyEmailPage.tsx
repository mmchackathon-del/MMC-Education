// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { AlertBanner, AppLink, Button, TextInput } from '../components';
import { useLanguage } from '../hooks/useLanguage';
import { AuthLayout } from '../layouts/AuthLayout';
import { getAuthTranslations } from '../locales/auth';
import { resendVerificationEmail } from '../services/auth';
import { resolveAuthErrorMessage } from '../utils/authErrors';
import { isValidEmail } from '../utils/authValidation';

/**
 * Email verification status and confirmation resend interface.
 */
export function VerifyEmailPage() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const authT = getAuthTranslations(language);

  // Component state for email, error, auth error, resent, submitting.
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [authError, setAuthError] = useState<string | undefined>();
  const [resent, setResent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Handles resend event asynchronously without masking backend or configuration errors.
  const handleResend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError(undefined);
    setResent(false);
    if (!isValidEmail(email)) {
      setError(authT.auth.errors.emailInvalid);
      return;
    }
    setError(undefined);
    setSubmitting(true);
    const result = await resendVerificationEmail(email);
    setSubmitting(false);

    if (!result.ok) {
      setAuthError(resolveAuthErrorMessage(result.errorCode, authT));
      return;
    }
    setResent(true);
  };

  return (
    <AuthLayout title={authT.auth.verifyTitle} subtitle={authT.auth.verifySubtitle}>
      <div className="space-y-5">
        <AlertBanner tone="info">
          <p>{authT.auth.verifyBody}</p>
        </AlertBanner>

        {authError ? <AlertBanner tone="error">{authError}</AlertBanner> : null}
        {resent ? <AlertBanner tone="success">{authT.auth.resendSuccess}</AlertBanner> : null}

        <form onSubmit={handleResend} noValidate className="space-y-4">
          <TextInput
            id="verify-email"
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
          <Button type="submit" variant="outline" fullWidth disabled={submitting}>
            {submitting ? authT.auth.sending : authT.auth.resendVerification}
          </Button>
        </form>

        <p className="border-t border-[var(--color-border)] pt-4 text-center text-sm">
          <AppLink
            to="/login"
            className="font-semibold text-[var(--color-primary)] hover:underline"
          >
            {authT.auth.backToLogin}
          </AppLink>
        </p>
      </div>
    </AuthLayout>
  );
}

// Default export for direct or lazy route imports.
export default VerifyEmailPage;
