/**
 * Unit tests covering validation behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { isInquiryValid, sanitizeTextInput, validateInquiryForm } from './validation';

// Verify: sanitizes control characters and surrounding whitespace.
test('sanitizes control characters and surrounding whitespace', () => {
  assert.equal(sanitizeTextInput('  Sita\u0000 Sharma\n '), 'Sita Sharma');
});

// Verify: accepts valid inquiry submissions with optional phone blank.
test('accepts valid inquiry submissions with optional phone blank', () => {
  const errors = validateInquiryForm({
    name: 'Aarav Adhikari',
    institution: 'Himalaya Secondary School',
    email: 'principal@himalayaschool.edu.np',
    phone: '',
    role: 'administrator',
    message: 'We would like to review the bilingual curriculum rollout plan.',
  });
  assert.equal(isInquiryValid(errors), true);
});

// Verify: flags invalid required fields and malformed contact details.
test('flags invalid required fields and malformed contact details', () => {
  const errors = validateInquiryForm({
    name: 'A',
    institution: '',
    email: 'not-an-email',
    phone: 'abc-invalid',
    role: 'teacher',
    message: 'Too short',
  });
  assert.equal(errors.name, 'nameRequired');
  assert.equal(errors.institution, 'institutionRequired');
  assert.equal(errors.email, 'emailInvalid');
  assert.equal(errors.phone, 'phoneInvalid');
  assert.equal(errors.message, 'messageMin');
  assert.equal(isInquiryValid(errors), false);
});
