// Module imports and dependencies.
import type {
  AcademicClassRecord,
  AdmissionApplicationRecord,
  AdmissionStatus,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceSummary,
  ClassSectionRecord,
  ClassSubjectRecord,
  EducationLevel,
  EnrollmentStatus,
  PaginatedResult,
  StudentEnrollmentRecord,
  SubjectRecord,
  SubjectType,
  TimetableEntryRecord,
  TimetablePeriodRecord,
} from '../types';
import { formatBsDate, convertAdToBs } from '../utils/nepalDate';
import { supabase } from './supabase';

/**
 * Extended class record including configurable education level and classroom metadata.
 */
export interface AcademicClassDetailRecord extends AcademicClassRecord {
  education_level?: EducationLevel;
  room_number?: string | null;
}

/**
 * Loads academic classes including education level and room metadata.
 */
export async function fetchAcademicClassesDetailed(
  institutionId: string
): Promise<AcademicClassDetailRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('academic_classes')
    .select(
      'id, institution_id, session_id, department_id, name, grade_level, section, class_teacher_id, capacity, is_active, created_at, education_level, room_number'
    )
    .eq('institution_id', institutionId)
    .order('grade_level', { ascending: true })
    .order('name', { ascending: true })
    .limit(200);
  if (error) {
    throw new Error('Failed to load classes.');
  }
  return (data ?? []) as AcademicClassDetailRecord[];
}

/**
 * Creates a class with configurable Nepal education level and room assignment.
 */
export async function createAcademicClassDetailed(input: {
  institution_id: string;
  session_id: string | null;
  name: string;
  grade_level: string;
  education_level: EducationLevel;
  room_number: string | null;
  capacity: number;
}): Promise<AcademicClassDetailRecord> {
  if (!supabase) throw new Error('not_configured');
  const { data, error } = await supabase
    .from('academic_classes')
    .insert({
      institution_id: input.institution_id,
      session_id: input.session_id || null,
      name: input.name.trim(),
      grade_level: input.grade_level.trim() || input.name.trim(),
      section: 'A',
      education_level: input.education_level,
      room_number: input.room_number?.trim() || null,
      capacity: input.capacity,
    })
    .select('*')
    .single();
  if (error || !data) {
    throw new Error('Failed to create class.');
  }
  return data as AcademicClassDetailRecord;
}

/**
 * Updates class education level, room, and capacity metadata.
 */
export async function updateAcademicClassMetadata(
  classId: string,
  payload: {
    education_level: EducationLevel;
    room_number: string | null;
    capacity: number;
  }
): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase
    .from('academic_classes')
    .update({
      education_level: payload.education_level,
      room_number: payload.room_number?.trim() || null,
      capacity: payload.capacity,
    })
    .eq('id', classId);
  if (error) {
    throw new Error('Failed to update class metadata.');
  }
}

/**
 * Loads all sections configured within an institution.
 */
export async function fetchClassSections(
  institutionId: string,
  classId?: string
): Promise<ClassSectionRecord[]> {
  if (!supabase) return [];
  let query = supabase
    .from('class_sections')
    .select('id, institution_id, class_id, name, room_number, capacity, class_teacher_id, is_active')
    .eq('institution_id', institutionId)
    .order('name', { ascending: true })
    .limit(300);
  if (classId) {
    query = query.eq('class_id', classId);
  }
  const { data, error } = await query;
  if (error) {
    throw new Error('Failed to load class sections.');
  }
  return (data ?? []) as ClassSectionRecord[];
}

/**
 * Creates a section under a class with optional room and class teacher assignment.
 */
export async function createClassSection(input: {
  institution_id: string;
  class_id: string;
  name: string;
  room_number: string | null;
  capacity: number;
  class_teacher_id: string | null;
}): Promise<ClassSectionRecord> {
  if (!supabase) throw new Error('not_configured');
  const { data, error } = await supabase
    .from('class_sections')
    .insert({
      institution_id: input.institution_id,
      class_id: input.class_id,
      name: input.name.trim(),
      room_number: input.room_number?.trim() || null,
      capacity: input.capacity,
      class_teacher_id: input.class_teacher_id || null,
    })
    .select('id, institution_id, class_id, name, room_number, capacity, class_teacher_id, is_active')
    .single();
  if (error || !data) {
    throw new Error('Failed to create section.');
  }
  return data as ClassSectionRecord;
}

/**
 * Loads all subjects defined for an institution.
 */
