// Module imports and dependencies.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { AlertBanner, AppLink, Button, SurfaceCard } from '../components';
import { APP_ENV } from '../config/env';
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
import { getAuthTranslations } from '../locales/auth';
import { getFinanceCommTranslations } from '../locales/financeComm';
import {
  fetchAcademicClassesDetailed,
  type AcademicClassDetailRecord,
} from '../services/academics';
import {
  assignFeeStructureToClass,
  computeMonthlyCollectionsFromLedger,
  createFeeDiscount,
  createFeeStructure,
  createScholarship,
  fetchFeeDiscounts,
  fetchFeePayments,
  fetchFeeRefunds,
  fetchFeeStructures,
  fetchFinanceAuditLogs,
  fetchInstitutionFinanceSummary,
  fetchPaymentReceipts,
  fetchScholarships,
  fetchStudentFeeAccounts,
  processFeeRefund,
  recordManualFeePayment,
  verifyManualPayment,
} from '../services/finance';
import type {
  AppRole,
  DiscountValueType,
  FeeBillingFrequency,
  FeeCategory,
  FeeDiscountRecord,
  FeePaymentRecord,
  FeeRefundRecord,
  FeeStructureRecord,
  FinanceAuditLogRecord,
  InstitutionFinanceSummary,
  PaymentMethod,
  PaymentReceiptRecord,
  ScholarshipRecord,
  StudentFeeAccountRecord,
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
import { resolveProfileErrorFeedback } from '../utils/authIdentity';
import { roundNpr } from '../utils/finance';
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
 * Empty financial KPI summary used when live data has not loaded or no accounts exist.
 */
const EMPTY_FINANCE_SUMMARY: InstitutionFinanceSummary = {
  currency: 'NPR',
  total_billed_npr: 0,
  total_collected_npr: 0,
  total_outstanding_npr: 0,
  total_refunded_npr: 0,
  pending_verifications: 0,
  overdue_accounts: 0,
  students_with_fee_records: 0,
  category_breakdown: [],
};

/**
 * Role-aware Financial Management workspace backed by real RLS-protected Supabase records
 * in production and live environments, with in-memory preview strictly isolated to local unconfigured dev mode.
 */
export default function FinancePage() {
  // Shared hooks for language, auth, and active institution.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);
  const authT = getAuthTranslations(language);
  const {
    status,
    profileStatus,
    profileSyncReason,
    profileError,
    profile,
    user,
    refreshProfile,
    signOut,
  } = useAuth();
  const { activeInstitutionId, activeInstitution } = useActiveInstitution();

  const isDemoMode = APP_ENV.allowDemoMode && status === 'unconfigured';
  const isAuthenticated = status === 'authenticated';
  const isLive = isAuthenticated && Boolean(profile);
  const role: AppRole = profile?.primary_role ?? 'student';

  const allowManage = isDemoMode || (Boolean(profile) && canManageFinance(role));
  const allowOrgView = isDemoMode || (Boolean(profile) && canViewInstitutionFinance(role));

  // Memoize visible tabs across renders.
  const visibleTabs = useMemo<readonly FinanceTab[]>(() => {
    if (isDemoMode || (Boolean(profile) && canViewInstitutionFinance(role))) {
      return STAFF_TABS;
    }
    return FAMILY_TABS;
  }, [isDemoMode, profile, role]);

  // Component state for active tab.
  const [activeTab, setActiveTab] = useState<FinanceTab>(() => visibleTabs[0] ?? 'overview');

  // Isolated non-production dev demo state (only hydrated when isDemoMode === true).
  const [demoState, setDemoState] = useState<DemoFinanceWorkspaceState>(() =>
    createInitialDemoFinanceState(activeInstitutionId)
  );

  // Live Supabase finance state.
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [syncingProfile, setSyncingProfile] = useState(false);
  const [liveSummary, setLiveSummary] = useState<InstitutionFinanceSummary>(EMPTY_FINANCE_SUMMARY);
  const [liveFeeStructures, setLiveFeeStructures] = useState<FeeStructureRecord[]>([]);
  const [liveAccounts, setLiveAccounts] = useState<StudentFeeAccountRecord[]>([]);
  const [livePayments, setLivePayments] = useState<FeePaymentRecord[]>([]);
  const [liveReceipts, setLiveReceipts] = useState<PaymentReceiptRecord[]>([]);
  const [liveRefunds, setLiveRefunds] = useState<FeeRefundRecord[]>([]);
  const [liveDiscounts, setLiveDiscounts] = useState<FeeDiscountRecord[]>([]);
  const [liveScholarships, setLiveScholarships] = useState<ScholarshipRecord[]>([]);
  const [liveAuditLogs, setLiveAuditLogs] = useState<FinanceAuditLogRecord[]>([]);
  const [liveClasses, setLiveClasses] = useState<AcademicClassDetailRecord[]>([]);

  // Synchronize active tab when visible tabs change.
  useEffect(() => {
    if (!visibleTabs.includes(activeTab)) {
      setActiveTab(visibleTabs[0] ?? 'accounts');
    }
  }, [visibleTabs, activeTab]);

  // Loads live financial data from Supabase under Row Level Security.
  const loadLiveFinance = useCallback(async () => {
    if (isDemoMode || !isLive || !activeInstitutionId) {
      setLiveSummary(EMPTY_FINANCE_SUMMARY);
      setLiveFeeStructures([]);
      setLiveAccounts([]);
      setLivePayments([]);
      setLiveReceipts([]);
      setLiveRefunds([]);
      setLiveDiscounts([]);
      setLiveScholarships([]);
      setLiveAuditLogs([]);
      setLiveClasses([]);
      return;
    }

    setLiveLoading(true);
    setLiveError(null);
    try {
      const [
        structuresRes,
        accountsRes,
        paymentsRes,
        receiptsRes,
        refundsRes,
        classesRes,
        summaryRes,
        discountsRes,
        scholarshipsRes,
        auditRes,
      ] = await Promise.allSettled([
        fetchFeeStructures(activeInstitutionId),
        fetchStudentFeeAccounts(activeInstitutionId),
        fetchFeePayments(activeInstitutionId),
        fetchPaymentReceipts(activeInstitutionId),
        fetchFeeRefunds(activeInstitutionId),
        fetchAcademicClassesDetailed(activeInstitutionId),
        allowOrgView ? fetchInstitutionFinanceSummary(activeInstitutionId) : Promise.resolve(null),
        allowOrgView ? fetchFeeDiscounts(activeInstitutionId) : Promise.resolve([]),
        allowOrgView ? fetchScholarships(activeInstitutionId) : Promise.resolve([]),
        allowOrgView ? fetchFinanceAuditLogs(activeInstitutionId) : Promise.resolve([]),
      ]);

      const nextStructures = structuresRes.status === 'fulfilled' ? structuresRes.value : [];
      const nextAccounts = accountsRes.status === 'fulfilled' ? accountsRes.value : [];
      const nextPayments = paymentsRes.status === 'fulfilled' ? paymentsRes.value : [];
      const nextReceipts = receiptsRes.status === 'fulfilled' ? receiptsRes.value : [];
      const nextRefunds = refundsRes.status === 'fulfilled' ? refundsRes.value : [];
      const nextClasses = classesRes.status === 'fulfilled' ? classesRes.value : [];
      const nextDiscounts = discountsRes.status === 'fulfilled' ? discountsRes.value : [];
      const nextScholarships = scholarshipsRes.status === 'fulfilled' ? scholarshipsRes.value : [];
      const nextAuditLogs = auditRes.status === 'fulfilled' ? auditRes.value : [];

      setLiveFeeStructures(nextStructures);
      setLiveAccounts(nextAccounts);
      setLivePayments(nextPayments);
      setLiveReceipts(nextReceipts);
      setLiveRefunds(nextRefunds);
      setLiveClasses(nextClasses);
      setLiveDiscounts(nextDiscounts);
      setLiveScholarships(nextScholarships);
      setLiveAuditLogs(nextAuditLogs);

      const distinctStudents = new Set(
        nextAccounts.filter((a) => a.status !== 'cancelled').map((a) => a.student_user_id)
      ).size;

      if (allowOrgView && summaryRes.status === 'fulfilled' && summaryRes.value) {
        setLiveSummary({
          ...summaryRes.value,
          students_with_fee_records: Math.max(
            summaryRes.value.students_with_fee_records || 0,
            distinctStudents
          ),
        });
      } else {
        const activeAccounts = nextAccounts.filter((a) => a.status !== 'cancelled');
        const categoryTotals = new Map<FeeCategory, number>();
        let billed = 0;
        let collected = 0;
        let outstanding = 0;
        let refunded = 0;
        let overdue = 0;

        for (const acc of activeAccounts) {
          billed = roundNpr(billed + Number(acc.net_amount_npr));
          collected = roundNpr(collected + Number(acc.paid_amount_npr));
          outstanding = roundNpr(outstanding + Number(acc.balance_npr));
          refunded = roundNpr(refunded + Number(acc.refunded_amount_npr));
          if (acc.status === 'overdue') overdue += 1;
          categoryTotals.set(
            acc.category,
            roundNpr((categoryTotals.get(acc.category) ?? 0) + Number(acc.net_amount_npr))
          );
        }

        const pendingVerifications = nextPayments.filter(
          (p) => p.status === 'pending' || p.status === 'awaiting_verification'
        ).length;

        setLiveSummary({
          currency: 'NPR',
          total_billed_npr: billed,
          total_collected_npr: collected,
          total_outstanding_npr: outstanding,
          total_refunded_npr: refunded,
          pending_verifications: pendingVerifications,
          overdue_accounts: overdue,
          students_with_fee_records: distinctStudents,
          category_breakdown: Array.from(categoryTotals.entries()).map(([label, value]) => ({
            label,
            value,
          })),
        });
      }

      const criticalFailure =
        structuresRes.status === 'rejected' &&
        accountsRes.status === 'rejected' &&
        paymentsRes.status === 'rejected';
      if (criticalFailure) {
        setLiveError(financeCommT.common.errorGeneric);
      }
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : financeCommT.common.errorGeneric);
    } finally {
      setLiveLoading(false);
    }
  }, [isDemoMode, isLive, activeInstitutionId, allowOrgView, financeCommT.common.errorGeneric]);

  useEffect(() => {
    void loadLiveFinance();
  }, [loadLiveFinance]);

  // Memoized monthly collections for live PostgreSQL data.
  const liveMonthlyCollections = useMemo(
    () => computeMonthlyCollectionsFromLedger(liveAccounts, livePayments),
    [liveAccounts, livePayments]
  );

  // Memoized callback for isolated dev demo reset.
  const handleResetDemo = useCallback(() => {
    setDemoState(createInitialDemoFinanceState(activeInstitutionId));
  }, [activeInstitutionId]);

  // Demo computed views (used strictly when isDemoMode === true).
  const demoSummary = useMemo(() => computeDemoFinanceSummary(demoState), [demoState]);
  const demoRoleScoped = useMemo(
    () => filterDemoFinanceByRole(demoState, role, isDemoMode),
    [demoState, role, isDemoMode]
  );

  // Unified mutation handlers branching cleanly between live Supabase DB and dev-only demo mode.
  const handleCreateFee = useCallback(
    async (input: {
      name: string;
      category: FeeCategory;
      frequency: FeeBillingFrequency;
      amountNpr: number;
      dueDate: string | null;
      description: string | null;
      isOptional: boolean;
    }) => {
      if (isDemoMode) {
        setDemoState((prev) =>
          addDemoFeeStructure(prev, {
            institutionId: activeInstitutionId,
            classId: null,
            ...input,
          })
        );
        return;
      }
      if (!activeInstitutionId) {
        throw new Error(financeCommT.common.noInstitutionTitle);
      }
      await createFeeStructure({
        institutionId: activeInstitutionId,
        ...input,
        createdBy: user?.id ?? profile?.id ?? null,
      });
      await loadLiveFinance();
    },
    [
      isDemoMode,
      activeInstitutionId,
      financeCommT.common.noInstitutionTitle,
      user?.id,
      profile?.id,
      loadLiveFinance,
    ]
  );

  const handleAssignFeeToClass = useCallback(
    async (feeStructureId: string, targetClassIdOrLabel: string): Promise<number> => {
      if (isDemoMode) {
        let assignedCount = 0;
        setDemoState((prev) => {
          const result = assignDemoFeeToSampleClass(prev, {
            feeStructureId,
            classLabel: targetClassIdOrLabel,
          });
          assignedCount = result.assignedCount;
          return result.nextState;
        });
        return assignedCount || 1;
      }
      const assigned = await assignFeeStructureToClass(feeStructureId, targetClassIdOrLabel);
      await loadLiveFinance();
      return assigned;
    },
    [isDemoMode, loadLiveFinance]
  );

  const handleCreateDiscount = useCallback(
    async (input: { name: string; valueType: DiscountValueType; value: number }) => {
      if (isDemoMode) {
        setDemoState((prev) =>
          addDemoDiscount(prev, {
            institutionId: activeInstitutionId,
            ...input,
          })
        );
        return;
      }
      if (!activeInstitutionId) {
        throw new Error(financeCommT.common.noInstitutionTitle);
      }
      await createFeeDiscount({
        institutionId: activeInstitutionId,
        ...input,
        createdBy: user?.id ?? profile?.id ?? null,
      });
      await loadLiveFinance();
    },
    [
      isDemoMode,
      activeInstitutionId,
      financeCommT.common.noInstitutionTitle,
      user?.id,
      profile?.id,
      loadLiveFinance,
    ]
  );

  const handleCreateScholarship = useCallback(
    async (input: {
      name: string;
      valueType: DiscountValueType;
      value: number;
      budgetNpr: number | null;
    }) => {
      if (isDemoMode) {
        setDemoState((prev) =>
          addDemoScholarship(prev, {
            institutionId: activeInstitutionId,
            ...input,
          })
        );
        return;
      }
      if (!activeInstitutionId) {
        throw new Error(financeCommT.common.noInstitutionTitle);
      }
      await createScholarship({
        institutionId: activeInstitutionId,
        ...input,
        createdBy: user?.id ?? profile?.id ?? null,
      });
      await loadLiveFinance();
    },
    [
      isDemoMode,
      activeInstitutionId,
      financeCommT.common.noInstitutionTitle,
      user?.id,
      profile?.id,
      loadLiveFinance,
    ]
  );

  const handleRecordPayment = useCallback(
    async (input: {
      account: StudentFeeAccountRecord;
      amountNpr: number;
      method: PaymentMethod;
      idempotencyKey: string;
      transactionReference?: string | null;
      notes?: string | null;
    }) => {
      if (isDemoMode) {
        setDemoState((prev) =>
          recordDemoPaymentPreview(prev, {
            accountId: input.account.id,
            amountNpr: input.amountNpr,
            method: input.method,
            idempotencyKey: input.idempotencyKey,
            transactionReference: input.transactionReference,
            notes: input.notes,
          })
        );
        return;
      }
      if (!activeInstitutionId) {
        throw new Error(financeCommT.common.noInstitutionTitle);
      }
      await recordManualFeePayment({
        institutionId: activeInstitutionId,
        account: input.account,
        amountNpr: input.amountNpr,
        method: input.method,
        idempotencyKey: input.idempotencyKey,
        transactionReference: input.transactionReference,
        notes: input.notes,
        recordedBy: user?.id ?? profile?.id ?? null,
      });
      await loadLiveFinance();
    },
    [
      isDemoMode,
      activeInstitutionId,
      financeCommT.common.noInstitutionTitle,
      user?.id,
      profile?.id,
      loadLiveFinance,
    ]
  );

  const handleVerifyPayment = useCallback(
    async (paymentId: string, approve: boolean) => {
      if (isDemoMode) {
        setDemoState((prev) => verifyDemoPaymentPreview(prev, { paymentId, approve }));
        return;
      }
      await verifyManualPayment(paymentId, approve);
      await loadLiveFinance();
    },
    [isDemoMode, loadLiveFinance]
  );

  const handleRefundPayment = useCallback(
    async (input: { paymentId: string; amountNpr: number; reason: string }) => {
      if (isDemoMode) {
        setDemoState((prev) => processDemoRefundPreview(prev, input));
        return;
      }
      await processFeeRefund(input);
      await loadLiveFinance();
    },
    [isDemoMode, loadLiveFinance]
  );

  // Guard authenticated sessions waiting for profile initialization in production/live mode.
  if (isAuthenticated && !profile) {
    if (profileStatus === 'loading' || profileStatus === 'idle') {
      return (
        <div className="space-y-6">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--color-text)] sm:text-3xl">
            {financeCommT.finance.live.title}
          </h1>
          <SurfaceCard className="max-w-2xl p-6">
            <p className="text-sm font-medium text-[var(--color-text-secondary)]">
              {authT.guards.loadingProfile}
            </p>
          </SurfaceCard>
        </div>
      );
    }
    const diag = resolveProfileErrorFeedback(
      profileError ?? {
        kind:
          profileStatus === 'missing'
            ? profileSyncReason === 'missing_rpc'
              ? 'missing_rpc'
              : 'profile_not_found'
            : profileSyncReason === 'permission_denied'
              ? 'permission_denied'
              : 'unknown',
      },
      authT
    );
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--color-text)] sm:text-3xl">
          {financeCommT.finance.live.title}
        </h1>
        <SurfaceCard className="max-w-2xl space-y-4">
          <AlertBanner tone={diag.tone} title={diag.title}>
            <div className="space-y-2">
              <p>{diag.body}</p>
              {diag.hint ? <p className="text-xs opacity-90">{diag.hint}</p> : null}
              {diag.refCode ? <p className="font-mono text-xs opacity-80">{diag.refCode}</p> : null}
            </div>
          </AlertBanner>
          <div className="flex flex-wrap gap-3">
            {!diag.requiresReauth ? (
              <Button
                type="button"
                disabled={syncingProfile}
                onClick={async () => {
                  setSyncingProfile(true);
                  try {
                    await refreshProfile();
                  } finally {
                    setSyncingProfile(false);
                  }
                }}
              >
                <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {profileStatus === 'missing'
                  ? authT.guards.syncProfileButton
                  : authT.guards.retryButton}
              </Button>
            ) : null}
            <Button
              type="button"
              variant={diag.requiresReauth ? 'primary' : 'outline'}
              onClick={() => void signOut()}
            >
              {authT.guards.signOutButton}
            </Button>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  const displayedSummary = isDemoMode ? demoSummary : liveSummary;
  const displayedMonthly = isDemoMode ? demoState.monthlyCollections : liveMonthlyCollections;
  const displayedFeeStructures = isDemoMode ? demoState.feeStructures : liveFeeStructures;
  const displayedAccounts = isDemoMode ? demoRoleScoped.accounts : liveAccounts;
  const displayedPayments = isDemoMode ? demoRoleScoped.payments : livePayments;
  const displayedRefunds = isDemoMode ? demoRoleScoped.refunds : liveRefunds;
  const displayedReceipts = isDemoMode ? demoRoleScoped.receipts : liveReceipts;
  const displayedAuditLogs = isDemoMode ? demoState.auditLogs : liveAuditLogs;
  const displayedDiscounts = isDemoMode ? demoState.discounts : liveDiscounts;
  const displayedScholarships = isDemoMode ? demoState.scholarships : liveScholarships;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--color-text)] sm:text-3xl">
              {isDemoMode ? financeCommT.finance.title : financeCommT.finance.live.title}
            </h1>
            {isDemoMode ? (
              <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[var(--color-info)]">
                {financeCommT.finance.demoMode.badge}
              </span>
            ) : null}
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] max-w-2xl">
            {isDemoMode ? financeCommT.finance.subtitle : financeCommT.finance.live.subtitle}
          </p>
          {activeInstitution ? (
            <p className="text-xs font-medium text-[var(--color-primary)]">
              {activeInstitution.name} · {financeCommT.common.currencyLabel}
            </p>
          ) : null}
        </div>
        {isDemoMode ? (
          <Button type="button" variant="outline" size="sm" onClick={handleResetDemo}>
            <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {financeCommT.finance.demoMode.resetButton}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={liveLoading || !activeInstitutionId}
            onClick={() => void loadLiveFinance()}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {liveLoading ? financeCommT.common.loading : financeCommT.common.refresh}
          </Button>
        )}
      </div>

      {isDemoMode ? (
        <div className="print:hidden">
          <DemoModeBanner />
        </div>
      ) : null}

      {!isDemoMode && !activeInstitutionId ? (
        <AlertBanner tone="warning" title={financeCommT.common.noInstitutionTitle}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>{financeCommT.common.noInstitutionBody}</p>
            <AppLink
              to="/dashboard/institutions"
              className="inline-flex min-h-[36px] items-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 text-xs font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
            >
              {financeCommT.common.openInstitutions}
            </AppLink>
          </div>
        </AlertBanner>
      ) : null}

      {!isDemoMode && liveError ? (
        <AlertBanner tone="error">{liveError}</AlertBanner>
      ) : null}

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
            isDemoMode={isDemoMode}
            summary={displayedSummary}
            monthlyCollections={displayedMonthly}
            canViewOrgSummary={allowOrgView}
          />
        ) : null}

        {activeTab === 'fees' ? (
          <FeeStructuresPanel
            isDemoMode={isDemoMode}
            canManage={allowManage}
            feeStructures={displayedFeeStructures}
            classes={liveClasses}
            onCreateFee={handleCreateFee}
            onAssignFeeToClass={handleAssignFeeToClass}
          />
        ) : null}

        {activeTab === 'accounts' ? (
          <StudentFeesPanel
            isDemoMode={isDemoMode}
            role={role}
            accounts={displayedAccounts}
          />
        ) : null}

        {activeTab === 'payments' ? (
          <PaymentsVerificationPanel
            isDemoMode={isDemoMode}
            canManage={allowManage}
            accounts={displayedAccounts}
            payments={displayedPayments}
            refunds={displayedRefunds}
            auditLogs={displayedAuditLogs}
            onRecordPayment={handleRecordPayment}
            onVerifyPayment={handleVerifyPayment}
            onRefundPayment={handleRefundPayment}
          />
        ) : null}

        {activeTab === 'concessions' ? (
          <DiscountsScholarshipsPanel
            isDemoMode={isDemoMode}
            canManage={allowManage}
            discounts={displayedDiscounts}
            scholarships={displayedScholarships}
            onCreateDiscount={handleCreateDiscount}
            onCreateScholarship={handleCreateScholarship}
          />
        ) : null}

        {activeTab === 'receipts' ? (
          <ReceiptsReportsPanel
            isDemoMode={isDemoMode}
            institution={activeInstitution}
            receipts={displayedReceipts}
            accounts={displayedAccounts}
            payments={displayedPayments}
            monthlyCollections={displayedMonthly}
            canExportLedger={allowOrgView}
          />
        ) : null}
      </div>
    </div>
  );
}
