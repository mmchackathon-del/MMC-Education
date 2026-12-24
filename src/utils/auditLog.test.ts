/**
 * Unit tests covering audit log behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortAuditEntries,
  getSamplePreviewAuditEntries,
  normalizeActivityLog,
  normalizeExamAuditLog,
  normalizeFinanceAuditLog,
} from './auditLog';

// Verify: normalizes activity, exam, and finance audit entries consistently.
test('normalizes activity, exam, and finance audit entries consistently', () => {
  const act = normalizeActivityLog({
    id: '1',
    institution_id: 'inst-1',
    actor_user_id: 'u-1',
    action_type: 'profile.role_updated',
    entity_type: 'profile',
    entity_id: 'u-2',
    summary: 'Updated role',
    created_at: '2026-04-12T10:00:00.000Z',
  });
  assert.equal(act.domain, 'security');

  const exm = normalizeExamAuditLog({
    id: '2',
    institution_id: 'inst-1',
    examination_id: 'e-1',
    actor_user_id: 'u-1',
    action: 'RESULTS_PUBLISHED',
    entity_type: 'examination',
    entity_id: 'e-1',
    previous_data: null,
    next_data: null,
    created_at: '2026-04-12T11:00:00.000Z',
  });
  assert.equal(exm.domain, 'exam');

  const fin = normalizeFinanceAuditLog({
    id: '3',
    institution_id: 'inst-1',
    actor_user_id: 'u-1',
    entity_type: 'fee_payment',
    entity_id: 'p-1',
    action: 'RECEIPT_ISSUED',
    amount_npr: 4500,
    created_at: '2026-04-12T12:00:00.000Z',
  });
  assert.equal(fin.domain, 'finance');

  const sorted = filterAndSortAuditEntries({
    entries: [act, exm, fin],
    domain: 'all',
    query: '',
  });
  assert.deepEqual(
    sorted.map((x) => x.id),
    ['fin-3', 'exm-2', 'act-1']
  );

  const previewOnlyExam = filterAndSortAuditEntries({
    entries: getSamplePreviewAuditEntries(),
    domain: 'exam',
    query: 'published',
  });
  assert.equal(previewOnlyExam.length, 1);
});
