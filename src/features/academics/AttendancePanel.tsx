// Module imports and dependencies.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextInput,
} from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { useLanguage } from '../../hooks/useLanguage';
import { getAcademicsTranslations } from '../../locales/academics';
import {
  fetchActiveClassRoster,
  fetchAttendanceRecords,
  saveAttendanceBatch,
  type AcademicClassDetailRecord,
} from '../../services/academics';
import type {
  AcademicSessionRecord,
  AttendanceRecord,
  AttendanceStatus,
  ClassSectionRecord,
  StudentEnrollmentRecord,
  SubjectRecord,
} from '../../types';
import { summarizeAttendance } from '../../utils/academics';
import {
  formatDualDate,
  getNepalWeekdays,
  getTodayIsoDate,
  toNepaliDigits,
} from '../../utils/nepalDate';

/**
 * Static status options configuration mapping.
 */
const STATUS_OPTIONS: readonly AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];

/**
 * Props contract for AttendancePanel.
 */
interface AttendancePanelProps {
  institutionId: string | null;
  currentUserId: string | null;
  canMark: boolean;
  isConfigured: boolean;
  sessions: readonly AcademicSessionRecord[];
  classes: readonly AcademicClassDetailRecord[];
  sections: readonly ClassSectionRecord[];
  subjects: readonly SubjectRecord[];
}

/**
 * Provides daily and subject-wise attendance marking, dual BS/AD dates, monthly calendar navigation, and history.
 */
