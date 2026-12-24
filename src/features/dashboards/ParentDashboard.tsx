// Module imports and dependencies.
import { useEffect, useState } from 'react';
import { Calendar, ClipboardList, CreditCard, Users } from 'lucide-react';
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
import { fetchStudentFeeAccounts } from '../../services/finance';
import type { StudentFeeAccountRecord } from '../../types';
import { formatNpr } from '../../utils/finance';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Parent / Guardian dashboard displaying verified linked children and RLS-scoped live summaries.
 */
export function ParentDashboard() {
  // Shared hooks for language, auth, active institution.
  const { language } = useLanguage();
  const { configured, linkedStudents, status } = useAuth();
  const { activeInstitutionId } = useActiveInstitution();
  const workspaceT = getWorkspaceTranslations(language);
  const isLive = configured && status === 'authenticated';

  const [highlights, setHighlights] = useState<DashboardRoleHighlights | null>(null);
  const [feeAccounts, setFeeAccounts] = useState<StudentFeeAccountRecord[]>([]);

  useEffect(() => {
    if (!isLive || linkedStudents.length === 0) {
      setHighlights(null);
      setFeeAccounts([]);
      return;
    }
    let active = true;
    const childIds = linkedStudents.map((l) => l.student_user_id);
    Promise.all([
      fetchDashboardRoleHighlights({
        institutionId: activeInstitutionId,
        studentUserIds: childIds,
      }).catch(() => null),
      activeInstitutionId
        ? fetchStudentFeeAccounts(activeInstitutionId).catch(() => [])
        : Promise.resolve([]),
    ]).then(([res, accounts]) => {
      if (!active) return;
      setHighlights(res);
      setFeeAccounts(accounts);
    });
    return () => {
      active = false;
    };
  }, [isLive, linkedStudents, activeInstitutionId]);

  const attendanceValue =
    highlights?.attendanceRatePercent !== null && highlights?.attendanceRatePercent !== undefined
      ? `${highlights.attendanceRatePercent}%`
      : '—';

  const activeFeeAccounts = feeAccounts.filter((acc) => acc.status !== 'cancelled');
  const outstandingBalance = activeFeeAccounts.reduce(
    (sum, acc) => sum + Number(acc.balance_npr || 0),
    0
  );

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
          value={attendanceValue}
          hint={
            highlights && highlights.attendanceTotal > 0
              ? `${highlights.attendanceTotal} ${language === 'ne' ? 'अभिलेख' : 'records'}`
              : workspaceT.common.liveRecordsLabel
          }
          icon={Calendar}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.assignmentsDue}
          value={highlights ? String(highlights.assignmentsDue.length) : '—'}
          hint={workspaceT.common.liveRecordsLabel}
          icon={ClipboardList}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.outstandingFees}
          value={isLive ? formatNpr(outstandingBalance) : '—'}
          hint={workspaceT.common.liveRecordsLabel}
          icon={CreditCard}
        />
      </div>

      <QuickActionLinks
        title={workspaceT.dashboards.quickActionsTitle}
        items={[
          { label: language === 'ne' ? 'परीक्षा र नतिजा' : 'Exams & Results', to: '/dashboard/exams' },
          { label: language === 'ne' ? 'आर्थिक तथा शुल्क' : 'Finance & Fees', to: '/dashboard/finance' },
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
            {highlights && highlights.attendanceTotal > 0
              ? `${attendanceValue} (${highlights.attendanceTotal} ${language === 'ne' ? 'अभिलेख' : 'records'})`
              : workspaceT.dashboards.emptyStates.noAttendance}
          </p>
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            {workspaceT.dashboards.sections.results}
          </h3>
          {highlights && highlights.publishedResults.length > 0 ? (
            <ul className="space-y-1 text-xs text-[var(--color-text-secondary)]">
              {highlights.publishedResults.slice(0, 3).map((res) => (
                <li key={res.id} className="flex justify-between gap-2">
                  <span>{res.overall_grade ?? `${res.percentage}%`}</span>
                  <span className="text-[var(--color-text-muted)]">
                    {res.gpa !== null ? `GPA ${res.gpa}` : res.result_status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--color-text-muted)]">
              {workspaceT.dashboards.emptyStates.noResults}
            </p>
          )}
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-sm font-bold text-[var(--color-text)]">
            {workspaceT.dashboards.sections.feeOverview}
          </h3>
          {activeFeeAccounts.length > 0 ? (
            <p className="text-xs text-[var(--color-text-secondary)]">
              {workspaceT.dashboards.metrics.outstandingFees}:{' '}
              <span className="font-mono font-semibold text-[var(--color-text)]">
                {formatNpr(outstandingBalance)}
              </span>
            </p>
          ) : (
            <p className="text-xs text-[var(--color-text-muted)]">
              {workspaceT.dashboards.emptyStates.noFees}
            </p>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
