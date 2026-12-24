// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { AlertTriangle, Clock, Plus, Trash2 } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getAcademicsTranslations } from '../../locales/academics';
import {
  createTimetablePeriod,
  deleteTimetableEntry,
  saveTimetableEntry,
  type AcademicClassDetailRecord,
} from '../../services/academics';
import type {
  AcademicSessionRecord,
  ClassSectionRecord,
  InstitutionMemberRow,
  SubjectRecord,
  TimetableEntryRecord,
  TimetablePeriodRecord,
} from '../../types';
import { detectTimetableConflicts, validatePeriodInput } from '../../utils/academics';
import { getNepalWeekdays } from '../../utils/nepalDate';

/**
 * Props contract for TimetablePanel.
 */
interface TimetablePanelProps {
  institutionId: string | null;
  canManage: boolean;
  isConfigured: boolean;
  sessions: readonly AcademicSessionRecord[];
  classes: readonly AcademicClassDetailRecord[];
  sections: readonly ClassSectionRecord[];
  subjects: readonly SubjectRecord[];
  teachers: readonly InstitutionMemberRow[];
  periods: readonly TimetablePeriodRecord[];
  entries: readonly TimetableEntryRecord[];
  onRefresh: () => Promise<void>;
}

/**
 * Configures periods/breaks, renders the Nepal Sunday–Saturday weekly grid, and detects scheduling conflicts.
 */
