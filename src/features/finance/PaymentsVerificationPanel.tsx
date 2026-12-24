// Module imports and dependencies.
import { useMemo, useState, type FormEvent } from 'react';
import { CreditCard } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getFinanceCommTranslations } from '../../locales/financeComm';
import type {
  FeePaymentRecord,
  FeeRefundRecord,
  FinanceAuditLogRecord,
  PaymentMethod,
  PaymentStatus,
  StudentFeeAccountRecord,
} from '../../types';
import {
  canVerifyPaymentStatus,
  createPaymentIdempotencyKey,
  formatNpr,
} from '../../utils/finance';
import { DemoModeBanner } from './DemoModeBanner';

/**
 * Props contract for PaymentsVerificationPanel.
 */
interface PaymentsVerificationPanelProps {
  isDemoMode?: boolean;
  canManage: boolean;
  accounts: StudentFeeAccountRecord[];
  payments: FeePaymentRecord[];
  refunds: FeeRefundRecord[];
  auditLogs: FinanceAuditLogRecord[];
  onRecordPayment: (input: {
    account: StudentFeeAccountRecord;
    amountNpr: number;
    method: PaymentMethod;
    idempotencyKey: string;
    transactionReference?: string | null;
    notes?: string | null;
  }) => Promise<void> | void;
  onVerifyPayment: (paymentId: string, approve: boolean) => Promise<void> | void;
  onRefundPayment: (input: {
    paymentId: string;
    amountNpr: number;
    reason: string;
  }) => Promise<void> | void;
}

/**
 * Type alias defining PaymentFilter.
 */
type PaymentFilter = 'all' | 'completed' | 'pending' | 'other';

/**
 * Style class lookup for payment badge.
 */
const PAYMENT_BADGE: Record<PaymentStatus, string> = {
  completed: 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success-border)]',
  awaiting_verification: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning-border)]',
  pending: 'bg-[var(--color-info-bg)] text-[var(--color-info)] border-[var(--color-info-border)]',
  rejected: 'bg-[var(--color-error-bg)] text-[var(--color-error)] border-[var(--color-error-border)]',
  failed: 'bg-[var(--color-error-bg)] text-[var(--color-error)] border-[var(--color-error-border)]',
  refunded: 'bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
};

/**
 * Displays and verifies manual fee payments, refunds, and financial audit logs.
 */
