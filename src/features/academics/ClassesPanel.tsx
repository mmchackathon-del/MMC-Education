// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { Layers, Plus } from 'lucide-react';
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
  createAcademicClassDetailed,
  createClassSection,
  updateAcademicClassMetadata,
  type AcademicClassDetailRecord,
} from '../../services/academics';
import type {
  AcademicSessionRecord,
  ClassSectionRecord,
  EducationLevel,
  InstitutionMemberRow,
} from '../../types';

/**
 * Module constant for education levels.
 */
const EDUCATION_LEVELS: readonly EducationLevel[] = [
  'early_childhood',
  'basic',
  'secondary',
  'higher_secondary',
  'college_university',
];

/**
 * Props contract for ClassesPanel.
 */
interface ClassesPanelProps {
  institutionId: string | null;
  canManage: boolean;
  isConfigured: boolean;
  sessions: readonly AcademicSessionRecord[];
  classes: readonly AcademicClassDetailRecord[];
  sections: readonly ClassSectionRecord[];
  teachers: readonly InstitutionMemberRow[];
  enrollmentCountsByClass: Readonly<Record<string, number>>;
  onRefresh: () => Promise<void>;
}

/**
 * Manages classes with configurable Nepal education levels, rooms, capacities, and sections.
 */
export function ClassesPanel({
  institutionId,
  canManage,
  isConfigured,
  sessions,
  classes,
  sections,
  teachers,
  enrollmentCountsByClass,
  onRefresh,
}: ClassesPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const academicsT = getAcademicsTranslations(language);

  // Component state for class name, education level, class room, class capacity, session id.
  const [className, setClassName] = useState('');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>('basic');
  const [classRoom, setClassRoom] = useState('');
  const [classCapacity, setClassCapacity] = useState('40');
  const [sessionId, setSessionId] = useState('');

  // Component state for section class id, section name, section room, section capacity, section teacher id.
  const [sectionClassId, setSectionClassId] = useState('');
  const [sectionName, setSectionName] = useState('');
  const [sectionRoom, setSectionRoom] = useState('');
  const [sectionCapacity, setSectionCapacity] = useState('40');
  const [sectionTeacherId, setSectionTeacherId] = useState('');

  // Component state for editing class id, edit level, edit room, edit capacity.
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [editLevel, setEditLevel] = useState<EducationLevel>('basic');
  const [editRoom, setEditRoom] = useState('');
  const [editCapacity, setEditCapacity] = useState('40');

  // Component state for submitting, feedback.
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  const teacherNameById = new Map(
    teachers.map((m) => [m.user_id, m.profile?.full_name || m.profile?.email || m.user_id])
  );

  // Handles create class event asynchronously.
  const handleCreateClass = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !isConfigured || !canManage) return;
    if (className.trim().length < 2) {
      setFeedback({ tone: 'error', message: academicsT.common.requiredField });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await createAcademicClassDetailed({
        institution_id: institutionId,
        session_id: sessionId || sessions.find((s) => s.is_current)?.id || null,
        name: className,
        grade_level: className,
        education_level: educationLevel,
        room_number: classRoom || null,
        capacity: Math.max(1, Number.parseInt(classCapacity, 10) || 40),
      });
      setClassName('');
      setClassRoom('');
      setClassCapacity('40');
      setFeedback({ tone: 'success', message: academicsT.classes.classCreated });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles create section event asynchronously.
  const handleCreateSection = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !isConfigured || !canManage) return;
    if (!sectionClassId || sectionName.trim().length < 1) {
      setFeedback({ tone: 'error', message: academicsT.common.requiredField });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await createClassSection({
        institution_id: institutionId,
        class_id: sectionClassId,
        name: sectionName,
        room_number: sectionRoom || null,
        capacity: Math.max(1, Number.parseInt(sectionCapacity, 10) || 40),
        class_teacher_id: sectionTeacherId || null,
      });
      setSectionName('');
      setSectionRoom('');
      setSectionCapacity('40');
      setSectionTeacherId('');
      setFeedback({ tone: 'success', message: academicsT.classes.sectionCreated });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles save class edit event asynchronously.
  const handleSaveClassEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingClassId || !isConfigured || !canManage) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await updateAcademicClassMetadata(editingClassId, {
        education_level: editLevel,
        room_number: editRoom || null,
        capacity: Math.max(1, Number.parseInt(editCapacity, 10) || 40),
      });
      setEditingClassId(null);
      setFeedback({ tone: 'success', message: academicsT.common.savedSuccess });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  const levelOptions = EDUCATION_LEVELS.map((lvl) => ({
    value: lvl,
    label: academicsT.educationLevels[lvl],
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-text)]">{academicsT.classes.title}</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{academicsT.classes.subtitle}</p>
        </div>
      </div>

      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {canManage && isConfigured && institutionId ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SurfaceCard>
            <form onSubmit={handleCreateClass} className="space-y-4">
              <h3 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
                <Plus className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                <span>{academicsT.classes.createClassTitle}</span>
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  id="p4-class-name"
                  label={academicsT.classes.classNameLabel}
                  placeholder={academicsT.classes.classNamePlaceholder}
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  required
                />
                <SelectInput
                  id="p4-class-level"
                  label={academicsT.classes.levelLabel}
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value as EducationLevel)}
                  options={levelOptions}
                />
                <TextInput
                  id="p4-class-room"
                  label={academicsT.classes.roomLabel}
                  placeholder={academicsT.classes.roomPlaceholder}
                  value={classRoom}
                  onChange={(e) => setClassRoom(e.target.value)}
                />
                <TextInput
                  id="p4-class-capacity"
                  label={academicsT.classes.capacityLabel}
                  type="number"
                  min={1}
                  max={500}
                  value={classCapacity}
                  onChange={(e) => setClassCapacity(e.target.value)}
                />
              </div>
              {sessions.length > 0 ? (
                <SelectInput
                  id="p4-class-session"
                  label={academicsT.common.selectSession}
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  options={[
                    { value: '', label: academicsT.common.unassigned },
                    ...sessions.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
              ) : null}
              <Button type="submit" disabled={submitting}>
                {submitting ? academicsT.common.saving : academicsT.classes.addClassButton}
              </Button>
            </form>
          </SurfaceCard>

          <SurfaceCard>
            <form onSubmit={handleCreateSection} className="space-y-4">
              <h3 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
                <Layers className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                <span>{academicsT.classes.createSectionTitle}</span>
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectInput
                  id="p4-sec-class"
                  label={academicsT.common.selectClass}
                  value={sectionClassId}
                  onChange={(e) => setSectionClassId(e.target.value)}
                  options={[
                    { value: '', label: academicsT.common.selectClass },
                    ...classes.map((c) => ({ value: c.id, label: c.name })),
                  ]}
                />
                <TextInput
                  id="p4-sec-name"
                  label={academicsT.classes.sectionNameLabel}
                  placeholder={academicsT.classes.sectionNamePlaceholder}
                  value={sectionName}
                  onChange={(e) => setSectionName(e.target.value)}
                  required
                />
                <TextInput
                  id="p4-sec-room"
                  label={academicsT.classes.roomLabel}
                  placeholder={academicsT.classes.roomPlaceholder}
                  value={sectionRoom}
                  onChange={(e) => setSectionRoom(e.target.value)}
                />
                <TextInput
                  id="p4-sec-capacity"
                  label={academicsT.classes.capacityLabel}
                  type="number"
                  min={1}
                  max={500}
                  value={sectionCapacity}
                  onChange={(e) => setSectionCapacity(e.target.value)}
                />
              </div>
              <SelectInput
                id="p4-sec-teacher"
                label={academicsT.classes.classTeacherLabel}
                value={sectionTeacherId}
                onChange={(e) => setSectionTeacherId(e.target.value)}
                options={[
                  { value: '', label: academicsT.common.unassigned },
                  ...teachers.map((m) => ({
                    value: m.user_id,
                    label: m.profile?.full_name || m.profile?.email || m.user_id,
                  })),
                ]}
              />
              <Button type="submit" disabled={submitting || classes.length === 0}>
                {submitting ? academicsT.common.saving : academicsT.classes.addSectionButton}
              </Button>
            </form>
          </SurfaceCard>
        </div>
      ) : null}

      {editingClassId ? (
        <SurfaceCard>
          <form onSubmit={handleSaveClassEdit} className="space-y-4">
            <h3 className="text-base font-bold text-[var(--color-text)]">
              {academicsT.classes.editClassLevel}
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SelectInput
                id="p4-edit-level"
                label={academicsT.classes.levelLabel}
                value={editLevel}
                onChange={(e) => setEditLevel(e.target.value as EducationLevel)}
                options={levelOptions}
              />
              <TextInput
                id="p4-edit-room"
                label={academicsT.classes.roomLabel}
                value={editRoom}
                onChange={(e) => setEditRoom(e.target.value)}
              />
              <TextInput
                id="p4-edit-capacity"
                label={academicsT.classes.capacityLabel}
                type="number"
                min={1}
                max={500}
                value={editCapacity}
                onChange={(e) => setEditCapacity(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? academicsT.common.saving : academicsT.classes.updateClassButton}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingClassId(null)}
              >
                {academicsT.common.cancel}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <div className="space-y-4">
        {classes.length === 0 ? (
          <SurfaceCard>
            <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
              {academicsT.classes.noClasses}
            </p>
          </SurfaceCard>
        ) : (
          classes.map((cls) => {
            const clsSections = sections.filter((s) => s.class_id === cls.id);
            const enrolled = enrollmentCountsByClass[cls.id] ?? 0;
            const levelKey: EducationLevel =
              cls.education_level && cls.education_level in academicsT.educationLevels
                ? cls.education_level
                : 'basic';

            return (
              <SurfaceCard key={cls.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-[var(--color-text)]">{cls.name}</h3>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {academicsT.educationLevels[levelKey]}
                      {cls.room_number ? ` · ${academicsT.common.room}: ${cls.room_number}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text)] tabular-nums-strict">
                      {academicsT.classes.enrolledCountLabel}: {enrolled} / {cls.capacity}{' '}
                      {academicsT.classes.capacityBadge}
                    </span>
                    {canManage && isConfigured ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingClassId(cls.id);
                          setEditLevel(levelKey);
                          setEditRoom(cls.room_number ?? '');
                          setEditCapacity(String(cls.capacity));
                        }}
                      >
                        {academicsT.common.edit}
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                    {academicsT.classes.sectionsHeading}
                  </h4>
                  {clsSections.length === 0 ? (
                    <p className="text-sm text-[var(--color-text-muted)]">
                      {academicsT.classes.noSections}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)]">
                            <th className="py-2 pr-4">{academicsT.common.selectSection}</th>
                            <th className="py-2 pr-4">{academicsT.common.room}</th>
                            <th className="py-2 pr-4">{academicsT.common.capacity}</th>
                            <th className="py-2">{academicsT.classes.classTeacherLabel}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-border)]">
                          {clsSections.map((sec) => (
                            <tr key={sec.id}>
                              <td className="py-2.5 pr-4 font-medium text-[var(--color-text)]">
                                {sec.name}
                              </td>
                              <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">
                                {sec.room_number || '—'}
                              </td>
                              <td className="py-2.5 pr-4 tabular-nums-strict text-[var(--color-text)]">
                                {sec.capacity}
                              </td>
                              <td className="py-2.5 text-[var(--color-text-secondary)]">
                                {sec.class_teacher_id
                                  ? teacherNameById.get(sec.class_teacher_id) ?? academicsT.common.unassigned
                                  : academicsT.common.unassigned}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </SurfaceCard>
            );
          })
        )}
      </div>
    </div>
  );
}
