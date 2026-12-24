// Module imports and dependencies.
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Lock, RefreshCw } from 'lucide-react';
import {
  AlertBanner,
  AppLink,
  Button,
  SurfaceCard,
  TextAreaInput,
  TextInput,
} from '../components';
import {
  AssignmentsPanel,
  CourseCatalogue,
  DiscussionsPanel,
  LessonViewerPanel,
} from '../features/lms';
import { useActiveInstitution } from '../hooks/useActiveInstitution';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getAuthTranslations } from '../locales/auth';
import { getLmsTranslations } from '../locales/lms';
import {
  fetchAcademicClassesDetailed,
  fetchClassSections,
  fetchSubjects,
  type AcademicClassDetailRecord,
} from '../services/academics';
import { fetchInstitutionMembersPage } from '../services/institution';
import {
  fetchCourseOutline,
  fetchLmsCourses,
  fetchMyCourseProgressRows,
  fetchServerCourseProgress,
  updateLmsCourse,
} from '../services/lms';
import type {
  AppRole,
  ClassSectionRecord,
  CourseStatus,
  InstitutionMemberRow,
  LmsChapterRecord,
  LmsCourseProgressSummary,
  LmsCourseRecord,
  LmsLessonProgressRecord,
  LmsLessonRecord,
  LmsModuleRecord,
  SubjectRecord,
} from '../types';
import { resolveProfileErrorFeedback } from '../utils/authIdentity';
import { computeCourseProgress } from '../utils/lms';
import { canManageLmsCourses } from '../utils/rbac';

/**
 * Type alias defining CourseTab.
 */
type CourseTab = 'lessons' | 'assignments' | 'discussions' | 'manage';

/**
 * Default values for progress.
 */
const EMPTY_PROGRESS: LmsCourseProgressSummary = {
  total_lessons: 0,
  completed_lessons: 0,
  progress_percent: 0,
  total_assignments: 0,
  submitted_assignments: 0,
  last_lesson_id: null,
};

/**
 * Learning Management System workspace combining the course catalogue, lesson reader, assignments, progress, and discussions.
 */
