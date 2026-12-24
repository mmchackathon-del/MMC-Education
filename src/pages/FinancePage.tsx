// Module imports and dependencies.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '../components';
import {
  DemoModeBanner,
  DiscountsScholarshipsPanel,
  FeeStructuresPanel,
  FinanceOverviewPanel,
  PaymentsVerificationPanel,
  ReceiptsReportsPanel,
  StudentFeesPanel,
} from '../features/finance';
import { useActiveInstitution } from '../hooks/useActiveInstitution';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getFinanceCommTranslations } from '../locales/financeComm';
import type {
  AppRole,
  DiscountValueType,
  FeeBillingFrequency,
  FeeCategory,
  PaymentMethod,
} from '../types';
import {
  addDemoDiscount,
  addDemoFeeStructure,
  addDemoScholarship,
  assignDemoFeeToSampleClass,
  computeDemoFinanceSummary,
  createInitialDemoFinanceState,
  filterDemoFinanceByRole,
  processDemoRefundPreview,
  recordDemoPaymentPreview,
  verifyDemoPaymentPreview,
  type DemoFinanceWorkspaceState,
} from '../utils/demoFinance';
import { canManageFinance, canViewInstitutionFinance } from '../utils/rbac';

/**
 * Type alias defining FinanceTab.
 */
type FinanceTab =
  | 'overview'
  | 'fees'
  | 'accounts'
  | 'payments'
  | 'concessions'
  | 'receipts';

/**
 * Static staff tabs configuration mapping.
 */
const STAFF_TABS: readonly FinanceTab[] = [
  'overview',
  'fees',
  'accounts',
  'payments',
  'concessions',
  'receipts',
];

/**
 * Static family tabs configuration mapping.
 */
const FAMILY_TABS: readonly FinanceTab[] = ['accounts', 'payments', 'receipts', 'overview'];

/**
 * Role-aware Financial Management showcase running strictly in isolated DEMO MODE without real transactions.
 */
