// Module imports and dependencies.
import type {
  ExamAuditLogRecord,
  ExaminationRecord,
  ExamResultRecord,
  ExamScheduleRecord,
  ExamStatus,
  ExamType,
  GradeBoundaryDraft,
  GradeBoundaryRecord,
  GradingConfigRecord,
  GradingMode,
  MarksStatus,
  PaginatedResult,
  ResultPublicationRecord,
  ResultStatus,
  StudentExamMarkRecord,
} from '../types';
import {
  validateExamInput,
  validateGradeBoundaries,
  validateScheduleInput,
} from '../utils/exams';
import { supabase } from './supabase';

/**
 * Default values for page size.
 */
const DEFAULT_PAGE_SIZE = 20;

/**
 * Ensures a configured Supabase client exists before executing database operations.
 */
function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

/**
 * Fetches all active institution-specific grading configurations and their boundaries.
 */
export async function fetchGradingConfigs(institutionId: string): Promise<{
  configs: GradingConfigRecord[];
  boundaries: GradeBoundaryRecord[];
}> {
  const client = requireClient();
  const [cfgRes, bndRes] = await Promise.all([
    client
      .from('grading_configs')
      .select('*')
      .eq('institution_id', institutionId)
      .eq('is_active', true)
      .order('is_default', { ascending: false })
      .order('name', { ascending: true }),
    client
      .from('grade_boundaries')
      .select('*')
      .eq('institution_id', institutionId)
      .order('sort_order', { ascending: true }),
  ]);

  if (cfgRes.error) throw cfgRes.error;
  if (bndRes.error) throw bndRes.error;

  return {
    configs: (cfgRes.data ?? []) as GradingConfigRecord[],
    boundaries: (bndRes.data ?? []) as GradeBoundaryRecord[],
  };
}

/**
 * Creates a new institution-specific grading scheme and its percentage boundaries.
 */
export async function saveGradingConfig(payload: {
  institution_id: string;
  name: string;
  description?: string | null;
  mode: GradingMode;
  gpa_scale: number | null;
  pass_percentage: number;
  require_component_pass: boolean;
  use_credit_weighted_gpa: boolean;
  enable_ranking: boolean;
  is_default: boolean;
  created_by: string | null;
  boundaries: readonly GradeBoundaryDraft[];
}): Promise<GradingConfigRecord> {
  const boundaryErr = validateGradeBoundaries(payload.boundaries);
  if (boundaryErr) {
    throw new Error(`Invalid grade boundaries: ${boundaryErr}`);
  }
  if (!payload.name.trim()) {
    throw new Error('Grading scheme name is required.');
  }

  const client = requireClient();
  const { data: config, error: cfgError } = await client
    .from('grading_configs')
    .insert({
      institution_id: payload.institution_id,
      name: payload.name.trim(),
      description: payload.description?.trim() || null,
      mode: payload.mode,
      gpa_scale: payload.gpa_scale,
      pass_percentage: payload.pass_percentage,
      require_component_pass: payload.require_component_pass,
      use_credit_weighted_gpa: payload.use_credit_weighted_gpa,
      enable_ranking: payload.enable_ranking,
      is_default: payload.is_default,
      created_by: payload.created_by,
    })
    .select('*')
    .single();

  if (cfgError) throw cfgError;

  const created = config as GradingConfigRecord;
  const rows = payload.boundaries.map((band, index) => ({
    institution_id: payload.institution_id,
    grading_config_id: created.id,
    label: band.label.trim(),
    min_percentage: band.min_percentage,
    max_percentage: band.max_percentage,
    grade_point: band.grade_point,
    is_passing: band.is_passing,
    description: band.description?.trim() || null,
    sort_order: index + 1,
  }));

  const { error: bndError } = await client.from('grade_boundaries').insert(rows);
  if (bndError) throw bndError;

  return created;
}

/**
 * Fetches examinations for the active institution ordered by recency.
 */
export async function fetchExaminations(institutionId: string): Promise<ExaminationRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('examinations')
    .select('*')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as ExaminationRecord[];
}

/**
 * Creates a new examination record after validating title and date ordering.
 */