export function TimetablePanel({
  institutionId,
  canManage,
  isConfigured,
  sessions,
  classes,
  sections,
  subjects,
  teachers,
  periods,
  entries,
  onRefresh,
}: TimetablePanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const academicsT = getAcademicsTranslations(language);
  const weekdays = getNepalWeekdays(language);

  // Component state for selected class id, selected section id.
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');

  // Period creation state
  const [periodName, setPeriodName] = useState('');
  const [periodNumber, setPeriodNumber] = useState(String(periods.length + 1));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('09:45');
  const [isBreak, setIsBreak] = useState(false);
  const [periodErrors, setPeriodErrors] = useState<Record<string, string>>({});

  // Slot editor state
  const [editingEntryId, setEditingEntryId] = useState<string | undefined>(undefined);
  const [slotDay, setSlotDay] = useState('0');
  const [slotPeriodId, setSlotPeriodId] = useState('');
  const [slotSubjectId, setSlotSubjectId] = useState('');
  const [slotTeacherId, setSlotTeacherId] = useState('');
  const [slotRoom, setSlotRoom] = useState('');

  // Component state for submitting, feedback.
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  const filteredSections = sections.filter((s) => s.class_id === selectedClassId);
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const teacherById = new Map(
    teachers.map((t) => [t.user_id, t.profile?.full_name || t.profile?.email || t.user_id])
  );

  const activeGridEntries = entries.filter(
    (entry) =>
      (!selectedClassId || entry.class_id === selectedClassId) &&
      (!selectedSectionId || (entry.section_id ?? '') === selectedSectionId)
  );

  const liveConflicts =
    selectedClassId && slotPeriodId
      ? detectTimetableConflicts(entries, {
          id: editingEntryId,
          day_of_week: Number(slotDay),
          period_id: slotPeriodId,
          class_id: selectedClassId,
          section_id: selectedSectionId || null,
          teacher_user_id: slotTeacherId || null,
          room_number: slotRoom || null,
        })
      : [];

  // Handles add period event asynchronously.
  const handleAddPeriod = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !isConfigured || !canManage) return;
    const num = Number.parseInt(periodNumber, 10);
    const errs = validatePeriodInput({
      name: periodName,
      period_number: num,
      start_time: startTime,
      end_time: endTime,
    });
    if (Object.keys(errs).length > 0) {
      setPeriodErrors(errs as Record<string, string>);
      return;
    }
    setPeriodErrors({});
    setSubmitting(true);
    setFeedback(null);
    try {
      await createTimetablePeriod({
        institution_id: institutionId,
        name: periodName,
        period_number: num,
        start_time: startTime,
        end_time: endTime,
        is_break: isBreak,
      });
      setPeriodName('');
      setPeriodNumber(String(num + 1));
      setIsBreak(false);
      setFeedback({ tone: 'success', message: academicsT.timetable.periodCreated });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles save slot event asynchronously.
  const handleSaveSlot = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !isConfigured || !canManage || !selectedClassId || !slotPeriodId) {
      return;
    }
    if (liveConflicts.length > 0) {
      setFeedback({ tone: 'error', message: academicsT.timetable.conflictHeading });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await saveTimetableEntry({
        id: editingEntryId,
        institution_id: institutionId,
        session_id: sessions.find((s) => s.is_current)?.id || null,
        class_id: selectedClassId,
        section_id: selectedSectionId || null,
        day_of_week: Number(slotDay),
        period_id: slotPeriodId,
        subject_id: slotSubjectId || null,
        teacher_user_id: slotTeacherId || null,
        room_number: slotRoom || null,
      });
      setEditingEntryId(undefined);
      setSlotSubjectId('');
      setSlotTeacherId('');
      setSlotRoom('');
      setFeedback({ tone: 'success', message: academicsT.timetable.slotSaved });
      await onRefresh();
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : academicsT.common.errorGeneric,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles remove slot event asynchronously.
  const handleRemoveSlot = async (entryId: string) => {
    if (!isConfigured || !canManage) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await deleteTimetableEntry(entryId);
      setFeedback({ tone: 'success', message: academicsT.timetable.slotRemoved });
      if (editingEntryId === entryId) setEditingEntryId(undefined);
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  const selectCellForEdit = (dayIdx: number, periodId: string, existing?: TimetableEntryRecord) => {
    if (!canManage || !selectedClassId) return;
    setEditingEntryId(existing?.id);
    setSlotDay(String(dayIdx));
    setSlotPeriodId(periodId);
    setSlotSubjectId(existing?.subject_id ?? '');
    setSlotTeacherId(existing?.teacher_user_id ?? '');
    setSlotRoom(existing?.room_number ?? '');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--color-text)]">{academicsT.timetable.title}</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{academicsT.timetable.subtitle}</p>
      </div>

      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {canManage && isConfigured && institutionId ? (
        <SurfaceCard>
          <form onSubmit={handleAddPeriod} className="space-y-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
              <Clock className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span>{academicsT.timetable.periodsTitle}</span>
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <TextInput
                id="p4-per-name"
                label={academicsT.timetable.periodNameLabel}
                placeholder={academicsT.timetable.periodNamePlaceholder}
                value={periodName}
                onChange={(e) => setPeriodName(e.target.value)}
                error={periodErrors.name ? academicsT.common.requiredField : undefined}
                required
              />
              <TextInput
                id="p4-per-num"
                label={academicsT.timetable.periodNumberLabel}
                type="number"
                min={1}
                max={20}
                value={periodNumber}
                onChange={(e) => setPeriodNumber(e.target.value)}
                error={periodErrors.period_number ? academicsT.timetable.periodInvalid : undefined}
              />
              <TextInput
                id="p4-per-start"
                label={academicsT.timetable.startTimeLabel}
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
              <TextInput
                id="p4-per-end"
                label={academicsT.timetable.endTimeLabel}
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                error={periodErrors.time ? academicsT.timetable.timeOrderInvalid : undefined}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex min-h-[44px] items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBreak}
                  onChange={(e) => setIsBreak(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                <span>{academicsT.timetable.isBreakLabel}</span>
              </label>
              <Button type="submit" disabled={submitting}>
                <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
                {submitting ? academicsT.common.saving : academicsT.timetable.addPeriodButton}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <SurfaceCard className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectInput
            id="p4-tt-class"
            label={academicsT.common.selectClass}
            value={selectedClassId}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              setSelectedSectionId('');
              setEditingEntryId(undefined);
            }}
            options={[
              { value: '', label: academicsT.common.selectClass },
              ...classes.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
          <SelectInput
            id="p4-tt-section"
            label={academicsT.common.selectSection}
            value={selectedSectionId}
            onChange={(e) => {
              setSelectedSectionId(e.target.value);
              setEditingEntryId(undefined);
            }}
            options={[
              { value: '', label: academicsT.common.allSections },
              ...filteredSections.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
        </div>

        {canManage && isConfigured && selectedClassId && periods.length > 0 ? (
          <form
            onSubmit={handleSaveSlot}
            className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4"
          >
            <h3 className="text-sm font-bold text-[var(--color-text)]">
              {academicsT.timetable.assignSlotTitle}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <SelectInput
                id="p4-slot-day"
                label={academicsT.timetable.dayLabel}
                value={slotDay}
                onChange={(e) => setSlotDay(e.target.value)}
                options={weekdays.map((w, idx) => ({ value: String(idx), label: w }))}
              />
              <SelectInput
                id="p4-slot-period"
                label={academicsT.timetable.periodLabel}
                value={slotPeriodId}
                onChange={(e) => setSlotPeriodId(e.target.value)}
                options={[
                  { value: '', label: academicsT.timetable.periodLabel },
                  ...periods
                    .filter((p) => !p.is_break)
                    .map((p) => ({
                      value: p.id,
                      label: `${p.name} (${p.start_time.slice(0, 5)}–${p.end_time.slice(0, 5)})`,
                    })),
                ]}
              />
              <SelectInput
                id="p4-slot-subj"
                label={academicsT.common.selectSubject}
                value={slotSubjectId}
                onChange={(e) => setSlotSubjectId(e.target.value)}
                options={[
                  { value: '', label: academicsT.common.unassigned },
                  ...subjects.map((s) => ({ value: s.id, label: `${s.code} — ${s.name}` })),
                ]}
              />
              <SelectInput
                id="p4-slot-teacher"
                label={academicsT.common.selectTeacher}
                value={slotTeacherId}
                onChange={(e) => setSlotTeacherId(e.target.value)}
                options={[
                  { value: '', label: academicsT.common.unassigned },
                  ...teachers.map((t) => ({
                    value: t.user_id,
                    label: t.profile?.full_name || t.profile?.email || t.user_id,
                  })),
                ]}
              />
              <TextInput
                id="p4-slot-room"
                label={academicsT.common.room}
                value={slotRoom}
                onChange={(e) => setSlotRoom(e.target.value)}
              />
            </div>

            {liveConflicts.length > 0 ? (
              <div
                role="alert"
                className="rounded-[var(--radius-sm)] border border-[var(--color-error)] bg-[var(--color-surface)] p-3 text-xs text-[var(--color-error)] space-y-1"
              >
                <p className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{academicsT.timetable.conflictHeading}</span>
                </p>
                {liveConflicts.map((c, idx) => (
                  <p key={`${c.type}-${idx}`}>
                    {c.type === 'class_slot'
                      ? academicsT.timetable.conflictClassSlot
                      : c.type === 'teacher'
                        ? academicsT.timetable.conflictTeacher
                        : academicsT.timetable.conflictRoom}
                  </p>
                ))}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={submitting || !slotPeriodId || liveConflicts.length > 0}
              >
                {submitting ? academicsT.common.saving : academicsT.timetable.saveSlotButton}
              </Button>
              {editingEntryId ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleRemoveSlot(editingEntryId)}
                  disabled={submitting}
                >
                  <Trash2 className="h-4 w-4 mr-1" aria-hidden="true" />
                  {academicsT.common.delete}
                </Button>
              ) : null}
            </div>
          </form>
        ) : null}
      </SurfaceCard>

      <SurfaceCard className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-[var(--color-text)]">
            {academicsT.timetable.weeklyGridTitle}
          </h3>
          <p className="text-xs text-[var(--color-text-muted)]">
            {academicsT.timetable.nepalWorkweekNote}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]">
                <th className="p-2.5 font-semibold text-[var(--color-text-secondary)]">
                  {academicsT.timetable.periodLabel}
                </th>
                {weekdays.map((dayName) => (
                  <th
                    key={dayName}
                    className="p-2.5 font-semibold text-[var(--color-text)] border-l border-[var(--color-border)]"
                  >
                    {dayName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {periods.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-sm text-[var(--color-text-muted)]">
                    {academicsT.timetable.noPeriods}
                  </td>
                </tr>
              ) : (
                periods.map((period) => (
                  <tr key={period.id}>
                    <td className="p-2.5 align-top font-medium text-[var(--color-text)] whitespace-nowrap">
                      <p>{period.name}</p>
                      <p className="font-mono text-[11px] text-[var(--color-text-muted)]">
                        {period.start_time.slice(0, 5)}–{period.end_time.slice(0, 5)}
                      </p>
                    </td>
                    {weekdays.map((dayName, dayIdx) => {
                      if (period.is_break) {
                        return (
                          <td
                            key={`${period.id}-${dayIdx}`}
                            className="border-l border-[var(--color-border)] bg-[var(--color-surface-muted)] p-2.5 text-center font-medium text-[var(--color-text-muted)]"
                          >
                            {academicsT.timetable.breakTag}
                          </td>
                        );
                      }
                      const slot = activeGridEntries.find(
                        (e) => e.period_id === period.id && e.day_of_week === dayIdx
                      );
                      const subj = slot?.subject_id ? subjectById.get(slot.subject_id) : undefined;
                      const teacherName = slot?.teacher_user_id
                        ? teacherById.get(slot.teacher_user_id)
                        : undefined;
                      return (
                        <td
                          key={`${period.id}-${dayIdx}`}
                          className="border-l border-[var(--color-border)] p-1.5 align-top"
                        >
                          <button
                            type="button"
                            disabled={!canManage || !selectedClassId}
                            onClick={() => selectCellForEdit(dayIdx, period.id, slot)}
                            aria-label={`${dayName} ${period.name}: ${subj?.name ?? academicsT.timetable.emptySlot}`}
                            className={[
                              'flex min-h-[54px] w-full flex-col items-start justify-start rounded-[var(--radius-sm)] border p-2 text-left transition-colors',
                              slot
                                ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)]'
                                : 'border-dashed border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]',
                              canManage && selectedClassId
                                ? 'cursor-pointer hover:border-[var(--color-primary)]'
                                : 'cursor-default',
                            ].join(' ')}
                          >
                            {slot ? (
                              <>
                                <span className="font-semibold leading-tight">
                                  {subj ? subj.code : academicsT.common.unassigned}
                                </span>
                                {teacherName ? (
                                  <span className="mt-0.5 text-[11px] opacity-90 truncate max-w-[120px]">
                                    {teacherName}
                                  </span>
                                ) : null}
                                {slot.room_number ? (
                                  <span className="text-[10px] opacity-80">
                                    {academicsT.common.room}: {slot.room_number}
                                  </span>
                                ) : null}
                              </>
                            ) : (
                              <span className="text-[11px]">{academicsT.timetable.emptySlot}</span>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SurfaceCard>
    </div>
  );
}
