// Module imports and dependencies.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  ClipboardCheck,
  GraduationCap,
  Layers,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  AppLink,
  LanguageSwitcher,
} from '../components';
import { GlobalSearchModal, InstitutionSwitcher } from '../components/dashboard';
import { NotificationBell } from '../features/communication';
import { DASHBOARD_NAV_ITEMS } from '../config/navigation';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useRouter } from '../hooks/useRouter';
import { getAuthTranslations } from '../locales/auth';
import { getWorkspaceTranslations } from '../locales/workspace';
import { getInitials } from '../utils/dashboardMetrics';
import { getRoleLabel } from '../utils/rbac';

/**
 * Interface defining DashboardLayoutProps.
 */
interface DashboardLayoutProps {
  children: ReactNode;
}

/**
 * Module constant for icons.
 */
const ICONS = {
  overview: LayoutGrid,
  institutions: Building2,
  academics: BookOpen,
  lms: GraduationCap,
  exams: ClipboardCheck,
  finance: Wallet,
  communication: MessageSquare,
  audit: ScrollText,
  profile: User,
  users: Users,
  roles: ShieldCheck,
  architecture: Layers,
  settings: SlidersHorizontal,
} as const;

/**
 * Dashboard application shell featuring sticky sidebar, institution switcher, and profile menu.
 */
