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
  fetchDashboardRoleHighlights,
  fetchInstitutionDashboardStats,
  type DashboardRoleHighlights,
} from '../../services/dashboard';
import { fetchInstitutionFinanceSummary } from '../../services/finance';
import type {
  ActivityLogRecord,
  AppRole,
  InstitutionDashboardStats,
  InstitutionFinanceSummary,
} from '../../types';
import { formatNpr } from '../../utils/finance';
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

  // Component state for stats, activity, highlights, and finance summary.
  const [stats, setStats] = useState<InstitutionDashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityLogRecord[]>([]);
  const [highlights, setHighlights] = useState<DashboardRoleHighlights | null>(null);
  const [financeSummary, setFinanceSummary] = useState<InstitutionFinanceSummary | null>(null);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!configured || status !== 'authenticated' || !activeInstitutionId) {
      setStats(null);
      setActivity([]);
      setHighlights(null);
      setFinanceSummary(null);
      return;
    }
    let active = true;
    Promise.all([
      fetchInstitutionDashboardStats(activeInstitutionId).catch(() => null),
      fetchActivityLogsPage({ institutionId: activeInstitutionId, page: 1, pageSize: 6 }).catch(
        () => ({ items: [] })
      ),
      fetchDashboardRoleHighlights({ institutionId: activeInstitutionId }).catch(() => null),
      fetchInstitutionFinanceSummary(activeInstitutionId).catch(() => null),
    ]).then(([nextStats, nextActivity, nextHighlights, nextFinance]) => {
      if (!active) return;
      setStats(nextStats);
      setActivity(nextActivity.items);
      setHighlights(nextHighlights);
      setFinanceSummary(nextFinance);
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
            {highlights && highlights.attendanceRatePercent !== null
              ? `${highlights.attendanceRatePercent}% (${highlights.attendanceTotal} ${language === 'ne' ? 'अभिलेख' : 'records'})`
              : workspaceT.dashboards.emptyStates.noAttendance}
          </p>
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            {workspaceT.dashboards.sections.feeOverview}
          </h3>
          {financeSummary ? (
            <div className="space-y-1 text-xs text-[var(--color-text-secondary)]">
              <p>
                {workspaceT.dashboards.metrics.collectedFees}:{' '}
                <span className="font-mono font-semibold text-[var(--color-text)]">
                  {formatNpr(financeSummary.total_collected_npr)}
                </span>
              </p>
              <p>
                {workspaceT.dashboards.metrics.outstandingFees}:{' '}
                <span className="font-mono font-semibold text-[var(--color-text)]">
                  {formatNpr(financeSummary.total_outstanding_npr)}
                </span>
              </p>
            </div>
          ) : (
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              {workspaceT.dashboards.emptyStates.noFees}
            </p>
          )}
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            {workspaceT.dashboards.sections.examOverview}
          </h3>
          {highlights && highlights.upcomingExams.length > 0 ? (
            <ul className="space-y-1 text-xs text-[var(--color-text-secondary)]">
              {highlights.upcomingExams.slice(0, 3).map((exam) => (
                <li key={exam.id} className="flex justify-between gap-2">
                  <span className="truncate">{exam.name}</span>
                  <span className="text-[var(--color-text-muted)] shrink-0">
                    {exam.start_date ?? exam.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              {workspaceT.dashboards.emptyStates.noExams}
            </p>
          )}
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
