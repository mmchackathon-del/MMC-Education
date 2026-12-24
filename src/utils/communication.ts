// Module imports and dependencies.
import type { NoticeAudience, NoticeRecord, NotificationRecord } from '../types';

/**
 * Validates institutional notice fields before saving or publishing.
 */
export function validateNoticeInput(input: {
  title: string;
  body: string;
  audience: NoticeAudience;
  targetClassId?: string | null;
  attachmentUrl?: string | null;
}): string | null {
  if (!input.title || input.title.trim().length < 2) {
    return 'Notice title must be at least 2 characters.';
  }
  if (!input.body || input.body.trim().length < 2) {
    return 'Notice message cannot be empty.';
  }
  if (input.audience === 'class_specific' && !input.targetClassId) {
    return 'Please select a target class for class-specific notices.';
  }
  if (input.attachmentUrl && !isSafeAttachmentUrl(input.attachmentUrl)) {
    return 'Attachment URL must begin with https://, http://, or a safe relative path.';
  }
  return null;
}

/**
 * Checks whether an attachment or action link uses an allowlisted safe URL scheme.
 */
export function isSafeAttachmentUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Validates chat message text length and content prior to sending.
 */
export function validateMessageBody(body: string): string | null {
  const trimmed = body.trim();
  if (trimmed.length === 0) {
    return 'Message cannot be empty.';
  }
  if (trimmed.length > 4000) {
    return 'Message exceeds the 4000 character limit.';
  }
  return null;
}

/**
 * Idempotently merges incoming realtime notifications while preventing duplicate entries.
 */
export function mergeUniqueNotifications(
  existing: NotificationRecord[],
  incoming: NotificationRecord[]
): NotificationRecord[] {
  const byId = new Map<string, NotificationRecord>();
  const seenDedupeKeys = new Set<string>();

  for (const item of existing) {
    byId.set(item.id, item);
    if (item.dedupe_key) {
      seenDedupeKeys.add(`${item.recipient_user_id}:${item.dedupe_key}`);
    }
  }

  for (const item of incoming) {
    const existingItem = byId.get(item.id);
    if (existingItem) {
      byId.set(item.id, item);
      continue;
    }
    const dedupeToken = item.dedupe_key ? `${item.recipient_user_id}:${item.dedupe_key}` : null;
    if (dedupeToken && seenDedupeKeys.has(dedupeToken)) {
      continue;
    }
    byId.set(item.id, item);
    if (dedupeToken) {
      seenDedupeKeys.add(dedupeToken);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

/**
 * Counts unread notifications accurately across a list.
 */
export function countUnreadNotifications(items: NotificationRecord[]): number {
  let count = 0;
  for (const item of items) {
    if (!item.read_at) {
      count += 1;
    }
  }
  return count;
}

/**
 * Filters notices by search term and audience scope on the client when already scoped by RLS.
 */
export function filterNoticesList(
  notices: NoticeRecord[],
  query: string,
  audience: NoticeAudience | 'all'
): NoticeRecord[] {
  const normalized = query.trim().toLowerCase();
  return notices.filter((notice) => {
    if (audience !== 'all' && notice.audience !== audience) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    return (
      notice.title.toLowerCase().includes(normalized) ||
      notice.body.toLowerCase().includes(normalized)
    );
  });
}

/**
 * Checks whether the current browser exposes the Web Notification API safely.
 */
export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  return window.Notification.permission;
}
