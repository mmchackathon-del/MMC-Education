// Module imports and dependencies.
import { Info } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { getFinanceCommTranslations } from '../../locales/financeComm';

/**
 * Props contract for DemoModeBanner.
 */
interface DemoModeBannerProps {
  compact?: boolean;
}

/**
 * Displays the mandatory non-transactional Demo Mode notice across financial views and dialogs.
 */
export function DemoModeBanner({ compact = false }: DemoModeBannerProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);

  return (
    <div
      role="status"
      className={[
        'rounded-[var(--radius-md)] border border-[var(--color-info-border)] bg-[var(--color-info-bg)] text-[var(--color-info)]',
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5',
      ].join(' ')}
    >
      <div className="flex flex-wrap items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--color-info-border)] bg-[var(--color-surface)] px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase text-[var(--color-info)]">
              {financeCommT.finance.demoMode.badge}
            </span>
            <p className="text-sm font-bold text-[var(--color-text)]">
              {financeCommT.finance.demoMode.banner}
            </p>
          </div>
          {!compact ? (
            <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
              {financeCommT.finance.demoMode.subnote}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
