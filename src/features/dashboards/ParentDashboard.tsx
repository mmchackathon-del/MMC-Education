// Module imports and dependencies.
import { Calendar, ClipboardList, CreditCard, Users } from 'lucide-react';
import { SurfaceCard } from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Parent / Guardian dashboard displaying verified linked children and scoped summaries.
 */
export function ParentDashboard() {
  // Shared hooks for language, auth.
  const { language } = useLanguage();
  const { linkedStudents, status } = useAuth();
  const workspaceT = getWorkspaceTranslations(language);
  const isLive = status === 'authenticated';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricStatCard
          label={workspaceT.dashboards.metrics.linkedChildren}
          value={isLive ? linkedStudents.length : '—'}
          icon={Users}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.attendanceRate}
          value="—"
          hint={workspaceT.common.liveRecordsLabel}
          icon={Calendar}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.assignmentsDue}
          value="—"
          hint={workspaceT.common.liveRecordsLabel}
          icon={ClipboardList}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.outstandingFees}
          value="NPR 6,000.00"
          hint={language === 'ne' ? 'डेमो मोड (नमुना)' : 'DEMO MODE (Sample)'}
          icon={CreditCard}
        />
      </div>

      <QuickActionLinks
        title={workspaceT.dashboards.quickActionsTitle}
        items={[
          { label: language === 'ne' ? 'परीक्षा र नतिजा' : 'Exams & Results', to: '/dashboard/exams' },
          { label: language === 'ne' ? 'आर्थिक तथा शुल्क (डेमो)' : 'Finance & Fees (Demo)', to: '/dashboard/finance' },
          { label: language === 'ne' ? 'सञ्चार र सूचना' : 'Communication', to: '/dashboard/communication' },
          { label: language === 'ne' ? 'शैक्षिक व्यवस्थापन' : 'Academics', to: '/dashboard/academics' },
          { label: workspaceT.dashboards.actions.openProfile, to: '/dashboard/profile' },
          { label: workspaceT.dashboards.actions.openSettings, to: '/dashboard/settings' },
        ]}
      />

      <SurfaceCard className="space-y-3">
        <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
          {workspaceT.dashboards.sections.linkedChildren}
        </h3>
        {linkedStudents.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            {workspaceT.dashboards.emptyStates.noLinkedChildren}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {linkedStudents.map((link) => (
              <li key={link.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold text-[var(--color-text)]">
                    {link.student?.full_name ?? link.student_user_id}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">{link.student?.email}</p>
                </div>
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                  {link.relationship}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SurfaceCard>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <SurfaceCard className="space-y-2">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            {workspaceT.dashboards.sections.attendanceOverview}
          </h3>
          <p className="text-xs text-[var(--color-text-muted)]">
            {workspaceT.dashboards.emptyStates.noAttendance}
          </p>
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            {workspaceT.dashboards.sections.results}
          </h3>
          <p className="text-xs text-[var(--color-text-muted)]">
            {workspaceT.dashboards.emptyStates.noResults}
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
          <p className="text-xs text-[var(--color-text-secondary)]">
            {language === 'ne'
              ? 'डेमो मोड — कुनै वास्तविक आर्थिक कारोबार प्रशोधन हुँदैन।'
              : 'DEMO MODE — No real financial transactions are processed.'}
          </p>
        </SurfaceCard>
      </div>
    </div>
  );
}
