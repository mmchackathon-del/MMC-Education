// Module imports and dependencies.
import type {
  AttendanceStatus,
  AttendanceSummary,
  TimetableConflict,
  TimetableEntryRecord,
} from '../types';
import { isValidEmail } from './authValidation';

/**
 * Computes exact counts and attendance percentage from a list of attendance status entries.
 */
export function summarizeAttendance(
  records: readonly { status: AttendanceStatus }[]
): AttendanceSummary {
  let present = 0;
  let absent = 0;
  let late = 0;
  let excused = 0;

  for (const row of records) {
    if (row.status === 'present') present += 1;
    else if (row.status === 'absent') absent += 1;
    else if (row.status === 'late') late += 1;
    else if (row.status === 'excused') excused += 1;
  }
  const total = present + absent + late + excused;
  const rate_percent = total === 0 ? 0 : Math.round(((present + late) / total) * 1000) / 10;
  return { total, present, absent, late, excused, rate_percent };
}

/**
 * Detects class/section slot, teacher, and room scheduling conflicts against existing timetable entries.
 */
export function detectTimetableConflicts(
  existing: readonly TimetableEntryRecord[],
  candidate: {
    id?: string;
    day_of_week: number;
    period_id: string;
    class_id: string;
    section_id: string | null;
    teacher_user_id: string | null;
    room_number: string | null;
  }
): TimetableConflict[] {
  const conflicts: TimetableConflict[] = [];
  const normalizedRoom = candidate.room_number?.trim().toLowerCase() ?? '';

  for (const entry of existing) {
    if (candidate.id && entry.id === candidate.id) {
      continue;
    }
    if (entry.day_of_week !== candidate.day_of_week || entry.period_id !== candidate.period_id) {
      continue;
    }
    if (
      entry.class_id === candidate.class_id &&
      (entry.section_id ?? null) === (candidate.section_id ?? null)
    ) {
      conflicts.push({ type: 'class_slot', entryId: entry.id });
    }
    if (
      candidate.teacher_user_id &&
      entry.teacher_user_id &&
      entry.teacher_user_id === candidate.teacher_user_id
    ) {
      conflicts.push({ type: 'teacher', entryId: entry.id });
    }
    if (
      normalizedRoom.length > 0 &&
      entry.room_number &&
      entry.room_number.trim().toLowerCase() === normalizedRoom
    ) {
      conflicts.push({ type: 'room', entryId: entry.id });
    }
  }
  return conflicts;
}

/**
 * Validates subject creation payloads ensuring positive credit hours and valid code format.
 */
export function validateSubjectInput(input: {
  name: string;
  code: string;
  credit_hours: number;
}): Partial<Record<'name' | 'code' | 'credit_hours', string>> {
  const errors: Partial<Record<'name' | 'code' | 'credit_hours', string>> = {};
  if (input.name.trim().length < 2) errors.name = 'name_required';
  if (!/^[A-Z0-9_-]{1,20}$/i.test(input.code.trim())) errors.code = 'code_invalid';
  if (!Number.isFinite(input.credit_hours) || input.credit_hours <= 0 || input.credit_hours > 20) {
    errors.credit_hours = 'credit_invalid';
  }
  return errors;
}

/**
 * Validates student admission application payloads before saving.
 */
export function validateAdmissionInput(input: {
  applicant_name: string;
  guardian_name: string;
  guardian_phone: string;
  guardian_email: string;
}): Partial<Record<'applicant_name' | 'guardian_name' | 'guardian_phone' | 'guardian_email', string>> {
  const errors: Partial<Record<'applicant_name' | 'guardian_name' | 'guardian_phone' | 'guardian_email', string>> = {};
  if (input.applicant_name.trim().length < 2) errors.applicant_name = 'name_required';
  if (input.guardian_name.trim().length < 2) errors.guardian_name = 'name_required';
  if (!/^[0-9+\-\s()]{7,20}$/.test(input.guardian_phone.trim())) {
    errors.guardian_phone = 'phone_invalid';
  }
  if (input.guardian_email.trim().length > 0 && !isValidEmail(input.guardian_email)) {
    errors.guardian_email = 'email_invalid';
  }
  return errors;
}

/**
 * Validates timetable period timing ensuring end_time strictly follows start_time.
 */
export function validatePeriodInput(input: {
  name: string;
  period_number: number;
  start_time: string;
  end_time: string;
}): Partial<Record<'name' | 'period_number' | 'time', string>> {
  const errors: Partial<Record<'name' | 'period_number' | 'time', string>> = {};
  if (input.name.trim().length < 1) errors.name = 'name_required';
  if (!Number.isInteger(input.period_number) || input.period_number < 1 || input.period_number > 20) {
    errors.period_number = 'period_invalid';
  }
  if (!input.start_time || !input.end_time || input.end_time <= input.start_time) {
    errors.time = 'time_order';
  }
  return errors;
}

/**
 * Escapes CSV cell values safely to prevent spreadsheet formula injection.
 */
export function escapeCsvCell(raw: string | number | null | undefined): string {
  const text = String(raw ?? '');
  const trimmedStart = text.trimStart();
  const guarded = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${text}` : text;
  if (guarded.includes(',') || guarded.includes('"') || guarded.includes('\n')) {
    return `"${guarded.replace(/"/g, '""')}"`;
  }
  return guarded;
}
