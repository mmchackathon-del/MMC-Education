// Module imports and dependencies.
import { useCallback, useEffect, useState } from 'react';
import { Building2, Layers, Trash2, UserCheck, Users } from 'lucide-react';
import { AlertBanner, Button, SurfaceCard } from '../../components';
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
import {
  deleteInstitutionInquiry,
  fetchInstitutionInquiries,
  updateInstitutionInquiryStatus,
  type InquiryStatus,
  type InstitutionInquiryRecord,
} from '../../services/inquiries';
import type { ActivityLogRecord, PlatformDashboardStats } from '../../types';
import { QuickActionLinks } from './QuickActionLinks';

const INQUIRY_STATUSES: InquiryStatus[] = ['new', 'reviewed', 'contacted', 'archived'];

/**
 * Super Administrator dashboard showing platform aggregates and persistent institution inquiry management.
 */
export function SuperAdminDashboard() {
  // Shared hooks for language, auth.
  const { language } = useLanguage();
  const { configured, status, profile } = useAuth();
  const workspaceT = getWorkspaceTranslations(language);

  // Component state for stats, activity, inquiries.
  const [stats, setStats] = useState<PlatformDashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityLogRecord[]>([]);
  const [inquiries, setInquiries] = useState<InstitutionInquiryRecord[]>([]);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const isLiveSuperAdmin =
    configured && status === 'authenticated' && profile?.primary_role === 'super_admin';

  const loadDashboard = useCallback(async () => {
    if (!configured || status !== 'authenticated') {
      return;
    }
    const [nextStats, nextActivity] = await Promise.all([
      fetchPlatformDashboardStats().catch(() => null),
      fetchActivityLogsPage({ page: 1, pageSize: 6 }).catch(() => ({ items: [] })),
    ]);
    setStats(nextStats);
    setActivity(nextActivity.items);

    if (profile?.primary_role === 'super_admin') {
      try {
        const nextInquiries = await fetchInstitutionInquiries();
        setInquiries(nextInquiries);
        setInquiryError(null);
      } catch {
        setInquiries([]);
        setInquiryError(
          language === 'ne'
            ? 'संस्थागत जिज्ञासाहरू लोड गर्न सकिएन।'
            : 'Unable to load institution inquiries.'
        );
      }
    }
  }, [configured, status, profile, language]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleInquiryStatusChange = async (id: string, nextStatus: InquiryStatus) => {
    setInquiryError(null);
    try {
      await updateInstitutionInquiryStatus(id, nextStatus);
      setInquiries((prev) =>
        prev.map((row) => (row.id === id ? { ...row, status: nextStatus } : row))
      );
    } catch {
      setInquiryError(
        language === 'ne'
          ? 'जिज्ञासाको स्थिति अद्यावधिक गर्न सकिएन।'
          : 'Unable to update inquiry status.'
      );
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    setInquiryError(null);
    try {
      await deleteInstitutionInquiry(id);
      setInquiries((prev) => prev.filter((row) => row.id !== id));
    } catch {
      setInquiryError(
        language === 'ne'
          ? 'जिज्ञासा मेटाउन सकिएन।'
          : 'Unable to delete inquiry.'
      );
    }
  };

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

      {isLiveSuperAdmin ? (
        <SurfaceCard className="space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
            <h3 className="text-base font-bold text-[var(--color-text)]">
              {language === 'ne' ? 'संस्थागत जिज्ञासाहरू' : 'Institution Inquiries'}
            </h3>
            <span className="text-xs font-medium text-[var(--color-text-muted)]">
              {inquiries.length}
            </span>
          </div>

          {inquiryError ? <AlertBanner tone="error">{inquiryError}</AlertBanner> : null}

          {inquiries.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              {language === 'ne'
                ? 'हालसम्म कुनै संस्थागत जिज्ञासा दर्ता भएको छैन।'
                : 'No institution inquiries have been submitted yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {inquiries.map((inq) => (
                <li key={inq.id} className="py-4 space-y-2 text-sm">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--color-text)]">
                        {inq.institution_name} · {inq.full_name}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {inq.email}
                        {inq.phone ? ` · ${inq.phone}` : ''} · {inq.role}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={language === 'ne' ? 'जिज्ञासा स्थिति' : 'Inquiry status'}
                        value={inq.status}
                        onChange={(e) =>
                          void handleInquiryStatusChange(inq.id, e.target.value as InquiryStatus)
                        }
                        className="min-h-[36px] rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-xs font-medium text-[var(--color-text)]"
                      >
                        {INQUIRY_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={language === 'ne' ? 'जिज्ञासा मेटाउनुहोस्' : 'Delete inquiry'}
                        onClick={() => void handleDeleteInquiry(inq.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    {inq.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      ) : null}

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
