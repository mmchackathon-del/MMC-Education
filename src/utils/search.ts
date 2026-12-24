// Module imports and dependencies.
import type { AppRole } from '../types/auth';
import type { GlobalSearchResult, SearchCategory } from '../types/search';

/**
 * Module constant for all search categories.
 */
export const ALL_SEARCH_CATEGORIES: readonly SearchCategory[] = [
  'students',
  'teachers',
  'classes',
  'subjects',
  'courses',
  'assignments',
  'examinations',
  'notices',
];

/**
 * Module constant for role search categories.
 */
const ROLE_SEARCH_CATEGORIES: Record<AppRole, readonly SearchCategory[]> = {
  super_admin: ALL_SEARCH_CATEGORIES,
  institution_admin: ALL_SEARCH_CATEGORIES,
  principal: ALL_SEARCH_CATEGORIES,
  academic_staff: ALL_SEARCH_CATEGORIES,
  teacher: ALL_SEARCH_CATEGORIES,
  accountant: ['students', 'classes', 'examinations', 'notices'],
  student: ['classes', 'subjects', 'courses', 'assignments', 'examinations', 'notices'],
  parent: ['classes', 'subjects', 'courses', 'assignments', 'examinations', 'notices'],
};

/**
 * Returns strictly authorized search categories for the given RBAC role.
 * Students and parents cannot query student or teacher directory records.
 */
export function getAllowedSearchCategories(role: AppRole): SearchCategory[] {
  return [...(ROLE_SEARCH_CATEGORIES[role] ?? ['notices'])];
}

/**
 * Strips SQL LIKE wildcards and normalizes whitespace before issuing `.ilike()` queries.
 */
export function sanitizeSearchQuery(rawQuery: string): string {
  return rawQuery
    .replace(/[%_\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

/**
 * Representative sample dataset used strictly when Supabase is unconfigured in preview mode.
 */
export const PREVIEW_SEARCH_DATASET: readonly GlobalSearchResult[] = [
  {
    id: 'preview-stu-1',
    category: 'students',
    title: 'Aarav Shrestha',
    subtitle: 'Grade 10 · Section A · Roll 01 (Preview)',
    route: '/dashboard/users',
    badge: 'Student',
  },
  {
    id: 'preview-stu-2',
    category: 'students',
    title: 'Prakriti Adhikari',
    subtitle: 'Grade 10 · Section A · Roll 04 (Preview)',
    route: '/dashboard/users',
    badge: 'Student',
  },
  {
    id: 'preview-tch-1',
    category: 'teachers',
    title: 'Ramesh Prasad Koirala',
    subtitle: 'Mathematics & Science Faculty (Preview)',
    route: '/dashboard/users',
    badge: 'Teacher',
  },
  {
    id: 'preview-cls-1',
    category: 'classes',
    title: 'Grade 10 — Secondary Level',
    subtitle: 'Sections A, B · Capacity 80 (Preview)',
    route: '/dashboard/academics',
    badge: 'Class',
  },
  {
    id: 'preview-sub-1',
    category: 'subjects',
    title: 'COMP-101 · Compulsory Mathematics',
    subtitle: '4 Credit Hours · Compulsory (Preview)',
    route: '/dashboard/academics',
    badge: 'Subject',
  },
  {
    id: 'preview-crs-1',
    category: 'courses',
    title: 'SEE Mathematics Core Foundations',
    subtitle: 'LMS Course · Grade 10 · Published (Preview)',
    route: '/dashboard/lms',
    badge: 'Course',
  },
  {
    id: 'preview-asg-1',
    category: 'assignments',
    title: 'Trigonometric Identities Problem Set',
    subtitle: 'Due Friday · SEE Mathematics (Preview)',
    route: '/dashboard/lms',
    badge: 'Assignment',
  },
  {
    id: 'preview-exm-1',
    category: 'examinations',
    title: 'First Terminal Examination 2083 BS',
    subtitle: 'Grades 6–10 · GPA Scale 4.0 (Preview)',
    route: '/dashboard/exams',
    badge: 'Exam',
  },
  {
    id: 'preview-ntc-1',
    category: 'notices',
    title: 'First Term Examination Schedule & Guidelines',
    subtitle: 'Institution Notice · Priority: High (Preview)',
    route: '/dashboard/communication',
    badge: 'Notice',
  },
];

/**
 * Filters sample preview records strictly by role permissions, optional category filter, and query substring.
 */
export function filterPreviewSearchResults(params: {
  query: string;
  category: SearchCategory | 'all';
  role: AppRole;
}): GlobalSearchResult[] {
  const allowed = new Set(getAllowedSearchCategories(params.role));
  const clean = sanitizeSearchQuery(params.query).toLowerCase();

  return PREVIEW_SEARCH_DATASET.filter((item) => {
    if (!allowed.has(item.category)) {
      return false;
    }
    if (params.category !== 'all' && item.category !== params.category) {
      return false;
    }
    if (!clean) {
      return true;
    }
    return (
      item.title.toLowerCase().includes(clean) ||
      item.subtitle.toLowerCase().includes(clean) ||
      item.category.toLowerCase().includes(clean)
    );
  });
}
