/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect } from 'react';
import { ErrorBoundary, ProtectedRoute } from './components';
import { ActiveInstitutionProvider } from './hooks/useActiveInstitution';
import { AuthProvider } from './hooks/useAuth';
import { LanguageProvider, useLanguage } from './hooks/useLanguage';
import { RouterProvider, useRouter } from './hooks/useRouter';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { LandingPage } from './pages/LandingPage';
import { hasOAuthCallbackParams } from './services/auth';
import { isDashboardPath, matchKnownRoute } from './utils/routing';
import { getRouteSeoMeta } from './utils/seo';

/**
 * Lazy-loaded route component for login page.
 */
const LoginPage = lazy(() => import('./pages/LoginPage'));
/**
 * Lazy-loaded route component for register page.
 */
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
/**
 * Lazy-loaded route component for forgot password page.
 */
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
/**
 * Lazy-loaded route component for reset password page.
 */
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
/**
 * Lazy-loaded route component for verify email page.
 */
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage'));
/**
 * Lazy-loaded route component for OAuth callback completion.
 */
const AuthCallbackPage = lazy(() => import('./pages/AuthCallbackPage'));
/**
 * Lazy-loaded route component for dashboard overview page.
 */
const DashboardOverviewPage = lazy(() => import('./pages/DashboardOverviewPage'));
/**
 * Lazy-loaded route component for institutions manage page.
 */
const InstitutionsManagePage = lazy(() => import('./pages/InstitutionsManagePage'));
/**
 * Lazy-loaded route component for institution detail page.
 */
const InstitutionDetailPage = lazy(() => import('./pages/InstitutionDetailPage'));
/**
 * Lazy-loaded route component for academics page.
 */
const AcademicsPage = lazy(() => import('./pages/AcademicsPage'));
/**
 * Lazy-loaded route component for lms page.
 */
const LmsPage = lazy(() => import('./pages/LmsPage'));
/**
 * Lazy-loaded route component for exams page.
 */
const ExamsPage = lazy(() => import('./pages/ExamsPage'));
/**
 * Lazy-loaded route component for finance page.
 */
const FinancePage = lazy(() => import('./pages/FinancePage'));
/**
 * Lazy-loaded route component for communication page.
 */
const CommunicationPage = lazy(() => import('./pages/CommunicationPage'));
/**
 * Lazy-loaded route component for audit logs page.
 */
const AuditLogsPage = lazy(() => import('./pages/AuditLogsPage'));
/**
 * Lazy-loaded route component for profile page.
 */
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
/**
 * Lazy-loaded route component for users management page.
 */
const UsersManagementPage = lazy(() => import('./pages/UsersManagementPage'));
/**
 * Lazy-loaded route component for roles permissions page.
 */
const RolesPermissionsPage = lazy(() => import('./pages/RolesPermissionsPage'));
/**
 * Lazy-loaded route component for architecture page.
 */
const ArchitecturePage = lazy(() => import('./pages/ArchitecturePage'));
/**
 * Lazy-loaded route component for settings page.
 */
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
/**
 * Lazy-loaded route component for not found page.
 */
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

/**
 * Static auth paths configuration mapping.
 */
const AUTH_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/auth/callback',
]);

/**
 * Minimal neutral fallback displayed while a lazy-loaded route chunk resolves.
 */
function RouteLoadingFallback() {
  return (
    <div
      className="mx-auto max-w-[var(--layout-max-width)] px-4 py-16 sm:px-6"
      aria-busy="true"
    >
      <div className="h-8 w-56 rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)]" />
      <div className="mt-4 h-4 w-full max-w-xl rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)]" />
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="h-32 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)]" />
        <div className="h-32 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)]" />
        <div className="h-32 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)]" />
      </div>
    </div>
  );
}

/**
 * Matches the current pathname to its page component and wrapping layout shell.
 */