export function PaymentsVerificationPanel({
  isDemoMode = false,
  canManage,
  accounts,
  payments,
  refunds,
  auditLogs,
  onRecordPayment,
  onVerifyPayment,
  onRefundPayment,
}: PaymentsVerificationPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);

  const keyPrefix = isDemoMode ? 'DEMO' : 'PAY';
  // Component state for form controls and action locks.
  const [accountId, setAccountId] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => createPaymentIdempotencyKey(keyPrefix));
  const [filter, setFilter] = useState<PaymentFilter>('all');
  const [refundTargetId, setRefundTargetId] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  const openAccounts = accounts.filter((a) => Number(a.balance_npr) > 0);
  const selectedAccount = accounts.find((a) => a.id === accountId) ?? null;

  const paymentMethodsCopy = isDemoMode
    ? financeCommT.finance.paymentMethods
    : financeCommT.finance.live.paymentMethods;
  const paymentStatusesCopy = isDemoMode
    ? financeCommT.finance.paymentStatuses
    : financeCommT.finance.live.paymentStatuses;

  // Memoize filtered payments across renders.
  const filteredPayments = useMemo(() => {
    if (filter === 'all') return payments;
    if (filter === 'completed') return payments.filter((p) => p.status === 'completed');
    if (filter === 'pending') {
      return payments.filter((p) => p.status === 'pending' || p.status === 'awaiting_verification');
    }
    return payments.filter(
      (p) => p.status === 'rejected' || p.status === 'failed' || p.status === 'refunded'
    );
  }, [payments, filter]);

  // Handles record event.
  const handleRecord = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAccount || !canManage || submitting) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      await onRecordPayment({
        account: selectedAccount,
        amountNpr: Number(amount),
        method,
        idempotencyKey,
        transactionReference: reference || null,
        notes: notes || null,
      });
      setAmount('');
      setReference('');
      setNotes('');
      setIdempotencyKey(createPaymentIdempotencyKey(keyPrefix));
      setFeedback({
        tone: 'success',
        message: isDemoMode
          ? financeCommT.finance.demoMode.simulatedActionNotice
          : financeCommT.finance.live.savedNotice,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : financeCommT.common.errorGeneric,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles verify event.
  const handleVerify = async (paymentId: string, approve: boolean) => {
    if (busyPaymentId) return;
    setFeedback(null);
    setBusyPaymentId(paymentId);
    try {
      await onVerifyPayment(paymentId, approve);
      setFeedback({
        tone: 'success',
        message: isDemoMode
          ? financeCommT.finance.demoMode.simulatedActionNotice
          : financeCommT.finance.live.savedNotice,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : financeCommT.common.errorGeneric,
      });
    } finally {
      setBusyPaymentId(null);
    }
  };

  // Handles process refund event.
  const handleProcessRefund = async (e: FormEvent) => {
    e.preventDefault();
    if (!refundTargetId || submitting) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      await onRefundPayment({
        paymentId: refundTargetId,
        amountNpr: Number(refundAmount),
        reason: refundReason,
      });
      setRefundTargetId(null);
      setRefundAmount('');
      setRefundReason('');
      setFeedback({
        tone: 'success',
        message: isDemoMode
          ? financeCommT.finance.demoMode.simulatedActionNotice
          : financeCommT.finance.live.savedNotice,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : financeCommT.common.errorGeneric,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {canManage ? (
        <SurfaceCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--color-text)]">
              {isDemoMode
                ? financeCommT.finance.payments.recordTitle
                : financeCommT.finance.live.payments.recordTitle}
            </h2>
            {isDemoMode ? (
              <span className="rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-info)]">
                {financeCommT.finance.demoMode.badge}
              </span>
            ) : null}
          </div>
          {isDemoMode ? <DemoModeBanner compact /> : null}
          <form onSubmit={handleRecord} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <SelectInput
                id="pay-account"
                required
                label={
                  isDemoMode
                    ? financeCommT.finance.payments.accountLabel
                    : financeCommT.finance.live.payments.accountLabel
                }
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                options={[
                  {
                    value: '',
                    label: isDemoMode
                      ? financeCommT.finance.payments.selectAccount
                      : financeCommT.finance.live.payments.selectAccount,
                  },
                  ...openAccounts.map((acc) => ({
                    value: acc.id,
                    label: `${acc.student_name ?? 'Student'} · ${acc.title} — ${formatNpr(Number(acc.balance_npr))}`,
                  })),
                ]}
              />
              <SelectInput
                id="pay-method"
                label={
                  isDemoMode
                    ? financeCommT.finance.payments.methodLabel
                    : financeCommT.finance.live.payments.methodLabel
                }
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                options={(Object.keys(paymentMethodsCopy) as PaymentMethod[]).map((m) => ({
                  value: m,
                  label: paymentMethodsCopy[m],
                }))}
              />
              <TextInput
                id="pay-amount"
                type="number"
                required
                min="0.01"
                step="0.01"
                label={financeCommT.finance.payments.amountLabel}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <TextInput
                id="pay-reference"
                label={
                  isDemoMode
                    ? financeCommT.finance.payments.referenceLabel
                    : financeCommT.finance.live.payments.referenceLabel
                }
                placeholder={
                  isDemoMode
                    ? financeCommT.finance.payments.referencePlaceholder
                    : financeCommT.finance.live.payments.referencePlaceholder
                }
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
              <TextInput
                id="pay-notes"
                label={financeCommT.finance.payments.notesLabel}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <TextInput
                id="pay-idempotency"
                readOnly
                label={
                  isDemoMode
                    ? financeCommT.finance.payments.idempotencyLabel
                    : financeCommT.finance.live.payments.idempotencyLabel
                }
                value={idempotencyKey}
              />
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">
              {isDemoMode
                ? financeCommT.finance.payments.duplicateGuardHint
                : financeCommT.finance.live.payments.duplicateGuardHint}
            </p>
            <div className="flex justify-end">
              <Button type="submit" disabled={!selectedAccount || submitting}>
                {submitting
                  ? financeCommT.common.saving
                  : isDemoMode
                    ? financeCommT.finance.payments.submitButton
                    : financeCommT.finance.live.payments.submitButton}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            {isDemoMode
              ? financeCommT.finance.payments.heading
              : financeCommT.finance.live.payments.heading}
          </h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', financeCommT.finance.payments.filterAll],
                ['completed', financeCommT.finance.payments.filterCompleted],
                ['pending', financeCommT.finance.payments.filterPending],
                ['other', financeCommT.finance.payments.filterOther],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={[
                  'min-h-[44px] rounded-[var(--radius-md)] border px-3 text-xs font-semibold cursor-pointer transition-colors',
                  filter === key
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]',
                ].join(' ')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center space-y-2">
            <CreditCard className="h-8 w-8 text-[var(--color-text-muted)]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {isDemoMode
                ? financeCommT.finance.payments.emptyTitle
                : financeCommT.finance.live.payments.emptyTitle}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--color-border)] text-[var(--color-text-secondary)]">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">{financeCommT.common.date}</th>
                  <th className="py-2.5 pr-4 font-semibold">{financeCommT.finance.accounts.studentColumn}</th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {isDemoMode
                      ? financeCommT.finance.payments.methodLabel
                      : financeCommT.finance.live.payments.methodLabel}
                  </th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {isDemoMode
                      ? financeCommT.finance.payments.referenceLabel
                      : financeCommT.finance.live.payments.referenceLabel}
                  </th>
                  <th className="py-2.5 pr-4 text-right font-semibold">{financeCommT.common.amount}</th>
                  <th className="py-2.5 pr-4 font-semibold">{financeCommT.common.status}</th>
                  {canManage ? <th className="py-2.5 font-semibold">{financeCommT.common.actions}</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filteredPayments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="py-3 pr-4 font-mono tabular-nums-strict text-[var(--color-text-secondary)]">
                      {pay.paid_at.slice(0, 10)}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[var(--color-text)]">
                        {pay.student_name ?? pay.student_user_id}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)]">{pay.fee_title ?? '—'}</p>
                    </td>
                    <td className="py-3 pr-4 text-[var(--color-text)]">
                      {paymentMethodsCopy[pay.method]}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[var(--color-text-secondary)]">
                      {pay.transaction_reference ?? pay.idempotency_key.slice(0, 16)}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono font-semibold tabular-nums-strict text-[var(--color-text)]">
                      {formatNpr(Number(pay.amount_npr))}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block rounded-[var(--radius-sm)] border px-2 py-0.5 text-xs font-semibold ${PAYMENT_BADGE[pay.status]}`}
                      >
                        {paymentStatusesCopy[pay.status]}
                      </span>
                    </td>
                    {canManage ? (
                      <td className="py-3">
                        <div className="flex flex-wrap gap-2">
                          {canVerifyPaymentStatus(pay.status) ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                disabled={busyPaymentId === pay.id}
                                onClick={() => void handleVerify(pay.id, true)}
                              >
                                {isDemoMode
                                  ? financeCommT.finance.payments.verifyButton
                                  : financeCommT.finance.live.payments.verifyButton}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={busyPaymentId === pay.id}
                                onClick={() => void handleVerify(pay.id, false)}
                              >
                                {isDemoMode
                                  ? financeCommT.finance.payments.rejectButton
                                  : financeCommT.finance.live.payments.rejectButton}
                              </Button>
                            </>
                          ) : null}
                          {pay.status === 'completed' ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setRefundTargetId(pay.id);
                                setRefundAmount(String(pay.amount_npr));
                              }}
                            >
                              {isDemoMode
                                ? financeCommT.finance.payments.refundButton
                                : financeCommT.finance.live.payments.refundButton}
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      {refundTargetId ? (
        <SurfaceCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[var(--color-text)]">
              {isDemoMode
                ? financeCommT.finance.payments.refundButton
                : financeCommT.finance.live.payments.refundButton}
            </h3>
            {isDemoMode ? (
              <span className="rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-info)]">
                {financeCommT.finance.demoMode.badge}
              </span>
            ) : null}
          </div>
          {isDemoMode ? <DemoModeBanner compact /> : null}
          <form onSubmit={handleProcessRefund} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput
              id="refund-amount"
              type="number"
              required
              min="0.01"
              step="0.01"
              label={financeCommT.finance.payments.refundAmountLabel}
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
            />
            <TextInput
              id="refund-reason"
              required
              label={financeCommT.finance.payments.refundReasonPrompt}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
            />
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRefundTargetId(null)}>
                {financeCommT.common.cancel}
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting
                  ? financeCommT.common.saving
                  : isDemoMode
                    ? financeCommT.finance.payments.confirmRefundButton
                    : financeCommT.finance.live.payments.confirmRefundButton}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SurfaceCard className="space-y-3">
          <h3 className="text-base font-bold text-[var(--color-text)]">
            {isDemoMode
              ? financeCommT.finance.payments.refundsHeading
              : financeCommT.finance.live.payments.refundsHeading}
          </h3>
          {refunds.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              {isDemoMode
                ? financeCommT.finance.payments.refundsEmpty
                : financeCommT.finance.live.payments.refundsEmpty}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {refunds.map((ref) => (
                <li key={ref.id} className="flex items-center justify-between py-2.5 gap-3">
                  <div>
                    <p className="font-medium text-[var(--color-text)]">
                      {ref.student_name ? `${ref.student_name} · ` : ''}
                      {ref.reason}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {ref.refund_reference ?? (isDemoMode ? 'DEMO' : ref.status)} · {ref.created_at.slice(0, 10)}
                    </p>
                  </div>
                  <span className="font-mono font-semibold tabular-nums-strict text-[var(--color-text)]">
                    {formatNpr(Number(ref.amount_npr))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>

        <SurfaceCard className="space-y-3">
          <h3 className="text-base font-bold text-[var(--color-text)]">
            {isDemoMode
              ? financeCommT.finance.payments.auditHeading
              : financeCommT.finance.live.payments.auditHeading}
          </h3>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              {isDemoMode
                ? financeCommT.finance.payments.auditEmpty
                : financeCommT.finance.live.payments.auditEmpty}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {auditLogs.slice(0, 12).map((log) => (
                <li key={log.id} className="flex items-center justify-between py-2 gap-3">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[var(--color-text)]">
                      {log.action}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {log.entity_type} · {log.created_at.slice(0, 16).replace('T', ' ')}
                    </p>
                  </div>
                  {log.amount_npr !== null ? (
                    <span className="font-mono text-xs tabular-nums-strict text-[var(--color-text-secondary)]">
                      {formatNpr(Number(log.amount_npr))}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
