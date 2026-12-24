-- Phase 07: Nepal Education Ecosystem Finance and Communication System.
-- Run this migration in your Supabase SQL Editor AFTER 0001, 0002, 0003, 0004, and 0005 migrations.

-- Enumerated types for fee categories, payment workflows, refunds, notices, and notifications.
CREATE TYPE public.fee_category AS ENUM (
  'admission',
  'tuition',
  'examination',
  'transportation',
  'hostel',
  'library',
  'laboratory',
  'sports',
  'other'
);

CREATE TYPE public.fee_billing_frequency AS ENUM (
  'one_time',
  'monthly',
  'quarterly',
  'term',
  'semester',
  'annual'
);

CREATE TYPE public.fee_account_status AS ENUM (
  'pending',
  'partial',
  'paid',
  'overdue',
  'waived',
  'cancelled'
);

CREATE TYPE public.installment_status AS ENUM (
  'pending',
  'partial',
  'paid',
  'overdue',
  'waived'
);

CREATE TYPE public.payment_method AS ENUM (
  'cash',
  'bank_transfer',
  'esewa',
  'khalti',
  'fonepay',
  'cheque',
  'other'
);

CREATE TYPE public.payment_status AS ENUM (
  'pending',
  'awaiting_verification',
  'completed',
  'failed',
  'rejected',
  'refunded'
);

CREATE TYPE public.discount_value_type AS ENUM (
  'percentage',
  'fixed'
);

CREATE TYPE public.refund_status AS ENUM (
  'requested',
  'approved',
  'processed',
  'rejected'
);

CREATE TYPE public.gateway_provider AS ENUM (
  'esewa',
  'khalti',
  'fonepay'
);

CREATE TYPE public.notice_audience AS ENUM (
  'institution_all',
  'teachers',
  'students',
  'parents',
  'class_specific'
);

CREATE TYPE public.notice_status AS ENUM (
  'draft',
  'scheduled',
  'published',
  'archived'
);

CREATE TYPE public.conversation_type AS ENUM (
  'direct_teacher_student',
  'direct_parent_teacher',
  'admin_announcement',
  'staff_group'
);

CREATE TYPE public.notification_category AS ENUM (
  'assignment',
  'examination',
  'result',
  'attendance',
  'fee',
  'announcement',
  'message',
  'system'
);

-- Institution-scoped fee structure catalog defaulting to NPR currency.
CREATE TABLE public.fee_structures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  academic_session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  class_id uuid REFERENCES public.academic_classes(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  category public.fee_category NOT NULL DEFAULT 'tuition',
  frequency public.fee_billing_frequency NOT NULL DEFAULT 'monthly',
  amount_npr numeric(12,2) NOT NULL CHECK (amount_npr >= 0),
  currency text NOT NULL DEFAULT 'NPR' CHECK (currency = 'NPR'),
  due_date date,
  description text,
  is_optional boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Discounts and concession rules maintained per institution.
CREATE TABLE public.fee_discounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  value_type public.discount_value_type NOT NULL DEFAULT 'percentage',
  value numeric(12,2) NOT NULL CHECK (value >= 0),
  description text,
  requires_approval boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (value_type <> 'percentage' OR value <= 100)
);

-- Scholarship programs and awards linked to students.
CREATE TABLE public.scholarships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  academic_session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  value_type public.discount_value_type NOT NULL DEFAULT 'percentage',
  value numeric(12,2) NOT NULL CHECK (value >= 0),
  eligibility_notes text,
  budget_npr numeric(12,2) CHECK (budget_npr IS NULL OR budget_npr >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (value_type <> 'percentage' OR value <= 100)
);

CREATE TABLE public.student_scholarships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  scholarship_id uuid NOT NULL REFERENCES public.scholarships(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  academic_session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'revoked')),
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, scholarship_id, student_user_id)
);

