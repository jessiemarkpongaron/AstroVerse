import { useState, type FormEvent } from 'react';
import { DateTime } from 'luxon';
import { Link } from 'react-router';
import { TERMS_PATH, termsPublished } from '../../lib/terms.ts';
import {
  AI_READING_PRICE_PESOS,
  PaymentError,
  cleanReference,
  isValidReference,
  requestUnlock,
  type UnlockStatus,
} from '../../lib/payments.ts';
import type { AppSupabaseClient } from '../../lib/supabase.ts';

const QR_SRC = '/images/gcash-qr.png';
const PAYEE = 'AstroVerse DigitalVersePH';

interface Props {
  client: AppSupabaseClient;
  chartId: string;
  unlock: UnlockStatus;
  /** Called after a reference is sent, or when the user asks to check again. */
  onChange(): void;
}

/** ₱99 by GCash/InstaPay QR → reference number → owner approves → reading unlocks. */
export function PayForReading({ client, chartId, unlock, onChange }: Props) {
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  if (unlock.status === 'pending') {
    return (
      <section
        aria-label="Payment waiting for approval"
        className="space-y-3 rounded-2xl border border-gold p-4 print:hidden"
      >
        <p className="font-semibold">Thank you! We’re checking your payment.</p>
        <p className="text-sm leading-relaxed">
          Reference <strong className="break-all">{unlock.reference}</strong>, sent{' '}
          {DateTime.fromISO(unlock.createdAt, { zone: 'Asia/Manila' }).toFormat('MMM d, h:mm a')}.
          Your readings unlock as soon as it’s approved, usually within a day. You can close this
          page and come back from My charts.
        </p>
        <button
          type="button"
          onClick={onChange}
          className="min-h-11 rounded-lg border border-slate-300 px-4 font-medium dark:border-dusk"
        >
          Check again
        </button>
      </section>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ref = cleanReference(reference);
    if (!isValidReference(ref)) {
      setError(
        'Enter the reference number from your GCash or bank receipt (6–30 letters or numbers).',
      );
      return;
    }
    setSending(true);
    setError('');
    try {
      await requestUnlock(client, chartId, ref);
      onChange();
    } catch (err) {
      setError(err instanceof PaymentError ? err.message : 'Something went wrong.');
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      aria-labelledby="pay-heading"
      className="space-y-4 rounded-2xl border border-gold p-4 print:hidden"
    >
      <div className="space-y-1">
        <h2 id="pay-heading" className="text-lg font-semibold">
          Unlock this chart · ₱{AI_READING_PRICE_PESOS}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          One payment unlocks the full reading and the AI reading for this chart, with PDF
          downloads. Opening them again later is free.
        </p>
      </div>

      {unlock.status === 'rejected' && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          We couldn’t find a payment with reference {unlock.reference}. Please check the number on
          your receipt and send it again.
        </p>
      )}

      <figure className="mx-auto max-w-[14rem] space-y-1 rounded-xl bg-white p-3 text-center">
        <img
          src={QR_SRC}
          alt={`InstaPay QR code for ${PAYEE}`}
          width={720}
          height={720}
          className="h-auto w-full"
        />
        <figcaption className="text-sm font-semibold text-ink">{PAYEE}</figcaption>
      </figure>
      <a
        href={QR_SRC}
        download="astroverse-gcash-qr.png"
        className="mx-auto flex min-h-11 max-w-[14rem] items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-medium dark:border-dusk"
      >
        Save QR image
      </a>

      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>
          In GCash, Maya or your bank app, scan the code (or upload the saved image) and pay{' '}
          <strong>₱{AI_READING_PRICE_PESOS}</strong>.
        </li>
        <li>Copy the reference number from your receipt.</li>
        <li>Paste it below and tap “Send for approval”.</li>
      </ol>

      <form onSubmit={submit} noValidate className="space-y-2">
        <label htmlFor="pay-reference" className="block text-sm font-medium">
          Reference number
        </label>
        <input
          id="pay-reference"
          inputMode="text"
          autoComplete="off"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="e.g. 1234 567 890123"
          className="min-h-11 w-full rounded-lg border border-slate-300 bg-transparent px-3 dark:border-dusk"
        />
        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={sending}
          className="min-h-11 w-full rounded-lg bg-ink px-4 py-2 font-semibold text-white disabled:opacity-60 sm:w-auto dark:bg-gold dark:text-ink"
        >
          {sending ? 'Sending…' : 'Send for approval'}
        </button>
      </form>
      <p className="text-xs text-slate-600 dark:text-slate-400">
        We check each payment by hand, so your readings unlock after approval, usually within a day.
        If we can’t find your payment, we’ll ask you to check the reference number.
        {termsPublished() && (
          <>
            {' '}
            <Link to={TERMS_PATH} className="underline">
              Terms and refunds
            </Link>
          </>
        )}
      </p>
    </section>
  );
}
