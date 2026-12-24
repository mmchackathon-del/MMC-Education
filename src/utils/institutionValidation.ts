// Module imports and dependencies.
import { INSTITUTION_TYPE_OPTIONS, NEPAL_PROVINCES } from '../config/nepal';
import type { InstitutionFormPayload } from '../types';
import { isSafeAvatarUrl, isValidEmail } from './authValidation';

/**
 * Interface defining InstitutionValidationErrors.
 */
export interface InstitutionValidationErrors {
  name?: string;
  code?: string;
  institution_type?: string;
  province?: string;
  district?: string;
  ward?: string;
  email?: string;
  phone?: string;
  website?: string;
  logo_url?: string;
}

/**
 * Interface defining SessionValidationErrors.
 */
export interface SessionValidationErrors {
  name?: string;
  start_date?: string;
  end_date?: string;
}

/**
 * Interface defining DepartmentValidationErrors.
 */
export interface DepartmentValidationErrors {
  name?: string;
  code?: string;
}

/**
 * Interface defining ClassValidationErrors.
 */
export interface ClassValidationErrors {
  name?: string;
  grade_level?: string;
  capacity?: string;
}

/**
 * Module constant for valid types.
 */
const VALID_TYPES = new Set<string>(INSTITUTION_TYPE_OPTIONS.map((i) => i.value));
/**
 * Module constant for valid provinces.
 */
const VALID_PROVINCES = new Set<string>(NEPAL_PROVINCES.map((p) => p.value));
/**
 * Module constant for code pattern.
 */
const CODE_PATTERN = /^[A-Z0-9_-]{2,24}$/i;
/**
 * Module constant for phone pattern.
 */
const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

/**
 * Validates institution registration and profile update payloads before submission.
 */
export function validateInstitutionPayload(
  payload: InstitutionFormPayload
): InstitutionValidationErrors {
  const errors: InstitutionValidationErrors = {};

  if (payload.name.trim().length < 2) {
    errors.name = 'name_required';
  }
  if (!CODE_PATTERN.test(payload.code.trim())) {
    errors.code = 'code_invalid';
  }
  if (!VALID_TYPES.has(payload.institution_type)) {
    errors.institution_type = 'type_invalid';
  }
  if (!VALID_PROVINCES.has(payload.province)) {
    errors.province = 'province_invalid';
  }
  if (payload.district.trim().length < 2) {
    errors.district = 'district_required';
  }
  if (payload.ward && payload.ward.trim().length > 0) {
    const wardNum = Number(payload.ward.trim());
    if (!Number.isInteger(wardNum) || wardNum < 1 || wardNum > 35) {
      errors.ward = 'ward_invalid';
    }
  }
  if (payload.email && payload.email.trim().length > 0 && !isValidEmail(payload.email)) {
    errors.email = 'email_invalid';
  }
  if (payload.phone && payload.phone.trim().length > 0 && !PHONE_PATTERN.test(payload.phone.trim())) {
    errors.phone = 'phone_invalid';
  }
  if (payload.website && payload.website.trim().length > 0 && !isSafeAvatarUrl(payload.website)) {
    errors.website = 'url_https_only';
  }
  if (payload.logo_url && payload.logo_url.trim().length > 0 && !isSafeAvatarUrl(payload.logo_url)) {
    errors.logo_url = 'url_https_only';
  }

  return errors;
}

/**
 * Validates academic session creation payloads ensuring chronological date bounds.
 */
export function validateAcademicSession(input: {
  name: string;
  start_date: string;
  end_date: string;
}): SessionValidationErrors {
  const errors: SessionValidationErrors = {};
  if (input.name.trim().length < 2) {
    errors.name = 'name_required';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.start_date)) {
    errors.start_date = 'date_invalid';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.end_date)) {
    errors.end_date = 'date_invalid';
  }
  if (!errors.start_date && !errors.end_date && input.end_date <= input.start_date) {
    errors.end_date = 'date_order';
  }
  return errors;
}

/**
 * Validates department creation payloads.
 */
export function validateDepartment(input: {
  name: string;
  code: string;
}): DepartmentValidationErrors {
  const errors: DepartmentValidationErrors = {};
  if (input.name.trim().length < 2) {
    errors.name = 'name_required';
  }
  if (!CODE_PATTERN.test(input.code.trim())) {
    errors.code = 'code_invalid';
  }
  return errors;
}

/**
 * Validates class and section configuration payloads.
 */
export function validateAcademicClass(input: {
  name: string;
  grade_level: string;
  capacity: number;
}): ClassValidationErrors {
  const errors: ClassValidationErrors = {};
  if (input.name.trim().length < 1) {
    errors.name = 'name_required';
  }
  if (input.grade_level.trim().length < 1) {
    errors.grade_level = 'grade_required';
  }
  if (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 500) {
    errors.capacity = 'capacity_invalid';
  }
  return errors;
}
