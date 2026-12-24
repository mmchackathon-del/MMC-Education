/**
 * Unit tests covering routing behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { isDashboardPath, matchKnownRoute, normalizePath } from './routing';

// Verify: normalizes paths consistently.
test('normalizes paths consistently', () => {
  assert.equal(normalizePath('/'), '/');
  assert.equal(normalizePath('/services/'), '/services');
  assert.equal(normalizePath('//dashboard///settings?tab=1#top'), '/dashboard/settings');
  assert.equal(normalizePath('institutions'), '/institutions');
});

// Verify: matches known routes and rejects unknown paths.
test('matches known routes and rejects unknown paths', () => {
  assert.equal(matchKnownRoute('/'), '/');
  assert.equal(matchKnownRoute('/dashboard/architecture/'), '/dashboard/architecture');
  assert.equal(matchKnownRoute('/dashboard/finance'), '/dashboard/finance');
  assert.equal(matchKnownRoute('/dashboard/communication/'), '/dashboard/communication');
  assert.equal(
    matchKnownRoute('/dashboard/communication?tab=notifications'),
    '/dashboard/communication'
  );
  assert.equal(matchKnownRoute('/auth/callback'), '/auth/callback');
  assert.equal(matchKnownRoute('/nonexistent'), null);
});

// Verify: detects dashboard routes reliably.
test('detects dashboard routes reliably', () => {
  assert.equal(isDashboardPath('/dashboard'), true);
  assert.equal(isDashboardPath('/dashboard/audit'), true);
  assert.equal(isDashboardPath('/dashboard/finance'), true);
  assert.equal(isDashboardPath('/services'), false);
  assert.equal(isDashboardPath('/'), false);
});
