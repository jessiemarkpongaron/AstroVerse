/**
 * Integration test: the daily-report Edge Function on the local stack, with a mock Resend API.
 * Runs only via `npm run test:db` (which serves the functions with test secrets).
 */
import { createServer, type Server } from 'node:http';

const env =
  (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const URL = env.SUPABASE_TEST_URL;
const MOCK_PORT = Number(env.RESEND_MOCK_PORT ?? 0);
const TOKEN = env.DAILY_REPORT_TOKEN;

vi.setConfig({ testTimeout: 60_000 });

describe.skipIf(!URL || !MOCK_PORT || !TOKEN)('daily-report against local Supabase', () => {
  const sent: { auth: string | undefined; body: Record<string, unknown> }[] = [];
  let server: Server;

  beforeAll(async () => {
    server = createServer((req, res) => {
      let body = '';
      req.on('data', (c: Buffer) => (body += c.toString()));
      req.on('end', () => {
        sent.push({ auth: req.headers.authorization, body: JSON.parse(body) });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id: `email_${sent.length}` }));
      });
    });
    await new Promise<void>((resolve) => server.listen(MOCK_PORT, '0.0.0.0', resolve));
  });
  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const call = (auth?: string) =>
    fetch(`${URL}/functions/v1/daily-report`, {
      method: 'POST',
      headers: auth ? { Authorization: auth } : {},
    });

  it('refuses requests without the cron token, and sends nothing', async () => {
    expect((await call()).status).toBe(401);
    expect((await call('Bearer wrong')).status).toBe(401);
    expect(sent).toHaveLength(0);
  });

  it('emails the report to REPORT_EMAIL through Resend', async () => {
    const res = await call(`Bearer ${TOKEN}`);
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    const email = sent[0] as (typeof sent)[number];
    expect(email.auth).toBe('Bearer test-resend-key');
    expect(email.body).toMatchObject({
      from: 'AstroVerse <no-reply@digitalverseph.com>',
      to: ['owner@test.local'],
    });
    expect(String(email.body.subject)).toMatch(/^AstroVerse/);
    expect(String(email.body.text)).toContain('Users in total:');
    expect(String(email.body.html)).toContain('https://astroverse.digitalverseph.com/admin');
  });
});
