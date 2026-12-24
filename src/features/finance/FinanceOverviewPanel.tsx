// Module imports and dependencies.
import { useMemo, useState } from 'react';
import {
  BarChart3,
  Calculator,
  Clock,
  CreditCard,
  RotateCcw,
  Users,
  Wallet,
} from 'lucide-react';
import { SelectInput, SurfaceCard, TextInput } from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { useLanguage } from '../../hooks/useLanguage';
import { getFinanceCommTranslations } from '../../locales/financeComm';
import type {
  DemoMonthlyCollectionPoint,
  DiscountValueType,
  InstitutionFinanceSummary,
} from '../../types';
import {
  calculateFeeBreakdown,
  formatNpr,
  generateInstallmentPlan,
} from '../../utils/finance';

/**
 * Props contract for FinanceOverviewPanel.
 */
interface FinanceOverviewPanelProps {
  isDemoMode?: boolean;
  summary: InstitutionFinanceSummary;
  monthlyCollections: DemoMonthlyCollectionPoint[];
  canViewOrgSummary: boolean;
}

/**
 * Financial overview presenting NPR KPIs, monthly trends, fee category charts, and NPR calculator.
 */
export function FinanceOverviewPanel({
  isDemoMode = false,
  summary,
  monthlyCollections,
  canViewOrgSummary,
}: FinanceOverviewPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);

  // Component state for base amount, discount type, discount val, scholarship type, scholarship val, and 2 more.
  const [baseAmount, setBaseAmount] = useState('12000');
  const [discountType, setDiscountType] = useState<DiscountValueType>('percentage');
  const [discountVal, setDiscountVal] = useState('10');
  const [scholarshipType, setScholarshipType] = useState<DiscountValueType>('fixed');
  const [scholarshipVal, setScholarshipVal] = useState('1500');
  const [installments, setInstallments] = useState('3');
  const [firstDueDate, setFirstDueDate] = useState('2026-09-01');

  // Memoize breakdown across renders.
  const breakdown = useMemo(
    () =>
      calculateFeeBreakdown({
        baseAmountNpr: Number(baseAmount) || 0,
        discount: { valueType: discountType, value: Number(discountVal) || 0 },
        scholarship: { valueType: scholarshipType, value: Number(scholarshipVal) || 0 },
      }),
    [baseAmount, discountType, discountVal, scholarshipType, scholarshipVal]
  );

  // Memoize schedule across renders.
  const schedule = useMemo(
    () =>
      generateInstallmentPlan({
        totalAmountNpr: breakdown.netPayableNpr,
        count: Number(installments) || 1,
        firstDueDate,
      }),
    [breakdown.netPayableNpr, installments, firstDueDate]
  );

  // Memoize max category value across renders.
  const maxCategoryValue = useMemo(() => {
    if (!summary.category_breakdown.length) return 1;
    return Math.max(...summary.category_breakdown.map((b) => Number(b.value) || 0), 1);
  }, [summary]);

  // Memoize max monthly value across renders.
  const maxMonthlyValue = useMemo(() => {
    if (!monthlyCollections.length) return 1;
    return Math.max(...monthlyCollections.map((m) => Math.max(m.billedNpr, m.collectedNpr)), 1);
  }, [monthlyCollections]);

  return (
    <div className="space-y-6">
      {canViewOrgSummary ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <MetricStatCard
            label={
              isDemoMode
                ? financeCommT.finance.overview.totalCollected
                : financeCommT.finance.live.overview.totalCollected
            }
            value={formatNpr(summary.total_collected_npr)}
            hint={isDemoMode ? financeCommT.finance.demoMode.sampleTag : financeCommT.common.currencyLabel}
            icon={Wallet}
          />
          <MetricStatCard
            label={
              isDemoMode
                ? financeCommT.finance.overview.totalOutstanding
                : financeCommT.finance.live.overview.totalOutstanding
            }
            value={formatNpr(summary.total_outstanding_npr)}
            hint={`${
              isDemoMode
                ? financeCommT.finance.overview.overdueAccounts
                : financeCommT.finance.live.overview.overdueAccounts
            }: ${summary.overdue_accounts}`}
            icon={CreditCard}
          />
          <MetricStatCard
            label={
              isDemoMode
                ? financeCommT.finance.overview.studentsWithRecords
                : financeCommT.finance.live.overview.studentsWithRecords
            }
            value={String(summary.students_with_fee_records)}
            hint={isDemoMode ? financeCommT.finance.demoMode.sampleTag : undefined}
            icon={Users}
          />
          <MetricStatCard
            label={
              isDemoMode
                ? financeCommT.finance.overview.pendingVerifications
                : financeCommT.finance.live.overview.pendingVerifications
            }
            value={String(summary.pending_verifications)}
            hint={isDemoMode ? financeCommT.finance.demoMode.sampleTag : undefined}
            icon={Clock}
          />
          <MetricStatCard
            label={
              isDemoMode
                ? financeCommT.finance.overview.totalBilled
                : financeCommT.finance.live.overview.totalBilled
            }
            value={formatNpr(summary.total_billed_npr)}
            hint={isDemoMode ? financeCommT.finance.demoMode.sampleTag : financeCommT.common.currencyLabel}
            icon={BarChart3}
          />
          <MetricStatCard
            label={
              isDemoMode
                ? financeCommT.finance.overview.totalRefunded
                : financeCommT.finance.live.overview.totalRefunded
            }
            value={formatNpr(summary.total_refunded_npr)}
            hint={isDemoMode ? financeCommT.finance.demoMode.sampleTag : financeCommT.common.currencyLabel}
            icon={RotateCcw}
          />
        </div>
      ) : null}

      {canViewOrgSummary ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SurfaceCard className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--color-text)]">
                {isDemoMode
                  ? financeCommT.finance.overview.monthlyCollectionTitle
                  : financeCommT.finance.live.overview.monthlyCollectionTitle}
              </h2>
              {isDemoMode ? (
                <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  {financeCommT.finance.demoMode.badge}
                </span>
              ) : null}
            </div>
            {monthlyCollections.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">
                {financeCommT.finance.live.overview.monthlyEmpty}
              </p>
            ) : (
              <>
                <ul className="space-y-3">
                  {monthlyCollections.map((item) => {
                    const collectedPct = Math.max(4, Math.round((item.collectedNpr / maxMonthlyValue) * 100));
                    const billedPct = Math.max(4, Math.round((item.billedNpr / maxMonthlyValue) * 100));
                    return (
                      <li key={item.monthKey} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <span className="font-semibold text-[var(--color-text)]">
                            {language === 'ne' ? item.labelNe : item.labelEn}
                          </span>
                          <span className="font-mono tabular-nums-strict text-[var(--color-text-secondary)]">
                            {formatNpr(item.collectedNpr)} / {formatNpr(item.billedNpr)}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="h-2.5 w-full rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] overflow-hidden">
                            <div
                              className="h-full bg-[var(--color-primary)]"
                              style={{ width: `${collectedPct}%` }}
                              title={`${financeCommT.finance.overview.monthlyCollectedLabel}: ${formatNpr(item.collectedNpr)}`}
                            />
                          </div>
                          <div className="h-1.5 w-full rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] overflow-hidden">
                            <div
                              className="h-full bg-[var(--color-secondary)]"
                              style={{ width: `${billedPct}%` }}
                              title={`${financeCommT.finance.overview.monthlyBilledLabel}: ${formatNpr(item.billedNpr)}`}
                            />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--color-text-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-[var(--radius-sm)] bg-[var(--color-primary)]" />
                    {financeCommT.finance.overview.monthlyCollectedLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-[var(--radius-sm)] bg-[var(--color-secondary)]" />
                    {financeCommT.finance.overview.monthlyBilledLabel}
                  </span>
                </div>
              </>
            )}
          </SurfaceCard>

          <SurfaceCard className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--color-text)]">
                {isDemoMode
                  ? financeCommT.finance.overview.categoryBreakdownTitle
                  : financeCommT.finance.live.overview.categoryBreakdownTitle}
              </h2>
              {isDemoMode ? (
                <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  {financeCommT.finance.demoMode.badge}
                </span>
              ) : null}
            </div>
            {!summary.category_breakdown.length ? (
              <p className="text-sm text-[var(--color-text-muted)]">
                {isDemoMode
                  ? financeCommT.finance.overview.categoryBreakdownEmpty
                  : financeCommT.finance.live.overview.categoryBreakdownEmpty}
              </p>
            ) : (
              <ul className="space-y-3">
                {summary.category_breakdown.map((bucket) => {
                  const value = Number(bucket.value) || 0;
                  const widthPercent = Math.max(4, Math.round((value / maxCategoryValue) * 100));
                  return (
                    <li key={bucket.label} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-[var(--color-text)]">
                          {financeCommT.finance.categories[bucket.label] ?? bucket.label}
                        </span>
                        <span className="font-mono tabular-nums-strict text-[var(--color-text-secondary)]">
                          {formatNpr(value)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--color-primary)]"
                          style={{ width: `${widthPercent}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </SurfaceCard>
        </div>
      ) : null}

      <SurfaceCard className="space-y-5">
        <div className="flex items-start gap-3">
          <Calculator className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-[var(--color-text)]">
              {financeCommT.finance.overview.calculatorTitle}
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {financeCommT.finance.overview.calculatorSubtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextInput
            id="calc-base-fee"
            type="number"
            min="0"
            step="0.01"
            label={financeCommT.finance.overview.baseFeeLabel}
            value={baseAmount}
            onChange={(e) => setBaseAmount(e.target.value)}
          />
          <SelectInput
            id="calc-discount-type"
            label={financeCommT.finance.overview.discountTypeLabel}
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as DiscountValueType)}
            options={[
              { value: 'percentage', label: financeCommT.finance.overview.percentageType },
              { value: 'fixed', label: financeCommT.finance.overview.fixedType },
            ]}
          />
          <TextInput
            id="calc-discount-val"
            type="number"
            min="0"
            step="0.01"
            label={financeCommT.finance.overview.discountValueLabel}
            value={discountVal}
            onChange={(e) => setDiscountVal(e.target.value)}
          />
          <SelectInput
            id="calc-scholarship-type"
            label={financeCommT.finance.overview.scholarshipTypeLabel}
            value={scholarshipType}
            onChange={(e) => setScholarshipType(e.target.value as DiscountValueType)}
            options={[
              { value: 'percentage', label: financeCommT.finance.overview.percentageType },
              { value: 'fixed', label: financeCommT.finance.overview.fixedType },
            ]}
          />
          <TextInput
            id="calc-scholarship-val"
            type="number"
            min="0"
            step="0.01"
            label={financeCommT.finance.overview.scholarshipValueLabel}
            value={scholarshipVal}
            onChange={(e) => setScholarshipVal(e.target.value)}
          />
          <TextInput
            id="calc-installments"
            type="number"
            min="1"
            max="12"
            step="1"
            label={financeCommT.finance.overview.installmentCountLabel}
            value={installments}
            onChange={(e) => setInstallments(e.target.value)}
          />
          <TextInput
            id="calc-due-date"
            type="date"
            label={financeCommT.finance.overview.firstDueDateLabel}
            value={firstDueDate}
            onChange={(e) => setFirstDueDate(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-[var(--color-border)] pt-4 sm:grid-cols-3">
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] p-3.5">
            <p className="text-xs font-medium text-[var(--color-text-muted)]">
              {financeCommT.finance.overview.discountDeductedLabel}
            </p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums-strict text-[var(--color-text)]">
              {formatNpr(breakdown.discountAmountNpr)}
            </p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] p-3.5">
            <p className="text-xs font-medium text-[var(--color-text-muted)]">
              {financeCommT.finance.overview.scholarshipDeductedLabel}
            </p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums-strict text-[var(--color-text)]">
              {formatNpr(breakdown.scholarshipAmountNpr)}
            </p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--color-primary)] bg-[var(--color-accent-soft)] p-3.5">
            <p className="text-xs font-medium text-[var(--color-accent-soft-text)]">
              {financeCommT.finance.overview.netPayableLabel}
            </p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums-strict text-[var(--color-accent-soft-text)]">
              {formatNpr(breakdown.netPayableNpr)}
            </p>
          </div>
        </div>

        {schedule.length > 0 ? (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[var(--color-text)]">
              {financeCommT.finance.overview.schedulePreviewTitle}
            </h3>
            <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">#</th>
                    <th className="px-4 py-2.5 font-semibold">{financeCommT.common.date}</th>
                    <th className="px-4 py-2.5 text-right font-semibold">{financeCommT.common.amount}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {schedule.map((row) => (
                    <tr key={row.installment_number}>
                      <td className="px-4 py-2.5 font-medium text-[var(--color-text)]">
                        {row.installment_number}
                      </td>
                      <td className="px-4 py-2.5 font-mono tabular-nums-strict text-[var(--color-text-secondary)]">
                        {row.due_date}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums-strict text-[var(--color-text)]">
                        {formatNpr(row.amount_npr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </SurfaceCard>
    </div>
  );
}
