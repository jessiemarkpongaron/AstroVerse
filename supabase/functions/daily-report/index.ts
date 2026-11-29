/**
 * Supabase Edge Function: daily-report (Deno). Emails yesterday's numbers to the owner.
 * Triggered every morning by pg_cron (supabase/migrations/20261130010000_daily_report_schedule.sql).
 *
 * Secrets (Dashboard → Edge Functions → Secrets):
 *   RESEND_API_KEY      Resend key with sending access
 *   REPORT_EMAIL        where the report goes
 *   DAILY_REPORT_TOKEN  shared with the cron job (Vault: daily_report_token)
 *   RESEND_API_URL      optional, tests only (defaults to Resend's API)
 * Provided by Supabase: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 */
import { createClient } from '@supabase/supabase-js';
import { createReportHandler } from './handler.ts';
import type { ReportSummary } from './report.ts';

const env = (name: string) => Deno.env.get(name)?.trim() || null;

const admin = createClient(env('SUPABASE_URL') ?? '', env('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
  auth: { persistSession: false, autoRefreshToken: false },
});

const resendKey = env('RESEND_API_KEY');
const to = env('REPORT_EMAIL');
const resendUrl = env('RESEND_API_URL') ?? 'https://api.resend.com/emails';

Deno.serve(
  createReportHandler({
    token: env('DAILY_REPORT_TOKEN'),
    siteUrl: 'https://astroverse.digitalverseph.com',

    async loadSummary() {
      const { data, error } = await admin.rpc('report_summary');
      if (error) throw new Error(`report_summary: ${error.code} ${error.message}`);
      return data as ReportSummary;
    },

    send:
      resendKey && to
        ? async ({ subject, html, text }) => {
            const res = await fetch(resendUrl, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${resendKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                from: 'AstroVerse <no-reply@digitalverseph.com>',
                to: [to],
                subject,
                html,
                text,
              }),
            });
            if (!res.ok)
              throw new Error(`resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
          }
        : null,

    log(event, data = {}) {
      // Counts and subjects only — never the recipient address or keys.
      console.log(JSON.stringify({ fn: 'daily-report', event, ...data }));
    },
  }),
);
