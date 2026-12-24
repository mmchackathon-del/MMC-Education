// Module imports and dependencies.
import { BookOpen, Calendar, ClipboardList, GraduationCap } from 'lucide-react';
import { SurfaceCard } from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Student dashboard summarizing enrolled class, subjects, attendance, exams, results, and notices.
 */
export function StudentDashboard() {
  // Shared hooks for language, auth.
  const { language } = useLanguage();
  const { memberships, status } = useAuth();
  const workspaceT = getWorkspaceTranslations(language);

  const studentMemberships = memberships.filter((m) => m.role_key === 'student' && m.status === 'active');
  const enrolledClasses = studentMemberships
    .map((m) => [m.class_name, m.section_name].filter(Boolean).join(' '))
    .filter(Boolean);
  const subjects = Array.from(new Set(studentMemberships.flatMap((m) => m.subjects)));
  const isLive = status === 'authenticated';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricStatCard
          label={workspaceT.dashboards.metrics.enrolledClasses}
          value={isLive ? enrolledClasses.length : '—'}
          icon={GraduationCap}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.assignedSubjects}
          value={isLive ? subjects.length : '—'}
          icon={BookOpen}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.attendanceRate}
          value="—"
          hint={workspaceT.common.liveRecordsLabel}
          icon={Calendar}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.upcomingExams}
          value="—"
          hint={workspaceT.common.liveRecordsLabel}
          icon={ClipboardList}
        />
      </div>

      <QuickActionLinks
        title={workspaceT.dashboards.quickActionsTitle}
        items={[
          { label: language === 'ne' ? 'परीक्षा र नतिजा' : 'Exams & Results', to: '/dashboard/exams' },
          { label: language === 'ne' ? 'आर्थिक तथा शुल्क (डेमो)' : 'Finance & Fees (Demo)', to: '/dashboard/finance' },
          { label: language === 'ne' ? 'सञ्चार र सूचना' : 'Communication', to: '/dashboard/communication' },
          { label: language === 'ne' ? 'सिकाइ प्रणाली' : 'Learning (LMS)', to: '/dashboard/lms' },
          { label: language === 'ne' ? 'शैक्षिक व्यवस्थापन' : 'Academics', to: '/dashboard/academics' },
          { label: workspaceT.dashboards.actions.openProfile, to: '/dashboard/profile' },
          { label: workspaceT.dashboards.actions.openSettings, to: '/dashboard/settings' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <SurfaceCard className="space-y-2">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.assignments}
          </h3>
          <p className="text-sm text-[var(--color-text-muted)]">
            {workspaceT.dashboards.emptyStates.noAssignments}
          </p>
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.results}
          </h3>
          <p className="text-sm text-[var(--color-text-muted)]">
            {workspaceT.dashboards.emptyStates.noResults}
          </p>
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.examOverview}
          </h3>
          <p className="text-sm text-[var(--color-text-muted)]">
            {workspaceT.dashboards.emptyStates.noExams}
          </p>
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.notices}
          </h3>
          <p className="text-sm text-[var(--color-text-muted)]">
            {workspaceT.dashboards.emptyStates.noNotices}
          </p>
        </SurfaceCard>
      </div>
    </div>
  );
}