export async function fetchSubjects(institutionId: string): Promise<SubjectRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('subjects')
    .select(
      'id, institution_id, department_id, name, code, education_level, credit_hours, subject_type, description, is_active'
    )
    .eq('institution_id', institutionId)
    .order('code', { ascending: true })
    .limit(300);
  if (error) {
    throw new Error('Failed to load subjects.');
  }
  return (data ?? []) as SubjectRecord[];
}

/**
 * Creates an institution-specific subject definition.
 */
export async function createSubject(input: {
  institution_id: string;
  name: string;
  code: string;
  education_level: EducationLevel;
  credit_hours: number;
  subject_type: SubjectType;
  description: string | null;
}): Promise<SubjectRecord> {
  if (!supabase) throw new Error('not_configured');
  const { data, error } = await supabase
    .from('subjects')
    .insert({
      institution_id: input.institution_id,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      education_level: input.education_level,
      credit_hours: input.credit_hours,
      subject_type: input.subject_type,
      description: input.description?.trim() || null,
    })
    .select(
      'id, institution_id, department_id, name, code, education_level, credit_hours, subject_type, description, is_active'
    )
    .single();
  if (error || !data) {
    throw new Error('Failed to create subject.');
  }
  return data as SubjectRecord;
}

/**
 * Loads class-to-subject and teacher mappings for an institution.
 */
export async function fetchClassSubjects(
  institutionId: string,
  classId?: string
): Promise<ClassSubjectRecord[]> {
  if (!supabase) return [];
  let query = supabase
    .from('class_subjects')
    .select(
      'id, institution_id, class_id, section_id, subject_id, teacher_user_id, weekly_periods, subject:subjects(id, name, code, subject_type)'
    )
    .eq('institution_id', institutionId)
    .limit(500);
  if (classId) {
    query = query.eq('class_id', classId);
  }
  const { data, error } = await query;
  if (error) {
    throw new Error('Failed to load class subject assignments.');
  }
  return (data ?? []) as unknown as ClassSubjectRecord[];
}

/**
 * Assigns a subject and optional teacher to a class or section.
 */
export async function createClassSubjectAssignment(input: {
  institution_id: string;
  class_id: string;
  section_id: string | null;
  subject_id: string;
  teacher_user_id: string | null;
  weekly_periods: number;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase.from('class_subjects').insert({
    institution_id: input.institution_id,
    class_id: input.class_id,
    section_id: input.section_id || null,
    subject_id: input.subject_id,
    teacher_user_id: input.teacher_user_id || null,
    weekly_periods: input.weekly_periods,
  });
  if (error) {
    throw new Error('Failed to assign subject.');
  }
}

/**
 * Removes a class-subject assignment by ID.
 */
export async function deleteClassSubjectAssignment(id: string): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase.from('class_subjects').delete().eq('id', id);
  if (error) {
    throw new Error('Failed to remove subject assignment.');
  }
}

/**
 * Loads admission applications for authorized administrative roles.
 */
export async function fetchAdmissionApplications(
  institutionId: string
): Promise<AdmissionApplicationRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('admission_applications')
    .select(
      'id, institution_id, session_id, applicant_name, date_of_birth, gender, guardian_name, guardian_phone, guardian_email, target_class_id, previous_school, address, status, student_user_id, notes, created_at'
    )
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    throw new Error('Failed to load admission applications.');
  }
  return (data ?? []) as AdmissionApplicationRecord[];
}

/**
 * Creates a new student admission application record.
 */
export async function createAdmissionApplication(input: {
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
  notes: string | null;
}): Promise<AdmissionApplicationRecord> {
  if (!supabase) throw new Error('not_configured');
  const { data, error } = await supabase
    .from('admission_applications')
    .insert({
      institution_id: input.institution_id,
      session_id: input.session_id || null,
      applicant_name: input.applicant_name.trim(),
      date_of_birth: input.date_of_birth || null,
      gender: input.gender || null,
      guardian_name: input.guardian_name.trim(),
      guardian_phone: input.guardian_phone.trim(),
      guardian_email: input.guardian_email?.trim().toLowerCase() || null,
      target_class_id: input.target_class_id || null,
      previous_school: input.previous_school?.trim() || null,
      address: input.address?.trim() || null,
      notes: input.notes?.trim() || null,
      status: 'submitted',
    })
    .select('*')
    .single();
  if (error || !data) {
    throw new Error('Failed to submit admission application.');
  }
  return data as AdmissionApplicationRecord;
}

