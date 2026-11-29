import { Link, useNavigate } from 'react-router';
import type { ChartAccess } from '../../hooks/useChartUnlock.ts';
import type { BirthInput } from '../../lib/astro/types.ts';
import type { ChartLocationState } from '../../lib/chartState.ts';
import { setPendingChart } from '../../lib/pendingChart.ts';
import { AI_READING_PRICE_PESOS, type UnlockStatus } from '../../lib/payments.ts';
import type { AppSupabaseClient } from '../../lib/supabase.ts';
import { PayForReading } from './PayForReading.tsx';

const primary =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-ink px-4 py-2 font-semibold text-white dark:bg-gold dark:text-ink';

interface Props {
  access: Exclude<ChartAccess, 'unlocked'>;
  unlock: UnlockStatus | null;
  client: AppSupabaseClient | null;
  input: BirthInput;
  name: string;
  savedChartId: string | undefined;
  refresh(): void;
}

/** What a locked reading shows under its free preview: the next step towards unlocking it. */
export function UnlockPanel({ access, unlock, client, input, name, savedChartId, refresh }: Props) {
  const navigate = useNavigate();

  if (access === 'checking') return <p className="text-sm">Checking…</p>;

  if (access === 'locked' && client && savedChartId && unlock) {
    return (
      <PayForReading client={client} chartId={savedChartId} unlock={unlock} onChange={refresh} />
    );
  }

  const intro = (
    <>
      <h2 className="text-lg font-semibold">Read the rest · ₱{AI_READING_PRICE_PESOS}</h2>
      <p className="text-sm leading-relaxed">
        The full reading covers your mind, love, drive, growth, life lessons and every house in your
        chart. One payment unlocks it for this chart, with the AI reading and PDF downloads.
      </p>
    </>
  );

  return (
    <section
      aria-label="Unlock the full reading"
      className="space-y-3 rounded-2xl border border-gold p-4 print:hidden"
    >
      {intro}
      {access === 'no-accounts' && (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Unlocking isn’t available right now. Please try again later.
        </p>
      )}
      {access === 'signed-out' && (
        <>
          <p className="text-sm">First, sign in and save this chart. It only takes a minute.</p>
          <button
            type="button"
            onClick={() => {
              setPendingChart(input, name);
              navigate('/login');
            }}
            className={primary}
          >
            Sign in to unlock
          </button>
        </>
      )}
      {access === 'unsaved' && (
        <>
          <p className="text-sm">First, save this chart to your account.</p>
          <Link
            to="/chart"
            state={{ input, name, openSave: true } satisfies ChartLocationState}
            className={primary}
          >
            Save this chart
          </Link>
        </>
      )}
    </section>
  );
}
