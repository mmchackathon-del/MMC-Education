// Module imports and dependencies.
import { useState, type FormEvent } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextAreaInput,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getLmsTranslations } from '../../locales/lms';
import type { AcademicClassDetailRecord } from '../../services/academics';
import { createLmsCourse, updateLmsCourse } from '../../services/lms';
import type {
  ClassSectionRecord,
  CourseStatus,
  InstitutionMemberRow,
  LmsCourseRecord,
  SubjectRecord,
} from '../../types';
import { validateCourseInput } from '../../utils/lms';

/**
 * Props contract for CourseCatalogue.
 */
interface CourseCatalogueProps {
  institutionId: string | null;
  currentUserId: string | null;
  canManage: boolean;
  isConfigured: boolean;
  courses: readonly LmsCourseRecord[];
  classes: readonly AcademicClassDetailRecord[];
  sections: readonly ClassSectionRecord[];
  subjects: readonly SubjectRecord[];
  teachers: readonly InstitutionMemberRow[];
  onSelectCourse: (course: LmsCourseRecord) => void;
  onRefresh: () => Promise<void>;
}

/**
 * Displays searchable LMS course catalogue with teacher/admin course creation and publishing controls.
 */
export function CourseCatalogue({
  institutionId,
  currentUserId,
  canManage,
  isConfigured,
  courses,
  classes,
  sections,
  subjects,
  teachers,
  onSelectCourse,
  onRefresh,
}: CourseCatalogueProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const lmsT = getLmsTranslations(language);

  // Component state for search, status filter.
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CourseStatus | 'all'>('all');

  // Component state for title, code, description, class id, section id, and 8 more.
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [instructorId, setInstructorId] = useState('');
  const [availableFrom, setAvailableFrom] = useState('');
  const [availableUntil, setAvailableUntil] = useState('');
  const [discussionsEnabled, setDiscussionsEnabled] = useState(true);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  const classById = new Map(classes.map((c) => [c.id, c.name]));
  const sectionById = new Map(sections.map((s) => [s.id, s.name]));
  const subjectById = new Map(subjects.map((s) => [s.id, `${s.code} — ${s.name}`]));

  const filteredCourses = courses.filter((course) => {
    const matchesStatus = statusFilter === 'all' || course.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      course.title.toLowerCase().includes(q) ||
      course.code.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  // Handles create course event asynchronously.
  const handleCreateCourse = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !isConfigured || !canManage) return;
    const errs = validateCourseInput({
      title,
      code,
      available_from: availableFrom || undefined,
      available_until: availableUntil || undefined,
    });
    if (Object.keys(errs).length > 0 || !classId) {
      setFormErrors({
        ...(errs as Record<string, string>),
        ...(classId ? {} : { classId: 'required' }),
      });
      return;
    }
    setFormErrors({});
    setSubmitting(true);
    setFeedback(null);
    try {
      await createLmsCourse({
        institution_id: institutionId,
        class_id: classId,
        section_id: sectionId || null,
        subject_id: subjectId || null,
        instructor_id: instructorId || currentUserId,
        title,
        code,
        description: description || null,
        available_from: availableFrom || null,
        available_until: availableUntil || null,
        discussions_enabled: discussionsEnabled,
        created_by: currentUserId,
      });
      setTitle('');
      setCode('');
      setDescription('');
      setAvailableFrom('');
      setAvailableUntil('');
      setFeedback({ tone: 'success', message: lmsT.catalogue.courseCreated });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles toggle publish event asynchronously.
  const handleTogglePublish = async (course: LmsCourseRecord) => {
    if (!isConfigured || !canManage) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await updateLmsCourse(course.id, {
        status: course.status === 'published' ? 'draft' : 'published',
      });
      setFeedback({ tone: 'success', message: lmsT.catalogue.statusUpdated });
      await onRefresh();
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {canManage && isConfigured && institutionId ? (
        <SurfaceCard>
          <form onSubmit={handleCreateCourse} className="space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
              <Plus className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span>{lmsT.catalogue.createCourseTitle}</span>
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <TextInput
                id="lms-course-title"
                label={lmsT.catalogue.courseTitleLabel}
                placeholder={lmsT.catalogue.courseTitlePlaceholder}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                error={formErrors.title ? lmsT.common.requiredField : undefined}
                required
              />
              <TextInput
                id="lms-course-code"
                label={lmsT.catalogue.courseCodeLabel}
                placeholder={lmsT.catalogue.courseCodePlaceholder}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                error={formErrors.code ? lmsT.catalogue.codeInvalid : undefined}
                required
              />
              <SelectInput
                id="lms-course-class"
                label={lmsT.catalogue.classLabel}
                value={classId}
                onChange={(e) => {
                  setClassId(e.target.value);
                  setSectionId('');
                }}
                error={formErrors.classId ? lmsT.common.requiredField : undefined}
                options={[
                  { value: '', label: lmsT.catalogue.classLabel },
                  ...classes.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />
              <SelectInput
                id="lms-course-section"
                label={lmsT.catalogue.sectionLabel}
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                options={[
                  { value: '', label: lmsT.common.all },
                  ...sections
                    .filter((s) => s.class_id === classId)
                    .map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
              <SelectInput
                id="lms-course-subject"
                label={lmsT.catalogue.subjectLabel}
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                options={[
                  { value: '', label: lmsT.common.unassigned },
                  ...subjects.map((s) => ({ value: s.id, label: `${s.code} — ${s.name}` })),
                ]}
              />
              <SelectInput
                id="lms-course-instructor"
                label={lmsT.catalogue.instructorLabel}
                value={instructorId}
                onChange={(e) => setInstructorId(e.target.value)}
                options={[
                  { value: '', label: lmsT.common.unassigned },
                  ...teachers.map((t) => ({
                    value: t.user_id,
                    label: t.profile?.full_name || t.profile?.email || t.user_id,
                  })),
                ]}
              />
              <TextInput
                id="lms-course-from"
                label={lmsT.catalogue.availableFromLabel}
                type="date"
                value={availableFrom}
                onChange={(e) => setAvailableFrom(e.target.value)}
              />
              <TextInput
                id="lms-course-until"
                label={lmsT.catalogue.availableUntilLabel}
                type="date"
                value={availableUntil}
                onChange={(e) => setAvailableUntil(e.target.value)}
                error={formErrors.dates ? lmsT.catalogue.dateOrderInvalid : undefined}
              />
            </div>
            <TextAreaInput
              id="lms-course-desc"
              label={lmsT.catalogue.descriptionLabel}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex min-h-[44px] items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={discussionsEnabled}
                  onChange={(e) => setDiscussionsEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                <span>{lmsT.catalogue.discussionsToggleLabel}</span>
              </label>
              <Button type="submit" disabled={submitting || classes.length === 0}>
                {submitting ? lmsT.common.saving : lmsT.catalogue.createButton}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--color-border)] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-text)]">{lmsT.catalogue.title}</h2>
            <p className="text-xs text-[var(--color-text-secondary)]">{lmsT.catalogue.subtitle}</p>
          </div>
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-[minmax(240px,1fr)_180px] lg:w-auto">
            <TextInput
              id="lms-cat-search"
              label={lmsT.catalogue.searchLabel}
              placeholder={lmsT.common.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <SelectInput
              id="lms-cat-status"
              label={lmsT.catalogue.filterStatusLabel}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as CourseStatus | 'all')}
              options={[
                { value: 'all', label: lmsT.common.all },
                { value: 'published', label: lmsT.courseStatuses.published },
                { value: 'draft', label: lmsT.courseStatuses.draft },
                { value: 'archived', label: lmsT.courseStatuses.archived },
              ]}
            />
          </div>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <BookOpen
              className="mx-auto h-8 w-8 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-[var(--color-text)]">{lmsT.catalogue.noCourses}</p>
            {!isConfigured ? (
              <p className="mx-auto max-w-md text-xs text-[var(--color-text-muted)]">
                {lmsT.catalogue.noCoursesPreviewHint}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredCourses.map((course) => (
              <article
                key={course.id}
                className="flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--color-primary)]">
                      {course.code}
                    </span>
                    <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text)]">
                      {lmsT.courseStatuses[course.status]}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[var(--color-text)] leading-snug">
                    {course.title}
                  </h3>
                  {course.description ? (
                    <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2">
                      {course.description}
                    </p>
                  ) : null}
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {classById.get(course.class_id) ?? '—'}
                    {course.section_id ? ` · ${sectionById.get(course.section_id) ?? ''}` : ''}
                    {course.subject_id ? ` · ${subjectById.get(course.subject_id) ?? ''}` : ''}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {lmsT.catalogue.availabilityLabel}:{' '}
                    {course.available_from || course.available_until
                      ? `${course.available_from ?? '—'} → ${course.available_until ?? '—'}`
                      : lmsT.catalogue.alwaysOpen}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[var(--color-border)] pt-3">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onSelectCourse(course)}
                  >
                    {canManage ? lmsT.catalogue.openCourseButton : lmsT.catalogue.continueLearning}
                  </Button>
                  {canManage && isConfigured ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={submitting}
                      onClick={() => void handleTogglePublish(course)}
                    >
                      {course.status === 'published'
                        ? lmsT.catalogue.unpublishButton
                        : lmsT.catalogue.publishButton}
                    </Button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
