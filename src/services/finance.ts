// Module imports and dependencies.
import { APP_ENV } from '../config/env';
import type {
  DemoMonthlyCollectionPoint,
  DemoReportKind,
  DiscountValueType,
  FeeBillingFrequency,
  FeeCategory,
  FeeDiscountRecord,
  FeePaymentRecord,
  FeeRefundRecord,
  FeeStructureRecord,
  FinanceAuditLogRecord,
  InstitutionFinanceSummary,
  PaymentMethod,
  PaymentReceiptRecord,
  ScholarshipRecord,
  StudentFeeAccountRecord,
} from '../types';
import {
  escapeFinanceCsvCell,
  roundNpr,
  validateConcessionInput,
  validateFeeStructureInput,
  validatePaymentInput,
} from '../utils/finance';
import { supabase } from './supabase';

/**
 * Isolated Finance Demo Mode is strictly permitted only in unconfigured local non-production development.
 */
export function isFinanceDemoAllowed(): boolean {
  return APP_ENV.allowDemoMode;
}

/**
 * Legacy helper retained purely for backward compatibility checks; always throws on real transactions.
 */
export function assertFinanceDemoModeDisabledTransaction(): never {
  throw new Error('DEMO MODE — No real financial transactions are processed.');
}

function assertConfiguredClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

function mapFinanceError(err: { code?: string; message?: string } | null | undefined, fallback: string): Error {
  if (!err) {
    return new Error(fallback);
  }
  const code = (err.code ?? '').toUpperCase();
  const msg = (err.message ?? '').toLowerCase();
  if (code === '42501' || msg.includes('permission denied') || msg.includes('unauthorized')) {
    return new Error(
      'Permission denied by database security policy. Verify your role or apply the latest finance SQL migration.'
    );
  }
  return new Error(err.message || fallback);
}

/**
 * Fetches server-aggregated institutional finance KPI totals under RLS.
 */
export async function fetchInstitutionFinanceSummary(
  institutionId: string
): Promise<InstitutionFinanceSummary> {
  const client = assertConfiguredClient();
  const { data, error } = await client.rpc('get_institution_finance_summary', {
    target_institution_id: institutionId,
  });
  if (error || !data) {
    throw mapFinanceError(error, 'Failed to load financial summary.');
  }
  const raw = data as Partial<InstitutionFinanceSummary>;
  return {
    currency: 'NPR',
    total_billed_npr: Number(raw.total_billed_npr ?? 0),
    total_collected_npr: Number(raw.total_collected_npr ?? 0),
    total_outstanding_npr: Number(raw.total_outstanding_npr ?? 0),
    total_refunded_npr: Number(raw.total_refunded_npr ?? 0),
    pending_verifications: Number(raw.pending_verifications ?? 0),
    overdue_accounts: Number(raw.overdue_accounts ?? 0),
    students_with_fee_records: Number(raw.students_with_fee_records ?? 0),
    category_breakdown: Array.isArray(raw.category_breakdown) ? raw.category_breakdown : [],
  };
}

/**
 * Fetches institution-scoped fee structures.
 */
export async function fetchFeeStructures(institutionId: string): Promise<FeeStructureRecord[]> {
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('fee_structures')
    .select('*')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    throw mapFinanceError(error, 'Failed to load fee structures.');
  }
  return (data ?? []) as FeeStructureRecord[];
}

/**
 * Creates a new institution fee structure in Supabase.
 */
export async function createFeeStructure(input: {
  institutionId: string;
  academicSessionId?: string | null;
  classId?: string | null;
  name: string;
  category: FeeCategory;
  frequency: FeeBillingFrequency;
  amountNpr: number;
  dueDate: string | null;
  description: string | null;
  isOptional: boolean;
  createdBy: string | null;
}): Promise<FeeStructureRecord> {
  const validationErr = validateFeeStructureInput({
    name: input.name,
    amountNpr: input.amountNpr,
    dueDate: input.dueDate,
  });
  if (validationErr) {
    throw new Error(validationErr);
  }
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('fee_structures')
    .insert({
      institution_id: input.institutionId,
      academic_session_id: input.academicSessionId ?? null,
      class_id: input.classId ?? null,
      name: input.name.trim(),
      category: input.category,
      frequency: input.frequency,
      amount_npr: roundNpr(input.amountNpr),
      currency: 'NPR',
      due_date: input.dueDate,
      description: input.description?.trim() || null,
      is_optional: input.isOptional,
      created_by: input.createdBy,
    })
    .select('*')
    .single();
  if (error || !data) {
    throw mapFinanceError(error, 'Failed to save fee structure.');
  }
  return data as FeeStructureRecord;
}

/**
 * Assigns an existing fee structure to all active students enrolled in the given class via transactional RPC.
 */
