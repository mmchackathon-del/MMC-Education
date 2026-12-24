/**
 * Unit tests covering exams behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areMarksEditableForExam,
  assignCompetitionRanks,
  canTransitionExamStatus,
  computeCumulativeGpa,
  computeStudentExamSummary,
  escapeExamCsvCell,
  evaluateSubjectResult,
  GRADING_TEMPLATE_PRESETS,
  resolveGradeBoundary,
  sanitizeExportFilename,
  summarizeExamPerformance,
  validateExamInput,
  validateGradeBoundaries,
  validateMarkEntry,
  validateScheduleInput,
} from './exams';

/**
 * Module constant for neb preset.
 */
const nebPreset = GRADING_TEMPLATE_PRESETS[0]!;
/**
 * Module constant for division preset.
 */
const divisionPreset = GRADING_TEMPLATE_PRESETS[1]!;

// Verify: validates examination dates, schedules, and mark bounds.
test('validates examination dates, schedules, and mark bounds', () => {
  assert.deepEqual(validateExamInput({ name: 'First Term', startDate: '2026-09-01', endDate: '2026-09-10' }), {});
  assert.equal(validateExamInput({ name: 'X', startDate: '2026-09-10', endDate: '2026-09-01' }).name, 'required');
  assert.equal(validateExamInput({ name: 'Term', startDate: '2026-09-10', endDate: '2026-09-01' }).dates, 'invalidOrder');

  assert.deepEqual(
    validateScheduleInput({
      theoryFullMarks: 75,
      theoryPassMarks: 27,
      practicalFullMarks: 25,
      practicalPassMarks: 10,
      creditHours: 4,
      startTime: '10:00',
      endTime: '13:00',
    }),
    {}
  );
  assert.equal(
    validateScheduleInput({
      theoryFullMarks: 75,
      theoryPassMarks: 80,
      practicalFullMarks: 25,
      practicalPassMarks: 10,
      creditHours: 4,
    }).theoryPassMarks,
    'passExceedsFull'
  );

  const sched = { theory_full_marks: 75, practical_full_marks: 25 };
  assert.equal(validateMarkEntry({ theoryMarks: 68, practicalMarks: 24, isAbsent: false, schedule: sched }).valid, true);
  assert.equal(validateMarkEntry({ theoryMarks: 76, practicalMarks: 20, isAbsent: false, schedule: sched }).error, 'exceedsTheory');
  assert.equal(validateMarkEntry({ theoryMarks: 50, practicalMarks: 26, isAbsent: false, schedule: sched }).error, 'exceedsPractical');
  assert.equal(validateMarkEntry({ theoryMarks: -1, practicalMarks: 10, isAbsent: false, schedule: sched }).error, 'negative');
  assert.equal(validateMarkEntry({ theoryMarks: 99, practicalMarks: 99, isAbsent: true, schedule: sched }).valid, true);
});

// Verify: supports institution-specific grading rules without hardcoding one scale.
test('supports institution-specific grading rules without hardcoding one scale', () => {
  assert.equal(resolveGradeBoundary(92, nebPreset.boundaries)?.label, 'A+');
  assert.equal(resolveGradeBoundary(92, nebPreset.boundaries)?.grade_point, 4.0);
  assert.equal(resolveGradeBoundary(32, nebPreset.boundaries)?.label, 'NG');

  // Same 82% score produces different labels across two institution grading schemes.
  assert.equal(resolveGradeBoundary(82, nebPreset.boundaries)?.label, 'A');
  assert.equal(resolveGradeBoundary(82, divisionPreset.boundaries)?.label, 'Distinction');
  assert.equal(resolveGradeBoundary(42, divisionPreset.boundaries)?.label, '3rd Div');

  assert.equal(validateGradeBoundaries(nebPreset.boundaries), null);
  assert.equal(validateGradeBoundaries([]), 'emptyBoundaries');
  assert.equal(
    validateGradeBoundaries([
      { label: 'Bad', min_percentage: 80, max_percentage: 50, grade_point: 3, is_passing: true, description: '' },
    ]),
    'invalidRange'
  );
});

// Verify: evaluates subject theory/practical pass conditions and GPA accurately.
test('evaluates subject theory/practical pass conditions and GPA accurately', () => {
  // High theory but failed practical fails when component pass is required.
  const failedPractical = evaluateSubjectResult({
    scheduleId: 's1',
    subjectId: 'sci',
    subjectName: 'Science',
    subjectCode: 'SCI-10',
    theoryFullMarks: 75,
    theoryPassMarks: 27,
    practicalFullMarks: 25,
    practicalPassMarks: 10,
    creditHours: 4,
    theoryObtained: 70,
    practicalObtained: 8,
    isAbsent: false,
    mode: 'gpa',
    passPercentage: 35,
    requireComponentPass: true,
    boundaries: nebPreset.boundaries,
  });
  assert.equal(failedPractical.status, 'fail');
  assert.equal(failedPractical.gradePoint, 0);

  // Same marks pass when institution disables component-wise pass requirement.
  const combinedPass = evaluateSubjectResult({
    scheduleId: 's1',
    subjectId: 'sci',
    subjectName: 'Science',
    subjectCode: 'SCI-10',
    theoryFullMarks: 75,
    theoryPassMarks: 27,
    practicalFullMarks: 25,
    practicalPassMarks: 10,
    creditHours: 4,
    theoryObtained: 70,
    practicalObtained: 8,
    isAbsent: false,
    mode: 'gpa',
    passPercentage: 35,
    requireComponentPass: false,
    boundaries: nebPreset.boundaries,
  });
  assert.equal(combinedPass.status, 'pass');
  assert.equal(combinedPass.totalObtained, 78);
  assert.equal(combinedPass.gradeLabel, 'B+');
  assert.equal(combinedPass.gradePoint, 3.2);

  // Absent student records NG and zero grade point.
  const absent = evaluateSubjectResult({
    scheduleId: 's2',
    subjectId: 'math',
    subjectName: 'Math',
    subjectCode: 'MTH-10',
    theoryFullMarks: 100,
    theoryPassMarks: 35,
    practicalFullMarks: 0,
    practicalPassMarks: 0,
    creditHours: 4,
    theoryObtained: null,
    practicalObtained: null,
    isAbsent: true,
    mode: 'gpa',
    passPercentage: 35,
    requireComponentPass: true,
    boundaries: nebPreset.boundaries,
  });
  assert.equal(absent.status, 'absent');
  assert.equal(absent.gradeLabel, 'NG');
});

