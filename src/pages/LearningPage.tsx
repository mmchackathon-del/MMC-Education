// Module imports and dependencies.
import { AppLink, SectionHeading } from '../components';
import { LearningSection } from '../features/landing/LandingSections';
import { useLanguage } from '../hooks/useLanguage';

/**
 * Dedicated route view introducing the distraction-free learning platform blueprint.
 */
export function LearningPage() {
  // Shared hooks for language.
  const { t } = useLanguage();

  return (
    <>
      <section className="bg-[var(--color-surface)] py-12 lg:py-16">
        <div className="mx-auto max-w-[var(--layout-max-width)] px-4 sm:px-6 space-y-6">
          <SectionHeading
            as="h1"
            label={t.learning.sectionLabel}
            title={t.learning.pageTitle}
            subtitle={t.learning.pageLead}
          />
          <div className="flex flex-wrap gap-3">
            <AppLink
              to="/dashboard/architecture"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)] transition-colors"
            >
              {t.common.viewArchitecture}
            </AppLink>
            <AppLink
              to="/"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] transition-colors"
            >
              {t.common.backHome}
            </AppLink>
          </div>
        </div>
      </section>
      <LearningSection />
    </>
  );
}

// Default export for direct or lazy route imports.
export default LearningPage;
