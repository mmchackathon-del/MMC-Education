// Module imports and dependencies.
import type {
  ActivityLogRecord,
  ExamAuditLogRecord,
  FinanceAuditLogRecord,
  InstitutionDashboardStats,
  PaginatedResult,
  PlatformDashboardStats,
} from '../types';
import {
  normalizeActivityLog,
  normalizeExamAuditLog,
  normalizeFinanceAuditLog,
  type UnifiedAuditEntry,
} from '../utils/auditLog';
import { supabase } from './supabase';

/**
 * Loads server-aggregated platform statistics for Super Administrators via RPC.
 */
export async function fetchPlatformDashboardStats(): Promise<PlatformDashboardStats | null> {
  if (!supabase) {
    return null;
  }
  const { data, error } = await supabase.rpc('get_platform_dashboard_stats');
  if (error) {
    throw new Error('Failed to load platform dashboard statistics.');
  }
  return (data as PlatformDashboardStats) ?? null;
}

/**
 * Loads server-aggregated statistics scoped to an authorized institution via RPC.
 */
export async function fetchInstitutionDashboardStats(
  institutionId: string
): Promise<InstitutionDashboardStats | null> {
  if (!supabase || !institutionId) {
    return null;
  }
  const { data, error } = await supabase.rpc('get_institution_dashboard_stats', {
    target_institution_id: institutionId,
  });
  if (error) {
    throw new Error('Failed to load institution dashboard statistics.');
  }
  return (data as InstitutionDashboardStats) ?? null;
}

/**
 * Loads paginated activity logs scoped to either the platform or a specific institution.
 */
export async function fetchActivityLogsPage(params: {
  institutionId?: string | null;
  page: number;
  pageSize: number;
}): Promise<PaginatedResult<ActivityLogRecord>> {
  if (!supabase) {
    return { items: [], totalCount: 0, page: params.page, pageSize: params.pageSize };
  }
  const from = Math.max(0, (params.page - 1) * params.pageSize);
  const to = from + params.pageSize - 1;

  let query = supabase
    .from('activity_logs')
    .select('id, institution_id, actor_user_id, action_type, entity_type, entity_id, summary, created_at', {
      count: 'exact',
    })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (params.institutionId) {
    query = query.eq('institution_id', params.institutionId);
  }

  const { data, error, count } = await query;
  if (error) {
    throw new Error('Failed to load activity records.');
  }
  return {
    items: (data ?? []) as ActivityLogRecord[],
    totalCount: count ?? 0,
    page: params.page,
    pageSize: params.pageSize,
  };
}

/**
 * Loads and unifies recent audit records across platform activity, exam grading/publication, and finance logs.
 */
export async function fetchUnifiedAuditTrail(params: {
  institutionId?: string | null;
  limitPerSource?: number;
}): Promise<UnifiedAuditEntry[]> {
  if (!supabase) {
    return [];
  }
  const limit = params.limitPerSource ?? 40;

  let activityQ = supabase
    .from('activity_logs')
    .select('id, institution_id, actor_user_id, action_type, entity_type, entity_id, summary, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  let examQ = supabase
    .from('exam_audit_logs')
    .select('id, institution_id, examination_id, actor_user_id, action, entity_type, entity_id, previous_data, next_data, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  let financeQ = supabase
    .from('finance_audit_logs')
    .select('id, institution_id, actor_user_id, entity_type, entity_id, action, amount_npr, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (params.institutionId) {
    activityQ = activityQ.eq('institution_id', params.institutionId);
    examQ = examQ.eq('institution_id', params.institutionId);
    financeQ = financeQ.eq('institution_id', params.institutionId);
  }

  const [activityRes, examRes, financeRes] = await Promise.all([
    activityQ.then((r) => (r.error ? [] : (r.data ?? []) as ActivityLogRecord[])),
    examQ.then((r) => (r.error ? [] : (r.data ?? []) as ExamAuditLogRecord[])),
    financeQ.then((r) => (r.error ? [] : (r.data ?? []) as FinanceAuditLogRecord[])),
  ]);

  return [
    ...activityRes.map(normalizeActivityLog),
    ...examRes.map(normalizeExamAuditLog),
    ...financeRes.map(normalizeFinanceAuditLog),
  ];
}

