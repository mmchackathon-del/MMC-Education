// Module imports and dependencies.
import { useState } from 'react';
import {
  AlertBanner,
  Button,
  SectionHeading,
  SelectInput,
  SurfaceCard,
  TextInput,
} from '../components';
import { useLanguage } from '../hooks/useLanguage';

/**
 * Interactive design system and architecture reference rendered inside the dashboard shell.
 */
export function ArchitecturePage() {
  // Shared hooks for language.
  const { t } = useLanguage();
  // Component state for sample code, sample medium.
  const [sampleCode, setSampleCode] = useState('KTM-014');
  const [sampleMedium, setSampleMedium] = useState('bilingual');

  return (
    <div className="space-y-8">
      <SectionHeading
        as="h1"
        title={t.architecture.title}
        subtitle={t.architecture.subtitle}
      />

      {/* Live CSS custom property swatches */}
      <SurfaceCard className="space-y-6">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {t.architecture.tokensTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {t.architecture.tokensSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t.architecture.swatches.map((swatch) => (
            <div
              key={swatch.variable}
              className="flex items-start gap-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-4"
            >
              <div
                className="h-12 w-12 shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)]"
                style={{ backgroundColor: `var(${swatch.variable})` }}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-[var(--color-text)]">
                  {swatch.name}
                </p>
                <p className="font-mono text-xs text-[var(--color-text-muted)] truncate">
                  {swatch.variable}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {swatch.usage}
                </p>
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>

      {/* Typography scale specimen */}
      <SurfaceCard className="space-y-6">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {t.architecture.typographyTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {t.architecture.typographySubtitle}
          </p>
        </div>

        <div className="divide-y divide-[var(--color-border)]">
          <div className="py-4 space-y-1">
            <p className="text-xs text-[var(--color-text-muted)]">Display · 700</p>
            <p className="font-display text-3xl font-bold text-[var(--color-text)]">
              {t.architecture.displaySample}
            </p>
          </div>
          <div className="py-4 space-y-1">
            <p className="text-xs text-[var(--color-text-muted)]">Body · 400</p>
            <p className="text-base text-[var(--color-text-secondary)] max-w-2xl leading-relaxed">
              {t.architecture.bodySample}
            </p>
          </div>
          <div className="py-4 space-y-1">
            <p className="text-xs text-[var(--color-text-muted)]">Mono · Tabular</p>
            <p className="font-mono text-sm text-[var(--color-text)] tabular-nums-strict">
              {t.architecture.monoSample}
            </p>
          </div>
        </div>
      </SurfaceCard>

      {/* Reusable UI primitives showcase */}
      <SurfaceCard className="space-y-6">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {t.architecture.componentsTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {t.architecture.componentsSubtitle}
          </p>
        </div>

        <div className="space-y-6 divide-y divide-[var(--color-border)]">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {t.architecture.buttonsLabel}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" onClick={() => setSampleCode('KTM-014')}>
                {t.common.save}
              </Button>
              <Button variant="secondary" onClick={() => setSampleMedium('bilingual')}>
                {t.common.learnMore}
              </Button>
              <Button variant="outline" onClick={() => setSampleCode('')}>
                {t.common.reset}
              </Button>
              <Button variant="ghost" onClick={() => setSampleMedium('ne')}>
                {t.common.languageNe}
              </Button>
            </div>
          </div>

          <div className="pt-6 space-y-3">
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {t.architecture.inputsLabel}
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <TextInput
                id="demo-code"
                label={t.architecture.inputSampleLabel}
                placeholder={t.architecture.inputSamplePlaceholder}
                helperText={t.architecture.inputSampleHelper}
                value={sampleCode}
                onChange={(e) => setSampleCode(e.target.value)}
              />
              <SelectInput
                id="demo-medium"
                label={t.architecture.selectSampleLabel}
                value={sampleMedium}
                onChange={(e) => setSampleMedium(e.target.value)}
                options={t.architecture.selectOptions}
              />
            </div>
          </div>

          <div className="pt-6 space-y-3">
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {t.architecture.alertsLabel}
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <AlertBanner tone="info">{t.architecture.infoAlert}</AlertBanner>
              <AlertBanner tone="success">{t.architecture.successAlert}</AlertBanner>
              <AlertBanner tone="warning">{t.architecture.warningAlert}</AlertBanner>
              <AlertBanner tone="error">{t.architecture.errorAlert}</AlertBanner>
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Repository directory structure reference */}
      <SurfaceCard className="p-0 overflow-hidden">
        <div className="border-b border-[var(--color-border)] px-6 py-5 space-y-1">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {t.architecture.structureTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {t.architecture.structureSubtitle}
          </p>
        </div>
        <div className="divide-y divide-[var(--color-border)]">
          {t.architecture.folders.map((folder) => (
            <div
              key={folder.path}
              className="flex flex-col gap-1 px-6 py-3.5 sm:flex-row sm:items-center sm:gap-6"
            >
              <code className="font-mono text-xs font-medium text-[var(--color-primary)] sm:w-48 shrink-0">
                {folder.path}
              </code>
              <p className="text-sm text-[var(--color-text-secondary)]">
                {folder.purpose}
              </p>
            </div>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}

// Default export for direct or lazy route imports.
export default ArchitecturePage;
