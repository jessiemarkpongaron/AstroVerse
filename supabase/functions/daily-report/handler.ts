/**
 * daily-report request handling, independent of Deno so it can be unit-tested. index.ts wires
 * the real dependencies. Called by pg_cron (POST with the shared token), never by browsers.
 */
import { buildReportEmail, type ReportSummary } from './report.ts';

export interface ReportDeps {
  /** DAILY_REPORT_TOKEN; null when not configured (every request is refused). */
  token: string | null;
  siteUrl: string;
  loadSummary(): Promise<ReportSummary>;
  /** Sends the email; throws on failure. Null when RESEND_API_KEY / REPORT_EMAIL are missing. */
  send: ((email: { subject: string; html: string; text: string }) => Promise<void>) | null;
  log(event: string, data?: Record<string, unknown>): void;
}

/** Constant-time string comparison. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function createReportHandler(deps: ReportDeps): (req: Request) => Promise<Response> {
  const reply = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });

  return async (req) => {
    if (req.method !== 'POST') return reply(405, { ok: false, error: 'method' });
    const auth = req.headers.get('Authorization') ?? '';
    if (!deps.token || !same(auth, `Bearer ${deps.token}`)) {
      deps.log('unauthorized');
      return reply(401, { ok: false, error: 'unauthorized' });
    }
    if (!deps.send) {
      deps.log('not-configured');
      return reply(503, { ok: false, error: 'not-configured' });
    }
    try {
      const email = buildReportEmail(await deps.loadSummary(), deps.siteUrl);
      await deps.send(email);
      deps.log('sent', { subject: email.subject });
      return reply(200, { ok: true, subject: email.subject });
    } catch (err) {
      deps.log('failed', { error: String(err) });
      return reply(502, { ok: false, error: 'failed' });
    }
  };
}
