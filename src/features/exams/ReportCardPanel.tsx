// Module imports and dependencies.
import { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { Button, SelectInput, SurfaceCard } from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getExamsTranslations } from '../../locales/exams';
import type { AcademicClassDetailRecord } from '../../services/academics';
import { fetchExamResultsPage, fetchStudentExamMarks } from '../../services/exams';
import type {
  ExaminationRecord,
  ExamResultRecord,
  ExamScheduleRecord,
  GradeBoundaryRecord,
  GradingConfigRecord,
  InstitutionRecord,
  StudentExamMarkRecord,
  SubjectRecord,
} from '../../types';
import {
  evaluateSubjectResult,
  GRADING_TEMPLATE_PRESETS,
  sanitizeExportFilename,
} from '../../utils/exams';
import { formatDualDate } from '../../utils/nepalDate';

/**
 * Props contract for ReportCardPanel.
 */
interface ReportCardPanelProps {
  isConfigured: boolean;
  institution: InstitutionRecord | null;
  selectedExam: ExaminationRecord | null;
  schedules: readonly ExamScheduleRecord[];
  classes: readonly AcademicClassDetailRecord[];
  subjects: readonly SubjectRecord[];
  gradingConfigs: readonly GradingConfigRecord[];
  gradeBoundaries: readonly GradeBoundaryRecord[];
}

/**
 * Displays printable A4 report cards supporting crisp English and Nepali Unicode PDF output.
 */
