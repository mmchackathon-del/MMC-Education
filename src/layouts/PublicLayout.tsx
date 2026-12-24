// Module imports and dependencies.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import {
  AppLink,
  LanguageSwitcher,
} from '../components';
import { PUBLIC_NAV_ITEMS } from '../config/navigation';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useRouter } from '../hooks/useRouter';
import { getAuthTranslations } from '../locales/auth';

/**
 * Props contract for PublicLayout.
 */
interface PublicLayoutProps {
  children: ReactNode;
}

/**
 * Shared public-facing shell with sticky header, mobile drawer, and structured footer.
 */
export function PublicLayout({ children }: PublicLayoutProps) {
  // Shared hooks for language, router, auth.
  const { language, t } = useLanguage();
  const { pathname, hash } = useRouter();
  const { status } = useAuth();
  const authT = getAuthTranslations(language);
  const isSignedIn = status === 'authenticated';
  // Component state for mobile menu open.
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const directRouteSection =
    pathname === '/services'
      ? 'services'
      : pathname === '/institutions'
        ? 'institutions'
        : pathname === '/learning'
          ? 'learning'
          : '';
  const isOverviewRoute = pathname === '/' || directRouteSection !== '';
  // Component state tracking whether viewport width is wide enough (>=1440px) for the floating timeline.
  const [isWideViewport, setIsWideViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1440px)').matches : false
  );
  // Single source of truth controlling both the floating timeline and the five header section links.
  const isTimelineVisible = isOverviewRoute && isWideViewport;
  // Component state for currently active Overview section tracked via click and scroll-spy.
  const [activeSection, setActiveSection] = useState<string>(
    isOverviewRoute ? hash || directRouteSection : ''
  );
  // Ref tracking timestamp lock during click-initiated smooth scrolling.
  const scrollLockUntilRef = useRef<number>(0);
  // Refs for measuring live sticky header and footer bounds against the floating timeline.
  const headerRef = useRef<HTMLElement | null>(null);
  const timelineNavRef = useRef<HTMLElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  // Listen for viewport width crossing the 1440px floating timeline threshold.
  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }
    const mediaQuery = window.matchMedia('(min-width: 1440px)');
    setIsWideViewport(mediaQuery.matches);
    // Sync timeline visibility state when the media query match changes.
    const handleMediaChange = (event: MediaQueryListEvent) => {
      setIsWideViewport(event.matches);
    };
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  // Synchronize active section when URL hash or direct Overview route changes.
  useEffect(() => {
    if (!isOverviewRoute) {
      setActiveSection('');
      return;
    }
    setActiveSection(hash || directRouteSection);
  }, [isOverviewRoute, hash, directRouteSection]);

  // Compute the active Overview section based on current scroll position.
  const computeActiveSection = useCallback(() => {
    if (typeof window === 'undefined' || !isOverviewRoute) {
      return;
    }
    const scrollY = window.scrollY;
    if (scrollY < 40) {
      setActiveSection('');
      return;
    }
    const docHeight = document.documentElement.scrollHeight;
    if (window.innerHeight + scrollY >= docHeight - 40) {
      setActiveSection('contact');
      return;
    }

    const activationLine = 64 + Math.min(220, window.innerHeight * 0.28);
    let current = '';
    for (const item of PUBLIC_NAV_ITEMS) {
      if (!item.sectionHash) {
        continue;
      }
      const el = document.getElementById(item.sectionHash);
      if (el && el.getBoundingClientRect().top <= activationLine) {
        current = item.sectionHash;
      }
    }
    setActiveSection(current);
  }, [isOverviewRoute]);

  // Keep the floating timeline stopped cleanly 48px above the footer without overlapping the sticky header.
  const updateTimelineBounds = useCallback(() => {
    const navEl = timelineNavRef.current;
    const footerEl = footerRef.current;
    if (typeof window === 'undefined' || !navEl) {
      return;
    }
    if (!isTimelineVisible || !footerEl) {
      navEl.style.top = '';
      navEl.style.height = '';
      navEl.style.minHeight = '';
      return;
    }

    const headerBottom = headerRef.current
      ? Math.max(0, headerRef.current.getBoundingClientRect().bottom)
      : 64;
    const footerTop = footerEl.getBoundingClientRect().top;
    const safeTop = headerBottom + 24;
    const safeBottom = footerTop - 48;
    const desiredHeight = Math.min(720, Math.max(340, window.innerHeight * 0.6));
    const defaultCenterY = window.innerHeight / 2 + headerBottom / 2;
    const defaultBottom = defaultCenterY + desiredHeight / 2;

    if (safeBottom >= defaultBottom) {
      navEl.style.top = '';
      navEl.style.height = '';
      navEl.style.minHeight = '';
      return;
    }

    const effectiveTop = Math.max(safeTop, safeBottom - desiredHeight);
    const effectiveHeight = Math.max(200, safeBottom - effectiveTop);
    const centerY = effectiveTop + effectiveHeight / 2;

    navEl.style.top = `${centerY}px`;
    navEl.style.height = `${effectiveHeight}px`;
    navEl.style.minHeight = '0px';
  }, [isTimelineVisible]);

  // Attach throttled scroll and resize listeners to update active indicators and footer clearance.
  useEffect(() => {
    if (typeof window === 'undefined' || !isOverviewRoute) {
      return undefined;
    }
    let rafId = 0;

    // Schedule footer boundary clamping (always) and scroll-spy calculation (when unlocked) once per frame.
    const handleScrollOrResize = () => {
      if (rafId) {
        return;
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateTimelineBounds();
        if (Date.now() >= scrollLockUntilRef.current) {
          computeActiveSection();
        }
      });
    };

    // Release click scroll lock immediately when the user scrolls manually.
    const releaseLockOnUserInput = () => {
      if (scrollLockUntilRef.current > 0) {
        scrollLockUntilRef.current = 0;
      }
    };

    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    window.addEventListener('wheel', releaseLockOnUserInput, { passive: true });
    window.addEventListener('touchmove', releaseLockOnUserInput, { passive: true });

    const footerEl = footerRef.current;
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && footerEl
        ? new ResizeObserver(() => {
            updateTimelineBounds();
          })
        : null;
    if (resizeObserver && footerEl) {
      resizeObserver.observe(footerEl);
    }

    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      updateTimelineBounds();
      if (!hash && !directRouteSection) {
        computeActiveSection();
      }
    });

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('wheel', releaseLockOnUserInput);
      window.removeEventListener('touchmove', releaseLockOnUserInput);
    };
  }, [isOverviewRoute, hash, directRouteSection, language, computeActiveSection, updateTimelineBounds]);

  // Immediately highlight clicked navigation destination and prevent mid-scroll flicker.
  const handleNavItemClick = (sectionHash?: string) => {
    setActiveSection(sectionHash ?? '');
    scrollLockUntilRef.current = Date.now() + 800;
  };

  // Active index and discrete Tailwind fill height for the vertical timeline track.
  const activeNavIndex = Math.max(
    0,
    PUBLIC_NAV_ITEMS.findIndex((item) =>
      item.sectionHash ? item.sectionHash === activeSection : activeSection === ''
    )
  );
  const progressHeightClass =
    (['h-0', 'h-1/4', 'h-2/4', 'h-3/4', 'h-full'] as const)[activeNavIndex] ?? 'h-0';

  // Close mobile navigation drawer whenever the route changes or Escape is pressed.
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Register keyboard event listener and clean up on unmount.
  useEffect(() => {
    if (!mobileMenuOpen) {
      return undefined;
    }
    // Handles key down event.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-text)]">
      <a href="#main-content" className="skip-link">
        {t.a11y.skipToContent}
      </a>

      <header ref={headerRef} className="app-shell-header sticky top-0 z-40 h-[var(--header-height)] border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex h-full max-w-[var(--layout-max-width)] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
          <AppLink
            to="/"
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[var(--color-text)] whitespace-nowrap shrink-0 hover:text-[var(--color-primary)] transition-colors"
          >
            <img
              src="/assets/aistudio/Gemini_Generated_Image_1__82143d28.png"
              alt=""
              aria-hidden="true"
              className="h-8 w-8 shrink-0 object-contain mix-blend-multiply"
            />
            <span>{t.meta.siteName}</span>
          </AppLink>

          <nav
            aria-label={t.a11y.mainNavigation}
            aria-hidden={isTimelineVisible}
            className={[
              'primary-nav-links hidden lg:flex items-center gap-6 transition-[opacity,visibility] duration-200 ease-out',
              isTimelineVisible
                ? 'opacity-0 invisible pointer-events-none'
                : 'opacity-100 visible pointer-events-auto',
            ].join(' ')}
          >
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = item.sectionHash
                ? isOverviewRoute && activeSection === item.sectionHash
                : isOverviewRoute && !activeSection;
              return (
                <AppLink
                  key={`${item.path}-${item.labelKey}`}
                  to={item.path}
                  hash={item.sectionHash}
                  onNavigate={() => handleNavItemClick(item.sectionHash)}
                  tabIndex={isTimelineVisible ? -1 : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2',
                    isActive
                      ? 'text-[var(--color-primary)] border-[var(--color-primary)]'
                      : 'text-[var(--color-text-secondary)] border-transparent hover:text-[var(--color-text)]',
                  ].join(' ')}
                >
                  {t.nav[item.labelKey]}
                </AppLink>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <AppLink
              to={isSignedIn ? '/dashboard/profile' : '/login'}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3.5 py-2 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] transition-colors whitespace-nowrap shrink-0"
            >
              {isSignedIn ? t.nav.profile : authT.nav.signIn}
            </AppLink>
            <AppLink
              to="/dashboard"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)] active:scale-[0.99] transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.dashboard}
            </AppLink>
          </div>

          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? t.a11y.closeMenu : t.a11y.openMenu}
              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] active:bg-[var(--color-surface-hover)] cursor-pointer transition-colors"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div
            id="mobile-nav-drawer"
            className="lg:hidden absolute inset-x-0 top-[var(--header-height)] z-50 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 sm:px-6 pb-5 pt-3 shadow-[var(--shadow-md)] max-h-[calc(100vh-var(--header-height))] overflow-y-auto"
          >
            <nav
              aria-label={t.a11y.mobileNavigation}
              className="flex flex-col gap-1"
            >
              {PUBLIC_NAV_ITEMS.map((item) => {
                const isActive = item.sectionHash
                  ? isOverviewRoute && activeSection === item.sectionHash
                  : isOverviewRoute && !activeSection;
                return (
                  <AppLink
                    key={`mobile-${item.path}-${item.labelKey}`}
                    to={item.path}
                    hash={item.sectionHash}
                    onNavigate={() => {
                      handleNavItemClick(item.sectionHash);
                      setMobileMenuOpen(false);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'flex min-h-[44px] items-center rounded-[var(--radius-md)] px-3 text-sm font-medium',
                      isActive
                        ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)]'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]',
                    ].join(' ')}
                  >
                    {t.nav[item.labelKey]}
                  </AppLink>
                );
              })}
            </nav>

            <div className="mt-4 flex flex-col gap-3 border-t border-[var(--color-border)] pt-4 md:hidden">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                  {t.settings.languageLabel}
                </span>
                <LanguageSwitcher />
              </div>
              <AppLink
                to={isSignedIn ? '/dashboard/profile' : '/login'}
                onNavigate={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 py-2.5 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
              >
                {isSignedIn ? t.nav.profile : authT.nav.signIn}
              </AppLink>
              <AppLink
                to="/dashboard"
                onNavigate={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
              >
                {t.nav.dashboard}
              </AppLink>
            </div>
          </div>
        ) : null}
      </header>

      {/* Transparent floating vertical timeline centered inside the right-side whitespace (>=1440px) */}
      {isOverviewRoute ? (
        <nav
          ref={timelineNavRef}
          aria-label={t.a11y.mainNavigation}
          aria-hidden={!isTimelineVisible}
          className={[
            'fixed right-6 min-[1560px]:left-[calc(75%+300px)] min-[1560px]:right-auto top-[calc(50%+var(--header-height)/2)] z-30 hidden h-[60vh] min-h-[340px] max-h-[720px] -translate-y-1/2 flex-col justify-between bg-transparent transition-[opacity,transform,visibility] duration-200 ease-out min-[1440px]:flex',
            isTimelineVisible
              ? 'opacity-100 visible min-[1560px]:-translate-x-1/2 pointer-events-auto'
              : 'opacity-0 invisible min-[1560px]:-translate-x-[40%] pointer-events-none',
          ].join(' ')}
        >
          {/* Thin vertical connecting line with progressive navy fill */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[14px] left-[6px] top-[14px] w-[2px] -translate-x-1/2 rounded-full bg-[var(--color-border)]"
          >
            <div
              className={[
                'w-full rounded-full bg-[var(--color-primary)] transition-[height] duration-300 ease-out',
                progressHeightClass,
              ].join(' ')}
            />
          </div>

          {PUBLIC_NAV_ITEMS.map((item, index) => {
            const isActive = index === activeNavIndex;
            const isPast = index < activeNavIndex;
            const label = t.nav[item.labelKey];
            return (
              <AppLink
                key={`timeline-${item.path}-${item.labelKey}`}
                to={item.path}
                hash={item.sectionHash}
                onNavigate={() => handleNavItemClick(item.sectionHash)}
                tabIndex={isTimelineVisible ? undefined : -1}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
                title={label}
                className="group relative z-10 flex h-7 items-center gap-2.5 rounded-[var(--radius-sm)] bg-transparent text-[13px] whitespace-nowrap transition-colors"
              >
                {/* Circular section marker aligned on the vertical track */}
                <span className="flex h-3 w-3 shrink-0 items-center justify-center">
                  <span
                    className={[
                      'rounded-full transition-all duration-200',
                      isActive
                        ? 'h-3 w-3 bg-[var(--color-primary)] ring-4 ring-[var(--color-accent-soft)]'
                        : isPast
                          ? 'h-2.5 w-2.5 bg-[var(--color-primary)]'
                          : 'h-2.5 w-2.5 border-[1.5px] border-[var(--color-border-strong)] bg-[var(--color-surface)] group-hover:border-[var(--color-primary)]',
                    ].join(' ')}
                  />
                </span>

                {/* Right-side clickable label */}
                <span
                  className={[
                    'transition-colors duration-200',
                    isActive
                      ? 'font-bold text-[var(--color-primary)]'
                      : 'font-medium text-[var(--color-text-secondary)] group-hover:text-[var(--color-text)]',
                  ].join(' ')}
                >
                  {label}
                </span>
              </AppLink>
            );
          })}
        </nav>
      ) : null}

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer ref={footerRef} className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto max-w-[var(--layout-max-width)] px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <AppLink
                to="/"
                className="inline-flex items-center gap-2.5 font-display text-lg font-bold text-[var(--color-text)] hover:text-[var(--color-primary)] transition-colors"
              >
                <img
                  src="/assets/aistudio/Gemini_Generated_Image_1__82143d28.png"
                  alt=""
                  aria-hidden="true"
                  className="h-8 w-8 shrink-0 object-contain mix-blend-multiply"
                />
                <span>{t.meta.siteName}</span>
              </AppLink>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed max-w-xs">
                {t.footer.description}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {t.footer.location} · {t.footer.emailLabel}
              </p>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[var(--color-text)]">
                {t.footer.platformHeading}
              </h2>
              <ul className="space-y-2 text-sm">
                <li>
                  <AppLink
                    to="/"
                    className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {t.nav.overview}
                  </AppLink>
                </li>
                <li>
                  <AppLink
                    to="/"
                    hash="services"
                    className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {t.nav.services}
                  </AppLink>
                </li>
                <li>
                  <AppLink
                    to="/"
                    hash="institutions"
                    className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {t.nav.institutions}
                  </AppLink>
                </li>
                <li>
                  <AppLink
                    to="/"
                    hash="learning"
                    className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {t.nav.learning}
                  </AppLink>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[var(--color-text)]">
                {t.footer.ecosystemHeading}
              </h2>
              <ul className="space-y-2 text-sm">
                <li>
                  <AppLink
                    to="/dashboard"
                    className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {t.nav.dashboard}
                  </AppLink>
                </li>
                <li>
                  <AppLink
                    to="/dashboard/architecture"
                    className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {t.nav.architecture}
                  </AppLink>
                </li>
                <li>
                  <AppLink
                    to="/dashboard/institutions"
                    className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {t.nav.institutions}
                  </AppLink>
                </li>
                <li>
                  <AppLink
                    to="/dashboard/settings"
                    className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {t.nav.settings}
                  </AppLink>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[var(--color-text)]">
                {t.footer.preferencesHeading}
              </h2>
              <div className="flex flex-wrap items-center gap-2.5">
                <LanguageSwitcher />
              </div>
              <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                {t.footer.demoNotice}
              </p>
            </div>
          </div>

          <div className="mt-10 border-t border-[var(--color-border)] pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[var(--color-text-muted)]">
              {t.footer.copyright}
            </p>
            <p className="text-xs text-[var(--color-text-muted)]">
              {t.meta.tagline}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
