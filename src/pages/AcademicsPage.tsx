// Module imports and dependencies.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, RefreshCw } from 'lucide-react';
import {
  AlertBanner,
  AppLink,
  Button,
  SurfaceCard,
  TextInput,
} from '../components';
import {
  AcademicReportsPanel,
  AttendancePanel,
  ClassesPanel,
  EnrollmentsPanel,
  SubjectsPanel,
  TimetablePanel,
} from '../features/academics';
import { useActiveInstitution } from '../hooks/useActiveInstitution';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getAcademicsTranslations } from '../locales/academics';
import {
  fetchAcademicClassesDetailed,
  fetchClassSections,
  fetchClassSubjects,
  fetchStudentEnrollmentsPage,
  fetchSubjects,
  fetchTimetableEntries,
  fetchTimetablePeriods,
  type AcademicClassDetailRecord,
} from '../services/academics';
import {
  fetchAcademicSessions,
  fetchInstitutionMembersPage,
} from '../services/institution';
import type {
  AcademicSessionRecord,
  AppRole,
  ClassSectionRecord,
  ClassSubjectRecord,
  InstitutionMemberRow,
  SubjectRecord,
  TimetableEntryRecord,
  TimetablePeriodRecord,
} from '../types';
import {
  formatDualDate,
  getNepalWeekdays,
  getTodayIsoDate,
} from '../utils/nepalDate';
import {
  canManageAcademicStructure,
  canManageAdmissions,
  canManageTimetable,
  canMarkAttendance,
} from '../utils/rbac';

/**
 * Type alias defining AcademicsTab.
 */
type AcademicsTab =
  | 'classes'
  | 'subjects'
  | 'enrollments'
  | 'attendance'
  | 'timetable'
  | 'reports';

/**
 * Module constant for all tabs.
 */
const ALL_TABS: readonly AcademicsTab[] = [
  'classes',
  'subjects',
  'enrollments',
  'attendance',
  'timetable',
  'reports',
];

/**
 * Role-aware Academic Management workspace uniting classes, subjects, admissions, attendance, timetables, and reports.
 */