-- Individual student fee accounts linking fee structures, discounts, scholarships, and balances.
CREATE TABLE public.student_fee_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  fee_structure_id uuid REFERENCES public.fee_structures(id) ON DELETE SET NULL,
  academic_session_id uuid REFERENCES public.academic_sessions(id) ON DELETE SET NULL,
  class_id uuid REFERENCES public.academic_classes(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  category public.fee_category NOT NULL DEFAULT 'tuition',
  base_amount_npr numeric(12,2) NOT NULL CHECK (base_amount_npr >= 0),
  discount_id uuid REFERENCES public.fee_discounts(id) ON DELETE SET NULL,
  discount_amount_npr numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount_npr >= 0),
  scholarship_id uuid REFERENCES public.scholarships(id) ON DELETE SET NULL,
  scholarship_amount_npr numeric(12,2) NOT NULL DEFAULT 0 CHECK (scholarship_amount_npr >= 0),
  net_amount_npr numeric(12,2) NOT NULL CHECK (net_amount_npr >= 0),
  paid_amount_npr numeric(12,2) NOT NULL DEFAULT 0 CHECK (paid_amount_npr >= 0),
  refunded_amount_npr numeric(12,2) NOT NULL DEFAULT 0 CHECK (refunded_amount_npr >= 0),
  balance_npr numeric(12,2) GENERATED ALWAYS AS (GREATEST(net_amount_npr - paid_amount_npr + refunded_amount_npr, 0)) STORED,
  currency text NOT NULL DEFAULT 'NPR' CHECK (currency = 'NPR'),
  due_date date,
  status public.fee_account_status NOT NULL DEFAULT 'pending',
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_amount_npr + scholarship_amount_npr <= base_amount_npr),
  CHECK (net_amount_npr <= base_amount_npr)
);

-- Installment schedules attached to a student fee account.
CREATE TABLE public.fee_installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  fee_account_id uuid NOT NULL REFERENCES public.student_fee_accounts(id) ON DELETE CASCADE,
  installment_number integer NOT NULL CHECK (installment_number >= 1),
  label text NOT NULL CHECK (char_length(trim(label)) >= 1),
  amount_npr numeric(12,2) NOT NULL CHECK (amount_npr > 0),
  paid_amount_npr numeric(12,2) NOT NULL DEFAULT 0 CHECK (paid_amount_npr >= 0),
  due_date date NOT NULL,
  status public.installment_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fee_account_id, installment_number)
);

-- Payment ledger with idempotency and provider reference uniqueness.
CREATE TABLE public.fee_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  fee_account_id uuid NOT NULL REFERENCES public.student_fee_accounts(id) ON DELETE RESTRICT,
  installment_id uuid REFERENCES public.fee_installments(id) ON DELETE SET NULL,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount_npr numeric(12,2) NOT NULL CHECK (amount_npr > 0),
  currency text NOT NULL DEFAULT 'NPR' CHECK (currency = 'NPR'),
  method public.payment_method NOT NULL DEFAULT 'cash',
  status public.payment_status NOT NULL DEFAULT 'awaiting_verification',
  idempotency_key text NOT NULL CHECK (char_length(trim(idempotency_key)) >= 8),
  transaction_reference text,
  provider_txn_id text,
  provider_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  signature_verified boolean NOT NULL DEFAULT false,
  paid_at timestamptz NOT NULL DEFAULT now(),
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  rejection_reason text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, idempotency_key)
);

CREATE UNIQUE INDEX idx_fee_payments_provider_txn_unique
  ON public.fee_payments (institution_id, method, provider_txn_id)
  WHERE provider_txn_id IS NOT NULL;

-- Immutable payment receipts generated upon payment completion.
CREATE TABLE public.payment_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  payment_id uuid NOT NULL UNIQUE REFERENCES public.fee_payments(id) ON DELETE RESTRICT,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  receipt_number text NOT NULL,
  amount_npr numeric(12,2) NOT NULL CHECK (amount_npr > 0),
  currency text NOT NULL DEFAULT 'NPR' CHECK (currency = 'NPR'),
  issued_at timestamptz NOT NULL DEFAULT now(),
  issued_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (institution_id, receipt_number)
);

-- Refund requests and processed refund ledger.
CREATE TABLE public.fee_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  payment_id uuid NOT NULL REFERENCES public.fee_payments(id) ON DELETE RESTRICT,
  fee_account_id uuid NOT NULL REFERENCES public.student_fee_accounts(id) ON DELETE RESTRICT,
  student_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount_npr numeric(12,2) NOT NULL CHECK (amount_npr > 0),
  reason text NOT NULL CHECK (char_length(trim(reason)) >= 3),
  status public.refund_status NOT NULL DEFAULT 'requested',
  refund_reference text,
  requested_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  processed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Public-only gateway readiness configuration (no secrets stored in database client tables).
CREATE TABLE public.payment_gateway_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  provider public.gateway_provider NOT NULL,
  environment text NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
  merchant_code_label text,
  is_enabled boolean NOT NULL DEFAULT false,
  server_verified boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, provider)
);

