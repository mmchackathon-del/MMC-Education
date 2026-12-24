// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { Calendar, Megaphone, Plus } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextAreaInput,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getExamsTranslations } from '../../locales/exams';
import type { AcademicClassDetailRecord } from '../../services/academics';
import {
  createExamination,
  createExamSchedule,
  publishExamNotice,
} from '../../services/exams';
import type {
  AcademicSessionRecord,
  ClassSectionRecord,
  ExaminationRecord,
  ExamScheduleRecord,
  ExamType,
  GradingConfigRecord,
  SubjectRecord,
} from '../../types';
import { validateExamInput, validateScheduleInput } from '../../utils/exams';
import { formatDualDate } from '../../utils/nepalDate';

/**
 * Module constant for exam types.
 */
const EXAM_TYPES: readonly ExamType[] = [
  'class_test',
  'unit_test',
  'first_term',
  'second_term',
  'terminal',
  'pre_board',
  'final',
  'practical',
  'custom',
];

/**
 * Props contract for ExamsSchedulePanel.
 */
interface ExamsSchedulePanelProps {
  institutionId: string | null;
  currentUserId: string | null;
  canManage: boolean;
  isConfigured: boolean;
  exams: readonly ExaminationRecord[];
  selectedExam: ExaminationRecord | null;
  schedules: readonly ExamScheduleRecord[];
  sessions: readonly AcademicSessionRecord[];
  gradingConfigs: readonly GradingConfigRecord[];
  classes: readonly AcademicClassDetailRecord[];
  sections: readonly ClassSectionRecord[];
  subjects: readonly SubjectRecord[];
  onSelectExam: (examId: string) => void;
  onRefresh: () => Promise<void>;
}

/**
 * Manages examination creation, class/subject schedules, marks splits, and examination notices.
 */
