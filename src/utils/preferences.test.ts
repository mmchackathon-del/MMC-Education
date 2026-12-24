/**
 * Unit tests covering preferences behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidLanguage,
  resolveInitialLanguage,
} from './preferences';

// Verify: validates language values strictly.
test('validates language values strictly', () => {
  assert.equal(isValidLanguage('en'), true);
  assert.equal(isValidLanguage('ne'), true);
  assert.equal(isValidLanguage('fr'), false);
  assert.equal(isValidLanguage(undefined), false);
});

// Verify: resolves initial language with English fallback.
test('resolves initial language with English fallback', () => {
  assert.equal(resolveInitialLanguage('ne'), 'ne');
  assert.equal(resolveInitialLanguage('en'), 'en');
  assert.equal(resolveInitialLanguage('unknown'), 'en');
  assert.equal(resolveInitialLanguage(null), 'en');
});
