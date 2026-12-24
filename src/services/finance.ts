/**
 * Financial service boundary for Demo Mode.
 * Live financial transactions, gateway verification, and real payment RPC execution are disabled.
 */
export const FINANCE_DEMO_MODE = true as const;

/**
 * Helper function for assert finance demo mode disabled transaction.
 */
export function assertFinanceDemoModeDisabledTransaction(): never {
  throw new Error('DEMO MODE — No real financial transactions are processed.');
}
