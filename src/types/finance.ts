/**
 * Fee category options supported across Nepalese schools, colleges, and campuses.
 */
export type FeeCategory =
  | 'admission'
  | 'tuition'
  | 'examination'
  | 'transportation'
  | 'hostel'
  | 'library'
  | 'laboratory'
  | 'sports'
  | 'other';

/**
 * Billing cadence for institution fee structures.
 */
export type FeeBillingFrequency =
  | 'one_time'
  | 'monthly'
  | 'quarterly'
  | 'term'
  | 'semester'
  | 'annual';

/**
 * Type alias defining FeeAccountStatus.
 */
export type FeeAccountStatus =
  | 'pending'
  | 'partial'
  | 'paid'
  | 'overdue'
  | 'waived'
  | 'cancelled';

/**
 * Type alias defining InstallmentStatus.
 */
export type InstallmentStatus = 'pending' | 'partial' | 'paid' | 'overdue' | 'waived';

/**
 * Type alias defining PaymentMethod.
 */
export type PaymentMethod = 'cash' | 'bank_transfer' | 'cheque' | 'other';

/**
 * Type alias defining PaymentStatus.
 */
export type PaymentStatus =
  | 'pending'
  | 'awaiting_verification'
  | 'completed'
  | 'failed'
  | 'rejected'
  | 'refunded';

/**
 * Type alias defining DiscountValueType.
 */
export type DiscountValueType = 'percentage' | 'fixed';

/**
 * Type alias defining RefundStatus.
 */
export type RefundStatus = 'requested' | 'approved' | 'processed' | 'rejected';

/**
 * Institution-scoped fee structure definition denominated in NPR.
 */
export interface FeeStructureRecord {
  id: string;
  institution_id: string;
  academic_session_id: string | null;
  class_id: string | null;
  name: string;
  category: FeeCategory;
  frequency: FeeBillingFrequency;
  amount_npr: number;
  currency: 'NPR';
  due_date: string | null;
  description: string | null;
  is_optional: boolean;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Interface defining FeeDiscountRecord.
 */
export interface FeeDiscountRecord {
  id: string;
  institution_id: string;
  name: string;
  value_type: DiscountValueType;
  value: number;
  description: string | null;
  requires_approval: boolean;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Interface defining ScholarshipRecord.
 */
export interface ScholarshipRecord {
  id: string;
  institution_id: string;
  academic_session_id: string | null;
  name: string;
  value_type: DiscountValueType;
  value: number;
  eligibility_notes: string | null;
  budget_npr: number | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Interface defining StudentScholarshipRecord.
 */
export interface StudentScholarshipRecord {
  id: string;
  institution_id: string;
  scholarship_id: string;
  student_user_id: string;
  academic_session_id: string | null;
  status: 'pending' | 'approved' | 'revoked';
  approved_by: string | null;
  approved_at: string | null;
  notes: string | null;
  created_at: string;
}

/**
 * Interface defining StudentFeeAccountRecord.
 */
export interface StudentFeeAccountRecord {
  id: string;
  institution_id: string;
  student_user_id: string;
  fee_structure_id: string | null;
  academic_session_id: string | null;
  class_id: string | null;
  title: string;
  category: FeeCategory;
  base_amount_npr: number;
  discount_id: string | null;
  discount_amount_npr: number;
  scholarship_id: string | null;
  scholarship_amount_npr: number;
  net_amount_npr: number;
  paid_amount_npr: number;
  refunded_amount_npr: number;
  balance_npr: number;
  currency: 'NPR';
  due_date: string | null;
  status: FeeAccountStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  is_demo?: boolean;
  student_name?: string;
  class_label?: string;
}

/**
 * Interface defining FeeInstallmentRecord.
 */
export interface FeeInstallmentRecord {
  id: string;
  institution_id: string;
  fee_account_id: string;
  installment_number: number;
  label: string;
  amount_npr: number;
  paid_amount_npr: number;
  due_date: string;
  status: InstallmentStatus;
  created_at: string;
  updated_at: string;
}

/**
 * Interface defining FeePaymentRecord.
 */
export interface FeePaymentRecord {
  id: string;
  institution_id: string;
  fee_account_id: string;
  installment_id: string | null;
  student_user_id: string;
  amount_npr: number;
  currency: 'NPR';
  method: PaymentMethod;
  status: PaymentStatus;
  idempotency_key: string;
  transaction_reference: string | null;
  provider_txn_id: string | null;
  signature_verified: boolean;
  paid_at: string;
  recorded_by: string | null;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  is_demo?: boolean;
  student_name?: string;
  fee_title?: string;
}

/**
 * Interface defining PaymentReceiptRecord.
 */
export interface PaymentReceiptRecord {
  id: string;
  institution_id: string;
  payment_id: string;
  student_user_id: string;
  receipt_number: string;
  amount_npr: number;
  currency: 'NPR';
  issued_at: string;
  issued_by: string | null;
  is_demo?: boolean;
  snapshot: {
    fee_title?: string;
    student_name?: string;
    class_label?: string;
    category?: FeeCategory;
    method?: PaymentMethod;
    transaction_reference?: string | null;
    verified_at?: string;
  };
}

/**
 * Interface defining FeeRefundRecord.
 */
export interface FeeRefundRecord {
  id: string;
  institution_id: string;
  payment_id: string;
  fee_account_id: string;
  student_user_id: string;
  amount_npr: number;
  reason: string;
  status: RefundStatus;
  refund_reference: string | null;
  requested_by: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
  is_demo?: boolean;
  student_name?: string;
}

/**
 * Interface defining FinanceAuditLogRecord.
 */
export interface FinanceAuditLogRecord {
  id: string;
  institution_id: string;
  actor_user_id: string | null;
  entity_type: string;
  entity_id: string | null;
  action: string;
  amount_npr: number | null;
  created_at: string;
}

/**
 * Interface defining InstitutionFinanceSummary.
 */
export interface InstitutionFinanceSummary {
  currency: 'NPR';
  total_billed_npr: number;
  total_collected_npr: number;
  total_outstanding_npr: number;
  total_refunded_npr: number;
  pending_verifications: number;
  overdue_accounts: number;
  students_with_fee_records: number;
  category_breakdown: { label: FeeCategory; value: number }[];
}

/**
 * Interface defining InstallmentPlanDraft.
 */
export interface InstallmentPlanDraft {
  installment_number: number;
  label: string;
  amount_npr: number;
  due_date: string;
}

/**
 * Interface defining FeeBreakdownResult.
 */
export interface FeeBreakdownResult {
  baseAmountNpr: number;
  discountAmountNpr: number;
  scholarshipAmountNpr: number;
  netPayableNpr: number;
}

/**
 * Interface defining DemoMonthlyCollectionPoint.
 */
export interface DemoMonthlyCollectionPoint {
  monthKey: string;
  labelEn: string;
  labelNe: string;
  collectedNpr: number;
  billedNpr: number;
}

/**
 * Type alias defining DemoReportKind.
 */
export type DemoReportKind = 'fee_accounts' | 'payments' | 'monthly_summary';
