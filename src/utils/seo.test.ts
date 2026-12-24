/**
 * Unit tests covering seo behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { getRouteSeoMeta } from './seo';

// Verify: marks public marketing pages indexable and private workspace/auth routes noindex.
test('marks public marketing pages indexable and private workspace/auth routes noindex', () => {
  const home = getRouteSeoMeta('/', 'en');
  assert.equal(home.robots, 'index, follow');
  assert.equal(home.isPublicIndexable, true);

  const servicesNe = getRouteSeoMeta('/services', 'ne');
  assert.equal(servicesNe.robots, 'index, follow');
  assert.equal(servicesNe.title.includes('शिक्षा नेपाल'), true);

  const dashboard = getRouteSeoMeta('/dashboard', 'en');
  assert.equal(dashboard.robots, 'noindex, nofollow');
  assert.equal(dashboard.isPublicIndexable, false);

  const audit = getRouteSeoMeta('/dashboard/audit', 'en');
  assert.equal(audit.robots, 'noindex, nofollow');

  const login = getRouteSeoMeta('/login', 'en');
  assert.equal(login.robots, 'noindex, nofollow');

  const unknown = getRouteSeoMeta('/does-not-exist', 'en');
  assert.equal(unknown.robots, 'noindex, nofollow');
});