export function DashboardLayout({ children }: DashboardLayoutProps) {
  // Shared hooks for language, router, auth.
  const { language, t } = useLanguage();
  const { pathname, navigate } = useRouter();
  const { status, profile, identity, signOut } = useAuth();
  const authT = getAuthTranslations(language);
  const workspaceT = getWorkspaceTranslations(language);
  // Component state for sidebar open, profile menu open.
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  // Refs for profile menu and drawer focus management.
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const profileButtonRef = useRef<HTMLButtonElement | null>(null);
  const sidebarToggleRef = useRef<HTMLButtonElement | null>(null);
  const sidebarCloseRef = useRef<HTMLButtonElement | null>(null);
  const isSignedIn = status === 'authenticated';

  // Async handler for handle sign out.
  const handleSignOut = async () => {
    await signOut();
    setSidebarOpen(false);
    setProfileMenuOpen(false);
    navigate('/');
  };

  // Close mobile sidebar and profile dropdown on route changes.
  useEffect(() => {
    setSidebarOpen(false);
    setProfileMenuOpen(false);
  }, [pathname]);

  // Move focus into the mobile drawer close button when opened.
  useEffect(() => {
    if (sidebarOpen) {
      window.requestAnimationFrame(() => sidebarCloseRef.current?.focus());
    }
  }, [sidebarOpen]);

  // Support Escape key closing for mobile drawer and profile menu with focus restoration.
  useEffect(() => {
    if (!sidebarOpen && !profileMenuOpen) {
      return undefined;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (sidebarOpen) {
          setSidebarOpen(false);
          sidebarToggleRef.current?.focus();
        }
        if (profileMenuOpen) {
          setProfileMenuOpen(false);
          profileButtonRef.current?.focus();
        }
      }
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [sidebarOpen, profileMenuOpen]);

  const matchedBaseItem = DASHBOARD_NAV_ITEMS.find(
    (item) => item.path === pathname || (item.path === '/dashboard/institutions' && pathname.startsWith('/dashboard/institutions/'))
  );
  const currentTitle = matchedBaseItem
    ? t.nav[matchedBaseItem.labelKey]
    : t.nav.dashboard;

  return (
    <div className="min-h-screen flex bg-[var(--color-bg)] text-[var(--color-text)]">
      <a href="#main-content" className="skip-link">
        {t.a11y.skipToContent}
      </a>

      {/* Desktop persistent sticky sidebar */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:w-[var(--sidebar-width)] lg:shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="flex h-[var(--header-height)] items-center border-b border-[var(--color-border)] px-6">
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
        </div>

        <nav
          aria-label={t.a11y.dashboardNavigation}
          className="flex-1 space-y-1 p-4 overflow-y-auto"
        >
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const Icon = ICONS[item.labelKey as keyof typeof ICONS] ?? LayoutGrid;
            const isActive =
              pathname === item.path ||
              (item.path === '/dashboard/institutions' &&
                pathname.startsWith('/dashboard/institutions/'));
            return (
              <AppLink
                key={item.path}
                to={item.path}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'flex min-h-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)]'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]',
                ].join(' ')}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className="truncate">{t.nav[item.labelKey]}</span>
              </AppLink>
            );
          })}
        </nav>

        <div className="border-t border-[var(--color-border)] p-4 space-y-2.5">
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex min-h-[44px] w-full items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authT.nav.signOut}</span>
            </button>
          ) : (
            <AppLink
              to="/login"
              className="flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3.5 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)] transition-colors"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authT.nav.signIn}</span>
            </AppLink>
          )}

          <AppLink
            to="/"
            className="flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)] transition-colors"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.nav.backToSite}</span>
          </AppLink>
        </div>
      </aside>

      {/* Mobile slide-over sidebar drawer */}
      {sidebarOpen ? (
        <div
          id="dashboard-mobile-drawer"
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t.a11y.dashboardNavigation}
        >
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => {
              setSidebarOpen(false);
              sidebarToggleRef.current?.focus();
            }}
          />
          <aside className="relative flex h-full w-[280px] max-w-[85vw] flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-md)]">
            <div className="flex h-[var(--header-height)] items-center justify-between border-b border-[var(--color-border)] px-4">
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
              <button
                ref={sidebarCloseRef}
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  sidebarToggleRef.current?.focus();
                }}
                aria-label={t.a11y.closeMenu}
                className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label={t.a11y.dashboardNavigation} className="flex-1 space-y-1 p-4 overflow-y-auto">
              {DASHBOARD_NAV_ITEMS.map((item) => {
                const Icon = ICONS[item.labelKey as keyof typeof ICONS] ?? LayoutGrid;
                const isActive =
                  pathname === item.path ||
                  (item.path === '/dashboard/institutions' &&
                    pathname.startsWith('/dashboard/institutions/'));
                return (
                  <AppLink
                    key={`mobile-${item.path}`}
                    to={item.path}
                    onNavigate={() => setSidebarOpen(false)}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'flex min-h-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3.5 text-sm font-medium',
                      isActive
                        ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)]'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]',
                    ].join(' ')}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span>{t.nav[item.labelKey]}</span>
                  </AppLink>
                );
              })}
            </nav>

            <div className="border-t border-[var(--color-border)] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <LanguageSwitcher />
              </div>
              {isSignedIn ? (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3.5 text-sm font-medium text-[var(--color-text)] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{authT.nav.signOut}</span>
                </button>
              ) : (
                <AppLink
                  to="/login"
                  onNavigate={() => setSidebarOpen(false)}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3.5 text-sm font-semibold text-[var(--color-primary-contrast)]"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>{authT.nav.signIn}</span>
                </AppLink>
              )}
              <AppLink
                to="/"
                onNavigate={() => setSidebarOpen(false)}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3.5 text-sm font-medium text-[var(--color-text)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.backToSite}</span>
              </AppLink>
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="app-shell-header sticky top-0 z-30 flex h-[var(--header-height)] items-center justify-between gap-2 sm:gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={sidebarToggleRef}
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t.a11y.toggleSidebar}
              aria-expanded={sidebarOpen}
              aria-controls="dashboard-mobile-drawer"
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] active:bg-[var(--color-surface-hover)] cursor-pointer transition-colors lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <nav aria-label={t.a11y.breadcrumb} className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[var(--color-text-muted)] hidden sm:inline whitespace-nowrap">
                {t.nav.dashboard}
              </span>
              <span className="text-[var(--color-text-muted)] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[var(--color-text)] truncate">
                {currentTitle}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <GlobalSearchModal />
            <InstitutionSwitcher />
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            <NotificationBell />

            {/* Accessible profile menu dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                ref={profileButtonRef}
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label={workspaceT.common.profileMenu}
                className="inline-flex h-[44px] w-[44px] items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-xs font-bold text-[var(--color-text)] hover:bg-[var(--color-accent-soft)] active:bg-[var(--color-surface-hover)] cursor-pointer transition-colors"
              >
                {isSignedIn && identity?.avatarUrl ? (
                  <img
                    src={identity.avatarUrl}
                    alt={identity.fullName || identity.email || workspaceT.common.profileMenu}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : isSignedIn ? (
                  getInitials(identity?.fullName || identity?.email)
                ) : (
                  <User className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {profileMenuOpen ? (
                <div
                  role="menu"
                  aria-label={workspaceT.common.profileMenu}
                  className="absolute right-0 mt-2 w-60 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-md)] z-50 space-y-1"
                >
                  {isSignedIn && identity ? (
                    <div className="border-b border-[var(--color-border)] px-3 py-2 mb-1">
                      <p className="text-sm font-semibold text-[var(--color-text)] truncate">
                        {identity.fullName || identity.email}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)] truncate">
                        {profile ? getRoleLabel(profile.primary_role, language) : identity.email}
                      </p>
                    </div>
                  ) : null}

                  <AppLink
                    to="/dashboard/profile"
                    role="menuitem"
                    onNavigate={() => setProfileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-[var(--radius-sm)] px-3 text-sm text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                  >
                    {t.nav.profile}
                  </AppLink>
                  <AppLink
                    to="/dashboard/settings"
                    role="menuitem"
                    onNavigate={() => setProfileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-[var(--radius-sm)] px-3 text-sm text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                  >
                    {t.nav.settings}
                  </AppLink>
                  {isSignedIn ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleSignOut()}
                      className="flex min-h-[44px] w-full items-center rounded-[var(--radius-sm)] px-3 text-sm text-[var(--color-error)] hover:bg-[var(--color-surface-muted)] cursor-pointer text-left"
                    >
                      {authT.nav.signOut}
                    </button>
                  ) : (
                    <AppLink
                      to="/login"
                      role="menuitem"
                      onNavigate={() => setProfileMenuOpen(false)}
                      className="flex min-h-[44px] items-center rounded-[var(--radius-sm)] px-3 text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-surface-muted)]"
                    >
                      {authT.nav.signIn}
                    </AppLink>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10"
        >
          <div className="mx-auto max-w-[1160px] space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
