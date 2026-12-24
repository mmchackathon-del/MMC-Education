// Module imports and dependencies.
import type {
  AppRole,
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
  deriveFeeAccountStatus,
  escapeFinanceCsvCell,
  roundNpr,
  validateConcessionInput,
  validateFeeStructureInput,
  validatePaymentInput,
} from './finance';

/**
 * Module constant for demo finance banner en.
 */
export const DEMO_FINANCE_BANNER_EN = 'DEMO MODE — No real financial transactions are processed.';
/**
 * Module constant for demo finance banner ne.
 */
export const DEMO_FINANCE_BANNER_NE =
  'डेमो मोड — कुनै वास्तविक आर्थिक कारोबार प्रशोधन हुँदैन।';

/**
 * Interface defining DemoFinanceWorkspaceState.
 */
export interface DemoFinanceWorkspaceState {
  feeStructures: FeeStructureRecord[];
  discounts: FeeDiscountRecord[];
  scholarships: ScholarshipRecord[];
  accounts: StudentFeeAccountRecord[];
  payments: FeePaymentRecord[];
  receipts: PaymentReceiptRecord[];
  refunds: FeeRefundRecord[];
  auditLogs: FinanceAuditLogRecord[];
  monthlyCollections: DemoMonthlyCollectionPoint[];
}

/**
 * Module constant for demo institution id.
 */
const DEMO_INSTITUTION_ID = 'demo-inst-suryaodaya';
/**
 * Module constant for demo student primary.
 */
const DEMO_STUDENT_PRIMARY = 'demo-student-aarav';
/**
 * Module constant for demo student linked child.
 */
const DEMO_STUDENT_LINKED_CHILD = 'demo-student-ananya';

/**
 * Helper function for make demo id.
 */
function makeDemoId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

/**
 * Generates an isolated, realistic NPR sample financial dataset strictly for Demo Mode previews.
 */
