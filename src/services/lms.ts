// Module imports and dependencies.
import type {
  CourseStatus,
  LessonContentType,
  LmsAssignmentRecord,
  LmsChapterRecord,
  LmsCourseProgressSummary,
  LmsCourseRecord,
  LmsDiscussionRecord,
  LmsLessonProgressRecord,
  LmsLessonRecord,
  LmsModuleRecord,
  LmsResourceRecord,
  LmsResourceType,
  LmsSubmissionRecord,
  PaginatedResult,
  SubmissionStatus,
} from '../types';
import {
  buildLmsStoragePath,
  isSafeResourceUrl,
  resolveSafeVideoEmbedUrl,
  validateLmsFileUpload,
} from '../utils/lms';
import { supabase } from './supabase';

/**
 * Module constant for materials bucket.
 */
const MATERIALS_BUCKET = 'lms-materials';
/**
 * Module constant for submissions bucket.
 */
const SUBMISSIONS_BUCKET = 'lms-submissions';
/**
 * Module constant for signed url expiry seconds.
 */
const SIGNED_URL_EXPIRY_SECONDS = 300;

/**
 * Generates a compact random UUID prefix for collision-free Storage object keys.
 */
function generateObjectToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Loads LMS courses accessible to the signed-in user within an institution.
 */
export async function fetchLmsCourses(params: {
  institutionId: string;
  status?: CourseStatus | 'all';
  search?: string;
}): Promise<LmsCourseRecord[]> {
  if (!supabase) return [];
  let query = supabase
    .from('lms_courses')
    .select(
      'id, institution_id, class_id, section_id, subject_id, instructor_id, title, code, description, thumbnail_url, status, available_from, available_until, discussions_enabled, created_at'
    )
    .eq('institution_id', params.institutionId)
    .order('created_at', { ascending: false })
    .limit(150);

  if (params.status && params.status !== 'all') {
    query = query.eq('status', params.status);
  }
  const safeSearch = params.search?.trim().replace(/[%,()]/g, '');
  if (safeSearch) {
    query = query.or(`title.ilike.%${safeSearch}%,code.ilike.%${safeSearch}%`);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error('Failed to load courses.');
  }
  return (data ?? []) as LmsCourseRecord[];
}

/**
 * Creates a new draft LMS course linked to an academic class and optional subject.
 */
export async function createLmsCourse(input: {
  institution_id: string;
  class_id: string;
  section_id: string | null;
  subject_id: string | null;
  instructor_id: string | null;
  title: string;
  code: string;
  description: string | null;
  available_from: string | null;
  available_until: string | null;
  discussions_enabled: boolean;
  created_by: string | null;
}): Promise<LmsCourseRecord> {
  if (!supabase) throw new Error('not_configured');
  const { data, error } = await supabase
    .from('lms_courses')
    .insert({
      institution_id: input.institution_id,
      class_id: input.class_id,
      section_id: input.section_id || null,
      subject_id: input.subject_id || null,
      instructor_id: input.instructor_id || null,
      title: input.title.trim(),
      code: input.code.trim().toUpperCase(),
      description: input.description?.trim() || null,
      available_from: input.available_from || null,
      available_until: input.available_until || null,
      discussions_enabled: input.discussions_enabled,
      status: 'draft',
      created_by: input.created_by,
    })
    .select('*')
    .single();
  if (error || !data) {
    throw new Error('Failed to create course.');
  }
  return data as LmsCourseRecord;
}

/**
 * Updates course publication status, availability dates, or discussion toggle.
 */
export async function updateLmsCourse(
  courseId: string,
  payload: {
    title?: string;
    description?: string | null;
    status?: CourseStatus;
    available_from?: string | null;
    available_until?: string | null;
    discussions_enabled?: boolean;
  }
): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase.from('lms_courses').update(payload).eq('id', courseId);
  if (error) {
    throw new Error('Failed to update course.');
  }
}

/**
 * Loads lightweight course curriculum hierarchy without fetching full lesson body texts.
 */
