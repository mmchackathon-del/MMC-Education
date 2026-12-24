// Module imports and dependencies.
import { useMemo } from 'react';
import { CreditCard, FileText, Receipt, Wallet } from 'lucide-react';
import { AppLink, SurfaceCard } from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { DemoModeBanner } from '../finance';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import { getFinanceCommTranslations } from '../../locales/financeComm';
import {
  computeDemoFinanceSummary,
  createInitialDemoFinanceState,
} from '../../utils/demoFinance';
import { formatNpr } from '../../utils/finance';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Accountant dashboard displaying Demo Mode sample fee, balance, and report summaries.
 */
export function AccountantDashboard() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const workspaceT = getWorkspaceTranslations(language);
  const financeCommT = getFinanceCommTranslations(language);

  // Memoize demo state across renders.
  const demoState = useMemo(() => createInitialDemoFinanceState(), []);
  // Memoize summary across renders.
  const summary = useMemo(() => computeDemoFinanceSummary(demoState), [demoState]);

  return (
    <div className="space-y-6">
      <DemoModeBanner />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricStatCard
          label={workspaceT.dashboards.metrics.collectedFees}
          value={formatNpr(summary.total_collected_npr)}
          hint={language === 'ne' ? 'नमुना अभिलेख' : 'Sample record'}
          icon={Wallet}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.outstandingFees}
          value={formatNpr(summary.total_outstanding_npr)}
          hint={language === 'ne' ? 'नमुना अभिलेख' : 'Sample record'}
          icon={CreditCard}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.paymentRecords}
          value={String(demoState.payments.length)}
          hint={language === 'ne' ? 'नमुना अभिलेख' : 'Sample record'}
          icon={Receipt}
        />
        <MetricStatCard
          label={workspaceT.dashboards.sections.financialReports}
          value={formatNpr(summary.total_refunded_npr)}
          hint={language === 'ne' ? 'नमुना अभिलेख' : 'Sample record'}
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
            <span className="rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-info)]">
              {financeCommT.finance.demoMode.sampleTag}
            </span>
          </div>
          <ul className="divide-y divide-[var(--color-border)] text-sm">
            {demoState.payments.slice(0, 3).map((pay) => (
              <li key={pay.id} className="flex items-center justify-between py-2 gap-2">
                <div>
                  <p className="font-medium text-[var(--color-text)]">{pay.student_name}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{pay.transaction_reference}</p>
                </div>
                <span className="font-mono font-semibold tabular-nums-strict text-[var(--color-text)]">
                  {formatNpr(pay.amount_npr)}
                </span>
              </li>
            ))}
          </ul>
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
            <span className="rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-info)]">
              {financeCommT.finance.demoMode.sampleTag}
            </span>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {financeCommT.finance.receipts.reportSummaryBody}
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">{financeCommT.finance.demoMode.banner}</p>
        </SurfaceCard>
      </div>
    </div>
  );
}
