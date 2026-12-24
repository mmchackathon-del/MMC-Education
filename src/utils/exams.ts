// Module imports and dependencies.
import type {
  ComputedSubjectResult,
  ExamPerformanceSummary,
  ExamScheduleRecord,
  ExamStatus,
  GradeBoundaryDraft,
  GradingMode,
  GradingTemplatePreset,
  ResultStatus,
} from '../types';

/**
 * Editable reference grading templates compatible with common Nepali institution practices.
 * Institutions choose, duplicate, or replace these rules freely—no single scale is hardcoded.
 */
export const GRADING_TEMPLATE_PRESETS: readonly GradingTemplatePreset[] = [
  {
    id: 'neb_letter_gpa_4',
    nameEn: '4.0 Letter Grade & GPA Scale (NEB-compatible template)',
    nameNe: '४.० अक्षराङ्कन तथा GPA प्रणाली (NEB अनुकूल नमुना)',
    descriptionEn:
      'Eight-band letter grading from A+ (4.0) to NG (0.0) with component pass checks and credit-weighted GPA.',
    descriptionNe:
      'A+ (४.०) देखि NG (०.०) सम्मको आठ-तह अक्षराङ्कन, सैद्धान्तिक/प्रयोगात्मक उत्तीर्ण जाँच र क्रेडिट-भारित GPA सहित।',
    mode: 'gpa',
    gpa_scale: 4.0,
    pass_percentage: 35,
    require_component_pass: true,
    use_credit_weighted_gpa: true,
    boundaries: [
      { label: 'A+', min_percentage: 90, max_percentage: 100, grade_point: 4.0, is_passing: true, description: 'Outstanding' },
      { label: 'A', min_percentage: 80, max_percentage: 89.99, grade_point: 3.6, is_passing: true, description: 'Excellent' },
      { label: 'B+', min_percentage: 70, max_percentage: 79.99, grade_point: 3.2, is_passing: true, description: 'Very Good' },
      { label: 'B', min_percentage: 60, max_percentage: 69.99, grade_point: 2.8, is_passing: true, description: 'Good' },
      { label: 'C+', min_percentage: 50, max_percentage: 59.99, grade_point: 2.4, is_passing: true, description: 'Satisfactory' },
      { label: 'C', min_percentage: 40, max_percentage: 49.99, grade_point: 2.0, is_passing: true, description: 'Acceptable' },
      { label: 'D', min_percentage: 35, max_percentage: 39.99, grade_point: 1.6, is_passing: true, description: 'Basic' },
      { label: 'NG', min_percentage: 0, max_percentage: 34.99, grade_point: 0.0, is_passing: false, description: 'Non-Graded' },
    ],
  },
  {
    id: 'percentage_division',
    nameEn: 'Percentage & Division Scale (Classic School/College template)',
    nameNe: 'प्रतिशत तथा श्रेणी प्रणाली (परम्परागत विद्यालय/कलेज नमुना)',
    descriptionEn:
      'Traditional percentage divisions (Distinction, First, Second, Third, Fail) suitable for internal or college tests.',
    descriptionNe:
      'विशिष्ट, प्रथम, द्वितीय, तृतीय र अनुत्तीर्ण श्रेणी सहितको प्रतिशतमा आधारित मूल्याङ्कन नमुना।',
    mode: 'percentage',
    gpa_scale: null,
    pass_percentage: 40,
    require_component_pass: true,
    use_credit_weighted_gpa: false,
    boundaries: [
      { label: 'Distinction', min_percentage: 80, max_percentage: 100, grade_point: null, is_passing: true, description: 'Distinction' },
      { label: '1st Div', min_percentage: 60, max_percentage: 79.99, grade_point: null, is_passing: true, description: 'First Division' },
      { label: '2nd Div', min_percentage: 45, max_percentage: 59.99, grade_point: null, is_passing: true, description: 'Second Division' },
      { label: '3rd Div', min_percentage: 40, max_percentage: 44.99, grade_point: null, is_passing: true, description: 'Third Division' },
      { label: 'Fail', min_percentage: 0, max_percentage: 39.99, grade_point: null, is_passing: false, description: 'Needs Improvement' },
    ],
  },
  {
    id: 'college_cgpa_4',
    nameEn: 'Semester CGPA Scale (Higher Education template)',
    nameNe: 'सेमेस्टर CGPA प्रणाली (उच्च शिक्षा नमुना)',
    descriptionEn:
      'Higher education credit-weighted GPA/CGPA structure with a 40% minimum pass threshold.',
    descriptionNe:
      'उच्च शिक्षा तथा क्याम्पसका लागि ४०% उत्तीर्ण न्यूनतम सीमा भएको क्रेडिट-भारित GPA/CGPA नमुना।',
    mode: 'cgpa',
    gpa_scale: 4.0,
    pass_percentage: 40,
    require_component_pass: true,
    use_credit_weighted_gpa: true,
    boundaries: [
      { label: 'A', min_percentage: 85, max_percentage: 100, grade_point: 4.0, is_passing: true, description: 'Excellent' },
      { label: 'A-', min_percentage: 80, max_percentage: 84.99, grade_point: 3.7, is_passing: true, description: 'Very Good' },
      { label: 'B+', min_percentage: 75, max_percentage: 79.99, grade_point: 3.3, is_passing: true, description: 'Good' },
      { label: 'B', min_percentage: 70, max_percentage: 74.99, grade_point: 3.0, is_passing: true, description: 'Above Average' },
      { label: 'B-', min_percentage: 65, max_percentage: 69.99, grade_point: 2.7, is_passing: true, description: 'Satisfactory' },
      { label: 'C+', min_percentage: 60, max_percentage: 64.99, grade_point: 2.3, is_passing: true, description: 'Fair' },
      { label: 'C', min_percentage: 50, max_percentage: 59.99, grade_point: 2.0, is_passing: true, description: 'Acceptable' },
      { label: 'D', min_percentage: 40, max_percentage: 49.99, grade_point: 1.5, is_passing: true, description: 'Minimum Pass' },
      { label: 'F', min_percentage: 0, max_percentage: 39.99, grade_point: 0.0, is_passing: false, description: 'Fail' },
    ],
  },
];