// Verify: computes credit-weighted GPA, CGPA, optional ranking, and summary stats.
test('computes credit-weighted GPA, CGPA, optional ranking, and summary stats', () => {
  const math = evaluateSubjectResult({
    scheduleId: 's1',
    subjectId: 'm',
    subjectName: 'Math',
    subjectCode: 'M',
    theoryFullMarks: 100,
    theoryPassMarks: 35,
    practicalFullMarks: 0,
    practicalPassMarks: 0,
    creditHours: 4,
    theoryObtained: 92,
    practicalObtained: 0,
    isAbsent: false,
    mode: 'gpa',
    passPercentage: 35,
    requireComponentPass: true,
    boundaries: nebPreset.boundaries,
  });
  const eng = evaluateSubjectResult({
    scheduleId: 's2',
    subjectId: 'e',
    subjectName: 'English',
    subjectCode: 'E',
    theoryFullMarks: 100,
    theoryPassMarks: 35,
    practicalFullMarks: 0,
    practicalPassMarks: 0,
    creditHours: 2,
    theoryObtained: 72,
    practicalObtained: 0,
    isAbsent: false,
    mode: 'gpa',
    passPercentage: 35,
    requireComponentPass: true,
    boundaries: nebPreset.boundaries,
  });

  const weighted = computeStudentExamSummary({
    subjects: [math, eng],
    mode: 'gpa',
    useCreditWeightedGpa: true,
    boundaries: nebPreset.boundaries,
  });
  // (4.0*4 + 3.2*2) / 6 = 22.4 / 6 = 3.73
  assert.equal(weighted.gpa, 3.73);
  assert.equal(weighted.status, 'pass');

  assert.equal(
    computeCumulativeGpa([
      { gpa: 3.6, totalCredits: 16 },
      { gpa: 3.8, totalCredits: 16 },
    ]),
    3.7
  );

  const ranked = assignCompetitionRanks(
    [
      { id: 'a', percentage: 90, gpa: 3.8, status: 'pass' as const },
      { id: 'b', percentage: 90, gpa: 3.8, status: 'pass' as const },
      { id: 'c', percentage: 82, gpa: 3.5, status: 'pass' as const },
      { id: 'd', percentage: 40, gpa: 0, status: 'fail' as const },
    ],
    true
  );
  assert.equal(ranked.find((r) => r.id === 'a')?.classRank, 1);
  assert.equal(ranked.find((r) => r.id === 'b')?.classRank, 1);
  assert.equal(ranked.find((r) => r.id === 'c')?.classRank, 3);
  assert.equal(ranked.find((r) => r.id === 'd')?.classRank, null);

  const unranked = assignCompetitionRanks(
    [{ id: 'a', percentage: 90, gpa: 3.8, status: 'pass' as const }],
    false
  );
  assert.equal(unranked[0]?.classRank, null);

  const summary = summarizeExamPerformance([
    { percentage: 90, gpa: 3.8, overallGrade: 'A+', status: 'pass' },
    { percentage: 70, gpa: 3.2, overallGrade: 'B+', status: 'pass' },
    { percentage: 30, gpa: 0, overallGrade: 'NG', status: 'fail' },
  ]);
  assert.equal(summary.studentCount, 3);
  assert.equal(summary.passCount, 2);
  assert.equal(summary.failCount, 1);
  assert.equal(summary.highestPercentage, 90);
  assert.equal(summary.lowestPercentage, 30);
});

// Verify: enforces approval/publication guards and neutralizes CSV formulas.
test('enforces approval/publication guards and neutralizes CSV formulas', () => {
  assert.equal(areMarksEditableForExam('draft'), true);
  assert.equal(areMarksEditableForExam('marks_entry'), true);
  assert.equal(areMarksEditableForExam('approved'), false);
  assert.equal(areMarksEditableForExam('published'), false);

  assert.equal(canTransitionExamStatus('submitted', 'published').allowed, false);
  assert.equal(canTransitionExamStatus('submitted', 'published').reason, 'requiresApproval');
  assert.equal(canTransitionExamStatus('approved', 'published').allowed, true);
  assert.equal(canTransitionExamStatus('published', 'published').reason, 'duplicatePublication');

  assert.equal(escapeExamCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(sanitizeExportFilename('Sita Sharma / Term 1'), 'Sita_Sharma_Term_1');
});
