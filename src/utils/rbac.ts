// Module imports and dependencies.
import { ROLE_DEFINITIONS } from '../config/roles';
import type { AccountStatus, AppRole, PermissionKey } from '../types';

/**
 * Checks whether a given role grants a specific platform permission.
 */
export function hasPermission(role: AppRole, permission: PermissionKey): boolean {
  return ROLE_DEFINITIONS[role]?.permissions.includes(permission) ?? false;
}

/**
 * Returns true when the caller holds any of the required roles.
 */
export function hasAnyRole(role: AppRole, allowedRoles: readonly AppRole[]): boolean {
  return allowedRoles.includes(role);
}

/**
 * Prevents privilege escalation by ensuring actors only assign strictly lower roles unless super_admin.
 */
export function canAssignRole(actorRole: AppRole, targetRole: AppRole): boolean {
  if (actorRole === 'super_admin') {
    return true;
  }
  if (!hasPermission(actorRole, 'users:manage_roles')) {
    return false;
  }
  if (targetRole === 'super_admin') {
    return false;
  }
  const actorDef = ROLE_DEFINITIONS[actorRole];
  const targetDef = ROLE_DEFINITIONS[targetRole];
  if (!actorDef || !targetDef) {
    return false;
  }
  return targetDef.hierarchyLevel < actorDef.hierarchyLevel;
}

/**
 * Returns the localized display label for a role key safely.
 */
export function getRoleLabel(role: AppRole | string | null | undefined, language: 'en' | 'ne'): string {
  if (!role) {
    return language === 'ne' ? 'तोकिएको छैन' : 'Unassigned';
  }
  const def = ROLE_DEFINITIONS[role as AppRole];
  if (!def) {
    return String(role);
  }
  return language === 'ne' ? def.labelNe : def.labelEn;
}

/**
 * Returns the default safe landing path after sign-in based on the verified profile role.
 */
export function getRoleRedirectPath(role: AppRole): string {
  return ROLE_DEFINITIONS[role]?.defaultRedirect ?? '/dashboard/profile';
}

/**
 * Determines whether an account status permits access to protected workspace routes.
 */
export function isAccountAccessible(status: AccountStatus): boolean {
  return status === 'active' || status === 'pending';
}

/**
 * Sanitizes post-login redirect paths to prevent open-redirect vulnerabilities.
 */
export function sanitizeRedirectPath(rawTarget: string | null | undefined, fallback: string): string {
  if (!rawTarget) {
    return fallback;
  }
  const trimmed = rawTarget.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://')) {
    return fallback;
  }
  if (trimmed.includes('\\') || trimmed.toLowerCase().includes('javascript:')) {
    return fallback;
  }
  return trimmed;
}

/**
 * Evaluates whether an authenticated user with a given role may access a management route.
 */
export function canManageInstitutionUsers(role: AppRole): boolean {
  return hasAnyRole(role, ['super_admin', 'institution_admin', 'principal']);
}

/**
 * Evaluates whether a role can edit an assigned institution profile and settings.
 */
export function canManageInstitutionProfile(role: AppRole): boolean {
  return hasAnyRole(role, ['super_admin', 'institution_admin']);
}

/**
 * Evaluates whether a role can create and update academic sessions, departments, and classes.
 */
export function canManageAcademicStructure(role: AppRole): boolean {
  return hasAnyRole(role, ['super_admin', 'institution_admin', 'principal', 'academic_staff']);
}

/**
 * Evaluates whether a role can access institution registry and profile routes.
 */
export function canViewInstitutionsWorkspace(role: AppRole): boolean {
  return hasAnyRole(role, [
    'super_admin',
    'institution_admin',
    'principal',
    'academic_staff',
    'accountant',
    'teacher',
  ]);
}

/**
 * Evaluates whether a role can mark or edit daily and subject-wise attendance records.
 */
export function canMarkAttendance(role: AppRole): boolean {
  return hasAnyRole(role, [
    'super_admin',
    'institution_admin',
    'principal',
    'academic_staff',
    'teacher',
  ]);
}

/**
 * Evaluates whether a role can review admissions and manage student enrollments, promotions, or transfers.
 */
export function canManageAdmissions(role: AppRole): boolean {
  return hasAnyRole(role, [
    'super_admin',
    'institution_admin',
    'principal',
    'academic_staff',
  ]);
}

/**
 * Evaluates whether a role can configure timetable periods and assign weekly schedule slots.
 */
export function canManageTimetable(role: AppRole): boolean {
  return hasAnyRole(role, [
    'super_admin',
    'institution_admin',
    'principal',
    'academic_staff',
  ]);
}

/**
 * Evaluates whether a role can create, publish, and manage LMS courses, content, and grading.
 */
export function canManageLmsCourses(role: AppRole): boolean {
  return hasAnyRole(role, [
    'super_admin',
    'institution_admin',
    'principal',
    'academic_staff',
    'teacher',
  ]);
}

/**
 * Evaluates whether a role can create examinations, assign subjects, and manage exam schedules.
 */
export function canManageExams(role: AppRole): boolean {
  return hasAnyRole(role, [
    'super_admin',
    'institution_admin',
    'principal',
    'academic_staff',
  ]);
}

/**
 * Evaluates whether a role can enter or submit student examination marks.
 */
export function canEnterExamMarks(role: AppRole): boolean {
  return hasAnyRole(role, [
    'super_admin',
    'institution_admin',
    'principal',
    'academic_staff',
    'teacher',
  ]);
}

/**
 * Evaluates whether a role can approve, lock, and publish official examination results.
 */
export function canApproveExamResults(role: AppRole): boolean {
  return hasAnyRole(role, ['super_admin', 'institution_admin', 'principal']);
}

/**
 * Evaluates whether a role can configure institution-specific grading rules and boundaries.
 */
export function canManageGradingConfig(role: AppRole): boolean {
  return hasAnyRole(role, ['super_admin', 'institution_admin', 'principal']);
}

/**
 * Evaluates whether a role can create fees, record/verify payments, and manage refunds.
 */
export function canManageFinance(role: AppRole): boolean {
  return hasAnyRole(role, ['super_admin', 'institution_admin', 'accountant']);
}

/**
 * Evaluates whether a role can view institution-wide financial summaries and reports.
 */
export function canViewInstitutionFinance(role: AppRole): boolean {
  return hasAnyRole(role, ['super_admin', 'institution_admin', 'accountant', 'principal']);
}

/**
 * Evaluates whether a role can draft, schedule, and publish institutional notices.
 */
export function canPublishNotices(role: AppRole): boolean {
  return hasAnyRole(role, [
    'super_admin',
    'institution_admin',
    'principal',
    'academic_staff',
    'teacher',
  ]);
}

/**
 * Evaluates whether a role is authorized to inspect unified platform/institution audit logs.
 */
export function canViewPlatformAuditLogs(role: AppRole): boolean {
  return hasAnyRole(role, ['super_admin', 'institution_admin', 'principal']);
}

