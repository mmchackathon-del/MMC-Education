// Module imports and dependencies.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { AlertBanner, Button, SectionHeading, SurfaceCard } from '../components';
import { APP_ENV } from '../config/env';
import { useActiveInstitution } from '../hooks/useActiveInstitution';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getPlatformTranslations } from '../locales/platform';
import { fetchUnifiedAuditTrail } from '../services/dashboard';
import {
  filterAndSortAuditEntries,
  getSamplePreviewAuditEntries,
  type AuditDomain,
  type UnifiedAuditEntry,
} from '../utils/auditLog';

/**
 * Static domain options configuration mapping.
 */
const DOMAIN_OPTIONS: AuditDomain[] = ['all', 'security', 'academic', 'exam', 'finance'];

/**
 * Authorized audit trail console combining security/role changes, academic updates, exam approvals, and finance records.
 */
export function AuditLogsPage() {
  // Shared hooks for language, auth, active institution.
  const { language } = useLanguage();
  const { configured, status } = useAuth();
  const { activeInstitutionId } = useActiveInstitution();
  const platformT = getPlatformTranslations(language);

  // Component state for entries, loading, domain, query.
  const [entries, setEntries] = useState<UnifiedAuditEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [domain, setDomain] = useState<AuditDomain>('all');
  const [query, setQuery] = useState('');

  const isLive = configured && status === 'authenticated';
  const isPreviewDemo = APP_ENV.allowDemoMode && status === 'unconfigured';

  // Memoized callback for load audit.
  const loadAudit = useCallback(async () => {
    if (isPreviewDemo) {
      setEntries(getSamplePreviewAuditEntries());
      return;
    }
    if (!isLive) {
      setEntries([]);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const items = await fetchUnifiedAuditTrail({
        institutionId: activeInstitutionId,
        limitPerSource: 40,
      });
      setEntries(items);
    } catch {
      setEntries([]);
      setLoadError(
        language === 'ne'
          ? 'अडिट लग लोड गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।'
          : 'Unable to load audit logs right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [isLive, isPreviewDemo, activeInstitutionId, language]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadAudit();
  }, [loadAudit]);

  // Memoize filtered across renders.
  const filtered = useMemo(
    () => filterAndSortAuditEntries({ entries, domain, query }),
    [entries, domain, query]
  );

  // Helper to format time.
  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(language === 'ne' ? 'ne-NP' : 'en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading as="h1" title={platformT.audit.title} subtitle={platformT.audit.subtitle} />
        <Button type="button" variant="outline" disabled={loading} onClick={() => void loadAudit()}>
          <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
          {platformT.audit.refresh}
        </Button>
      </div>

      {isPreviewDemo ? (
        <AlertBanner tone="info">{platformT.audit.previewNotice}</AlertBanner>
      ) : null}

      {loadError ? <AlertBanner tone="error">{loadError}</AlertBanner> : null}

      <SurfaceCard className="p-0 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[var(--color-border)] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={platformT.audit.searchPlaceholder}
              aria-label={platformT.audit.searchPlaceholder}
              className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] pl-9 pr-3.5 text-sm text-[var(--color-text)]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label={platformT.audit.filterAll}>
            {DOMAIN_OPTIONS.map((key) => {
              const active = domain === key;
              const label = key === 'all' ? platformT.audit.filterAll : platformT.audit.domains[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDomain(key)}
                  aria-pressed={active}
                  className={[
                    'min-h-[44px] rounded-[var(--radius-sm)] border px-3 text-xs font-semibold cursor-pointer transition-colors',
                    active
                      ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]',
                  ].join(' ')}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center space-y-2 px-6">
            <ShieldCheck className="mx-auto h-7 w-7 text-[var(--color-text-muted)]" aria-hidden="true" />
            <p className="text-sm text-[var(--color-text-muted)]">{platformT.audit.emptyState}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-text-secondary)]">
                  <th className="px-5 py-3.5">{platformT.audit.tableHeaders.timestamp}</th>
                  <th className="px-5 py-3.5">{platformT.audit.tableHeaders.domain}</th>
                  <th className="px-5 py-3.5">{platformT.audit.tableHeaders.action}</th>
                  <th className="px-5 py-3.5">{platformT.audit.tableHeaders.summary}</th>
                  <th className="px-5 py-3.5">{platformT.audit.tableHeaders.source}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[var(--color-surface-inset)]">
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs tabular-nums-strict text-[var(--color-text-muted)]">
                      {formatTime(item.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text)]">
                        {platformT.audit.domains[item.domain]}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[var(--color-primary)]">
                      {item.action}
                    </td>
                    <td className="px-5 py-3.5 text-[var(--color-text)]">{item.summary}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[var(--color-text-muted)]">
                      {item.sourceTable}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}

// Default export for direct or lazy route imports.
export default AuditLogsPage;
