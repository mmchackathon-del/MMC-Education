// Module imports and dependencies.
import { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Layers, Users } from 'lucide-react';
import { SurfaceCard } from '../../components';
import {
  AccessibleBarChart,
  ActivityFeed,
  MetricStatCard,
} from '../../components/dashboard';
import { useActiveInstitution } from '../../hooks/useActiveInstitution';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import {
  fetchActivityLogsPage,
  fetchInstitutionDashboardStats,
} from '../../services/dashboard';
import type { ActivityLogRecord, AppRole, InstitutionDashboardStats } from '../../types';
import { getRoleLabel } from '../../utils/rbac';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Institution Administrator dashboard presenting tenant-scoped counts and operational summaries.
 */
export function InstitutionAdminDashboard() {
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
      setStats(null);
      setActivity([]);
      return;
    }
    let active = true;
    Promise.all([
      fetchInstitutionDashboardStats(activeInstitutionId).catch(() => null),
      fetchActivityLogsPage({ institutionId: activeInstitutionId, page: 1, pageSize: 6 }).catch(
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
          label={workspaceT.dashboards.metrics.totalStudents}
          value={val(stats?.total_students)}
          hint={activeInstitution?.name ?? workspaceT.dashboards.noLiveStatsNote}
          icon={GraduationCap}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalTeachers}
          value={val(stats?.total_teachers)}
          icon={Users}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalClasses}
          value={val(stats?.total_classes)}
          hint={stats ? `${workspaceT.dashboards.metrics.totalDepartments}: ${stats.total_departments}` : undefined}
          icon={Layers}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.activeSessions}
          value={stats?.current_session_name ?? val(stats?.active_sessions)}
          icon={BookOpen}
        />
      </div>

      <QuickActionLinks
        title={workspaceT.dashboards.quickActionsTitle}
        items={[
          { label: workspaceT.dashboards.actions.manageInstitutions, to: detailLink },
          { label: language === 'ne' ? 'शैक्षिक व्यवस्थापन' : 'Academics', to: '/dashboard/academics' },
          { label: language === 'ne' ? 'परीक्षा र नतिजा' : 'Exams & Results', to: '/dashboard/exams' },
          { label: language === 'ne' ? 'आर्थिक तथा शुल्क' : 'Finance & Fees', to: '/dashboard/finance' },
          { label: language === 'ne' ? 'सञ्चार र सूचना' : 'Communication', to: '/dashboard/communication' },
          { label: workspaceT.dashboards.actions.manageUsers, to: '/dashboard/users' },
          { label: workspaceT.dashboards.actions.manageSessions, to: detailLink },
          { label: workspaceT.dashboards.actions.manageDepartments, to: detailLink },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <SurfaceCard className="space-y-2">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            {workspaceT.dashboards.sections.attendanceOverview}
          </h3>
          <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
            {workspaceT.dashboards.emptyStates.noAttendance}
          </p>
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--color-text)]">
              {workspaceT.dashboards.sections.feeOverview}
            </h3>
            <span className="rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-info)]">
              {language === 'ne' ? 'डेमो मोड' : 'DEMO MODE'}
            </span>
          </div>
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            {language === 'ne'
              ? 'डेमो मोड — कुनै वास्तविक आर्थिक कारोबार प्रशोधन हुँदैन।'
              : 'DEMO MODE — No real financial transactions are processed.'}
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
        <AccessibleBarChart
          title={workspaceT.dashboards.charts.roleBreakdownTitle}
          altText={workspaceT.dashboards.charts.roleBreakdownAlt}
          buckets={stats?.role_breakdown ?? []}
          labelMapper={(raw) => getRoleLabel(raw as AppRole, language)}
        />
        <ActivityFeed title={workspaceT.dashboards.activityTitle} items={activity} />
      </div>
    </div>
  );
}
