// Module imports and dependencies.
import { APP_ENV } from '../config/env';
import type { AppRole } from '../types/auth';
import type { GlobalSearchResponse, GlobalSearchResult, SearchCategory } from '../types/search';
import {
  filterPreviewSearchResults,
  getAllowedSearchCategories,
  sanitizeSearchQuery,
} from '../utils/search';
import { supabase } from './supabase';

/**
 * Queries institution-scoped platform records strictly within the caller's authorized search categories.
 * Preview sample records are strictly limited to non-production unconfigured development builds.
 */
export async function executePlatformSearch(params: {
  query: string;
  category: SearchCategory | 'all';
  role: AppRole;
  institutionId: string | null;
}): Promise<GlobalSearchResponse> {
  const allowedCategories = getAllowedSearchCategories(params.role);

  if (!supabase) {
    if (APP_ENV.allowDemoMode) {
      return {
        results: filterPreviewSearchResults({
          query: params.query,
          category: params.category,
          role: params.role,
        }),
        allowedCategories,
        source: 'preview',
      };
    }
    return {
      results: [],
      allowedCategories,
      source: 'supabase',
    };
  }

  if (!params.institutionId) {
    return {
      results: [],
      allowedCategories,
      source: 'supabase',
    };
  }

  const client = supabase;
  const institutionId = params.institutionId;
  const clean = sanitizeSearchQuery(params.query);
  const pattern = clean ? `%${clean}%` : '%';
  const targetCategories =
    params.category === 'all'
      ? allowedCategories
      : allowedCategories.filter((c) => c === params.category);

  const tasks: Promise<GlobalSearchResult[]>[] = [];

  if (targetCategories.includes('students')) {
    tasks.push(
      Promise.resolve(
        client
          .from('institution_memberships')
          .select('user_id, profile:profiles!inner(id, full_name, email)')
          .eq('institution_id', institutionId)
          .eq('role_key', 'student')
          .eq('status', 'active')
          .ilike('profile.full_name', pattern)
          .limit(6)
      ).then(({ data }) =>
        (data ?? []).map((row) => {
          const prof = Array.isArray(row.profile) ? row.profile[0] : row.profile;
          return {
            id: `stu-${String(row.user_id)}`,
            category: 'students' as const,
            title: prof?.full_name ?? 'Student',
            subtitle: prof?.email ?? '',
            route: '/dashboard/users' as const,
            badge: 'Student',
          };
        })
      )
    );
  }

  if (targetCategories.includes('teachers')) {
    tasks.push(
      Promise.resolve(
        client
          .from('institution_memberships')
          .select('user_id, profile:profiles!inner(id, full_name, email)')
          .eq('institution_id', institutionId)
          .eq('role_key', 'teacher')
          .eq('status', 'active')
          .ilike('profile.full_name', pattern)
          .limit(6)
      ).then(({ data }) =>
        (data ?? []).map((row) => {
          const prof = Array.isArray(row.profile) ? row.profile[0] : row.profile;
          return {
            id: `tch-${String(row.user_id)}`,
            category: 'teachers' as const,
            title: prof?.full_name ?? 'Teacher',
            subtitle: prof?.email ?? '',
            route: '/dashboard/users' as const,
            badge: 'Teacher',
          };
        })
      )
    );
  }

  if (targetCategories.includes('classes')) {
    tasks.push(
      Promise.resolve(
        client
          .from('academic_classes')
          .select('id, name, education_level, code')
          .eq('institution_id', institutionId)
          .ilike('name', pattern)
          .limit(6)
      ).then(({ data }) =>
        (data ?? []).map((row) => ({
          id: `cls-${String(row.id)}`,
          category: 'classes' as const,
          title: String(row.name),
          subtitle: [row.code, row.education_level].filter(Boolean).join(' · '),
          route: '/dashboard/academics' as const,
          badge: 'Class',
        }))
      )
    );
  }

  if (targetCategories.includes('subjects')) {
    tasks.push(
      Promise.resolve(
        client
          .from('subjects')
          .select('id, name, code, subject_type')
          .eq('institution_id', institutionId)
          .ilike('name', pattern)
          .limit(6)
      ).then(({ data }) =>
        (data ?? []).map((row) => ({
          id: `sub-${String(row.id)}`,
          category: 'subjects' as const,
          title: `${String(row.code)} · ${String(row.name)}`,
          subtitle: String(row.subject_type),
          route: '/dashboard/academics' as const,
          badge: 'Subject',
        }))
      )
    );
  }

  if (targetCategories.includes('courses')) {
    tasks.push(
      Promise.resolve(
        client
          .from('lms_courses')
          .select('id, title, code, status')
          .eq('institution_id', institutionId)
          .ilike('title', pattern)
          .limit(6)
      ).then(({ data }) =>
        (data ?? []).map((row) => ({
          id: `crs-${String(row.id)}`,
          category: 'courses' as const,
          title: String(row.title),
          subtitle: [row.code, row.status].filter(Boolean).join(' · '),
          route: '/dashboard/lms' as const,
          badge: 'Course',
        }))
      )
    );
  }

  if (targetCategories.includes('assignments')) {
    tasks.push(
      Promise.resolve(
        client
          .from('lms_assignments')
          .select('id, title, due_at')
          .eq('institution_id', institutionId)
          .ilike('title', pattern)
          .limit(6)
      ).then(({ data }) =>
        (data ?? []).map((row) => ({
          id: `asg-${String(row.id)}`,
          category: 'assignments' as const,
          title: String(row.title),
          subtitle: row.due_at ? String(row.due_at).slice(0, 10) : 'Assignment',
          route: '/dashboard/lms' as const,
          badge: 'Assignment',
        }))
      )
    );
  }

  if (targetCategories.includes('examinations')) {
    tasks.push(
      Promise.resolve(
        client
          .from('examinations')
          .select('id, name, exam_type, status')
          .eq('institution_id', institutionId)
          .ilike('name', pattern)
          .limit(6)
      ).then(({ data }) =>
        (data ?? []).map((row) => ({
          id: `exm-${String(row.id)}`,
          category: 'examinations' as const,
          title: String(row.name),
          subtitle: `${String(row.exam_type)} · ${String(row.status)}`,
          route: '/dashboard/exams' as const,
          badge: 'Exam',
        }))
      )
    );
  }

  if (targetCategories.includes('notices')) {
    tasks.push(
      Promise.resolve(
        client
          .from('notices')
          .select('id, title, priority, status')
          .eq('institution_id', institutionId)
          .ilike('title', pattern)
          .limit(6)
      ).then(({ data }) =>
        (data ?? []).map((row) => ({
          id: `ntc-${String(row.id)}`,
          category: 'notices' as const,
          title: String(row.title),
          subtitle: `${String(row.priority)} · ${String(row.status)}`,
          route: '/dashboard/communication' as const,
          badge: 'Notice',
        }))
      )
    );
  }

  const chunks = await Promise.all(tasks);
  return {
    results: chunks.flat(),
    allowedCategories,
    source: 'supabase',
  };
}
