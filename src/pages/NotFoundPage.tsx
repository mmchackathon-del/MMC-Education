// Module imports and dependencies.
import { AppLink } from '../components';
import { useLanguage } from '../hooks/useLanguage';

/**
 * Friendly bilingual 404 route view guiding users back to valid application routes.
 */
export function NotFoundPage() {
  // Shared hooks for language.
  const { t } = useLanguage();

  return (
    <section className="py-20 lg:py-28">
      <div className="mx-auto max-w-lg px-4 text-center space-y-6">
        <p className="font-mono text-4xl font-bold text-[var(--color-secondary)] tabular-nums-strict">
          {t.notFound.code}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--color-text)]">
          {t.notFound.title}
        </h1>
        <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
          {t.notFound.description}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <AppLink
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
          >
            {t.notFound.primaryCta}
          </AppLink>
          <AppLink
            to="/dashboard"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
          >
            {t.notFound.secondaryCta}
          </AppLink>
        </div>
      </div>
    </section>
  );
}

// Default export for direct or lazy route imports.
export default NotFoundPage;
