// Module imports and dependencies.
import type { ExamAuditLogRecord } from '../types/exams';
import type { FinanceAuditLogRecord } from '../types/finance';
import type { ActivityLogRecord } from '../types/institution';

/**
 * Type alias defining AuditDomain.
 */
export type AuditDomain = 'all' | 'security' | 'academic' | 'exam' | 'finance';

/**
 * Normalized audit entry unifying platform activity, exam marks/results, and demo/live finance logs.
 */
export interface UnifiedAuditEntry {
  id: string;
  domain: Exclude<AuditDomain, 'all'>;
  action: string;
  entityType: string;
  summary: string;
  actorId: string | null;
  createdAt: string;
  sourceTable: 'activity_logs' | 'exam_audit_logs' | 'finance_audit_logs';
}

/**
 * Helper function for classify activity domain.
 */
function classifyActivityDomain(actionType: string, entityType: string): Exclude<AuditDomain, 'all'> {
  const normalized = `${actionType} ${entityType}`.toLowerCase();
  if (
    normalized.includes('profile') ||
    normalized.includes('role') ||
    normalized.includes('membership') ||
    normalized.includes('auth') ||
    normalized.includes('institution')
  ) {
    return 'security';
  }
  if (normalized.includes('exam')) {
    return 'exam';
  }
  if (normalized.includes('fee') || normalized.includes('payment') || normalized.includes('refund')) {
    return 'finance';
  }
  return 'academic';
}

/**
 * Converts a generic activity_logs row into the unified audit feed shape.
 */
export function normalizeActivityLog(row: ActivityLogRecord): UnifiedAuditEntry {
  return {
    id: `act-${row.id}`,
    domain: classifyActivityDomain(row.action_type, row.entity_type),
    action: row.action_type,
    entityType: row.entity_type,
    summary: row.summary,
    actorId: row.actor_user_id,
    createdAt: row.created_at,
    sourceTable: 'activity_logs',
  };
}

/**
 * Converts an exam_audit_logs row into the unified audit feed shape.
 */
export function normalizeExamAuditLog(row: ExamAuditLogRecord): UnifiedAuditEntry {
  return {
    id: `exm-${row.id}`,
    domain: 'exam',
    action: row.action,
    entityType: row.entity_type,
    summary: `${row.action} (${row.entity_type})`,
    actorId: row.actor_user_id,
    createdAt: row.created_at,
    sourceTable: 'exam_audit_logs',
  };
}

/**
 * Converts a finance_audit_logs row into the unified audit feed shape.
 */
export function normalizeFinanceAuditLog(row: FinanceAuditLogRecord): UnifiedAuditEntry {
  const amountPart =
    typeof row.amount_npr === 'number' ? ` · NPR ${row.amount_npr.toLocaleString('en-IN')}` : '';
  return {
    id: `fin-${row.id}`,
    domain: 'finance',
    action: row.action,
    entityType: row.entity_type,
    summary: `${row.action} (${row.entity_type}${amountPart})`,
    actorId: row.actor_user_id,
    createdAt: row.created_at,
    sourceTable: 'finance_audit_logs',
  };
}

/**
 * Filters by domain + search query and sorts newest-first.
 */
export function filterAndSortAuditEntries(params: {
  entries: readonly UnifiedAuditEntry[];
  domain: AuditDomain;
  query: string;
}): UnifiedAuditEntry[] {
  const clean = params.query.trim().toLowerCase();
  return [...params.entries]
    .filter((entry) => {
      if (params.domain !== 'all' && entry.domain !== params.domain) {
        return false;
      }
      if (!clean) {
        return true;
      }
      return (
        entry.action.toLowerCase().includes(clean) ||
        entry.entityType.toLowerCase().includes(clean) ||
        entry.summary.toLowerCase().includes(clean)
      );
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}

/**
 * Honest sample audit trail entries used only when Supabase is unconfigured in preview mode.
 */
export function getSamplePreviewAuditEntries(): UnifiedAuditEntry[] {
  return [
    {
      id: 'preview-audit-1',
      domain: 'security',
      action: 'profile.role_updated',
      entityType: 'profile',
      summary: 'Sample Preview: Role assignment recorded via RBAC trigger (teacher)',
      actorId: null,
      createdAt: '2026-04-12T09:30:00.000Z',
      sourceTable: 'activity_logs',
    },
    {
      id: 'preview-audit-2',
      domain: 'exam',
      action: 'RESULTS_PUBLISHED',
      entityType: 'examination',
      summary: 'Sample Preview: First Terminal Examination 2083 results locked & published',
      actorId: null,
      createdAt: '2026-04-11T15:10:00.000Z',
      sourceTable: 'exam_audit_logs',
    },
    {
      id: 'preview-audit-3',
      domain: 'academic',
      action: 'academic_classes.insert',
      entityType: 'academic_classes',
      summary: 'Sample Preview: Configured Grade 10 — Secondary Level structure',
      actorId: null,
      createdAt: '2026-04-10T11:20:00.000Z',
      sourceTable: 'activity_logs',
    },
    {
      id: 'preview-audit-4',
      domain: 'finance',
      action: 'DEMO_RECEIPT_ISSUED',
      entityType: 'fee_payment',
      summary: 'Sample Preview (Demo Mode): Tuition Fee receipt RCP-DEMO-2026-001 recorded',
      actorId: null,
      createdAt: '2026-04-09T14:05:00.000Z',
      sourceTable: 'finance_audit_logs',
    },
  ];
}
