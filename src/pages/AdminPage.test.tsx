// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { AdminStats, AdminUser } from '../lib/admin.ts';
import { renderApp, signedIn, signedOut } from '../test/fakeAuth.tsx';

const admin = vi.hoisted(() => ({
  isAdmin: vi.fn(),
  adminStats: vi.fn(),
  adminListUsers: vi.fn(),
  adminSetBanned: vi.fn(),
  adminDeleteUser: vi.fn(),
  adminDailyReport: vi.fn(),
}));
vi.mock('../lib/admin.ts', async (orig) => ({
  ...(await orig<typeof import('../lib/admin.ts')>()),
  ...admin,
}));
const pay = vi.hoisted(() => ({ adminListPayments: vi.fn(), adminReviewPayment: vi.fn() }));
vi.mock('../lib/payments.ts', async (orig) => ({
  ...(await orig<typeof import('../lib/payments.ts')>()),
  ...pay,
}));

const stats: AdminStats = {
  users: 12,
  new_7d: 3,
  new_30d: 9,
  active_7d: 5,
  banned: 0,
  charts: 20,
  readings: 0,
  pending_payments: 1,
  paid_readings: 4,
  revenue_pesos: 396,
  signups_by_day: [{ day: '2026-11-28', count: 2 }],
};
const gail: AdminUser = {
  id: 'u-gail',
  email: 'gail@example.com',
  provider: 'google',
  created_at: '2026-11-20T02:00:00Z',
  last_sign_in_at: null,
  banned: false,
  is_admin: false,
  charts: 2,
};
const me: AdminUser = { ...gail, id: 'u-me', email: 'owner@example.com', is_admin: true };

beforeEach(() => {
  vi.clearAllMocks();
  admin.isAdmin.mockResolvedValue(true);
  admin.adminStats.mockResolvedValue(stats);
  admin.adminListUsers.mockResolvedValue({ users: [gail, me], total: 2 });
  admin.adminSetBanned.mockResolvedValue(undefined);
  admin.adminDeleteUser.mockResolvedValue(undefined);
  admin.adminDailyReport.mockImplementation(async (_c: unknown, days: number) =>
    Array.from({ length: days }, (_, i) => ({
      day: `2026-11-${String(30 - i).padStart(2, '0')}`,
      signups: i === 1 ? 3 : 0,
      charts: i === 1 ? 2 : 0,
      ai_readings: 0,
      payments_sent: i === 1 ? 1 : 0,
      payments_approved: i === 1 ? 1 : 0,
      revenue_pesos: i === 1 ? 99 : 0,
    })),
  );
  pay.adminListPayments.mockResolvedValue([]);
  pay.adminReviewPayment.mockResolvedValue(undefined);
});

describe('AdminPage', () => {
  it('signed out → login; non-admins see no data', async () => {
    const { unmount } = render(renderApp(signedOut(), '/admin'));
    expect(screen.getByRole('heading', { name: 'Welcome to AstroVerse' })).toBeInTheDocument();
    unmount();
    admin.isAdmin.mockResolvedValue(false);
    render(renderApp(signedIn(), '/admin'));
    expect(await screen.findByRole('heading', { name: 'Admins only' })).toBeInTheDocument();
    expect(admin.adminStats).not.toHaveBeenCalled();
    expect(admin.adminListUsers).not.toHaveBeenCalled();
  });

  it('shows totals and users, without birth details', async () => {
    render(renderApp(signedIn(), '/admin'));
    const totals = await screen.findByRole('region', { name: 'Totals' });
    expect(within(totals).getByText('Users').nextSibling).toHaveTextContent('12');
    expect(within(totals).getByText('Saved charts').nextSibling).toHaveTextContent('20');
    const item = screen
      .getByRole('heading', { name: 'gail@example.com' })
      .closest('li') as HTMLElement;
    expect(item).toHaveTextContent('Google');
    expect(item).toHaveTextContent('Joined Nov 20, 2026 · Last sign-in Never · 2 charts');
    // Admin accounts have no ban/delete buttons.
    const mine = screen
      .getByRole('heading', { name: 'owner@example.com' })
      .closest('li') as HTMLElement;
    expect(within(mine).queryByRole('button')).toBeNull();
  });

  it('searches by email from the first page', async () => {
    render(renderApp(signedIn(), '/admin'));
    await screen.findByRole('region', { name: 'Totals' });
    fireEvent.change(screen.getByLabelText('Search by email'), { target: { value: 'gail' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() =>
      expect(admin.adminListUsers).toHaveBeenLastCalledWith(expect.anything(), 'gail', 0),
    );
  });

  it('bans after confirming, and deletes after confirming', async () => {
    render(renderApp(signedIn(), '/admin'));
    fireEvent.click(await screen.findByRole('button', { name: 'Ban gail@example.com' }));
    const ban = screen.getByRole('alertdialog', { name: 'Ban gail@example.com?' });
    fireEvent.click(within(ban).getByRole('button', { name: 'Ban' }));
    await waitFor(() =>
      expect(admin.adminSetBanned).toHaveBeenCalledWith(expect.anything(), 'u-gail', true),
    );
    expect(
      await screen.findByText('Banned gail@example.com and signed them out.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete gail@example.com' }));
    const del = screen.getByRole('alertdialog', { name: 'Delete gail@example.com?' });
    expect(del).toHaveTextContent('can’t be undone');
    fireEvent.click(within(del).getByRole('button', { name: 'Cancel' }));
    expect(admin.adminDeleteUser).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete gail@example.com' }));
    fireEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }),
    );
    await waitFor(() =>
      expect(admin.adminDeleteUser).toHaveBeenCalledWith(expect.anything(), 'u-gail'),
    );
  });

  it('unbans a banned user in one tap', async () => {
    admin.adminListUsers.mockResolvedValue({ users: [{ ...gail, banned: true }], total: 1 });
    render(renderApp(signedIn(), '/admin'));
    fireEvent.click(await screen.findByRole('button', { name: 'Unban gail@example.com' }));
    await waitFor(() =>
      expect(admin.adminSetBanned).toHaveBeenCalledWith(expect.anything(), 'u-gail', false),
    );
  });
});

