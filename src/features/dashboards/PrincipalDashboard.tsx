// Module imports and dependencies.
import { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Layers, Users } from 'lucide-react';
import { SurfaceCard } from '../../components';
import { ActivityFeed, MetricStatCard } from '../../components/dashboard';
import { useActiveInstitution } from '../../hooks/useActiveInstitution';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import {
  fetchActivityLogsPage,
  fetchInstitutionDashboardStats,
} from '../../services/dashboard';
import type { ActivityLogRecord, InstitutionDashboardStats } from '../../types';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Principal / Head Teacher dashboard covering academic leadership, teachers, students, and notices.
 */
export function PrincipalDashboard() {
  // Shared hooks for language, auth, active institution.
  const { language } = useLanguage();
  const { configured, status } = useAuth();
  const { activeInstitutionId, activeInstitution } = useActiveInstitution();
  const workspaceT = getWorkspaceTranslations(language);

  // Component state for stats, activity.
  const [stats, setStats] = useState<InstitutionDashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityLogRecord[]>([]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!configured || status !== 'authenticated' || !activeInstitutionId) {
      return;
    }
    let active = true;
    Promise.all([
      fetchInstitutionDashboardStats(activeInstitutionId).catch(() => null),
      fetchActivityLogsPage({ institutionId: activeInstitutionId, page: 1, pageSize: 5 }).catch(
        () => ({ items: [] })
      ),
    ]).then(([nextStats, nextActivity]) => {
      if (!active) return;
      setStats(nextStats);
      setActivity(nextActivity.items);
    });
    return () => {
      active = false;
    };
  }, [configured, status, activeInstitutionId]);

  const val = (n: number | undefined) => (stats ? String(n ?? 0) : '—');
  const detailLink = activeInstitutionId
    ? `/dashboard/institutions/detail?id=${encodeURIComponent(activeInstitutionId)}`
    : '/dashboard/institutions';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalTeachers}
          value={val(stats?.total_teachers)}
          hint={activeInstitution?.name ?? workspaceT.dashboards.noLiveStatsNote}
          icon={Users}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalStudents}
          value={val(stats?.total_students)}
          icon={GraduationCap}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalClasses}
          value={val(stats?.total_classes)}
          icon={Layers}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalDepartments}
          value={val(stats?.total_departments)}
          icon={BookOpen}
        />
      </div>

      <QuickActionLinks
        title={workspaceT.dashboards.quickActionsTitle}
        items={[
          { label: language === 'ne' ? 'परीक्षा र नतिजा' : 'Exams & Results', to: '/dashboard/exams' },
          { label: language === 'ne' ? 'आर्थिक तथा शुल्क (डेमो)' : 'Finance & Fees (Demo)', to: '/dashboard/finance' },
          { label: language === 'ne' ? 'सञ्चार र सूचना' : 'Communication', to: '/dashboard/communication' },
          { label: language === 'ne' ? 'शैक्षिक व्यवस्थापन' : 'Academics', to: '/dashboard/academics' },
          { label: workspaceT.dashboards.actions.manageClasses, to: detailLink },
          { label: workspaceT.dashboards.actions.manageUsers, to: '/dashboard/users' },
          { label: workspaceT.dashboards.actions.openProfile, to: '/dashboard/profile' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <SurfaceCard className="space-y-2">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            {workspaceT.dashboards.sections.academicPerformance}
          </h3>
          <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
            {workspaceT.dashboards.emptyStates.noResults}
          </p>
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            {workspaceT.dashboards.sections.attendanceOverview}
          </h3>
          <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
            {workspaceT.dashboards.emptyStates.noAttendance}
          </p>
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            {workspaceT.dashboards.sections.examOverview}
          </h3>
          <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
            {workspaceT.dashboards.emptyStates.noExams}
          </p>
        </SurfaceCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SurfaceCard className="space-y-2">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.notices}
          </h3>
          <p className="py-4 text-sm text-[var(--color-text-muted)]">
            {workspaceT.dashboards.emptyStates.noNotices}
          </p>
        </SurfaceCard>
        <ActivityFeed title={workspaceT.dashboards.activityTitle} items={activity} />
      </div>
    </div>
  );
}
