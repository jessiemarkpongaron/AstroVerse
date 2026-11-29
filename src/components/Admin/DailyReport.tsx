import { DateTime } from 'luxon';
import { useEffect, useState } from 'react';
import {
  AdminError,
  DAILY_REPORT_COLUMNS,
  adminDailyReport,
  dailyReportCsv,
  type DailyReportRow,
} from '../../lib/admin.ts';
import type { AppSupabaseClient } from '../../lib/supabase.ts';

const RANGES = [7, 30] as const;
type Range = (typeof RANGES)[number];

const btn = 'min-h-11 rounded-lg border border-slate-300 px-3 text-sm dark:border-dusk';

/** Admin daily report: one row per Philippine day, with totals and a CSV download. */
export function DailyReport({ client }: { client: AppSupabaseClient }) {
  const [days, setDays] = useState<Range>(7);
  const [rows, setRows] = useState<DailyReportRow[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    adminDailyReport(client, days)
      .then((r) => {
        if (!cancelled) {
          setRows(r);
          setError('');
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof AdminError ? e.message : 'Something went wrong.');
      });
    return () => {
      cancelled = true;
    };
  }, [client, days]);

  function download() {
    if (!rows) return;
    // BOM so Excel reads the ₱ sign correctly.
    const blob = new Blob(['﻿', dailyReportCsv(rows)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `astroverse-daily-report-${rows[0]?.day ?? 'today'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const totals = DAILY_REPORT_COLUMNS.map(([k]) => (rows ?? []).reduce((sum, r) => sum + r[k], 0));

  return (
    <section aria-labelledby="admin-daily" className="space-y-3">
      <h2 id="admin-daily" className="text-lg font-semibold">
        Daily report
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Range" className="flex gap-1">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={days === r}
              onClick={() => setDays(r)}
              className={`${btn} ${days === r ? 'bg-ink text-white dark:bg-gold dark:text-ink' : ''}`}
            >
              {r} days
            </button>
          ))}
        </div>
        <button type="button" onClick={download} disabled={!rows} className={btn}>
          Download CSV
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      {!rows && !error && <p className="text-sm">Loading…</p>}

      {rows && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-dusk">
          <table className="w-full text-right text-sm tabular-nums">
            <caption className="sr-only">
              Daily totals for the last {days} days, Philippine time
            </caption>
            <thead className="bg-slate-50 text-xs text-slate-600 dark:bg-dusk/40 dark:text-slate-300">
              <tr>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Day
                </th>
                {DAILY_REPORT_COLUMNS.map(([k, label]) => (
                  <th key={k} scope="col" className="px-2 py-2 font-medium whitespace-nowrap">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.day} className="border-t border-slate-100 dark:border-dusk">
                  <th scope="row" className="px-2 py-1.5 text-left font-normal whitespace-nowrap">
                    {DateTime.fromISO(r.day).toFormat('ccc, MMM d')}
                  </th>
                  {DAILY_REPORT_COLUMNS.map(([k]) => (
                    <td
                      key={k}
                      className={`px-2 py-1.5 ${r[k] === 0 ? 'text-slate-400 dark:text-slate-500' : ''}`}
                    >
                      {r[k].toLocaleString('en-PH')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-300 font-semibold dark:border-dusk">
                <th scope="row" className="px-2 py-2 text-left">
                  Total
                </th>
                {totals.map((t, i) => (
                  <td key={DAILY_REPORT_COLUMNS[i]?.[0]} className="px-2 py-2">
                    {t.toLocaleString('en-PH')}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      <p className="text-xs text-slate-600 dark:text-slate-400">
        Philippine days. Counts what is still saved: deleted charts and accounts drop out of their
        day. Revenue counts payments on the day you approved them.
      </p>
    </section>
  );
}