export async function createExamination(payload: {
  institution_id: string;
  academic_session_id?: string | null;
  grading_config_id?: string | null;
  name: string;
  exam_type: ExamType;
  custom_type_label?: string | null;
  description?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  enable_ranking: boolean;
  created_by: string | null;
}): Promise<ExaminationRecord> {
  const errs = validateExamInput({
    name: payload.name,
    startDate: payload.start_date || undefined,
    endDate: payload.end_date || undefined,
  });
  if (Object.keys(errs).length > 0) {
    throw new Error('Invalid examination details.');
  }

  const client = requireClient();
  const { data, error } = await client
    .from('examinations')
    .insert({
      institution_id: payload.institution_id,
      academic_session_id: payload.academic_session_id || null,
      grading_config_id: payload.grading_config_id || null,
      name: payload.name.trim(),
      exam_type: payload.exam_type,
      custom_type_label: payload.custom_type_label?.trim() || null,
      description: payload.description?.trim() || null,
      start_date: payload.start_date || null,
      end_date: payload.end_date || null,
      enable_ranking: payload.enable_ranking,
      created_by: payload.created_by,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as ExaminationRecord;
}

/**
 * Publishes or updates an examination notice and marks the exam as scheduled when in draft.
 */
export async function publishExamNotice(params: {
  examinationId: string;
  noticeTitle: string;
  noticeBody: string;
  currentStatus: ExamStatus;
}): Promise<ExaminationRecord> {
  const client = requireClient();
  const nextStatus: ExamStatus =
    params.currentStatus === 'draft' ? 'scheduled' : params.currentStatus;

  const { data, error } = await client
    .from('examinations')
    .update({
      notice_title: params.noticeTitle.trim(),
      notice_body: params.noticeBody.trim(),
      notice_published_at: new Date().toISOString(),
      status: nextStatus,
    })
    .eq('id', params.examinationId)
    .select('*')
    .single();

  if (error) throw error;
  return data as ExaminationRecord;
}

/**
 * Fetches subject schedules configured for an examination.
 */
export async function fetchExamSchedules(examinationId: string): Promise<ExamScheduleRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('exam_schedules')
    .select('*')
    .eq('examination_id', examinationId)
    .order('exam_date', { ascending: true, nullsFirst: false })
    .order('start_time', { ascending: true, nullsFirst: false });

  if (error) throw error;
  return (data ?? []) as ExamScheduleRecord[];
}

/**
 * Adds a subject schedule with validated theory/practical full marks, pass marks, and credits.
 */
export async function createExamSchedule(payload: {
  institution_id: string;
  examination_id: string;
  class_id: string;
  section_id?: string | null;
  subject_id: string;
  exam_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  room_label?: string | null;
  theory_full_marks: number;
  theory_pass_marks: number;
  practical_full_marks: number;
  practical_pass_marks: number;
  credit_hours: number;
}): Promise<ExamScheduleRecord> {
  const errs = validateScheduleInput({
    theoryFullMarks: payload.theory_full_marks,
    theoryPassMarks: payload.theory_pass_marks,
    practicalFullMarks: payload.practical_full_marks,
    practicalPassMarks: payload.practical_pass_marks,
    creditHours: payload.credit_hours,
    startTime: payload.start_time || undefined,
    endTime: payload.end_time || undefined,
  });
  if (Object.keys(errs).length > 0) {
    throw new Error('Invalid exam schedule configuration.');
  }

  const client = requireClient();
  const { data, error } = await client
    .from('exam_schedules')
    .insert({
      institution_id: payload.institution_id,
      examination_id: payload.examination_id,
      class_id: payload.class_id,
      section_id: payload.section_id || null,
      subject_id: payload.subject_id,
      exam_date: payload.exam_date || null,
      start_time: payload.start_time || null,
      end_time: payload.end_time || null,
      room_label: payload.room_label?.trim() || null,
      theory_full_marks: payload.theory_full_marks,
      theory_pass_marks: payload.theory_pass_marks,
      practical_full_marks: payload.practical_full_marks,
      practical_pass_marks: payload.practical_pass_marks,
      credit_hours: payload.credit_hours,
    })
    .select('*')
    .single();

  if (error) throw error;

  // Ensure the class is linked to the examination in exam_classes.
  await client
    .from('exam_classes')
    .upsert(
      {
        institution_id: payload.institution_id,
        examination_id: payload.examination_id,
        class_id: payload.class_id,
        section_id: payload.section_id || null,
      },
      { ignoreDuplicates: true }
    );

  return data as ExamScheduleRecord;
}

/**
 * Fetches existing student mark rows for a given subject examination schedule.
 */
export async function fetchScheduleMarks(
  examScheduleId: string
): Promise<StudentExamMarkRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('student_exam_marks')
    .select('*')
    .eq('exam_schedule_id', examScheduleId);

  if (error) throw error;
  return (data ?? []) as StudentExamMarkRecord[];
}