function AppRoutes() {
  // Shared hooks for router, language.
  const { pathname, search, hash, navigate } = useRouter();
  const { language } = useLanguage();
  const matched = matchKnownRoute(pathname);
  const useAuthShell = matched !== null && AUTH_PATHS.has(matched);
  const useDashboardShell = isDashboardPath(pathname) && matched !== null;

  // Forward OAuth callbacks that land on a fallback Site URL (e.g. /) to /auth/callback.
  useEffect(() => {
    if (
      pathname === '/auth/callback' ||
      pathname === '/reset-password' ||
      pathname === '/verify-email'
    ) {
      return;
    }
    const rawHash = hash ? `#${hash}` : '';
    if (hasOAuthCallbackParams(search, rawHash)) {
      navigate(`/auth/callback${search}${rawHash}`, { replace: true });
    }
  }, [pathname, search, hash, navigate]);

  // Sync document title and metadata with current state.
  useEffect(() => {
    const seo = getRouteSeoMeta(pathname, language);
    document.title = seo.title;

    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) {
      descTag.setAttribute('content', seo.description);
    }

    let robotsTag = document.querySelector('meta[name="robots"]');
    if (!robotsTag) {
      robotsTag = document.createElement('meta');
      robotsTag.setAttribute('name', 'robots');
      document.head.appendChild(robotsTag);
    }
    robotsTag.setAttribute('content', seo.robots);
  }, [pathname, language]);

  // Renders the page UI block.
  const renderPage = () => {
    switch (matched) {
      case '/':
        return <LandingPage />;
      case '/services':
        return <LandingPage initialSectionId="services" />;
      case '/institutions':
        return <LandingPage initialSectionId="institutions" />;
      case '/learning':
        return <LandingPage initialSectionId="learning" />;
      case '/login':
        return <LoginPage />;
      case '/register':
        return <RegisterPage />;
      case '/forgot-password':
        return <ForgotPasswordPage />;
      case '/reset-password':
        return <ResetPasswordPage />;
      case '/verify-email':
        return <VerifyEmailPage />;
      case '/auth/callback':
        return <AuthCallbackPage />;
      case '/dashboard':
        return (
          <ProtectedRoute allowUnconfiguredPreview>
            <DashboardOverviewPage />
          </ProtectedRoute>
        );
      case '/dashboard/institutions':
        return (
          <ProtectedRoute
            allowUnconfiguredPreview
            allowedRoles={[
              'super_admin',
              'institution_admin',
              'principal',
              'academic_staff',
              'accountant',
              'teacher',
            ]}
          >
            <InstitutionsManagePage />
          </ProtectedRoute>
        );
      case '/dashboard/institutions/detail':
        return (
          <ProtectedRoute
            allowedRoles={[
              'super_admin',
              'institution_admin',
              'principal',
              'academic_staff',
              'accountant',
              'teacher',
            ]}
          >
            <InstitutionDetailPage />
          </ProtectedRoute>
        );
      case '/dashboard/academics':
        return (
          <ProtectedRoute allowUnconfiguredPreview>
            <AcademicsPage />
          </ProtectedRoute>
        );
      case '/dashboard/lms':
        return (
          <ProtectedRoute allowUnconfiguredPreview>
            <LmsPage />
          </ProtectedRoute>
        );
      case '/dashboard/exams':
        return (
          <ProtectedRoute allowUnconfiguredPreview>
            <ExamsPage />
          </ProtectedRoute>
        );
      case '/dashboard/finance':
        return (
          <ProtectedRoute allowUnconfiguredPreview>
            <FinancePage />
          </ProtectedRoute>
        );
      case '/dashboard/communication':
        return (
          <ProtectedRoute allowUnconfiguredPreview>
            <CommunicationPage />
          </ProtectedRoute>
        );
      case '/dashboard/audit':
        return (
          <ProtectedRoute
            allowUnconfiguredPreview
            allowedRoles={['super_admin', 'institution_admin', 'principal']}
          >
            <AuditLogsPage />
          </ProtectedRoute>
        );
      case '/dashboard/profile':
        return (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        );
      case '/dashboard/users':
        return (
          <ProtectedRoute
            allowedRoles={['super_admin', 'institution_admin', 'principal']}
          >
            <UsersManagementPage />
          </ProtectedRoute>
        );
      case '/dashboard/roles':
        return (
          <ProtectedRoute allowUnconfiguredPreview>
            <RolesPermissionsPage />
          </ProtectedRoute>
        );
      case '/dashboard/architecture':
        return <ArchitecturePage />;
      case '/dashboard/settings':
        return <SettingsPage />;
      default:
        return <NotFoundPage />;
    }
  };

  // Authentication pages supply their own centered AuthLayout shell.
  if (useAuthShell) {
    return <Suspense fallback={<RouteLoadingFallback />}>{renderPage()}</Suspense>;
  }

  if (useDashboardShell) {
    return (
      <DashboardLayout>
        <Suspense fallback={<RouteLoadingFallback />}>{renderPage()}</Suspense>
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <Suspense fallback={<RouteLoadingFallback />}>{renderPage()}</Suspense>
    </PublicLayout>
  );
}

/**
 * Root application component composing error boundary, language, auth, institution, and routing providers.
 */
export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <ActiveInstitutionProvider>
            <RouterProvider>
              <AppRoutes />
            </RouterProvider>
          </ActiveInstitutionProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
