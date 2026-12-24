// Module imports and dependencies.
import { useCallback, useEffect, useState } from 'react';
import { Lock, Save, Send } from 'lucide-react';
import { AlertBanner, Button, SelectInput, SurfaceCard } from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getExamsTranslations } from '../../locales/exams';
import {
  fetchStudentEnrollmentsPage,
  type AcademicClassDetailRecord,
} from '../../services/academics';
import { fetchScheduleMarks, upsertScheduleMarks } from '../../services/exams';
import type {
  ExaminationRecord,
  ExamScheduleRecord,
  MarksStatus,
  StudentEnrollmentRecord,
  SubjectRecord,
} from '../../types';
import { areMarksEditableForExam, validateMarkEntry } from '../../utils/exams';

/**
 * Interface defining MarksRowDraft.
 */
interface MarksRowDraft {
  studentUserId: string;
  studentName: string;
  theoryMarks: string;
  practicalMarks: string;
  isAbsent: boolean;
  remarks: string;
  status: MarksStatus;
}

/**
 * Props contract for MarksEntryPanel.
 */
interface MarksEntryPanelProps {
  institutionId: string | null;
  canEnter: boolean;
  isConfigured: boolean;
  selectedExam: ExaminationRecord | null;
  schedules: readonly ExamScheduleRecord[];
  classes: readonly AcademicClassDetailRecord[];
  subjects: readonly SubjectRecord[];
  onRefresh: () => Promise<void>;
}

/**
 * Keyboard-friendly marks entry grid for teachers handling large classes with draft/submit workflow.
 */
