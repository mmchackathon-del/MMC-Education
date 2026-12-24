// Module imports and dependencies.
import type { LmsCourseProgressSummary, LmsLessonProgressRecord } from '../types';

/**
 * Module constant for lms material max bytes.
 */
export const LMS_MATERIAL_MAX_BYTES = 25 * 1024 * 1024;
/**
 * Module constant for lms submission max bytes.
 */
export const LMS_SUBMISSION_MAX_BYTES = 10 * 1024 * 1024;

/**
 * Module constant for material allowed mimes.
 */
const MATERIAL_ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
]);

/**
 * Module constant for submission allowed mimes.
 */
const SUBMISSION_ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
]);

/**
 * Module constant for material allowed exts.
 */
const MATERIAL_ALLOWED_EXTS = new Set([
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'ppt',
  'pptx',
  'doc',
  'docx',
  'xlsx',
  'txt',
  'csv',
]);

/**
 * Module constant for submission allowed exts.
 */
const SUBMISSION_ALLOWED_EXTS = new Set([
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'doc',
  'docx',
  'pptx',
  'txt',
]);

/**
 * Module constant for blocked exts.
 */
const BLOCKED_EXTS = new Set([
  'svg',
  'html',
  'htm',
  'js',
  'mjs',
  'ts',
  'exe',
  'sh',
  'bat',
  'cmd',
  'php',
  'py',
  'jar',
]);

/**
 * Extracts a lowercase file extension safely without leading dots.
 */
function getFileExtension(fileName: string): string {
  const parts = fileName.trim().toLowerCase().split('.');
  if (parts.length < 2) {
    return '';
  }
  return parts[parts.length - 1] ?? '';
}

/**
 * Sanitizes a user-supplied filename to prevent path traversal or unsafe storage keys.
 */
export function sanitizeFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? 'file';
  const cleaned = base
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^_+|_+$/g, '');
  return (cleaned || 'document').slice(0, 80);
}

/**
 * Validates file type, blocked extensions, and size limits for LMS material or submission uploads.
 */
export function validateLmsFileUpload(
  file: { name: string; size: number; type: string },
  purpose: 'material' | 'submission'
): { valid: boolean; reason?: 'empty' | 'too_large' | 'blocked_type' | 'invalid_type' } {
  if (!file.size || file.size <= 0) {
    return { valid: false, reason: 'empty' };
  }
  const maxBytes = purpose === 'material' ? LMS_MATERIAL_MAX_BYTES : LMS_SUBMISSION_MAX_BYTES;
  if (file.size > maxBytes) {
    return { valid: false, reason: 'too_large' };
  }
  const ext = getFileExtension(file.name);
  if (BLOCKED_EXTS.has(ext)) {
    return { valid: false, reason: 'blocked_type' };
  }
  const allowedExts = purpose === 'material' ? MATERIAL_ALLOWED_EXTS : SUBMISSION_ALLOWED_EXTS;
  const allowedMimes = purpose === 'material' ? MATERIAL_ALLOWED_MIMES : SUBMISSION_ALLOWED_MIMES;
  const mimeLower = file.type.trim().toLowerCase();

  if (!allowedExts.has(ext)) {
    return { valid: false, reason: 'invalid_type' };
  }
  if (mimeLower && !allowedMimes.has(mimeLower)) {
    return { valid: false, reason: 'invalid_type' };
  }
  return { valid: true };
}

/**
 * Builds a collision-resistant storage path scoped strictly by institution, course, and optional student.
 */
export function buildLmsStoragePath(params: {
  institutionId: string;
  courseId: string;
  fileName: string;
  uniqueId: string;
  assignmentId?: string;
  studentUserId?: string;
}): string {
  const safeName = sanitizeFileName(params.fileName);
  const safeId = params.uniqueId.replace(/[^a-zA-Z0-9-]+/g, '').slice(0, 36) || 'item';
  if (params.assignmentId && params.studentUserId) {
    return `${params.institutionId}/${params.courseId}/${params.assignmentId}/${params.studentUserId}/${safeId}_${safeName}`;
  }
  return `${params.institutionId}/${params.courseId}/${safeId}_${safeName}`;
}

/**
 * Converts trusted YouTube or Vimeo HTTPS URLs into strict embeddable player URLs.
 */
export function resolveSafeVideoEmbedUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') {
    return null;
  }
  const host = parsed.hostname.toLowerCase();

  if (host === 'youtu.be') {
    const videoId = parsed.pathname.slice(1).split('/')[0] ?? '';
    return /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)
      ? `https://www.youtube-nocookie.com/embed/${videoId}`
      : null;
  }
  if (host === 'www.youtube.com' || host === 'youtube.com' || host === 'www.youtube-nocookie.com') {
    if (parsed.pathname === '/watch') {
      const videoId = parsed.searchParams.get('v') ?? '';
      return /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)
        ? `https://www.youtube-nocookie.com/embed/${videoId}`
        : null;
    }
    const embedMatch = /^\/embed\/([a-zA-Z0-9_-]{6,20})$/.exec(parsed.pathname);
    if (embedMatch) {
      return `https://www.youtube-nocookie.com/embed/${embedMatch[1]}`;
    }
    return null;
  }
  if (host === 'vimeo.com' || host === 'www.vimeo.com') {
    const idMatch = /^\/(\d{5,15})$/.exec(parsed.pathname);
    return idMatch ? `https://player.vimeo.com/video/${idMatch[1]}` : null;
  }
  if (host === 'player.vimeo.com') {
    const idMatch = /^\/video\/(\d{5,15})$/.exec(parsed.pathname);
    return idMatch ? `https://player.vimeo.com/video/${idMatch[1]}` : null;
  }
  return null;
}

/**
 * Validates external educational resource links allowing only HTTP and HTTPS schemes.
 */
export function isSafeResourceUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Formats byte counts cleanly for downloadable material cards.
 */
export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) {
    return '—';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Computes lesson completion percentages and resume pointer from loaded records.
 */
export function computeCourseProgress(params: {
  publishedLessonIds: readonly string[];
  progressRows: readonly LmsLessonProgressRecord[];
  totalAssignments: number;
  submittedAssignments: number;
}): LmsCourseProgressSummary {
  const publishedSet = new Set(params.publishedLessonIds);
  const completedSet = new Set<string>();
  let latestLessonId: string | null = null;
  let latestTimestamp = '';

  for (const row of params.progressRows) {
    if (row.is_completed && publishedSet.has(row.lesson_id)) {
      completedSet.add(row.lesson_id);
    }
    if (publishedSet.has(row.lesson_id) && row.last_accessed_at >= latestTimestamp) {
      latestTimestamp = row.last_accessed_at;
      latestLessonId = row.lesson_id;
    }
  }

  const total_lessons = publishedSet.size;
  const completed_lessons = completedSet.size;
  const progress_percent =
    total_lessons === 0 ? 0 : Math.round((completed_lessons / total_lessons) * 1000) / 10;

  return {
    total_lessons,
    completed_lessons,
    progress_percent,
    total_assignments: params.totalAssignments,
    submitted_assignments: params.submittedAssignments,
    last_lesson_id: latestLessonId,
  };
}

/**
 * Checks whether an assignment submission should be flagged as late relative to its deadline.
 */
export function isSubmissionLate(dueAt: string | null | undefined, submittedAt: string): boolean {
  if (!dueAt) {
    return false;
  }
  const dueMs = Date.parse(dueAt);
  const subMs = Date.parse(submittedAt);
  if (Number.isNaN(dueMs) || Number.isNaN(subMs)) {
    return false;
  }
  return subMs > dueMs;
}

/**
 * Validates course creation inputs before saving to Supabase.
 */
export function validateCourseInput(input: {
  title: string;
  code: string;
  available_from?: string;
  available_until?: string;
}): Partial<Record<'title' | 'code' | 'dates', string>> {
  const errors: Partial<Record<'title' | 'code' | 'dates', string>> = {};
  if (input.title.trim().length < 3) errors.title = 'title_required';
  if (!/^[A-Z0-9_-]{2,24}$/i.test(input.code.trim())) errors.code = 'code_invalid';
  if (
    input.available_from &&
    input.available_until &&
    input.available_until < input.available_from
  ) {
    errors.dates = 'date_order';
  }
  return errors;
}

/**
 * Validates assignment grading marks strictly against zero and assignment max_marks.
 */
export function validateAssignmentGrade(
  rawScore: string,
  maxMarks: number
): { valid: boolean; score?: number; error?: 'invalid_number' | 'out_of_range' } {
  const parsed = Number.parseFloat(rawScore);
  if (!Number.isFinite(parsed)) {
    return { valid: false, error: 'invalid_number' };
  }
  if (parsed < 0 || parsed > maxMarks) {
    return { valid: false, error: 'out_of_range' };
  }
  return { valid: true, score: Math.round(parsed * 100) / 100 };
}
