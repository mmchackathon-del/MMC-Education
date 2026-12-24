/**
 * TypeScript type definitions for search.
 */
import type { AppRoutePath } from './navigation';

/**
 * Searchable entity domains across the platform.
 */
export type SearchCategory =
  | 'students'
  | 'teachers'
  | 'classes'
  | 'subjects'
  | 'courses'
  | 'assignments'
  | 'examinations'
  | 'notices';

/**
 * Normalized search item returned by both live Supabase queries and preview search datasets.
 */
export interface GlobalSearchResult {
  id: string;
  category: SearchCategory;
  title: string;
  subtitle: string;
  route: AppRoutePath;
  badge?: string;
}

/**
 * Structured result payload returned by the centralized search service.
 */
export interface GlobalSearchResponse {
  results: GlobalSearchResult[];
  allowedCategories: SearchCategory[];
  source: 'supabase' | 'preview';
}
