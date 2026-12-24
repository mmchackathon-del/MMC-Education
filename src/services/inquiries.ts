// Module imports and dependencies.
import type { InquiryFormValues } from '../types';
import { supabase } from './supabase';

/**
 * Persisted inquiry workflow status enforced by PostgreSQL CHECK constraint and RLS.
 */
export type InquiryStatus = 'new' | 'reviewed' | 'contacted' | 'archived';

/**
 * Public institution inquiry record stored in public.institution_inquiries.
 */
export interface InstitutionInquiryRecord {
  id: string;
  full_name: string;
  institution_name: string;
  email: string;
  phone: string | null;
  role: InquiryFormValues['role'];
  message: string;
  status: InquiryStatus;
  created_at: string;
  updated_at: string;
}

/**
 * Normalized result for public inquiry submission.
 */
export interface SubmitInquiryResult {
  ok: boolean;
  errorCode?: 'not_configured' | 'validation_failed' | 'submit_failed';
}

/**
 * Persists a validated public institution inquiry into Supabase PostgreSQL (write-only for anon/authenticated).
 */
export async function submitInstitutionInquiry(
  values: InquiryFormValues
): Promise<SubmitInquiryResult> {
  if (!supabase) {
    return { ok: false, errorCode: 'not_configured' };
  }
  const { error } = await supabase.from('institution_inquiries').insert({
    full_name: values.name.trim(),
    institution_name: values.institution.trim(),
    email: values.email.trim().toLowerCase(),
    phone: values.phone.trim() || null,
    role: values.role,
    message: values.message.trim(),
  });

  if (error) {
    if (error.code === '23514' || error.code === '22P02') {
      return { ok: false, errorCode: 'validation_failed' };
    }
    return { ok: false, errorCode: 'submit_failed' };
  }
  return { ok: true };
}

/**
 * Loads submitted institution inquiries (enforced strictly to active super_admin by PostgreSQL RLS).
 */
export async function fetchInstitutionInquiries(): Promise<InstitutionInquiryRecord[]> {
  if (!supabase) {
    return [];
  }
  const { data, error } = await supabase
    .from('institution_inquiries')
    .select('id, full_name, institution_name, email, phone, role, message, status, created_at, updated_at')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error('Failed to load institution inquiries.');
  }
  return (data ?? []) as InstitutionInquiryRecord[];
}

/**
 * Updates inquiry workflow status (enforced strictly to active super_admin by PostgreSQL RLS).
 */
export async function updateInstitutionInquiryStatus(
  inquiryId: string,
  status: InquiryStatus
): Promise<void> {
  if (!supabase) {
    throw new Error('not_configured');
  }
  const { error } = await supabase
    .from('institution_inquiries')
    .update({ status })
    .eq('id', inquiryId);
  if (error) {
    throw new Error('Failed to update inquiry status.');
  }
}

/**
 * Deletes an institution inquiry record (enforced strictly to active super_admin by PostgreSQL RLS).
 */
export async function deleteInstitutionInquiry(inquiryId: string): Promise<void> {
  if (!supabase) {
    throw new Error('not_configured');
  }
  const { error } = await supabase
    .from('institution_inquiries')
    .delete()
    .eq('id', inquiryId);
  if (error) {
    throw new Error('Failed to delete inquiry.');
  }
}