export function ReportCardPanel({
  isConfigured,
  institution,
  selectedExam,
  schedules,
  classes,
  subjects,
  gradingConfigs,
  gradeBoundaries,
}: ReportCardPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const examsT = getExamsTranslations(language);

  // Component state for results, selected result id, student marks.
  const [results, setResults] = useState<ExamResultRecord[]>([]);
  const [selectedResultId, setSelectedResultId] = useState('');
  const [studentMarks, setStudentMarks] = useState<StudentExamMarkRecord[]>([]);

  const classById = new Map(classes.map((c) => [c.id, c.name]));
  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!isConfigured || !selectedExam) {
      setResults([]);
      setSelectedResultId('');
      return;
    }
    let active = true;
    fetchExamResultsPage({ examinationId: selectedExam.id, page: 1, pageSize: 100 })
      .then((res) => {
        if (!active) return;
        setResults(res.items);
        if (res.items.length > 0) setSelectedResultId(res.items[0]!.id);
      })
      .catch(() => {
        if (active) setResults([]);
      });
    return () => {
      active = false;
    };
  }, [isConfigured, selectedExam]);

  const activeResult = results.find((r) => r.id === selectedResultId) ?? results[0] ?? null;

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!isConfigured || !selectedExam || !activeResult) {
      setStudentMarks([]);
      return;
    }
    let active = true;
    fetchStudentExamMarks(selectedExam.id, activeResult.student_user_id)
      .then((rows) => {
        if (active) setStudentMarks(rows);
      })
      .catch(() => {
        if (active) setStudentMarks([]);
      });
    return () => {
      active = false;
    };
  }, [isConfigured, selectedExam, activeResult]);

  // Memoize active config across renders.
  const activeConfig = useMemo(() => {
    if (!selectedExam) return null;
    return (
      gradingConfigs.find((g) => g.id === selectedExam.grading_config_id) ??
      gradingConfigs.find((g) => g.is_default) ??
      null
    );
  }, [selectedExam, gradingConfigs]);

  // Memoize active boundaries across renders.
  const activeBoundaries = useMemo(() => {
    if (activeConfig) {
      return gradeBoundaries
        .filter((b) => b.grading_config_id === activeConfig.id)
        .map((b) => ({
          label: b.label,
          min_percentage: b.min_percentage,
          max_percentage: b.max_percentage,
          grade_point: b.grade_point,
          is_passing: b.is_passing,
          description: b.description ?? '',
        }));
    }
    return GRADING_TEMPLATE_PRESETS[0]!.boundaries;
  }, [activeConfig, gradeBoundaries]);

  // Memoize subject rows across renders.
  const subjectRows = useMemo(() => {
    if (!activeResult) return [];
    const markBySchedule = new Map(studentMarks.map((m) => [m.exam_schedule_id, m]));
    return schedules
      .filter((s) => s.class_id === activeResult.class_id)
      .map((s) => {
        const mark = markBySchedule.get(s.id);
        const subj = subjectById.get(s.subject_id);
        return evaluateSubjectResult({
          scheduleId: s.id,
          subjectId: s.subject_id,
          subjectName: subj?.name ?? '—',
          subjectCode: subj?.code ?? '',
          theoryFullMarks: s.theory_full_marks,
          theoryPassMarks: s.theory_pass_marks,
          practicalFullMarks: s.practical_full_marks,
          practicalPassMarks: s.practical_pass_marks,
          creditHours: s.credit_hours,
          theoryObtained: mark?.theory_marks ?? null,
          practicalObtained: mark?.practical_marks ?? null,
          isAbsent: mark?.is_absent ?? false,
          mode: activeConfig?.mode ?? 'gpa',
          passPercentage: activeConfig?.pass_percentage ?? 35,
          requireComponentPass: activeConfig?.require_component_pass ?? true,
          boundaries: activeBoundaries,
        });
      });
  }, [activeResult, schedules, studentMarks, subjectById, activeConfig, activeBoundaries]);

  // Handles print pdf event.
  const handlePrintPdf = () => {
    if (!activeResult || !selectedExam) return;
    const prevTitle = document.title;
    const studentName = activeResult.student?.full_name || activeResult.student_user_id;
    document.title = sanitizeExportFilename(`${studentName}_${selectedExam.name}_Report_Card`);
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-lg font-bold text-[var(--color-text)]">{examsT.reportCards.title}</h2>
          <p className="text-xs text-[var(--color-text-secondary)]">{examsT.reportCards.subtitle}</p>
        </div>
        {results.length > 0 ? (
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-64">
              <SelectInput
                id="p6-rc-student"
                label={examsT.reportCards.selectStudentLabel}
                value={activeResult?.id ?? ''}
                onChange={(e) => setSelectedResultId(e.target.value)}
                options={results.map((r) => ({
                  value: r.id,
                  label: r.student?.full_name || r.student?.email || r.student_user_id,
                }))}
              />
            </div>
            <Button type="button" onClick={handlePrintPdf}>
              <Printer className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {examsT.common.downloadPdf}
            </Button>
          </div>
        ) : null}
      </div>

      {!selectedExam ? (
        <SurfaceCard>
          <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
            {examsT.common.selectExamPrompt}
          </p>
        </SurfaceCard>
      ) : !activeResult ? (
        <SurfaceCard>
          <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
            {examsT.reportCards.noPublishedResults}
          </p>
        </SurfaceCard>
      ) : (
        <article className="report-card-printable rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-6 sm:p-8 space-y-6">
          <header className="border-b-2 border-[var(--color-border-strong)] pb-4 text-center space-y-1">
            <h3 className="font-display text-xl font-bold text-[var(--color-text)]">
              {institution?.name ?? 'Siksha Nepal'}
            </h3>
            {institution?.district || institution?.province ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                {[institution.district, institution.province].filter(Boolean).join(', ')}
              </p>
            ) : null}
            <p className="pt-1 text-sm font-semibold uppercase tracking-wide text-[var(--color-primary)]">
              {examsT.reportCards.officialHeading}
            </p>
            <p className="text-sm font-medium text-[var(--color-text)]">{selectedExam.name}</p>
          </header>

          <section className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">
                {examsT.reportCards.studentInfoHeading}
              </p>
              <p className="font-bold text-[var(--color-text)]">
                {activeResult.student?.full_name || activeResult.student?.email || activeResult.student_user_id}
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {examsT.exams.assignClassLabel}: {classById.get(activeResult.class_id) ?? '—'}
              </p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">
                {examsT.reportCards.examInfoHeading}
              </p>
              <p className="font-semibold text-[var(--color-text)]">
                {selectedExam.custom_type_label || examsT.examTypes[selectedExam.exam_type]}
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {examsT.reportCards.summaryPublishedDate}:{' '}
                {activeResult.published_at
                  ? formatDualDate(activeResult.published_at.slice(0, 10), language)
                  : examsT.results.draftLabel}
              </p>
            </div>
          </section>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse border border-[var(--color-border-strong)] text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-[var(--color-surface-muted)]">
                  <th className="border border-[var(--color-border)] p-2 font-semibold">{examsT.reportCards.subjectCol}</th>
                  <th className="border border-[var(--color-border)] p-2 text-right font-semibold">{examsT.reportCards.fullMarksCol}</th>
                  <th className="border border-[var(--color-border)] p-2 text-right font-semibold">{examsT.reportCards.passMarksCol}</th>
                  <th className="border border-[var(--color-border)] p-2 text-right font-semibold">{examsT.reportCards.theoryCol}</th>
                  <th className="border border-[var(--color-border)] p-2 text-right font-semibold">{examsT.reportCards.practicalCol}</th>
                  <th className="border border-[var(--color-border)] p-2 text-right font-semibold">{examsT.reportCards.obtainedCol}</th>
                  <th className="border border-[var(--color-border)] p-2 text-center font-semibold">{examsT.reportCards.gradeCol}</th>
                  <th className="border border-[var(--color-border)] p-2 text-center font-semibold">{examsT.reportCards.gradePointCol}</th>
                  <th className="border border-[var(--color-border)] p-2 text-center font-semibold">{examsT.reportCards.statusCol}</th>
                </tr>
              </thead>
              <tbody>
                {subjectRows.map((row) => (
                  <tr key={row.scheduleId}>
                    <td className="border border-[var(--color-border)] p-2 font-medium text-[var(--color-text)]">
                      {row.subjectName}
                    </td>
                    <td className="border border-[var(--color-border)] p-2 text-right tabular-nums-strict">
                      {row.totalFullMarks}
                    </td>
                    <td className="border border-[var(--color-border)] p-2 text-right tabular-nums-strict">
                      {row.totalPassMarks}
                    </td>
                    <td className="border border-[var(--color-border)] p-2 text-right tabular-nums-strict">
                      {row.isAbsent ? 'AB' : row.theoryObtained ?? '—'}
                    </td>
                    <td className="border border-[var(--color-border)] p-2 text-right tabular-nums-strict">
                      {row.practicalFullMarks === 0 ? '—' : row.isAbsent ? 'AB' : row.practicalObtained ?? '—'}
                    </td>
                    <td className="border border-[var(--color-border)] p-2 text-right font-semibold tabular-nums-strict">
                      {row.isAbsent ? 'AB' : row.totalObtained}
                    </td>
                    <td className="border border-[var(--color-border)] p-2 text-center font-semibold">
                      {row.gradeLabel}
                    </td>
                    <td className="border border-[var(--color-border)] p-2 text-center tabular-nums-strict">
                      {row.gradePoint !== null ? row.gradePoint.toFixed(1) : '—'}
                    </td>
                    <td className="border border-[var(--color-border)] p-2 text-center">
                      {examsT.resultStatuses[row.status]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="grid grid-cols-2 gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">{examsT.reportCards.summaryTotal}</p>
              <p className="font-bold tabular-nums-strict text-[var(--color-text)]">
                {activeResult.total_obtained_marks} / {activeResult.total_full_marks}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">{examsT.reportCards.summaryPercentage}</p>
              <p className="font-bold tabular-nums-strict text-[var(--color-text)]">
                {activeResult.percentage}%
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">{examsT.reportCards.summaryGpa}</p>
              <p className="font-bold tabular-nums-strict text-[var(--color-text)]">
                {activeResult.gpa !== null ? activeResult.gpa.toFixed(2) : examsT.reportCards.notAvailable}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">{examsT.reportCards.summaryGrade}</p>
              <p className="font-bold text-[var(--color-primary)]">
                {activeResult.overall_grade ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">{examsT.reportCards.summaryRank}</p>
              <p className="font-bold tabular-nums-strict text-[var(--color-text)]">
                {selectedExam.enable_ranking && activeResult.class_rank !== null
                  ? `#${activeResult.class_rank}`
                  : examsT.reportCards.notAvailable}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">{examsT.reportCards.summaryAttendance}</p>
              <p className="font-bold tabular-nums-strict text-[var(--color-text)]">
                {activeResult.attendance_total
                  ? `${activeResult.attendance_present ?? 0} / ${activeResult.attendance_total}`
                  : examsT.reportCards.notAvailable}
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                {examsT.reportCards.teacherRemarksTitle}
              </p>
              <p className="mt-1 text-[var(--color-text)]">
                {activeResult.teacher_remarks || '—'}
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                {examsT.reportCards.principalRemarksTitle}
              </p>
              <p className="mt-1 text-[var(--color-text)]">
                {activeResult.principal_remarks || '—'}
              </p>
            </div>
          </section>

          <footer className="grid grid-cols-1 gap-8 pt-8 text-center text-xs text-[var(--color-text-secondary)] sm:grid-cols-3">
            <div className="border-t border-[var(--color-border-strong)] pt-2">
              {examsT.reportCards.classTeacherSign}
            </div>
            <div className="border-t border-[var(--color-border-strong)] pt-2">
              {examsT.reportCards.examControllerSign}
            </div>
            <div className="border-t border-[var(--color-border-strong)] pt-2">
              {examsT.reportCards.principalSign}
            </div>
          </footer>

          <p className="text-center text-xs text-[var(--color-text-muted)] print:hidden">
            {examsT.reportCards.printPdfHint}
          </p>
        </article>
      )}
    </div>
  );
}
