/**
 * Canonical route paths supported by the application router.
 */
export type AppRoutePath =
  | '/'
  | '/services'
  | '/institutions'
  | '/learning'
  | '/login'
  | '/register'
  | '/forgot-password'
  | '/reset-password'
  | '/verify-email'
  | '/auth/callback'
  | '/dashboard'
  | '/dashboard/institutions'
  | '/dashboard/institutions/detail'
  | '/dashboard/academics'
  | '/dashboard/lms'
  | '/dashboard/exams'
  | '/dashboard/finance'
  | '/dashboard/communication'
  | '/dashboard/audit'
  | '/dashboard/profile'
  | '/dashboard/users'
  | '/dashboard/roles'
  | '/dashboard/architecture'
  | '/dashboard/settings';

/**
 * Navigation item metadata referencing translation keys rather than raw strings.
 */
export interface NavItemConfig {
  path: AppRoutePath;
  labelKey:
    | 'overview'
    | 'services'
    | 'institutions'
    | 'academics'
    | 'lms'
    | 'exams'
    | 'finance'
    | 'communication'
    | 'audit'
    | 'learning'
    | 'contact'
    | 'dashboard'
    | 'profile'
    | 'users'
    | 'roles'
    | 'architecture'
    | 'settings';
  sectionHash?: string;
}

/**
 * Dashboard role perspective values used for overview preview switching.
 */
export type DashboardRolePerspective = 'admin' | 'teacher' | 'student' | 'parent';
