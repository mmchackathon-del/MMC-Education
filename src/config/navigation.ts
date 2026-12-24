// Module imports and dependencies.
import type { NavItemConfig } from '../types';

/**
 * Public header navigation items kept concise for single-line desktop rendering.
 */
export const PUBLIC_NAV_ITEMS: NavItemConfig[] = [
  { path: '/', labelKey: 'overview' },
  { path: '/', labelKey: 'services', sectionHash: 'services' },
  { path: '/', labelKey: 'institutions', sectionHash: 'institutions' },
  { path: '/', labelKey: 'learning', sectionHash: 'learning' },
  { path: '/', labelKey: 'contact', sectionHash: 'contact' },
];

/**
 * Sidebar navigation entries for the dashboard workspace shell.
 */
export const DASHBOARD_NAV_ITEMS: NavItemConfig[] = [
  { path: '/dashboard', labelKey: 'overview' },
  { path: '/dashboard/institutions', labelKey: 'institutions' },
  { path: '/dashboard/academics', labelKey: 'academics' },
  { path: '/dashboard/lms', labelKey: 'lms' },
  { path: '/dashboard/exams', labelKey: 'exams' },
  { path: '/dashboard/finance', labelKey: 'finance' },
  { path: '/dashboard/communication', labelKey: 'communication' },
  { path: '/dashboard/audit', labelKey: 'audit' },
  { path: '/dashboard/profile', labelKey: 'profile' },
  { path: '/dashboard/users', labelKey: 'users' },
  { path: '/dashboard/roles', labelKey: 'roles' },
  { path: '/dashboard/architecture', labelKey: 'architecture' },
  { path: '/dashboard/settings', labelKey: 'settings' },
];

/**
 * Static local image paths returned from our generated project photography assets.
 */
export const MEDIA_ASSETS = {
  heroCampus: '/src/assets/images/hero_nepal_campus_1798013654879.jpg',
  classroomLearning: '/src/assets/images/nepal_classroom_learning_1798013653212.jpg',
  libraryStudy: '/src/assets/images/nepal_library_study_1798013656266.jpg',
  educatorsPlanning: '/src/assets/images/nepal_educators_planning_1798013654917.jpg',
} as const;