-- Append-only financial audit ledger for compliance and reconciliation.
CREATE TABLE public.finance_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  action text NOT NULL,
  amount_npr numeric(12,2),
  previous_state jsonb,
  new_state jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Institution-scoped notices and announcements.
CREATE TABLE public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  body text NOT NULL CHECK (char_length(trim(body)) >= 2),
  audience public.notice_audience NOT NULL DEFAULT 'institution_all',
  target_class_id uuid REFERENCES public.academic_classes(id) ON DELETE SET NULL,
  status public.notice_status NOT NULL DEFAULT 'draft',
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  scheduled_for timestamptz,
  published_at timestamptz,
  expires_at timestamptz,
  attachment_name text,
  attachment_path text,
  attachment_url text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (audience <> 'class_specific' OR target_class_id IS NOT NULL)
);

-- Institution-scoped persistent messaging conversations.
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  subject text NOT NULL CHECK (char_length(trim(subject)) >= 2),
  conversation_type public.conversation_type NOT NULL DEFAULT 'direct_parent_teacher',
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.conversation_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_read_at timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, user_id)
);

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  body text NOT NULL CHECK (char_length(trim(body)) >= 1 AND char_length(body) <= 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Persistent user-scoped notifications with deduplication key.
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid REFERENCES public.institutions(id) ON DELETE CASCADE,
  recipient_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category public.notification_category NOT NULL DEFAULT 'announcement',
  title text NOT NULL CHECK (char_length(trim(title)) >= 1),
  body text NOT NULL CHECK (char_length(trim(body)) >= 1),
  action_url text,
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_notifications_dedupe_unique
  ON public.notifications (recipient_user_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;

-- Performance indexes for pagination, reporting, messaging, and notifications.
CREATE INDEX idx_fee_structures_inst ON public.fee_structures (institution_id, is_active);
CREATE INDEX idx_student_fee_accounts_inst_status ON public.student_fee_accounts (institution_id, status, due_date);
CREATE INDEX idx_student_fee_accounts_student ON public.student_fee_accounts (student_user_id, institution_id);
CREATE INDEX idx_fee_installments_account ON public.fee_installments (fee_account_id, installment_number);
CREATE INDEX idx_fee_payments_inst_status ON public.fee_payments (institution_id, status, paid_at DESC);
CREATE INDEX idx_fee_payments_student ON public.fee_payments (student_user_id, paid_at DESC);
CREATE INDEX idx_fee_refunds_inst ON public.fee_refunds (institution_id, status, created_at DESC);
CREATE INDEX idx_finance_audit_logs_inst ON public.finance_audit_logs (institution_id, created_at DESC);
CREATE INDEX idx_notices_inst_status ON public.notices (institution_id, status, published_at DESC);
CREATE INDEX idx_conversations_inst_last ON public.conversations (institution_id, last_message_at DESC);
CREATE INDEX idx_conv_participants_user ON public.conversation_participants (user_id, conversation_id);
CREATE INDEX idx_messages_conv_created ON public.messages (conversation_id, created_at ASC);
CREATE INDEX idx_notifications_recipient ON public.notifications (recipient_user_id, read_at, created_at DESC);

-- Authorization helper functions reusing Phase 02 helpers.
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_is_super_admin();
$$;

CREATE OR REPLACE FUNCTION public.can_manage_finance(target_institution_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin()
    OR public.user_has_institution_role(
      target_institution_id,
      ARRAY['institution_admin', 'accountant']::public.app_role[]
    );
$$;

CREATE OR REPLACE FUNCTION public.can_view_institution_finance(target_institution_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin()
    OR public.user_has_institution_role(
      target_institution_id,
      ARRAY['institution_admin', 'accountant', 'principal']::public.app_role[]
    );
$$;

CREATE OR REPLACE FUNCTION public.can_publish_notices(target_institution_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin()
    OR public.user_has_institution_role(
      target_institution_id,
      ARRAY['institution_admin', 'principal', 'academic_staff', 'teacher']::public.app_role[]
    );
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_member(target_conversation_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_participants cp
    WHERE cp.conversation_id = target_conversation_id
      AND cp.user_id = auth.uid()
  );
$$;

-- Helper recalculating student fee account status from net, paid, refunded, and due date.
CREATE OR REPLACE FUNCTION public.recalculate_fee_account_status(target_account_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_acc record;
  v_effective_paid numeric(12,2);
  v_new_status public.fee_account_status;
BEGIN
  SELECT * INTO v_acc FROM public.student_fee_accounts WHERE id = target_account_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  IF v_acc.status = 'cancelled' OR v_acc.status = 'waived' THEN
    RETURN;
  END IF;

  v_effective_paid := GREATEST(v_acc.paid_amount_npr - v_acc.refunded_amount_npr, 0);
  IF v_acc.net_amount_npr <= 0 OR v_effective_paid >= v_acc.net_amount_npr THEN
    v_new_status := 'paid';
  ELSIF v_effective_paid > 0 THEN
    v_new_status := 'partial';
  ELSIF v_acc.due_date IS NOT NULL AND v_acc.due_date < CURRENT_DATE THEN
    v_new_status := 'overdue';
  ELSE
    v_new_status := 'pending';
  END IF;

  UPDATE public.student_fee_accounts
  SET status = v_new_status, updated_at = now()
  WHERE id = target_account_id;
END;
$$;

-- Protect completed payments from tampering before update runs.
CREATE OR REPLACE FUNCTION public.protect_fee_payments_before_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status = 'completed' AND (
    NEW.amount_npr IS DISTINCT FROM OLD.amount_npr OR
    NEW.fee_account_id IS DISTINCT FROM OLD.fee_account_id OR
    NEW.student_user_id IS DISTINCT FROM OLD.student_user_id OR
    NEW.method IS DISTINCT FROM OLD.method OR
    NEW.idempotency_key IS DISTINCT FROM OLD.idempotency_key
  ) THEN
    RAISE EXCEPTION 'Completed payment ledger fields cannot be modified.';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_fee_payments_before_update
  BEFORE UPDATE ON public.fee_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_fee_payments_before_update();

-- Record append-only audit logs after every payment insert or update.
CREATE OR REPLACE FUNCTION public.audit_fee_payments_after_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.finance_audit_logs (
    institution_id,
    actor_user_id,
    entity_type,
    entity_id,
    action,
    amount_npr,
    previous_state,
    new_state
  ) VALUES (
    NEW.institution_id,
    auth.uid(),
    'fee_payment',
    NEW.id,
    TG_OP || '_' || NEW.status::text,
    NEW.amount_npr,
    CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE NULL END,
    to_jsonb(NEW)
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_audit_fee_payments_after_change
  AFTER INSERT OR UPDATE ON public.fee_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_fee_payments_after_change();

-- Keep conversation timestamp fresh whenever a new message arrives.
CREATE OR REPLACE FUNCTION public.touch_conversation_on_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.conversations
  SET last_message_at = NEW.created_at, updated_at = now()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_touch_conversation_on_message
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_conversation_on_message();

-- Transactional RPC: assign a fee structure to all actively enrolled students in a class.
CREATE OR REPLACE FUNCTION public.assign_fee_structure_to_class(
  p_fee_structure_id uuid,
  p_class_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fee record;
  v_inserted integer := 0;
BEGIN
  SELECT * INTO v_fee FROM public.fee_structures WHERE id = p_fee_structure_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Fee structure not found.';
  END IF;
  IF NOT public.can_manage_finance(v_fee.institution_id) THEN
    RAISE EXCEPTION 'Unauthorized to assign fees.';
  END IF;

  INSERT INTO public.student_fee_accounts (
    institution_id,
    student_user_id,
    fee_structure_id,
    academic_session_id,
    class_id,
    title,
    category,
    base_amount_npr,
    net_amount_npr,
    due_date,
    created_by
  )
  SELECT
    v_fee.institution_id,
    se.student_user_id,
    v_fee.id,
    v_fee.academic_session_id,
    p_class_id,
    v_fee.name,
    v_fee.category,
    v_fee.amount_npr,
    v_fee.amount_npr,
    v_fee.due_date,
    auth.uid()
  FROM public.student_enrollments se
  WHERE se.institution_id = v_fee.institution_id
    AND se.class_id = p_class_id
    AND se.status = 'active'
    AND NOT EXISTS (
      SELECT 1 FROM public.student_fee_accounts sfa
      WHERE sfa.institution_id = v_fee.institution_id
        AND sfa.fee_structure_id = v_fee.id
        AND sfa.student_user_id = se.student_user_id
        AND sfa.status <> 'cancelled'
    );

  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  INSERT INTO public.finance_audit_logs (
    institution_id, actor_user_id, entity_type, entity_id, action, amount_npr, new_state
  ) VALUES (
    v_fee.institution_id,
    auth.uid(),
    'fee_structure',
    v_fee.id,
    'BULK_ASSIGN_CLASS',
    v_fee.amount_npr,
    jsonb_build_object('class_id', p_class_id, 'assigned_count', v_inserted)
  );

  RETURN v_inserted;
END;
$$;

-- Transactional RPC: manually verify a pending payment, update balances, and issue receipt atomically.
CREATE OR REPLACE FUNCTION public.verify_manual_payment(
  p_payment_id uuid,
  p_approve boolean,
  p_rejection_reason text DEFAULT NULL
)
RETURNS public.fee_payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pay public.fee_payments;
  v_acc public.student_fee_accounts;
  v_receipt_no text;
BEGIN
  SELECT * INTO v_pay FROM public.fee_payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found.';
  END IF;
  IF NOT public.can_manage_finance(v_pay.institution_id) THEN
    RAISE EXCEPTION 'Unauthorized to verify payment.';
  END IF;
  IF v_pay.status NOT IN ('pending', 'awaiting_verification') THEN
    RAISE EXCEPTION 'Payment is already finalized with status %.', v_pay.status;
  END IF;

  IF NOT p_approve THEN
    UPDATE public.fee_payments
    SET
      status = 'rejected',
      rejection_reason = COALESCE(NULLIF(trim(p_rejection_reason), ''), 'Rejected by accountant'),
      verified_by = auth.uid(),
      verified_at = now()
    WHERE id = p_payment_id
    RETURNING * INTO v_pay;
    RETURN v_pay;
  END IF;

  SELECT * INTO v_acc FROM public.student_fee_accounts WHERE id = v_pay.fee_account_id FOR UPDATE;
  IF v_pay.amount_npr > (v_acc.balance_npr + 0.01) THEN
    RAISE EXCEPTION 'Payment amount exceeds remaining fee balance.';
  END IF;

  UPDATE public.fee_payments
  SET
    status = 'completed',
    verified_by = auth.uid(),
    verified_at = now()
  WHERE id = p_payment_id
  RETURNING * INTO v_pay;

  UPDATE public.student_fee_accounts
  SET paid_amount_npr = paid_amount_npr + v_pay.amount_npr
  WHERE id = v_pay.fee_account_id;

  IF v_pay.installment_id IS NOT NULL THEN
    UPDATE public.fee_installments
    SET
      paid_amount_npr = paid_amount_npr + v_pay.amount_npr,
      status = CASE
        WHEN paid_amount_npr + v_pay.amount_npr >= amount_npr THEN 'paid'::public.installment_status
        ELSE 'partial'::public.installment_status
      END,
      updated_at = now()
    WHERE id = v_pay.installment_id;
  END IF;

  PERFORM public.recalculate_fee_account_status(v_pay.fee_account_id);

  v_receipt_no := 'RCP-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(v_pay.id::text, '-', ''), 1, 8));

  INSERT INTO public.payment_receipts (
    institution_id, payment_id, student_user_id, receipt_number, amount_npr, issued_by, snapshot
  ) VALUES (
    v_pay.institution_id,
    v_pay.id,
    v_pay.student_user_id,
    v_receipt_no,
    v_pay.amount_npr,
    auth.uid(),
    jsonb_build_object(
      'fee_title', v_acc.title,
      'category', v_acc.category,
      'method', v_pay.method,
      'transaction_reference', v_pay.transaction_reference,
      'verified_at', now()
    )
  )
  ON CONFLICT (payment_id) DO NOTHING;

  INSERT INTO public.notifications (
    institution_id, recipient_user_id, category, title, body, action_url, dedupe_key
  ) VALUES (
    v_pay.institution_id,
    v_pay.student_user_id,
    'fee',
    'Payment Verified',
    'Your payment of NPR ' || v_pay.amount_npr::text || ' (' || v_receipt_no || ') has been verified.',
    '/dashboard/finance',
    'fee_payment_verified_' || v_pay.id::text
  )
  ON CONFLICT (recipient_user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING;

  RETURN v_pay;
END;
$$;

-- Transactional RPC: process a refund against a completed payment and update balances.
CREATE OR REPLACE FUNCTION public.process_fee_refund(
  p_payment_id uuid,
  p_amount_npr numeric,
  p_reason text,
  p_refund_reference text DEFAULT NULL
)
RETURNS public.fee_refunds
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pay public.fee_payments;
  v_already_refunded numeric(12,2);
  v_refund public.fee_refunds;
BEGIN
  SELECT * INTO v_pay FROM public.fee_payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found.';
  END IF;
  IF NOT public.can_manage_finance(v_pay.institution_id) THEN
    RAISE EXCEPTION 'Unauthorized to process refund.';
  END IF;
  IF v_pay.status <> 'completed' THEN
    RAISE EXCEPTION 'Only completed payments can be refunded.';
  END IF;

  SELECT COALESCE(SUM(amount_npr), 0) INTO v_already_refunded
  FROM public.fee_refunds
  WHERE payment_id = p_payment_id AND status IN ('approved', 'processed');

  IF p_amount_npr <= 0 OR (v_already_refunded + p_amount_npr) > v_pay.amount_npr THEN
    RAISE EXCEPTION 'Refund amount exceeds refundable balance.';
  END IF;

  INSERT INTO public.fee_refunds (
    institution_id, payment_id, fee_account_id, student_user_id,
    amount_npr, reason, status, refund_reference, requested_by, processed_by, processed_at
  ) VALUES (
    v_pay.institution_id, v_pay.id, v_pay.fee_account_id, v_pay.student_user_id,
    p_amount_npr, p_reason, 'processed', p_refund_reference, auth.uid(), auth.uid(), now()
  )
  RETURNING * INTO v_refund;

  UPDATE public.student_fee_accounts
  SET refunded_amount_npr = refunded_amount_npr + p_amount_npr
  WHERE id = v_pay.fee_account_id;

  IF (v_already_refunded + p_amount_npr) >= v_pay.amount_npr THEN
    UPDATE public.fee_payments SET status = 'refunded' WHERE id = p_payment_id;
  END IF;

  PERFORM public.recalculate_fee_account_status(v_pay.fee_account_id);

  INSERT INTO public.finance_audit_logs (
    institution_id, actor_user_id, entity_type, entity_id, action, amount_npr, new_state
  ) VALUES (
    v_pay.institution_id, auth.uid(), 'fee_refund', v_refund.id, 'REFUND_PROCESSED', p_amount_npr, to_jsonb(v_refund)
  );

  RETURN v_refund;
END;
$$;

-- Server-aggregated financial dashboard summary RPC.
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
    COUNT(*) FILTER (WHERE status = 'overdue')
  INTO v_total_billed, v_total_collected, v_total_outstanding, v_total_refunded, v_overdue_accounts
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
    'category_breakdown', v_category_breakdown
  );
END;
$$;

-- Enable Row Level Security on every Phase 07 table.
ALTER TABLE public.fee_structures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_fee_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_gateway_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Fee catalog policies.
CREATE POLICY fee_structures_select ON public.fee_structures
  FOR SELECT USING (public.user_belongs_to_institution(institution_id) OR public.is_super_admin());
CREATE POLICY fee_structures_manage ON public.fee_structures
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY fee_discounts_select ON public.fee_discounts
  FOR SELECT USING (public.can_view_institution_finance(institution_id));
CREATE POLICY fee_discounts_manage ON public.fee_discounts
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY scholarships_select ON public.scholarships
  FOR SELECT USING (public.user_belongs_to_institution(institution_id) OR public.is_super_admin());
CREATE POLICY scholarships_manage ON public.scholarships
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY student_scholarships_select ON public.student_scholarships
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
  );
CREATE POLICY student_scholarships_manage ON public.student_scholarships
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

-- Student fee account policies (strictly read-only for students & linked parents).
CREATE POLICY student_fee_accounts_select ON public.student_fee_accounts
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
  );
CREATE POLICY student_fee_accounts_manage ON public.student_fee_accounts
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY fee_installments_select ON public.fee_installments
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR EXISTS (
      SELECT 1 FROM public.student_fee_accounts sfa
      WHERE sfa.id = fee_installments.fee_account_id
        AND (sfa.student_user_id = auth.uid() OR public.parent_linked_to_student(sfa.student_user_id))
    )
  );
CREATE POLICY fee_installments_manage ON public.fee_installments
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

-- Payment ledger policies (students/parents can view only; accountants/admins record & verify).
CREATE POLICY fee_payments_select ON public.fee_payments
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
  );
CREATE POLICY fee_payments_insert ON public.fee_payments
  FOR INSERT WITH CHECK (public.can_manage_finance(institution_id));
CREATE POLICY fee_payments_update ON public.fee_payments
  FOR UPDATE USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY payment_receipts_select ON public.payment_receipts
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
  );
CREATE POLICY payment_receipts_insert ON public.payment_receipts
  FOR INSERT WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY fee_refunds_select ON public.fee_refunds
  FOR SELECT USING (
    public.can_view_institution_finance(institution_id)
    OR student_user_id = auth.uid()
    OR public.parent_linked_to_student(student_user_id)
  );
CREATE POLICY fee_refunds_manage ON public.fee_refunds
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

CREATE POLICY payment_gateway_configs_select ON public.payment_gateway_configs
  FOR SELECT USING (public.can_view_institution_finance(institution_id));
CREATE POLICY payment_gateway_configs_manage ON public.payment_gateway_configs
  FOR ALL USING (public.can_manage_finance(institution_id))
  WITH CHECK (public.can_manage_finance(institution_id));

-- Append-only financial audit log policies.
CREATE POLICY finance_audit_logs_select ON public.finance_audit_logs
  FOR SELECT USING (public.can_view_institution_finance(institution_id));
CREATE POLICY finance_audit_logs_insert ON public.finance_audit_logs
  FOR INSERT WITH CHECK (public.can_manage_finance(institution_id));

-- Notice audience-scoped policies.
CREATE POLICY notices_select ON public.notices
  FOR SELECT USING (
    public.can_publish_notices(institution_id)
    OR (
      status = 'published'
      AND (scheduled_for IS NULL OR scheduled_for <= now())
      AND public.user_belongs_to_institution(institution_id)
      AND (
        audience = 'institution_all'
        OR (audience = 'teachers' AND public.user_has_institution_role(institution_id, ARRAY['teacher']::public.app_role[]))
        OR (audience = 'students' AND public.user_has_institution_role(institution_id, ARRAY['student']::public.app_role[]))
        OR (audience = 'parents' AND public.user_has_institution_role(institution_id, ARRAY['parent']::public.app_role[]))
        OR audience = 'class_specific'
      )
    )
  );
CREATE POLICY notices_manage ON public.notices
  FOR ALL USING (public.can_publish_notices(institution_id))
  WITH CHECK (public.can_publish_notices(institution_id));

-- Private conversation & message policies.
CREATE POLICY conversations_select ON public.conversations
  FOR SELECT USING (
    public.is_conversation_member(id)
    OR created_by = auth.uid()
    OR public.is_super_admin()
  );
CREATE POLICY conversations_insert ON public.conversations
  FOR INSERT WITH CHECK (
    created_by = auth.uid()
    AND public.user_belongs_to_institution(institution_id)
  );
CREATE POLICY conversations_update ON public.conversations
  FOR UPDATE USING (public.is_conversation_member(id) OR public.is_super_admin());

CREATE POLICY conv_participants_select ON public.conversation_participants
  FOR SELECT USING (public.is_conversation_member(conversation_id) OR user_id = auth.uid() OR public.is_super_admin());
CREATE POLICY conv_participants_insert ON public.conversation_participants
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_participants.conversation_id
        AND c.created_by = auth.uid()
    )
  );
CREATE POLICY conv_participants_update_self ON public.conversation_participants
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY messages_select ON public.messages
  FOR SELECT USING (public.is_conversation_member(conversation_id) OR public.is_super_admin());
CREATE POLICY messages_insert ON public.messages
  FOR INSERT WITH CHECK (
    sender_user_id = auth.uid()
    AND public.is_conversation_member(conversation_id)
  );

-- User-scoped notifications policies.
CREATE POLICY notifications_select_self ON public.notifications
  FOR SELECT USING (recipient_user_id = auth.uid());
CREATE POLICY notifications_update_self ON public.notifications
  FOR UPDATE USING (recipient_user_id = auth.uid())
  WITH CHECK (recipient_user_id = auth.uid());
CREATE POLICY notifications_insert_staff ON public.notifications
  FOR INSERT WITH CHECK (
    public.is_super_admin()
    OR (
      institution_id IS NOT NULL
      AND (public.can_publish_notices(institution_id) OR public.can_manage_finance(institution_id))
    )
  );

-- Enable Supabase Realtime replication idempotently for messages and notifications.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END;
$$;
