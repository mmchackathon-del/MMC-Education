-- =============================================================================
-- Migration 0011: Live Manual Financial Ledger Activation (Additive & Non-Destructive)
-- Restores authenticated counter/bank-voucher finance RPC execution and strict
-- RLS policies for institutional accountants/admins while keeping external online
-- payment gateway configs permanently locked down.
-- =============================================================================

-- 1. Keep external payment gateway configuration permanently disabled.
REVOKE ALL ON TABLE public.payment_gateway_configs FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS payment_gateway_configs_select ON public.payment_gateway_configs;
DROP POLICY IF EXISTS payment_gateway_configs_manage ON public.payment_gateway_configs;
DROP POLICY IF EXISTS payment_gateway_configs_disabled ON public.payment_gateway_configs;

CREATE POLICY payment_gateway_configs_disabled ON public.payment_gateway_configs
  FOR ALL USING (false)
  WITH CHECK (false);

-- 2. Upgrade get_institution_finance_summary(uuid) to include distinct student count.
CREATE OR REPLACE FUNCTION public.get_institution_finance_summary(target_institution_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_billed numeric(14,2) := 0;
  v_total_collected numeric(14,2) := 0;
  v_total_outstanding numeric(14,2) := 0;
  v_total_refunded numeric(14,2) := 0;
  v_pending_verifications integer := 0;
  v_overdue_accounts integer := 0;
  v_students_with_fee_records integer := 0;
  v_category_breakdown jsonb := '[]'::jsonb;
BEGIN
  IF NOT public.can_view_institution_finance(target_institution_id) THEN
    RAISE EXCEPTION 'Unauthorized to view institution financial summary.';
  END IF;

  SELECT
    COALESCE(SUM(net_amount_npr), 0),
    COALESCE(SUM(paid_amount_npr), 0),
    COALESCE(SUM(balance_npr), 0),
    COALESCE(SUM(refunded_amount_npr), 0),
    COUNT(*) FILTER (WHERE status = 'overdue'),
    COUNT(DISTINCT student_user_id)
  INTO
    v_total_billed,
    v_total_collected,
    v_total_outstanding,
    v_total_refunded,
    v_overdue_accounts,
    v_students_with_fee_records
  FROM public.student_fee_accounts
  WHERE institution_id = target_institution_id
    AND status <> 'cancelled';

  SELECT COUNT(*) INTO v_pending_verifications
  FROM public.fee_payments
  WHERE institution_id = target_institution_id
    AND status IN ('pending', 'awaiting_verification');

  SELECT COALESCE(jsonb_agg(jsonb_build_object('label', category::text, 'value', total)), '[]'::jsonb)
  INTO v_category_breakdown
  FROM (
    SELECT category, SUM(net_amount_npr) AS total
    FROM public.student_fee_accounts
    WHERE institution_id = target_institution_id AND status <> 'cancelled'
    GROUP BY category
    ORDER BY total DESC
  ) t;

  RETURN jsonb_build_object(
    'currency', 'NPR',
    'total_billed_npr', v_total_billed,
    'total_collected_npr', v_total_collected,
    'total_outstanding_npr', v_total_outstanding,
    'total_refunded_npr', v_total_refunded,
    'pending_verifications', v_pending_verifications,
    'overdue_accounts', v_overdue_accounts,
    'students_with_fee_records', v_students_with_fee_records,
    'category_breakdown', v_category_breakdown
  );
END;
$$;

-- 3. Restore authenticated execution on transactional manual finance RPCs
-- (all RPCs verify public.can_manage_finance(institution_id) inside SECURITY DEFINER).
REVOKE ALL ON FUNCTION public.assign_fee_structure_to_class(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_fee_structure_to_class(uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.verify_manual_payment(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_manual_payment(uuid, boolean, text) TO authenticated;

REVOKE ALL ON FUNCTION public.process_fee_refund(uuid, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_fee_refund(uuid, numeric, text, text) TO authenticated;

-- 4. Restore strict RLS policies for manual counter/bank-voucher finance ledgers.
-- Clients may insert only pending/awaiting_verification payments; status completion
-- and receipt issuance happen atomically inside verify_manual_payment().
DROP POLICY IF EXISTS fee_payments_insert ON public.fee_payments;
DROP POLICY IF EXISTS fee_payments_insert_manual ON public.fee_payments;
CREATE POLICY fee_payments_insert_manual ON public.fee_payments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.can_manage_finance(institution_id)
    AND status IN ('pending', 'awaiting_verification')
  );

DROP POLICY IF EXISTS fee_payments_update ON public.fee_payments;
CREATE POLICY fee_payments_update ON public.fee_payments
  FOR UPDATE TO authenticated
  USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

DROP POLICY IF EXISTS payment_receipts_insert ON public.payment_receipts;
CREATE POLICY payment_receipts_insert ON public.payment_receipts
  FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_finance(institution_id));

DROP POLICY IF EXISTS fee_refunds_manage ON public.fee_refunds;
CREATE POLICY fee_refunds_manage ON public.fee_refunds
  FOR ALL TO authenticated
  USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));
