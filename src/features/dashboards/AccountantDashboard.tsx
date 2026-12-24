// Module imports and dependencies.
import { useEffect, useMemo, useState } from 'react';
import { CreditCard, FileText, Receipt, Wallet } from 'lucide-react';
import { AppLink, SurfaceCard } from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { APP_ENV } from '../../config/env';
import { DemoModeBanner } from '../finance';
import { useActiveInstitution } from '../../hooks/useActiveInstitution';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { getFinanceCommTranslations } from '../../locales/financeComm';
import { getWorkspaceTranslations } from '../../locales/workspace';
import {
  fetchFeePayments,
  fetchInstitutionFinanceSummary,
} from '../../services/finance';
import type { FeePaymentRecord, InstitutionFinanceSummary } from '../../types';
import {
  computeDemoFinanceSummary,
  createInitialDemoFinanceState,
} from '../../utils/demoFinance';
import { formatNpr } from '../../utils/finance';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Accountant dashboard displaying real RLS-scoped fee summaries and recent payments in production/live
 * mode, with Demo Mode strictly isolated to unconfigured non-production development.
 */
export function AccountantDashboard() {
  // Shared hooks for language, auth, and active institution.
  const { language } = useLanguage();
  const { configured, status } = useAuth();
  const { activeInstitutionId } = useActiveInstitution();
  const workspaceT = getWorkspaceTranslations(language);
  const financeCommT = getFinanceCommTranslations(language);

  const isDemoMode = APP_ENV.allowDemoMode && !configured;
  const isLive = configured && status === 'authenticated';

  const [liveSummary, setLiveSummary] = useState<InstitutionFinanceSummary | null>(null);
  const [livePayments, setLivePayments] = useState<FeePaymentRecord[]>([]);

  useEffect(() => {
    if (!isLive || !activeInstitutionId) {
      setLiveSummary(null);
      setLivePayments([]);
      return;
    }
    let active = true;
    Promise.allSettled([
      fetchInstitutionFinanceSummary(activeInstitutionId),
      fetchFeePayments(activeInstitutionId),
    ]).then(([summaryRes, paymentsRes]) => {
      if (!active) return;
      setLiveSummary(summaryRes.status === 'fulfilled' ? summaryRes.value : null);
      setLivePayments(paymentsRes.status === 'fulfilled' ? paymentsRes.value : []);
    });
    return () => {
      active = false;
    };
  }, [isLive, activeInstitutionId]);

  // Isolated non-production dev preview state (only used when isDemoMode === true).
  const demoState = useMemo(
    () => (isDemoMode ? createInitialDemoFinanceState(activeInstitutionId) : null),
    [isDemoMode, activeInstitutionId]
  );
  const demoSummary = useMemo(
    () => (demoState ? computeDemoFinanceSummary(demoState) : null),
    [demoState]
  );

  const summary = isDemoMode ? demoSummary : liveSummary;
  const payments = isDemoMode ? demoState?.payments ?? [] : livePayments;
  const hintLabel = isDemoMode
    ? language === 'ne'
      ? 'नमुना अभिलेख'
      : 'Sample record'
    : workspaceT.common.liveRecordsLabel;

  return (
    <div className="space-y-6">
      {isDemoMode ? <DemoModeBanner /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricStatCard
          label={workspaceT.dashboards.metrics.collectedFees}
          value={summary ? formatNpr(summary.total_collected_npr) : '—'}
          hint={hintLabel}
          icon={Wallet}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.outstandingFees}
          value={summary ? formatNpr(summary.total_outstanding_npr) : '—'}
          hint={hintLabel}
          icon={CreditCard}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.paymentRecords}
          value={isDemoMode || liveSummary ? String(payments.length) : '—'}
          hint={hintLabel}
          icon={Receipt}
        />
        <MetricStatCard
          label={workspaceT.dashboards.sections.financialReports}
          value={summary ? formatNpr(summary.total_refunded_npr) : '—'}
          hint={hintLabel}
          icon={FileText}
        />
      </div>

      <QuickActionLinks
        title={workspaceT.dashboards.quickActionsTitle}
        items={[
          { label: language === 'ne' ? 'आर्थिक तथा शुल्क' : 'Finance & Fees', to: '/dashboard/finance' },
          { label: language === 'ne' ? 'सञ्चार र सूचना' : 'Communication', to: '/dashboard/communication' },
          { label: workspaceT.dashboards.actions.manageInstitutions, to: '/dashboard/institutions' },
          { label: workspaceT.dashboards.actions.openProfile, to: '/dashboard/profile' },
          { label: workspaceT.dashboards.actions.openSettings, to: '/dashboard/settings' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <SurfaceCard className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
            <h3 className="text-base font-bold text-[var(--color-text)]">
              {workspaceT.dashboards.sections.paymentHistory}
            </h3>
            {isDemoMode ? (
              <span className="rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-info)]">
                {financeCommT.finance.demoMode.sampleTag}
              </span>
            ) : null}
          </div>
          {payments.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              {workspaceT.dashboards.emptyStates.noPayments}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {payments.slice(0, 3).map((pay) => (
                <li key={pay.id} className="flex items-center justify-between py-2 gap-2">
                  <div>
                    <p className="font-medium text-[var(--color-text)]">
                      {pay.student_name ?? pay.student_user_id}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {pay.transaction_reference ?? pay.idempotency_key}
                    </p>
                  </div>
                  <span className="font-mono font-semibold tabular-nums-strict text-[var(--color-text)]">
                    {formatNpr(pay.amount_npr)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <AppLink
            to="/dashboard/finance"
            className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[var(--color-primary)] hover:underline"
          >
            {language === 'ne' ? 'आर्थिक कार्यक्षेत्र खोल्नुहोस् →' : 'Open Finance Workspace →'}
          </AppLink>
        </SurfaceCard>

        <SurfaceCard className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
            <h3 className="text-base font-bold text-[var(--color-text)]">
              {workspaceT.dashboards.sections.financialReports}
            </h3>
            {isDemoMode ? (
              <span className="rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-info)]">
                {financeCommT.finance.demoMode.sampleTag}
              </span>
            ) : null}
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {isDemoMode
              ? financeCommT.finance.receipts.reportSummaryBody
              : financeCommT.finance.live.receipts.reportSummaryBody}
          </p>
          {isDemoMode ? (
            <p className="text-xs text-[var(--color-text-muted)]">
              {financeCommT.finance.demoMode.banner}
            </p>
          ) : summary ? (
            <p className="text-xs text-[var(--color-text-muted)]">
              {financeCommT.finance.live.overview.pendingVerifications}: {summary.pending_verifications} ·{' '}
              {financeCommT.finance.live.overview.overdueAccounts}: {summary.overdue_accounts}
            </p>
          ) : null}
        </SurfaceCard>
      </div>
    </div>
  );
}
