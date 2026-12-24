// Module imports and dependencies.
import type { LucideIcon } from 'lucide-react';
import { SurfaceCard } from '../SurfaceCard';

/**
 * Props contract for MetricStatCard.
 */
interface MetricStatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
}

/**
 * Flat, high-contrast summary metric tile adhering to solid CSS variable styling.
 */
export function MetricStatCard({ label, value, hint, icon: Icon }: MetricStatCardProps) {
  return (
    <SurfaceCard className="p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-[var(--color-text-secondary)]">{label}</p>
        {Icon ? (
          <Icon className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
        ) : null}
      </div>
      <div className="space-y-1">
        <p className="font-display text-2xl font-bold text-[var(--color-text)] tabular-nums-strict">
          {value}
        </p>
        {hint ? (
          <p className="text-xs text-[var(--color-text-muted)] leading-snug">{hint}</p>
        ) : null}
      </div>
    </SurfaceCard>
  );
}
