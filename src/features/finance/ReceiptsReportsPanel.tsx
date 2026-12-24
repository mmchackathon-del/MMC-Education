// Module imports and dependencies.
import { useState } from 'react';
import { Download, Printer, Receipt } from 'lucide-react';
import { Button, SelectInput, SurfaceCard } from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getFinanceCommTranslations } from '../../locales/financeComm';
import type {
  DemoMonthlyCollectionPoint,
  DemoReportKind,
  FeePaymentRecord,
  InstitutionRecord,
  PaymentReceiptRecord,
  StudentFeeAccountRecord,
} from '../../types';
import { buildDemoCsvReport } from '../../utils/demoFinance';
import { formatNpr, sanitizeFinanceFilename } from '../../utils/finance';

/**
 * Interface defining ReceiptsReportsPanelProps.
 */
interface ReceiptsReportsPanelProps {
  institution: InstitutionRecord | null;
  receipts: PaymentReceiptRecord[];
  accounts: StudentFeeAccountRecord[];
  payments: FeePaymentRecord[];
  monthlyCollections: DemoMonthlyCollectionPoint[];
  canExportLedger: boolean;
}

/**
 * Renders watermarked Demo Mode printable receipts and downloadable sample CSV reports.
 */
export function ReceiptsReportsPanel({
  institution,
  receipts,
  accounts,
  payments,
  monthlyCollections,
  canExportLedger,
}: ReceiptsReportsPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);

  // Component state for selected receipt id, report kind.
  const [selectedReceiptId, setSelectedReceiptId] = useState(receipts[0]?.id ?? '');
  const [reportKind, setReportKind] = useState<DemoReportKind>('fee_accounts');

  const selectedReceipt =
    receipts.find((r) => r.id === selectedReceiptId) ?? receipts[0] ?? null;

  // Handler for handle print.
  const handlePrint = () => {
    if (!selectedReceipt) return;
    const previousTitle = document.title;
    document.title = sanitizeFinanceFilename(`${selectedReceipt.receipt_number}-DEMO`);
    window.print();
    document.title = previousTitle;
  };

  // Handler for handle export csv.
  const handleExportCsv = () => {
    const csv = buildDemoCsvReport(
      reportKind,
      accounts,
      payments,
      monthlyCollections,
      financeCommT.finance.demoMode.banner
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sanitizeFinanceFilename(institution?.name ?? 'siksha-nepal')}-demo-${reportKind}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {canExportLedger ? (
        <SurfaceCard className="space-y-4 print:hidden">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[var(--color-text)]">
                  {financeCommT.finance.receipts.reportSummaryHeading}
                </h2>
                <span className="rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-info)]">
                  {financeCommT.finance.demoMode.badge}
                </span>
              </div>
              <p className="text-sm text-[var(--color-text-secondary)]">
                {financeCommT.finance.receipts.reportSummaryBody}
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-56">
                <SelectInput
                  id="demo-report-kind"
                  label={financeCommT.finance.receipts.reportKindLabel}
                  value={reportKind}
                  onChange={(e) => setReportKind(e.target.value as DemoReportKind)}
                  options={[
                    { value: 'fee_accounts', label: financeCommT.finance.receipts.reportKinds.fee_accounts },
                    { value: 'payments', label: financeCommT.finance.receipts.reportKinds.payments },
                    { value: 'monthly_summary', label: financeCommT.finance.receipts.reportKinds.monthly_summary },
                  ]}
                />
              </div>
              <Button type="button" variant="outline" onClick={handleExportCsv}>
                <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {financeCommT.finance.receipts.downloadLedgerCsv}
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)]">
            {reportKind === 'monthly_summary' ? (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">{financeCommT.common.date}</th>
                    <th className="px-4 py-2.5 text-right font-semibold">{financeCommT.finance.overview.monthlyBilledLabel}</th>
                    <th className="px-4 py-2.5 text-right font-semibold">{financeCommT.finance.overview.monthlyCollectedLabel}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {monthlyCollections.map((m) => (
                    <tr key={m.monthKey}>
                      <td className="px-4 py-2.5 font-medium text-[var(--color-text)]">
                        {language === 'ne' ? m.labelNe : m.labelEn}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums-strict text-[var(--color-text-secondary)]">
                        {formatNpr(m.billedNpr)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums-strict text-[var(--color-text)]">
                        {formatNpr(m.collectedNpr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : reportKind === 'payments' ? (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">{financeCommT.finance.accounts.studentColumn}</th>
                    <th className="px-4 py-2.5 font-semibold">{financeCommT.finance.payments.referenceLabel}</th>
                    <th className="px-4 py-2.5 text-right font-semibold">{financeCommT.common.amount}</th>
                    <th className="px-4 py-2.5 font-semibold">{financeCommT.common.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-medium text-[var(--color-text)]">
                        {p.student_name ?? p.student_user_id}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[var(--color-text-secondary)]">
                        {p.transaction_reference ?? p.idempotency_key}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums-strict text-[var(--color-text)]">
                        {formatNpr(p.amount_npr)}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--color-text-secondary)]">
                        {financeCommT.finance.paymentStatuses[p.status]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">{financeCommT.finance.accounts.studentColumn}</th>
                    <th className="px-4 py-2.5 font-semibold">{financeCommT.finance.fees.nameLabel}</th>
                    <th className="px-4 py-2.5 text-right font-semibold">{financeCommT.finance.accounts.paidLabel}</th>
                    <th className="px-4 py-2.5 text-right font-semibold">{financeCommT.finance.accounts.balanceLabel}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {accounts.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-2.5 font-medium text-[var(--color-text)]">
                        {a.student_name ?? a.student_user_id}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--color-text-secondary)]">{a.title}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums-strict text-[var(--color-text-secondary)]">
                        {formatNpr(a.paid_amount_npr)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums-strict text-[var(--color-text)]">
                        {formatNpr(a.balance_npr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </SurfaceCard>
      ) : null}

      <SurfaceCard className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            {financeCommT.finance.receipts.heading}
          </h2>
          {receipts.length > 0 ? (
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-full sm:w-80">
                <SelectInput
                  id="receipt-select"
                  label={financeCommT.finance.receipts.selectReceiptLabel}
                  value={selectedReceipt?.id ?? ''}
                  onChange={(e) => setSelectedReceiptId(e.target.value)}
                  options={receipts.map((r) => ({
                    value: r.id,
                    label: `${r.receipt_number} (${formatNpr(Number(r.amount_npr))})`,
                  }))}
                />
              </div>
              <Button type="button" onClick={handlePrint}>
                <Printer className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {financeCommT.common.printReceipt}
              </Button>
            </div>
          ) : null}
        </div>

        {!selectedReceipt ? (
          <div className="flex flex-col items-center justify-center py-10 text-center space-y-2">
            <Receipt className="h-8 w-8 text-[var(--color-text-muted)]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {financeCommT.finance.receipts.noReceipts}
            </p>
          </div>
        ) : (
          <div className="receipt-printable relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-6 sm:p-8 space-y-6">
            {/* Explicit DEMO watermark visible on screen and in A4 PDF printouts. */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 flex items-center justify-center"
            >
              <span className="-rotate-12 border-4 border-[var(--color-border-strong)] px-8 py-2 font-display text-5xl font-black tracking-widest uppercase text-[var(--color-text)] opacity-10 sm:text-6xl">
                {financeCommT.finance.demoMode.watermark}
              </span>
            </div>

            <div className="relative z-10 border-b border-[var(--color-border)] pb-4 flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-info)]">
                    {financeCommT.finance.demoMode.badge}
                  </span>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    {financeCommT.finance.receipts.receiptTitle}
                  </p>
                </div>
                <h3 className="mt-1.5 font-display text-xl font-bold text-[var(--color-text)]">
                  {institution?.name ?? 'Suryaodaya Model Secondary School (Sample)'}
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {financeCommT.finance.receipts.verificationStamp}
                </p>
              </div>
              <div className="text-left sm:text-right text-sm space-y-1">
                <p className="font-mono font-bold text-[var(--color-text)]">
                  {financeCommT.finance.receipts.receiptNumber}: {selectedReceipt.receipt_number}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {financeCommT.finance.receipts.issuedOn}: {selectedReceipt.issued_at.slice(0, 10)}
                </p>
              </div>
            </div>

            <dl className="relative z-10 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs text-[var(--color-text-muted)]">
                  {financeCommT.finance.receipts.studentLabel}
                </dt>
                <dd className="font-semibold text-[var(--color-text)]">
                  {selectedReceipt.snapshot?.student_name ?? 'Aarav Shrestha'}
                  {selectedReceipt.snapshot?.class_label
                    ? ` · ${selectedReceipt.snapshot.class_label}`
                    : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-text-muted)]">
                  {financeCommT.finance.receipts.feeHead}
                </dt>
                <dd className="font-semibold text-[var(--color-text)]">
                  {selectedReceipt.snapshot?.fee_title ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-text-muted)]">
                  {financeCommT.finance.receipts.method}
                </dt>
                <dd className="font-semibold text-[var(--color-text)]">
                  {selectedReceipt.snapshot?.method
                    ? financeCommT.finance.paymentMethods[selectedReceipt.snapshot.method]
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-text-muted)]">
                  {financeCommT.finance.receipts.reference}
                </dt>
                <dd className="font-mono text-[var(--color-text)]">
                  {selectedReceipt.snapshot?.transaction_reference ?? '—'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[var(--color-text-muted)]">
                  {financeCommT.finance.receipts.paidAmount}
                </dt>
                <dd className="font-mono text-lg font-bold tabular-nums-strict text-[var(--color-primary)]">
                  {formatNpr(Number(selectedReceipt.amount_npr))}
                </dd>
              </div>
            </dl>

            <div className="relative z-10 border-t border-[var(--color-border)] pt-4 flex flex-wrap items-end justify-between gap-4">
              <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                {financeCommT.finance.demoMode.banner}
              </p>
              <div className="w-60 border-t border-[var(--color-border-strong)] pt-2 text-center text-xs text-[var(--color-text-secondary)]">
                {financeCommT.finance.receipts.authorizedSignature}
              </div>
            </div>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
