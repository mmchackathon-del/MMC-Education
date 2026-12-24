// Module imports and dependencies.
import { ArrowRight } from 'lucide-react';
import { AppLink } from '../../components';

/**
 * Interface defining QuickActionItem.
 */
export interface QuickActionItem {
  label: string;
  to: string;
}

/**
 * Compact horizontal row of keyboard-accessible quick-action links for dashboards.
 */
export function QuickActionLinks({
  title,
  items,
}: {
  title: string;
  items: readonly QuickActionItem[];
}) {
  return (
    <section className="space-y-2.5" aria-label={title}>
      <h2 className="text-sm font-semibold text-[var(--color-text-secondary)]">{title}</h2>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <AppLink
            key={`${item.to}-${item.label}`}
            to={item.to}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] transition-colors whitespace-nowrap"
          >
            <span>{item.label}</span>
            <ArrowRight className="h-4 w-4 text-[var(--color-text-muted)]" aria-hidden="true" />
          </AppLink>
        ))}
      </div>
    </section>
  );
}