export function AttendancePanel({
  institutionId,
  currentUserId,
  canMark,
  isConfigured,
  sessions,
  classes,
  sections,
  subjects,
}: AttendancePanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const academicsT = getAcademicsTranslations(language);

  // Component state for class id, section id, subject id, selected date, calendar month.
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [selectedDate, setSelectedDate] = useState(getTodayIsoDate());
  const [calendarMonth, setCalendarMonth] = useState(() => getTodayIsoDate().slice(0, 7));

  // Component state for roster, existing records, history records, draft statuses, draft remarks.
  const [roster, setRoster] = useState<StudentEnrollmentRecord[]>([]);
  const [existingRecords, setExistingRecords] = useState<AttendanceRecord[]>([]);
  const [historyRecords, setHistoryRecords] = useState<AttendanceRecord[]>([]);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [draftRemarks, setDraftRemarks] = useState<Record<string, string>>({});

  // Component state for loading, saving, feedback.
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  const today = getTodayIsoDate();
  const weekdays = getNepalWeekdays(language);
  const filteredSections = sections.filter((s) => s.class_id === classId);

  // Memoize month range across renders.
  const monthRange = useMemo(() => {
    const [yearStr, monthStr] = calendarMonth.split('-');
    const year = Number(yearStr) || new Date().getFullYear();
    const month = Number(monthStr) || new Date().getMonth() + 1;
    const first = new Date(Date.UTC(year, month - 1, 1));
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const startWeekday = first.getUTCDay();
    const fromDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const toDate = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
    const cells: (string | null)[] = [];
    for (let i = 0; i < startWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return { year, month, fromDate, toDate, cells };
  }, [calendarMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(monthRange.year, monthRange.month - 1 + delta, 1));
    setCalendarMonth(next.toISOString().slice(0, 7));
  };

  // Memoized callback for load attendance data.
  const loadAttendanceData = useCallback(async () => {
    if (!institutionId || !isConfigured) {
      setRoster([]);
      setExistingRecords([]);
      setHistoryRecords([]);
      return;
    }
    setLoading(true);
    try {
      const [monthRows, dayRows, classRoster] = await Promise.all([
        fetchAttendanceRecords({
          institutionId,
          classId: classId || undefined,
          sectionId: sectionId || undefined,
          subjectId: subjectId ? subjectId : undefined,
          fromDate: monthRange.fromDate,
          toDate: monthRange.toDate,
        }),
        classId
          ? fetchAttendanceRecords({
              institutionId,
              classId,
              sectionId: sectionId || undefined,
              subjectId: subjectId ? subjectId : null,
              date: selectedDate,
            })
          : Promise.resolve([]),
        classId && canMark
          ? fetchActiveClassRoster({
              institutionId,
              classId,
              sectionId: sectionId || null,
            })
          : Promise.resolve([]),
      ]);

      setHistoryRecords(monthRows);
      setExistingRecords(dayRows);
      setRoster(classRoster);

      const nextStatuses: Record<string, AttendanceStatus> = {};
      const nextRemarks: Record<string, string> = {};
      const byStudent = new Map(dayRows.map((row) => [row.student_user_id, row]));
      for (const student of classRoster) {
        const hit = byStudent.get(student.student_user_id);
        nextStatuses[student.student_user_id] = hit?.status ?? 'present';
        nextRemarks[student.student_user_id] = hit?.remarks ?? '';
      }
      setDraftStatuses(nextStatuses);
      setDraftRemarks(nextRemarks);
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setLoading(false);
    }
  }, [
    institutionId,
    isConfigured,
    classId,
    sectionId,
    subjectId,
    selectedDate,
    monthRange.fromDate,
    monthRange.toDate,
    canMark,
    academicsT.common.errorGeneric,
  ]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadAttendanceData();
  }, [loadAttendanceData]);

  // Memoize marked count by date across renders.
  const markedCountByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const row of historyRecords) {
      counts[row.attendance_date] = (counts[row.attendance_date] ?? 0) + 1;
    }
    return counts;
  }, [historyRecords]);

  // Memoize summary across renders.
  const summary = useMemo(() => summarizeAttendance(historyRecords), [historyRecords]);

  // Handles mark all present event.
  const handleMarkAllPresent = () => {
    const updated: Record<string, AttendanceStatus> = {};
    for (const st of roster) {
      updated[st.student_user_id] = 'present';
    }
    setDraftStatuses(updated);
  };

  // Handles save attendance event asynchronously.
  const handleSaveAttendance = async () => {
    if (!institutionId || !isConfigured || !canMark || !classId || roster.length === 0) return;
    setSaving(true);
    setFeedback(null);
    try {
      const existingByStudent = new Map(existingRecords.map((r) => [r.student_user_id, r.id]));
      await saveAttendanceBatch({
        institutionId,
        sessionId: sessions.find((s) => s.is_current)?.id || null,
        classId,
        sectionId: sectionId || null,
        subjectId: subjectId || null,
        attendanceDate: selectedDate,
        markedBy: currentUserId,
        entries: roster.map((st) => ({
          student_user_id: st.student_user_id,
          enrollment_id: st.id,
          status: draftStatuses[st.student_user_id] ?? 'present',
          remarks: draftRemarks[st.student_user_id] ?? '',
          existingId: existingByStudent.get(st.student_user_id),
        })),
      });
      setFeedback({ tone: 'success', message: academicsT.attendance.attendanceSaved });
      await loadAttendanceData();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSaving(false);
    }
  };

  const getStatusClass = (active: boolean, status: AttendanceStatus): string => {
    if (!active) {
      return 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]';
    }
    if (status === 'present') {
      return 'border-[var(--color-success)] bg-[var(--color-success)] text-white';
    }
    if (status === 'absent') {
      return 'border-[var(--color-error)] bg-[var(--color-error)] text-white';
    }
    if (status === 'late') {
      return 'border-[var(--color-warning)] bg-[var(--color-warning)] text-white';
    }
    return 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)]';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--color-text)]">{academicsT.attendance.title}</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{academicsT.attendance.subtitle}</p>
      </div>

      {isConfigured && !canMark ? <AlertBanner tone="info">{academicsT.attendance.readOnlyNotice}</AlertBanner> : null}
      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}
      {selectedDate > today ? (
        <AlertBanner tone="warning">{academicsT.attendance.futureWarning}</AlertBanner>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <MetricStatCard
          label={academicsT.attendance.summaryTotal}
          value={isConfigured ? String(summary.total) : '—'}
        />
        <MetricStatCard
          label={academicsT.attendance.summaryPresent}
          value={isConfigured ? String(summary.present) : '—'}
        />
        <MetricStatCard
          label={academicsT.attendance.summaryAbsent}
          value={isConfigured ? String(summary.absent) : '—'}
        />
        <MetricStatCard
          label={academicsT.attendance.summaryLate}
          value={isConfigured ? String(summary.late) : '—'}
        />
        <MetricStatCard
          label={academicsT.attendance.summaryRate}
          value={isConfigured ? `${summary.rate_percent}%` : '—'}
        />
      </div>

      <SurfaceCard className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SelectInput
            id="p4-att-class"
            label={academicsT.common.selectClass}
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setSectionId('');
            }}
            options={[
              { value: '', label: academicsT.common.selectClass },
              ...classes.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
          <SelectInput
            id="p4-att-section"
            label={academicsT.common.selectSection}
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            options={[
              { value: '', label: academicsT.common.allSections },
              ...filteredSections.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
          <SelectInput
            id="p4-att-subject"
            label={academicsT.common.selectSubject}
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            options={[
              { value: '', label: academicsT.common.allSubjectsDaily },
              ...subjects.map((s) => ({ value: s.id, label: `${s.code} — ${s.name}` })),
            ]}
          />
          <TextInput
            id="p4-att-date"
            label={academicsT.common.date}
            type="date"
            value={selectedDate}
            onChange={(e) => {
              const next = e.target.value;
              setSelectedDate(next);
              if (next.length >= 7) setCalendarMonth(next.slice(0, 7));
            }}
          />
        </div>

        <p className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-secondary)]">
          <Calendar className="h-4 w-4 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
          <span>
            {academicsT.page.bsDateLabel}:{' '}
            <strong className="text-[var(--color-text)]">
              {formatDualDate(selectedDate, language)}
            </strong>
          </span>
        </p>
      </SurfaceCard>

      {canMark && isConfigured && classId ? (
        <SurfaceCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
            <div>
              <h3 className="text-base font-bold text-[var(--color-text)]">
                {subjectId ? academicsT.attendance.modeSubject : academicsT.attendance.modeDaily}
              </h3>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {formatDualDate(selectedDate, language)}
              </p>
            </div>
            {roster.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={handleMarkAllPresent}>
                  <CheckCircle2 className="h-4 w-4 mr-1.5" aria-hidden="true" />
                  {academicsT.attendance.markAllPresent}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleSaveAttendance()}
                  disabled={saving}
                >
                  {saving ? academicsT.common.saving : academicsT.attendance.saveAttendance}
                </Button>
              </div>
            ) : null}
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
              {academicsT.common.loading}
            </p>
          ) : roster.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
              {academicsT.attendance.noEnrolledForAttendance}
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {roster.map((student) => {
                const current = draftStatuses[student.student_user_id] ?? 'present';
                return (
                  <div
                    key={student.id}
                    className="flex flex-col gap-3 py-3 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--color-text)] truncate">
                        {student.roll_number ? `#${student.roll_number} ` : ''}
                        {student.student?.full_name || student.student?.email || student.student_id_number}
                      </p>
                      <p className="font-mono text-xs text-[var(--color-text-muted)]">
                        {student.student_id_number}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="grid grid-cols-2 gap-1.5 sm:flex">
                        {STATUS_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setDraftStatuses((prev) => ({
                                ...prev,
                                [student.student_user_id]: opt,
                              }))
                            }
                            aria-pressed={current === opt}
                            className={[
                              'min-h-[44px] rounded-[var(--radius-sm)] border px-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                              getStatusClass(current === opt, opt),
                            ].join(' ')}
                          >
                            {academicsT.attendanceStatuses[opt]}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        aria-label={academicsT.attendance.remarksPlaceholder}
                        placeholder={academicsT.attendance.remarksPlaceholder}
                        value={draftRemarks[student.student_user_id] ?? ''}
                        onChange={(e) =>
                          setDraftRemarks((prev) => ({
                            ...prev,
                            [student.student_user_id]: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-xs text-[var(--color-text)] sm:w-44"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SurfaceCard>
      ) : null}

      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <div>
            <h3 className="text-base font-bold text-[var(--color-text)]">
              {academicsT.attendance.calendarTitle}
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)]">
              {academicsT.attendance.calendarSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label={academicsT.attendance.prevMonth}
              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[84px] text-center font-mono text-sm font-semibold text-[var(--color-text)]">
              {calendarMonth}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label={academicsT.attendance.nextMonth}
              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="grid min-w-[560px] grid-cols-7 gap-1.5">
            {weekdays.map((dayName) => (
              <div
                key={dayName}
                className="py-1 text-center text-xs font-semibold text-[var(--color-text-muted)]"
              >
                {dayName.slice(0, 3)}
              </div>
            ))}
            {monthRange.cells.map((isoDate, idx) => {
              if (!isoDate) {
                return <div key={`empty-${idx}`} className="h-12" />;
              }
              const dayNum = Number(isoDate.slice(8, 10));
              const isSelected = isoDate === selectedDate;
              const marked = markedCountByDate[isoDate] ?? 0;

              return (
                <button
                  key={isoDate}
                  type="button"
                  onClick={() => setSelectedDate(isoDate)}
                  aria-pressed={isSelected}
                  className={[
                    'flex min-h-[48px] flex-col items-center justify-center rounded-[var(--radius-sm)] border p-1 text-xs transition-colors cursor-pointer',
                    isSelected
                      ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)] font-bold'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]',
                  ].join(' ')}
                >
                  <span className="tabular-nums-strict">
                    {language === 'ne' ? toNepaliDigits(dayNum) : dayNum}
                  </span>
                  {marked > 0 ? (
                    <span className="mt-0.5 text-[10px] font-semibold text-[var(--color-primary)] tabular-nums-strict">
                      {marked}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}
