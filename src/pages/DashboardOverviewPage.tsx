// Module imports and dependencies.
import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AlertBanner, AppLink, Button, SectionHeading, SurfaceCard } from '../components';
import { APP_ENV } from '../config/env';
import { ALL_ROLES } from '../config/roles';
import {
  AcademicStaffDashboard,
  AccountantDashboard,
  InstitutionAdminDashboard,
  ParentDashboard,
  PrincipalDashboard,
  StudentDashboard,
  SuperAdminDashboard,
  TeacherDashboard,
} from '../features/dashboards';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getAuthTranslations } from '../locales/auth';
import { getWorkspaceTranslations } from '../locales/workspace';
import type { AppRole } from '../types';
import { resolveProfileErrorFeedback } from '../utils/authIdentity';
import { getRoleLabel } from '../utils/rbac';

/**
 * Renders the appropriate role dashboard component for the verified or previewed role.
 */
function renderRoleDashboard(role: AppRole) {
  switch (role) {
    case 'super_admin':
      return <SuperAdminDashboard />;
    case 'institution_admin':
      return <InstitutionAdminDashboard />;
    case 'principal':
      return <PrincipalDashboard />;
    case 'teacher':
      return <TeacherDashboard />;
    case 'student':
      return <StudentDashboard />;
    case 'parent':
      return <ParentDashboard />;
    case 'accountant':
      return <AccountantDashboard />;
    case 'academic_staff':
      return <AcademicStaffDashboard />;
    default:
      return <StudentDashboard />;
  }
}

/**
 * Role-aware workspace dashboard rendering real statistics for verified authenticated roles,
 * profile recovery for signed-in users without a DB profile yet, or honest preview only when unconfigured.
 */
export function DashboardOverviewPage() {
  // Shared hooks for language, auth.
  const { language } = useLanguage();
  const {
    status,
    profileStatus,
    profileSyncReason,
    profileError,
    profile,
    identity,
    refreshProfile,
    signOut,
  } = useAuth();
  const authT = getAuthTranslations(language);
  const workspaceT = getWorkspaceTranslations(language);
  // Component state for preview role (used strictly in non-production unconfigured mode).
  const [previewRole, setPreviewRole] = useState<AppRole>('super_admin');
  const [syncing, setSyncing] = useState(false);

  const isUnconfiguredPreview = APP_ENV.allowDemoMode && status === 'unconfigured';
  const isAuthenticated = status === 'authenticated';

  if (isAuthenticated && (profileStatus === 'loading' || (!profile && profileStatus === 'idle'))) {
    return (
      <SurfaceCard className="p-8 space-y-3" muted>
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">
          {authT.guards.loadingProfile}
        </p>
      </SurfaceCard>
    );
  }

  // Never fall back to a demo super_admin identity when the user is signed in.
  if (isAuthenticated && !profile) {
    const diag = resolveProfileErrorFeedback(
      profileError ?? {
        kind:
          profileStatus === 'missing'
            ? profileSyncReason === 'missing_rpc'
              ? 'missing_rpc'
              : 'profile_not_found'
            : profileSyncReason === 'permission_denied'
              ? 'permission_denied'
              : 'unknown',
      },
      authT
    );
    return (
      <div className="space-y-6">
        <SectionHeading
          as="h1"
          title={identity?.fullName || identity?.email || authT.profile.title}
          subtitle={identity?.email || authT.profile.subtitle}
        />
        <SurfaceCard className="max-w-2xl space-y-5">
          <AlertBanner tone={diag.tone} title={diag.title}>
            <div className="space-y-2">
              <p>{diag.body}</p>
              {diag.hint ? <p className="text-xs opacity-90">{diag.hint}</p> : null}
              {diag.refCode ? <p className="font-mono text-xs opacity-80">{diag.refCode}</p> : null}
            </div>
          </AlertBanner>
          <div className="flex flex-wrap gap-3">
            {!diag.requiresReauth ? (
              <Button
                type="button"
                disabled={syncing}
                onClick={async () => {
                  setSyncing(true);
                  try {
                    await refreshProfile();
                  } finally {
                    setSyncing(false);
                  }
                }}
              >
                <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {profileStatus === 'missing'
                  ? authT.guards.syncProfileButton
                  : authT.guards.retryButton}
              </Button>
            ) : null}
            <AppLink
              to="/dashboard/profile"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-4 py-2 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
            >
              {authT.guards.goToProfile}
            </AppLink>
            <Button
              type="button"
              variant={diag.requiresReauth ? 'primary' : 'outline'}
              onClick={() => void signOut()}
            >
              {authT.guards.signOutButton}
            </Button>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  const activeRole: AppRole =
    isAuthenticated && profile ? profile.primary_role : isUnconfiguredPreview ? previewRole : 'student';
  const roleHeader =
    workspaceT.dashboards.roles[activeRole] ?? workspaceT.dashboards.roles.student;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading
          as="h1"
          title={roleHeader.title}
          subtitle={roleHeader.subtitle}
        />

        {isUnconfiguredPreview ? (
          <div className="flex flex-col gap-1 shrink-0">
            <label
              htmlFor="dashboard-role-preview"
              className="text-xs font-medium text-[var(--color-text-secondary)]"
            >
              {workspaceT.dashboards.perspectiveLabel}
            </label>
            <select
              id="dashboard-role-preview"
              value={previewRole}
              onChange={(e) => setPreviewRole(e.target.value as AppRole)}
              className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 text-sm font-medium text-[var(--color-text)] hover:border-[var(--color-primary)] focus-visible:border-[var(--color-primary)] transition-colors cursor-pointer"
            >
              {ALL_ROLES.map((roleKey) => (
                <option key={roleKey} value={roleKey}>
                  {getRoleLabel(roleKey, language)}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {isUnconfiguredPreview ? (
        <AlertBanner tone="warning" title={workspaceT.dashboards.previewBannerTitle}>
          <p>{workspaceT.dashboards.previewBannerBody}</p>
        </AlertBanner>
      ) : null}

      {renderRoleDashboard(activeRole)}
    </div>
  );
}

// Default export for direct or lazy route imports.
export default DashboardOverviewPage;