export async function fetchCourseOutline(courseId: string): Promise<{
  modules: LmsModuleRecord[];
  chapters: LmsChapterRecord[];
  lessons: LmsLessonRecord[];
}> {
  if (!supabase) return { modules: [], chapters: [], lessons: [] };
  const [modRes, chapRes, lesRes] = await Promise.all([
    supabase
      .from('lms_modules')
      .select('id, institution_id, course_id, title, description, sort_order')
      .eq('course_id', courseId)
      .order('sort_order', { ascending: true }),
    supabase
      .from('lms_chapters')
      .select('id, institution_id, course_id, module_id, title, sort_order')
      .eq('course_id', courseId)
      .order('sort_order', { ascending: true }),
    supabase
      .from('lms_lessons')
      .select(
        'id, institution_id, course_id, module_id, chapter_id, title, content_type, duration_minutes, sort_order, is_published'
      )
      .eq('course_id', courseId)
      .order('sort_order', { ascending: true }),
  ]);

  if (modRes.error || chapRes.error || lesRes.error) {
    throw new Error('Failed to load course outline.');
  }
  return {
    modules: (modRes.data ?? []) as LmsModuleRecord[],
    chapters: (chapRes.data ?? []) as LmsChapterRecord[],
    lessons: ((lesRes.data ?? []) as unknown as LmsLessonRecord[]).map((row) => ({
      ...row,
      body_text: null,
      video_url: null,
      transcript: null,
    })),
  };
}

/**
 * Lazy-loads full lesson content, video URL, transcript, and attached resources on demand.
 */
export async function fetchLessonDetail(lessonId: string): Promise<{
  lesson: LmsLessonRecord | null;
  resources: LmsResourceRecord[];
}> {
  if (!supabase) return { lesson: null, resources: [] };
  const [lesRes, resList] = await Promise.all([
    supabase
      .from('lms_lessons')
      .select(
        'id, institution_id, course_id, module_id, chapter_id, title, content_type, body_text, video_url, transcript, duration_minutes, sort_order, is_published'
      )
      .eq('id', lessonId)
      .maybeSingle(),
    supabase
      .from('lms_resources')
      .select(
        'id, institution_id, course_id, lesson_id, title, resource_type, storage_path, file_name, file_size_bytes, mime_type, external_url, alt_text, allow_download, created_at'
      )
      .eq('lesson_id', lessonId)
      .order('created_at', { ascending: true }),
  ]);
  if (lesRes.error || resList.error) {
    throw new Error('Failed to load lesson details.');
  }
  return {
    lesson: (lesRes.data as LmsLessonRecord | null) ?? null,
    resources: (resList.data ?? []) as LmsResourceRecord[],
  };
}

/**
 * Creates a module inside a course.
 */
