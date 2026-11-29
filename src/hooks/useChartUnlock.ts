import { useCallback, useEffect, useState } from 'react';
import { isAdmin } from '../lib/admin.ts';
import { getUnlockStatus, type UnlockStatus } from '../lib/payments.ts';
import type { AppSupabaseClient } from '../lib/supabase.ts';
import { useAuth } from './useAuth.ts';

/**
 * Is this chart unlocked (₱99 paid and approved, or the viewer is an admin)?
 * - 'no-accounts': accounts aren't configured, so nothing can be unlocked
 * - 'signed-out' / 'unsaved': the viewer must sign in / save the chart first
 * - 'locked': saved but not paid (see `unlock` for none/pending/rejected)
 */
export type ChartAccess =
  'checking' | 'no-accounts' | 'signed-out' | 'unsaved' | 'locked' | 'unlocked';

export function useChartUnlock(savedChartId: string | undefined): {
  access: ChartAccess;
  unlock: UnlockStatus | null;
  client: AppSupabaseClient | null;
  refresh(): void;
} {
  const auth = useAuth();
  const client = auth.status === 'signed-in' ? auth.client : null;
  const [result, setResult] = useState<{
    key: string;
    unlocked: boolean;
    unlock: UnlockStatus;
  } | null>(null);
  const [tick, setTick] = useState(0);
  const key = `${savedChartId ?? ''}:${tick}`;

  useEffect(() => {
    if (!client || !savedChartId) return;
    let cancelled = false;
    (async () => {
      let unlock: UnlockStatus = { status: 'none' };
      let unlocked = false;
      try {
        if (await isAdmin(client)) unlocked = true;
        else {
          unlock = await getUnlockStatus(client, savedChartId);
          unlocked = unlock.status === 'approved';
        }
      } catch {
        // Treated as locked; the panel offers "Check again".
      }
      if (!cancelled) setResult({ key, unlocked, unlock });
    })();
    return () => {
      cancelled = true;
    };
  }, [client, savedChartId, key]);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  let access: ChartAccess;
  if (auth.status === 'unavailable') access = 'no-accounts';
  else if (auth.status === 'loading') access = 'checking';
  else if (auth.status === 'signed-out') access = 'signed-out';
  else if (!savedChartId) access = 'unsaved';
  else if (!result || result.key !== key) access = 'checking';
  else access = result.unlocked ? 'unlocked' : 'locked';

  return {
    access,
    unlock: access === 'locked' ? (result?.unlock ?? null) : null,
    client,
    refresh,
  };
}
