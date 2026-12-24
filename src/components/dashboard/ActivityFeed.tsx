// Module imports and dependencies.
import { Clock } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import type { ActivityLogRecord } from '../../types';
import { SurfaceCard } from '../SurfaceCard';

/**
 * Props contract for ActivityFeed.
 */
interface ActivityFeedProps {
  title: string;
  items: readonly ActivityLogRecord[];
  emptyText?: string;
}

/**
 * Formats an ISO timestamp concisely according to the active interface language.
 */
function formatTimestamp(iso: string, language: 'en' | 'ne'): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat(language === 'ne' ? 'ne-NP' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return iso;
  }
}

/**
 * Chronological activity list displaying real platform or institution audit records.
 */
export function ActivityFeed({ title, items, emptyText }: ActivityFeedProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const workspaceT = getWorkspaceTranslations(language);

  return (
    <SurfaceCard className="space-y-4">
      <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="py-4 text-sm text-[var(--color-text-muted)]">
          {emptyText ?? workspaceT.dashboards.activityEmpty}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--color-border)]">
          {items.map((item) => (
            <li key={item.id} className="py-3 flex items-start gap-3">
              <Clock
                className="h-4 w-4 text-[var(--color-text-muted)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm text-[var(--color-text)] break-words">{item.summary}</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {formatTimestamp(item.created_at, language)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SurfaceCard>
  );
}