describe('Admin payments', () => {
  const payment = {
    id: 'p-1',
    email: 'gail@example.com',
    reference: '1234567890123',
    amount_pesos: 99,
    status: 'pending' as const,
    created_at: '2026-11-28T02:00:00Z',
  };

  it('lists pending payments and approves one', async () => {
    pay.adminListPayments.mockResolvedValue([payment]);
    render(renderApp(signedIn(), '/admin'));
    const item = await screen.findByRole('listitem', { name: 'Payment 1234567890123' });
    expect(item).toHaveTextContent('₱99 · gail@example.com');
    fireEvent.click(within(item).getByRole('button', { name: 'Approve 1234567890123' }));
    await waitFor(() =>
      expect(pay.adminReviewPayment).toHaveBeenCalledWith(expect.anything(), 'p-1', true),
    );
    expect(await screen.findByText(/Their reading is unlocked/)).toBeInTheDocument();
  });

  it('rejects only after confirming', async () => {
    pay.adminListPayments.mockResolvedValue([payment]);
    render(renderApp(signedIn(), '/admin'));
    fireEvent.click(await screen.findByRole('button', { name: 'Reject 1234567890123' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Reject 1234567890123?' });
    expect(pay.adminReviewPayment).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Reject' }));
    await waitFor(() =>
      expect(pay.adminReviewPayment).toHaveBeenCalledWith(expect.anything(), 'p-1', false),
    );
  });

  it('shows revenue in the totals', async () => {
    render(renderApp(signedIn(), '/admin'));
    const totals = await screen.findByRole('region', { name: 'Totals' });
    expect(within(totals).getByText('Revenue (₱)').nextSibling).toHaveTextContent('396');
    expect(screen.getByText('No payments waiting.')).toBeInTheDocument();
  });
});

describe('Daily report', () => {
  it('shows one row per day with totals, and switches to 30 days', async () => {
    render(renderApp(signedIn(), '/admin'));
    const report = await screen.findByRole('region', { name: 'Daily report' });
    const table = await within(report).findByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(1 + 7 + 1); // header, days, total
    const sat = within(table).getByRole('row', { name: /Sun, Nov 29/ });
    expect(sat).toHaveTextContent('Sun, Nov 29320119');
    const total = within(table).getByRole('row', { name: /Total/ });
    expect(total).toHaveTextContent('Total320119');
    fireEvent.click(within(report).getByRole('button', { name: '30 days' }));
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(1 + 30 + 1));
    expect(admin.adminDailyReport).toHaveBeenLastCalledWith(expect.anything(), 30);
  });
});

describe('My charts admin link', () => {
  it('appears only for admins', async () => {
    const charts = await import('../lib/charts.ts');
    vi.spyOn(charts, 'listCharts').mockResolvedValue([]);
    render(renderApp(signedIn(), '/charts'));
    expect(await screen.findByRole('link', { name: 'Admin dashboard' })).toHaveAttribute(
      'href',
      '/admin',
    );
  });
});
