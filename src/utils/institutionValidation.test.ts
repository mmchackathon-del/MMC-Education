/**
 * Unit tests covering institution validation behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAcademicClass,
  validateAcademicSession,
  validateDepartment,
  validateInstitutionPayload,
} from './institutionValidation';

// Verify: validates Nepal institution registration payloads strictly.
test('validates Nepal institution registration payloads strictly', () => {
  const valid = validateInstitutionPayload({
    name: 'Shree Janasewa Secondary School',
    code: 'SJSS-01',
    logo_url: 'https://example.edu.np/logo.png',
    registration_number: 'REG-2082-001',
    institution_type: 'school',
    province: 'Bagmati',
    district: 'Kathmandu',
    municipality: 'Kathmandu Metropolitan City',
    ward: '10',
    address: 'Baneshwor',
    email: 'info@janasewa.edu.np',
    phone: '+977 01-4455667',
    website: 'https://janasewa.edu.np',
    description: 'Community secondary school.',
  });
  assert.deepEqual(valid, {});

  const invalid = validateInstitutionPayload({
    name: 'A',
    code: 'bad code!',
    logo_url: 'http://insecure.example.com/logo.png',
    registration_number: null,
    institution_type: 'school',
    province: 'UnknownProvince',
    district: '',
    municipality: null,
    ward: '99',
    address: null,
    email: 'not-an-email',
    phone: 'abc',
    website: 'javascript:alert(1)',
    description: null,
  });
  assert.equal(invalid.name, 'name_required');
  assert.equal(invalid.code, 'code_invalid');
  assert.equal(invalid.province, 'province_invalid');
  assert.equal(invalid.district, 'district_required');
  assert.equal(invalid.ward, 'ward_invalid');
  assert.equal(invalid.email, 'email_invalid');
  assert.equal(invalid.phone, 'phone_invalid');
  assert.equal(invalid.website, 'url_https_only');
  assert.equal(invalid.logo_url, 'url_https_only');
});

// Verify: validates academic sessions, departments, and classes.
test('validates academic sessions, departments, and classes', () => {
  assert.deepEqual(
    validateAcademicSession({ name: '2082 BS', start_date: '2025-04-14', end_date: '2026-04-13' }),
    {}
  );
  assert.equal(
    validateAcademicSession({ name: 'X', start_date: '2026-05-01', end_date: '2026-04-01' }).end_date,
    'date_order'
  );

  assert.deepEqual(validateDepartment({ name: 'Science', code: 'SCI' }), {});
  assert.equal(validateDepartment({ name: 'S', code: '!' }).code, 'code_invalid');

  assert.deepEqual(validateAcademicClass({ name: 'Grade 10', grade_level: '10', capacity: 45 }), {});
  assert.equal(
    validateAcademicClass({ name: 'Grade 10', grade_level: '10', capacity: 900 }).capacity,
    'capacity_invalid'
  );
});