/**
 * Rounds a number safely to a fixed decimal count avoiding floating-point artifacts.
 */
export function roundDecimal(value: number, places = 2): number {
  const factor = 10 ** places;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Validates examination creation inputs including date ordering.
 */
export function validateExamInput(input: {
  name: string;
  startDate?: string;
  endDate?: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name || input.name.trim().length < 2) {
    errors.name = 'required';
  }
  if (input.startDate && input.endDate && input.endDate < input.startDate) {
    errors.dates = 'invalidOrder';
  }
  return errors;
}

/**
 * Validates subject schedule marks splits, time ordering, and credit hours.
 */
export function validateScheduleInput(input: {
  theoryFullMarks: number;
  theoryPassMarks: number;
  practicalFullMarks: number;
  practicalPassMarks: number;
  creditHours: number;
  startTime?: string;
  endTime?: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const {
    theoryFullMarks,
    theoryPassMarks,
    practicalFullMarks,
    practicalPassMarks,
    creditHours,
    startTime,
    endTime,
  } = input;

  if (
    !Number.isFinite(theoryFullMarks) ||
    !Number.isFinite(practicalFullMarks) ||
    theoryFullMarks < 0 ||
    practicalFullMarks < 0 ||
    theoryFullMarks + practicalFullMarks <= 0
  ) {
    errors.fullMarks = 'invalidFullMarks';
  }
  if (!Number.isFinite(theoryPassMarks) || theoryPassMarks < 0 || theoryPassMarks > theoryFullMarks) {
    errors.theoryPassMarks = 'passExceedsFull';
  }
  if (
    !Number.isFinite(practicalPassMarks) ||
    practicalPassMarks < 0 ||
    practicalPassMarks > practicalFullMarks
  ) {
    errors.practicalPassMarks = 'passExceedsFull';
  }
  if (!Number.isFinite(creditHours) || creditHours <= 0 || creditHours > 20) {
    errors.creditHours = 'invalidCredits';
  }
  if (startTime && endTime && endTime <= startTime) {
    errors.time = 'invalidTimeOrder';
  }
  return errors;
}

/**
 * Validates a teacher's entered theory and practical marks against schedule limits.
 */
export function validateMarkEntry(input: {
  theoryMarks: number | null;
  practicalMarks: number | null;
  isAbsent: boolean;
  schedule: Pick<
    ExamScheduleRecord,
    'theory_full_marks' | 'practical_full_marks'
  >;
}): { valid: boolean; error?: string } {
  if (input.isAbsent) {
    return { valid: true };
  }
  if (input.theoryMarks !== null) {
    if (!Number.isFinite(input.theoryMarks) || input.theoryMarks < 0) {
      return { valid: false, error: 'negative' };
    }
    if (input.theoryMarks > input.schedule.theory_full_marks) {
      return { valid: false, error: 'exceedsTheory' };
    }
  }
  if (input.practicalMarks !== null) {
    if (!Number.isFinite(input.practicalMarks) || input.practicalMarks < 0) {
      return { valid: false, error: 'negative' };
    }
    if (input.practicalMarks > input.schedule.practical_full_marks) {
      return { valid: false, error: 'exceedsPractical' };
    }
  }
  return { valid: true };
}

/**
 * Resolves the matching grade boundary for a given percentage inside a configurable grading scale.
 */
export function resolveGradeBoundary(
  percentage: number,
  boundaries: readonly GradeBoundaryDraft[]
): GradeBoundaryDraft | null {
  if (!Number.isFinite(percentage) || boundaries.length === 0) {
    return null;
  }
  const clamped = Math.max(0, Math.min(100, roundDecimal(percentage, 2)));
  const ordered = [...boundaries].sort((a, b) => b.min_percentage - a.min_percentage);
  for (const band of ordered) {
    if (clamped >= band.min_percentage && clamped <= band.max_percentage) {
      return band;
    }
  }
  // Fallback to nearest lower band if floating gaps exist between user-edited boundaries.
  return ordered.find((band) => clamped >= band.min_percentage) ?? ordered[ordered.length - 1] ?? null;
}

/**
 * Computes a subject-level result using institution-specific grading rules and component pass rules.
 */
export function evaluateSubjectResult(params: {
  scheduleId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  theoryFullMarks: number;
  theoryPassMarks: number;
  practicalFullMarks: number;
  practicalPassMarks: number;
  creditHours: number;
  theoryObtained: number | null;
  practicalObtained: number | null;
  isAbsent: boolean;
  mode: GradingMode;
  passPercentage: number;
  requireComponentPass: boolean;
  boundaries: readonly GradeBoundaryDraft[];
}): ComputedSubjectResult {
  const totalFull = roundDecimal(params.theoryFullMarks + params.practicalFullMarks, 2);
  const totalPass = roundDecimal(params.theoryPassMarks + params.practicalPassMarks, 2);

  if (params.isAbsent) {
    return {
      scheduleId: params.scheduleId,
      subjectId: params.subjectId,
      subjectName: params.subjectName,
      subjectCode: params.subjectCode,
      theoryFullMarks: params.theoryFullMarks,
      theoryPassMarks: params.theoryPassMarks,
      theoryObtained: null,
      practicalFullMarks: params.practicalFullMarks,
      practicalPassMarks: params.practicalPassMarks,
      practicalObtained: null,
      totalFullMarks: totalFull,
      totalPassMarks: totalPass,
      totalObtained: 0,
      percentage: 0,
      creditHours: params.creditHours,
      gradeLabel: params.mode === 'gpa' || params.mode === 'cgpa' ? 'NG' : 'AB',
      gradePoint: params.mode === 'gpa' || params.mode === 'cgpa' ? 0 : null,
      status: 'absent',
      isAbsent: true,
    };
  }

  const th = params.theoryObtained ?? 0;
  const pr = params.practicalObtained ?? 0;
  const obtained = roundDecimal(th + pr, 2);
  const pct = totalFull > 0 ? roundDecimal((obtained / totalFull) * 100, 2) : 0;

  const theoryPassed = params.theoryFullMarks === 0 || th >= params.theoryPassMarks;
  const practicalPassed = params.practicalFullMarks === 0 || pr >= params.practicalPassMarks;
  const totalPassed = obtained >= totalPass && pct >= params.passPercentage;

  const passed = params.requireComponentPass
    ? theoryPassed && practicalPassed && pct >= 0
    : totalPassed;

  const boundary = resolveGradeBoundary(pct, params.boundaries);
  const isGpaMode = params.mode === 'gpa' || params.mode === 'cgpa';

  let gradeLabel = passed ? 'PASS' : 'FAIL';
  let gradePoint: number | null = null;

  if (params.mode === 'pass_fail') {
    gradeLabel = passed ? 'PASS' : 'FAIL';
  } else if (boundary) {
    gradeLabel = boundary.label;
    if (isGpaMode) {
      gradePoint = passed ? (boundary.grade_point ?? 0) : 0;
    }
  } else if (isGpaMode) {
    gradeLabel = passed ? 'P' : 'NG';
    gradePoint = 0;
  }

  const status: ResultStatus = passed ? 'pass' : 'fail';

  return {
    scheduleId: params.scheduleId,
    subjectId: params.subjectId,
    subjectName: params.subjectName,
    subjectCode: params.subjectCode,
    theoryFullMarks: params.theoryFullMarks,
    theoryPassMarks: params.theoryPassMarks,
    theoryObtained: params.theoryObtained,
    practicalFullMarks: params.practicalFullMarks,
    practicalPassMarks: params.practicalPassMarks,
    practicalObtained: params.practicalObtained,
    totalFullMarks: totalFull,
    totalPassMarks: totalPass,
    totalObtained: obtained,
    percentage: pct,
    creditHours: params.creditHours,
    gradeLabel,
    gradePoint,
    status,
    isAbsent: false,
  };
}

/**
 * Aggregates subject results into overall total marks, percentage, GPA, grade, and pass/fail status.
 */
export function computeStudentExamSummary(params: {
  subjects: readonly ComputedSubjectResult[];
  mode: GradingMode;
  useCreditWeightedGpa: boolean;
  boundaries: readonly GradeBoundaryDraft[];
}): {
  totalFullMarks: number;
  totalObtainedMarks: number;
  percentage: number;
  gpa: number | null;
  overallGrade: string;
  status: ResultStatus;
  passedSubjects: number;
  failedSubjects: number;
} {
  if (params.subjects.length === 0) {
    return {
      totalFullMarks: 0,
      totalObtainedMarks: 0,
      percentage: 0,
      gpa: null,
      overallGrade: '—',
      status: 'incomplete',
      passedSubjects: 0,
      failedSubjects: 0,
    };
  }

  let totalFull = 0;
  let totalObtained = 0;
  let passedCount = 0;
  let failedCount = 0;
  let absentCount = 0;
  let weightedGp = 0;
  let creditSum = 0;

  for (const subj of params.subjects) {
    totalFull += subj.totalFullMarks;
    totalObtained += subj.totalObtained;
    if (subj.status === 'pass') passedCount += 1;
    else if (subj.status === 'absent') {
      absentCount += 1;
      failedCount += 1;
    } else {
      failedCount += 1;
    }

    if (params.mode === 'gpa' || params.mode === 'cgpa') {
      const weight = params.useCreditWeightedGpa ? subj.creditHours : 1;
      weightedGp += (subj.gradePoint ?? 0) * weight;
      creditSum += weight;
    }
  }

  const pct = totalFull > 0 ? roundDecimal((totalObtained / totalFull) * 100, 2) : 0;
  const gpa =
    (params.mode === 'gpa' || params.mode === 'cgpa') && creditSum > 0
      ? roundDecimal(weightedGp / creditSum, 2)
      : null;

  let status: ResultStatus = 'pass';
  if (absentCount === params.subjects.length) {
    status = 'absent';
  } else if (failedCount > 0) {
    status = 'fail';
  }

  const band = resolveGradeBoundary(pct, params.boundaries);
  const overallGrade =
    params.mode === 'pass_fail'
      ? status === 'pass'
        ? 'PASS'
        : 'FAIL'
      : status === 'fail' && (params.mode === 'gpa' || params.mode === 'cgpa')
        ? 'NG'
        : band?.label ?? (status === 'pass' ? 'PASS' : 'FAIL');

  return {
    totalFullMarks: roundDecimal(totalFull, 2),
    totalObtainedMarks: roundDecimal(totalObtained, 2),
    percentage: pct,
    gpa,
    overallGrade,
    status,
    passedSubjects: passedCount,
    failedSubjects: failedCount,
  };
}

/**
 * Calculates cumulative GPA (CGPA) across multiple published examinations.
 */
export function computeCumulativeGpa(
  exams: readonly { gpa: number | null; totalCredits: number }[]
): number | null {
  let weighted = 0;
  let totalCredits = 0;
  for (const item of exams) {
    if (item.gpa !== null && Number.isFinite(item.gpa) && item.totalCredits > 0) {
      weighted += item.gpa * item.totalCredits;
      totalCredits += item.totalCredits;
    }
  }
  if (totalCredits === 0) return null;
  return roundDecimal(weighted / totalCredits, 2);
}

/**
 * Assigns tie-aware competition ranks (1, 1, 3...) to passing students when ranking is enabled.
 */
export function assignCompetitionRanks<
  T extends { id: string; percentage: number; gpa: number | null; status: ResultStatus }
>(rows: readonly T[], enableRanking: boolean): (T & { classRank: number | null })[] {
  if (!enableRanking) {
    return rows.map((row) => ({ ...row, classRank: null }));
  }

  const sortedPassing = [...rows]
    .filter((r) => r.status === 'pass')
    .sort((a, b) => b.percentage - a.percentage || (b.gpa ?? 0) - (a.gpa ?? 0));

  const rankById = new Map<string, number>();
  let currentRank = 0;
  let prevPct: number | null = null;
  let prevGpa: number | null = null;

  sortedPassing.forEach((row, index) => {
    const gpaVal = row.gpa ?? 0;
    if (prevPct === null || row.percentage !== prevPct || gpaVal !== prevGpa) {
      currentRank = index + 1;
      prevPct = row.percentage;
      prevGpa = gpaVal;
    }
    rankById.set(row.id, currentRank);
  });

  return rows.map((row) => ({
    ...row,
    classRank: row.status === 'pass' ? rankById.get(row.id) ?? null : null,
  }));
}

/**
 * Computes class/examination performance statistics and grade distribution buckets.
 */
export function summarizeExamPerformance(
  rows: readonly {
    percentage: number;
    gpa: number | null;
    overallGrade: string | null;
    status: ResultStatus;
  }[]
): ExamPerformanceSummary {
  if (rows.length === 0) {
    return {
      studentCount: 0,
      passCount: 0,
      failCount: 0,
      absentCount: 0,
      passRate: 0,
      averagePercentage: 0,
      highestPercentage: 0,
      lowestPercentage: 0,
      averageGpa: null,
      gradeDistribution: [],
    };
  }

  let passCount = 0;
  let failCount = 0;
  let absentCount = 0;
  let pctSum = 0;
  let highest = -Infinity;
  let lowest = Infinity;
  let gpaSum = 0;
  let gpaCount = 0;
  const distMap = new Map<string, number>();

  for (const row of rows) {
    if (row.status === 'pass') passCount += 1;
    else if (row.status === 'absent') absentCount += 1;
    else failCount += 1;

    pctSum += row.percentage;
    if (row.percentage > highest) highest = row.percentage;
    if (row.percentage < lowest) lowest = row.percentage;

    if (row.gpa !== null && Number.isFinite(row.gpa)) {
      gpaSum += row.gpa;
      gpaCount += 1;
    }

    const gradeKey = row.overallGrade || '—';
    distMap.set(gradeKey, (distMap.get(gradeKey) ?? 0) + 1);
  }

  return {
    studentCount: rows.length,
    passCount,
    failCount,
    absentCount,
    passRate: roundDecimal((passCount / rows.length) * 100, 1),
    averagePercentage: roundDecimal(pctSum / rows.length, 2),
    highestPercentage: roundDecimal(highest, 2),
    lowestPercentage: roundDecimal(lowest, 2),
    averageGpa: gpaCount > 0 ? roundDecimal(gpaSum / gpaCount, 2) : null,
    gradeDistribution: Array.from(distMap.entries()).map(([label, count]) => ({ label, count })),
  };
}

/**
 * Checks whether teachers are permitted to edit marks under the current examination lifecycle state.
 */
export function areMarksEditableForExam(status: ExamStatus): boolean {
  return status === 'draft' || status === 'scheduled' || status === 'marks_entry' || status === 'submitted';
}

/**
 * Enforces valid examination status transitions preventing duplicate publication or skipped approval.
 */
export function canTransitionExamStatus(
  from: ExamStatus,
  to: ExamStatus
): { allowed: boolean; reason?: string } {
  if (from === 'published' && to === 'published') {
    return { allowed: false, reason: 'duplicatePublication' };
  }
  if (from === 'published' && to !== 'archived') {
    return { allowed: false, reason: 'alreadyPublished' };
  }
  if (to === 'published' && from !== 'approved') {
    return { allowed: false, reason: 'requiresApproval' };
  }
  return { allowed: true };
}

/**
 * Escapes CSV cell values against spreadsheet formula injection attacks.
 */
export function escapeExamCsvCell(raw: string | number | null | undefined): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replaceAll('"', '""')}"`;
}

/**
 * Generates a safe filename base for PDF report cards and CSV result sheet exports.
 */
export function sanitizeExportFilename(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || 'report_card';
}

/**
 * Validates that grading boundaries have valid percentage ranges and no empty labels.
 */
export function validateGradeBoundaries(boundaries: readonly GradeBoundaryDraft[]): string | null {
  if (boundaries.length === 0) return 'emptyBoundaries';
  for (const band of boundaries) {
    if (!band.label.trim()) return 'emptyLabel';
    if (
      !Number.isFinite(band.min_percentage) ||
      !Number.isFinite(band.max_percentage) ||
      band.min_percentage < 0 ||
      band.max_percentage > 100 ||
      band.max_percentage < band.min_percentage
    ) {
      return 'invalidRange';
    }
  }
  return null;
}
