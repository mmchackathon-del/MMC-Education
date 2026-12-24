/**
 * Unit tests covering communication behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import type { NoticeRecord, NotificationRecord } from '../types';
import {
  countUnreadNotifications,
  filterNoticesList,
  isSafeAttachmentUrl,
  mergeUniqueNotifications,
  validateMessageBody,
  validateNoticeInput,
} from './communication';

// Verify: validates notices, safe attachment URLs, and messages.
test('validates notices, safe attachment URLs, and messages', () => {
  assert.equal(isSafeAttachmentUrl('https://example.edu.np/notice.pdf'), true);
  assert.equal(isSafeAttachmentUrl('/files/circular.pdf'), true);
  assert.equal(isSafeAttachmentUrl('javascript:alert(1)'), false);
  assert.equal(isSafeAttachmentUrl('data:text/html,<script>alert(1)</script>'), false);

  assert.ok(
    validateNoticeInput({
      title: 'Exam Schedule',
      body: 'Starts Sunday',
      audience: 'class_specific',
      targetClassId: null,
    })
  );
  assert.ok(
    validateNoticeInput({
      title: 'Holiday',
      body: 'Closed tomorrow',
      audience: 'institution_all',
      attachmentUrl: 'javascript:void(0)',
    })
  );
  assert.equal(
    validateNoticeInput({
      title: 'Holiday',
      body: 'Closed tomorrow',
      audience: 'institution_all',
      attachmentUrl: 'https://example.edu.np/holiday.pdf',
    }),
    null
  );

  assert.ok(validateMessageBody('   '));
  assert.ok(validateMessageBody('x'.repeat(4001)));
  assert.equal(validateMessageBody('Hello teacher'), null);
});

// Verify: merges realtime notifications idempotently and counts unread accurately.
test('merges realtime notifications idempotently and counts unread accurately', () => {
  const base: NotificationRecord = {
    id: 'n1',
    institution_id: 'i1',
    recipient_user_id: 'u1',
    category: 'fee',
    title: 'Fee Reminder',
    body: 'Due soon',
    action_url: '/dashboard/finance',
    dedupe_key: 'fee_due_1',
    read_at: null,
    created_at: '2026-05-01T10:00:00Z',
  };
  const duplicateKey: NotificationRecord = {
    ...base,
    id: 'n2',
    created_at: '2026-05-01T11:00:00Z',
  };
  const newItem: NotificationRecord = {
    ...base,
    id: 'n3',
    category: 'result',
    title: 'Result Published',
    dedupe_key: 'result_pub_1',
    read_at: '2026-05-01T12:05:00Z',
    created_at: '2026-05-01T12:00:00Z',
  };

  const merged = mergeUniqueNotifications([base], [duplicateKey, newItem]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0]?.id, 'n3');
  assert.equal(countUnreadNotifications(merged), 1);
});

// Verify: filters notices by audience and keyword.
test('filters notices by audience and keyword', () => {
  const notices: NoticeRecord[] = [
    {
      id: '1',
      institution_id: 'i1',
      title: 'Parent Meeting',
      body: 'Meeting on Friday',
      audience: 'parents',
      target_class_id: null,
      status: 'published',
      priority: 'normal',
      scheduled_for: null,
      published_at: '2026-05-01T08:00:00Z',
      expires_at: null,
      attachment_name: null,
      attachment_path: null,
      attachment_url: null,
      created_by: 'u1',
      created_at: '2026-05-01T08:00:00Z',
      updated_at: '2026-05-01T08:00:00Z',
    },
  ];
  assert.equal(filterNoticesList(notices, 'friday', 'parents').length, 1);
  assert.equal(filterNoticesList(notices, 'friday', 'students').length, 0);
  assert.equal(filterNoticesList(notices, 'exam', 'all').length, 0);
});
