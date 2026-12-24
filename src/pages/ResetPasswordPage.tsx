// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import { AlertBanner, AppLink, Button, PasswordInput } from '../components';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { AuthLayout } from '../layouts/AuthLayout';
import { getAuthTranslations } from '../locales/auth';
import { updateCurrentPassword } from '../services/auth';
import { resolveAuthErrorMessage } from '../utils/authErrors';
import { evaluatePasswordStrength } from '../utils/authValidation';

/**
 * Password reset completion view requiring an active Supabase recovery session.
 */
export function ResetPasswordPage() {
  // Shared hooks for language, auth.
  const { language } = useLanguage();
  const { session, configured } = useAuth();
  const authT = getAuthTranslations(language);

  // Component state for password, confirm, errors, updated, submitting.
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; auth?: string }>({});
  const [updated, setUpdated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const strength = evaluatePasswordStrength(password);
  const rules = [
    { met: strength.minLength, label: authT.auth.ruleMinLength },
    { met: strength.hasUpper, label: authT.auth.ruleUpper },
    { met: strength.hasLower, label: authT.auth.ruleLower },
    { met: strength.hasNumber, label: authT.auth.ruleNumber },
  ];

  // Handles submit event asynchronously.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!strength.isValid) nextErrors.password = authT.auth.errors.passwordWeak;
    if (password !== confirm) nextErrors.confirm = authT.auth.errors.passwordMismatch;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const result = await updateCurrentPassword(password);
    setSubmitting(false);

    if (!result.ok) {
      setErrors({
        auth: resolveAuthErrorMessage(result.errorCode, authT),
      });
      return;
    }
    setUpdated(true);
  };

  return (
    <AuthLayout title={authT.auth.resetTitle} subtitle={authT.auth.resetSubtitle}>
      {updated ? (
        <div className="space-y-5">
          <AlertBanner tone="success" title={authT.auth.resetSuccessTitle}>
            <p>{authT.auth.resetSuccessBody}</p>
          </AlertBanner>
          <AppLink
            to="/dashboard/profile"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)]"
          >
            {authT.guards.goToProfile}
          </AppLink>
        </div>
      ) : configured && !session ? (
        <div className="space-y-5">
          <AlertBanner tone="warning">{authT.auth.resetMissingSession}</AlertBanner>
          <AppLink
            to="/forgot-password"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text)]"
          >
            {authT.auth.forgotTitle}
          </AppLink>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {errors.auth ? <AlertBanner tone="error">{errors.auth}</AlertBanner> : null}

          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            label={authT.auth.passwordLabel}
            placeholder={authT.auth.passwordPlaceholder}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
            }}
            error={errors.password}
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
            id="reset-confirm"
            autoComplete="new-password"
            label={authT.auth.confirmPasswordLabel}
            placeholder={authT.auth.confirmPasswordPlaceholder}
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              if (errors.confirm) setErrors((prev) => ({ ...prev, confirm: undefined }));
            }}
            error={errors.confirm}
            required
          />

          <Button type="submit" fullWidth disabled={submitting}>
            {submitting ? authT.auth.resetting : authT.auth.resetButton}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

// Default export for direct or lazy route imports.
export default ResetPasswordPage;
