import type { AppSupabaseClient } from './supabase.ts';

/**
 * Paid AI readings (supabase/migrations/20261129120000_payments.sql): the visitor pays ₱99 by
 * the owner's GCash/InstaPay QR, types the reference number here, and the owner approves it on
 * the admin page. One approved payment unlocks AI readings for one chart.
 */
export const AI_READING_PRICE_PESOS = 99;

export type UnlockStatus =
  | { status: 'none' }
  | { status: 'pending' | 'approved' | 'rejected'; reference: string; createdAt: string };

export class PaymentError extends Error {
  override name = 'PaymentError';
}

/** Spaces and dashes removed, upper-case; valid when 6–30 letters/digits. */
export function cleanReference(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase();
}
export const isValidReference = (ref: string) => /^[A-Z0-9]{6,30}$/.test(ref);

/** The chart's latest payment, if any (RLS: only the user's own). */
export async function getUnlockStatus(
  client: AppSupabaseClient,
  chartId: string,
): Promise<UnlockStatus> {
  const { data, error } = await client
    .from('payments')
    .select('status, reference, created_at')
    .eq('chart_id', chartId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new PaymentError('We couldn’t check your payment. Please try again.');
  if (!data) return { status: 'none' };
  return {
    status: data.status as 'pending' | 'approved' | 'rejected',
    reference: data.reference,
    createdAt: data.created_at,
  };
}

export async function requestUnlock(
  client: AppSupabaseClient,
  chartId: string,
  reference: string,
): Promise<void> {
  const { error } = await client.rpc('request_reading_unlock', {
    p_chart: chartId,
    p_reference: reference,
  });
  if (!error) return;
  const message = error.message ?? '';
  throw new PaymentError(
    message.includes('reference already used')
      ? 'That reference number has already been used. Please check it and try again.'
      : message.includes('already requested')
        ? 'You’ve already sent a payment for this chart.'
        : message.includes('invalid reference')
          ? 'Enter the reference number from your GCash or bank receipt (6–30 letters or numbers).'
          : message.includes('too many pending')
            ? 'You have several payments waiting for approval. Please wait for those first.'
            : error.code === '28000' || error.code === '42501'
              ? 'Please sign in again.'
              : 'We couldn’t send that. Please check your connection and try again.',
  );
}

// ---------------------------------------------------------------- admin

export interface AdminPayment {
  id: string;
  email: string;
  reference: string;
  amount_pesos: number;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export async function adminListPayments(
  client: AppSupabaseClient,
  status: 'pending' | 'approved' | 'rejected',
): Promise<AdminPayment[]> {
  const { data, error } = await client.rpc('admin_list_payments', { p_status: status });
  if (error) throw new PaymentError('We couldn’t load payments. Please try again.');
  return (data ?? []).map((p) => ({
    id: p.id,
    email: p.email,
    reference: p.reference,
    amount_pesos: p.amount_pesos,
    status: p.status as AdminPayment['status'],
    created_at: p.created_at,
  }));
}

export async function adminReviewPayment(
  client: AppSupabaseClient,
  paymentId: string,
  approve: boolean,
): Promise<void> {
  const { error } = await client.rpc('admin_review_payment', {
    p_payment: paymentId,
    p_approve: approve,
  });
  if (error) {
    throw new PaymentError(
      error.code === 'P0002'
        ? 'That payment was already reviewed.'
        : 'We couldn’t save that. Please try again.',
    );
  }
}