export function ExamsSchedulePanel({
  institutionId,
  currentUserId,
  canManage,
  isConfigured,
  exams,
  selectedExam,
  schedules,
  sessions,
  gradingConfigs,
  classes,
  sections,
  subjects,
  onSelectExam,
  onRefresh,
}: ExamsSchedulePanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const examsT = getExamsTranslations(language);

  // Component state for name, exam type, custom type, session id, grading config id, and 4 more.
  const [name, setName] = useState('');
  const [examType, setExamType] = useState<ExamType>('first_term');
  const [customType, setCustomType] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [gradingConfigId, setGradingConfigId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [description, setDescription] = useState('');
  const [enableRanking, setEnableRanking] = useState(false);

  // Component state for sched class id, sched section id, sched subject id, exam date, start time, and 7 more.
  const [schedClassId, setSchedClassId] = useState('');
  const [schedSectionId, setSchedSectionId] = useState('');
  const [schedSubjectId, setSchedSubjectId] = useState('');
  const [examDate, setExamDate] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('13:00');
  const [roomLabel, setRoomLabel] = useState('');
  const [theoryFull, setTheoryFull] = useState('75');
  const [theoryPass, setTheoryPass] = useState('27');
  const [practicalFull, setPracticalFull] = useState('25');
  const [practicalPass, setPracticalPass] = useState('10');
  const [creditHours, setCreditHours] = useState('4');

  // Component state for notice title, notice body.
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');

  // Component state for errors, submitting, feedback.
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const classById = new Map(classes.map((c) => [c.id, c.name]));
  const sectionById = new Map(sections.map((s) => [s.id, s.name]));
  const subjectById = new Map(subjects.map((s) => [s.id, `${s.code} — ${s.name}`]));

  // Handles create exam event asynchronously.
  const handleCreateExam = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !canManage || !isConfigured) return;
    const errs = validateExamInput({
      name,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitting(true);
    setFeedback(null);
    try {
      const created = await createExamination({
        institution_id: institutionId,
        academic_session_id: sessionId || null,
        grading_config_id: gradingConfigId || null,
        name,
        exam_type: examType,
        custom_type_label: examType === 'custom' ? customType : null,
        description: description || null,
        start_date: startDate || null,
        end_date: endDate || null,
        enable_ranking: enableRanking,
        created_by: currentUserId,
      });
      setName('');
      setCustomType('');
      setDescription('');
      setStartDate('');
      setEndDate('');
      setFeedback({ tone: 'success', message: examsT.exams.examCreated });
      await onRefresh();
      onSelectExam(created.id);
    } catch {
      setFeedback({ tone: 'error', message: examsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles create schedule event asynchronously.
  const handleCreateSchedule = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !selectedExam || !canManage || !isConfigured) return;
    const thFull = Number(theoryFull);
    const thPass = Number(theoryPass);
    const prFull = Number(practicalFull);
    const prPass = Number(practicalPass);
    const credits = Number(creditHours);

    const errs = validateScheduleInput({
      theoryFullMarks: thFull,
      theoryPassMarks: thPass,
      practicalFullMarks: prFull,
      practicalPassMarks: prPass,
      creditHours: credits,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
    });
    if (Object.keys(errs).length > 0 || !schedClassId || !schedSubjectId) {
      setErrors({
        ...errs,
        ...(schedClassId ? {} : { schedClassId: 'required' }),
        ...(schedSubjectId ? {} : { schedSubjectId: 'required' }),
      });
      return;
    }

    setErrors({});
    setSubmitting(true);
    setFeedback(null);
    try {
      await createExamSchedule({
        institution_id: institutionId,
        examination_id: selectedExam.id,
        class_id: schedClassId,
        section_id: schedSectionId || null,
        subject_id: schedSubjectId,
        exam_date: examDate || null,
        start_time: startTime || null,
        end_time: endTime || null,
        room_label: roomLabel || null,
        theory_full_marks: thFull,
        theory_pass_marks: thPass,
        practical_full_marks: prFull,
        practical_pass_marks: prPass,
        credit_hours: credits,
      });
      setRoomLabel('');
      setFeedback({ tone: 'success', message: examsT.exams.scheduleCreated });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: examsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles publish notice event asynchronously.
  const handlePublishNotice = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedExam || !canManage || !isConfigured || !noticeTitle.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await publishExamNotice({
        examinationId: selectedExam.id,
        noticeTitle,
        noticeBody,
        currentStatus: selectedExam.status,
      });
      setFeedback({ tone: 'success', message: examsT.exams.noticePublished });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: examsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {canManage && isConfigured && institutionId ? (
        <SurfaceCard>
          <form onSubmit={handleCreateExam} className="space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
              <Plus className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span>{examsT.exams.createTitle}</span>
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <TextInput
                id="p6-exam-name"
                label={examsT.exams.nameLabel}
                placeholder={examsT.exams.namePlaceholder}
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name ? examsT.common.requiredField : undefined}
                required
              />
              <SelectInput
                id="p6-exam-type"
                label={examsT.exams.typeLabel}
                value={examType}
                onChange={(e) => setExamType(e.target.value as ExamType)}
                options={EXAM_TYPES.map((typeKey) => ({
                  value: typeKey,
                  label: examsT.examTypes[typeKey],
                }))}
              />
              {examType === 'custom' ? (
                <TextInput
                  id="p6-exam-custom-type"
                  label={examsT.exams.customTypeLabel}
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value)}
                />
              ) : null}
              <SelectInput
                id="p6-exam-session"
                label={examsT.exams.sessionLabel}
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                options={[
                  { value: '', label: examsT.common.unassigned },
                  ...sessions.map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
              <SelectInput
                id="p6-exam-grading"
                label={examsT.exams.gradingLabel}
                value={gradingConfigId}
                onChange={(e) => setGradingConfigId(e.target.value)}
                options={[
                  { value: '', label: examsT.common.unassigned },
                  ...gradingConfigs.map((g) => ({ value: g.id, label: g.name })),
                ]}
              />
              <TextInput
                id="p6-exam-start"
                label={examsT.exams.startDateLabel}
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <TextInput
                id="p6-exam-end"
                label={examsT.exams.endDateLabel}
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                error={errors.dates ? examsT.exams.dateOrderError : undefined}
              />
            </div>
            <TextAreaInput
              id="p6-exam-desc"
              label={examsT.exams.descriptionLabel}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex min-h-[44px] items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableRanking}
                  onChange={(e) => setEnableRanking(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                <span>{examsT.exams.enableRankingLabel}</span>
              </label>
              <Button type="submit" disabled={submitting}>
                {submitting ? examsT.common.saving : examsT.exams.createButton}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <SurfaceCard className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--color-text)]">{examsT.exams.listTitle}</h2>
        {exams.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Calendar className="mx-auto h-8 w-8 text-[var(--color-text-muted)]" aria-hidden="true" />
            <p className="text-sm font-medium text-[var(--color-text)]">{examsT.exams.noExams}</p>
            {!isConfigured ? (
              <p className="mx-auto max-w-md text-xs text-[var(--color-text-muted)]">
                {examsT.exams.noExamsPreviewHint}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {exams.map((exam) => {
              const isSelected = selectedExam?.id === exam.id;
              return (
                <article
                  key={exam.id}
                  className={[
                    'rounded-[var(--radius-lg)] border p-4 space-y-2 transition-colors',
                    isSelected
                      ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)]',
                  ].join(' ')}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[var(--color-primary)]">
                        {exam.custom_type_label || examsT.examTypes[exam.exam_type]}
                      </p>
                      <h3 className="text-base font-bold text-[var(--color-text)]">{exam.name}</h3>
                    </div>
                    <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-xs font-medium text-[var(--color-text)]">
                      {examsT.examStatuses[exam.status]}
                    </span>
                  </div>
                  {exam.start_date ? (
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {formatDualDate(exam.start_date, language)}
                      {exam.end_date ? ` → ${formatDualDate(exam.end_date, language)}` : ''}
                    </p>
                  ) : null}
                  <div className="pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={isSelected ? 'primary' : 'outline'}
                      onClick={() => onSelectExam(exam.id)}
                    >
                      {examsT.exams.selectExamLabel}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </SurfaceCard>

      {selectedExam ? (
        <>
          <SurfaceCard className="space-y-4">
            <h2 className="text-base font-bold text-[var(--color-text)]">
              {examsT.exams.scheduleTitle} — {selectedExam.name}
            </h2>

            {canManage && isConfigured && institutionId && selectedExam.status !== 'published' ? (
              <form
                onSubmit={handleCreateSchedule}
                className="space-y-4 border-b border-[var(--color-border)] pb-5"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <SelectInput
                    id="p6-sched-class"
                    label={examsT.exams.assignClassLabel}
                    value={schedClassId}
                    onChange={(e) => {
                      setSchedClassId(e.target.value);
                      setSchedSectionId('');
                    }}
                    error={errors.schedClassId ? examsT.common.requiredField : undefined}
                    options={[
                      { value: '', label: examsT.exams.assignClassLabel },
                      ...classes.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                  />
                  <SelectInput
                    id="p6-sched-section"
                    label={examsT.exams.sectionLabel}
                    value={schedSectionId}
                    onChange={(e) => setSchedSectionId(e.target.value)}
                    options={[
                      { value: '', label: examsT.common.all },
                      ...sections
                        .filter((s) => s.class_id === schedClassId)
                        .map((s) => ({ value: s.id, label: s.name })),
                    ]}
                  />
                  <SelectInput
                    id="p6-sched-subject"
                    label={examsT.exams.subjectLabel}
                    value={schedSubjectId}
                    onChange={(e) => setSchedSubjectId(e.target.value)}
                    error={errors.schedSubjectId ? examsT.common.requiredField : undefined}
                    options={[
                      { value: '', label: examsT.exams.subjectLabel },
                      ...subjects.map((s) => ({ value: s.id, label: `${s.code} — ${s.name}` })),
                    ]}
                  />
                  <TextInput
                    id="p6-sched-date"
                    label={examsT.exams.examDateLabel}
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                  />
                  <TextInput
                    id="p6-sched-start"
                    label={examsT.exams.startTimeLabel}
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                  <TextInput
                    id="p6-sched-end"
                    label={examsT.exams.endTimeLabel}
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    error={errors.time ? examsT.common.errorGeneric : undefined}
                  />
                  <TextInput
                    id="p6-sched-room"
                    label={examsT.exams.roomLabel}
                    value={roomLabel}
                    onChange={(e) => setRoomLabel(e.target.value)}
                  />
                  <TextInput
                    id="p6-sched-credits"
                    label={examsT.exams.creditHoursLabel}
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="20"
                    value={creditHours}
                    onChange={(e) => setCreditHours(e.target.value)}
                  />
                  <TextInput
                    id="p6-sched-th-full"
                    label={examsT.exams.theoryFullLabel}
                    type="number"
                    min="0"
                    max="500"
                    value={theoryFull}
                    onChange={(e) => setTheoryFull(e.target.value)}
                  />
                  <TextInput
                    id="p6-sched-th-pass"
                    label={examsT.exams.theoryPassLabel}
                    type="number"
                    min="0"
                    max="500"
                    value={theoryPass}
                    onChange={(e) => setTheoryPass(e.target.value)}
                  />
                  <TextInput
                    id="p6-sched-pr-full"
                    label={examsT.exams.practicalFullLabel}
                    type="number"
                    min="0"
                    max="500"
                    value={practicalFull}
                    onChange={(e) => setPracticalFull(e.target.value)}
                  />
                  <TextInput
                    id="p6-sched-pr-pass"
                    label={examsT.exams.practicalPassLabel}
                    type="number"
                    min="0"
                    max="500"
                    value={practicalPass}
                    onChange={(e) => setPracticalPass(e.target.value)}
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={submitting}>
                    {submitting ? examsT.common.saving : examsT.exams.addScheduleButton}
                  </Button>
                </div>
              </form>
            ) : null}

            {schedules.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">{examsT.exams.noSchedules}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-xs uppercase text-[var(--color-text-muted)]">
                      <th className="py-2.5 pr-3 font-semibold">{examsT.exams.assignClassLabel}</th>
                      <th className="py-2.5 pr-3 font-semibold">{examsT.exams.subjectLabel}</th>
                      <th className="py-2.5 pr-3 font-semibold">{examsT.exams.examDateLabel}</th>
                      <th className="py-2.5 pr-3 font-semibold">{examsT.exams.fullPassSummary}</th>
                      <th className="py-2.5 pr-3 font-semibold">{examsT.exams.creditHoursLabel}</th>
                      <th className="py-2.5 font-semibold">{examsT.exams.roomLabel}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {schedules.map((s) => (
                      <tr key={s.id}>
                        <td className="py-3 pr-3 font-medium text-[var(--color-text)]">
                          {classById.get(s.class_id) ?? '—'}
                          {s.section_id ? ` (${sectionById.get(s.section_id) ?? ''})` : ''}
                        </td>
                        <td className="py-3 pr-3 text-[var(--color-text)]">
                          {subjectById.get(s.subject_id) ?? '—'}
                        </td>
                        <td className="py-3 pr-3 text-[var(--color-text-secondary)] tabular-nums-strict">
                          {s.exam_date ? formatDualDate(s.exam_date, language) : '—'}
                          {s.start_time ? ` · ${s.start_time.slice(0, 5)}` : ''}
                        </td>
                        <td className="py-3 pr-3 text-[var(--color-text)] tabular-nums-strict">
                          {s.total_full_marks} / {s.total_pass_marks}
                        </td>
                        <td className="py-3 pr-3 text-[var(--color-text-secondary)] tabular-nums-strict">
                          {s.credit_hours}
                        </td>
                        <td className="py-3 text-[var(--color-text-secondary)]">
                          {s.room_label || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SurfaceCard>

          <SurfaceCard className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
              <Megaphone className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span>{examsT.exams.noticeTitle}</span>
            </h2>
            {selectedExam.notice_title ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 space-y-1">
                <p className="font-semibold text-sm text-[var(--color-text)]">
                  {selectedExam.notice_title}
                </p>
                {selectedExam.notice_body ? (
                  <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap">
                    {selectedExam.notice_body}
                  </p>
                ) : null}
              </div>
            ) : null}

            {canManage && isConfigured ? (
              <form onSubmit={handlePublishNotice} className="space-y-3">
                <TextInput
                  id="p6-notice-title"
                  label={examsT.exams.noticeTitleLabel}
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  required
                />
                <TextAreaInput
                  id="p6-notice-body"
                  label={examsT.exams.noticeBodyLabel}
                  rows={2}
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="outline" disabled={submitting}>
                    {examsT.exams.publishNoticeButton}
                  </Button>
                </div>
              </form>
            ) : null}
          </SurfaceCard>
        </>
      ) : null}
    </div>
  );
}
