// Module imports and dependencies.
import { useEffect, useState } from 'react';
import { BookOpen, Calendar, Layers, Users } from 'lucide-react';
import { SurfaceCard } from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { useActiveInstitution } from '../../hooks/useActiveInstitution';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import { fetchInstitutionDashboardStats } from '../../services/dashboard';
import type { InstitutionDashboardStats } from '../../types';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Academic Staff dashboard focused on sessions, departments, classes, and curriculum planning.
 */
export function AcademicStaffDashboard() {
  // Shared hooks for language, auth, active institution.
  const { language } = useLanguage();
  const { configured, status } = useAuth();
  const { activeInstitutionId, activeInstitution } = useActiveInstitution();
  const workspaceT = getWorkspaceTranslations(language);

  // Component state for stats.
  const [stats, setStats] = useState<InstitutionDashboardStats | null>(null);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!configured || status !== 'authenticated' || !activeInstitutionId) {
      return;
    }
    let active = true;
    fetchInstitutionDashboardStats(activeInstitutionId)
      .then((res) => {
        if (active) setStats(res);
      })
      .catch(() => {
        if (active) setStats(null);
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
          label={workspaceT.dashboards.metrics.activeSessions}
          value={stats?.current_session_name ?? val(stats?.active_sessions)}
          hint={activeInstitution?.name ?? workspaceT.dashboards.noLiveStatsNote}
          icon={Calendar}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalDepartments}
          value={val(stats?.total_departments)}
          icon={BookOpen}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalClasses}
          value={val(stats?.total_classes)}
          icon={Layers}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.totalTeachers}
          value={val(stats?.total_teachers)}
          icon={Users}
        />
      </div>

      <QuickActionLinks
        title={workspaceT.dashboards.quickActionsTitle}
        items={[
          { label: language === 'ne' ? 'शैक्षिक व्यवस्थापन' : 'Academics', to: '/dashboard/academics' },
          { label: language === 'ne' ? 'परीक्षा र नतिजा' : 'Exams & Results', to: '/dashboard/exams' },
          { label: language === 'ne' ? 'सञ्चार र सूचना' : 'Communication', to: '/dashboard/communication' },
          { label: workspaceT.dashboards.actions.manageSessions, to: detailLink },
          { label: workspaceT.dashboards.actions.manageDepartments, to: detailLink },
          { label: workspaceT.dashboards.actions.manageClasses, to: detailLink },
        ]}
      />

      <SurfaceCard className="space-y-2">
        <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
          {workspaceT.dashboards.sections.curriculumOverview}
        </h3>
        <p className="text-sm text-[var(--color-text-muted)]">
          {workspaceT.dashboards.curriculumSummaryNote}
        </p>
      </SurfaceCard>
    </div>
  );
}
