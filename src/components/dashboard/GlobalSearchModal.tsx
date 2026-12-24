// Module imports and dependencies.
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { APP_ENV } from '../../config/env';
import { useActiveInstitution } from '../../hooks/useActiveInstitution';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useRouter } from '../../hooks/useRouter';
import { getPlatformTranslations } from '../../locales/platform';
import { executePlatformSearch } from '../../services/search';
import type { AppRole } from '../../types/auth';
import type { GlobalSearchResult, SearchCategory } from '../../types/search';
import { getAllowedSearchCategories } from '../../utils/search';

/**
 * Platform-wide centralized search modal triggered from the dashboard header or Ctrl/Cmd+K.
 * Results strictly enforce RBAC role scopes and active institution boundaries.
 */
export function GlobalSearchModal() {
  // Shared hooks for language, auth, active institution, router.
  const { language } = useLanguage();
  const { profile, configured } = useAuth();
  const { activeInstitutionId } = useActiveInstitution();
  const { navigate } = useRouter();
  const platformT = getPlatformTranslations(language);

  // Component state for open, query, category, results, source, and 1 more.
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory | 'all'>('all');
  const [results, setResults] = useState<GlobalSearchResult[]>([]);
  const [source, setSource] = useState<'supabase' | 'preview'>(
    APP_ENV.allowDemoMode && !configured ? 'preview' : 'supabase'
  );
  const [searchError, setSearchError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Refs for input and trigger focus restoration.
  const inputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const role: AppRole = profile?.primary_role ?? 'student';
  const allowedCategories = getAllowedSearchCategories(role);

  useEffect(() => {
    if (category !== 'all' && !allowedCategories.includes(category)) {
      setCategory('all');
    }
  }, [category, allowedCategories]);

  // Register keyboard event listener and clean up on unmount.
  useEffect(() => {
    // Handles shortcut event.
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === 'Escape' && open) {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [open]);

  // Move focus to the search input when opened.
  useEffect(() => {
    if (open) {
      window.requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // Schedule timed updates and clear timers on cleanup.
  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setSearchError(null);
      executePlatformSearch({
        query,
        category,
        role,
        institutionId: activeInstitutionId,
      })
        .then((res) => {
          if (!active) return;
          setResults(res.results);
          setSource(res.source);
        })
        .catch(() => {
          if (active) {
            setResults([]);
            setSearchError(
              language === 'ne'
                ? 'खोजी पूरा गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।'
                : 'Unable to complete search right now. Please try again.'
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 120);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, query, category, role, activeInstitutionId, language]);

  // Handles select event.
  const handleSelect = (item: GlobalSearchResult) => {
    setOpen(false);
    navigate(item.route);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={platformT.search.triggerLabel}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] active:bg-[var(--color-surface-hover)] cursor-pointer transition-colors"
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden md:inline whitespace-nowrap">{platformT.search.triggerLabel}</span>
        <kbd className="hidden xl:inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-text-muted)]">
          {platformT.search.shortcutHint}
        </kbd>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-12 sm:pt-20 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={platformT.search.modalTitle}
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />

          <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] shadow-[var(--shadow-md)]">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
              <div>
                <h2 className="text-sm font-bold text-[var(--color-text)]">
                  {platformT.search.modalTitle}
                </h2>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {platformT.search.modalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                aria-label={platformT.search.close}
                className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] cursor-pointer transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="border-b border-[var(--color-border)] p-4 space-y-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={platformT.search.inputPlaceholder}
                  aria-label={platformT.search.inputPlaceholder}
                  className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] pl-10 pr-4 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label={platformT.search.modalTitle}>
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  aria-pressed={category === 'all'}
                  className={[
                    'min-h-[40px] rounded-[var(--radius-sm)] border px-3 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
                    category === 'all'
                      ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]',
                  ].join(' ')}
                >
                  {platformT.search.allCategories}
                </button>
                {allowedCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    aria-pressed={category === cat}
                    className={[
                      'min-h-[40px] rounded-[var(--radius-sm)] border px-3 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
                      category === cat
                        ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]',
                    ].join(' ')}
                  >
                    {platformT.search.categories[cat]}
                  </button>
                ))}
              </div>

              {source === 'preview' ? (
                <p className="text-xs text-[var(--color-text-muted)]">{platformT.search.previewBanner}</p>
              ) : null}
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-3">
              {loading ? (
                <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
                  {platformT.search.loading}
                </p>
              ) : searchError ? (
                <p className="py-8 text-center text-sm text-[var(--color-error)]">
                  {searchError}
                </p>
              ) : results.length === 0 ? (
                <div className="py-10 text-center space-y-1">
                  <p className="text-sm font-semibold text-[var(--color-text)]">
                    {platformT.search.emptyTitle}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {platformT.search.emptyBody}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--color-border)]">
                  {results.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item)}
                        className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-left hover:bg-[var(--color-surface-muted)] cursor-pointer transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-text-secondary)]">
                              {platformT.search.categories[item.category]}
                            </span>
                            <span className="text-sm font-semibold text-[var(--color-text)] truncate">
                              {item.title}
                            </span>
                          </div>
                          {item.subtitle ? (
                            <p className="mt-0.5 text-xs text-[var(--color-text-muted)] truncate">
                              {item.subtitle}
                            </p>
                          ) : null}
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
