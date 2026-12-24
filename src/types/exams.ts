/**
 * Configurable examination category supported across Nepali schools and colleges.
 */
export type ExamType =
  | 'class_test'
  | 'unit_test'
  | 'first_term'
  | 'second_term'
  | 'terminal'
  | 'pre_board'
  | 'final'
  | 'practical'
  | 'custom';

/**
 * Lifecycle stage for an examination from draft setup through publication.
 */
export type ExamStatus =
  | 'draft'
  | 'scheduled'
  | 'marks_entry'
  | 'submitted'
  | 'approved'
  | 'published'
  | 'archived';

/**
 * Institution-configurable grading evaluation mode.
 */
export type GradingMode = 'percentage' | 'letter_grade' | 'gpa' | 'cgpa' | 'pass_fail';

/**
 * Approval workflow state for an individual student mark record.
 */
export type MarksStatus = 'draft' | 'submitted' | 'approved' | 'locked';

/**
 * Overall computed outcome status for a student in a subject or examination.
 */
export type ResultStatus = 'pass' | 'fail' | 'absent' | 'incomplete' | 'withheld';

/**
 * Institution-specific grading configuration persisted in PostgreSQL.
 */
export interface GradingConfigRecord {
  id: string;
  institution_id: string;
  name: string;
  description: string | null;
  mode: GradingMode;
  gpa_scale: number | null;
  pass_percentage: number;
  require_component_pass: boolean;
  use_credit_weighted_gpa: boolean;
  enable_ranking: boolean;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Single percentage range boundary inside an institution grading configuration.
 */
export interface GradeBoundaryRecord {
  id: string;
  institution_id: string;
  grading_config_id: string;
  label: string;
  min_percentage: number;
  max_percentage: number;
  grade_point: number | null;
  is_passing: boolean;
  description: string | null;
  sort_order: number;
}

/**
 * Examination definition with dates, notices, grading reference, and approval metadata.
 */
export interface ExaminationRecord {
  id: string;
  institution_id: string;
  academic_session_id: string | null;
  grading_config_id: string | null;
  name: string;
  exam_type: ExamType;
  custom_type_label: string | null;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  notice_title: string | null;
  notice_body: string | null;
  notice_published_at: string | null;
  enable_ranking: boolean;
  status: ExamStatus;
  result_published_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Class (and optional section) assigned to an examination.
 */
export interface ExamClassRecord {
  id: string;
  institution_id: string;
  examination_id: string;
  class_id: string;
  section_id: string | null;
  created_at: string;
}

/**
 * Scheduled subject examination row containing theory/practical full and pass marks.
 */
export interface ExamScheduleRecord {
  id: string;
  institution_id: string;
  examination_id: string;
  class_id: string;
  section_id: string | null;
  subject_id: string;
  exam_date: string | null;
  start_time: string | null;
  end_time: string | null;
  room_label: string | null;
  theory_full_marks: number;
  theory_pass_marks: number;
  practical_full_marks: number;
  practical_pass_marks: number;
  total_full_marks: number;
  total_pass_marks: number;
  credit_hours: number;
  instructions: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Optional granular assessment component (such as viva, lab work, or internal assessment).
 */
export interface ExamAssessmentComponentRecord {
  id: string;
  institution_id: string;
  exam_schedule_id: string;
  name: string;
  component_kind: 'theory' | 'practical' | 'internal';
  full_marks: number;
  pass_marks: number;
  weight_percentage: number | null;
  sort_order: number;
  created_at: string;
}

/**
 * Student subject marks entry record with workflow state and audit fields.
 */
export interface StudentExamMarkRecord {
  id: string;
  institution_id: string;
  examination_id: string;
  exam_schedule_id: string;
  class_id: string;
  subject_id: string;
  student_user_id: string;
  theory_marks: number | null;
  practical_marks: number | null;
  component_marks: Record<string, number>;
  is_absent: boolean;
  remarks: string | null;
  status: MarksStatus;
  entered_by: string | null;
  submitted_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Processed student overall examination result row.
 */
export interface ExamResultRecord {
  id: string;
  institution_id: string;
  examination_id: string;
  class_id: string;
  section_id: string | null;
  student_user_id: string;
  total_full_marks: number;
  total_obtained_marks: number;
  percentage: number;
  gpa: number | null;
  overall_grade: string | null;
  result_status: ResultStatus;
  class_rank: number | null;
  subject_count: number;
  passed_subjects: number;
  failed_subjects: number;
  attendance_present: number | null;
  attendance_total: number | null;
  teacher_remarks: string | null;
  principal_remarks: string | null;
  is_published: boolean;
  processed_at: string;
  published_at: string | null;
  student?: {
    id: string;
    full_name: string | null;
    email: string | null;
  } | null;
}

/**
 * Immutable record tracking a single examination result publication event.
 */
export interface ResultPublicationRecord {
  id: string;
  institution_id: string;
  examination_id: string;
  published_by: string | null;
  published_at: string;
  student_count: number;
  pass_count: number;
  fail_count: number;
  notes: string | null;
}

/**
 * Append-only audit log row capturing mark changes, approvals, and publications.
 */
export interface ExamAuditLogRecord {
  id: string;
  institution_id: string;
  examination_id: string | null;
  entity_type: string;
  entity_id: string | null;
  action: string;
  actor_user_id: string | null;
  previous_data: Record<string, unknown> | null;
  next_data: Record<string, unknown> | null;
  created_at: string;
}

/**
 * Computed subject-level evaluation derived from a student's marks and grading rules.
 */
export interface ComputedSubjectResult {
  scheduleId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  theoryFullMarks: number;
  theoryPassMarks: number;
  theoryObtained: number | null;
  practicalFullMarks: number;
  practicalPassMarks: number;
  practicalObtained: number | null;
  totalFullMarks: number;
  totalPassMarks: number;
  totalObtained: number;
  percentage: number;
  creditHours: number;
  gradeLabel: string;
  gradePoint: number | null;
  status: ResultStatus;
  isAbsent: boolean;
}

/**
 * Aggregate class or examination performance summary metrics.
 */
export interface ExamPerformanceSummary {
  studentCount: number;
  passCount: number;
  failCount: number;
  absentCount: number;
  passRate: number;
  averagePercentage: number;
  highestPercentage: number;
  lowestPercentage: number;
  averageGpa: number | null;
  gradeDistribution: { label: string; count: number }[];
}

/**
 * Editable boundary draft used in the grading configuration interface and calculator.
 */
export interface GradeBoundaryDraft {
  label: string;
  min_percentage: number;
  max_percentage: number;
  grade_point: number | null;
  is_passing: boolean;
  description: string;
}

/**
 * Template grading scale institutions can adopt and customize freely.
 */
export interface GradingTemplatePreset {
  id: string;
  nameEn: string;
  nameNe: string;
  descriptionEn: string;
  descriptionNe: string;
  mode: GradingMode;
  gpa_scale: number | null;
  pass_percentage: number;
  require_component_pass: boolean;
  use_credit_weighted_gpa: boolean;
  boundaries: GradeBoundaryDraft[];
}