export default function LmsPage() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const lmsT = getLmsTranslations(language);
  const authT = getAuthTranslations(language);
  // Shared hooks for auth, active institution.
  const { status, profileStatus, profileSyncReason, profileError, profile, user, refreshProfile, signOut } =
    useAuth();
  const { activeInstitutionId, activeInstitution } = useActiveInstitution();

  const isConfigured = status !== 'unconfigured';
  const role: AppRole = profile?.primary_role ?? 'student';
  const canManage = isConfigured && Boolean(profile) && canManageLmsCourses(role);

  // Component state for courses, classes, sections, subjects, members, and 2 more.
  const [courses, setCourses] = useState<LmsCourseRecord[]>([]);
  const [classes, setClasses] = useState<AcademicClassDetailRecord[]>([]);
  const [sections, setSections] = useState<ClassSectionRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [members, setMembers] = useState<InstitutionMemberRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Component state for selected course, active tab.
  const [selectedCourse, setSelectedCourse] = useState<LmsCourseRecord | null>(null);
  const selectedCourseIdRef = useRef<string | null>(null);
  const [activeTab, setActiveTab] = useState<CourseTab>('lessons');

  useEffect(() => {
    selectedCourseIdRef.current = selectedCourse?.id ?? null;
  }, [selectedCourse]);

  // Selected course outline and progress
  const [modules, setModules] = useState<LmsModuleRecord[]>([]);
  const [chapters, setChapters] = useState<LmsChapterRecord[]>([]);
  const [lessons, setLessons] = useState<LmsLessonRecord[]>([]);
  const [progressRows, setProgressRows] = useState<LmsLessonProgressRecord[]>([]);
  const [progressSummary, setProgressSummary] = useState<LmsCourseProgressSummary>(EMPTY_PROGRESS);

  // Course settings editor state
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState<CourseStatus>('draft');
  const [editFrom, setEditFrom] = useState('');
  const [editUntil, setEditUntil] = useState('');
  const [editDiscussions, setEditDiscussions] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  // Memoized callback for load catalogue.
  const loadCatalogue = useCallback(async () => {
    if (!isConfigured || !activeInstitutionId || !profile) {
      setCourses([]);
      setClasses([]);
      setSections([]);
      setSubjects([]);
      setMembers([]);
      setLoadError(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [courseRes, classRes, secRes, subjRes, memberRes] = await Promise.allSettled([
        fetchLmsCourses({ institutionId: activeInstitutionId }),
        fetchAcademicClassesDetailed(activeInstitutionId),
        fetchClassSections(activeInstitutionId),
        fetchSubjects(activeInstitutionId),
        fetchInstitutionMembersPage({
          institutionId: activeInstitutionId,
          page: 1,
          pageSize: 200,
        }),
      ]);
      const courseRows = courseRes.status === 'fulfilled' ? courseRes.value : [];
      setCourses(courseRows);
      setClasses(classRes.status === 'fulfilled' ? classRes.value : []);
      setSections(secRes.status === 'fulfilled' ? secRes.value : []);
      setSubjects(subjRes.status === 'fulfilled' ? subjRes.value : []);
      setMembers(memberRes.status === 'fulfilled' ? memberRes.value.items : []);
      const activeId = selectedCourseIdRef.current;
      if (activeId) {
        const refreshed = courseRows.find((c) => c.id === activeId) ?? null;
        setSelectedCourse(refreshed);
      }
      if (courseRes.status === 'rejected') {
        setLoadError(lmsT.common.errorGeneric);
      }
    } finally {
      setLoading(false);
    }
  }, [isConfigured, activeInstitutionId, profile, lmsT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadCatalogue();
  }, [loadCatalogue]);

  // Memoized callback for load outline.
  const loadOutline = useCallback(async () => {
    if (!selectedCourse || !isConfigured) {
      setModules([]);
      setChapters([]);
      setLessons([]);
      return;
    }
    try {
      const outline = await fetchCourseOutline(selectedCourse.id);
      setModules(outline.modules);
      setChapters(outline.chapters);
      setLessons(outline.lessons);
    } catch {
      setLoadError(lmsT.common.errorGeneric);
    }
  }, [selectedCourse, isConfigured, lmsT.common.errorGeneric]);

  // Memoized callback for load progress.
  const loadProgress = useCallback(async () => {
    if (!selectedCourse || !user?.id || !isConfigured) {
      setProgressRows([]);
      setProgressSummary(EMPTY_PROGRESS);
      return;
    }
    try {
      const [rows, serverSummary] = await Promise.all([
        fetchMyCourseProgressRows(selectedCourse.id, user.id),
        fetchServerCourseProgress(selectedCourse.id, user.id).catch(() => null),
      ]);
      setProgressRows(rows);
      if (serverSummary) {
        setProgressSummary(serverSummary);
      } else {
        setProgressSummary(
          computeCourseProgress({
            publishedLessonIds: lessons.filter((l) => l.is_published).map((l) => l.id),
            progressRows: rows,
            totalAssignments: 0,
            submittedAssignments: 0,
          })
        );
      }
    } catch {
      setProgressSummary(EMPTY_PROGRESS);
    }
  }, [selectedCourse, user?.id, isConfigured, lessons]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (selectedCourse) {
      setEditTitle(selectedCourse.title);
      setEditDesc(selectedCourse.description ?? '');
      setEditStatus(selectedCourse.status);
      setEditFrom(selectedCourse.available_from ?? '');
      setEditUntil(selectedCourse.available_until ?? '');
      setEditDiscussions(selectedCourse.discussions_enabled);
      setSettingsFeedback(null);
      void loadOutline();
    }
  }, [selectedCourse, loadOutline]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (selectedCourse) {
      void loadProgress();
    }
  }, [selectedCourse, lessons.length, loadProgress]);

  // Memoize teachers across renders.
  const teachers = useMemo(
    () =>
      members.filter((m) =>
        ['teacher', 'principal', 'academic_staff', 'institution_admin'].includes(m.role_key)
      ),
    [members]
  );

  const visibleTabs: readonly CourseTab[] = canManage
    ? ['lessons', 'assignments', 'discussions', 'manage']
    : ['lessons', 'assignments', 'discussions'];

  // Handles save settings event asynchronously.
  const handleSaveSettings = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedCourse || !canManage || !isConfigured) return;
    setSavingSettings(true);
    setSettingsFeedback(null);
    try {
      await updateLmsCourse(selectedCourse.id, {
        title: editTitle.trim(),
        description: editDesc.trim() || null,
        status: editStatus,
        available_from: editFrom || null,
        available_until: editUntil || null,
        discussions_enabled: editDiscussions,
      });
      setSelectedCourse({
        ...selectedCourse,
        title: editTitle.trim(),
        description: editDesc.trim() || null,
        status: editStatus,
        available_from: editFrom || null,
        available_until: editUntil || null,
        discussions_enabled: editDiscussions,
      });
      setSettingsFeedback({ tone: 'success', message: lmsT.common.savedSuccess });
      await loadCatalogue();
    } catch {
      setSettingsFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          {selectedCourse ? (
            <button
              type="button"
              onClick={() => {
                setSelectedCourse(null);
                setActiveTab('lessons');
              }}
              className="mb-1 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{lmsT.page.backToCatalogue}</span>
            </button>
          ) : null}
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--color-text)] sm:text-3xl">
            {selectedCourse ? selectedCourse.title : lmsT.page.title}
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] max-w-2xl">
            {selectedCourse
              ? selectedCourse.description || selectedCourse.code
              : lmsT.page.subtitle}
          </p>
          {activeInstitution && !selectedCourse ? (
            <p className="text-xs font-medium text-[var(--color-primary)]">
              {activeInstitution.name}
            </p>
          ) : null}
        </div>
        {isConfigured && activeInstitutionId ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadCatalogue()}
            disabled={loading}
          >
            <RefreshCw className="h-4 w-4 mr-1.5" aria-hidden="true" />
            {lmsT.common.refresh}
          </Button>
        ) : null}
      </div>

      {isConfigured && status === 'authenticated' && !profile ? (
        (() => {
          if (profileStatus === 'loading' || profileStatus === 'idle') {
            return (
              <AlertBanner tone="info" title={authT.guards.loadingProfile}>
                <span>{user?.email ?? ''}</span>
              </AlertBanner>
            );
          }
          const diag = resolveProfileErrorFeedback(
            profileError ?? {
              kind:
                profileStatus === 'missing'
                  ? profileSyncReason === 'missing_rpc'
                    ? 'missing_rpc'
                    : 'profile_not_found'
                  : profileSyncReason === 'permission_denied'
                    ? 'permission_denied'
                    : 'unknown',
            },
            authT
          );
          return (
            <AlertBanner tone={diag.tone} title={diag.title}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p>{diag.body}</p>
                  {diag.hint ? <p className="text-xs opacity-90">{diag.hint}</p> : null}
                  {diag.refCode ? <p className="font-mono text-xs opacity-80">{diag.refCode}</p> : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {!diag.requiresReauth ? (
                    <Button type="button" size="sm" onClick={() => void refreshProfile()}>
                      {profileStatus === 'missing'
                        ? authT.guards.syncProfileButton
                        : authT.guards.retryButton}
                    </Button>
                  ) : (
                    <Button type="button" size="sm" onClick={() => void signOut()}>
                      {authT.guards.signOutButton}
                    </Button>
                  )}
                </div>
              </div>
            </AlertBanner>
          );
        })()
      ) : isConfigured && !activeInstitutionId ? (
        <AlertBanner tone="info" title={lmsT.page.noInstitutionTitle}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{lmsT.page.noInstitutionBody}</span>
            <AppLink
              to="/dashboard/institutions"
              className="inline-flex min-h-[44px] items-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
            >
              {lmsT.page.openInstitutions}
            </AppLink>
          </div>
        </AlertBanner>
      ) : null}

      {loadError ? <AlertBanner tone="error">{loadError}</AlertBanner> : null}

      {!selectedCourse ? (
        <>
          <SurfaceCard className="flex items-start gap-3">
            <Lock
              className="mt-0.5 h-5 w-5 text-[var(--color-primary)] shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-[var(--color-text)]">
                {lmsT.storageNotice.title}
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {lmsT.storageNotice.body}
              </p>
            </div>
          </SurfaceCard>

          <CourseCatalogue
            institutionId={activeInstitutionId}
            currentUserId={user?.id ?? null}
            canManage={canManage}
            isConfigured={isConfigured}
            courses={courses}
            classes={classes}
            sections={sections}
            subjects={subjects}
            teachers={teachers}
            onSelectCourse={(course) => {
              setSelectedCourse(course);
              setActiveTab('lessons');
            }}
            onRefresh={loadCatalogue}
          />
        </>
      ) : (
        <div className="space-y-6">
          <div
            role="tablist"
            aria-label={lmsT.page.tabsLabel}
            className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3"
          >
            {visibleTabs.map((tab) => {
              const isSelected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab)}
                  className={[
                    'min-h-[44px] rounded-[var(--radius-md)] border px-4 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap',
                    isSelected
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]',
                  ].join(' ')}
                >
                  {lmsT.page.tabs[tab]}
                </button>
              );
            })}
          </div>

          <div role="tabpanel">
            {activeTab === 'lessons' ? (
              <LessonViewerPanel
                course={selectedCourse}
                currentUserId={user?.id ?? null}
                canManage={canManage}
                isConfigured={isConfigured}
                modules={modules}
                chapters={chapters}
                lessons={lessons}
                progressRows={progressRows}
                progressSummary={progressSummary}
                onRefreshOutline={loadOutline}
                onRefreshProgress={loadProgress}
              />
            ) : null}

            {activeTab === 'assignments' ? (
              <AssignmentsPanel
                course={selectedCourse}
                currentUserId={user?.id ?? null}
                canManage={canManage}
                isConfigured={isConfigured}
              />
            ) : null}

            {activeTab === 'discussions' ? (
              <DiscussionsPanel
                course={selectedCourse}
                currentUserId={user?.id ?? null}
                isConfigured={isConfigured}
              />
            ) : null}

            {activeTab === 'manage' && canManage ? (
              <SurfaceCard>
                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <h2 className="text-lg font-bold text-[var(--color-text)]">
                    {lmsT.page.tabs.manage}
                  </h2>
                  {settingsFeedback ? (
                    <AlertBanner tone={settingsFeedback.tone}>
                      {settingsFeedback.message}
                    </AlertBanner>
                  ) : null}
                  <TextInput
                    id="lms-edit-title"
                    label={lmsT.catalogue.courseTitleLabel}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                  />
                  <TextAreaInput
                    id="lms-edit-desc"
                    label={lmsT.catalogue.descriptionLabel}
                    rows={3}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="lms-edit-status"
                        className="text-sm font-medium text-[var(--color-text)]"
                      >
                        {lmsT.catalogue.filterStatusLabel}
                      </label>
                      <select
                        id="lms-edit-status"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as CourseStatus)}
                        className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text)] cursor-pointer"
                      >
                        <option value="draft">{lmsT.courseStatuses.draft}</option>
                        <option value="published">{lmsT.courseStatuses.published}</option>
                        <option value="archived">{lmsT.courseStatuses.archived}</option>
                      </select>
                    </div>
                    <TextInput
                      id="lms-edit-from"
                      label={lmsT.catalogue.availableFromLabel}
                      type="date"
                      value={editFrom}
                      onChange={(e) => setEditFrom(e.target.value)}
                    />
                    <TextInput
                      id="lms-edit-until"
                      label={lmsT.catalogue.availableUntilLabel}
                      type="date"
                      value={editUntil}
                      onChange={(e) => setEditUntil(e.target.value)}
                    />
                  </div>
                  <label className="flex min-h-[44px] items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editDiscussions}
                      onChange={(e) => setEditDiscussions(e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-primary)]"
                    />
                    <span>{lmsT.catalogue.discussionsToggleLabel}</span>
                  </label>
                  <Button type="submit" disabled={savingSettings}>
                    {savingSettings ? lmsT.common.saving : lmsT.common.save}
                  </Button>
                </form>
              </SurfaceCard>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
