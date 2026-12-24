/**
 * Configurable educational level tiers matching Nepal institutional structures.
 */
export type EducationLevel =
  | 'early_childhood'
  | 'basic'
  | 'secondary'
  | 'higher_secondary'
  | 'college_university';

/**
 * Subject classification flag matching public.subject_type.
 */
export type SubjectType = 'compulsory' | 'optional';

/**
 * Admission application lifecycle states matching public.admission_status.
 */
export type AdmissionStatus =
  | 'submitted'
  | 'under_review'
  | 'accepted'
  | 'rejected'
  | 'enrolled';

/**
 * Student enrollment lifecycle states matching public.enrollment_status.
 */
export type EnrollmentStatus = 'active' | 'promoted' | 'transferred' | 'withdrawn';

/**
 * Daily and subject-wise attendance status codes matching public.attendance_status.
 */
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

/**
 * Class section record mirroring public.class_sections.
 */
export interface ClassSectionRecord {
  id: string;
  institution_id: string;
  class_id: string;
  name: string;
  room_number: string | null;
  capacity: number;
  class_teacher_id: string | null;
  is_active: boolean;
}

/**
 * Subject definition record mirroring public.subjects.
 */
export interface SubjectRecord {
  id: string;
  institution_id: string;
  department_id: string | null;
  name: string;
  code: string;
  education_level: EducationLevel;
  credit_hours: number;
  subject_type: SubjectType;
  description: string | null;
  is_active: boolean;
}

/**
 * Mapping between a class/section, subject, and assigned teacher.
 */
export interface ClassSubjectRecord {
  id: string;
  institution_id: string;
  class_id: string;
  section_id: string | null;
  subject_id: string;
  teacher_user_id: string | null;
  weekly_periods: number;
  subject?: Pick<SubjectRecord, 'id' | 'name' | 'code' | 'subject_type'> | null;
}

/**
 * Student admission application record mirroring public.admission_applications.
 */
export interface AdmissionApplicationRecord {
  id: string;
  institution_id: string;
  session_id: string | null;
  applicant_name: string;
  date_of_birth: string | null;
  gender: 'female' | 'male' | 'other' | 'prefer_not_to_say' | null;
  guardian_name: string;
  guardian_phone: string;
  guardian_email: string | null;
  target_class_id: string | null;
  previous_school: string | null;
  address: string | null;
  status: AdmissionStatus;
  student_user_id: string | null;
  notes: string | null;
  created_at: string;
}

/**
 * Student enrollment record mirroring public.student_enrollments.
 */
export interface StudentEnrollmentRecord {
  id: string;
  institution_id: string;
  session_id: string | null;
  student_user_id: string;
  class_id: string;
  section_id: string | null;
  student_id_number: string;
  roll_number: number | null;
  enrollment_date: string;
  status: EnrollmentStatus;
  promoted_from_id: string | null;
  notes: string | null;
  student?: { id: string; full_name: string; email: string } | null;
}

/**
 * Attendance entry mirroring public.attendance_records.
 */
export interface AttendanceRecord {
  id: string;
  institution_id: string;
  session_id: string | null;
  class_id: string;
  section_id: string | null;
  subject_id: string | null;
  student_user_id: string;
  enrollment_id: string | null;
  attendance_date: string;
  bs_date_label: string | null;
  status: AttendanceStatus;
  marked_by: string | null;
  remarks: string | null;
}

/**
 * Aggregated attendance summary metrics returned by server RPC or pure helper.
 */
export interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate_percent: number;
}

/**
 * Configurable timetable period or break definition mirroring public.timetable_periods.
 */
export interface TimetablePeriodRecord {
  id: string;
  institution_id: string;
  name: string;
  period_number: number;
  start_time: string;
  end_time: string;
  is_break: boolean;
}

/**
 * Weekly timetable slot assignment mirroring public.timetable_entries.
 */
export interface TimetableEntryRecord {
  id: string;
  institution_id: string;
  session_id: string | null;
  class_id: string;
  section_id: string | null;
  day_of_week: number;
  period_id: string;
  subject_id: string | null;
  teacher_user_id: string | null;
  room_number: string | null;
}

/**
 * Conflict descriptors detected before saving timetable assignments.
 */
export interface TimetableConflict {
  type: 'class_slot' | 'teacher' | 'room';
  entryId: string;
}