export async function assignFeeStructureToClass(
  feeStructureId: string,
  classId: string
): Promise<number> {
  const client = assertConfiguredClient();
  const { data, error } = await client.rpc('assign_fee_structure_to_class', {
    p_fee_structure_id: feeStructureId,
    p_class_id: classId,
  });
  if (error) {
    throw mapFinanceError(error, 'Failed to assign fee structure to class.');
  }
  return Number(data ?? 0);
}

/**
 * Fetches student fee accounts visible to the caller under RLS, enriched with student & class labels.
 */
export async function fetchStudentFeeAccounts(
  institutionId: string
): Promise<StudentFeeAccountRecord[]> {
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('student_fee_accounts')
    .select(
      '*, student:profiles!student_fee_accounts_student_user_id_fkey(full_name, email), academic_class:academic_classes(name, section)'
    )
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) {
    throw mapFinanceError(error, 'Failed to load student fee accounts.');
  }
  return (data ?? []).map((row) => {
    const raw = row as Record<string, unknown>;
    const student = raw.student as { full_name?: string | null; email?: string | null } | null;
    const cls = raw.academic_class as { name?: string | null; section?: string | null } | null;
    return {
      ...(row as unknown as StudentFeeAccountRecord),
      student_name: student?.full_name || student?.email || undefined,
      class_label: cls?.name ? (cls.section ? `${cls.name} - ${cls.section}` : cls.name) : undefined,
      is_demo: false,
    };
  });
}

/**
 * Fetches institution fee payments visible to the caller under RLS.
 */
export async function fetchFeePayments(institutionId: string): Promise<FeePaymentRecord[]> {
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('fee_payments')
    .select(
      '*, student:profiles!fee_payments_student_user_id_fkey(full_name, email), fee_account:student_fee_accounts(title)'
    )
    .eq('institution_id', institutionId)
    .order('paid_at', { ascending: false })
    .limit(500);
  if (error) {
    throw mapFinanceError(error, 'Failed to load fee payments.');
  }
  return (data ?? []).map((row) => {
    const raw = row as Record<string, unknown>;
    const student = raw.student as { full_name?: string | null; email?: string | null } | null;
    const acc = raw.fee_account as { title?: string | null } | null;
    return {
      ...(row as unknown as FeePaymentRecord),
      student_name: student?.full_name || student?.email || undefined,
      fee_title: acc?.title || undefined,
      is_demo: false,
    };
  });
}

/**
 * Records a manual payment entry (cash/bank deposit/cheque) in awaiting_verification status.
 */
export async function recordManualFeePayment(input: {
  institutionId: string;
  account: StudentFeeAccountRecord;
  amountNpr: number;
  method: PaymentMethod;
  idempotencyKey: string;
  transactionReference?: string | null;
  notes?: string | null;
  recordedBy: string | null;
}): Promise<FeePaymentRecord> {
  const validationErr = validatePaymentInput({
    amountNpr: input.amountNpr,
    balanceNpr: Number(input.account.balance_npr),
    idempotencyKey: input.idempotencyKey,
  });
  if (validationErr) {
    throw new Error(validationErr);
  }
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('fee_payments')
    .insert({
      institution_id: input.institutionId,
      fee_account_id: input.account.id,
      student_user_id: input.account.student_user_id,
      amount_npr: roundNpr(input.amountNpr),
      currency: 'NPR',
      method: input.method,
      status: 'awaiting_verification',
      idempotency_key: input.idempotencyKey.trim(),
      transaction_reference: input.transactionReference?.trim() || null,
      notes: input.notes?.trim() || null,
      recorded_by: input.recordedBy,
    })
    .select('*')
    .single();
  if (error || !data) {
    throw mapFinanceError(error, 'Failed to record payment.');
  }
  return data as FeePaymentRecord;
}

/**
 * Approves or rejects a pending manual payment atomically via verify_manual_payment RPC.
 */
export async function verifyManualPayment(
  paymentId: string,
  approve: boolean,
  rejectionReason?: string
): Promise<FeePaymentRecord> {
  const client = assertConfiguredClient();
  const { data, error } = await client.rpc('verify_manual_payment', {
    p_payment_id: paymentId,
    p_approve: approve,
    p_rejection_reason: rejectionReason ?? null,
  });
  if (error || !data) {
    throw mapFinanceError(error, 'Failed to verify payment.');
  }
  return data as FeePaymentRecord;
}

/**
 * Processes a verified refund against a completed payment via process_fee_refund RPC.
 */
