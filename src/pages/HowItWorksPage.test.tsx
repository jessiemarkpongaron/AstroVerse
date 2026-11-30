// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { renderApp, signedIn, signedOut } from '../test/fakeAuth.tsx';

const admin = vi.hoisted(() => ({
  isAdmin: vi.fn(),
  adminStats: vi.fn(),
  adminListUsers: vi.fn(),
  adminDailyReport: vi.fn(),
}));
vi.mock('../lib/admin.ts', async (orig) => ({
  ...(await orig<typeof import('../lib/admin.ts')>()),
  ...admin,
}));
const pay = vi.hoisted(() => ({ adminListPayments: vi.fn() }));
vi.mock('../lib/payments.ts', async (orig) => ({
  ...(await orig<typeof import('../lib/payments.ts')>()),
  ...pay,
}));

beforeEach(() => {
  vi.clearAllMocks();
  admin.isAdmin.mockResolvedValue(true);
  admin.adminStats.mockResolvedValue({
    users: 1,
    new_7d: 0,
    new_30d: 0,
    active_7d: 0,
    banned: 0,
    charts: 0,
    readings: 0,
    pending_payments: 0,
    paid_readings: 0,
    revenue_pesos: 0,
    signups_by_day: [],
  });
  admin.adminListUsers.mockResolvedValue({ users: [], total: 0 });
  admin.adminDailyReport.mockResolvedValue([]);
  pay.adminListPayments.mockResolvedValue([]);
});

describe('HowItWorksPage', () => {
  it('signed out → login; non-admins see Admins only', async () => {
    const { unmount } = render(renderApp(signedOut(), '/how-it-works'));
    expect(screen.getByRole('heading', { name: 'Welcome to AstroVerse' })).toBeInTheDocument();
    unmount();
    admin.isAdmin.mockResolvedValue(false);
    render(renderApp(signedIn(), '/how-it-works'));
    expect(await screen.findByRole('heading', { name: 'Admins only' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'How the site works' })).toBeNull();
  });

  it('admins reach the guide from the admin page', async () => {
    render(renderApp(signedIn(), '/admin'));
    fireEvent.click(await screen.findByRole('link', { name: 'How the site works' }));
    expect(await screen.findByRole('heading', { name: 'How the site works' })).toBeInTheDocument();
    for (const name of [
      'The visitor journey',
      'Top bar (every page)',
      'Getting a chart',
      'Reading pages',
      'Account pages',
      'Footer (every page)',
      'Free vs ₱99',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: '← Admin' })).toHaveAttribute('href', '/admin');
  });
});
