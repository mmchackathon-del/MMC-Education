// Module imports and dependencies.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  AlertBanner,
  AppLink,
  Button,
  SectionHeading,
  SelectInput,
  SurfaceCard,
  TextInput,
} from '../components';
import { ActivityFeed, PaginationBar } from '../components/dashboard';
import { ALL_ROLES } from '../config/roles';
import { InstitutionForm } from '../features/institutions/InstitutionForm';
import { useActiveInstitution } from '../hooks/useActiveInstitution';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useRouter } from '../hooks/useRouter';
import { getWorkspaceTranslations } from '../locales/workspace';
import { fetchActivityLogsPage } from '../services/dashboard';
import {
  assignInstitutionMemberByEmail,
  createAcademicClass,
  createAcademicSession,
  createDepartment,
  fetchAcademicClasses,
  fetchAcademicSessions,
  fetchDepartments,
  fetchInstitutionById,
  fetchInstitutionMembersPage,
  fetchInstitutionSettings,
  setCurrentAcademicSession,
  updateInstitutionProfile,
  updateMembershipStatus,
  upsertInstitutionSettings,
} from '../services/institution';
import type {
  AcademicClassRecord,
  AcademicSessionRecord,
  ActivityLogRecord,
  AppRole,
  AttendanceMode,
  CalendarSystem,
  DepartmentRecord,
  GradingScale,
  InstitutionDetailRecord,
  InstitutionFormPayload,
  InstitutionMemberRow,
  InstitutionSettingsRecord,
  MembershipStatus,
} from '../types';
import {
  validateAcademicClass,
  validateAcademicSession,
  validateDepartment,
} from '../utils/institutionValidation';
import {
  canAssignRole,
  canManageAcademicStructure,
  canManageInstitutionProfile,
  canManageInstitutionUsers,
  getRoleLabel,
} from '../utils/rbac';

/**
 * Type alias defining TabKey.
 */
type TabKey =
  | 'profile'
  | 'settings'
  | 'sessions'
  | 'departments'
  | 'classes'
  | 'staff'
  | 'activity';

/**
 * Module constant for staff page size.
 */
const STAFF_PAGE_SIZE = 10;

/**
 * Tabbed institution management console covering profile, settings, sessions, departments, classes, staff, and activity.
 */
