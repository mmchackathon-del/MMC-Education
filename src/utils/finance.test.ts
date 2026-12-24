/**
 * Unit tests covering finance behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFeeBreakdown,
  canVerifyPaymentStatus,
  createPaymentIdempotencyKey,
  deriveFeeAccountStatus,
  escapeFinanceCsvCell,
  formatNpr,
  generateInstallmentPlan,
  roundNpr,
  sanitizeFinanceFilename,
  validateConcessionInput,
  validateFeeStructureInput,
  validatePaymentInput,
} from './finance';

// Verify: calculates NPR fee breakdowns with discounts and scholarships accurately.
test('calculates NPR fee breakdowns with discounts and scholarships accurately', () => {
  const result = calculateFeeBreakdown({
    baseAmountNpr: 10000,
    discount: { valueType: 'percentage', value: 10 },
    scholarship: { valueType: 'fixed', value: 1500 },
  });
  assert.equal(result.discountAmountNpr, 1000);
  assert.equal(result.scholarshipAmountNpr, 1500);
  assert.equal(result.netPayableNpr, 7500);

  const clamped = calculateFeeBreakdown({
    baseAmountNpr: 2000,
    discount: { valueType: 'fixed', value: 5000 },
    scholarship: { valueType: 'percentage', value: 50 },
  });
  assert.equal(clamped.discountAmountNpr, 2000);
  assert.equal(clamped.scholarshipAmountNpr, 0);
  assert.equal(clamped.netPayableNpr, 0);
});

// Verify: generates installment plans whose sum exactly reconciles to net payable.
test('generates installment plans whose sum exactly reconciles to net payable', () => {
  const plan = generateInstallmentPlan({
    totalAmountNpr: 10000,
    count: 3,
    firstDueDate: '2026-05-01',
    intervalDays: 30,
  });
  assert.equal(plan.length, 3);
  assert.equal(plan[0]?.amount_npr, 3333.33);
  assert.equal(plan[1]?.amount_npr, 3333.33);
  assert.equal(plan[2]?.amount_npr, 3333.34);
  const sum = roundNpr(plan.reduce((acc, item) => acc + item.amount_npr, 0));
  assert.equal(sum, 10000);
  assert.equal(plan[1]?.due_date, '2026-05-31');
});

// Verify: validates fee structures, concessions, payments, and idempotency keys.
test('validates fee structures, concessions, payments, and idempotency keys', () => {
  assert.ok(validateFeeStructureInput({ name: 'A', amountNpr: 500 }));
  assert.ok(validateFeeStructureInput({ name: 'Tuition', amountNpr: -10 }));
  assert.equal(validateFeeStructureInput({ name: 'Tuition', amountNpr: 4500, dueDate: '2026-06-01' }), null);

  assert.ok(validateConcessionInput({ name: 'Merit', valueType: 'percentage', value: 120 }));
  assert.equal(validateConcessionInput({ name: 'Merit', valueType: 'percentage', value: 25 }), null);

  const key = createPaymentIdempotencyKey('RCP');
  assert.ok(key.startsWith('RCP-'));
  assert.ok(key.length >= 16);

  assert.ok(validatePaymentInput({ amountNpr: 0, balanceNpr: 1000, idempotencyKey: key }));
  assert.ok(validatePaymentInput({ amountNpr: 1200, balanceNpr: 1000, idempotencyKey: key }));
  assert.ok(validatePaymentInput({ amountNpr: 500, balanceNpr: 1000, idempotencyKey: 'short' }));
  assert.equal(validatePaymentInput({ amountNpr: 500, balanceNpr: 1000, idempotencyKey: key }), null);
});

// Verify: enforces payment status guards, account statuses, formatting, and CSV safety.
test('enforces payment status guards, account statuses, formatting, and CSV safety', () => {
  assert.equal(canVerifyPaymentStatus('pending'), true);
  assert.equal(canVerifyPaymentStatus('awaiting_verification'), true);
  assert.equal(canVerifyPaymentStatus('completed'), false);
  assert.equal(canVerifyPaymentStatus('refunded'), false);

  assert.equal(
    deriveFeeAccountStatus({
      netAmountNpr: 5000,
      paidAmountNpr: 5000,
      refundedAmountNpr: 0,
      dueDate: '2026-01-01',
      referenceDateIso: '2026-05-01',
    }),
    'paid'
  );
  assert.equal(
    deriveFeeAccountStatus({
      netAmountNpr: 5000,
      paidAmountNpr: 2000,
      refundedAmountNpr: 0,
      dueDate: '2026-01-01',
      referenceDateIso: '2026-05-01',
    }),
    'partial'
  );
  assert.equal(
    deriveFeeAccountStatus({
      netAmountNpr: 5000,
      paidAmountNpr: 0,
      refundedAmountNpr: 0,
      dueDate: '2026-01-01',
      referenceDateIso: '2026-05-01',
    }),
    'overdue'
  );

  assert.ok(formatNpr(2500.5).startsWith('NPR '));
  assert.equal(escapeFinanceCsvCell('=SUM(A1:A5)'), '"\'=SUM(A1:A5)"');
  assert.equal(sanitizeFinanceFilename('Receipt #2026/01!'), 'Receipt-2026-01');
});

import {
  addDemoFeeStructure,
  buildDemoCsvReport,
  computeDemoFinanceSummary,
  createInitialDemoFinanceState,
  DEMO_FINANCE_BANNER_EN,
  filterDemoFinanceByRole,
  processDemoRefundPreview,
  recordDemoPaymentPreview,
  verifyDemoPaymentPreview,
} from './demoFinance';

// Verify: demo finance dataset stays isolated, excludes payment gateways, and reconciles summary math.
test('demo finance dataset stays isolated, excludes payment gateways, and reconciles summary math', () => {
  const state = createInitialDemoFinanceState();
  assert.ok(state.accounts.every((a) => a.is_demo === true));
  assert.ok(state.payments.every((p) => p.is_demo === true));
  assert.ok(state.receipts.every((r) => r.is_demo === true));
  assert.ok(
    state.payments.every((p) => ['cash', 'bank_transfer', 'cheque', 'other'].includes(p.method))
  );

  const summary = computeDemoFinanceSummary(state);
  assert.equal(summary.currency, 'NPR');
  assert.ok(summary.total_billed_npr > 0);
  assert.ok(summary.total_collected_npr > 0);
  assert.ok(summary.students_with_fee_records >= 4);
  assert.equal(summary.pending_verifications, 1);
});

// Verify: demo finance supports simulated fee creation, payment recording, verification, refund, and role scoping.
test('demo finance supports simulated fee creation, payment recording, verification, refund, and role scoping', () => {
  let state = createInitialDemoFinanceState();
  const initialSummary = computeDemoFinanceSummary(state);

  state = addDemoFeeStructure(state, {
    institutionId: null,
    classId: null,
    name: 'Demo Robotics Club Fee',
    category: 'other',
    frequency: 'term',
    amountNpr: 1800,
    dueDate: '2026-09-25',
    description: 'Demo test fee',
    isOptional: true,
  });
  assert.equal(state.feeStructures[0]?.name, 'Demo Robotics Club Fee');

  const key = createPaymentIdempotencyKey('DEMO');
  state = recordDemoPaymentPreview(state, {
    accountId: 'demo-acc-6',
    amountNpr: 2500,
    method: 'cash',
    idempotencyKey: key,
    transactionReference: 'DEMO-CSH-TEST',
  });
  const pendingId = state.payments[0]?.id ?? '';
  assert.equal(state.payments[0]?.status, 'awaiting_verification');

  state = verifyDemoPaymentPreview(state, { paymentId: pendingId, approve: true });
  const afterVerifySummary = computeDemoFinanceSummary(state);
  assert.equal(afterVerifySummary.total_collected_npr, roundNpr(initialSummary.total_collected_npr + 2500));
  assert.ok(state.receipts[0]?.receipt_number.startsWith('DEMO-RCP-'));

  state = processDemoRefundPreview(state, {
    paymentId: pendingId,
    amountNpr: 500,
    reason: 'Demo adjustment test',
  });
  const afterRefundSummary = computeDemoFinanceSummary(state);
  assert.equal(afterRefundSummary.total_refunded_npr, roundNpr(initialSummary.total_refunded_npr + 500));

  const studentView = filterDemoFinanceByRole(state, 'student', false);
  const parentView = filterDemoFinanceByRole(state, 'parent', false);
  assert.ok(studentView.accounts.length > 0 && studentView.accounts.length < state.accounts.length);
  assert.ok(parentView.accounts.length >= studentView.accounts.length);

  const csv = buildDemoCsvReport('fee_accounts', state.accounts, state.payments, state.monthlyCollections);
  assert.ok(csv.startsWith(`"${DEMO_FINANCE_BANNER_EN}"`));
});

