// Module imports and dependencies.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ClipboardCheck, Download, Plus } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SurfaceCard,
  TextAreaInput,
  TextInput,
} from '../../components';
import { PaginationBar } from '../../components/dashboard';
import { useLanguage } from '../../hooks/useLanguage';
import { getLmsTranslations } from '../../locales/lms';
import {
  createLmsAssignment,
  createSignedStorageDownloadUrl,
  fetchAssignmentSubmissionsPage,
  fetchCourseAssignments,
  fetchMyAssignmentSubmission,
  gradeAssignmentSubmission,
  submitStudentAssignment,
} from '../../services/lms';
import type {
  LmsAssignmentRecord,
  LmsCourseRecord,
  LmsSubmissionRecord,
} from '../../types';
import {
  formatFileSize,
  isSubmissionLate,
  validateAssignmentGrade,
} from '../../utils/lms';

/**
 * Module constant for submissions page size.
 */
const SUBMISSIONS_PAGE_SIZE = 15;

/**
 * Props contract for AssignmentsPanel.
 */
interface AssignmentsPanelProps {
  course: LmsCourseRecord;
  currentUserId: string | null;
  canManage: boolean;
  isConfigured: boolean;
}

/**
 * Handles teacher assignment authoring, paginated grading/feedback, and student submissions with private uploads.
 */
