/**
 * Unit tests covering dashboard metrics behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePaginationMeta,
  getInitials,
  normalizeDistributionBars,
} from './dashboardMetrics';

// Verify: normalizes distribution buckets accurately for accessible charts.
test('normalizes distribution buckets accurately for accessible charts', () => {
  const empty = normalizeDistributionBars([]);
  assert.deepEqual(empty, []);

  const zero = normalizeDistributionBars([{ label: 'Bagmati', count: 0 }]);
  assert.equal(zero[0].percent, 0);

  const bars = normalizeDistributionBars([
    { label: 'Bagmati', count: 10 },
    { label: 'Gandaki', count: 5 },
  ]);
  assert.equal(bars[0].percent, 100);
  assert.equal(bars[1].percent, 50);
});

// Verify: computes safe pagination bounds and user initials.
test('computes safe pagination bounds and user initials', () => {
  const pageEmpty = computePaginationMeta(0, 2, 10);
  assert.equal(pageEmpty.currentPage, 1);
  assert.equal(pageEmpty.totalPages, 1);
  assert.equal(pageEmpty.startIndex, 0);
  assert.equal(pageEmpty.endIndex, 0);
  assert.equal(pageEmpty.hasPrev, false);
  assert.equal(pageEmpty.hasNext, false);

  const page2 = computePaginationMeta(25, 2, 10);
  assert.equal(page2.currentPage, 2);
  assert.equal(page2.totalPages, 3);
  assert.equal(page2.startIndex, 11);
  assert.equal(page2.endIndex, 20);
  assert.equal(page2.hasPrev, true);
  assert.equal(page2.hasNext, true);

  assert.equal(getInitials('Sita Sharma'), 'SS');
  assert.equal(getInitials('admin@school.edu.np'), 'AD');
  assert.equal(getInitials(''), 'U');
});
