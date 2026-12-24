// Module imports and dependencies.
import { useState } from 'react';
import { AlertBanner, SectionHeading } from '../components';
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
import { getWorkspaceTranslations } from '../locales/workspace';
import type { AppRole } from '../types';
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
 * Role-aware workspace dashboard rendering real statistics for authenticated roles or honest empty structures before Supabase setup.
 */
export function DashboardOverviewPage() {
  // Shared hooks for language, auth.
  const { language } = useLanguage();
  const { status, profile } = useAuth();
  const workspaceT = getWorkspaceTranslations(language);
  // Component state for preview role.
  const [previewRole, setPreviewRole] = useState<AppRole>('super_admin');

  const isAuthenticated = status === 'authenticated' && profile !== null;
  const activeRole: AppRole = isAuthenticated ? profile.primary_role : previewRole;
  const roleHeader = workspaceT.dashboards.roles[activeRole];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading
          as="h1"
          title={roleHeader.title}
          subtitle={roleHeader.subtitle}
        />

        {!isAuthenticated ? (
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

      {!isAuthenticated ? (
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
