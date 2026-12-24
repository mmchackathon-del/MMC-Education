// Module imports and dependencies.
import type { InquiryFormErrors, InquiryFormValues } from '../types';

/**
 * Module constant for email pattern.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/**
 * Module constant for phone pattern.
 */
const PHONE_PATTERN = /^[+\d\s\-()]{7,20}$/;

/**
 * Strips leading/trailing whitespace and removes ASCII control characters safely.
 */
export function sanitizeTextInput(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

/**
 * Validates inquiry form fields and returns translation keys for any errors found.
 */
export function validateInquiryForm(values: InquiryFormValues): InquiryFormErrors {
  const errors: InquiryFormErrors = {};
  const name = sanitizeTextInput(values.name);
  const institution = sanitizeTextInput(values.institution);
  const email = sanitizeTextInput(values.email);
  const phone = sanitizeTextInput(values.phone);
  const message = sanitizeTextInput(values.message);

  if (name.length < 2) {
    errors.name = 'nameRequired';
  }
  if (institution.length < 2) {
    errors.institution = 'institutionRequired';
  }
  if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'emailInvalid';
  }
  if (phone.length > 0 && !PHONE_PATTERN.test(phone)) {
    errors.phone = 'phoneInvalid';
  }
  if (message.length < 10) {
    errors.message = 'messageMin';
  }

  return errors;
}

/**
 * Returns true when an inquiry validation result contains zero errors.
 */
export function isInquiryValid(errors: InquiryFormErrors): boolean {
  return Object.keys(errors).length === 0;
}