/**
 * Updates the workflow status of an admission application.
 */
export async function updateAdmissionStatus(
  id: string,
  status: AdmissionStatus
): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase
    .from('admission_applications')
    .update({ status })
    .eq('id', id);
  if (error) {
    throw new Error('Failed to update admission status.');
  }
}

/**
 * Loads paginated student enrollment records with optional class, status, and search filters.
 */
export async function fetchStudentEnrollmentsPage(params: {
  institutionId: string;
  page: number;
  pageSize: number;
  classId?: string;
  sectionId?: string;
  status?: EnrollmentStatus | 'all';
  search?: string;
}): Promise<PaginatedResult<StudentEnrollmentRecord>> {
  if (!supabase) {
    return { items: [], totalCount: 0, page: params.page, pageSize: params.pageSize };
  }
  const from = Math.max(0, (params.page - 1) * params.pageSize);
  const to = from + params.pageSize - 1;

  let query = supabase
    .from('student_enrollments')
    .select(
      'id, institution_id, session_id, student_user_id, class_id, section_id, student_id_number, roll_number, enrollment_date, status, promoted_from_id, notes, student:profiles(id, full_name, email)',
      { count: 'exact' }
    )
    .eq('institution_id', params.institutionId)
    .order('roll_number', { ascending: true, nullsFirst: false })
    .order('student_id_number', { ascending: true })
    .range(from, to);

  if (params.classId) query = query.eq('class_id', params.classId);
  if (params.sectionId) query = query.eq('section_id', params.sectionId);
  if (params.status && params.status !== 'all') query = query.eq('status', params.status);

  const safeSearch = params.search?.trim().replace(/[%,()]/g, '');
  if (safeSearch) {
    query = query.ilike('student_id_number', `%${safeSearch}%`);
  }

  const { data, error, count } = await query;
  if (error) {
    throw new Error('Failed to load student enrollments.');
  }
  return {
    items: (data ?? []) as unknown as StudentEnrollmentRecord[],
    totalCount: count ?? 0,
    page: params.page,
    pageSize: params.pageSize,
  };
}

/**
 * Loads all active enrollments for a specific class/section to populate attendance marking.
 */
export async function fetchActiveClassRoster(params: {
  institutionId: string;
  classId: string;
  sectionId?: string | null;
}): Promise<StudentEnrollmentRecord[]> {
  if (!supabase) return [];
  let query = supabase
    .from('student_enrollments')
    .select(
      'id, institution_id, session_id, student_user_id, class_id, section_id, student_id_number, roll_number, enrollment_date, status, promoted_from_id, notes, student:profiles(id, full_name, email)'
    )
    .eq('institution_id', params.institutionId)
    .eq('class_id', params.classId)
    .eq('status', 'active')
    .order('roll_number', { ascending: true, nullsFirst: false })
    .order('student_id_number', { ascending: true })
    .limit(300);
  if (params.sectionId) {
    query = query.eq('section_id', params.sectionId);
  }
  const { data, error } = await query;
  if (error) {
    throw new Error('Failed to load class roster.');
  }
  return (data ?? []) as unknown as StudentEnrollmentRecord[];
}

/**
 * Enrolls a student user account into a class/section with a unique institutional student ID.
 */