export function InstitutionDetailPage() {
  // Shared hooks for language, auth, active institution.
  const { language } = useLanguage();
  const { search } = useRouter();
  const { profile: userProfile } = useAuth();
  const { refreshInstitutions } = useActiveInstitution();
  const workspaceT = getWorkspaceTranslations(language);

  const institutionId = new URLSearchParams(search).get('id') ?? '';

  const actorRole: AppRole = userProfile?.primary_role ?? 'student';
  const canEditProfile = canManageInstitutionProfile(actorRole);
  const canEditStructure = canManageAcademicStructure(actorRole);
  const canEditStaff = canManageInstitutionUsers(actorRole);

  // Component state for tab, institution, settings, sessions, departments, and 7 more.
  const [tab, setTab] = useState<TabKey>('profile');
  const [institution, setInstitution] = useState<InstitutionDetailRecord | null>(null);
  const [settings, setSettings] = useState<InstitutionSettingsRecord | null>(null);
  const [sessions, setSessions] = useState<AcademicSessionRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [classes, setClasses] = useState<AcademicClassRecord[]>([]);
  const [members, setMembers] = useState<InstitutionMemberRow[]>([]);
  const [membersTotal, setMembersTotal] = useState(0);
  const [membersPage, setMembersPage] = useState(1);
  const [activity, setActivity] = useState<ActivityLogRecord[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityPage, setActivityPage] = useState(1);

  // Component state for loading, saving, feedback.
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  // Sub-form state for sessions, departments, classes, and staff.
  const [sessionName, setSessionName] = useState('');
  const [sessionCal, setSessionCal] = useState<CalendarSystem>('bs');
  const [sessionStart, setSessionStart] = useState('');
  const [sessionEnd, setSessionEnd] = useState('');
  const [sessionCurrent, setSessionCurrent] = useState(false);

  // Component state for dept name, dept code, dept desc.
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptDesc, setDeptDesc] = useState('');

  // Component state for class name, grade level, section, capacity, class dept id, and 1 more.
  const [className, setClassName] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [section, setSection] = useState('A');
  const [capacity, setCapacity] = useState('40');
  const [classDeptId, setClassDeptId] = useState('');
  const [classSessionId, setClassSessionId] = useState('');

  // Component state for staff email, staff role.
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<AppRole>('teacher');

  // Memoized callback for load core.
  const loadCore = useCallback(async () => {
    if (!institutionId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [instRow, settingsRow, sessionList, deptList, classList] = await Promise.all([
        fetchInstitutionById(institutionId),
        fetchInstitutionSettings(institutionId),
        fetchAcademicSessions(institutionId),
        fetchDepartments(institutionId),
        fetchAcademicClasses(institutionId),
      ]);
      setInstitution(instRow);
      setSettings(
        settingsRow ?? {
          institution_id: institutionId,
          calendar_system: 'bs',
          default_language: 'ne',
          academic_year_start_month: 1,
          grading_scale: 'gpa_4',
          attendance_mode: 'daily',
          timezone: 'Asia/Kathmandu',
          allow_self_registration: false,
          notification_email: instRow?.email ?? null,
        }
      );
      setSessions(sessionList);
      setDepartments(deptList);
      setClasses(classList);
    } catch {
      setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
    } finally {
      setLoading(false);
    }
  }, [institutionId, workspaceT.institutions.actionError]);

  // Memoized callback for load members.
  const loadMembers = useCallback(async () => {
    if (!institutionId) return;
    try {
      const res = await fetchInstitutionMembersPage({
        institutionId,
        page: membersPage,
        pageSize: STAFF_PAGE_SIZE,
      });
      setMembers(res.items);
      setMembersTotal(res.totalCount);
    } catch {
      setMembers([]);
      setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
    }
  }, [institutionId, membersPage, workspaceT.institutions.actionError]);

  // Memoized callback for load activity.
  const loadActivity = useCallback(async () => {
    if (!institutionId) return;
    try {
      const res = await fetchActivityLogsPage({
        institutionId,
        page: activityPage,
        pageSize: STAFF_PAGE_SIZE,
      });
      setActivity(res.items);
      setActivityTotal(res.totalCount);
    } catch {
      setActivity([]);
      setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
    }
  }, [institutionId, activityPage, workspaceT.institutions.actionError]);

  // Reset pagination and transient feedback whenever the selected institution changes.
  useEffect(() => {
    setMembersPage(1);
    setActivityPage(1);
    setFeedback(null);
  }, [institutionId]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadCore();
  }, [loadCore]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (tab === 'staff') {
      void loadMembers();
    } else if (tab === 'activity') {
      void loadActivity();
    }
  }, [tab, loadMembers, loadActivity]);

  if (!institutionId || (!loading && !institution)) {
    return (
      <SurfaceCard className="max-w-xl space-y-4">
        <AlertBanner tone="warning">{workspaceT.institutions.detailNotFound}</AlertBanner>
        <AppLink
          to="/dashboard/institutions"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-4 text-sm font-medium text-[var(--color-text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{workspaceT.common.backToList}</span>
        </AppLink>
      </SurfaceCard>
    );
  }

  // Handles profile save event asynchronously.
  const handleProfileSave = async (payload: InstitutionFormPayload) => {
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await updateInstitutionProfile(institutionId, payload);
      setInstitution(updated);
      setFeedback({ tone: 'success', text: workspaceT.institutions.updateSuccess });
      await refreshInstitutions();
    } catch {
      setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
    } finally {
      setSaving(false);
    }
  };

  // Handles settings save event asynchronously.
  const handleSettingsSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await upsertInstitutionSettings(settings);
      setSettings(saved);
      setFeedback({ tone: 'success', text: workspaceT.institutions.settingsFields.savedSuccess });
    } catch {
      setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
    } finally {
      setSaving(false);
    }
  };

  // Handles add session event asynchronously.
  const handleAddSession = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    const errs = validateAcademicSession({
      name: sessionName,
      start_date: sessionStart,
      end_date: sessionEnd,
    });
    const firstErr = Object.values(errs)[0];
    if (firstErr) {
      setFeedback({
        tone: 'error',
        text: workspaceT.institutions.errors[firstErr as keyof typeof workspaceT.institutions.errors],
      });
      return;
    }
    try {
      await createAcademicSession({
        institution_id: institutionId,
        name: sessionName,
        calendar_system: sessionCal,
        start_date: sessionStart,
        end_date: sessionEnd,
        is_current: sessionCurrent,
        status: sessionCurrent ? 'active' : 'planned',
      });
      setSessionName('');
      setSessionStart('');
      setSessionEnd('');
      setSessionCurrent(false);
      setFeedback({ tone: 'success', text: workspaceT.institutions.sessions.created });
      await loadCore();
    } catch {
      setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
    }
  };

  // Handles add department event asynchronously.
  const handleAddDepartment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    const errs = validateDepartment({ name: deptName, code: deptCode });
    const firstErr = Object.values(errs)[0];
    if (firstErr) {
      setFeedback({
        tone: 'error',
        text: workspaceT.institutions.errors[firstErr as keyof typeof workspaceT.institutions.errors],
      });
      return;
    }
    try {
      await createDepartment({
        institution_id: institutionId,
        name: deptName,
        code: deptCode,
        description: deptDesc || null,
      });
      setDeptName('');
      setDeptCode('');
      setDeptDesc('');
      setFeedback({ tone: 'success', text: workspaceT.institutions.departments.created });
      await loadCore();
    } catch {
      setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
    }
  };

  // Handles add class event asynchronously.
  const handleAddClass = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    const capNum = Number(capacity);
    const errs = validateAcademicClass({
      name: className,
      grade_level: gradeLevel,
      capacity: capNum,
    });
    const firstErr = Object.values(errs)[0];
    if (firstErr) {
      setFeedback({
        tone: 'error',
        text: workspaceT.institutions.errors[firstErr as keyof typeof workspaceT.institutions.errors],
      });
      return;
    }
    try {
      await createAcademicClass({
        institution_id: institutionId,
        name: className,
        grade_level: gradeLevel,
        section,
        capacity: capNum,
        department_id: classDeptId || null,
        session_id: classSessionId || null,
      });
      setClassName('');
      setGradeLevel('');
      setSection('A');
      setCapacity('40');
      setFeedback({ tone: 'success', text: workspaceT.institutions.classes.created });
      await loadCore();
    } catch {
      setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
    }
  };

  // Handles add staff event asynchronously.
  const handleAddStaff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    if (!canAssignRole(actorRole, staffRole)) {
      setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
      return;
    }
    try {
      await assignInstitutionMemberByEmail({
        institutionId,
        email: staffEmail,
        roleKey: staffRole,
      });
      setStaffEmail('');
      setFeedback({ tone: 'success', text: workspaceT.institutions.staff.addedSuccess });
      await loadMembers();
    } catch {
      setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
    }
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'profile', label: workspaceT.institutions.tabs.profile },
    { key: 'settings', label: workspaceT.institutions.tabs.settings },
    { key: 'sessions', label: workspaceT.institutions.tabs.sessions },
    { key: 'departments', label: workspaceT.institutions.tabs.departments },
    { key: 'classes', label: workspaceT.institutions.tabs.classes },
    { key: 'staff', label: workspaceT.institutions.tabs.staff },
    { key: 'activity', label: workspaceT.institutions.tabs.activity },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SectionHeading
          as="h1"
          title={institution?.name ?? workspaceT.common.loading}
          subtitle={institution ? `${institution.code} · ${institution.district}, ${institution.province}` : undefined}
        />
        <AppLink
          to="/dashboard/institutions"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{workspaceT.common.backToList}</span>
        </AppLink>
      </div>

      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.text}</AlertBanner> : null}

      <div
        role="tablist"
        aria-label={workspaceT.institutions.title}
        className="flex flex-wrap gap-1 border-b border-[var(--color-border)] pb-2"
      >
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(item.key);
                setFeedback(null);
              }}
              className={[
                'min-h-[44px] rounded-[var(--radius-md)] px-4 text-sm font-medium cursor-pointer transition-colors whitespace-nowrap',
                active
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]',
              ].join(' ')}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <SurfaceCard className="p-8 text-sm text-[var(--color-text-secondary)]">
          {workspaceT.common.loading}
        </SurfaceCard>
      ) : null}

      {!loading && tab === 'profile' && institution ? (
        <SurfaceCard className="space-y-4">
          {!canEditProfile ? (
            <AlertBanner tone="info">{workspaceT.institutions.readOnlyHint}</AlertBanner>
          ) : null}
          <InstitutionForm
            mode="edit"
            readOnly={!canEditProfile}
            submitting={saving}
            initialValues={institution}
            onSubmit={handleProfileSave}
          />
        </SurfaceCard>
      ) : null}

      {!loading && tab === 'settings' && settings ? (
        <SurfaceCard>
          <form onSubmit={handleSettingsSave} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SelectInput
                id="set-cal"
                label={workspaceT.institutions.settingsFields.calendarSystem}
                value={settings.calendar_system}
                disabled={!canEditStructure}
                onChange={(e) =>
                  setSettings({ ...settings, calendar_system: e.target.value as CalendarSystem })
                }
                options={[
                  { value: 'bs', label: workspaceT.institutions.settingsFields.calendarBs },
                  { value: 'ad', label: workspaceT.institutions.settingsFields.calendarAd },
                ]}
              />
              <SelectInput
                id="set-lang"
                label={workspaceT.institutions.settingsFields.defaultLanguage}
                value={settings.default_language}
                disabled={!canEditStructure}
                onChange={(e) =>
                  setSettings({ ...settings, default_language: e.target.value as 'en' | 'ne' })
                }
                options={[
                  { value: 'ne', label: 'नेपाली (ne)' },
                  { value: 'en', label: 'English (en)' },
                ]}
              />
              <SelectInput
                id="set-grading"
                label={workspaceT.institutions.settingsFields.gradingScale}
                value={settings.grading_scale}
                disabled={!canEditStructure}
                onChange={(e) =>
                  setSettings({ ...settings, grading_scale: e.target.value as GradingScale })
                }
                options={[
                  { value: 'gpa_4', label: workspaceT.institutions.settingsFields.gradingGpa },
                  { value: 'percentage', label: workspaceT.institutions.settingsFields.gradingPercentage },
                  { value: 'letter', label: workspaceT.institutions.settingsFields.gradingLetter },
                ]}
              />
              <SelectInput
                id="set-att"
                label={workspaceT.institutions.settingsFields.attendanceMode}
                value={settings.attendance_mode}
                disabled={!canEditStructure}
                onChange={(e) =>
                  setSettings({ ...settings, attendance_mode: e.target.value as AttendanceMode })
                }
                options={[
                  { value: 'daily', label: workspaceT.institutions.settingsFields.attendanceDaily },
                  { value: 'period', label: workspaceT.institutions.settingsFields.attendancePeriod },
                ]}
              />
              <TextInput
                id="set-month"
                type="number"
                min={1}
                max={12}
                label={workspaceT.institutions.settingsFields.academicStartMonth}
                value={String(settings.academic_year_start_month)}
                disabled={!canEditStructure}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    academic_year_start_month: Math.min(12, Math.max(1, Number(e.target.value) || 1)),
                  })
                }
              />
              <TextInput
                id="set-tz"
                label={workspaceT.institutions.settingsFields.timezone}
                value={settings.timezone}
                disabled={!canEditStructure}
                onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
              />
              <div className="md:col-span-2">
                <TextInput
                  id="set-email"
                  type="email"
                  label={workspaceT.institutions.settingsFields.notificationEmail}
                  value={settings.notification_email ?? ''}
                  disabled={!canEditStructure}
                  onChange={(e) =>
                    setSettings({ ...settings, notification_email: e.target.value || null })
                  }
                />
              </div>
              <label className="md:col-span-2 flex min-h-[44px] items-center gap-2.5 text-sm text-[var(--color-text)]">
                <input
                  type="checkbox"
                  checked={settings.allow_self_registration}
                  disabled={!canEditStructure}
                  onChange={(e) =>
                    setSettings({ ...settings, allow_self_registration: e.target.checked })
                  }
                  className="h-4 w-4"
                />
                <span>{workspaceT.institutions.settingsFields.allowSelfReg}</span>
              </label>
            </div>
            {canEditStructure ? (
              <Button type="submit" disabled={saving}>
                {saving ? workspaceT.common.saving : workspaceT.common.save}
              </Button>
            ) : null}
          </form>
        </SurfaceCard>
      ) : null}

      {!loading && tab === 'sessions' ? (
        <SurfaceCard className="space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[var(--color-text)]">
              {workspaceT.institutions.sessions.title}
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {workspaceT.institutions.sessions.subtitle}
            </p>
          </div>
          {canEditStructure ? (
            <form onSubmit={handleAddSession} className="grid grid-cols-1 gap-4 md:grid-cols-4 md:items-end">
              <TextInput
                id="sess-name"
                label={workspaceT.institutions.sessions.nameLabel}
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                required
              />
              <SelectInput
                id="sess-cal"
                label={workspaceT.institutions.sessions.calendarLabel}
                value={sessionCal}
                onChange={(e) => setSessionCal(e.target.value as CalendarSystem)}
                options={[
                  { value: 'bs', label: 'BS' },
                  { value: 'ad', label: 'AD' },
                ]}
              />
              <TextInput
                id="sess-start"
                type="date"
                label={workspaceT.institutions.sessions.startDateLabel}
                value={sessionStart}
                onChange={(e) => setSessionStart(e.target.value)}
                required
              />
              <TextInput
                id="sess-end"
                type="date"
                label={workspaceT.institutions.sessions.endDateLabel}
                value={sessionEnd}
                onChange={(e) => setSessionEnd(e.target.value)}
                required
              />
              <label className="md:col-span-3 flex min-h-[44px] items-center gap-2 text-sm text-[var(--color-text)]">
                <input
                  type="checkbox"
                  checked={sessionCurrent}
                  onChange={(e) => setSessionCurrent(e.target.checked)}
                />
                <span>{workspaceT.institutions.sessions.setCurrentLabel}</span>
              </label>
              <Button type="submit">{workspaceT.institutions.sessions.addButton}</Button>
            </form>
          ) : null}

          {sessions.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">{workspaceT.institutions.sessions.empty}</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
              {sessions.map((s) => (
                <li key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold text-[var(--color-text)]">
                      {s.name} {s.is_current ? `· ${workspaceT.common.current}` : ''}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {s.start_date} – {s.end_date} ({s.calendar_system.toUpperCase()})
                    </p>
                  </div>
                  {canEditStructure && !s.is_current ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={async () => {
                        try {
                          await setCurrentAcademicSession(s.id);
                          setFeedback({ tone: 'success', text: workspaceT.institutions.sessions.markedCurrent });
                          await loadCore();
                        } catch {
                          setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
                        }
                      }}
                    >
                      {workspaceT.institutions.sessions.setCurrentLabel}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      ) : null}

      {!loading && tab === 'departments' ? (
        <SurfaceCard className="space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[var(--color-text)]">
              {workspaceT.institutions.departments.title}
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {workspaceT.institutions.departments.subtitle}
            </p>
          </div>
          {canEditStructure ? (
            <form onSubmit={handleAddDepartment} className="grid grid-cols-1 gap-4 md:grid-cols-4 md:items-end">
              <TextInput
                id="dept-name"
                label={workspaceT.institutions.departments.nameLabel}
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                required
              />
              <TextInput
                id="dept-code"
                label={workspaceT.institutions.departments.codeLabel}
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value.toUpperCase())}
                required
              />
              <TextInput
                id="dept-desc"
                label={workspaceT.institutions.departments.descriptionLabel}
                value={deptDesc}
                onChange={(e) => setDeptDesc(e.target.value)}
              />
              <Button type="submit">{workspaceT.institutions.departments.addButton}</Button>
            </form>
          ) : null}
          {departments.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">{workspaceT.institutions.departments.empty}</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
              {departments.map((d) => (
                <li key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-semibold text-[var(--color-text)]">{d.name}</p>
                    {d.description ? (
                      <p className="text-xs text-[var(--color-text-muted)]">{d.description}</p>
                    ) : null}
                  </div>
                  <span className="font-mono text-xs text-[var(--color-text-secondary)]">{d.code}</span>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      ) : null}

      {!loading && tab === 'classes' ? (
        <SurfaceCard className="space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[var(--color-text)]">
              {workspaceT.institutions.classes.title}
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {workspaceT.institutions.classes.subtitle}
            </p>
          </div>
          {canEditStructure ? (
            <form onSubmit={handleAddClass} className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-end">
              <TextInput
                id="cls-name"
                label={workspaceT.institutions.classes.nameLabel}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                required
              />
              <TextInput
                id="cls-grade"
                label={workspaceT.institutions.classes.gradeLabel}
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                required
              />
              <TextInput
                id="cls-sec"
                label={workspaceT.institutions.classes.sectionLabel}
                value={section}
                onChange={(e) => setSection(e.target.value)}
              />
              <TextInput
                id="cls-cap"
                type="number"
                min={1}
                max={500}
                label={workspaceT.institutions.classes.capacityLabel}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
              />
              <SelectInput
                id="cls-dept"
                label={workspaceT.institutions.classes.departmentLabel}
                value={classDeptId}
                onChange={(e) => setClassDeptId(e.target.value)}
                options={[
                  { value: '', label: workspaceT.institutions.classes.noneOption },
                  ...departments.map((d) => ({ value: d.id, label: d.name })),
                ]}
              />
              <SelectInput
                id="cls-sess"
                label={workspaceT.institutions.classes.sessionLabel}
                value={classSessionId}
                onChange={(e) => setClassSessionId(e.target.value)}
                options={[
                  { value: '', label: workspaceT.institutions.classes.noneOption },
                  ...sessions.map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
              <div className="md:col-span-3">
                <Button type="submit">{workspaceT.institutions.classes.addButton}</Button>
              </div>
            </form>
          ) : null}
          {classes.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">{workspaceT.institutions.classes.empty}</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
              {classes.map((c) => (
                <li key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--color-text)]">
                    {c.name} ({c.section})
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] tabular-nums-strict">
                    {workspaceT.institutions.classes.gradeLabel}: {c.grade_level} · {c.capacity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      ) : null}

      {!loading && tab === 'staff' ? (
        <SurfaceCard className="p-0 overflow-hidden">
          <div className="p-5 space-y-4 border-b border-[var(--color-border)]">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[var(--color-text)]">
                {workspaceT.institutions.staff.title}
              </h2>
              <p className="text-sm text-[var(--color-text-secondary)]">
                {workspaceT.institutions.staff.subtitle}
              </p>
            </div>
            {canEditStaff ? (
              <form onSubmit={handleAddStaff} className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-end">
                <TextInput
                  id="staff-email"
                  type="email"
                  label={workspaceT.institutions.staff.emailLabel}
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  required
                />
                <SelectInput
                  id="staff-role"
                  label={workspaceT.institutions.staff.roleLabel}
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as AppRole)}
                  options={ALL_ROLES.filter((r) => canAssignRole(actorRole, r)).map((r) => ({
                    value: r,
                    label: getRoleLabel(r, language),
                  }))}
                />
                <Button type="submit">{workspaceT.institutions.staff.addButton}</Button>
              </form>
            ) : null}
          </div>
          {members.length === 0 ? (
            <p className="p-8 text-sm text-[var(--color-text-muted)]">{workspaceT.institutions.staff.empty}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-text-secondary)]">
                    <th className="px-5 py-3.5">{workspaceT.institutions.staff.tableHeaders.member}</th>
                    <th className="px-5 py-3.5">{workspaceT.institutions.staff.tableHeaders.role}</th>
                    <th className="px-5 py-3.5">{workspaceT.institutions.staff.tableHeaders.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[var(--color-text)]">
                          {m.profile?.full_name ?? m.user_id}
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)]">{m.profile?.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[var(--color-text-secondary)]">
                        {getRoleLabel(m.role_key, language)}
                      </td>
                      <td className="px-5 py-3.5">
                        {canEditStaff ? (
                          <select
                            aria-label={`${workspaceT.institutions.staff.tableHeaders.status}: ${m.profile?.full_name ?? m.user_id}`}
                            value={m.status}
                            onChange={async (e) => {
                              try {
                                await updateMembershipStatus(
                                  m.id,
                                  e.target.value as MembershipStatus
                                );
                                setFeedback({
                                  tone: 'success',
                                  text: workspaceT.institutions.staff.statusUpdated,
                                });
                                await loadMembers();
                              } catch {
                                setFeedback({ tone: 'error', text: workspaceT.institutions.actionError });
                              }
                            }}
                            className="min-h-[44px] rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-xs text-[var(--color-text)] cursor-pointer"
                          >
                            <option value="active">{workspaceT.common.active}</option>
                            <option value="invited">{workspaceT.common.planned}</option>
                            <option value="inactive">{workspaceT.common.inactive}</option>
                          </select>
                        ) : (
                          <span className="text-xs text-[var(--color-text-secondary)]">{m.status}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <PaginationBar
            totalCount={membersTotal}
            page={membersPage}
            pageSize={STAFF_PAGE_SIZE}
            onPageChange={setMembersPage}
          />
        </SurfaceCard>
      ) : null}

      {!loading && tab === 'activity' ? (
        <div className="space-y-2">
          <ActivityFeed title={workspaceT.dashboards.activityTitle} items={activity} />
          <PaginationBar
            totalCount={activityTotal}
            page={activityPage}
            pageSize={STAFF_PAGE_SIZE}
            onPageChange={setActivityPage}
          />
        </div>
      ) : null}
    </div>
  );
}

// Default export for direct or lazy route imports.
export default InstitutionDetailPage;
