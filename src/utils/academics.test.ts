/**
 * Unit tests covering academics behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectTimetableConflicts,
  escapeCsvCell,
  summarizeAttendance,
  validateAdmissionInput,
  validatePeriodInput,
  validateSubjectInput,
} from './academics';
import type { TimetableEntryRecord } from '../types';

// Verify: computes attendance summary counts and rate accurately.
test('computes attendance summary counts and rate accurately', () => {
  assert.deepEqual(summarizeAttendance([]), {
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    rate_percent: 0,
  });

  assert.deepEqual(
    summarizeAttendance([
      { status: 'present' },
      { status: 'present' },
      { status: 'late' },
      { status: 'absent' },
    ]),
    {
      total: 4,
      present: 2,
      absent: 1,
      late: 1,
      excused: 0,
      rate_percent: 75,
    }
  );
});

// Verify: detects class slot, teacher, and room timetable conflicts.
test('detects class slot, teacher, and room timetable conflicts', () => {
  const existing: TimetableEntryRecord[] = [
    {
      id: 'e1',
      institution_id: 'inst-1',
      session_id: null,
      class_id: 'c1',
      section_id: 's1',
      day_of_week: 0,
      period_id: 'p1',
      subject_id: 'sub1',
      teacher_user_id: 't1',
      room_number: '101',
    },
  ];

  const conflicts = detectTimetableConflicts(existing, {
    day_of_week: 0,
    period_id: 'p1',
    class_id: 'c1',
    section_id: 's1',
    teacher_user_id: 't1',
    room_number: '101',
  });
  assert.equal(conflicts.length, 3);
  assert.deepEqual(
    conflicts.map((c) => c.type).sort(),
    ['class_slot', 'room', 'teacher']
  );

  // Moving to another day yields zero conflicts.
  assert.deepEqual(
    detectTimetableConflicts(existing, {
      day_of_week: 1,
      period_id: 'p1',
      class_id: 'c1',
      section_id: 's1',
      teacher_user_id: 't1',
      room_number: '101',
    }),
    []
  );
});

// Verify: validates subject, admission, period inputs and escapes CSV formulas.
test('validates subject, admission, period inputs and escapes CSV formulas', () => {
  assert.deepEqual(validateSubjectInput({ name: 'Mathematics', code: 'MTH101', credit_hours: 4 }), {});
  assert.equal(validateSubjectInput({ name: 'M', code: '!', credit_hours: 0 }).credit_hours, 'credit_invalid');

  assert.deepEqual(
    validateAdmissionInput({
      applicant_name: 'Aarav Gurung',
      guardian_name: 'Sita Gurung',
      guardian_phone: '+977 9800000000',
      guardian_email: 'sita@example.np',
    }),
    {}
  );
  assert.equal(
    validateAdmissionInput({
      applicant_name: 'A',
      guardian_name: 'B',
      guardian_phone: '12',
      guardian_email: 'bad',
    }).guardian_email,
    'email_invalid'
  );

  assert.deepEqual(
    validatePeriodInput({ name: 'Period 1', period_number: 1, start_time: '09:00', end_time: '09:45' }),
    {}
  );
  assert.equal(
    validatePeriodInput({ name: 'Period 1', period_number: 1, start_time: '10:00', end_time: '09:00' }).time,
    'time_order'
  );

  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('Hello, World'), '"Hello, World"');
});