export function AssignmentsPanel({
  course,
  currentUserId,
  canManage,
  isConfigured,
}: AssignmentsPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const lmsT = getLmsTranslations(language);

  // Component state for assignments, selected id, my submission, submissions page, total submissions, and 2 more.
  const [assignments, setAssignments] = useState<LmsAssignmentRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mySubmission, setMySubmission] = useState<LmsSubmissionRecord | null>(null);
  const [submissionsPage, setSubmissionsPage] = useState<LmsSubmissionRecord[]>([]);
  const [totalSubmissions, setTotalSubmissions] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // Teacher assignment creation form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [maxMarks, setMaxMarks] = useState('100');
  const [allowResubmission, setAllowResubmission] = useState(false);
  const [referenceFile, setReferenceFile] = useState<File | null>(null);

  // Student submission form
  const [answerText, setAnswerText] = useState('');
  const [workFile, setWorkFile] = useState<File | null>(null);

  // Teacher grading drafts keyed by submission ID
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [draftFeedbacks, setDraftFeedbacks] = useState<Record<string, string>>({});

  // Component state for submitting, feedback.
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  // Memoized callback for load assignments.
  const loadAssignments = useCallback(async () => {
    if (!isConfigured) {
      setAssignments([]);
      return;
    }
    setLoading(true);
    try {
      const rows = await fetchCourseAssignments(course.id);
      setAssignments(rows);
      if (!selectedId && rows.length > 0) {
        setSelectedId(rows[0].id);
      }
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setLoading(false);
    }
  }, [course.id, isConfigured, selectedId, lmsT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  const selectedAssignment = assignments.find((a) => a.id === selectedId) ?? null;

  // Memoized callback for load submission state.
  const loadSubmissionState = useCallback(async () => {
    if (!selectedId || !isConfigured) {
      setMySubmission(null);
      setSubmissionsPage([]);
      setTotalSubmissions(0);
      return;
    }
    try {
      if (canManage) {
        const res = await fetchAssignmentSubmissionsPage({
          assignmentId: selectedId,
          page,
          pageSize: SUBMISSIONS_PAGE_SIZE,
        });
        setSubmissionsPage(res.items);
        setTotalSubmissions(res.totalCount);
        const scores: Record<string, string> = {};
        const notes: Record<string, string> = {};
        for (const row of res.items) {
          scores[row.id] = row.score !== null ? String(row.score) : '';
          notes[row.id] = row.feedback ?? '';
        }
        setDraftScores(scores);
        setDraftFeedbacks(notes);
      } else if (currentUserId) {
        const mine = await fetchMyAssignmentSubmission(selectedId, currentUserId);
        setMySubmission(mine);
        setAnswerText(mine?.answer_text ?? '');
      }
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    }
  }, [selectedId, isConfigured, canManage, currentUserId, page, lmsT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadSubmissionState();
  }, [loadSubmissionState]);

  // Handles create assignment event asynchronously.
  const handleCreateAssignment = async (event: FormEvent) => {
    event.preventDefault();
    if (!canManage || !isConfigured || title.trim().length < 2) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await createLmsAssignment({
        institution_id: course.institution_id,
        course_id: course.id,
        title,
        description: description || null,
        due_at: dueAt ? new Date(dueAt).toISOString() : null,
        max_marks: Math.max(1, Number.parseFloat(maxMarks) || 100),
        allow_resubmission: allowResubmission,
        reference_file: referenceFile,
        created_by: currentUserId,
      });
      setTitle('');
      setDescription('');
      setDueAt('');
      setMaxMarks('100');
      setReferenceFile(null);
      setAllowResubmission(false);
      setFeedback({ tone: 'success', message: lmsT.assignments.assignmentCreated });
      await loadAssignments();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'file_too_large') setFeedback({ tone: 'error', message: lmsT.lessons.invalidFileSize });
      else if (msg === 'file_blocked_type') setFeedback({ tone: 'error', message: lmsT.lessons.invalidFileBlocked });
      else if (msg === 'file_invalid_type') setFeedback({ tone: 'error', message: lmsT.lessons.invalidFileType });
      else setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles submit work event asynchronously.
  const handleSubmitWork = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedAssignment || !currentUserId || !isConfigured) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const nowIso = new Date().toISOString();
      await submitStudentAssignment({
        existing: mySubmission,
        institution_id: course.institution_id,
        course_id: course.id,
        assignment_id: selectedAssignment.id,
        student_user_id: currentUserId,
        answer_text: answerText,
        file: workFile,
        isLate: isSubmissionLate(selectedAssignment.due_at, nowIso),
      });
      setWorkFile(null);
      setFeedback({ tone: 'success', message: lmsT.assignments.submissionSaved });
      await loadSubmissionState();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'file_too_large') setFeedback({ tone: 'error', message: lmsT.lessons.invalidFileSize });
      else if (msg === 'file_blocked_type') setFeedback({ tone: 'error', message: lmsT.lessons.invalidFileBlocked });
      else if (msg === 'file_invalid_type') setFeedback({ tone: 'error', message: lmsT.lessons.invalidFileType });
      else setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles grade event asynchronously.
  const handleGrade = async (sub: LmsSubmissionRecord, targetStatus: 'graded' | 'returned') => {
    if (!selectedAssignment || !canManage || !isConfigured) return;
    const rawScore = draftScores[sub.id] ?? '';
    let scoreValue: number | null = null;
    if (targetStatus === 'graded' || rawScore.trim() !== '') {
      const check = validateAssignmentGrade(rawScore, selectedAssignment.max_marks);
      if (!check.valid) {
        setFeedback({
          tone: 'error',
          message:
            check.error === 'out_of_range'
              ? lmsT.assignments.scoreOutOfRange
              : lmsT.assignments.scoreInvalid,
        });
        return;
      }
      scoreValue = check.score ?? null;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await gradeAssignmentSubmission({
        submissionId: sub.id,
        score: scoreValue,
        feedback: draftFeedbacks[sub.id] ?? '',
        status: targetStatus,
        gradedBy: currentUserId,
      });
      setFeedback({ tone: 'success', message: lmsT.assignments.gradeSaved });
      await loadSubmissionState();
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : lmsT.common.errorGeneric,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles signed download event asynchronously.
  const handleSignedDownload = async (
    bucket: 'lms-materials' | 'lms-submissions',
    path: string,
    fileName: string
  ) => {
    try {
      const url = await createSignedStorageDownloadUrl(bucket, path);
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      setFeedback({ tone: 'error', message: lmsT.lessons.downloadUnavailable });
    }
  };

  const canStudentResubmit =
    !mySubmission ||
    mySubmission.status === 'draft' ||
    mySubmission.status === 'returned' ||
    Boolean(selectedAssignment?.allow_resubmission && mySubmission.status !== 'graded');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--color-text)]">{lmsT.assignments.title}</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{lmsT.assignments.subtitle}</p>
      </div>

      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {canManage && isConfigured ? (
        <SurfaceCard>
          <form onSubmit={handleCreateAssignment} className="space-y-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
              <Plus className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span>{lmsT.assignments.createTitle}</span>
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <TextInput
                id="lms-asg-title"
                label={lmsT.assignments.assignmentTitleLabel}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <TextInput
                id="lms-asg-due"
                label={lmsT.assignments.dueDateLabel}
                type="datetime-local"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
              />
              <TextInput
                id="lms-asg-marks"
                label={lmsT.assignments.maxMarksLabel}
                type="number"
                min={1}
                max={1000}
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
              />
            </div>
            <TextAreaInput
              id="lms-asg-desc"
              label={lmsT.assignments.descriptionLabel}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="lms-asg-ref"
                className="block text-sm font-medium text-[var(--color-text)]"
              >
                {lmsT.assignments.referenceFileLabel}
              </label>
              <input
                id="lms-asg-ref"
                type="file"
                onChange={(e) => setReferenceFile(e.target.files?.[0] ?? null)}
                className="block w-full min-h-[44px] text-xs text-[var(--color-text)] file:mr-3 file:min-h-[44px] file:rounded-[var(--radius-sm)] file:border file:border-[var(--color-border-strong)] file:bg-[var(--color-surface-muted)] file:px-3 file:text-xs file:font-semibold file:text-[var(--color-text)] cursor-pointer"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex min-h-[44px] items-center gap-2 text-xs text-[var(--color-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowResubmission}
                  onChange={(e) => setAllowResubmission(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                <span>{lmsT.assignments.allowResubmissionLabel}</span>
              </label>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? lmsT.common.saving : lmsT.assignments.createButton}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-4 space-y-2">
          {loading ? (
            <p className="text-sm text-[var(--color-text-muted)]">{lmsT.common.loading}</p>
          ) : assignments.length === 0 ? (
            <SurfaceCard>
              <p className="text-sm text-[var(--color-text-muted)]">{lmsT.assignments.noAssignments}</p>
            </SurfaceCard>
          ) : (
            assignments.map((asg) => {
              const isSelected = asg.id === selectedId;
              return (
                <button
                  key={asg.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(asg.id);
                    setPage(1);
                  }}
                  className={[
                    'flex w-full flex-col gap-1 rounded-[var(--radius-md)] border p-4 text-left transition-colors cursor-pointer',
                    isSelected
                      ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]',
                  ].join(' ')}
                >
                  <span className="text-sm font-bold">{asg.title}</span>
                  <span className="text-xs opacity-85">
                    {lmsT.assignments.marksLabel}: {asg.max_marks} ·{' '}
                    {asg.due_at ? new Date(asg.due_at).toLocaleDateString() : lmsT.assignments.noDeadline}
                  </span>
                </button>
              );
            })
          )}
        </aside>

        <section className="lg:col-span-8 space-y-4">
          {!selectedAssignment ? (
            <SurfaceCard>
              <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
                {lmsT.assignments.noAssignments}
              </p>
            </SurfaceCard>
          ) : (
            <>
              <SurfaceCard className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-[var(--color-text)]">
                      {selectedAssignment.title}
                    </h3>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {lmsT.assignments.marksLabel}: {selectedAssignment.max_marks} ·{' '}
                      {lmsT.assignments.dueLabel}:{' '}
                      {selectedAssignment.due_at
                        ? new Date(selectedAssignment.due_at).toLocaleString()
                        : lmsT.assignments.noDeadline}
                      {selectedAssignment.allow_resubmission
                        ? ` · ${lmsT.assignments.resubmissionAllowed}`
                        : ''}
                    </p>
                  </div>
                  {selectedAssignment.reference_storage_path ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void handleSignedDownload(
                          'lms-materials',
                          selectedAssignment.reference_storage_path!,
                          selectedAssignment.reference_file_name || 'reference'
                        )
                      }
                    >
                      <Download className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                      {lmsT.assignments.referenceAttachment}
                    </Button>
                  ) : null}
                </div>
                {selectedAssignment.description ? (
                  <p className="text-sm leading-relaxed text-[var(--color-text)] whitespace-pre-wrap">
                    {selectedAssignment.description}
                  </p>
                ) : null}
              </SurfaceCard>

              {canManage ? (
                <SurfaceCard className="space-y-4">
                  <h4 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
                    <ClipboardCheck className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <span>{lmsT.assignments.teacherReviewHeading}</span>
                  </h4>
                  {submissionsPage.length === 0 ? (
                    <p className="py-4 text-sm text-[var(--color-text-muted)]">
                      {lmsT.assignments.noSubmissions}
                    </p>
                  ) : (
                    <>
                      <div className="divide-y divide-[var(--color-border)]">
                        {submissionsPage.map((sub) => (
                          <div key={sub.id} className="py-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold text-[var(--color-text)]">
                                  {sub.student?.full_name || sub.student?.email || sub.student_user_id}
                                </p>
                                <p className="text-xs text-[var(--color-text-muted)]">
                                  {lmsT.assignments.submittedAtLabel}:{' '}
                                  {new Date(sub.submitted_at).toLocaleString()} ·{' '}
                                  {lmsT.assignments.attemptLabel} #{sub.attempt_number}
                                </p>
                              </div>
                              <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text)]">
                                {lmsT.submissionStatuses[sub.status]}
                              </span>
                            </div>

                            {sub.answer_text ? (
                              <p className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3 text-xs text-[var(--color-text)] whitespace-pre-wrap">
                                {sub.answer_text}
                              </p>
                            ) : null}

                            {sub.storage_path ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  void handleSignedDownload(
                                    'lms-submissions',
                                    sub.storage_path!,
                                    sub.file_name || 'submission'
                                  )
                                }
                              >
                                <Download className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                                {sub.file_name || lmsT.assignments.studentAttachment}
                                {sub.file_size_bytes ? ` (${formatFileSize(sub.file_size_bytes)})` : ''}
                              </Button>
                            ) : null}

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
                              <TextInput
                                id={`grade-score-${sub.id}`}
                                label={`${lmsT.assignments.gradeScoreLabel} (/${selectedAssignment.max_marks})`}
                                type="number"
                                step="0.5"
                                min={0}
                                max={selectedAssignment.max_marks}
                                value={draftScores[sub.id] ?? ''}
                                onChange={(e) =>
                                  setDraftScores((prev) => ({
                                    ...prev,
                                    [sub.id]: e.target.value,
                                  }))
                                }
                              />
                              <div className="sm:col-span-3">
                                <TextInput
                                  id={`grade-fb-${sub.id}`}
                                  label={lmsT.assignments.gradeFeedbackLabel}
                                  value={draftFeedbacks[sub.id] ?? ''}
                                  onChange={(e) =>
                                    setDraftFeedbacks((prev) => ({
                                      ...prev,
                                      [sub.id]: e.target.value,
                                    }))
                                  }
                                />
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                size="sm"
                                disabled={submitting}
                                onClick={() => void handleGrade(sub, 'graded')}
                              >
                                {lmsT.assignments.saveGradeButton}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={submitting}
                                onClick={() => void handleGrade(sub, 'returned')}
                              >
                                {lmsT.assignments.returnWorkButton}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <PaginationBar
                        totalCount={totalSubmissions}
                        page={page}
                        pageSize={SUBMISSIONS_PAGE_SIZE}
                        onPageChange={setPage}
                      />
                    </>
                  )}
                </SurfaceCard>
              ) : (
                <SurfaceCard className="space-y-4">
                  <h4 className="text-base font-bold text-[var(--color-text)]">
                    {mySubmission ? lmsT.assignments.yourSubmissionTitle : lmsT.assignments.submitHeading}
                  </h4>

                  {mySubmission ? (
                    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--color-text)]">
                          {lmsT.submissionStatuses[mySubmission.status]} · {lmsT.assignments.attemptLabel} #
                          {mySubmission.attempt_number}
                        </span>
                        {mySubmission.score !== null ? (
                          <span className="font-bold text-[var(--color-primary)] tabular-nums-strict">
                            {lmsT.assignments.scoreLabel}: {mySubmission.score} / {selectedAssignment.max_marks}
                          </span>
                        ) : null}
                      </div>
                      {mySubmission.feedback ? (
                        <div>
                          <p className="font-semibold text-[var(--color-text)]">
                            {lmsT.assignments.feedbackHeading}:
                          </p>
                          <p className="text-[var(--color-text-secondary)] whitespace-pre-wrap">
                            {mySubmission.feedback}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {canStudentResubmit && isConfigured ? (
                    <form onSubmit={handleSubmitWork} className="space-y-4">
                      <TextAreaInput
                        id="lms-stu-answer"
                        label={lmsT.assignments.answerTextLabel}
                        rows={4}
                        value={answerText}
                        onChange={(e) => setAnswerText(e.target.value)}
                      />
                      <div className="space-y-1.5">
                        <label
                          htmlFor="lms-stu-file"
                          className="block text-sm font-medium text-[var(--color-text)]"
                        >
                          {lmsT.assignments.uploadWorkLabel}
                        </label>
                        <input
                          id="lms-stu-file"
                          type="file"
                          onChange={(e) => setWorkFile(e.target.files?.[0] ?? null)}
                          className="block w-full min-h-[44px] text-xs text-[var(--color-text)] file:mr-3 file:min-h-[44px] file:rounded-[var(--radius-sm)] file:border file:border-[var(--color-border-strong)] file:bg-[var(--color-surface-muted)] file:px-3 file:text-xs file:font-semibold file:text-[var(--color-text)] cursor-pointer"
                        />
                        <p className="text-xs text-[var(--color-text-muted)]">
                          {lmsT.assignments.submissionFileLimitHint}
                        </p>
                      </div>
                      <Button type="submit" disabled={submitting}>
                        {submitting
                          ? lmsT.common.saving
                          : mySubmission
                            ? lmsT.assignments.resubmitButton
                            : lmsT.assignments.submitButton}
                      </Button>
                    </form>
                  ) : null}
                </SurfaceCard>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
