// Module imports and dependencies.
import { useEffect, useState } from 'react';
import { BookOpen, Calendar, ClipboardList, Layers } from 'lucide-react';
import { SurfaceCard } from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { useActiveInstitution } from '../../hooks/useActiveInstitution';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import {
  fetchDashboardRoleHighlights,
  type DashboardRoleHighlights,
} from '../../services/dashboard';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Teacher dashboard summarizing assigned classes, subjects, attendance, assignments, and exams.
 */
export function TeacherDashboard() {
  // Shared hooks for language, auth, active institution.
  const { language } = useLanguage();
  const { configured, memberships, status } = useAuth();
  const { activeInstitutionId } = useActiveInstitution();
  const workspaceT = getWorkspaceTranslations(language);

  const teacherMemberships = memberships.filter((m) => m.role_key === 'teacher' && m.status === 'active');
  const subjects = Array.from(new Set(teacherMemberships.flatMap((m) => m.subjects)));
  const assignedClasses = teacherMemberships
    .map((m) => [m.class_name, m.section_name].filter(Boolean).join(' '))
    .filter(Boolean);

  const isLive = configured && status === 'authenticated';
  const [highlights, setHighlights] = useState<DashboardRoleHighlights | null>(null);

  useEffect(() => {
    if (!isLive || !activeInstitutionId) {
      setHighlights(null);
      return;
    }
    let active = true;
    fetchDashboardRoleHighlights({ institutionId: activeInstitutionId })
      .then((res) => {
        if (active) setHighlights(res);
      })
      .catch(() => {
        if (active) setHighlights(null);
      });
    return () => {
      active = false;
    };
  }, [isLive, activeInstitutionId]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricStatCard
          label={workspaceT.dashboards.sections.assignedClasses}
          value={isLive ? assignedClasses.length : '—'}
          icon={Layers}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.assignedSubjects}
          value={isLive ? subjects.length : '—'}
          icon={BookOpen}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.assignmentsDue}
          value={highlights ? String(highlights.assignmentsDue.length) : '—'}
          hint={workspaceT.common.liveRecordsLabel}
          icon={ClipboardList}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.upcomingExams}
          value={highlights ? String(highlights.upcomingExams.length) : '—'}
          hint={workspaceT.common.liveRecordsLabel}
          icon={Calendar}
        />
      </div>

      <QuickActionLinks
        title={workspaceT.dashboards.quickActionsTitle}
        items={[
          { label: language === 'ne' ? 'परीक्षा र नतिजा' : 'Exams & Results', to: '/dashboard/exams' },
          { label: language === 'ne' ? 'सञ्चार र सूचना' : 'Communication', to: '/dashboard/communication' },
          { label: language === 'ne' ? 'सिकाइ प्रणाली' : 'Learning (LMS)', to: '/dashboard/lms' },
          { label: language === 'ne' ? 'शैक्षिक व्यवस्थापन' : 'Academics', to: '/dashboard/academics' },
          { label: workspaceT.dashboards.actions.openProfile, to: '/dashboard/profile' },
          { label: workspaceT.dashboards.actions.manageInstitutions, to: '/dashboard/institutions' },
          { label: workspaceT.dashboards.actions.openSettings, to: '/dashboard/settings' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SurfaceCard className="space-y-3">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.assignedClasses}
          </h3>
          {assignedClasses.length === 0 && subjects.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              {workspaceT.dashboards.emptyStates.noClassesAssigned}
            </p>
          ) : (
            <div className="space-y-2 text-sm text-[var(--color-text)]">
              {assignedClasses.length > 0 ? <p>{assignedClasses.join(', ')}</p> : null}
              {subjects.length > 0 ? (
                <p className="text-[var(--color-text-secondary)]">{subjects.join(', ')}</p>
              ) : null}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="space-y-3">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.attendanceOverview}
          </h3>
          <p className="text-sm text-[var(--color-text-muted)]">
            {highlights && highlights.attendanceRatePercent !== null
              ? `${highlights.attendanceRatePercent}% (${highlights.attendanceTotal} ${language === 'ne' ? 'अभिलेख' : 'records'})`
              : workspaceT.dashboards.emptyStates.noAttendance}
          </p>
        </SurfaceCard>

        <SurfaceCard className="space-y-3">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.assignments}
          </h3>
          {highlights && highlights.assignmentsDue.length > 0 ? (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {highlights.assignmentsDue.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="font-medium text-[var(--color-text)] truncate">{item.title}</span>
                  <span className="text-xs text-[var(--color-text-muted)] shrink-0">
                    {item.due_at ? item.due_at.slice(0, 10) : '—'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">
              {workspaceT.dashboards.emptyStates.noAssignments}
            </p>
          )}
        </SurfaceCard>

        <SurfaceCard className="space-y-3">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.examOverview}
          </h3>
          {highlights && highlights.upcomingExams.length > 0 ? (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {highlights.upcomingExams.map((exam) => (
                <li key={exam.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="font-medium text-[var(--color-text)] truncate">{exam.name}</span>
                  <span className="text-xs text-[var(--color-text-muted)] shrink-0">
                    {exam.start_date ?? exam.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">
              {workspaceT.dashboards.emptyStates.noExams}
            </p>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
