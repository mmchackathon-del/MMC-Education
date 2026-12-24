// Module imports and dependencies.
import { useState } from 'react';
import {
  AlertBanner,
  AppLink,
  Button,
  LanguageSwitcher,
  SectionHeading,
  SurfaceCard,
} from '../components';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getAuthTranslations } from '../locales/auth';
import { getSupabaseReadiness } from '../services/supabase';

/**
 * Preferences, account security, and Supabase readiness settings page.
 */
export function SettingsPage() {
  // Shared hooks for language, auth.
  const { t, language, resetLanguage } = useLanguage();
  const { session, emailVerified, signOut } = useAuth();
  const authT = getAuthTranslations(language);
  // Component state for reset message shown.
  const [resetMessageShown, setResetMessageShown] = useState(false);
  const readiness = getSupabaseReadiness();

  // Handler for handle reset all.
  const handleResetAll = () => {
    resetLanguage();
    setResetMessageShown(true);
  };

  return (
    <div className="space-y-8">
      <SectionHeading
        as="h1"
        title={t.settings.title}
        subtitle={t.settings.subtitle}
      />

      {resetMessageShown ? (
        <AlertBanner tone="success">{t.settings.resetSuccess}</AlertBanner>
      ) : null}

      <SurfaceCard className="space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {t.settings.languageTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {t.settings.languageDescription}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-4 gap-4">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {t.settings.languageLabel}
            </p>
            <p className="text-xs text-[var(--color-text-muted)]">
              {language === 'ne' ? 'नेपाली (Unicode)' : 'English (EN)'}
            </p>
          </div>
          <LanguageSwitcher />
        </div>
      </SurfaceCard>

      {/* Account & Session Security panel */}
      <SurfaceCard className="space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {authT.accountSecurity.title}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {authT.accountSecurity.description}
          </p>
        </div>

        <dl className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)] text-sm">
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-[var(--color-text-secondary)]">
              {authT.accountSecurity.sessionStatusLabel}
            </dt>
            <dd className="text-xs font-semibold text-[var(--color-text)]">
              {session ? authT.accountSecurity.activeSession : authT.accountSecurity.noSession}
            </dd>
          </div>
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-[var(--color-text-secondary)]">
              {authT.accountSecurity.emailVerifiedLabel}
            </dt>
            <dd className="text-xs font-medium text-[var(--color-text-muted)]">
              {emailVerified ? authT.profile.verifiedYes : authT.profile.verifiedNo}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-3">
          <AppLink
            to="/forgot-password"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
          >
            {authT.accountSecurity.changePasswordButton}
          </AppLink>
          {session ? (
            <Button variant="outline" onClick={() => void signOut()}>
              {authT.accountSecurity.signOutButton}
            </Button>
          ) : (
            <AppLink
              to="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
            >
              {authT.nav.signIn}
            </AppLink>
          )}
        </div>
      </SurfaceCard>

      <SurfaceCard className="space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {t.settings.backendTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {t.settings.backendDescription}
          </p>
        </div>

        <dl className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)] text-sm">
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-[var(--color-text-secondary)]">
              {t.settings.envLabel}
            </dt>
            <dd className="font-mono text-xs text-[var(--color-text)]">
              {readiness.environment}
            </dd>
          </div>
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="font-mono text-xs text-[var(--color-text-secondary)]">
              {t.settings.supabaseUrlLabel}
            </dt>
            <dd className="text-xs font-medium text-[var(--color-text-muted)]">
              {readiness.endpointHost || authT.accountSecurity.supabaseNotConnected}
            </dd>
          </div>
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="font-mono text-xs text-[var(--color-text-secondary)]">
              {t.settings.supabaseKeyLabel}
            </dt>
            <dd className="text-xs font-medium text-[var(--color-text-muted)]">
              {readiness.anonKeyDetected
                ? authT.accountSecurity.supabaseConnected
                : authT.accountSecurity.supabaseNotConnected}
            </dd>
          </div>
        </dl>
      </SurfaceCard>

      <SurfaceCard className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            {t.settings.storageTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {t.settings.storageDescription}
          </p>
        </div>
        <Button variant="outline" onClick={handleResetAll}>
          {t.settings.resetPreferences}
        </Button>
      </SurfaceCard>
    </div>
  );
}

// Default export for direct or lazy route imports.
export default SettingsPage;
