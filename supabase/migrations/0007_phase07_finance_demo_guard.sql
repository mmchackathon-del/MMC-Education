-- Phase 07 Demo Mode Hardening (Non-destructive).
-- Preserves all existing financial tables and historical records while disabling gateway configuration access
-- and preventing accidental live payment or refund RPC execution from client roles.

-- Lock down legacy gateway configuration table without dropping rows or schema.
REVOKE ALL ON TABLE public.payment_gateway_configs FROM anon, authenticated;

DROP POLICY IF EXISTS payment_gateway_configs_select ON public.payment_gateway_configs;
DROP POLICY IF EXISTS payment_gateway_configs_manage ON public.payment_gateway_configs;

CREATE POLICY payment_gateway_configs_disabled ON public.payment_gateway_configs
  FOR ALL USING (false)
  WITH CHECK (false);

-- Disable client invocation of real financial payment/refund mutation RPCs in Demo Mode.
REVOKE EXECUTE ON FUNCTION public.assign_fee_structure_to_class(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.verify_manual_payment(uuid, boolean, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.process_fee_refund(uuid, numeric, text, text) FROM PUBLIC, anon, authenticated;

-- Prevent direct client writes to payment ledger and refund tables while keeping existing rows readable by authorized roles.
DROP POLICY IF EXISTS fee_payments_insert ON public.fee_payments;
DROP POLICY IF EXISTS fee_payments_update ON public.fee_payments;
DROP POLICY IF EXISTS payment_receipts_insert ON public.payment_receipts;
DROP POLICY IF EXISTS fee_refunds_manage ON public.fee_refunds;