export async function createStudentEnrollment(input: {
  institution_id: string;
  session_id: string | null;
  student_user_id: string;
  class_id: string;
  section_id: string | null;
  student_id_number: string;
  roll_number: number | null;
  enrollment_date: string;
  notes: string | null;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase.from('student_enrollments').insert({
    institution_id: input.institution_id,
    session_id: input.session_id || null,
    student_user_id: input.student_user_id,
    class_id: input.class_id,
    section_id: input.section_id || null,
    student_id_number: input.student_id_number.trim().toUpperCase(),
    roll_number: input.roll_number,
    enrollment_date: input.enrollment_date,
    status: 'active',
    notes: input.notes?.trim() || null,
  });
  if (error) {
    throw new Error('Failed to enroll student.');
  }
}

/**
 * Promotes an active student enrollment atomically using the promote_student_enrollment RPC.
 */
export async function promoteStudentEnrollment(params: {
  enrollmentId: string;
  targetSessionId: string | null;
  targetClassId: string;
  targetSectionId: string | null;
  notes?: string | null;
}): Promise<string> {
  if (!supabase) throw new Error('not_configured');
  const { data, error } = await supabase.rpc('promote_student_enrollment', {
    p_enrollment_id: params.enrollmentId,
    p_target_session_id: params.targetSessionId || null,
    p_target_class_id: params.targetClassId,
    p_target_section_id: params.targetSectionId || null,
    p_notes: params.notes?.trim() || null,
  });
  if (error || !data) {
    throw new Error(error?.message || 'Failed to promote student.');
  }
  return String(data);
}

/**
 * Transfers an active student to another section in the same class via transfer_student_section RPC.
 */
export async function transferStudentSection(params: {
  enrollmentId: string;
  newSectionId: string;
  notes?: string | null;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase.rpc('transfer_student_section', {
    p_enrollment_id: params.enrollmentId,
    p_new_section_id: params.newSectionId,
    p_notes: params.notes?.trim() || null,
  });
  if (error) {
    throw new Error(error.message || 'Failed to transfer student section.');
  }
}

/**
 * Marks a student enrollment as withdrawn.
 */
export async function withdrawStudentEnrollment(enrollmentId: string): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase
    .from('student_enrollments')
    .update({ status: 'withdrawn' })
    .eq('id', enrollmentId);
  if (error) {
    throw new Error('Failed to withdraw student.');
  }
}

/**
 * Loads attendance records filtered by class, date range, subject, or student.
 */
export async function fetchAttendanceRecords(params: {
  institutionId: string;
  classId?: string;
  sectionId?: string;
  subjectId?: string | null;
  date?: string;
  fromDate?: string;
  toDate?: string;
  studentUserId?: string;
}): Promise<AttendanceRecord[]> {
  if (!supabase) return [];
  let query = supabase
    .from('attendance_records')
    .select(
      'id, institution_id, session_id, class_id, section_id, subject_id, student_user_id, enrollment_id, attendance_date, bs_date_label, status, marked_by, remarks'
    )
    .eq('institution_id', params.institutionId)
    .order('attendance_date', { ascending: false })
    .limit(500);

  if (params.classId) query = query.eq('class_id', params.classId);
  if (params.sectionId) query = query.eq('section_id', params.sectionId);
  if (params.subjectId === null) query = query.is('subject_id', null);
  else if (params.subjectId) query = query.eq('subject_id', params.subjectId);
  if (params.date) query = query.eq('attendance_date', params.date);
  if (params.fromDate) query = query.gte('attendance_date', params.fromDate);
  if (params.toDate) query = query.lte('attendance_date', params.toDate);
  if (params.studentUserId) query = query.eq('student_user_id', params.studentUserId);

  const { data, error } = await query;
  if (error) {
    throw new Error('Failed to load attendance records.');
  }
  return (data ?? []) as AttendanceRecord[];
}

/**
 * Inserts or updates attendance entries cleanly without triggering unique index conflicts.
 */
export async function saveAttendanceBatch(params: {
  institutionId: string;
  sessionId: string | null;
  classId: string;
  sectionId: string | null;
  subjectId: string | null;
  attendanceDate: string;
  markedBy: string | null;
  entries: {
    student_user_id: string;
    enrollment_id: string | null;
    status: AttendanceStatus;
    remarks: string;
    existingId?: string;
  }[];
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const bs = convertAdToBs(params.attendanceDate);
  const bsLabel = bs ? formatBsDate(bs, 'en') : null;

  const updates = params.entries.filter((entry) => Boolean(entry.existingId));
  const inserts = params.entries.filter((entry) => !entry.existingId);

  if (inserts.length > 0) {
    const { error } = await supabase.from('attendance_records').insert(
      inserts.map((item) => ({
        institution_id: params.institutionId,
        session_id: params.sessionId || null,
        class_id: params.classId,
        section_id: params.sectionId || null,
        subject_id: params.subjectId || null,
        student_user_id: item.student_user_id,
        enrollment_id: item.enrollment_id || null,
        attendance_date: params.attendanceDate,
        bs_date_label: bsLabel,
        status: item.status,
        marked_by: params.markedBy,
        remarks: item.remarks.trim() || null,
      }))
    );
    if (error) {
      throw new Error('Failed to save attendance records.');
    }
  }

  for (const item of updates) {
    const { error } = await supabase
      .from('attendance_records')
      .update({
        status: item.status,
        remarks: item.remarks.trim() || null,
        marked_by: params.markedBy,
      })
      .eq('id', item.existingId!);
    if (error) {
      throw new Error('Failed to update attendance record.');
    }
  }
}

/**
 * Calls server-verified get_attendance_summary RPC for aggregated counts and rate percentage.
 */
export async function fetchAttendanceSummary(params: {
  institutionId: string;
  classId?: string | null;
  studentId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
}): Promise<AttendanceSummary> {
  if (!supabase) {
    return { total: 0, present: 0, absent: 0, late: 0, excused: 0, rate_percent: 0 };
  }
  const { data, error } = await supabase.rpc('get_attendance_summary', {
    p_institution_id: params.institutionId,
    p_class_id: params.classId || null,
    p_student_id: params.studentId || null,
    p_from_date: params.fromDate || null,
    p_to_date: params.toDate || null,
  });
  if (error || !data) {
    throw new Error('Failed to load attendance summary.');
  }
  return data as AttendanceSummary;
}

/**
 * Loads configured timetable periods and breaks ordered by period number.
 */
export async function fetchTimetablePeriods(
  institutionId: string
): Promise<TimetablePeriodRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('timetable_periods')
    .select('id, institution_id, name, period_number, start_time, end_time, is_break')
    .eq('institution_id', institutionId)
    .order('period_number', { ascending: true })
    .limit(50);
  if (error) {
    throw new Error('Failed to load timetable periods.');
  }
  return (data ?? []) as TimetablePeriodRecord[];
}

/**
 * Creates a timetable period or break definition.
 */
export async function createTimetablePeriod(input: {
  institution_id: string;
  name: string;
  period_number: number;
  start_time: string;
  end_time: string;
  is_break: boolean;
}): Promise<TimetablePeriodRecord> {
  if (!supabase) throw new Error('not_configured');
  const { data, error } = await supabase
    .from('timetable_periods')
    .insert({
      institution_id: input.institution_id,
      name: input.name.trim(),
      period_number: input.period_number,
      start_time: input.start_time,
      end_time: input.end_time,
      is_break: input.is_break,
    })
    .select('id, institution_id, name, period_number, start_time, end_time, is_break')
    .single();
  if (error || !data) {
    throw new Error('Failed to create timetable period.');
  }
  return data as TimetablePeriodRecord;
}

/**
 * Loads all timetable entries for an institution to support grid display and conflict checking.
 */
export async function fetchTimetableEntries(
  institutionId: string
): Promise<TimetableEntryRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('timetable_entries')
    .select(
      'id, institution_id, session_id, class_id, section_id, day_of_week, period_id, subject_id, teacher_user_id, room_number'
    )
    .eq('institution_id', institutionId)
    .limit(1000);
  if (error) {
    throw new Error('Failed to load timetable entries.');
  }
  return (data ?? []) as TimetableEntryRecord[];
}