export async function createLmsModule(input: {
  institution_id: string;
  course_id: string;
  title: string;
  description: string | null;
  sort_order: number;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase.from('lms_modules').insert({
    institution_id: input.institution_id,
    course_id: input.course_id,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    sort_order: input.sort_order,
  });
  if (error) throw new Error('Failed to create module.');
}

/**
 * Creates a chapter inside a module.
 */
export async function createLmsChapter(input: {
  institution_id: string;
  course_id: string;
  module_id: string;
  title: string;
  sort_order: number;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase.from('lms_chapters').insert({
    institution_id: input.institution_id,
    course_id: input.course_id,
    module_id: input.module_id,
    title: input.title.trim(),
    sort_order: input.sort_order,
  });
  if (error) throw new Error('Failed to create chapter.');
}

/**
 * Creates a lesson validating video embed URLs before persisting.
 */
export async function createLmsLesson(input: {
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
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  let safeVideoUrl: string | null = null;
  if (input.video_url?.trim()) {
    safeVideoUrl = resolveSafeVideoEmbedUrl(input.video_url);
    if (!safeVideoUrl) {
      throw new Error('invalid_video_url');
    }
  }
  const { error } = await supabase.from('lms_lessons').insert({
    institution_id: input.institution_id,
    course_id: input.course_id,
    module_id: input.module_id,
    chapter_id: input.chapter_id,
    title: input.title.trim(),
    content_type: input.content_type,
    body_text: input.body_text?.trim() || null,
    video_url: safeVideoUrl,
    transcript: input.transcript?.trim() || null,
    duration_minutes: input.duration_minutes,
    sort_order: input.sort_order,
    is_published: input.is_published,
  });
  if (error) throw new Error('Failed to create lesson.');
}

/**
 * Uploads a validated learning material to private Storage or attaches an external HTTPS link.
 */
export async function addLmsResource(input: {
  institution_id: string;
  course_id: string;
  lesson_id: string;
  title: string;
  resource_type: LmsResourceType;
  file?: File | null;
  external_url?: string | null;
  alt_text?: string | null;
  allow_download: boolean;
  uploaded_by: string | null;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');

  let storagePath: string | null = null;
  let fileName: string | null = null;
  let fileSizeBytes: number | null = null;
  let mimeType: string | null = null;
  let externalUrl: string | null = null;

  if (input.resource_type === 'external_link' || input.resource_type === 'video_embed') {
    const raw = input.external_url?.trim() ?? '';
    if (input.resource_type === 'video_embed') {
      const safeEmbed = resolveSafeVideoEmbedUrl(raw);
      if (!safeEmbed) throw new Error('invalid_video_url');
      externalUrl = safeEmbed;
    } else {
      if (!isSafeResourceUrl(raw)) throw new Error('invalid_external_url');
      externalUrl = raw;
    }
  } else if (input.file) {
    const check = validateLmsFileUpload(input.file, 'material');
    if (!check.valid) {
      throw new Error(`file_${check.reason ?? 'invalid'}`);
    }
    storagePath = buildLmsStoragePath({
      institutionId: input.institution_id,
      courseId: input.course_id,
      fileName: input.file.name,
      uniqueId: generateObjectToken(),
    });
    const { error: uploadErr } = await supabase.storage
      .from(MATERIALS_BUCKET)
      .upload(storagePath, input.file, {
        cacheControl: '3600',
        upsert: false,
        contentType: input.file.type || undefined,
      });
    if (uploadErr) {
      throw new Error('Failed to upload learning material.');
    }
    fileName = input.file.name;
    fileSizeBytes = input.file.size;
    mimeType = input.file.type || null;
  } else {
    throw new Error('file_empty');
  }

  const { error } = await supabase.from('lms_resources').insert({
    institution_id: input.institution_id,
    course_id: input.course_id,
    lesson_id: input.lesson_id,
    title: input.title.trim(),
    resource_type: input.resource_type,
    storage_path: storagePath,
    file_name: fileName,
    file_size_bytes: fileSizeBytes,
    mime_type: mimeType,
    external_url: externalUrl,
    alt_text: input.alt_text?.trim() || null,
    allow_download: input.allow_download,
    uploaded_by: input.uploaded_by,
  });
  if (error) {
    throw new Error('Failed to save resource record.');
  }
}

/**
 * Generates a short-lived signed download URL for private Storage materials or submissions.
 */
export async function createSignedStorageDownloadUrl(
  bucket: 'lms-materials' | 'lms-submissions',
  storagePath: string
): Promise<string> {
  if (!supabase) throw new Error('not_configured');
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, SIGNED_URL_EXPIRY_SECONDS);
  if (error || !data?.signedUrl) {
    throw new Error('download_unavailable');
  }
  return data.signedUrl;
}

/**
 * Fetches lesson progress rows for the signed-in student in a course.
 */
export async function fetchMyCourseProgressRows(
  courseId: string,
  studentUserId: string
): Promise<LmsLessonProgressRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('lms_lesson_progress')
    .select(
      'id, institution_id, course_id, lesson_id, student_user_id, is_completed, completed_at, last_accessed_at'
    )
    .eq('course_id', courseId)
    .eq('student_user_id', studentUserId);
  if (error) throw new Error('Failed to load learning progress.');
  return (data ?? []) as LmsLessonProgressRecord[];
}

/**
 * Upserts a student's lesson access and completion state.
 */
export async function upsertLessonProgress(input: {
  institution_id: string;
  course_id: string;
  lesson_id: string;
  student_user_id: string;
  is_completed: boolean;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const nowIso = new Date().toISOString();
  const { error } = await supabase.from('lms_lesson_progress').upsert(
    {
      institution_id: input.institution_id,
      course_id: input.course_id,
      lesson_id: input.lesson_id,
      student_user_id: input.student_user_id,
      is_completed: input.is_completed,
      completed_at: input.is_completed ? nowIso : null,
      last_accessed_at: nowIso,
    },
    { onConflict: 'lesson_id,student_user_id' }
  );
  if (error) throw new Error('Failed to update progress.');
}

/**
 * Fetches server-computed progress summary via get_lms_course_progress RPC.
 */
export async function fetchServerCourseProgress(
  courseId: string,
  studentId?: string
): Promise<LmsCourseProgressSummary> {
  if (!supabase) {
    return {
      total_lessons: 0,
      completed_lessons: 0,
      progress_percent: 0,
      total_assignments: 0,
      submitted_assignments: 0,
      last_lesson_id: null,
    };
  }
  const { data, error } = await supabase.rpc('get_lms_course_progress', {
    p_course_id: courseId,
    p_student_id: studentId,
  });
  if (error || !data) throw new Error('Failed to load course progress.');
  return data as LmsCourseProgressSummary;
}

/**
 * Loads assignments belonging to a course ordered by deadline.
 */
export async function fetchCourseAssignments(courseId: string): Promise<LmsAssignmentRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('lms_assignments')
    .select(
      'id, institution_id, course_id, lesson_id, title, description, reference_storage_path, reference_file_name, due_at, max_marks, allow_resubmission, is_published, created_at'
    )
    .eq('course_id', courseId)
    .order('due_at', { ascending: true, nullsFirst: false });
  if (error) throw new Error('Failed to load assignments.');
  return (data ?? []) as LmsAssignmentRecord[];
}

/**
 * Creates an assignment with optional validated reference material stored privately.
 */
export async function createLmsAssignment(input: {
  institution_id: string;
  course_id: string;
  title: string;
  description: string | null;
  due_at: string | null;
  max_marks: number;
  allow_resubmission: boolean;
  reference_file?: File | null;
  created_by: string | null;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  let refPath: string | null = null;
  let refName: string | null = null;

  if (input.reference_file) {
    const check = validateLmsFileUpload(input.reference_file, 'material');
    if (!check.valid) throw new Error(`file_${check.reason ?? 'invalid'}`);
    refPath = buildLmsStoragePath({
      institutionId: input.institution_id,
      courseId: input.course_id,
      fileName: input.reference_file.name,
      uniqueId: generateObjectToken(),
    });
    const { error: upErr } = await supabase.storage
      .from(MATERIALS_BUCKET)
      .upload(refPath, input.reference_file, {
        cacheControl: '3600',
        upsert: false,
        contentType: input.reference_file.type || undefined,
      });
    if (upErr) throw new Error('Failed to upload reference file.');
    refName = input.reference_file.name;
  }

  const { error } = await supabase.from('lms_assignments').insert({
    institution_id: input.institution_id,
    course_id: input.course_id,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    reference_storage_path: refPath,
    reference_file_name: refName,
    due_at: input.due_at || null,
    max_marks: input.max_marks,
    allow_resubmission: input.allow_resubmission,
    is_published: true,
    created_by: input.created_by,
  });
  if (error) throw new Error('Failed to create assignment.');
}

/**
 * Loads paginated submissions for teachers or admins reviewing an assignment.
 */
export async function fetchAssignmentSubmissionsPage(params: {
  assignmentId: string;
  page: number;
  pageSize: number;
}): Promise<PaginatedResult<LmsSubmissionRecord>> {
  if (!supabase) {
    return { items: [], totalCount: 0, page: params.page, pageSize: params.pageSize };
  }
  const from = Math.max(0, (params.page - 1) * params.pageSize);
  const to = from + params.pageSize - 1;
  const { data, error, count } = await supabase
    .from('lms_assignment_submissions')
    .select(
      'id, institution_id, course_id, assignment_id, student_user_id, answer_text, storage_path, file_name, file_size_bytes, mime_type, attempt_number, status, submitted_at, score, feedback, graded_by, graded_at, student:profiles(id, full_name, email)',
      { count: 'exact' }
    )
    .eq('assignment_id', params.assignmentId)
    .order('submitted_at', { ascending: false })
    .range(from, to);

  if (error) throw new Error('Failed to load submissions.');
  return {
    items: (data ?? []) as unknown as LmsSubmissionRecord[],
    totalCount: count ?? 0,
    page: params.page,
    pageSize: params.pageSize,
  };
}

/**
 * Loads the signed-in student's own submission for an assignment.
 */
export async function fetchMyAssignmentSubmission(
  assignmentId: string,
  studentUserId: string
): Promise<LmsSubmissionRecord | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('lms_assignment_submissions')
    .select(
      'id, institution_id, course_id, assignment_id, student_user_id, answer_text, storage_path, file_name, file_size_bytes, mime_type, attempt_number, status, submitted_at, score, feedback, graded_by, graded_at'
    )
    .eq('assignment_id', assignmentId)
    .eq('student_user_id', studentUserId)
    .maybeSingle();
  if (error) throw new Error('Failed to load submission.');
  return (data as LmsSubmissionRecord | null) ?? null;
}

/**
 * Submits or updates a student's assignment work with strict file validation and private Storage upload.
 */
export async function submitStudentAssignment(input: {
  existing?: LmsSubmissionRecord | null;
  institution_id: string;
  course_id: string;
  assignment_id: string;
  student_user_id: string;
  answer_text: string;
  file?: File | null;
  isLate: boolean;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  let storagePath = input.existing?.storage_path ?? null;
  let fileName = input.existing?.file_name ?? null;
  let fileSizeBytes = input.existing?.file_size_bytes ?? null;
  let mimeType = input.existing?.mime_type ?? null;

  if (input.file) {
    const check = validateLmsFileUpload(input.file, 'submission');
    if (!check.valid) throw new Error(`file_${check.reason ?? 'invalid'}`);
    storagePath = buildLmsStoragePath({
      institutionId: input.institution_id,
      courseId: input.course_id,
      assignmentId: input.assignment_id,
      studentUserId: input.student_user_id,
      fileName: input.file.name,
      uniqueId: generateObjectToken(),
    });
    const { error: upErr } = await supabase.storage
      .from(SUBMISSIONS_BUCKET)
      .upload(storagePath, input.file, {
        cacheControl: '3600',
        upsert: false,
        contentType: input.file.type || undefined,
      });
    if (upErr) throw new Error('Failed to upload submission file.');
    fileName = input.file.name;
    fileSizeBytes = input.file.size;
    mimeType = input.file.type || null;
  }

  const nextStatus: SubmissionStatus = input.isLate ? 'late' : 'submitted';
  const payload = {
    answer_text: input.answer_text.trim() || null,
    storage_path: storagePath,
    file_name: fileName,
    file_size_bytes: fileSizeBytes,
    mime_type: mimeType,
    status: nextStatus,
    submitted_at: new Date().toISOString(),
  };

  if (input.existing) {
    const { error } = await supabase
      .from('lms_assignment_submissions')
      .update({ ...payload, attempt_number: input.existing.attempt_number + 1 })
      .eq('id', input.existing.id);
    if (error) throw new Error('Failed to update submission.');
    return;
  }

  const { error } = await supabase.from('lms_assignment_submissions').insert({
    institution_id: input.institution_id,
    course_id: input.course_id,
    assignment_id: input.assignment_id,
    student_user_id: input.student_user_id,
    attempt_number: 1,
    ...payload,
  });
  if (error) throw new Error('Failed to submit assignment.');
}

/**
 * Records a teacher's grade and feedback (enforced server-side by trigger & RLS).
 */
export async function gradeAssignmentSubmission(input: {
  submissionId: string;
  score: number | null;
  feedback: string;
  status: 'graded' | 'returned';
  gradedBy: string | null;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase
    .from('lms_assignment_submissions')
    .update({
      score: input.score,
      feedback: input.feedback.trim() || null,
      status: input.status,
      graded_by: input.gradedBy,
      graded_at: new Date().toISOString(),
    })
    .eq('id', input.submissionId);
  if (error) throw new Error(error.message || 'Failed to save grade.');
}

/**
 * Fetches course-level discussion threads ordered chronologically.
 */
export async function fetchCourseDiscussions(courseId: string): Promise<LmsDiscussionRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('lms_discussions')
    .select(
      'id, institution_id, course_id, parent_id, author_user_id, title, body, is_pinned, created_at, author:profiles(id, full_name, primary_role)'
    )
    .eq('course_id', courseId)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) throw new Error('Failed to load discussions.');
  return (data ?? []) as unknown as LmsDiscussionRecord[];
}

/**
 * Posts a discussion topic or reply inside a course where discussions are enabled.
 */
export async function createDiscussionPost(input: {
  institution_id: string;
  course_id: string;
  parent_id?: string | null;
  author_user_id: string;
  title?: string | null;
  body: string;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase.from('lms_discussions').insert({
    institution_id: input.institution_id,
    course_id: input.course_id,
    parent_id: input.parent_id || null,
    author_user_id: input.author_user_id,
    title: input.title?.trim() || null,
    body: input.body.trim(),
  });
  if (error) throw new Error('Failed to post message.');
}
