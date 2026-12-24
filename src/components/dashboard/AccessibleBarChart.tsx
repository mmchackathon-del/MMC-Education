// Module imports and dependencies.
import { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import type { DistributionBucket } from '../../types';
import { normalizeDistributionBars } from '../../utils/dashboardMetrics';
import { SurfaceCard } from '../SurfaceCard';

/**
 * Props contract for AccessibleBarChart.
 */
interface AccessibleBarChartProps {
  title: string;
  altText: string;
  buckets: readonly DistributionBucket[];
  labelMapper?: (raw: string) => string;
}

/**
 * Flat accessible horizontal bar chart using CSS variables with a toggleable data table alternative.
 */
export function AccessibleBarChart({
  title,
  altText,
  buckets,
  labelMapper,
}: AccessibleBarChartProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const workspaceT = getWorkspaceTranslations(language);
  // Component state for show table.
  const [showTable, setShowTable] = useState(false);

  const bars = normalizeDistributionBars(buckets, labelMapper);

  return (
    <SurfaceCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
        <h3 className="text-base font-bold text-[var(--color-text)]">{title}</h3>
        {bars.length > 0 ? (
          <button
            type="button"
            onClick={() => setShowTable((prev) => !prev)}
            className="min-h-[44px] rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)] cursor-pointer transition-colors"
          >
            {showTable ? workspaceT.common.viewChart : workspaceT.common.viewDataTable}
          </button>
        ) : null}
      </div>

      {bars.length === 0 ? (
        <p className="py-6 text-sm text-[var(--color-text-muted)]">{workspaceT.dashboards.charts.emptyChart}</p>
      ) : showTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)]">
                <th className="py-2 pr-4">{title}</th>
                <th className="py-2 text-right">#</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {bars.map((bar) => (
                <tr key={bar.key}>
                  <td className="py-2 pr-4 text-[var(--color-text)]">{bar.label}</td>
                  <td className="py-2 text-right font-semibold tabular-nums-strict text-[var(--color-text)]">
                    {bar.count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <figure className="space-y-3" aria-label={altText}>
          <figcaption className="sr-only">{altText}</figcaption>
          {bars.map((bar) => (
            <div key={bar.key} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[var(--color-text)] truncate">{bar.label}</span>
                <span className="font-semibold tabular-nums-strict text-[var(--color-text-secondary)] shrink-0">
                  {bar.count}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] overflow-hidden">
                <div
                  className="h-full rounded-[var(--radius-sm)] bg-[var(--color-primary)] transition-all duration-300"
                  style={{ width: `${bar.percent}%` }}
                />
              </div>
            </div>
          ))}
        </figure>
      )}
    </SurfaceCard>
  );
}
