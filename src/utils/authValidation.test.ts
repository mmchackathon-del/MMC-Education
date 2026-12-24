/**
 * Unit tests covering auth validation behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluatePasswordStrength,
  isSafeAvatarUrl,
  isValidEmail,
  validateProfileUpdate,
} from './authValidation';

// Verify: evaluates password complexity rules strictly.
test('evaluates password complexity rules strictly', () => {
  const weak = evaluatePasswordStrength('short');
  assert.equal(weak.isValid, false);
  assert.equal(weak.minLength, false);

  const missingDigit = evaluatePasswordStrength('SikshaNepal');
  assert.equal(missingDigit.isValid, false);
  assert.equal(missingDigit.hasNumber, false);

  const strong = evaluatePasswordStrength('Siksha2026');
  assert.equal(strong.isValid, true);
});

// Verify: validates email addresses and blocks unsafe avatar URL schemes.
test('validates email addresses and blocks unsafe avatar URL schemes', () => {
  assert.equal(isValidEmail('teacher@school.edu.np'), true);
  assert.equal(isValidEmail('invalid-email'), false);

  assert.equal(isSafeAvatarUrl(''), true);
  assert.equal(isSafeAvatarUrl('https://cdn.example.com/avatar.png'), true);
  assert.equal(isSafeAvatarUrl('http://insecure.example.com/a.png'), false);
  assert.equal(isSafeAvatarUrl('javascript:alert(1)'), false);
  assert.equal(isSafeAvatarUrl('data:image/svg+xml,<svg/>'), false);
});

// Verify: validates profile update payloads accurately.
test('validates profile update payloads accurately', () => {
  const invalid = validateProfileUpdate({
    full_name: 'A',
    phone: 'bad-phone',
    avatar_url: 'javascript:void(0)',
    address: 'Kathmandu',
    date_of_birth: '2999-01-01',
    gender: 'other',
    bio: 'Valid bio',
  });
  assert.equal(invalid.full_name, 'nameRequired');
  assert.equal(invalid.phone, 'phoneInvalid');
  assert.equal(invalid.avatar_url, 'avatarInvalid');
  assert.equal(invalid.date_of_birth, 'dobInvalid');

  const valid = validateProfileUpdate({
    full_name: 'Ramesh Adhikari',
    phone: '+977 9801234567',
    avatar_url: 'https://cdn.example.com/ramesh.jpg',
    address: 'Lalitpur',
    date_of_birth: '1992-05-12',
    gender: 'male',
    bio: 'Secondary mathematics educator.',
  });
  assert.deepEqual(valid, {});
});
