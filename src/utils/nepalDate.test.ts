/**
 * Unit tests covering nepal date behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { convertAdToBs, formatBsDate, formatDualDate, toNepaliDigits } from './nepalDate';

// Verify: converts AD dates to BS accurately across anchor and subsequent years.
test('converts AD dates to BS accurately across anchor and subsequent years', () => {
  const anchor = convertAdToBs('2021-04-14');
  assert.deepEqual(anchor, { year: 2078, month: 1, day: 1 });

  const later = convertAdToBs('2021-05-15');
  assert.deepEqual(later, { year: 2078, month: 2, day: 1 });

  assert.equal(convertAdToBs('invalid'), null);
  assert.equal(convertAdToBs('2010-01-01'), null);
});

// Verify: formats BS and dual dates cleanly in English and Nepali Unicode.
test('formats BS and dual dates cleanly in English and Nepali Unicode', () => {
  const bs = { year: 2082, month: 1, day: 1 };
  assert.equal(formatBsDate(bs, 'en'), '1 Baisakh 2082 BS');
  assert.equal(formatBsDate(bs, 'ne'), '२०८२ वैशाख १');
  assert.equal(toNepaliDigits('2082-01-15'), '२०८२-०१-१५');
  assert.match(formatDualDate('2021-04-14', 'en'), /2078 BS \(2021-04-14\)/);
});
