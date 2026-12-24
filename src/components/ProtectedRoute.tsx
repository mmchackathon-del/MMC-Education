// Module imports and dependencies.
import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { APP_ENV } from '../config/env';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useRouter } from '../hooks/useRouter';
import { getAuthTranslations } from '../locales/auth';
import type { AppRole } from '../types';
import { hasAnyRole } from '../utils/rbac';
import { AlertBanner } from './AlertBanner';
import { AppLink } from './AppLink';
import { Button } from './Button';
import { SurfaceCard } from './SurfaceCard';

/**
 * Props contract for ProtectedRoute.
 */
interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: readonly AppRole[];
  allowUnconfiguredPreview?: boolean;
}

/**
 * Route guard handling auth loading, profile loading/missing/error recovery,
 * unconfigured preview boundaries, disabled accounts, and role-based access control.
 */
export function ProtectedRoute({
  children,
  allowedRoles,
  allowUnconfiguredPreview = false,
}: ProtectedRouteProps) {
  // Shared hooks for auth, language, router.
  const {
    status,
    profileStatus,
    profileSyncReason,
    profile,
    identity,
    signOut,
    refreshProfile,
  } = useAuth();
  const { language } = useLanguage();
  const { pathname, search } = useRouter();
  const authT = getAuthTranslations(language);

  if (status === 'loading' || (status === 'authenticated' && profileStatus === 'loading' && !profile)) {
    return (
      <SurfaceCard className="p-8 space-y-3" muted>
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">
          {status === 'authenticated' ? authT.guards.loadingProfile : authT.guards.loadingSession}
        </p>
      </SurfaceCard>
    );
  }

  if (status === 'unconfigured') {
    if (APP_ENV.allowDemoMode && allowUnconfiguredPreview) {
      return (
        <div className="space-y-6">
          <AlertBanner tone="warning" title={authT.guards.previewModeTitle}>
            <p>{authT.guards.previewModeBody}</p>
          </AlertBanner>
          {children}
        </div>
      );
    }
    return (
      <SurfaceCard className="max-w-xl space-y-4">
        <AlertBanner tone="warning" title={authT.auth.unconfiguredTitle}>
          <p>{authT.auth.unconfiguredBody}</p>
        </AlertBanner>
        <p className="text-xs text-[var(--color-text-muted)]">
          {authT.auth.setupStepsHint}
        </p>
        <AppLink
          to="/login"
          className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
        >
          {authT.guards.goToLogin}
        </AppLink>
      </SurfaceCard>
    );
  }

  if (status === 'disabled') {
    const isSuspended = profile?.account_status === 'suspended';
    return (
      <SurfaceCard className="max-w-xl space-y-5">
        <AlertBanner tone="error" title={authT.guards.disabledTitle}>
          <p>{isSuspended ? authT.guards.suspendedBody : authT.guards.disabledBody}</p>
        </AlertBanner>
        <Button variant="outline" onClick={() => void signOut()}>
          {authT.guards.signOutButton}
        </Button>
      </SurfaceCard>
    );
  }

  if (status === 'unauthenticated' || status === 'error') {
    const nextUrl = encodeURIComponent(`${pathname}${search}`);
    return (
      <SurfaceCard className="max-w-xl space-y-5">
        <AlertBanner tone="info" title={authT.auth.loginTitle}>
          <p>{authT.auth.loginSubtitle}</p>
        </AlertBanner>
        <AppLink
          to={`/login?next=${nextUrl}`}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
        >
          {authT.guards.goToLogin}
        </AppLink>
      </SurfaceCard>
    );
  }

  if (allowedRoles && !profile) {
    const isError = profileStatus === 'error';
    return (
      <SurfaceCard className="max-w-xl space-y-5">
        <AlertBanner
          tone={isError ? 'error' : 'warning'}
          title={isError ? authT.guards.profileErrorTitle : authT.guards.profileMissingTitle}
        >
          <div className="space-y-2">
            <p>{isError ? authT.guards.profileErrorBody : authT.guards.profileMissingBody}</p>
            {identity?.email ? (
              <p className="text-xs font-medium">
                {identity.fullName ? `${identity.fullName} (${identity.email})` : identity.email}
              </p>
            ) : null}
            {!isError && profileSyncReason === 'missing_rpc' ? (
              <p className="text-xs opacity-90">{authT.guards.profileMissingRpcHint}</p>
            ) : null}
          </div>
        </AlertBanner>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void refreshProfile()}>
            {isError ? authT.guards.retryButton : authT.guards.syncProfileButton}
          </Button>
          <AppLink
            to="/dashboard/profile"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-4 py-2 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
          >
            {authT.guards.goToProfile}
          </AppLink>
          <Button variant="outline" onClick={() => void signOut()}>
            {authT.guards.signOutButton}
          </Button>
        </div>
      </SurfaceCard>
    );
  }

  if (allowedRoles && profile && !hasAnyRole(profile.primary_role, allowedRoles)) {
    return (
      <SurfaceCard className="max-w-xl space-y-5">
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="h-6 w-6 text-[var(--color-error)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[var(--color-text)]">
              {authT.guards.unauthorizedTitle}
            </h1>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {authT.guards.unauthorizedBody}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <AppLink
            to="/dashboard/profile"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
          >
            {authT.guards.goToProfile}
          </AppLink>
          <AppLink
            to="/dashboard"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
          >
            {authT.guards.goToOverview}
          </AppLink>
        </div>
      </SurfaceCard>
    );
  }

  return <>{children}</>;
}
