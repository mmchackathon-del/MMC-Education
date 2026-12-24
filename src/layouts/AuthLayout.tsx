// Module imports and dependencies.
import type { ReactNode } from 'react';
import {
  AlertBanner,
  AppLink,
  LanguageSwitcher,
} from '../components';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getAuthTranslations } from '../locales/auth';

/**
 * Props contract for AuthLayout.
 */
interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/**
 * Clean centered authentication shell supporting EN/NE language switching.
 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  // Shared hooks for language, auth.
  const { t, language } = useLanguage();
  const { configured } = useAuth();
  const authT = getAuthTranslations(language);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-text)]">
      <a href="#main-content" className="skip-link">
        {t.a11y.skipToContent}
      </a>

      <header className="h-[var(--header-height)] border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex h-full max-w-[var(--layout-max-width)] items-center justify-between gap-4 px-4 sm:px-6">
          <AppLink
            to="/"
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[var(--color-text)] whitespace-nowrap hover:text-[var(--color-primary)] transition-colors"
          >
            <img
              src="/assets/aistudio/Gemini_Generated_Image_1__82143d28.png"
              alt=""
              aria-hidden="true"
              className="h-8 w-8 shrink-0 object-contain mix-blend-multiply"
            />
            <span>{t.meta.siteName}</span>
          </AppLink>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-16"
      >
        <div className="w-full max-w-[460px] space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--color-text)]">
              {title}
            </h1>
            {subtitle ? (
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {subtitle}
              </p>
            ) : null}
          </div>

          {!configured ? (
            <AlertBanner tone="warning" title={authT.auth.unconfiguredTitle}>
              <p>{authT.auth.unconfiguredBody}</p>
              <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
                {authT.auth.setupStepsHint}
              </p>
            </AlertBanner>
          ) : null}

          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 shadow-[var(--shadow-xs)]">
            {children}
          </div>

          <p className="text-center text-xs text-[var(--color-text-muted)]">
            <AppLink
              to="/"
              className="hover:text-[var(--color-primary)] hover:underline transition-colors"
            >
              {t.common.backHome}
            </AppLink>
          </p>
        </div>
      </main>
    </div>
  );
}
