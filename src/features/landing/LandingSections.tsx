// Module imports and dependencies.
import { ArrowRight } from 'lucide-react';
import { AppLink, MediaFrame, SectionHeading } from '../../components';
import { MEDIA_ASSETS } from '../../config/navigation';
import { useLanguage } from '../../hooks/useLanguage';

/**
 * Asymmetric grid detailing the six planned education service domains.
 */
export function ServicesOverviewSection() {
  // Shared hooks for language.
  const { t } = useLanguage();

  return (
    <section
      id="services"
      className="scroll-mt-[var(--header-height)] border-t border-[var(--color-border)] bg-[var(--color-surface)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[var(--layout-max-width)] px-4 sm:px-6 space-y-12">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            label={t.services.sectionLabel}
            title={t.services.title}
            subtitle={t.services.subtitle}
          />
          <AppLink
            to="/"
            hash="services"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[var(--color-primary)] hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t.common.exploreServices}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </AppLink>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {t.services.items.map((service, index) => (
            <article
              key={service.number}
              className={[
                'flex flex-col justify-between gap-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6',
                index === 0 ? 'lg:col-span-2' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <div className="space-y-3">
                <p className="text-xs font-medium text-[var(--color-text-muted)] tabular-nums-strict">
                  {service.number} · {service.category}
                </p>
                <h3 className="text-lg font-bold text-[var(--color-text)]">
                  {service.title}
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed max-w-xl">
                  {service.description}
                </p>
              </div>
              <p className="border-t border-[var(--color-border)] pt-4 text-xs font-medium text-[var(--color-text-secondary)]">
                {service.outcome}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Institution profiles paired with quantitative scope strip across Nepal.
 */
export function InstitutionsSection() {
  // Shared hooks for language.
  const { t } = useLanguage();

  return (
    <section
      id="institutions"
      className="scroll-mt-[var(--header-height)] border-t border-[var(--color-border)] bg-[var(--color-surface)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[var(--layout-max-width)] px-4 sm:px-6 space-y-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between gap-8">
            <SectionHeading
              label={t.institutions.sectionLabel}
              title={t.institutions.title}
              subtitle={t.institutions.subtitle}
            />
            <MediaFrame
              src={MEDIA_ASSETS.educatorsPlanning}
              alt={t.institutions.imageAlt}
              aspectClass="aspect-[4/3]"
            />
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {t.institutions.types.map((inst) => (
              <article
                key={inst.code}
                className="flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6"
              >
                <div className="space-y-2.5">
                  <p className="font-mono text-xs text-[var(--color-text-muted)] tabular-nums-strict">
                    {inst.code}
                  </p>
                  <h3 className="text-base font-bold text-[var(--color-text)]">
                    {inst.title}
                  </h3>
                  <ul className="list-disc space-y-1.5 pl-4 text-sm text-[var(--color-text-secondary)] leading-relaxed marker:text-[var(--color-primary)]">
                    {inst.summary.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
                <p className="text-xs text-[var(--color-text-muted)] border-t border-[var(--color-border)] pt-3">
                  {inst.audience}
                </p>
              </article>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 border-t border-[var(--color-border)] pt-8 lg:grid-cols-4">
          {t.institutions.metrics.map((metric) => (
            <div key={metric.label} className="space-y-1">
              <p className="font-display text-3xl font-bold text-[var(--color-primary)] tabular-nums-strict">
                {metric.value}
              </p>
              <p className="text-sm font-semibold text-[var(--color-text)]">
                {metric.label}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {metric.context}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Calm learning platform introduction pairing library photography with sequential stages.
 */
export function LearningSection() {
  // Shared hooks for language.
  const { t } = useLanguage();

  return (
    <section
      id="learning"
      className="scroll-mt-[var(--header-height)] border-t border-[var(--color-border)] bg-[var(--color-bg)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[var(--layout-max-width)] px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="w-full lg:col-span-6">
            <MediaFrame
              src={MEDIA_ASSETS.libraryStudy}
              alt={t.learning.imageAlt}
              aspectClass="aspect-[4/3]"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <SectionHeading
              label={t.learning.sectionLabel}
              title={t.learning.title}
              subtitle={t.learning.subtitle}
            />

            <ol className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {t.learning.stages.map((stage) => (
                <li key={stage.step} className="py-5 space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--color-secondary)] tabular-nums-strict">
                    {stage.step}
                  </p>
                  <h3 className="text-base font-bold text-[var(--color-text)]">
                    {stage.title}
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    {stage.description}
                  </p>
                </li>
              ))}
            </ol>

            <div>
              <AppLink
                to="/dashboard"
                className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[var(--color-primary)] hover:underline"
              >
                <span>{t.common.openDashboard}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </AppLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