export default function AcademicsPage() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const academicsT = getAcademicsTranslations(language);
  // Shared hooks for auth, active institution.
  const { status, profile, user } = useAuth();
  const { activeInstitutionId, activeInstitution } = useActiveInstitution();

  const isConfigured = status !== 'unconfigured';
  const role: AppRole = profile?.primary_role ?? 'student';

  const isAdminPreview = status === 'unconfigured';
  const allowManageClasses = isAdminPreview || canManageAcademicStructure(role);
  const allowManageSubjects = isAdminPreview || canManageAcademicStructure(role);
  const allowManageAdmissions = isAdminPreview || canManageAdmissions(role);
  const allowMarkAttendance = isAdminPreview || canMarkAttendance(role);
  const allowManageTimetable = isAdminPreview || canManageTimetable(role);

  // Memoize visible tabs across renders.
  const visibleTabs = useMemo<readonly AcademicsTab[]>(() => {
    if (isAdminPreview || canManageAcademicStructure(role) || role === 'accountant') {
      return ALL_TABS;
    }
    if (role === 'teacher') {
      return ['attendance', 'timetable', 'classes', 'subjects', 'reports'];
    }
    return ['attendance', 'timetable', 'reports'];
  }, [isAdminPreview, role]);

  // Component state for active tab, converter date.
  const [activeTab, setActiveTab] = useState<AcademicsTab>(() => visibleTabs[0] ?? 'classes');
  const [converterDate, setConverterDate] = useState(getTodayIsoDate());

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!visibleTabs.includes(activeTab)) {
      setActiveTab(visibleTabs[0] ?? 'attendance');
    }
  }, [visibleTabs, activeTab]);

  // Component state for sessions, classes, sections, subjects, class subjects, and 6 more.
  const [sessions, setSessions] = useState<AcademicSessionRecord[]>([]);
  const [classes, setClasses] = useState<AcademicClassDetailRecord[]>([]);
  const [sections, setSections] = useState<ClassSectionRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [classSubjects, setClassSubjects] = useState<ClassSubjectRecord[]>([]);
  const [members, setMembers] = useState<InstitutionMemberRow[]>([]);
  const [periods, setPeriods] = useState<TimetablePeriodRecord[]>([]);
  const [entries, setEntries] = useState<TimetableEntryRecord[]>([]);
  const [enrollmentCountsByClass, setEnrollmentCountsByClass] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Memoized callback for load workspace data.
  const loadWorkspaceData = useCallback(async () => {
    if (!isConfigured || !activeInstitutionId) {
      setSessions([]);
      setClasses([]);
      setSections([]);
      setSubjects([]);
      setClassSubjects([]);
      setMembers([]);
      setPeriods([]);
      setEntries([]);
      setEnrollmentCountsByClass({});
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const [
        sessionRows,
        classRows,
        sectionRows,
        subjectRows,
        csRows,
        memberPage,
        periodRows,
        entryRows,
        enrollPage,
      ] = await Promise.all([
        fetchAcademicSessions(activeInstitutionId),
        fetchAcademicClassesDetailed(activeInstitutionId),
        fetchClassSections(activeInstitutionId),
        fetchSubjects(activeInstitutionId),
        fetchClassSubjects(activeInstitutionId),
        fetchInstitutionMembersPage({
          institutionId: activeInstitutionId,
          page: 1,
          pageSize: 200,
        }).catch(() => ({ items: [], totalCount: 0, page: 1, pageSize: 200 })),
        fetchTimetablePeriods(activeInstitutionId),
        fetchTimetableEntries(activeInstitutionId),
        fetchStudentEnrollmentsPage({
          institutionId: activeInstitutionId,
          page: 1,
          pageSize: 500,
          status: 'active',
        }).catch(() => ({ items: [], totalCount: 0, page: 1, pageSize: 500 })),
      ]);

      setSessions(sessionRows);
      setClasses(classRows);
      setSections(sectionRows);
      setSubjects(subjectRows);
      setClassSubjects(csRows);
      setMembers(memberPage.items);
      setPeriods(periodRows);
      setEntries(entryRows);

      const counts: Record<string, number> = {};
      for (const enr of enrollPage.items) {
        counts[enr.class_id] = (counts[enr.class_id] ?? 0) + 1;
      }
      setEnrollmentCountsByClass(counts);
    } catch {
      setLoadError(academicsT.common.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [isConfigured, activeInstitutionId, academicsT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Memoize teachers across renders.
  const teachers = useMemo(
    () =>
      members.filter((m) =>
        ['teacher', 'principal', 'academic_staff', 'institution_admin'].includes(m.role_key)
      ),
    [members]
  );
  // Memoize students across renders.
  const students = useMemo(
    () => members.filter((m) => m.role_key === 'student'),
    [members]
  );

  // Memoize converter weekday across renders.
  const converterWeekday = useMemo(() => {
    const dt = new Date(`${converterDate}T00:00:00Z`);
    if (Number.isNaN(dt.getTime())) return '—';
    return getNepalWeekdays(language)[dt.getUTCDay()] ?? '—';
  }, [converterDate, language]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--color-text)] sm:text-3xl">
            {academicsT.page.title}
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] max-w-2xl">
            {academicsT.page.subtitle}
          </p>
          {activeInstitution ? (
            <p className="text-xs font-medium text-[var(--color-primary)]">
              {activeInstitution.name}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AppLink
            to="/dashboard/exams"
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] whitespace-nowrap"
          >
            {language === 'ne' ? 'परीक्षा र नतिजा' : 'Exams & Results'}
          </AppLink>
          {isConfigured && activeInstitutionId ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadWorkspaceData()}
              disabled={loading}
            >
              <RefreshCw className="h-4 w-4 mr-1.5" aria-hidden="true" />
              {academicsT.common.refresh}
            </Button>
          ) : null}
        </div>
      </div>

      {isConfigured && !activeInstitutionId ? (
        <AlertBanner tone="info" title={academicsT.page.noInstitutionTitle}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{academicsT.page.noInstitutionBody}</span>
            <AppLink
              to="/dashboard/institutions"
              className="inline-flex min-h-[44px] items-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
            >
              {academicsT.page.openInstitutions}
            </AppLink>
          </div>
        </AlertBanner>
      ) : null}

      {loadError ? <AlertBanner tone="error">{loadError}</AlertBanner> : null}

      {/* Dual BS/AD Calendar Utility available offline and online */}
      <SurfaceCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-5 w-5 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold text-[var(--color-text)]">
                {academicsT.common.bsDateConverterTitle}
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {academicsT.common.bsDateConverterSubtitle}
              </p>
            </div>
          </div>
          <div className="w-full sm:w-52">
            <TextInput
              id="p4-bs-converter-date"
              label={academicsT.common.adDateInputLabel}
              type="date"
              value={converterDate}
              onChange={(e) => setConverterDate(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 border-t border-[var(--color-border)] pt-3 sm:grid-cols-2">
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">{academicsT.common.convertedLabel}</p>
            <p className="font-semibold text-sm text-[var(--color-text)]">
              {formatDualDate(converterDate, language)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">{academicsT.common.nepaliWeekdayLabel}</p>
            <p className="font-semibold text-sm text-[var(--color-text)]">{converterWeekday}</p>
          </div>
        </div>
      </SurfaceCard>

      {/* Accessible tab bar */}
      <div
        role="tablist"
        aria-label={academicsT.page.tabsLabel}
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
              {academicsT.page.tabs[tab]}
            </button>
          );
        })}
      </div>

      {/* Active tab content */}
      <div role="tabpanel">
        {activeTab === 'classes' ? (
          <ClassesPanel
            institutionId={activeInstitutionId}
            canManage={allowManageClasses && isConfigured}
            isConfigured={isConfigured}
            sessions={sessions}
            classes={classes}
            sections={sections}
            teachers={teachers}
            enrollmentCountsByClass={enrollmentCountsByClass}
            onRefresh={loadWorkspaceData}
          />
        ) : null}

        {activeTab === 'subjects' ? (
          <SubjectsPanel
            institutionId={activeInstitutionId}
            canManage={allowManageSubjects && isConfigured}
            isConfigured={isConfigured}
            classes={classes}
            sections={sections}
            subjects={subjects}
            classSubjects={classSubjects}
            teachers={teachers}
            onRefresh={loadWorkspaceData}
          />
        ) : null}

        {activeTab === 'enrollments' ? (
          <EnrollmentsPanel
            institutionId={activeInstitutionId}
            canManage={allowManageAdmissions && isConfigured}
            isConfigured={isConfigured}
            sessions={sessions}
            classes={classes}
            sections={sections}
            students={students}
            onRefreshSummary={loadWorkspaceData}
          />
        ) : null}

        {activeTab === 'attendance' ? (
          <AttendancePanel
            institutionId={activeInstitutionId}
            currentUserId={user?.id ?? null}
            canMark={allowMarkAttendance && isConfigured}
            isConfigured={isConfigured}
            sessions={sessions}
            classes={classes}
            sections={sections}
            subjects={subjects}
          />
        ) : null}

        {activeTab === 'timetable' ? (
          <TimetablePanel
            institutionId={activeInstitutionId}
            canManage={allowManageTimetable && isConfigured}
            isConfigured={isConfigured}
            sessions={sessions}
            classes={classes}
            sections={sections}
            subjects={subjects}
            teachers={teachers}
            periods={periods}
            entries={entries}
            onRefresh={loadWorkspaceData}
          />
        ) : null}

        {activeTab === 'reports' ? (
          <AcademicReportsPanel
            institutionId={activeInstitutionId}
            isConfigured={isConfigured}
            classes={classes}
            subjects={subjects}
          />
        ) : null}
      </div>
    </div>
  );
}
