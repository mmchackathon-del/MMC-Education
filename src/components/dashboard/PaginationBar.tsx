// Module imports and dependencies.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import { computePaginationMeta } from '../../utils/dashboardMetrics';

/**
 * Props contract for PaginationBar.
 */
interface PaginationBarProps {
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}

/**
 * Keyboard-accessible pagination bar with 44px touch targets for large dashboard tables.
 */
export function PaginationBar({
  totalCount,
  page,
  pageSize,
  onPageChange,
}: PaginationBarProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const workspaceT = getWorkspaceTranslations(language);
  const meta = computePaginationMeta(totalCount, page, pageSize);

  if (totalCount <= pageSize) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] px-5 py-3 text-xs text-[var(--color-text-secondary)]">
      <p className="tabular-nums-strict">
        {workspaceT.common.showingRange} {meta.startIndex}–{meta.endIndex} / {totalCount}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(meta.currentPage - 1)}
          disabled={!meta.hasPrev}
          aria-label={workspaceT.common.previous}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>{workspaceT.common.previous}</span>
        </button>
        <span className="px-2 tabular-nums-strict font-medium text-[var(--color-text)]">
          {workspaceT.common.pageOf} {meta.currentPage} / {meta.totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(meta.currentPage + 1)}
          disabled={!meta.hasNext}
          aria-label={workspaceT.common.next}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <span>{workspaceT.common.next}</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