export function MarksEntryPanel({
  institutionId,
  canEnter,
  isConfigured,
  selectedExam,
  schedules,
  classes,
  subjects,
  onRefresh,
}: MarksEntryPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const examsT = getExamsTranslations(language);

  // Component state for selected schedule id, rows, loading, saving, feedback.
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [rows, setRows] = useState<MarksRowDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const classById = new Map(classes.map((c) => [c.id, c.name]));
  const subjectById = new Map(subjects.map((s) => [s.id, `${s.code} — ${s.name}`]));

  const activeSchedule = schedules.find((s) => s.id === selectedScheduleId) ?? schedules[0] ?? null;

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (schedules.length > 0 && !schedules.some((s) => s.id === selectedScheduleId)) {
      setSelectedScheduleId(schedules[0]!.id);
    }
  }, [schedules, selectedScheduleId]);

  // Memoized callback for load roster and marks.
  const loadRosterAndMarks = useCallback(async () => {
    if (!isConfigured || !institutionId || !activeSchedule) {
      setRows([]);
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      const [enrollPage, existingMarks] = await Promise.all([
        fetchStudentEnrollmentsPage({
          institutionId,
          classId: activeSchedule.class_id,
          sectionId: activeSchedule.section_id ?? undefined,
          status: 'active',
          page: 1,
          pageSize: 200,
        }),
        fetchScheduleMarks(activeSchedule.id),
      ]);

      const markMap = new Map(existingMarks.map((m) => [m.student_user_id, m]));
      const nextRows: MarksRowDraft[] = enrollPage.items.map((enr: StudentEnrollmentRecord) => {
        const mark = markMap.get(enr.student_user_id);
        return {
          studentUserId: enr.student_user_id,
          studentName:
            enr.student?.full_name || enr.student?.email || enr.student_id_number || enr.student_user_id,
          theoryMarks: mark?.theory_marks !== null && mark?.theory_marks !== undefined ? String(mark.theory_marks) : '',
          practicalMarks:
            mark?.practical_marks !== null && mark?.practical_marks !== undefined ? String(mark.practical_marks) : '',
          isAbsent: mark?.is_absent ?? false,
          remarks: mark?.remarks ?? '',
          status: mark?.status ?? 'draft',
        };
      });
      setRows(nextRows);
    } catch {
      setFeedback({ tone: 'error', message: examsT.common.errorGeneric });
    } finally {
      setLoading(false);
    }
  }, [isConfigured, institutionId, activeSchedule, examsT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadRosterAndMarks();
  }, [loadRosterAndMarks]);

  const isExamLocked = selectedExam ? !areMarksEditableForExam(selectedExam.status) : false;
  const editable = isConfigured && canEnter && !isExamLocked;

  // Updates row.
  const updateRow = (studentUserId: string, patch: Partial<MarksRowDraft>) => {
    setRows((prev) =>
      prev.map((row) => (row.studentUserId === studentUserId ? { ...row, ...patch } : row))
    );
  };

  // Handles save event asynchronously.
  const handleSave = async (targetStatus: MarksStatus) => {
    if (!editable || !institutionId || !selectedExam || !activeSchedule) return;

    const payload = [];
    for (const row of rows) {
      const th = row.theoryMarks.trim() === '' ? null : Number(row.theoryMarks);
      const pr = row.practicalMarks.trim() === '' ? null : Number(row.practicalMarks);
      const validation = validateMarkEntry({
        theoryMarks: th,
        practicalMarks: pr,
        isAbsent: row.isAbsent,
        schedule: activeSchedule,
      });
      if (!validation.valid) {
        setFeedback({ tone: 'error', message: `${row.studentName}: ${examsT.marks.invalidMarksError}` });
        return;
      }
      payload.push({
        institution_id: institutionId,
        examination_id: selectedExam.id,
        exam_schedule_id: activeSchedule.id,
        class_id: activeSchedule.class_id,
        subject_id: activeSchedule.subject_id,
        student_user_id: row.studentUserId,
        theory_marks: row.isAbsent ? null : th,
        practical_marks: row.isAbsent ? null : pr,
        is_absent: row.isAbsent,
        remarks: row.remarks.trim() || null,
        status: targetStatus,
      });
    }

    setSaving(true);
    setFeedback(null);
    try {
      await upsertScheduleMarks(payload);
      setFeedback({
        tone: 'success',
        message: targetStatus === 'submitted' ? examsT.marks.submittedSuccess : examsT.marks.draftSaved,
      });
      await loadRosterAndMarks();
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: examsT.common.errorGeneric });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SurfaceCard className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--color-text)]">{examsT.marks.title}</h2>
          <p className="text-xs text-[var(--color-text-secondary)]">{examsT.marks.subtitle}</p>
        </div>
        {schedules.length > 0 ? (
          <div className="w-full sm:w-80">
            <SelectInput
              id="p6-marks-schedule"
              label={examsT.marks.selectScheduleLabel}
              value={activeSchedule?.id ?? ''}
              onChange={(e) => setSelectedScheduleId(e.target.value)}
              options={schedules.map((s) => ({
                value: s.id,
                label: `${classById.get(s.class_id) ?? ''} · ${subjectById.get(s.subject_id) ?? ''} (${s.total_full_marks})`,
              }))}
            />
          </div>
        ) : null}
      </div>

      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {isExamLocked ? (
        <AlertBanner tone="warning">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            {examsT.marks.lockedNotice}
          </span>
        </AlertBanner>
      ) : isConfigured && !canEnter ? (
        <AlertBanner tone="info">{examsT.marks.readOnlyNotice}</AlertBanner>
      ) : null}

      {!selectedExam ? (
        <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
          {examsT.common.selectExamPrompt}
        </p>
      ) : !activeSchedule ? (
        <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
          {examsT.marks.noSchedulesHint}
        </p>
      ) : loading ? (
        <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">{examsT.common.loading}</p>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">{examsT.marks.noStudents}</p>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-[var(--color-text-muted)]">{examsT.marks.keyboardHint}</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-xs uppercase text-[var(--color-text-muted)]">
                  <th className="py-2.5 pr-3 font-semibold">{examsT.marks.studentHeader}</th>
                  {activeSchedule.theory_full_marks > 0 ? (
                    <th className="py-2.5 pr-3 font-semibold">
                      {examsT.marks.theoryHeader} ({activeSchedule.theory_full_marks})
                    </th>
                  ) : null}
                  {activeSchedule.practical_full_marks > 0 ? (
                    <th className="py-2.5 pr-3 font-semibold">
                      {examsT.marks.practicalHeader} ({activeSchedule.practical_full_marks})
                    </th>
                  ) : null}
                  <th className="py-2.5 pr-3 font-semibold">{examsT.marks.totalHeader}</th>
                  <th className="py-2.5 pr-3 font-semibold">{examsT.marks.absentHeader}</th>
                  <th className="py-2.5 pr-3 font-semibold">{examsT.marks.statusHeader}</th>
                  <th className="py-2.5 font-semibold">{examsT.marks.remarksHeader}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {rows.map((row) => {
                  const th = row.theoryMarks === '' ? 0 : Number(row.theoryMarks);
                  const pr = row.practicalMarks === '' ? 0 : Number(row.practicalMarks);
                  const total = row.isAbsent
                    ? 'AB'
                    : Number.isFinite(th + pr)
                      ? String(th + pr)
                      : '—';
                  const rowInvalid =
                    !validateMarkEntry({
                      theoryMarks: row.theoryMarks === '' ? null : Number(row.theoryMarks),
                      practicalMarks: row.practicalMarks === '' ? null : Number(row.practicalMarks),
                      isAbsent: row.isAbsent,
                      schedule: activeSchedule,
                    }).valid;

                  return (
                    <tr key={row.studentUserId}>
                      <td className="py-2.5 pr-3 font-medium text-[var(--color-text)]">
                        {row.studentName}
                      </td>
                      {activeSchedule.theory_full_marks > 0 ? (
                        <td className="py-2.5 pr-3">
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            max={activeSchedule.theory_full_marks}
                            disabled={!editable || row.isAbsent}
                            aria-label={`${row.studentName} ${examsT.marks.theoryHeader}`}
                            value={row.isAbsent ? '' : row.theoryMarks}
                            onChange={(e) =>
                              updateRow(row.studentUserId, { theoryMarks: e.target.value })
                            }
                            className={[
                              'min-h-[44px] w-24 rounded-[var(--radius-md)] border bg-[var(--color-surface)] px-3 text-sm tabular-nums-strict text-[var(--color-text)] disabled:opacity-50',
                              rowInvalid ? 'border-[var(--color-error)]' : 'border-[var(--color-border-strong)]',
                            ].join(' ')}
                          />
                        </td>
                      ) : null}
                      {activeSchedule.practical_full_marks > 0 ? (
                        <td className="py-2.5 pr-3">
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            max={activeSchedule.practical_full_marks}
                            disabled={!editable || row.isAbsent}
                            aria-label={`${row.studentName} ${examsT.marks.practicalHeader}`}
                            value={row.isAbsent ? '' : row.practicalMarks}
                            onChange={(e) =>
                              updateRow(row.studentUserId, { practicalMarks: e.target.value })
                            }
                            className={[
                              'min-h-[44px] w-24 rounded-[var(--radius-md)] border bg-[var(--color-surface)] px-3 text-sm tabular-nums-strict text-[var(--color-text)] disabled:opacity-50',
                              rowInvalid ? 'border-[var(--color-error)]' : 'border-[var(--color-border-strong)]',
                            ].join(' ')}
                          />
                        </td>
                      ) : null}
                      <td className="py-2.5 pr-3 font-semibold tabular-nums-strict text-[var(--color-text)]">
                        {total}
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="checkbox"
                          disabled={!editable}
                          aria-label={`${row.studentName} ${examsT.marks.absentHeader}`}
                          checked={row.isAbsent}
                          onChange={(e) =>
                            updateRow(row.studentUserId, {
                              isAbsent: e.target.checked,
                              ...(e.target.checked ? { theoryMarks: '', practicalMarks: '' } : {}),
                            })
                          }
                          className="h-5 w-5 accent-[var(--color-primary)] cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text)]">
                          {examsT.marksStatuses[row.status]}
                        </span>
                      </td>
                      <td className="py-2.5">
                        <input
                          type="text"
                          disabled={!editable}
                          aria-label={`${row.studentName} ${examsT.marks.remarksHeader}`}
                          value={row.remarks}
                          onChange={(e) => updateRow(row.studentUserId, { remarks: e.target.value })}
                          className="min-h-[44px] w-44 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text)] disabled:opacity-50"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {editable ? (
            <div className="flex flex-wrap justify-end gap-3 border-t border-[var(--color-border)] pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => void handleSave('draft')}
              >
                <Save className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {saving ? examsT.common.saving : examsT.marks.saveDraftButton}
              </Button>
              <Button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('submitted')}
              >
                <Send className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {saving ? examsT.common.saving : examsT.marks.submitMarksButton}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </SurfaceCard>
  );
}
