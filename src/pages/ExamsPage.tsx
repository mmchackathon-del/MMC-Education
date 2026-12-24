// Module imports and dependencies.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AlertBanner, AppLink, Button, SelectInput } from '../components';
import {
  ExamsSchedulePanel,
  GradingConfigPanel,
  MarksEntryPanel,
  PerformanceSummaryPanel,
  ReportCardPanel,
  ResultsApprovalPanel,
} from '../features/exams';
import { APP_ENV } from '../config/env';
import { useActiveInstitution } from '../hooks/useActiveInstitution';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getAuthTranslations } from '../locales/auth';
import { getExamsTranslations } from '../locales/exams';
import {
  fetchAcademicClassesDetailed,
  fetchClassSections,
  fetchSubjects,
  type AcademicClassDetailRecord,
} from '../services/academics';
import {
  fetchExaminations,
  fetchExamSchedules,
  fetchGradingConfigs,
} from '../services/exams';
import { fetchAcademicSessions } from '../services/institution';
import type {
  AcademicSessionRecord,
  AppRole,
  ClassSectionRecord,
  ExaminationRecord,
  ExamScheduleRecord,
  GradeBoundaryRecord,
  GradingConfigRecord,
  SubjectRecord,
} from '../types';
import { resolveProfileErrorFeedback } from '../utils/authIdentity';
import {
  canApproveExamResults,
  canEnterExamMarks,
  canManageExams,
  canManageGradingConfig,
} from '../utils/rbac';

/**
 * Type alias defining ExamTab.
 */
type ExamTab =
  | 'exams'
  | 'marks'
  | 'grading'
  | 'results'
  | 'reportCards'
  | 'performance';

/**
 * Module constant for admin tabs.
 */
const ADMIN_TABS: readonly ExamTab[] = [
  'exams',
  'marks',
  'grading',
  'results',
  'reportCards',
  'performance',
];

/**
 * Role-aware Examination and Results Management workspace uniting schedules, marks entry, grading rules, results, and report cards.
 */
