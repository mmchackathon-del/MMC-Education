/**
 * Lifecycle state for an LMS course mirroring public.course_status.
 */
export type CourseStatus = 'draft' | 'published' | 'archived';

/**
 * Supported lesson content formats mirroring public.lesson_content_type.
 */
export type LessonContentType =
  | 'video'
  | 'text'
  | 'pdf'
  | 'image'
  | 'presentation'
  | 'resource'
  | 'embed';

/**
 * Supported learning resource classifications mirroring public.lms_resource_type.
 */
export type LmsResourceType =
  | 'pdf'
  | 'image'
  | 'presentation'
  | 'document'
  | 'external_link'
  | 'video_embed';

/**
 * Lifecycle states for a student assignment submission mirroring public.submission_status.
 */
export type SubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'late'
  | 'returned'
  | 'graded';

/**
 * LMS course record mirroring public.lms_courses.
 */
export interface LmsCourseRecord {
  id: string;
  institution_id: string;
  class_id: string;
  section_id: string | null;
  subject_id: string | null;
  instructor_id: string | null;
  title: string;
  code: string;
  description: string | null;
  thumbnail_url: string | null;
  status: CourseStatus;
  available_from: string | null;
  available_until: string | null;
  discussions_enabled: boolean;
  created_at?: string;
}

/**
 * Course module container mirroring public.lms_modules.
 */
export interface LmsModuleRecord {
  id: string;
  institution_id: string;
  course_id: string;
  title: string;
  description: string | null;
  sort_order: number;
}

/**
 * Chapter subdivision inside a module mirroring public.lms_chapters.
 */
export interface LmsChapterRecord {
  id: string;
  institution_id: string;
  course_id: string;
  module_id: string;
  title: string;
  sort_order: number;
}

/**
 * Individual learning lesson mirroring public.lms_lessons.
 */
export interface LmsLessonRecord {
  id: string;
  institution_id: string;
  course_id: string;
  module_id: string;
  chapter_id: string;
  title: string;
  content_type: LessonContentType;
  body_text: string | null;
  video_url: string | null;
  transcript: string | null;
  duration_minutes: number | null;
  sort_order: number;
  is_published: boolean;
}

/**
 * Private file or external link resource attached to a course or lesson.
 */
export interface LmsResourceRecord {
  id: string;
  institution_id: string;
  course_id: string;
  lesson_id: string | null;
  title: string;
  resource_type: LmsResourceType;
  storage_path: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
  mime_type: string | null;
  external_url: string | null;
  alt_text: string | null;
  allow_download: boolean;
  created_at?: string;
}

/**
 * Per-student lesson progress record mirroring public.lms_lesson_progress.
 */
export interface LmsLessonProgressRecord {
  id: string;
  institution_id: string;
  course_id: string;
  lesson_id: string;
  student_user_id: string;
  is_completed: boolean;
  completed_at: string | null;
  last_accessed_at: string;
}

/**
 * Aggregated student progress metrics for a course.
 */
export interface LmsCourseProgressSummary {
  total_lessons: number;
  completed_lessons: number;
  progress_percent: number;
  total_assignments: number;
  submitted_assignments: number;
  last_lesson_id: string | null;
}

/**
 * Assignment record mirroring public.lms_assignments.
 */
export interface LmsAssignmentRecord {
  id: string;
  institution_id: string;
  course_id: string;
  lesson_id: string | null;
  title: string;
  description: string | null;
  reference_storage_path: string | null;
  reference_file_name: string | null;
  due_at: string | null;
  max_marks: number;
  allow_resubmission: boolean;
  is_published: boolean;
  created_at?: string;
}

/**
 * Student assignment submission record mirroring public.lms_assignment_submissions.
 */
export interface LmsSubmissionRecord {
  id: string;
  institution_id: string;
  course_id: string;
  assignment_id: string;
  student_user_id: string;
  answer_text: string | null;
  storage_path: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
  mime_type: string | null;
  attempt_number: number;
  status: SubmissionStatus;
  submitted_at: string;
  score: number | null;
  feedback: string | null;
  graded_by: string | null;
  graded_at: string | null;
  student?: { id: string; full_name: string; email: string } | null;
}

/**
 * Course discussion thread message mirroring public.lms_discussions.
 */
export interface LmsDiscussionRecord {
  id: string;
  institution_id: string;
  course_id: string;
  parent_id: string | null;
  author_user_id: string;
  title: string | null;
  body: string;
  is_pinned: boolean;
  created_at: string;
  author?: { id: string; full_name: string; primary_role: string } | null;
}
