// Module imports and dependencies.
import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  AppLink,
  MediaFrame,
  SectionHeading,
} from '../components';
import { MEDIA_ASSETS } from '../config/navigation';
import { InquiryForm } from '../features/landing/InquiryForm';
import {
  InstitutionsSection,
  LearningSection,
  ServicesOverviewSection,
} from '../features/landing/LandingSections';
import { useLanguage } from '../hooks/useLanguage';
import { useRouter } from '../hooks/useRouter';

/**
 * Interface defining LandingPageProps.
 */
interface LandingPageProps {
  initialSectionId?: string;
}

/**
 * Primary public landing page introducing the Nepal Education Ecosystem foundation.
 */
export function LandingPage({ initialSectionId }: LandingPageProps) {
  // Shared hooks for language, router.
  const { t } = useLanguage();
  const { hash } = useRouter();

  // Scroll to an anchored section when landing directly on a hash or section route.
  useEffect(() => {
    const targetId = hash || initialSectionId;
    if (!targetId) {
      return;
    }
    const frameId = window.requestAnimationFrame(() => {
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [hash, initialSectionId]);

  return (
    <>
      {/* Hero section with clear primary anchor and balanced two-column visual split */}
      <section className="bg-[var(--color-surface)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[var(--layout-max-width)] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-sm font-semibold text-[var(--color-secondary)]">
                {t.hero.contextLine}
              </p>
              <h1 className="font-display text-[clamp(2rem,3.8vw,3.15rem)] font-bold leading-[1.12] tracking-[-0.02em] text-[var(--color-text)]">
                {t.hero.title}
              </h1>
              <p className="text-base sm:text-lg text-[var(--color-text-secondary)] leading-relaxed max-w-xl">
                {t.hero.subtitle}
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
                <AppLink
                  to="/dashboard"
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 py-3 text-sm sm:text-base font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)] active:scale-[0.99] transition-colors whitespace-nowrap"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </AppLink>
                <AppLink
                  to="/"
                  hash="services"
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-6 py-3 text-sm sm:text-base font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] active:bg-[var(--color-surface-hover)] transition-colors whitespace-nowrap"
                >
                  {t.hero.secondaryCta}
                </AppLink>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <MediaFrame
                src={MEDIA_ASSETS.heroCampus}
                alt={t.hero.imageAlt}
                aspectClass="aspect-[16/10]"
                priority
              />
              <p className="text-xs text-[var(--color-text-muted)]">
                {t.hero.caption}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Platform introduction and three architectural pillars */}
      <section className="border-t border-[var(--color-border)] bg-[var(--color-bg)] py-16 lg:py-24">
        <div className="mx-auto max-w-[var(--layout-max-width)] px-4 sm:px-6 space-y-12">
          <SectionHeading
            label={t.intro.sectionLabel}
            title={t.intro.title}
            subtitle={t.intro.lead}
          />

          <div className="grid grid-cols-1 gap-8 border-t border-[var(--color-border)] pt-10 md:grid-cols-3">
            {t.intro.pillars.map((pillar) => (
              <div key={pillar.number} className="space-y-2.5">
                <p className="font-mono text-xs text-[var(--color-text-muted)] tabular-nums-strict">
                  {pillar.number}
                </p>
                <h3 className="text-lg font-bold text-[var(--color-text)]">
                  {pillar.title}
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ServicesOverviewSection />

      {/* Features section pairing classroom photography with six engineering foundations */}
      <section
        id="features"
        className="border-t border-[var(--color-border)] bg-[var(--color-bg)] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-[var(--layout-max-width)] px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <SectionHeading
                label={t.features.sectionLabel}
                title={t.features.title}
                subtitle={t.features.subtitle}
              />
            </div>
            <div className="lg:col-span-7">
              <MediaFrame
                src={MEDIA_ASSETS.classroomLearning}
                alt={t.features.imageAlt}
                aspectClass="aspect-[16/10]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-x-8 gap-y-8 border-t border-[var(--color-border)] pt-10 md:grid-cols-2 lg:grid-cols-3">
            {t.features.items.map((feature) => (
              <div key={feature.title} className="space-y-2">
                <h3 className="text-base font-bold text-[var(--color-text)]">
                  {feature.title}
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  {feature.description}
                </p>
                <p className="text-xs text-[var(--color-text-muted)] pt-1">
                  {feature.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <InstitutionsSection />
      <LearningSection />

      {/* Call-to-action and accessible client-side inquiry preview form */}
      <section
        id="contact"
        className="scroll-mt-[var(--header-height)] border-t border-[var(--color-border)] bg-[var(--color-surface)] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-[var(--layout-max-width)] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-6">
              <SectionHeading
                label={t.cta.sectionLabel}
                title={t.cta.title}
                subtitle={t.cta.subtitle}
              />
              <div className="flex flex-wrap gap-3">
                <AppLink
                  to="/dashboard/architecture"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] transition-colors"
                >
                  {t.common.viewArchitecture}
                </AppLink>
                <AppLink
                  to="/dashboard"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] transition-colors"
                >
                  {t.common.openDashboard}
                </AppLink>
              </div>
            </div>

            <div className="lg:col-span-7">
              <InquiryForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

// Default export for direct or lazy route imports.
export default LandingPage;
