// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { BookOpen, Trash2 } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextAreaInput,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getAcademicsTranslations } from '../../locales/academics';
import {
  createClassSubjectAssignment,
  createSubject,
  deleteClassSubjectAssignment,
  type AcademicClassDetailRecord,
} from '../../services/academics';
import type {
  ClassSectionRecord,
  ClassSubjectRecord,
  EducationLevel,
  InstitutionMemberRow,
  SubjectRecord,
  SubjectType,
} from '../../types';
import { validateSubjectInput } from '../../utils/academics';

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
 * Props contract for SubjectsPanel.
 */
interface SubjectsPanelProps {
  institutionId: string | null;
  canManage: boolean;
  isConfigured: boolean;
  classes: readonly AcademicClassDetailRecord[];
  sections: readonly ClassSectionRecord[];
  subjects: readonly SubjectRecord[];
  classSubjects: readonly ClassSubjectRecord[];
  teachers: readonly InstitutionMemberRow[];
  onRefresh: () => Promise<void>;
}

/**
 * Manages institution subjects, codes, credit hours, compulsory/optional flags, and class teacher assignments.
 */
export function SubjectsPanel({
  institutionId,
  canManage,
  isConfigured,
  classes,
  sections,
  subjects,
  classSubjects,
  teachers,
  onRefresh,
}: SubjectsPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const academicsT = getAcademicsTranslations(language);

  // Component state for name, code, level, credit hours, subject type, and 2 more.
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [level, setLevel] = useState<EducationLevel>('basic');
  const [creditHours, setCreditHours] = useState('4');
  const [subjectType, setSubjectType] = useState<SubjectType>('compulsory');
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Component state for assign class id, assign section id, assign subject id, assign teacher id, weekly periods.
  const [assignClassId, setAssignClassId] = useState('');
  const [assignSectionId, setAssignSectionId] = useState('');
  const [assignSubjectId, setAssignSubjectId] = useState('');
  const [assignTeacherId, setAssignTeacherId] = useState('');
  const [weeklyPeriods, setWeeklyPeriods] = useState('5');

  // Component state for submitting, feedback.
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  const classById = new Map(classes.map((c) => [c.id, c.name]));
  const sectionById = new Map(sections.map((s) => [s.id, s.name]));
  const teacherById = new Map(
    teachers.map((t) => [t.user_id, t.profile?.full_name || t.profile?.email || t.user_id])
  );

  const filteredSections = sections.filter((s) => s.class_id === assignClassId);

  // Handles create subject event asynchronously.
  const handleCreateSubject = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !isConfigured || !canManage) return;
    const credits = Number.parseFloat(creditHours);
    const errors = validateSubjectInput({ name, code, credit_hours: credits });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors as Record<string, string>);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    setFeedback(null);
    try {
      await createSubject({
        institution_id: institutionId,
        name,
        code,
        education_level: level,
        credit_hours: credits,
        subject_type: subjectType,
        description: description || null,
      });
      setName('');
      setCode('');
      setCreditHours('4');
      setDescription('');
      setFeedback({ tone: 'success', message: academicsT.subjects.subjectCreated });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles assign subject event asynchronously.
  const handleAssignSubject = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !isConfigured || !canManage) return;
    if (!assignClassId || !assignSubjectId) {
      setFeedback({ tone: 'error', message: academicsT.common.requiredField });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await createClassSubjectAssignment({
        institution_id: institutionId,
        class_id: assignClassId,
        section_id: assignSectionId || null,
        subject_id: assignSubjectId,
        teacher_user_id: assignTeacherId || null,
        weekly_periods: Math.max(1, Number.parseInt(weeklyPeriods, 10) || 5),
      });
      setAssignSectionId('');
      setAssignSubjectId('');
      setAssignTeacherId('');
      setWeeklyPeriods('5');
      setFeedback({ tone: 'success', message: academicsT.subjects.assignmentCreated });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles remove assignment event asynchronously.
  const handleRemoveAssignment = async (id: string) => {
    if (!isConfigured || !canManage) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await deleteClassSubjectAssignment(id);
      setFeedback({ tone: 'success', message: academicsT.subjects.assignmentRemoved });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--color-text)]">{academicsT.subjects.title}</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{academicsT.subjects.subtitle}</p>
      </div>

      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {canManage && isConfigured && institutionId ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SurfaceCard>
            <form onSubmit={handleCreateSubject} className="space-y-4">
              <h3 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
                <BookOpen className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                <span>{academicsT.subjects.createSubjectTitle}</span>
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  id="p4-subj-name"
                  label={academicsT.subjects.nameLabel}
                  placeholder={academicsT.subjects.namePlaceholder}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  error={fieldErrors.name ? academicsT.common.requiredField : undefined}
                  required
                />
                <TextInput
                  id="p4-subj-code"
                  label={academicsT.subjects.codeLabel}
                  placeholder={academicsT.subjects.codePlaceholder}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  error={fieldErrors.code ? academicsT.subjects.codeInvalid : undefined}
                  required
                />
                <TextInput
                  id="p4-subj-credits"
                  label={academicsT.subjects.creditHoursLabel}
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="20"
                  value={creditHours}
                  onChange={(e) => setCreditHours(e.target.value)}
                  error={fieldErrors.credit_hours ? academicsT.subjects.creditInvalid : undefined}
                />
                <SelectInput
                  id="p4-subj-type"
                  label={academicsT.subjects.typeLabel}
                  value={subjectType}
                  onChange={(e) => setSubjectType(e.target.value as SubjectType)}
                  options={[
                    { value: 'compulsory', label: academicsT.subjectTypes.compulsory },
                    { value: 'optional', label: academicsT.subjectTypes.optional },
                  ]}
                />
              </div>
              <SelectInput
                id="p4-subj-level"
                label={academicsT.classes.levelLabel}
                value={level}
                onChange={(e) => setLevel(e.target.value as EducationLevel)}
                options={EDUCATION_LEVELS.map((lvl) => ({
                  value: lvl,
                  label: academicsT.educationLevels[lvl],
                }))}
              />
              <TextAreaInput
                id="p4-subj-desc"
                label={academicsT.subjects.descriptionLabel}
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <Button type="submit" disabled={submitting}>
                {submitting ? academicsT.common.saving : academicsT.subjects.addSubjectButton}
              </Button>
            </form>
          </SurfaceCard>

          <SurfaceCard>
            <form onSubmit={handleAssignSubject} className="space-y-4">
              <h3 className="text-base font-bold text-[var(--color-text)]">
                {academicsT.subjects.assignTitle}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectInput
                  id="p4-asgn-class"
                  label={academicsT.common.selectClass}
                  value={assignClassId}
                  onChange={(e) => {
                    setAssignClassId(e.target.value);
                    setAssignSectionId('');
                  }}
                  options={[
                    { value: '', label: academicsT.common.selectClass },
                    ...classes.map((c) => ({ value: c.id, label: c.name })),
                  ]}
                />
                <SelectInput
                  id="p4-asgn-sec"
                  label={academicsT.common.selectSection}
                  value={assignSectionId}
                  onChange={(e) => setAssignSectionId(e.target.value)}
                  options={[
                    { value: '', label: academicsT.common.allSections },
                    ...filteredSections.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
                <SelectInput
                  id="p4-asgn-subj"
                  label={academicsT.common.selectSubject}
                  value={assignSubjectId}
                  onChange={(e) => setAssignSubjectId(e.target.value)}
                  options={[
                    { value: '', label: academicsT.common.selectSubject },
                    ...subjects.map((s) => ({ value: s.id, label: `${s.code} — ${s.name}` })),
                  ]}
                />
                <TextInput
                  id="p4-asgn-periods"
                  label={academicsT.subjects.weeklyPeriodsLabel}
                  type="number"
                  min={1}
                  max={25}
                  value={weeklyPeriods}
                  onChange={(e) => setWeeklyPeriods(e.target.value)}
                />
              </div>
              <SelectInput
                id="p4-asgn-teacher"
                label={academicsT.common.selectTeacher}
                value={assignTeacherId}
                onChange={(e) => setAssignTeacherId(e.target.value)}
                options={[
                  { value: '', label: academicsT.common.unassigned },
                  ...teachers.map((t) => ({
                    value: t.user_id,
                    label: t.profile?.full_name || t.profile?.email || t.user_id,
                  })),
                ]}
              />
              <Button
                type="submit"
                disabled={submitting || classes.length === 0 || subjects.length === 0}
              >
                {submitting ? academicsT.common.saving : academicsT.subjects.assignButton}
              </Button>
            </form>
          </SurfaceCard>
        </div>
      ) : null}

      <SurfaceCard className="space-y-4">
        <h3 className="text-base font-bold text-[var(--color-text)]">
          {academicsT.subjects.subjectListTitle}
        </h3>
        {subjects.length === 0 ? (
          <p className="py-4 text-sm text-[var(--color-text-muted)]">{academicsT.subjects.noSubjects}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)]">
                  <th className="py-2 pr-4">{academicsT.subjects.codeLabel}</th>
                  <th className="py-2 pr-4">{academicsT.subjects.nameLabel}</th>
                  <th className="py-2 pr-4">{academicsT.classes.levelLabel}</th>
                  <th className="py-2 pr-4">{academicsT.subjects.creditHoursLabel}</th>
                  <th className="py-2">{academicsT.subjects.typeLabel}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {subjects.map((subj) => (
                  <tr key={subj.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-[var(--color-text)]">
                      {subj.code}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-[var(--color-text)]">{subj.name}</td>
                    <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">
                      {academicsT.educationLevels[subj.education_level]}
                    </td>
                    <td className="py-2.5 pr-4 tabular-nums-strict text-[var(--color-text)]">
                      {subj.credit_hours}
                    </td>
                    <td className="py-2.5">
                      <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text)]">
                        {academicsT.subjectTypes[subj.subject_type]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      <SurfaceCard className="space-y-4">
        <h3 className="text-base font-bold text-[var(--color-text)]">
          {academicsT.subjects.assignmentsListTitle}
        </h3>
        {classSubjects.length === 0 ? (
          <p className="py-4 text-sm text-[var(--color-text-muted)]">{academicsT.subjects.noAssignments}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)]">
                  <th className="py-2 pr-4">{academicsT.common.selectClass}</th>
                  <th className="py-2 pr-4">{academicsT.common.selectSubject}</th>
                  <th className="py-2 pr-4">{academicsT.common.selectTeacher}</th>
                  <th className="py-2 pr-4">{academicsT.subjects.weeklyPeriodsLabel}</th>
                  {canManage && isConfigured ? (
                    <th className="py-2 text-right">{academicsT.common.actions}</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {classSubjects.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 text-[var(--color-text)]">
                      {classById.get(item.class_id) ?? '—'}
                      {item.section_id ? ` · ${sectionById.get(item.section_id) ?? ''}` : ''}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-[var(--color-text)]">
                      {item.subject ? `${item.subject.code} — ${item.subject.name}` : '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">
                      {item.teacher_user_id
                        ? teacherById.get(item.teacher_user_id) ?? academicsT.common.unassigned
                        : academicsT.common.unassigned}
                    </td>
                    <td className="py-2.5 pr-4 tabular-nums-strict text-[var(--color-text)]">
                      {item.weekly_periods}
                    </td>
                    {canManage && isConfigured ? (
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => void handleRemoveAssignment(item.id)}
                          disabled={submitting}
                          aria-label={academicsT.common.delete}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] text-[var(--color-error)] hover:bg-[var(--color-surface-muted)] cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
