// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { AlertBanner, AppLink, Button, TextInput } from '../components';
import { useLanguage } from '../hooks/useLanguage';
import { AuthLayout } from '../layouts/AuthLayout';
import { getAuthTranslations } from '../locales/auth';
import { resendVerificationEmail } from '../services/auth';
import { isValidEmail } from '../utils/authValidation';

/**
 * Email verification status and confirmation resend interface.
 */
export function VerifyEmailPage() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const authT = getAuthTranslations(language);

  // Component state for email, error, resent, submitting.
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [resent, setResent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Handles resend event asynchronously.
  const handleResend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidEmail(email)) {
      setError(authT.auth.errors.emailInvalid);
      return;
    }
    setError(undefined);
    setSubmitting(true);
    await resendVerificationEmail(email);
    setSubmitting(false);
    setResent(true);
  };

  return (
    <AuthLayout title={authT.auth.verifyTitle} subtitle={authT.auth.verifySubtitle}>
      <div className="space-y-5">
        <AlertBanner tone="info">
          <p>{authT.auth.verifyBody}</p>
        </AlertBanner>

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
            }}
            error={error}
            required
          />
          <Button type="submit" variant="outline" fullWidth disabled={submitting}>
            {authT.auth.resendVerification}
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
