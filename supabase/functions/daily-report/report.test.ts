import { createReportHandler, type ReportDeps } from './handler.ts';
import { buildReportEmail, formatDay, type DayRow, type ReportSummary } from './report.ts';

const day = (d: string, v = 0): DayRow => ({
  day: d,
  signups: v,
  charts: v,
  ai_readings: v,
  payments_sent: v,
  payments_approved: v,
  revenue_pesos: v * 99,
});

const summary = (pending = 0): ReportSummary => ({
  days: [
    day('2026-11-30', 5), // today so far: must not count
    day('2026-11-29', 2),
    day('2026-11-28', 1),
    ...['27', '26', '25', '24', '23', '22'].map((d) => day(`2026-11-${d}`)),
  ],
  pending_payments: pending,
  users_total: 1234,
});

describe('buildReportEmail', () => {
  it('reports yesterday and the 7 days before today, not today', () => {
    const { subject, text, html } = buildReportEmail(summary(), 'https://example.test');
    expect(subject).toBe('AstroVerse daily report · Sun, Nov 29');
    expect(text).toContain('Sign-ups: 2 / 3');
    expect(text).toContain('Revenue (₱): 198 / 297');
    expect(text).toContain('Users in total: 1,234');
    expect(text).toContain('No payments are waiting for approval.');
    expect(html).toContain('href="https://example.test/admin"');
  });

  it('puts waiting payments in the subject', () => {
    expect(buildReportEmail(summary(1), 'x').subject).toBe(
      'AstroVerse · Sun, Nov 29 · 1 payment to check',
    );
    const { subject, text } = buildReportEmail(summary(3), 'x');
    expect(subject).toContain('3 payments to check');
    expect(text).toContain('3 payments are waiting for your approval.');
  });

  it('formats calendar days without a time-zone shift', () => {
    expect(formatDay('2026-11-29')).toBe('Sun, Nov 29');
    expect(formatDay('2027-01-01')).toBe('Fri, Jan 1');
  });
});

describe('daily-report handler', () => {
  const deps = (over: Partial<ReportDeps> = {}): ReportDeps => ({
    token: 'secret-token',
    siteUrl: 'https://example.test',
    loadSummary: vi.fn(async () => summary(1)),
    send: vi.fn(async () => {}),
    log: vi.fn(),
    ...over,
  });
  const post = (auth?: string) =>
    new Request('http://x/daily-report', {
      method: 'POST',
      headers: auth ? { Authorization: auth } : {},
    });

  it('sends the email with the right token', async () => {
    const d = deps();
    const res = await createReportHandler(d)(post('Bearer secret-token'));
    expect(res.status).toBe(200);
    expect(d.send).toHaveBeenCalledWith(
      expect.objectContaining({ subject: 'AstroVerse · Sun, Nov 29 · 1 payment to check' }),
    );
  });

  it('refuses a wrong or missing token, and when no token is configured', async () => {
    for (const [d, auth] of [
      [deps(), 'Bearer nope'],
      [deps(), undefined],
      [deps({ token: null }), 'Bearer '],
    ] as const) {
      const res = await createReportHandler(d)(post(auth));
      expect(res.status).toBe(401);
      expect(d.loadSummary).not.toHaveBeenCalled();
      expect(d.send).not.toHaveBeenCalled();
    }
  });

  it('only accepts POST', async () => {
    const res = await createReportHandler(deps())(new Request('http://x', { method: 'GET' }));
    expect(res.status).toBe(405);
  });

  it('503 when email is not configured; 502 when sending fails', async () => {
    expect(
      (await createReportHandler(deps({ send: null }))(post('Bearer secret-token'))).status,
    ).toBe(503);
    const failing = deps({ send: vi.fn(async () => Promise.reject(new Error('resend 403'))) });
    expect((await createReportHandler(failing)(post('Bearer secret-token'))).status).toBe(502);
    expect(failing.log).toHaveBeenCalledWith('failed', { error: 'Error: resend 403' });
  });
});
