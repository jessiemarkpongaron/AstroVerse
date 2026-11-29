import { dailyReportCsv } from './admin.ts';

describe('dailyReportCsv', () => {
  it('writes a header and one line per day, dates sortable', () => {
    const csv = dailyReportCsv([
      {
        day: '2026-11-30',
        signups: 1,
        charts: 2,
        ai_readings: 3,
        payments_sent: 4,
        payments_approved: 5,
        revenue_pesos: 495,
      },
    ]);
    expect(csv).toBe(
      'Date,Sign-ups,Charts,AI readings,Payments sent,Approved,Revenue (₱)\n2026-11-30,1,2,3,4,5,495\n',
    );
  });
});
