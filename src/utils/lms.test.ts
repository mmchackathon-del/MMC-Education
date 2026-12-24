/**
 * Unit tests covering lms behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLmsStoragePath,
  computeCourseProgress,
  formatFileSize,
  isSafeResourceUrl,
  isSubmissionLate,
  resolveSafeVideoEmbedUrl,
  sanitizeFileName,
  validateAssignmentGrade,
  validateCourseInput,
  validateLmsFileUpload,
} from './lms';

// Verify: validates LMS upload MIME types, blocked extensions, and size limits.
test('validates LMS upload MIME types, blocked extensions, and size limits', () => {
  assert.equal(
    validateLmsFileUpload(
      { name: 'chapter1.pdf', size: 1024 * 500, type: 'application/pdf' },
      'material'
    ).valid,
    true
  );
  assert.equal(
    validateLmsFileUpload(
      { name: 'vector.svg', size: 1024, type: 'image/svg+xml' },
      'material'
    ).reason,
    'blocked_type'
  );
  assert.equal(
    validateLmsFileUpload(
      { name: 'script.html', size: 1024, type: 'text/html' },
      'submission'
    ).reason,
    'blocked_type'
  );
  assert.equal(
    validateLmsFileUpload(
      { name: 'big.pdf', size: 12 * 1024 * 1024, type: 'application/pdf' },
      'submission'
    ).reason,
    'too_large'
  );
  assert.equal(
    validateLmsFileUpload(
      { name: 'empty.pdf', size: 0, type: 'application/pdf' },
      'material'
    ).reason,
    'empty'
  );
});

// Verify: sanitizes filenames and builds scoped storage paths without traversal.
test('sanitizes filenames and builds scoped storage paths without traversal', () => {
  assert.equal(sanitizeFileName('../../etc/passwd'), 'passwd');
  assert.equal(sanitizeFileName('Math Notes (2083).pdf'), 'Math_Notes_2083_.pdf');
  const path = buildLmsStoragePath({
    institutionId: 'inst-1',
    courseId: 'course-2',
    assignmentId: 'asg-3',
    studentUserId: 'stu-4',
    uniqueId: 'abc-123',
    fileName: '../homework.pdf',
  });
  assert.equal(path, 'inst-1/course-2/asg-3/stu-4/abc-123_homework.pdf');
});

// Verify: resolves trusted HTTPS video embed URLs and blocks unsafe schemes.
test('resolves trusted HTTPS video embed URLs and blocks unsafe schemes', () => {
  assert.equal(
    resolveSafeVideoEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    resolveSafeVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    resolveSafeVideoEmbedUrl('https://vimeo.com/123456789'),
    'https://player.vimeo.com/video/123456789'
  );
  assert.equal(resolveSafeVideoEmbedUrl('javascript:alert(1)'), null);
  assert.equal(resolveSafeVideoEmbedUrl('https://evil.example/embed/12345'), null);
  assert.equal(isSafeResourceUrl('https://moest.gov.np/curriculum'), true);
  assert.equal(isSafeResourceUrl('javascript:alert(1)'), false);
  assert.equal(isSafeResourceUrl('data:text/html,<script>'), false);
});

// Verify: computes course progress, lateness, file sizes, course input, and grade bounds.
test('computes course progress, lateness, file sizes, course input, and grade bounds', () => {
  const progress = computeCourseProgress({
    publishedLessonIds: ['l1', 'l2', 'l3', 'l4'],
    progressRows: [
      {
        id: 'p1',
        institution_id: 'i1',
        course_id: 'c1',
        lesson_id: 'l1',
        student_user_id: 's1',
        is_completed: true,
        completed_at: '2026-12-01T10:00:00Z',
        last_accessed_at: '2026-12-01T10:00:00Z',
      },
      {
        id: 'p2',
        institution_id: 'i1',
        course_id: 'c1',
        lesson_id: 'l2',
        student_user_id: 's1',
        is_completed: false,
        completed_at: null,
        last_accessed_at: '2026-12-02T10:00:00Z',
      },
    ],
    totalAssignments: 2,
    submittedAssignments: 1,
  });
  assert.equal(progress.completed_lessons, 1);
  assert.equal(progress.progress_percent, 25);
  assert.equal(progress.last_lesson_id, 'l2');

  assert.equal(isSubmissionLate('2026-12-01T23:59:59Z', '2026-12-02T00:00:01Z'), true);
  assert.equal(isSubmissionLate('2026-12-05T23:59:59Z', '2026-12-02T00:00:01Z'), false);
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(validateCourseInput({ title: 'Math', code: 'M-10' }).code, undefined);
  assert.equal(
    validateCourseInput({
      title: 'Math',
      code: 'M-10',
      available_from: '2026-12-10',
      available_until: '2026-12-01',
    }).dates,
    'date_order'
  );
  assert.equal(validateAssignmentGrade('95', 100).valid, true);
  assert.equal(validateAssignmentGrade('105', 100).error, 'out_of_range');
});