export function createInitialDemoFinanceState(
  institutionId?: string | null
): DemoFinanceWorkspaceState {
  const instId = institutionId || DEMO_INSTITUTION_ID;
  const nowIso = '2026-08-15T09:30:00.000Z';

  const feeStructures: FeeStructureRecord[] = [
    {
      id: 'demo-fee-tuition-g10',
      institution_id: instId,
      academic_session_id: 'demo-session-2083',
      class_id: 'demo-class-10',
      name: 'Grade 10 Monthly Tuition Fee',
      category: 'tuition',
      frequency: 'monthly',
      amount_npr: 6500,
      currency: 'NPR',
      due_date: '2026-09-05',
      description: 'Sample monthly academic tuition for Grade 10.',
      is_optional: false,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-fee-admission-new',
      institution_id: instId,
      academic_session_id: 'demo-session-2083',
      class_id: 'demo-class-6',
      name: 'Annual Admission & Registration Fee',
      category: 'admission',
      frequency: 'one_time',
      amount_npr: 15000,
      currency: 'NPR',
      due_date: '2026-05-15',
      description: 'One-time enrollment processing and ID card package.',
      is_optional: false,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-fee-exam-term1',
      institution_id: instId,
      academic_session_id: 'demo-session-2083',
      class_id: 'demo-class-10',
      name: 'First Terminal Examination Fee',
      category: 'examination',
      frequency: 'term',
      amount_npr: 2200,
      currency: 'NPR',
      due_date: '2026-08-25',
      description: 'Question paper, practical lab assessment, and marksheet issuance.',
      is_optional: false,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-fee-transport-ringroad',
      institution_id: instId,
      academic_session_id: 'demo-session-2083',
      class_id: null,
      name: 'School Bus Route B (Ring Road)',
      category: 'transportation',
      frequency: 'monthly',
      amount_npr: 3200,
      currency: 'NPR',
      due_date: '2026-09-05',
      description: 'Optional two-way school bus service.',
      is_optional: true,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-fee-hostel-boarding',
      institution_id: instId,
      academic_session_id: 'demo-session-2083',
      class_id: 'demo-class-12',
      name: 'Hostel Boarding & Dining Fee',
      category: 'hostel',
      frequency: 'monthly',
      amount_npr: 11500,
      currency: 'NPR',
      due_date: '2026-09-01',
      description: 'Residential hostel accommodation and meals.',
      is_optional: true,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-fee-lab-library',
      institution_id: instId,
      academic_session_id: 'demo-session-2083',
      class_id: null,
      name: 'Annual Library & Science Lab Fee',
      category: 'laboratory',
      frequency: 'annual',
      amount_npr: 4000,
      currency: 'NPR',
      due_date: '2026-06-15',
      description: 'Annual laboratory consumables and library membership.',
      is_optional: false,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const discounts: FeeDiscountRecord[] = [
    {
      id: 'demo-disc-sibling',
      institution_id: instId,
      name: 'Sibling Family Concession',
      value_type: 'percentage',
      value: 15,
      description: '15% tuition concession for second enrolled sibling.',
      requires_approval: true,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-disc-staff-ward',
      institution_id: instId,
      name: 'Educator & Staff Ward Discount',
      value_type: 'percentage',
      value: 25,
      description: '25% fee waiver for children of permanent staff.',
      requires_approval: true,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-disc-early-settlement',
      institution_id: instId,
      name: 'Early Annual Settlement Rebate',
      value_type: 'fixed',
      value: 2000,
      description: 'Fixed NPR 2,000 rebate when annual fees are settled upfront.',
      requires_approval: false,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const scholarships: ScholarshipRecord[] = [
    {
      id: 'demo-sch-merit',
      institution_id: instId,
      academic_session_id: 'demo-session-2083',
      name: 'SEE Academic Merit Scholarship',
      value_type: 'percentage',
      value: 50,
      eligibility_notes: 'GPA 3.80+ or Top 3 rank in previous terminal exams.',
      budget_npr: 350000,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-sch-community',
      institution_id: instId,
      academic_session_id: 'demo-session-2083',
      name: 'Community Need-Based Fellowship',
      value_type: 'percentage',
      value: 100,
      eligibility_notes: '10% municipal quota scholarship as per Nepal Education Rules.',
      budget_npr: 480000,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-sch-sports',
      institution_id: instId,
      academic_session_id: 'demo-session-2083',
      name: 'National Youth Sports Grant',
      value_type: 'fixed',
      value: 5000,
      eligibility_notes: 'Province or national level athletics medalists.',
      budget_npr: 120000,
      is_active: true,
      created_by: 'demo-accountant',
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const accounts: StudentFeeAccountRecord[] = [
    {
      id: 'demo-acc-1',
      institution_id: instId,
      student_user_id: DEMO_STUDENT_PRIMARY,
      fee_structure_id: 'demo-fee-tuition-g10',
      academic_session_id: 'demo-session-2083',
      class_id: 'demo-class-10',
      title: 'Bhadra Term Tuition & Lab Package',
      category: 'tuition',
      base_amount_npr: 19500,
      discount_id: 'demo-disc-sibling',
      discount_amount_npr: 2925,
      scholarship_id: null,
      scholarship_amount_npr: 0,
      net_amount_npr: 16575,
      paid_amount_npr: 16575,
      refunded_amount_npr: 0,
      balance_npr: 0,
      currency: 'NPR',
      due_date: '2026-08-10',
      status: 'paid',
      notes: 'Sample settled tuition installment.',
      created_by: 'demo-accountant',
      created_at: '2026-07-20T09:00:00.000Z',
      updated_at: nowIso,
      is_demo: true,
      student_name: 'Aarav Shrestha',
      class_label: 'Grade 10 - A',
    },
    {
      id: 'demo-acc-2',
      institution_id: instId,
      student_user_id: DEMO_STUDENT_PRIMARY,
      fee_structure_id: 'demo-fee-exam-term1',
      academic_session_id: 'demo-session-2083',
      class_id: 'demo-class-10',
      title: 'First Terminal Exam & Practical Fee',
      category: 'examination',
      base_amount_npr: 2200,
      discount_id: null,
      discount_amount_npr: 0,
      scholarship_id: null,
      scholarship_amount_npr: 0,
      net_amount_npr: 2200,
      paid_amount_npr: 1200,
      refunded_amount_npr: 0,
      balance_npr: 1000,
      currency: 'NPR',
      due_date: '2026-09-05',
      status: 'partial',
      notes: 'Sample partial settlement awaiting remaining NPR 1,000.',
      created_by: 'demo-accountant',
      created_at: '2026-08-01T09:00:00.000Z',
      updated_at: nowIso,
      is_demo: true,
      student_name: 'Aarav Shrestha',
      class_label: 'Grade 10 - A',
    },
    {
      id: 'demo-acc-3',
      institution_id: instId,
      student_user_id: DEMO_STUDENT_LINKED_CHILD,
      fee_structure_id: 'demo-fee-admission-new',
      academic_session_id: 'demo-session-2083',
      class_id: 'demo-class-6',
      title: 'Grade 6 Admission & Books Package',
      category: 'admission',
      base_amount_npr: 15000,
      discount_id: 'demo-disc-early-settlement',
      discount_amount_npr: 2000,
      scholarship_id: null,
      scholarship_amount_npr: 0,
      net_amount_npr: 13000,
      paid_amount_npr: 8000,
      refunded_amount_npr: 0,
      balance_npr: 5000,
      currency: 'NPR',
      due_date: '2026-09-12',
      status: 'partial',
      notes: 'Sample parent-linked child installment account.',
      created_by: 'demo-accountant',
      created_at: '2026-07-15T09:00:00.000Z',
      updated_at: nowIso,
      is_demo: true,
      student_name: 'Ananya Shrestha',
      class_label: 'Grade 6 - B',
    },
    {
      id: 'demo-acc-4',
      institution_id: instId,
      student_user_id: 'demo-student-prakriti',
      fee_structure_id: 'demo-fee-hostel-boarding',
      academic_session_id: 'demo-session-2083',
      class_id: 'demo-class-12',
      title: '+2 Science Hostel & Laboratory Fee',
      category: 'hostel',
      base_amount_npr: 18500,
      discount_id: null,
      discount_amount_npr: 0,
      scholarship_id: 'demo-sch-merit',
      scholarship_amount_npr: 5000,
      net_amount_npr: 13500,
      paid_amount_npr: 13500,
      refunded_amount_npr: 0,
      balance_npr: 0,
      currency: 'NPR',
      due_date: '2026-08-05',
      status: 'paid',
      notes: 'Settled via demo bank voucher.',
      created_by: 'demo-accountant',
      created_at: '2026-07-25T09:00:00.000Z',
      updated_at: nowIso,
      is_demo: true,
      student_name: 'Prakriti Gurung',
      class_label: 'Grade 12 - Science',
    },
    {
      id: 'demo-acc-5',
      institution_id: instId,
      student_user_id: 'demo-student-suman',
      fee_structure_id: 'demo-fee-transport-ringroad',
      academic_session_id: 'demo-session-2083',
      class_id: 'demo-class-9',
      title: 'Quarterly Bus Transportation (Route B)',
      category: 'transportation',
      base_amount_npr: 9600,
      discount_id: null,
      discount_amount_npr: 0,
      scholarship_id: null,
      scholarship_amount_npr: 0,
      net_amount_npr: 9600,
      paid_amount_npr: 6400,
      refunded_amount_npr: 1500,
      balance_npr: 4700,
      currency: 'NPR',
      due_date: '2026-07-30',
      status: 'overdue',
      notes: 'Includes sample route-change refund preview.',
      created_by: 'demo-accountant',
      created_at: '2026-07-01T09:00:00.000Z',
      updated_at: nowIso,
      is_demo: true,
      student_name: 'Suman Thapa',
      class_label: 'Grade 9 - A',
    },
    {
      id: 'demo-acc-6',
      institution_id: instId,
      student_user_id: 'demo-student-nisha',
      fee_structure_id: 'demo-fee-lab-library',
      academic_session_id: 'demo-session-2083',
      class_id: 'demo-class-11',
      title: 'Annual Science Lab & Library Fee',
      category: 'laboratory',
      base_amount_npr: 4000,
      discount_id: null,
      discount_amount_npr: 0,
      scholarship_id: null,
      scholarship_amount_npr: 0,
      net_amount_npr: 4000,
      paid_amount_npr: 0,
      refunded_amount_npr: 0,
      balance_npr: 4000,
      currency: 'NPR',
      due_date: '2026-09-20',
      status: 'pending',
      notes: 'Upcoming demo fee due next month.',
      created_by: 'demo-accountant',
      created_at: '2026-08-10T09:00:00.000Z',
      updated_at: nowIso,
      is_demo: true,
      student_name: 'Nisha Maharjan',
      class_label: 'Grade 11 - Management',
    },
  ];

  const payments: FeePaymentRecord[] = [
    {
      id: 'demo-pay-1',
      institution_id: instId,
      fee_account_id: 'demo-acc-1',
      installment_id: null,
      student_user_id: DEMO_STUDENT_PRIMARY,
      amount_npr: 16575,
      currency: 'NPR',
      method: 'bank_transfer',
      status: 'completed',
      idempotency_key: 'DEMO-KEY-2026-0001',
      transaction_reference: 'DEMO-TXN-2026-001',
      provider_txn_id: null,
      signature_verified: false,
      paid_at: '2026-08-03T10:15:00.000Z',
      recorded_by: 'demo-accountant',
      verified_by: 'demo-accountant',
      verified_at: '2026-08-03T11:00:00.000Z',
      rejection_reason: null,
      notes: 'Sample verified bank voucher deposit.',
      created_at: '2026-08-03T10:15:00.000Z',
      updated_at: '2026-08-03T11:00:00.000Z',
      is_demo: true,
      student_name: 'Aarav Shrestha',
      fee_title: 'Bhadra Term Tuition & Lab Package',
    },
    {
      id: 'demo-pay-2',
      institution_id: instId,
      fee_account_id: 'demo-acc-4',
      installment_id: null,
      student_user_id: 'demo-student-prakriti',
      amount_npr: 13500,
      currency: 'NPR',
      method: 'cash',
      status: 'completed',
      idempotency_key: 'DEMO-KEY-2026-0002',
      transaction_reference: 'DEMO-CSH-2026-002',
      provider_txn_id: null,
      signature_verified: false,
      paid_at: '2026-08-04T14:20:00.000Z',
      recorded_by: 'demo-accountant',
      verified_by: 'demo-accountant',
      verified_at: '2026-08-04T14:25:00.000Z',
      rejection_reason: null,
      notes: 'Sample school counter cash collection.',
      created_at: '2026-08-04T14:20:00.000Z',
      updated_at: '2026-08-04T14:25:00.000Z',
      is_demo: true,
      student_name: 'Prakriti Gurung',
      fee_title: '+2 Science Hostel & Laboratory Fee',
    },
    {
      id: 'demo-pay-3',
      institution_id: instId,
      fee_account_id: 'demo-acc-3',
      installment_id: null,
      student_user_id: DEMO_STUDENT_LINKED_CHILD,
      amount_npr: 8000,
      currency: 'NPR',
      method: 'cheque',
      status: 'completed',
      idempotency_key: 'DEMO-KEY-2026-0003',
      transaction_reference: 'DEMO-CHQ-2026-003',
      provider_txn_id: null,
      signature_verified: false,
      paid_at: '2026-08-06T09:45:00.000Z',
      recorded_by: 'demo-accountant',
      verified_by: 'demo-accountant',
      verified_at: '2026-08-07T08:30:00.000Z',
      rejection_reason: null,
      notes: 'Sample cheque clearance preview.',
      created_at: '2026-08-06T09:45:00.000Z',
      updated_at: '2026-08-07T08:30:00.000Z',
      is_demo: true,
      student_name: 'Ananya Shrestha',
      fee_title: 'Grade 6 Admission & Books Package',
    },
    {
      id: 'demo-pay-4',
      institution_id: instId,
      fee_account_id: 'demo-acc-2',
      installment_id: null,
      student_user_id: DEMO_STUDENT_PRIMARY,
      amount_npr: 1000,
      currency: 'NPR',
      method: 'bank_transfer',
      status: 'awaiting_verification',
      idempotency_key: 'DEMO-KEY-2026-0004',
      transaction_reference: 'DEMO-TXN-2026-004',
      provider_txn_id: null,
      signature_verified: false,
      paid_at: '2026-08-14T11:30:00.000Z',
      recorded_by: 'demo-accountant',
      verified_by: null,
      verified_at: null,
      rejection_reason: null,
      notes: 'Sample pending slip ready to test Verify / Reject in Demo Mode.',
      created_at: '2026-08-14T11:30:00.000Z',
      updated_at: '2026-08-14T11:30:00.000Z',
      is_demo: true,
      student_name: 'Aarav Shrestha',
      fee_title: 'First Terminal Exam & Practical Fee',
    },
    {
      id: 'demo-pay-5',
      institution_id: instId,
      fee_account_id: 'demo-acc-5',
      installment_id: null,
      student_user_id: 'demo-student-suman',
      amount_npr: 6400,
      currency: 'NPR',
      method: 'cash',
      status: 'completed',
      idempotency_key: 'DEMO-KEY-2026-0005',
      transaction_reference: 'DEMO-CSH-2026-005',
      provider_txn_id: null,
      signature_verified: false,
      paid_at: '2026-07-28T13:10:00.000Z',
      recorded_by: 'demo-accountant',
      verified_by: 'demo-accountant',
      verified_at: '2026-07-28T13:15:00.000Z',
      rejection_reason: null,
      notes: 'Sample transportation installment.',
      created_at: '2026-07-28T13:10:00.000Z',
      updated_at: '2026-07-28T13:15:00.000Z',
      is_demo: true,
      student_name: 'Suman Thapa',
      fee_title: 'Quarterly Bus Transportation (Route B)',
    },
  ];

  const receipts: PaymentReceiptRecord[] = [
    {
      id: 'demo-rcp-1',
      institution_id: instId,
      payment_id: 'demo-pay-1',
      student_user_id: DEMO_STUDENT_PRIMARY,
      receipt_number: 'DEMO-RCP-2026-001',
      amount_npr: 16575,
      currency: 'NPR',
      issued_at: '2026-08-03T11:00:00.000Z',
      issued_by: 'demo-accountant',
      is_demo: true,
      snapshot: {
        fee_title: 'Bhadra Term Tuition & Lab Package',
        student_name: 'Aarav Shrestha',
        class_label: 'Grade 10 - A',
        category: 'tuition',
        method: 'bank_transfer',
        transaction_reference: 'DEMO-TXN-2026-001',
        verified_at: '2026-08-03T11:00:00.000Z',
      },
    },
    {
      id: 'demo-rcp-2',
      institution_id: instId,
      payment_id: 'demo-pay-2',
      student_user_id: 'demo-student-prakriti',
      receipt_number: 'DEMO-RCP-2026-002',
      amount_npr: 13500,
      currency: 'NPR',
      issued_at: '2026-08-04T14:25:00.000Z',
      issued_by: 'demo-accountant',
      is_demo: true,
      snapshot: {
        fee_title: '+2 Science Hostel & Laboratory Fee',
        student_name: 'Prakriti Gurung',
        class_label: 'Grade 12 - Science',
        category: 'hostel',
        method: 'cash',
        transaction_reference: 'DEMO-CSH-2026-002',
        verified_at: '2026-08-04T14:25:00.000Z',
      },
    },
    {
      id: 'demo-rcp-3',
      institution_id: instId,
      payment_id: 'demo-pay-3',
      student_user_id: DEMO_STUDENT_LINKED_CHILD,
      receipt_number: 'DEMO-RCP-2026-003',
      amount_npr: 8000,
      currency: 'NPR',
      issued_at: '2026-08-07T08:30:00.000Z',
      issued_by: 'demo-accountant',
      is_demo: true,
      snapshot: {
        fee_title: 'Grade 6 Admission & Books Package',
        student_name: 'Ananya Shrestha',
        class_label: 'Grade 6 - B',
        category: 'admission',
        method: 'cheque',
        transaction_reference: 'DEMO-CHQ-2026-003',
        verified_at: '2026-08-07T08:30:00.000Z',
      },
    },
  ];

  const refunds: FeeRefundRecord[] = [
    {
      id: 'demo-ref-1',
      institution_id: instId,
      payment_id: 'demo-pay-5',
      fee_account_id: 'demo-acc-5',
      student_user_id: 'demo-student-suman',
      amount_npr: 1500,
      reason: 'Sample bus route zone adjustment refund',
      status: 'processed',
      refund_reference: 'DEMO-REF-2026-001',
      requested_by: 'demo-accountant',
      processed_by: 'demo-accountant',
      processed_at: '2026-08-09T12:00:00.000Z',
      created_at: '2026-08-09T12:00:00.000Z',
      updated_at: '2026-08-09T12:00:00.000Z',
      is_demo: true,
      student_name: 'Suman Thapa',
    },
  ];

  const auditLogs: FinanceAuditLogRecord[] = [
    {
      id: 'demo-audit-1',
      institution_id: instId,
      actor_user_id: 'demo-accountant',
      entity_type: 'fee_payment (DEMO)',
      entity_id: 'demo-pay-4',
      action: 'DEMO_PAYMENT_RECORDED',
      amount_npr: 1000,
      created_at: '2026-08-14T11:30:00.000Z',
    },
    {
      id: 'demo-audit-2',
      institution_id: instId,
      actor_user_id: 'demo-accountant',
      entity_type: 'fee_refund (DEMO)',
      entity_id: 'demo-ref-1',
      action: 'DEMO_REFUND_PREVIEW',
      amount_npr: 1500,
      created_at: '2026-08-09T12:00:00.000Z',
    },
    {
      id: 'demo-audit-3',
      institution_id: instId,
      actor_user_id: 'demo-accountant',
      entity_type: 'payment_receipt (DEMO)',
      entity_id: 'demo-rcp-3',
      action: 'DEMO_RECEIPT_ISSUED',
      amount_npr: 8000,
      created_at: '2026-08-07T08:30:00.000Z',
    },
  ];

  const monthlyCollections: DemoMonthlyCollectionPoint[] = [
    { monthKey: 'baisakh', labelEn: 'Baisakh', labelNe: 'वैशाख', collectedNpr: 285000, billedNpr: 310000 },
    { monthKey: 'jestha', labelEn: 'Jestha', labelNe: 'जेठ', collectedNpr: 312000, billedNpr: 335000 },
    { monthKey: 'ashadh', labelEn: 'Ashadh', labelNe: 'असार', collectedNpr: 268500, billedNpr: 295000 },
    { monthKey: 'shrawan', labelEn: 'Shrawan', labelNe: 'साउन', collectedNpr: 340000, billedNpr: 360000 },
    { monthKey: 'bhadra', labelEn: 'Bhadra', labelNe: 'भदौ', collectedNpr: 295000, billedNpr: 325000 },
    { monthKey: 'ashwin', labelEn: 'Ashwin', labelNe: 'असोज', collectedNpr: 318000, billedNpr: 342000 },
  ];

  return {
    feeStructures,
    discounts,
    scholarships,
    accounts,
    payments,
    receipts,
    refunds,
    auditLogs,
    monthlyCollections,
  };
}

/**
 * Computes institutional KPI summary directly from isolated in-memory demo records.
 */
export function computeDemoFinanceSummary(
  state: DemoFinanceWorkspaceState
): InstitutionFinanceSummary {
  const activeAccounts = state.accounts.filter((a) => a.status !== 'cancelled');
  const total_billed_npr = roundNpr(
    activeAccounts.reduce((sum, acc) => sum + Number(acc.net_amount_npr), 0)
  );
  const total_collected_npr = roundNpr(
    activeAccounts.reduce((sum, acc) => sum + Number(acc.paid_amount_npr), 0)
  );
  const total_outstanding_npr = roundNpr(
    activeAccounts.reduce((sum, acc) => sum + Number(acc.balance_npr), 0)
  );
  const total_refunded_npr = roundNpr(
    activeAccounts.reduce((sum, acc) => sum + Number(acc.refunded_amount_npr), 0)
  );
  const pending_verifications = state.payments.filter(
    (p) => p.status === 'pending' || p.status === 'awaiting_verification'
  ).length;
  const overdue_accounts = activeAccounts.filter((a) => a.status === 'overdue').length;
  const students_with_fee_records = new Set(activeAccounts.map((a) => a.student_user_id)).size;

  const categoryMap = new Map<FeeCategory, number>();
  for (const acc of activeAccounts) {
    categoryMap.set(
      acc.category,
      roundNpr((categoryMap.get(acc.category) ?? 0) + Number(acc.net_amount_npr))
    );
  }
  const category_breakdown = Array.from(categoryMap.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  return {
    currency: 'NPR',
    total_billed_npr,
    total_collected_npr,
    total_outstanding_npr,
    total_refunded_npr,
    pending_verifications,
    overdue_accounts,
    students_with_fee_records,
    category_breakdown,
  };
}

/**
 * Applies role-appropriate demo record scoping so students and parents see only their own or linked child data.
 */
export function filterDemoFinanceByRole(
  state: DemoFinanceWorkspaceState,
  role: AppRole,
  isPreviewMode: boolean
): {
  accounts: StudentFeeAccountRecord[];
  payments: FeePaymentRecord[];
  receipts: PaymentReceiptRecord[];
  refunds: FeeRefundRecord[];
} {
  if (isPreviewMode || role === 'super_admin' || role === 'institution_admin' || role === 'accountant' || role === 'principal') {
    return {
      accounts: state.accounts,
      payments: state.payments,
      receipts: state.receipts,
      refunds: state.refunds,
    };
  }

  const allowedStudentIds =
    role === 'student'
      ? new Set([DEMO_STUDENT_PRIMARY])
      : role === 'parent'
        ? new Set([DEMO_STUDENT_PRIMARY, DEMO_STUDENT_LINKED_CHILD])
        : new Set<string>();

  return {
    accounts: state.accounts.filter((a) => allowedStudentIds.has(a.student_user_id)),
    payments: state.payments.filter((p) => allowedStudentIds.has(p.student_user_id)),
    receipts: state.receipts.filter((r) => allowedStudentIds.has(r.student_user_id)),
    refunds: state.refunds.filter((ref) => allowedStudentIds.has(ref.student_user_id)),
  };
}

/**
 * Appends a validated sample fee structure strictly into in-memory demo state.
 */
export function addDemoFeeStructure(
  state: DemoFinanceWorkspaceState,
  input: {
    institutionId: string | null;
    classId: string | null;
    name: string;
    category: FeeCategory;
    frequency: FeeBillingFrequency;
    amountNpr: number;
    dueDate: string | null;
    description: string | null;
    isOptional: boolean;
  }
): DemoFinanceWorkspaceState {
  const err = validateFeeStructureInput({
    name: input.name,
    amountNpr: input.amountNpr,
    dueDate: input.dueDate,
  });
  if (err) {
    throw new Error(err);
  }
  const now = new Date().toISOString();
  const id = makeDemoId('demo-fee');
  const nextFee: FeeStructureRecord = {
    id,
    institution_id: input.institutionId || DEMO_INSTITUTION_ID,
    academic_session_id: 'demo-session-2083',
    class_id: input.classId,
    name: input.name.trim(),
    category: input.category,
    frequency: input.frequency,
    amount_npr: roundNpr(input.amountNpr),
    currency: 'NPR',
    due_date: input.dueDate,
    description: input.description?.trim() || null,
    is_optional: input.isOptional,
    is_active: true,
    created_by: 'demo-user',
    created_at: now,
    updated_at: now,
  };
  return {
    ...state,
    feeStructures: [nextFee, ...state.feeStructures],
    auditLogs: [
      {
        id: makeDemoId('demo-audit'),
        institution_id: nextFee.institution_id,
        actor_user_id: 'demo-user',
        entity_type: 'fee_structure (DEMO)',
        entity_id: id,
        action: 'DEMO_FEE_CREATED',
        amount_npr: nextFee.amount_npr,
        created_at: now,
      },
      ...state.auditLogs,
    ],
  };
}

/**
 * Simulates assigning a demo fee structure to a sample student in the chosen class.
 */
export function assignDemoFeeToSampleClass(
  state: DemoFinanceWorkspaceState,
  params: { feeStructureId: string; classLabel: string }
): { nextState: DemoFinanceWorkspaceState; assignedCount: number } {
  const fee = state.feeStructures.find((f) => f.id === params.feeStructureId);
  if (!fee) {
    throw new Error('Sample fee structure not found.');
  }
  const now = new Date().toISOString();
  const accId = makeDemoId('demo-acc');
  const amount = roundNpr(fee.amount_npr);

  const sampleAccount: StudentFeeAccountRecord = {
    id: accId,
    institution_id: fee.institution_id,
    student_user_id: DEMO_STUDENT_PRIMARY,
    fee_structure_id: fee.id,
    academic_session_id: fee.academic_session_id,
    class_id: params.classLabel,
    title: `${fee.name} (${params.classLabel})`,
    category: fee.category,
    base_amount_npr: amount,
    discount_id: null,
    discount_amount_npr: 0,
    scholarship_id: null,
    scholarship_amount_npr: 0,
    net_amount_npr: amount,
    paid_amount_npr: 0,
    refunded_amount_npr: 0,
    balance_npr: amount,
    currency: 'NPR',
    due_date: fee.due_date ?? '2026-09-25',
    status: deriveFeeAccountStatus({
      netAmountNpr: amount,
      paidAmountNpr: 0,
      refundedAmountNpr: 0,
      dueDate: fee.due_date ?? '2026-09-25',
    }),
    notes: 'Assigned in Demo Mode preview.',
    created_by: 'demo-user',
    created_at: now,
    updated_at: now,
    is_demo: true,
    student_name: 'Aarav Shrestha (Sample)',
    class_label: params.classLabel,
  };

  return {
    assignedCount: 1,
    nextState: {
      ...state,
      accounts: [sampleAccount, ...state.accounts],
      auditLogs: [
        {
          id: makeDemoId('demo-audit'),
          institution_id: fee.institution_id,
          actor_user_id: 'demo-user',
          entity_type: 'student_fee_account (DEMO)',
          entity_id: accId,
          action: 'DEMO_FEE_ASSIGNED',
          amount_npr: amount,
          created_at: now,
        },
        ...state.auditLogs,
      ],
    },
  };
}

/**
 * Adds an in-memory sample discount rule.
 */
export function addDemoDiscount(
  state: DemoFinanceWorkspaceState,
  input: { institutionId: string | null; name: string; valueType: DiscountValueType; value: number }
): DemoFinanceWorkspaceState {
  const err = validateConcessionInput({
    name: input.name,
    valueType: input.valueType,
    value: input.value,
  });
  if (err) throw new Error(err);
  const now = new Date().toISOString();
  const nextDiscount: FeeDiscountRecord = {
    id: makeDemoId('demo-disc'),
    institution_id: input.institutionId || DEMO_INSTITUTION_ID,
    name: input.name.trim(),
    value_type: input.valueType,
    value: roundNpr(input.value),
    description: 'Sample discount created in Demo Mode.',
    requires_approval: true,
    is_active: true,
    created_by: 'demo-user',
    created_at: now,
    updated_at: now,
  };
  return {
    ...state,
    discounts: [nextDiscount, ...state.discounts],
  };
}

/**
 * Adds an in-memory sample scholarship program.
 */
export function addDemoScholarship(
  state: DemoFinanceWorkspaceState,
  input: {
    institutionId: string | null;
    name: string;
    valueType: DiscountValueType;
    value: number;
    budgetNpr: number | null;
  }
): DemoFinanceWorkspaceState {
  const err = validateConcessionInput({
    name: input.name,
    valueType: input.valueType,
    value: input.value,
  });
  if (err) throw new Error(err);
  const now = new Date().toISOString();
  const nextScholarship: ScholarshipRecord = {
    id: makeDemoId('demo-sch'),
    institution_id: input.institutionId || DEMO_INSTITUTION_ID,
    academic_session_id: 'demo-session-2083',
    name: input.name.trim(),
    value_type: input.valueType,
    value: roundNpr(input.value),
    eligibility_notes: 'Sample scholarship created in Demo Mode.',
    budget_npr: input.budgetNpr,
    is_active: true,
    created_by: 'demo-user',
    created_at: now,
    updated_at: now,
  };
  return {
    ...state,
    scholarships: [nextScholarship, ...state.scholarships],
  };
}

/**
 * Records a simulated payment preview in awaiting_verification status without processing real funds.
 */
export function recordDemoPaymentPreview(
  state: DemoFinanceWorkspaceState,
  input: {
    accountId: string;
    amountNpr: number;
    method: PaymentMethod;
    idempotencyKey: string;
    transactionReference?: string | null;
    notes?: string | null;
  }
): DemoFinanceWorkspaceState {
  const account = state.accounts.find((a) => a.id === input.accountId);
  if (!account) {
    throw new Error('Sample student fee account not found.');
  }
  const err = validatePaymentInput({
    amountNpr: input.amountNpr,
    balanceNpr: account.balance_npr,
    idempotencyKey: input.idempotencyKey,
  });
  if (err) throw new Error(err);

  if (state.payments.some((p) => p.idempotency_key === input.idempotencyKey.trim())) {
    throw new Error('Duplicate demo idempotency key.');
  }

  const now = new Date().toISOString();
  const payId = makeDemoId('demo-pay');
  const nextPayment: FeePaymentRecord = {
    id: payId,
    institution_id: account.institution_id,
    fee_account_id: account.id,
    installment_id: null,
    student_user_id: account.student_user_id,
    amount_npr: roundNpr(input.amountNpr),
    currency: 'NPR',
    method: input.method,
    status: 'awaiting_verification',
    idempotency_key: input.idempotencyKey.trim(),
    transaction_reference: input.transactionReference?.trim() || `DEMO-REF-${payId.slice(-6)}`,
    provider_txn_id: null,
    signature_verified: false,
    paid_at: now,
    recorded_by: 'demo-user',
    verified_by: null,
    verified_at: null,
    rejection_reason: null,
    notes: input.notes?.trim() || 'Simulated Demo Mode entry.',
    created_at: now,
    updated_at: now,
    is_demo: true,
    student_name: account.student_name ?? 'Demo Student',
    fee_title: account.title,
  };

  return {
    ...state,
    payments: [nextPayment, ...state.payments],
    auditLogs: [
      {
        id: makeDemoId('demo-audit'),
        institution_id: account.institution_id,
        actor_user_id: 'demo-user',
        entity_type: 'fee_payment (DEMO)',
        entity_id: payId,
        action: 'DEMO_PAYMENT_SIMULATED',
        amount_npr: nextPayment.amount_npr,
        created_at: now,
      },
      ...state.auditLogs,
    ],
  };
}

/**
 * Simulates verifying or rejecting a pending demo payment and updating sample receipts/balances.
 */
export function verifyDemoPaymentPreview(
  state: DemoFinanceWorkspaceState,
  params: { paymentId: string; approve: boolean; rejectionReason?: string }
): DemoFinanceWorkspaceState {
  const payment = state.payments.find((p) => p.id === params.paymentId);
  if (!payment) {
    throw new Error('Sample payment not found.');
  }
  if (payment.status !== 'pending' && payment.status !== 'awaiting_verification') {
    throw new Error('Only pending sample payments can be verified or rejected.');
  }
  const now = new Date().toISOString();

  if (!params.approve) {
    const updatedPayments = state.payments.map((p) =>
      p.id === payment.id
        ? {
            ...p,
            status: 'rejected' as const,
            rejection_reason: params.rejectionReason?.trim() || 'Rejected in Demo Mode preview',
            verified_by: 'demo-accountant',
            verified_at: now,
            updated_at: now,
          }
        : p
    );
    return {
      ...state,
      payments: updatedPayments,
      auditLogs: [
        {
          id: makeDemoId('demo-audit'),
          institution_id: payment.institution_id,
          actor_user_id: 'demo-accountant',
          entity_type: 'fee_payment (DEMO)',
          entity_id: payment.id,
          action: 'DEMO_PAYMENT_REJECTED',
          amount_npr: payment.amount_npr,
          created_at: now,
        },
        ...state.auditLogs,
      ],
    };
  }

  const account = state.accounts.find((a) => a.id === payment.fee_account_id);
  if (!account) {
    throw new Error('Linked sample fee account not found.');
  }
  if (roundNpr(payment.amount_npr) > roundNpr(account.balance_npr) + 0.01) {
    throw new Error('Payment amount exceeds remaining sample balance.');
  }

  const updatedAccounts = state.accounts.map((acc) => {
    if (acc.id !== account.id) return acc;
    const paid = roundNpr(acc.paid_amount_npr + payment.amount_npr);
    const balance = Math.max(0, roundNpr(acc.net_amount_npr - paid + acc.refunded_amount_npr));
    return {
      ...acc,
      paid_amount_npr: paid,
      balance_npr: balance,
      status: deriveFeeAccountStatus({
        netAmountNpr: acc.net_amount_npr,
        paidAmountNpr: paid,
        refundedAmountNpr: acc.refunded_amount_npr,
        dueDate: acc.due_date,
      }),
      updated_at: now,
    };
  });

  const updatedPayments = state.payments.map((p) =>
    p.id === payment.id
      ? {
          ...p,
          status: 'completed' as const,
          verified_by: 'demo-accountant',
          verified_at: now,
          updated_at: now,
        }
      : p
  );

  const receiptSeq = String(state.receipts.length + 1).padStart(3, '0');
  const demoReceipt: PaymentReceiptRecord = {
    id: makeDemoId('demo-rcp'),
    institution_id: payment.institution_id,
    payment_id: payment.id,
    student_user_id: payment.student_user_id,
    receipt_number: `DEMO-RCP-2026-${receiptSeq}`,
    amount_npr: payment.amount_npr,
    currency: 'NPR',
    issued_at: now,
    issued_by: 'demo-accountant',
    is_demo: true,
    snapshot: {
      fee_title: account.title,
      student_name: account.student_name ?? payment.student_name,
      class_label: account.class_label,
      category: account.category,
      method: payment.method,
      transaction_reference: payment.transaction_reference,
      verified_at: now,
    },
  };

  return {
    ...state,
    accounts: updatedAccounts,
    payments: updatedPayments,
    receipts: [demoReceipt, ...state.receipts],
    auditLogs: [
      {
        id: makeDemoId('demo-audit'),
        institution_id: payment.institution_id,
        actor_user_id: 'demo-accountant',
        entity_type: 'fee_payment (DEMO)',
        entity_id: payment.id,
        action: 'DEMO_PAYMENT_VERIFIED',
        amount_npr: payment.amount_npr,
        created_at: now,
      },
      ...state.auditLogs,
    ],
  };
}

/**
 * Simulates a sample refund preview in-memory without touching any live ledger.
 */
export function processDemoRefundPreview(
  state: DemoFinanceWorkspaceState,
  params: { paymentId: string; amountNpr: number; reason: string }
): DemoFinanceWorkspaceState {
  const payment = state.payments.find((p) => p.id === params.paymentId);
  if (!payment || payment.status !== 'completed') {
    throw new Error('Only completed sample payments can be previewed for refund.');
  }
  const alreadyRefunded = state.refunds
    .filter((r) => r.payment_id === payment.id && r.status === 'processed')
    .reduce((sum, r) => sum + Number(r.amount_npr), 0);

  if (
    !Number.isFinite(params.amountNpr) ||
    params.amountNpr <= 0 ||
    roundNpr(alreadyRefunded + params.amountNpr) > roundNpr(payment.amount_npr)
  ) {
    throw new Error('Refund amount exceeds refundable sample balance.');
  }
  if (!params.reason || params.reason.trim().length < 3) {
    throw new Error('Refund reason must be at least 3 characters.');
  }

  const now = new Date().toISOString();
  const refundAmt = roundNpr(params.amountNpr);
  const refundId = makeDemoId('demo-ref');
  const nextRefund: FeeRefundRecord = {
    id: refundId,
    institution_id: payment.institution_id,
    payment_id: payment.id,
    fee_account_id: payment.fee_account_id,
    student_user_id: payment.student_user_id,
    amount_npr: refundAmt,
    reason: params.reason.trim(),
    status: 'processed',
    refund_reference: `DEMO-REF-${refundId.slice(-6)}`,
    requested_by: 'demo-accountant',
    processed_by: 'demo-accountant',
    processed_at: now,
    created_at: now,
    updated_at: now,
    is_demo: true,
    student_name: payment.student_name,
  };

  const fullyRefunded = roundNpr(alreadyRefunded + refundAmt) >= roundNpr(payment.amount_npr);
  const updatedPayments = state.payments.map((p) =>
    p.id === payment.id && fullyRefunded ? { ...p, status: 'refunded' as const, updated_at: now } : p
  );
  const updatedAccounts = state.accounts.map((acc) => {
    if (acc.id !== payment.fee_account_id) return acc;
    const refunded = roundNpr(acc.refunded_amount_npr + refundAmt);
    const balance = Math.max(0, roundNpr(acc.net_amount_npr - acc.paid_amount_npr + refunded));
    return {
      ...acc,
      refunded_amount_npr: refunded,
      balance_npr: balance,
      status: deriveFeeAccountStatus({
        netAmountNpr: acc.net_amount_npr,
        paidAmountNpr: acc.paid_amount_npr,
        refundedAmountNpr: refunded,
        dueDate: acc.due_date,
      }),
      updated_at: now,
    };
  });

  return {
    ...state,
    accounts: updatedAccounts,
    payments: updatedPayments,
    refunds: [nextRefund, ...state.refunds],
    auditLogs: [
      {
        id: makeDemoId('demo-audit'),
        institution_id: payment.institution_id,
        actor_user_id: 'demo-accountant',
        entity_type: 'fee_refund (DEMO)',
        entity_id: refundId,
        action: 'DEMO_REFUND_PREVIEW',
        amount_npr: refundAmt,
        created_at: now,
      },
      ...state.auditLogs,
    ],
  };
}

/**
 * Generates a spreadsheet-safe sample CSV report clearly watermarked with the Demo Mode notice.
 */
export function buildDemoCsvReport(
  kind: DemoReportKind,
  accounts: StudentFeeAccountRecord[],
  payments: FeePaymentRecord[],
  monthlyCollections: DemoMonthlyCollectionPoint[],
  demoNoticeText = DEMO_FINANCE_BANNER_EN
): string {
  const bannerRow = [escapeFinanceCsvCell(demoNoticeText)].join(',');

  if (kind === 'payments') {
    const header = [
      'Student',
      'Fee Title',
      'Date',
      'Method',
      'Reference',
      'Amount NPR',
      'Status',
      'Mode',
    ];
    const rows = payments.map((p) => [
      escapeFinanceCsvCell(p.student_name ?? p.student_user_id),
      escapeFinanceCsvCell(p.fee_title ?? p.fee_account_id),
      escapeFinanceCsvCell(p.paid_at.slice(0, 10)),
      escapeFinanceCsvCell(p.method),
      escapeFinanceCsvCell(p.transaction_reference ?? p.idempotency_key),
      escapeFinanceCsvCell(p.amount_npr),
      escapeFinanceCsvCell(p.status),
      escapeFinanceCsvCell('DEMO'),
    ]);
    return [bannerRow, header.map(escapeFinanceCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  if (kind === 'monthly_summary') {
    const header = ['Month', 'Billed NPR', 'Collected NPR', 'Collection Rate %', 'Mode'];
    const rows = monthlyCollections.map((m) => {
      const rate = m.billedNpr > 0 ? Math.round((m.collectedNpr / m.billedNpr) * 100) : 0;
      return [
        escapeFinanceCsvCell(m.labelEn),
        escapeFinanceCsvCell(m.billedNpr),
        escapeFinanceCsvCell(m.collectedNpr),
        escapeFinanceCsvCell(rate),
        escapeFinanceCsvCell('DEMO'),
      ];
    });
    return [bannerRow, header.map(escapeFinanceCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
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
    'Mode',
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
    escapeFinanceCsvCell('DEMO'),
  ]);
  return [bannerRow, header.map(escapeFinanceCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
}
