// Module imports and dependencies.
import { useEffect, useState } from 'react';
import { Building2, Layers, UserCheck, Users } from 'lucide-react';
import { SurfaceCard } from '../../components';
import {
  AccessibleBarChart,
  ActivityFeed,
  MetricStatCard,
} from '../../components/dashboard';
import { getInstitutionTypeLabel, getProvinceLabel } from '../../config/nepal';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import {
  fetchActivityLogsPage,
  fetchPlatformDashboardStats,
} from '../../services/dashboard';
import type { ActivityLogRecord, PlatformDashboardStats } from '../../types';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Super Administrator dashboard showing platform-wide institution and account aggregates.
 */
export function SuperAdminDashboard() {
  // Shared hooks for language, auth.
  const { language } = useLanguage();
  const { configured, status } = useAuth();
  const workspaceT = getWorkspaceTranslations(language);

  // Component state for stats, activity.
  const [stats, setStats] = useState<PlatformDashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityLogRecord[]>([]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!configured || status !== 'authenticated') {
      return;
    }
    let active = true;
    Promise.all([
      fetchPlatformDashboardStats().catch(() => null),
      fetchActivityLogsPage({ page: 1, pageSize: 6 }).catch(() => ({ items: [] })),
    ]).then(([nextStats, nextActivity]) => {
      if (!active) return;
      setStats(nextStats);
      setActivity(nextActivity.items);
    });
    return () => {
      active = false;
    };
  }, [configured, status]);

  const metricValue = (val: number | undefined) => (stats ? String(val ?? 0) : '—');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalInstitutions}
          value={metricValue(stats?.total_institutions)}
          hint={stats ? `${workspaceT.common.active}: ${stats.active_institutions}` : workspaceT.dashboards.noLiveStatsNote}
          icon={Building2}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalUsers}
          value={metricValue(stats?.total_users)}
          hint={stats ? `${workspaceT.common.active}: ${stats.active_users}` : undefined}
          icon={Users}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.pendingUsers}
          value={metricValue(stats?.pending_users)}
          icon={UserCheck}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalClasses}
          value={metricValue(stats?.total_classes)}
          hint={stats ? `${workspaceT.dashboards.metrics.totalDepartments}: ${stats.total_departments}` : undefined}
          icon={Layers}
        />
      </div>

      <QuickActionLinks
        title={workspaceT.dashboards.quickActionsTitle}
        items={[
          { label: workspaceT.dashboards.actions.manageInstitutions, to: '/dashboard/institutions' },
          { label: workspaceT.dashboards.actions.manageUsers, to: '/dashboard/users' },
          { label: workspaceT.dashboards.actions.viewRoles, to: '/dashboard/roles' },
          { label: workspaceT.dashboards.actions.openSettings, to: '/dashboard/settings' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AccessibleBarChart
          title={workspaceT.dashboards.charts.byProvinceTitle}
          altText={workspaceT.dashboards.charts.byProvinceAlt}
          buckets={stats?.by_province ?? []}
          labelMapper={(raw) => getProvinceLabel(raw, language)}
        />
        <AccessibleBarChart
          title={workspaceT.dashboards.charts.byTypeTitle}
          altText={workspaceT.dashboards.charts.byTypeAlt}
          buckets={stats?.by_type ?? []}
          labelMapper={(raw) => getInstitutionTypeLabel(raw, language)}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ActivityFeed title={workspaceT.dashboards.activityTitle} items={activity} />
        </div>
        <div className="lg:col-span-5">
          <SurfaceCard className="space-y-3 h-full">
            <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
              {workspaceT.dashboards.sections.systemOverview}
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              {workspaceT.dashboards.sections.systemOverviewBody}
            </p>
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