export async function processFeeRefund(input: {
  paymentId: string;
  amountNpr: number;
  reason: string;
  refundReference?: string | null;
}): Promise<FeeRefundRecord> {
  if (!Number.isFinite(input.amountNpr) || input.amountNpr <= 0) {
    throw new Error('Refund amount must be greater than zero.');
  }
  if (!input.reason || input.reason.trim().length < 3) {
    throw new Error('Refund reason must be at least 3 characters.');
  }
  const client = assertConfiguredClient();
  const { data, error } = await client.rpc('process_fee_refund', {
    p_payment_id: input.paymentId,
    p_amount_npr: roundNpr(input.amountNpr),
    p_reason: input.reason.trim(),
    p_refund_reference: input.refundReference?.trim() || null,
  });
  if (error || !data) {
    throw mapFinanceError(error, 'Failed to process refund.');
  }
  return data as FeeRefundRecord;
}

/**
 * Fetches discounts configured for the institution.
 */
export async function fetchFeeDiscounts(institutionId: string): Promise<FeeDiscountRecord[]> {
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('fee_discounts')
    .select('*')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    throw mapFinanceError(error, 'Failed to load fee discounts.');
  }
  return (data ?? []) as FeeDiscountRecord[];
}

/**
 * Creates a fee discount rule in Supabase.
 */
export async function createFeeDiscount(input: {
  institutionId: string;
  name: string;
  valueType: DiscountValueType;
  value: number;
  createdBy: string | null;
}): Promise<FeeDiscountRecord> {
  const validationErr = validateConcessionInput({
    name: input.name,
    valueType: input.valueType,
    value: input.value,
  });
  if (validationErr) {
    throw new Error(validationErr);
  }
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('fee_discounts')
    .insert({
      institution_id: input.institutionId,
      name: input.name.trim(),
      value_type: input.valueType,
      value: roundNpr(input.value),
      created_by: input.createdBy,
    })
    .select('*')
    .single();
  if (error || !data) {
    throw mapFinanceError(error, 'Failed to create discount rule.');
  }
  return data as FeeDiscountRecord;
}

/**
 * Fetches scholarship programs configured for the institution.
 */
export async function fetchScholarships(institutionId: string): Promise<ScholarshipRecord[]> {
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('scholarships')
    .select('*')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    throw mapFinanceError(error, 'Failed to load scholarships.');
  }
  return (data ?? []) as ScholarshipRecord[];
}

/**
 * Creates a scholarship program in Supabase.
 */
export async function createScholarship(input: {
  institutionId: string;
  name: string;
  valueType: DiscountValueType;
  value: number;
  budgetNpr: number | null;
  createdBy: string | null;
}): Promise<ScholarshipRecord> {
  const validationErr = validateConcessionInput({
    name: input.name,
    valueType: input.valueType,
    value: input.value,
  });
  if (validationErr) {
    throw new Error(validationErr);
  }
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('scholarships')
    .insert({
      institution_id: input.institutionId,
      name: input.name.trim(),
      value_type: input.valueType,
      value: roundNpr(input.value),
      budget_npr: input.budgetNpr !== null && Number.isFinite(input.budgetNpr) ? roundNpr(input.budgetNpr) : null,
      created_by: input.createdBy,
    })
    .select('*')
    .single();
  if (error || !data) {
    throw mapFinanceError(error, 'Failed to create scholarship program.');
  }
  return data as ScholarshipRecord;
}

/**
 * Fetches issued payment receipts visible to the caller under RLS.
 */
export async function fetchPaymentReceipts(
  institutionId: string
): Promise<PaymentReceiptRecord[]> {
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('payment_receipts')
    .select('*, student:profiles!payment_receipts_student_user_id_fkey(full_name, email)')
    .eq('institution_id', institutionId)
    .order('issued_at', { ascending: false })
    .limit(300);
  if (error) {
    throw mapFinanceError(error, 'Failed to load payment receipts.');
  }
  return (data ?? []).map((row) => {
    const raw = row as Record<string, unknown>;
    const student = raw.student as { full_name?: string | null; email?: string | null } | null;
    const base = row as unknown as PaymentReceiptRecord;
    return {
      ...base,
      is_demo: false,
      snapshot: {
        ...(base.snapshot ?? {}),
        student_name:
          base.snapshot?.student_name || student?.full_name || student?.email || undefined,
      },
    };
  });
}

/**
 * Fetches fee refunds visible to the caller under RLS.
 */
export async function fetchFeeRefunds(institutionId: string): Promise<FeeRefundRecord[]> {
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('fee_refunds')
    .select('*, student:profiles!fee_refunds_student_user_id_fkey(full_name, email)')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    throw mapFinanceError(error, 'Failed to load fee refunds.');
  }
  return (data ?? []).map((row) => {
    const raw = row as Record<string, unknown>;
    const student = raw.student as { full_name?: string | null; email?: string | null } | null;
    return {
      ...(row as unknown as FeeRefundRecord),
      student_name: student?.full_name || student?.email || undefined,
      is_demo: false,
    };
  });
}