/**
 * Inserts or updates a weekly timetable entry while relying on DB conflict triggers as authority.
 */
export async function saveTimetableEntry(input: {
  id?: string;
  institution_id: string;
  session_id: string | null;
  class_id: string;
  section_id: string | null;
  day_of_week: number;
  period_id: string;
  subject_id: string | null;
  teacher_user_id: string | null;
  room_number: string | null;
}): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  if (input.id) {
    const { error } = await supabase
      .from('timetable_entries')
      .update({
        subject_id: input.subject_id || null,
        teacher_user_id: input.teacher_user_id || null,
        room_number: input.room_number?.trim() || null,
      })
      .eq('id', input.id);
    if (error) throw new Error(error.message || 'Failed to update timetable slot.');
    return;
  }

  const { error } = await supabase.from('timetable_entries').insert({
    institution_id: input.institution_id,
    session_id: input.session_id || null,
    class_id: input.class_id,
    section_id: input.section_id || null,
    day_of_week: input.day_of_week,
    period_id: input.period_id,
    subject_id: input.subject_id || null,
    teacher_user_id: input.teacher_user_id || null,
    room_number: input.room_number?.trim() || null,
  });
  if (error) {
    throw new Error(error.message || 'Failed to save timetable slot.');
  }
}

/**
 * Deletes a timetable entry by ID.
 */
export async function deleteTimetableEntry(id: string): Promise<void> {
  if (!supabase) throw new Error('not_configured');
  const { error } = await supabase.from('timetable_entries').delete().eq('id', id);
  if (error) {
    throw new Error('Failed to remove timetable entry.');
  }
}
