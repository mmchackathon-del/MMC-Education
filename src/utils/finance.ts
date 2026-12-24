// Module imports and dependencies.
import type {
  DiscountValueType,
  FeeAccountStatus,
  FeeBreakdownResult,
  InstallmentPlanDraft,
  PaymentStatus,
} from '../types';

/**
 * Rounds currency figures cleanly to two decimal places (paisa precision).
 */
export function roundNpr(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Formats an NPR monetary value with grouped digits and consistent currency prefix.
 */
export function formatNpr(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `NPR ${safe.toLocaleString('en-NP', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Computes the monetary discount value clamped strictly to the available base amount.
 */
export function computeConcessionAmount(
  baseAmount: number,
  valueType: DiscountValueType,
  value: number
): number {
  const safeBase = Math.max(0, roundNpr(baseAmount));
  const safeValue = Math.max(0, Number.isFinite(value) ? value : 0);
  if (safeBase === 0 || safeValue === 0) {
    return 0;
  }
  const raw = valueType === 'percentage' ? (safeBase * Math.min(safeValue, 100)) / 100 : safeValue;
  return Math.min(safeBase, roundNpr(raw));
}

/**
 * Calculates net payable fee after applying optional discount and scholarship concessions.
 */
export function calculateFeeBreakdown(params: {
  baseAmountNpr: number;
  discount?: { valueType: DiscountValueType; value: number } | null;
  scholarship?: { valueType: DiscountValueType; value: number } | null;
}): FeeBreakdownResult {
  const baseAmountNpr = Math.max(0, roundNpr(params.baseAmountNpr));
  const discountAmountNpr = params.discount
    ? computeConcessionAmount(baseAmountNpr, params.discount.valueType, params.discount.value)
    : 0;
  const remainingAfterDiscount = Math.max(0, roundNpr(baseAmountNpr - discountAmountNpr));
  const scholarshipAmountNpr = params.scholarship
    ? computeConcessionAmount(
        remainingAfterDiscount,
        params.scholarship.valueType,
        params.scholarship.value
      )
    : 0;
  const netPayableNpr = Math.max(
    0,
    roundNpr(baseAmountNpr - discountAmountNpr - scholarshipAmountNpr)
  );
  return {
    baseAmountNpr,
    discountAmountNpr,
    scholarshipAmountNpr,
    netPayableNpr,
  };
}

/**
 * Splits a net NPR total into balanced installment entries whose sum matches exactly.
 */
export function generateInstallmentPlan(params: {
  totalAmountNpr: number;
  count: number;
  firstDueDate: string;
  intervalDays?: number;
}): InstallmentPlanDraft[] {
  const total = Math.max(0, roundNpr(params.totalAmountNpr));
  const count = Math.min(12, Math.max(1, Math.floor(params.count)));
  const intervalDays = Math.max(1, Math.floor(params.intervalDays ?? 30));
  if (total === 0) {
    return [];
  }

  const totalPaisa = Math.round(total * 100);
  const basePaisa = Math.floor(totalPaisa / count);
  const remainderPaisa = totalPaisa - basePaisa * count;

  const baseDate = new Date(`${params.firstDueDate}T00:00:00Z`);
  const validBaseDate = !Number.isNaN(baseDate.getTime());

  const drafts: InstallmentPlanDraft[] = [];
  for (let i = 0; i < count; i += 1) {
    const paisa = basePaisa + (i === count - 1 ? remainderPaisa : 0);
    let dueDate = params.firstDueDate;
    if (validBaseDate) {
      const next = new Date(baseDate.getTime() + i * intervalDays * 86_400_000);
      dueDate = next.toISOString().slice(0, 10);
    }
    drafts.push({
      installment_number: i + 1,
      label: `Installment ${i + 1}`,
      amount_npr: roundNpr(paisa / 100),
      due_date: dueDate,
    });
  }
  return drafts;
}

/**
 * Validates fee structure creation input before calling persistence.
 */
export function validateFeeStructureInput(input: {
  name: string;
  amountNpr: number;
  dueDate?: string | null;
}): string | null {
  if (!input.name || input.name.trim().length < 2) {
    return 'Fee structure name must be at least 2 characters.';
  }
  if (!Number.isFinite(input.amountNpr) || input.amountNpr < 0) {
    return 'Amount must be a non-negative NPR value.';
  }
  if (input.dueDate && Number.isNaN(Date.parse(input.dueDate))) {
    return 'Due date must be a valid date.';
  }
  return null;
}

/**
 * Validates manual payment submission input and remaining balance bounds.
 */
export function validatePaymentInput(input: {
  amountNpr: number;
  balanceNpr: number;
  idempotencyKey: string;
}): string | null {
  if (!Number.isFinite(input.amountNpr) || input.amountNpr <= 0) {
    return 'Payment amount must be greater than zero.';
  }
  if (roundNpr(input.amountNpr) > roundNpr(input.balanceNpr) + 0.01) {
    return 'Payment amount cannot exceed remaining balance.';
  }
  if (!input.idempotencyKey || input.idempotencyKey.trim().length < 8) {
    return 'Valid payment reference key is required to prevent duplicates.';
  }
  return null;
}

/**
 * Validates discount or scholarship concession rules.
 */
export function validateConcessionInput(input: {
  name: string;
  valueType: DiscountValueType;
  value: number;
}): string | null {
  if (!input.name || input.name.trim().length < 2) {
    return 'Name must be at least 2 characters.';
  }
  if (!Number.isFinite(input.value) || input.value <= 0) {
    return 'Value must be greater than zero.';
  }
  if (input.valueType === 'percentage' && input.value > 100) {
    return 'Percentage value cannot exceed 100%.';
  }
  return null;
}

/**
 * Builds a deterministic client-side idempotency token for deduplicating payment attempts.
 */
export function createPaymentIdempotencyKey(prefix = 'PAY'): string {
  const cleanPrefix = prefix.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6) || 'PAY';
  const rand =
    typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 18);
  return `${cleanPrefix}-${Date.now().toString(36).toUpperCase()}-${rand.toUpperCase()}`;
}

/**
 * Determines whether a payment status may legally be verified or rejected by an accountant.
 */
export function canVerifyPaymentStatus(status: PaymentStatus): boolean {
  return status === 'pending' || status === 'awaiting_verification';
}

/**
 * Derives account status from net, paid, refunded, and due date values.
 */
export function deriveFeeAccountStatus(params: {
  netAmountNpr: number;
  paidAmountNpr: number;
  refundedAmountNpr: number;
  dueDate?: string | null;
  referenceDateIso?: string;
}): FeeAccountStatus {
  const effectivePaid = Math.max(0, roundNpr(params.paidAmountNpr - params.refundedAmountNpr));
  const net = Math.max(0, roundNpr(params.netAmountNpr));
  if (net === 0 || effectivePaid >= net) {
    return 'paid';
  }
  if (effectivePaid > 0) {
    return 'partial';
  }
  const today = params.referenceDateIso ?? new Date().toISOString().slice(0, 10);
  if (params.dueDate && params.dueDate < today) {
    return 'overdue';
  }
  return 'pending';
}

/**
 * Escapes CSV cell values to guard against spreadsheet formula injection.
 */
export function escapeFinanceCsvCell(raw: string | number | null | undefined): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = formulaSafe.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Sanitizes receipt or report filenames prior to triggering print or download.
 */
export function sanitizeFinanceFilename(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.slice(0, 80) || 'siksha-nepal-finance';
}