/**
 * Fetches append-only finance audit logs under RLS.
 */
export async function fetchFinanceAuditLogs(
  institutionId: string
): Promise<FinanceAuditLogRecord[]> {
  const client = assertConfiguredClient();
  const { data, error } = await client
    .from('finance_audit_logs')
    .select('id, institution_id, actor_user_id, entity_type, entity_id, action, amount_npr, created_at')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) {
    throw mapFinanceError(error, 'Failed to load financial audit logs.');
  }
  return (data ?? []) as FinanceAuditLogRecord[];
}

/**
 * Aggregates real monthly billing vs collections from PostgreSQL records.
 */
export function computeMonthlyCollectionsFromLedger(
  accounts: StudentFeeAccountRecord[],
  payments: FeePaymentRecord[]
): DemoMonthlyCollectionPoint[] {
  const buckets = new Map<string, { billed: number; collected: number }>();

  for (const acc of accounts) {
    if (acc.status === 'cancelled') continue;
    const key = (acc.created_at || '').slice(0, 7);
    if (!key) continue;
    const entry = buckets.get(key) ?? { billed: 0, collected: 0 };
    entry.billed = roundNpr(entry.billed + Number(acc.net_amount_npr));
    buckets.set(key, entry);
  }

  for (const pay of payments) {
    if (pay.status !== 'completed') continue;
    const key = (pay.paid_at || pay.created_at || '').slice(0, 7);
    if (!key) continue;
    const entry = buckets.get(key) ?? { billed: 0, collected: 0 };
    entry.collected = roundNpr(entry.collected + Number(pay.amount_npr));
    buckets.set(key, entry);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([monthKey, vals]) => ({
      monthKey,
      labelEn: monthKey,
      labelNe: monthKey,
      billedNpr: vals.billed,
      collectedNpr: vals.collected,
    }));
}

/**
 * Generates a spreadsheet-safe CSV export for live institutional financial ledgers without DEMO watermarks.
 */
export function buildLiveFinanceCsvReport(
  kind: DemoReportKind,
  accounts: StudentFeeAccountRecord[],
  payments: FeePaymentRecord[],
  monthlyCollections: DemoMonthlyCollectionPoint[]
): string {
  if (kind === 'payments') {
    const header = [
      'Student',
      'Fee Title',
      'Date',
      'Method',
      'Reference',
      'Amount NPR',
      'Status',
    ];
    const rows = payments.map((p) => [
      escapeFinanceCsvCell(p.student_name ?? p.student_user_id),
      escapeFinanceCsvCell(p.fee_title ?? p.fee_account_id),
      escapeFinanceCsvCell(p.paid_at.slice(0, 10)),
      escapeFinanceCsvCell(p.method),
      escapeFinanceCsvCell(p.transaction_reference ?? p.idempotency_key),
      escapeFinanceCsvCell(p.amount_npr),
      escapeFinanceCsvCell(p.status),
    ]);
    return [header.map(escapeFinanceCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  if (kind === 'monthly_summary') {
    const header = ['Month', 'Billed NPR', 'Collected NPR', 'Collection Rate %'];
    const rows = monthlyCollections.map((m) => {
      const rate = m.billedNpr > 0 ? Math.round((m.collectedNpr / m.billedNpr) * 100) : 0;
      return [
        escapeFinanceCsvCell(m.labelEn),
        escapeFinanceCsvCell(m.billedNpr),
        escapeFinanceCsvCell(m.collectedNpr),
        escapeFinanceCsvCell(rate),
      ];
    });
    return [header.map(escapeFinanceCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  const header = [
    'Student',
    'Class',
    'Title',
    'Category',
    'Base NPR',
    'Discount NPR',
    'Scholarship NPR',
    'Net NPR',
    'Paid NPR',
    'Balance NPR',
    'Status',
    'Due Date',
  ];
  const rows = accounts.map((a) => [
    escapeFinanceCsvCell(a.student_name ?? a.student_user_id),
    escapeFinanceCsvCell(a.class_label ?? '—'),
    escapeFinanceCsvCell(a.title),
    escapeFinanceCsvCell(a.category),
    escapeFinanceCsvCell(a.base_amount_npr),
    escapeFinanceCsvCell(a.discount_amount_npr),
    escapeFinanceCsvCell(a.scholarship_amount_npr),
    escapeFinanceCsvCell(a.net_amount_npr),
    escapeFinanceCsvCell(a.paid_amount_npr),
    escapeFinanceCsvCell(a.balance_npr),
    escapeFinanceCsvCell(a.status),
    escapeFinanceCsvCell(a.due_date ?? ''),
  ]);
  return [header.map(escapeFinanceCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
}
