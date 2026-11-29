/**
 * Morning report email (pure: no Deno, no network). The numbers come from report_summary()
 * (supabase/migrations/20261130000000_admin_daily_report.sql). Counts only, no personal data.
 */
export interface DayRow {
  day: string; // YYYY-MM-DD, Philippine day
  signups: number;
  charts: number;
  ai_readings: number;
  payments_sent: number;
  payments_approved: number;
  revenue_pesos: number;
}

export interface ReportSummary {
  /** Newest first: today (so far), yesterday, then 6 more days. */
  days: DayRow[];
  pending_payments: number;
  users_total: number;
}

const METRICS = [
  ['signups', 'Sign-ups'],
  ['charts', 'Charts saved'],
  ['ai_readings', 'AI readings written'],
  ['payments_sent', 'Payments sent'],
  ['payments_approved', 'Payments approved'],
  ['revenue_pesos', 'Revenue (₱)'],
] as const satisfies readonly (readonly [keyof Omit<DayRow, 'day'>, string])[];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Sun, Nov 29" from "2026-11-29" (calendar date, no time zone involved). */
export function formatDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday}, ${MONTHS[m - 1]} ${d}`;
}

const n = (v: number) => v.toLocaleString('en-US');

const escape = (s: string) =>
  s.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string,
  );

export function buildReportEmail(
  summary: ReportSummary,
  siteUrl: string,
): { subject: string; html: string; text: string } {
  const [, yesterday, ...rest] = summary.days;
  if (!yesterday) throw new Error('report_summary returned fewer than 2 days');
  const week = [yesterday, ...rest].slice(0, 7);
  const weekTotal = (k: (typeof METRICS)[number][0]) => week.reduce((s, r) => s + r[k], 0);
  const adminUrl = `${siteUrl}/admin`;
  const label = formatDay(yesterday.day);

  const subject =
    summary.pending_payments > 0
      ? `AstroVerse · ${label} · ${summary.pending_payments} payment${summary.pending_payments === 1 ? '' : 's'} to check`
      : `AstroVerse daily report · ${label}`;

  const pendingLine =
    summary.pending_payments > 0
      ? `${summary.pending_payments} payment${summary.pending_payments === 1 ? ' is' : 's are'} waiting for your approval.`
      : 'No payments are waiting for approval.';

  const text = [
    `AstroVerse daily report: ${label}`,
    '',
    pendingLine,
    '',
    'Yesterday / last 7 days',
    ...METRICS.map(([k, name]) => `${name}: ${n(yesterday[k])} / ${n(weekTotal(k))}`),
    '',
    `Users in total: ${n(summary.users_total)}`,
    '',
    `Open the admin page: ${adminUrl}`,
  ].join('\n');

  const cell = 'padding:6px 10px;border-bottom:1px solid #e2e8f0;';
  const rows = METRICS.map(
    ([k, name]) =>
      `<tr><td style="${cell}">${escape(name)}</td><td style="${cell}text-align:right;font-weight:600">${n(yesterday[k])}</td><td style="${cell}text-align:right;color:#64748b">${n(weekTotal(k))}</td></tr>`,
  ).join('');
  const html = `<!doctype html><html><body style="margin:0;padding:16px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#1e1b3a">
<div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:20px">
<p style="margin:0 0 4px;color:#b7791f;font-weight:600">✦ AstroVerse</p>
<h1 style="margin:0 0 12px;font-size:20px">Daily report · ${escape(label)}</h1>
<p style="margin:0 0 16px;padding:10px 12px;border-radius:8px;background:${summary.pending_payments > 0 ? '#fef3c7' : '#ecfdf5'}">${escape(pendingLine)}</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">
<thead><tr><th style="${cell}text-align:left;color:#64748b;font-weight:500"></th><th style="${cell}text-align:right;color:#64748b;font-weight:500">Yesterday</th><th style="${cell}text-align:right;color:#64748b;font-weight:500">Last 7 days</th></tr></thead>
<tbody>${rows}</tbody></table>
<p style="margin:16px 0 0;font-size:14px">Users in total: <strong>${n(summary.users_total)}</strong></p>
<p style="margin:20px 0 0"><a href="${escape(adminUrl)}" style="display:inline-block;background:#1e1b3a;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600">Open the admin page</a></p>
<p style="margin:20px 0 0;font-size:12px;color:#64748b">Philippine days. Sent every morning at 8:00 AM.</p>
</div></body></html>`;

  return { subject, html, text };
}