/**
 * Fetches all mark rows for a single student inside an examination (for report cards).
 */
export async function fetchStudentExamMarks(
  examinationId: string,
  studentUserId: string
): Promise<StudentExamMarkRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('student_exam_marks')
    .select('*')
    .eq('examination_id', examinationId)
    .eq('student_user_id', studentUserId);

  if (error) throw error;
  return (data ?? []) as StudentExamMarkRecord[];
}

/**
 * Saves or submits student marks for a schedule relying on DB RLS and audit triggers.
 */
export async function upsertScheduleMarks(
  entries: readonly {
    institution_id: string;
    examination_id: string;
    exam_schedule_id: string;
    class_id: string;
    subject_id: string;
    student_user_id: string;
    theory_marks: number | null;
    practical_marks: number | null;
    is_absent: boolean;
    remarks: string | null;
    status: MarksStatus;
  }[]
): Promise<void> {
  if (entries.length === 0) return;
  const client = requireClient();
  const { error } = await client
    .from('student_exam_marks')
    .upsert(entries as unknown as Record<string, unknown>[], {
      onConflict: 'exam_schedule_id,student_user_id',
    });

  if (error) throw error;
}

/**
 * Executes the transactional PostgreSQL RPC to compute and upsert examination results.
 */
export async function processExamResultsRpc(examinationId: string): Promise<{
  processed: number;
  skipped: number;
}> {
  const client = requireClient();
  const { data, error } = await client.rpc('process_exam_results', {
    p_examination_id: examinationId,
  });
  if (error) throw error;
  return (data ?? { processed: 0, skipped: 0 }) as { processed: number; skipped: number };
}

/**
 * Executes the transactional PostgreSQL RPC to approve results and lock entered marks.
 */
export async function approveExamResultsRpc(examinationId: string): Promise<{
  status: string;
  result_count: number;
}> {
  const client = requireClient();
  const { data, error } = await client.rpc('approve_exam_results', {
    p_examination_id: examinationId,
  });
  if (error) throw error;
  return (data ?? { status: 'approved', result_count: 0 }) as {
    status: string;
    result_count: number;
  };
}

/**
 * Executes the transactional PostgreSQL RPC to publish approved results once.
 */
export async function publishExamResultsRpc(
  examinationId: string,
  notes?: string
): Promise<ResultPublicationRecord> {
  const client = requireClient();
  const { data, error } = await client.rpc('publish_exam_results', {
    p_examination_id: examinationId,
    p_notes: notes?.trim() || null,
  });
  if (error) throw error;
  return data as ResultPublicationRecord;
}

/**
 * Fetches paginated examination results scoped by RLS with optional class/status filters.
 */
export async function fetchExamResultsPage(params: {
  examinationId: string;
  classId?: string;
  status?: ResultStatus;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<ExamResultRecord>> {
  const client = requireClient();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? DEFAULT_PAGE_SIZE));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('exam_results')
    .select('*, student:profiles!exam_results_student_user_id_fkey(id, full_name, email)', {
      count: 'exact',
    })
    .eq('examination_id', params.examinationId);

  if (params.classId) {
    query = query.eq('class_id', params.classId);
  }
  if (params.status) {
    query = query.eq('result_status', params.status);
  }

  const { data, count, error } = await query
    .order('class_rank', { ascending: true, nullsFirst: false })
    .order('percentage', { ascending: false })
    .range(from, to);

  if (error) throw error;

  return {
    items: (data ?? []) as ExamResultRecord[],
    totalCount: count ?? 0,
    page,
    pageSize,
  };
}

/**
 * Updates teacher or principal remarks on a student's examination result record.
 */
export async function updateExamResultRemarks(params: {
  resultId: string;
  teacherRemarks: string | null;
  principalRemarks: string | null;
}): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('exam_results')
    .update({
      teacher_remarks: params.teacherRemarks?.trim() || null,
      principal_remarks: params.principalRemarks?.trim() || null,
    })
    .eq('id', params.resultId);

  if (error) throw error;
}

/**
 * Fetches recent append-only audit log entries for an examination.
 */
export async function fetchExamAuditLogs(
  examinationId: string,
  limit = 30
): Promise<ExamAuditLogRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('exam_audit_logs')
    .select('*')
    .eq('examination_id', examinationId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as ExamAuditLogRecord[];
}