export default function FinancePage() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);
  // Shared hooks for auth, active institution.
  const { status, profile } = useAuth();
  const { activeInstitutionId, activeInstitution } = useActiveInstitution();

  const isPreview = status === 'unconfigured';
  const role: AppRole = profile?.primary_role ?? 'student';

  const allowManage = isPreview || canManageFinance(role);
  const allowOrgView = isPreview || canViewInstitutionFinance(role);

  // Memoize visible tabs across renders.
  const visibleTabs = useMemo<readonly FinanceTab[]>(() => {
    if (isPreview || canViewInstitutionFinance(role)) {
      return STAFF_TABS;
    }
    return FAMILY_TABS;
  }, [isPreview, role]);

  // Component state for active tab, demo state.
  const [activeTab, setActiveTab] = useState<FinanceTab>(() => visibleTabs[0] ?? 'overview');
  const [demoState, setDemoState] = useState<DemoFinanceWorkspaceState>(() =>
    createInitialDemoFinanceState(activeInstitutionId)
  );

  // Synchronize derived local state when dependencies change.
  useEffect(() => {
    if (!visibleTabs.includes(activeTab)) {
      setActiveTab(visibleTabs[0] ?? 'accounts');
    }
  }, [visibleTabs, activeTab]);

  // Memoized callback for handle reset demo.
  const handleResetDemo = useCallback(() => {
    setDemoState(createInitialDemoFinanceState(activeInstitutionId));
  }, [activeInstitutionId]);

  // Memoize summary across renders.
  const summary = useMemo(() => computeDemoFinanceSummary(demoState), [demoState]);
  // Memoize role scoped across renders.
  const roleScoped = useMemo(
    () => filterDemoFinanceByRole(demoState, role, isPreview),
    [demoState, role, isPreview]
  );

  // Memoized callback for handle create demo fee.
  const handleCreateDemoFee = useCallback(
    (input: {
      name: string;
      category: FeeCategory;
      frequency: FeeBillingFrequency;
      amountNpr: number;
      dueDate: string | null;
      description: string | null;
      isOptional: boolean;
    }) => {
      setDemoState((prev) =>
        addDemoFeeStructure(prev, {
          institutionId: activeInstitutionId,
          classId: null,
          ...input,
        })
      );
    },
    [activeInstitutionId]
  );

  // Memoized callback for handle assign demo fee.
  const handleAssignDemoFee = useCallback((feeStructureId: string, classLabel: string) => {
    let assignedCount = 0;
    setDemoState((prev) => {
      const result = assignDemoFeeToSampleClass(prev, { feeStructureId, classLabel });
      assignedCount = result.assignedCount;
      return result.nextState;
    });
    return assignedCount || 1;
  }, []);

  // Memoized callback for handle create demo discount.
  const handleCreateDemoDiscount = useCallback(
    (input: { name: string; valueType: DiscountValueType; value: number }) => {
      setDemoState((prev) =>
        addDemoDiscount(prev, {
          institutionId: activeInstitutionId,
          ...input,
        })
      );
    },
    [activeInstitutionId]
  );

  // Memoized callback for handle create demo scholarship.
  const handleCreateDemoScholarship = useCallback(
    (input: {
      name: string;
      valueType: DiscountValueType;
      value: number;
      budgetNpr: number | null;
    }) => {
      setDemoState((prev) =>
        addDemoScholarship(prev, {
          institutionId: activeInstitutionId,
          ...input,
        })
      );
    },
    [activeInstitutionId]
  );

  // Memoized callback for handle record demo payment.
  const handleRecordDemoPayment = useCallback(
    (input: {
      accountId: string;
      amountNpr: number;
      method: PaymentMethod;
      idempotencyKey: string;
      transactionReference?: string | null;
      notes?: string | null;
    }) => {
      setDemoState((prev) => recordDemoPaymentPreview(prev, input));
    },
    []
  );

  // Memoized callback for handle verify demo payment.
  const handleVerifyDemoPayment = useCallback((paymentId: string, approve: boolean) => {
    setDemoState((prev) => verifyDemoPaymentPreview(prev, { paymentId, approve }));
  }, []);

  // Memoized callback for handle refund demo payment.
  const handleRefundDemoPayment = useCallback(
    (input: { paymentId: string; amountNpr: number; reason: string }) => {
      setDemoState((prev) => processDemoRefundPreview(prev, input));
    },
    []
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--color-text)] sm:text-3xl">
              {financeCommT.finance.title}
            </h1>
            <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[var(--color-info)]">
              {financeCommT.finance.demoMode.badge}
            </span>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] max-w-2xl">
            {financeCommT.finance.subtitle}
          </p>
          {activeInstitution ? (
            <p className="text-xs font-medium text-[var(--color-primary)]">
              {activeInstitution.name} · {financeCommT.common.currencyLabel}
            </p>
          ) : null}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={handleResetDemo}>
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
          {financeCommT.finance.demoMode.resetButton}
        </Button>
      </div>

      <div className="print:hidden">
        <DemoModeBanner />
      </div>

      <div
        role="tablist"
        aria-label={financeCommT.finance.tabsLabel}
        className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3 print:hidden"
      >
        {visibleTabs.map((tab) => {
          const isSelected = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab)}
              className={[
                'min-h-[44px] rounded-[var(--radius-md)] border px-4 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap',
                isSelected
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]',
              ].join(' ')}
            >
              {financeCommT.finance.tabs[tab]}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {activeTab === 'overview' ? (
          <FinanceOverviewPanel
            summary={summary}
            monthlyCollections={demoState.monthlyCollections}
            canViewOrgSummary={allowOrgView}
          />
        ) : null}

        {activeTab === 'fees' ? (
          <FeeStructuresPanel
            canManage={allowManage}
            feeStructures={demoState.feeStructures}
            onCreateDemoFee={handleCreateDemoFee}
            onAssignDemoFee={handleAssignDemoFee}
          />
        ) : null}

        {activeTab === 'accounts' ? (
          <StudentFeesPanel role={role} accounts={roleScoped.accounts} />
        ) : null}

        {activeTab === 'payments' ? (
          <PaymentsVerificationPanel
            canManage={allowManage}
            accounts={roleScoped.accounts}
            payments={roleScoped.payments}
            refunds={roleScoped.refunds}
            auditLogs={demoState.auditLogs}
            onRecordDemoPayment={handleRecordDemoPayment}
            onVerifyDemoPayment={handleVerifyDemoPayment}
            onRefundDemoPayment={handleRefundDemoPayment}
          />
        ) : null}

        {activeTab === 'concessions' ? (
          <DiscountsScholarshipsPanel
            canManage={allowManage}
            discounts={demoState.discounts}
            scholarships={demoState.scholarships}
            onCreateDemoDiscount={handleCreateDemoDiscount}
            onCreateDemoScholarship={handleCreateDemoScholarship}
          />
        ) : null}

        {activeTab === 'receipts' ? (
          <ReceiptsReportsPanel
            institution={activeInstitution}
            receipts={roleScoped.receipts}
            accounts={roleScoped.accounts}
            payments={roleScoped.payments}
            monthlyCollections={demoState.monthlyCollections}
            canExportLedger={allowOrgView}
          />
        ) : null}
      </div>
    </div>
  );
}
