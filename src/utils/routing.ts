// Module imports and dependencies.
import type { AppRoutePath } from '../types';

/**
 * Known route paths accepted by the application client-side router.
 */
export const KNOWN_ROUTES: readonly AppRoutePath[] = [
  '/',
  '/services',
  '/institutions',
  '/learning',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/auth/callback',
  '/dashboard',
  '/dashboard/institutions',
  '/dashboard/institutions/detail',
  '/dashboard/academics',
  '/dashboard/lms',
  '/dashboard/exams',
  '/dashboard/finance',
  '/dashboard/communication',
  '/dashboard/audit',
  '/dashboard/profile',
  '/dashboard/users',
  '/dashboard/roles',
  '/dashboard/architecture',
  '/dashboard/settings',
];

/**
 * Normalizes a pathname by removing trailing slashes and collapsing duplicate slashes.
 */
export function normalizePath(rawPath: string): string {
  const withoutQuery = rawPath.split('?')[0]?.split('#')[0] ?? '/';
  const collapsed = withoutQuery.replace(/\/{2,}/g, '/');
  if (!collapsed.startsWith('/')) {
    return '/' + collapsed;
  }
  if (collapsed.length > 1 && collapsed.endsWith('/')) {
    return collapsed.slice(0, -1);
  }
  return collapsed || '/';
}

/**
 * Checks whether a normalized pathname matches one of the known application routes.
 */
export function matchKnownRoute(rawPath: string): AppRoutePath | null {
  const normalized = normalizePath(rawPath);
  return KNOWN_ROUTES.includes(normalized as AppRoutePath)
    ? (normalized as AppRoutePath)
    : null;
}

/**
 * Determines whether a route renders inside the dashboard application shell.
 */
export function isDashboardPath(rawPath: string): boolean {
  const normalized = normalizePath(rawPath);
  return normalized === '/dashboard' || normalized.startsWith('/dashboard/');
}
