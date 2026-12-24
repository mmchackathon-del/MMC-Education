// Module imports and dependencies.
import type { ProfileUpdatePayload } from '../types';

/**
 * Module constant for email pattern.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/**
 * Module constant for phone pattern.
 */
const PHONE_PATTERN = /^[+\d\s\-()]{7,20}$/;

/**
 * Password strength evaluation detailing each satisfied requirement.
 */
export interface PasswordStrengthResult {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  isValid: boolean;
}

/**
 * Evaluates password complexity against baseline security requirements.
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  return {
    minLength,
    hasUpper,
    hasLower,
    hasNumber,
    isValid: minLength && hasUpper && hasLower && hasNumber,
  };
}

/**
 * Validates email format safely after trimming whitespace.
 */
export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

/**
 * Validates optional avatar URLs to permit only HTTPS image endpoints.
 */
export function isSafeAvatarUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validates editable profile form inputs before issuing a database update.
 */
export function validateProfileUpdate(payload: ProfileUpdatePayload): Partial<Record<keyof ProfileUpdatePayload, string>> {
  const errors: Partial<Record<keyof ProfileUpdatePayload, string>> = {};

  if (payload.full_name.trim().length < 2) {
    errors.full_name = 'nameRequired';
  }
  if (payload.phone && payload.phone.trim().length > 0 && !PHONE_PATTERN.test(payload.phone.trim())) {
    errors.phone = 'phoneInvalid';
  }
  if (payload.avatar_url && !isSafeAvatarUrl(payload.avatar_url)) {
    errors.avatar_url = 'avatarInvalid';
  }
  if (payload.date_of_birth && payload.date_of_birth.trim().length > 0) {
    const parsedDate = new Date(payload.date_of_birth);
    const now = new Date();
    if (Number.isNaN(parsedDate.getTime()) || parsedDate > now) {
      errors.date_of_birth = 'dobInvalid';
    }
  }
  if (payload.bio && payload.bio.length > 500) {
    errors.bio = 'bioTooLong';
  }

  return errors;
}
