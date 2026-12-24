// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextAreaInput,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { submitInstitutionInquiry } from '../../services/inquiries';
import type { InquiryFormErrors, InquiryFormValues } from '../../types';
import { isInquiryValid, validateInquiryForm } from '../../utils/validation';

/**
 * Default values for values.
 */
const INITIAL_VALUES: InquiryFormValues = {
  name: '',
  institution: '',
  email: '',
  phone: '',
  role: 'administrator',
  message: '',
};

/**
 * Public institution inquiry form persisting validated requests directly to Supabase PostgreSQL under RLS.
 */
export function InquiryForm() {
  // Shared hooks for language.
  const { t } = useLanguage();
  // Component state for values, errors, submitting, submit error, submitted.
  const [values, setValues] = useState<InquiryFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<InquiryFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = <K extends keyof InquiryFormValues>(
    field: K,
    value: InquiryFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  // Handles async submit persisting to Supabase without faking success.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    const validationErrors = validateInquiryForm(values);
    setErrors(validationErrors);
    if (!isInquiryValid(validationErrors)) {
      return;
    }

    setSubmitting(true);
    const result = await submitInstitutionInquiry(values);
    setSubmitting(false);

    if (!result.ok) {
      setSubmitError(
        result.errorCode === 'not_configured'
          ? t.cta.errors.notConfigured
          : t.cta.errors.submitFailed
      );
      return;
    }

    setSubmitted(true);
  };

  // Handles reset event.
  const handleReset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setSubmitError(null);
    setSubmitted(false);
  };

  const getErrorMessage = (field: keyof InquiryFormValues): string | undefined => {
    const key = errors[field];
    if (!key) {
      return undefined;
    }
    return t.cta.errors[key as keyof typeof t.cta.errors];
  };

  return (
    <SurfaceCard className="p-6 sm:p-8">
      <h3 className="text-lg font-bold text-[var(--color-text)] mb-5">
        {t.cta.formTitle}
      </h3>

      {submitted ? (
        <div className="space-y-5">
          <AlertBanner tone="success" title={t.cta.successTitle}>
            <p>{t.cta.successBody}</p>
          </AlertBanner>
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 text-sm space-y-1.5">
            <p className="font-medium text-[var(--color-text)]">{values.name}</p>
            <p className="text-[var(--color-text-secondary)]">
              {values.institution} · {t.cta.roleOptions[values.role]}
            </p>
            <p className="text-[var(--color-text-muted)]">
              {values.email}
              {values.phone ? ` · ${values.phone}` : ''}
            </p>
          </div>
          <Button variant="outline" onClick={handleReset}>
            {t.cta.submitAnother}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {submitError ? <AlertBanner tone="error">{submitError}</AlertBanner> : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput
              id="inquiry-name"
              label={t.cta.nameLabel}
              placeholder={t.cta.namePlaceholder}
              value={values.name}
              onChange={(e) => handleChange('name', e.target.value)}
              error={getErrorMessage('name')}
              disabled={submitting}
              required
            />
            <TextInput
              id="inquiry-institution"
              label={t.cta.institutionLabel}
              placeholder={t.cta.institutionPlaceholder}
              value={values.institution}
              onChange={(e) => handleChange('institution', e.target.value)}
              error={getErrorMessage('institution')}
              disabled={submitting}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput
              id="inquiry-email"
              type="email"
              label={t.cta.emailLabel}
              placeholder={t.cta.emailPlaceholder}
              value={values.email}
              onChange={(e) => handleChange('email', e.target.value)}
              error={getErrorMessage('email')}
              disabled={submitting}
              required
            />
            <TextInput
              id="inquiry-phone"
              type="tel"
              label={t.cta.phoneLabel}
              placeholder={t.cta.phonePlaceholder}
              value={values.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              error={getErrorMessage('phone')}
              disabled={submitting}
            />
          </div>

          <SelectInput
            id="inquiry-role"
            label={t.cta.roleLabel}
            value={values.role}
            disabled={submitting}
            onChange={(e) =>
              handleChange('role', e.target.value as InquiryFormValues['role'])
            }
            options={[
              { value: 'administrator', label: t.cta.roleOptions.administrator },
              { value: 'teacher', label: t.cta.roleOptions.teacher },
              { value: 'student', label: t.cta.roleOptions.student },
              { value: 'parent', label: t.cta.roleOptions.parent },
            ]}
          />

          <TextAreaInput
            id="inquiry-message"
            label={t.cta.messageLabel}
            placeholder={t.cta.messagePlaceholder}
            value={values.message}
            onChange={(e) => handleChange('message', e.target.value)}
            error={getErrorMessage('message')}
            disabled={submitting}
            rows={4}
            required
          />

          <div className="pt-2 space-y-3">
            <Button type="submit" fullWidth disabled={submitting}>
              {submitting ? t.cta.submittingButton : t.cta.submitButton}
            </Button>
            <p className="text-xs text-[var(--color-text-muted)] text-center">
              {t.cta.note}
            </p>
          </div>
        </form>
      )}
    </SurfaceCard>
  );
}
