// Module imports and dependencies.
import { BookOpen, Calendar, ClipboardList, Layers } from 'lucide-react';
import { SurfaceCard } from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Teacher dashboard summarizing assigned classes, subjects, attendance shortcuts, assignments, and exams.
 */
export function TeacherDashboard() {
  // Shared hooks for language, auth.
  const { language } = useLanguage();
  const { memberships, status } = useAuth();
  const workspaceT = getWorkspaceTranslations(language);

  const teacherMemberships = memberships.filter((m) => m.role_key === 'teacher' && m.status === 'active');
  const subjects = Array.from(new Set(teacherMemberships.flatMap((m) => m.subjects)));
  const assignedClasses = teacherMemberships
    .map((m) => [m.class_name, m.section_name].filter(Boolean).join(' '))
    .filter(Boolean);

  const isLive = status === 'authenticated';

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
          value="—"
          hint={workspaceT.common.liveRecordsLabel}
          icon={ClipboardList}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.upcomingExams}
          value="—"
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
            {workspaceT.dashboards.emptyStates.noAttendance}
          </p>
        </SurfaceCard>

        <SurfaceCard className="space-y-3">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.assignments}
          </h3>
          <p className="text-sm text-[var(--color-text-muted)]">
            {workspaceT.dashboards.emptyStates.noAssignments}
          </p>
        </SurfaceCard>

        <SurfaceCard className="space-y-3">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.examOverview}
          </h3>
          <p className="text-sm text-[var(--color-text-muted)]">
            {workspaceT.dashboards.emptyStates.noExams}
          </p>
        </SurfaceCard>
      </div>
    </div>
  );
}
