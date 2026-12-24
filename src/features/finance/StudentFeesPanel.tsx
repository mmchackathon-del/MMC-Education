// Module imports and dependencies.
import { Wallet } from 'lucide-react';
import { SurfaceCard } from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getFinanceCommTranslations } from '../../locales/financeComm';
import type { AppRole, FeeAccountStatus, StudentFeeAccountRecord } from '../../types';
import { formatNpr } from '../../utils/finance';

/**
 * Props contract for StudentFeesPanel.
 */
interface StudentFeesPanelProps {
  isDemoMode?: boolean;
  role: AppRole;
  accounts: StudentFeeAccountRecord[];
}

/**
 * Style class lookup for status badge.
 */
const STATUS_BADGE: Record<FeeAccountStatus, string> = {
  paid: 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success-border)]',
  partial: 'bg-[var(--color-info-bg)] text-[var(--color-info)] border-[var(--color-info-border)]',
  pending: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning-border)]',
  overdue: 'bg-[var(--color-error-bg)] text-[var(--color-error)] border-[var(--color-error-border)]',
  waived: 'bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
  cancelled: 'bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] border-[var(--color-border)]',
};

/**
 * Displays role-scoped student fee accounts, concessions, paid amounts, and balances.
 */
export function StudentFeesPanel({
  isDemoMode = false,
  role,
  accounts,
}: StudentFeesPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);

  const heading =
    role === 'student'
      ? isDemoMode
        ? financeCommT.finance.accounts.studentHeading
        : financeCommT.finance.live.accounts.studentHeading
      : role === 'parent'
        ? isDemoMode
          ? financeCommT.finance.accounts.parentHeading
          : financeCommT.finance.live.accounts.parentHeading
        : isDemoMode
          ? financeCommT.finance.accounts.heading
          : financeCommT.finance.live.accounts.heading;

  return (
    <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--color-text)]">{heading}</h2>
          {isDemoMode ? (
            <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
              {financeCommT.finance.demoMode.sampleTag}
            </span>
          ) : null}
        </div>

        {accounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center space-y-2">
            <Wallet className="h-8 w-8 text-[var(--color-text-muted)]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {isDemoMode
                ? financeCommT.finance.accounts.emptyTitle
                : financeCommT.finance.live.accounts.emptyTitle}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--color-border)] text-[var(--color-text-secondary)]">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">{financeCommT.finance.accounts.studentColumn}</th>
                  <th className="py-2.5 pr-4 font-semibold">{financeCommT.finance.fees.nameLabel}</th>
                  <th className="py-2.5 pr-4 text-right font-semibold">{financeCommT.finance.accounts.netLabel}</th>
                  <th className="py-2.5 pr-4 text-right font-semibold">{financeCommT.finance.accounts.paidLabel}</th>
                  <th className="py-2.5 pr-4 text-right font-semibold">{financeCommT.finance.accounts.balanceLabel}</th>
                  <th className="py-2.5 pr-4 font-semibold">{financeCommT.finance.accounts.dueLabel}</th>
                  <th className="py-2.5 font-semibold">{financeCommT.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {accounts.map((account) => {
                  const totalConcession =
                    Number(account.discount_amount_npr) + Number(account.scholarship_amount_npr);
                  return (
                    <tr key={account.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[var(--color-text)]">
                          {account.student_name ?? account.student_user_id}
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)]">
                          {account.class_label ?? '—'}
                        </p>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[var(--color-text)]">{account.title}</p>
                        <p className="text-xs text-[var(--color-text-muted)]">
                          {financeCommT.finance.categories[account.category]}
                          {totalConcession > 0
                            ? ` · ${financeCommT.finance.accounts.concessionLabel}: ${formatNpr(totalConcession)}`
                            : ''}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums-strict text-[var(--color-text-secondary)]">
                        {formatNpr(Number(account.net_amount_npr))}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums-strict text-[var(--color-text-secondary)]">
                        {formatNpr(Number(account.paid_amount_npr))}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-semibold tabular-nums-strict text-[var(--color-text)]">
                        {formatNpr(Number(account.balance_npr))}
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums-strict text-[var(--color-text-secondary)]">
                        {account.due_date ?? '—'}
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-block rounded-[var(--radius-sm)] border px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE[account.status]}`}
                        >
                          {financeCommT.finance.accountStatuses[account.status]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
    </SurfaceCard>
  );
}