export default function ExamsPage() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const examsT = getExamsTranslations(language);
  const authT = getAuthTranslations(language);
  // Shared hooks for auth, active institution.
  const { status, profileStatus, profileSyncReason, profileError, profile, user, refreshProfile, signOut } =
    useAuth();
  const { activeInstitutionId, activeInstitution } = useActiveInstitution();

  const isConfigured = status !== 'unconfigured';
  const role: AppRole = profile?.primary_role ?? 'student';
  const isPreview = APP_ENV.allowDemoMode && status === 'unconfigured';

  const allowManageExams = isPreview || (Boolean(profile) && canManageExams(role));
  const allowEnterMarks = isPreview || (Boolean(profile) && canEnterExamMarks(role));
  const allowApprove = isPreview || (Boolean(profile) && canApproveExamResults(role));
  const allowManageGrading = isPreview || (Boolean(profile) && canManageGradingConfig(role));

  // Memoize visible tabs across renders.
  const visibleTabs = useMemo<readonly ExamTab[]>(() => {
    if (isPreview || canManageExams(role)) {
      return ADMIN_TABS;
    }
    if (role === 'teacher') {
      return ['marks', 'exams', 'results', 'reportCards', 'performance'];
    }
    return ['reportCards', 'exams', 'performance'];
  }, [isPreview, role]);

  // Component state for active tab, exams, selected exam id, schedules, sessions, and 7 more.
  const [activeTab, setActiveTab] = useState<ExamTab>(() => visibleTabs[0] ?? 'exams');
  const [exams, setExams] = useState<ExaminationRecord[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [schedules, setSchedules] = useState<ExamScheduleRecord[]>([]);
  const [sessions, setSessions] = useState<AcademicSessionRecord[]>([]);
  const [gradingConfigs, setGradingConfigs] = useState<GradingConfigRecord[]>([]);
  const [gradeBoundaries, setGradeBoundaries] = useState<GradeBoundaryRecord[]>([]);
  const [classes, setClasses] = useState<AcademicClassDetailRecord[]>([]);
  const [sections, setSections] = useState<ClassSectionRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!visibleTabs.includes(activeTab)) {
      setActiveTab(visibleTabs[0] ?? 'reportCards');
    }
  }, [visibleTabs, activeTab]);

  // Memoized callback for load workspace.
  const loadWorkspace = useCallback(async () => {
    if (!isConfigured || !activeInstitutionId || !profile) {
      setExams([]);
      setSchedules([]);
      setSessions([]);
      setGradingConfigs([]);
      setGradeBoundaries([]);
      setClasses([]);
      setSections([]);
      setSubjects([]);
      setLoadError(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [examRes, sessionRes, gradingRes, classRes, sectionRes, subjectRes] =
        await Promise.allSettled([
          fetchExaminations(activeInstitutionId),
          fetchAcademicSessions(activeInstitutionId),
          fetchGradingConfigs(activeInstitutionId),
          fetchAcademicClassesDetailed(activeInstitutionId),
          fetchClassSections(activeInstitutionId),
          fetchSubjects(activeInstitutionId),
        ]);
      const examRows = examRes.status === 'fulfilled' ? examRes.value : [];
      setExams(examRows);
      setSessions(sessionRes.status === 'fulfilled' ? sessionRes.value : []);
      setGradingConfigs(gradingRes.status === 'fulfilled' ? gradingRes.value.configs : []);
      setGradeBoundaries(gradingRes.status === 'fulfilled' ? gradingRes.value.boundaries : []);
      setClasses(classRes.status === 'fulfilled' ? classRes.value : []);
      setSections(sectionRes.status === 'fulfilled' ? sectionRes.value : []);
      setSubjects(subjectRes.status === 'fulfilled' ? subjectRes.value : []);
      setSelectedExamId((prev) =>
        examRows.some((e) => e.id === prev) ? prev : examRows[0]?.id ?? ''
      );
      if (examRes.status === 'rejected' && classRes.status === 'rejected') {
        setLoadError(examsT.common.errorGeneric);
      }
    } finally {
      setLoading(false);
    }
  }, [isConfigured, activeInstitutionId, profile, examsT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const selectedExam = exams.find((e) => e.id === selectedExamId) ?? null;

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!isConfigured || !selectedExam) {
      setSchedules([]);
      return;
    }
    let active = true;
    fetchExamSchedules(selectedExam.id)
      .then((rows) => {
        if (active) setSchedules(rows);
      })
      .catch(() => {
        if (active) {
          setSchedules([]);
          setLoadError(examsT.common.errorGeneric);
        }
      });
    return () => {
      active = false;
    };
  }, [isConfigured, selectedExam, examsT.common.errorGeneric]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--color-text)] sm:text-3xl">
            {examsT.page.title}
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] max-w-2xl">
            {examsT.page.subtitle}
          </p>
          {activeInstitution ? (
            <p className="text-xs font-medium text-[var(--color-primary)]">
              {activeInstitution.name}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {isConfigured && exams.length > 0 ? (
            <div className="w-64">
              <SelectInput
                id="p6-active-exam-switcher"
                label={examsT.exams.selectExamLabel}
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                options={exams.map((e) => ({
                  value: e.id,
                  label: `${e.name} (${examsT.examStatuses[e.status]})`,
                }))}
              />
            </div>
          ) : null}
          {isConfigured && activeInstitutionId ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => void loadWorkspace()}
            >
              <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {examsT.common.refresh}
            </Button>
          ) : null}
        </div>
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
        <AlertBanner tone="info" title={examsT.page.noInstitutionTitle}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{examsT.page.noInstitutionBody}</span>
            <AppLink
              to="/dashboard/institutions"
              className="inline-flex min-h-[44px] items-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
            >
              {examsT.page.openInstitutions}
            </AppLink>
          </div>
        </AlertBanner>
      ) : null}

      {loadError ? <AlertBanner tone="error">{loadError}</AlertBanner> : null}

      {/* Accessible tab navigation */}
      <div
        role="tablist"
        aria-label={examsT.page.tabsLabel}
        className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3 print:hidden"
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
              {examsT.page.tabs[tab]}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {activeTab === 'exams' ? (
          <ExamsSchedulePanel
            institutionId={activeInstitutionId}
            currentUserId={user?.id ?? null}
            canManage={allowManageExams && isConfigured}
            isConfigured={isConfigured}
            exams={exams}
            selectedExam={selectedExam}
            schedules={schedules}
            sessions={sessions}
            gradingConfigs={gradingConfigs}
            classes={classes}
            sections={sections}
            subjects={subjects}
            onSelectExam={setSelectedExamId}
            onRefresh={loadWorkspace}
          />
        ) : null}

        {activeTab === 'marks' ? (
          <MarksEntryPanel
            institutionId={activeInstitutionId}
            canEnter={allowEnterMarks && isConfigured}
            isConfigured={isConfigured}
            selectedExam={selectedExam}
            schedules={schedules}
            classes={classes}
            subjects={subjects}
            onRefresh={loadWorkspace}
          />
        ) : null}

        {activeTab === 'grading' ? (
          <GradingConfigPanel
            institutionId={activeInstitutionId}
            currentUserId={user?.id ?? null}
            canManage={allowManageGrading && isConfigured}
            isConfigured={isConfigured}
            gradingConfigs={gradingConfigs}
            gradeBoundaries={gradeBoundaries}
            onRefresh={loadWorkspace}
          />
        ) : null}

        {activeTab === 'results' ? (
          <ResultsApprovalPanel
            canManage={allowManageExams && isConfigured}
            canApprove={allowApprove && isConfigured}
            isConfigured={isConfigured}
            selectedExam={selectedExam}
            classes={classes}
            onRefresh={loadWorkspace}
          />
        ) : null}

        {activeTab === 'reportCards' ? (
          <ReportCardPanel
            isConfigured={isConfigured}
            institution={activeInstitution}
            selectedExam={selectedExam}
            schedules={schedules}
            classes={classes}
            subjects={subjects}
            gradingConfigs={gradingConfigs}
            gradeBoundaries={gradeBoundaries}
          />
        ) : null}

        {activeTab === 'performance' ? (
          <PerformanceSummaryPanel
            isConfigured={isConfigured}
            selectedExam={selectedExam}
          />
        ) : null}
      </div>
    </div>
  );
}
