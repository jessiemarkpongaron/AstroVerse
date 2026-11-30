import { DateTime } from 'luxon';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { DailyReport } from '../components/Admin/DailyReport.tsx';
import { useAuth } from '../hooks/useAuth.ts';
import {
  ADMIN_PAGE_SIZE,
  AdminError,
  adminDeleteUser,
  adminListUsers,
  adminSetBanned,
  adminStats,
  isAdmin,
  type AdminStats,
  type AdminUser,
} from '../lib/admin.ts';
import {
  PaymentError,
  adminListPayments,
  adminReviewPayment,
  type AdminPayment,
} from '../lib/payments.ts';

const fmt = (iso: string | null) =>
  iso ? DateTime.fromISO(iso, { zone: 'Asia/Manila' }).toFormat('MMM d, yyyy') : 'Never';

const chip = 'rounded-full px-2 py-0.5 text-xs font-medium';
const btn = 'min-h-11 rounded-lg border px-4 text-sm';

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 p-3 dark:border-dusk">
      <dt className="text-xs text-slate-600 dark:text-slate-400">{label}</dt>
      <dd className="text-2xl font-bold tabular-nums">{value.toLocaleString('en-PH')}</dd>
    </div>
  );
}

/** Owner dashboard: totals and user management. Server functions enforce admin-only access. */
export function AdminPage() {
  const auth = useAuth();
  const client = auth.status === 'signed-in' ? auth.client : null;
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState<{ user: AdminUser; action: 'ban' | 'delete' } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!client) return;
    try {
      const ok = await isAdmin(client);
      setAllowed(ok);
      if (!ok) return;
      const [s, list, pending] = await Promise.all([
        adminStats(client),
        adminListUsers(client, query, page),
        adminListPayments(client, 'pending'),
      ]);
      setStats(s);
      setPayments(pending);
      setUsers(list.users);
      setTotal(list.total);
      setError('');
    } catch (e) {
      setError(
        e instanceof AdminError || e instanceof PaymentError ? e.message : 'Something went wrong.',
      );
    }
  }, [client, query, page]);

  useEffect(() => {
    // Data fetching; state updates happen after the requests resolve.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (auth.status === 'unavailable') return <Navigate to="/start" replace />;
  if (auth.status === 'signed-out') return <Navigate to="/login" replace />;
  if (auth.status === 'loading' || allowed === null) {
    return <p className="text-center text-sm">{error || 'Loading…'}</p>;
  }
  if (!allowed) {
    return (
      <section className="space-y-2 text-center">
        <h1 className="text-2xl font-bold">Admins only</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          This page is for the AstroVerse team.
        </p>
      </section>
    );
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    setPage(0);
    setQuery(search);
  }

  async function act(user: AdminUser, action: 'ban' | 'unban' | 'delete') {
    if (!client) return;
    setBusy(true);
    try {
      if (action === 'delete') await adminDeleteUser(client, user.id);
      else await adminSetBanned(client, user.id, action === 'ban');
      setNotice(
        action === 'delete'
          ? `Deleted ${user.email}.`
          : action === 'ban'
            ? `Banned ${user.email} and signed them out.`
            : `Unbanned ${user.email}.`,
      );
      setConfirm(null);
      await load();
    } catch (e) {
      setError(e instanceof AdminError ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function review(p: AdminPayment, approve: boolean) {
    if (!client) return;
    setBusy(true);
    try {
      await adminReviewPayment(client, p.id, approve);
      setNotice(
        approve
          ? `Approved ₱${p.amount_pesos} from ${p.email}. Their reading is unlocked.`
          : `Rejected reference ${p.reference}. ${p.email} will be asked to check it.`,
      );
      setRejecting(null);
      await load();
    } catch (e) {
      setError(e instanceof PaymentError ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Accounts and totals. Birth details stay private and are not shown here.
        </p>
        <p>
          <Link to="/how-it-works" className="text-sm text-gold-dark underline dark:text-gold">
            How the site works
          </Link>
        </p>
      </header>

      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100"
        >
          {notice}
        </p>
      )}

      <section aria-labelledby="admin-payments" className="space-y-3">
        <h2 id="admin-payments" className="text-lg font-semibold">
          Payments to check{' '}
          <span className="font-normal text-slate-600 dark:text-slate-400">
            ({payments.length})
          </span>
        </h2>
        {payments.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">No payments waiting.</p>
        ) : (
          <>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Find each reference number in your GCash transaction history and check the amount
              before approving.
            </p>
            <ul className="space-y-3">
              {payments.map((p) => (
                <li
                  key={p.id}
                  className="space-y-2 rounded-xl border border-gold p-3"
                  aria-label={`Payment ${p.reference}`}
                >
                  <p className="text-lg font-semibold tracking-wide break-all tabular-nums">
                    {p.reference}
                  </p>
                  <p className="text-sm">
                    ₱{p.amount_pesos} · {p.email}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Sent{' '}
                    {DateTime.fromISO(p.created_at, { zone: 'Asia/Manila' }).toFormat(
                      'MMM d, yyyy h:mm a',
                    )}
                  </p>
                  {rejecting === p.id ? (
                    <div
                      role="alertdialog"
                      aria-label={`Reject ${p.reference}?`}
                      className="space-y-2 rounded-lg bg-red-50 p-3 text-sm dark:bg-red-950/40"
                    >
                      <p>Reject this payment? The user is asked to check the reference number.</p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void review(p, false)}
                          className="min-h-11 rounded-lg bg-red-700 px-4 font-semibold text-white disabled:opacity-60"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setRejecting(null)}
                          className={`${btn} border-slate-300 dark:border-dusk`}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void review(p, true)}
                        aria-label={`Approve ${p.reference}`}
                        className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white disabled:opacity-60"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setRejecting(p.id)}
                        aria-label={`Reject ${p.reference}`}
                        className={`${btn} border-slate-300 dark:border-dusk`}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {stats && (
        <section aria-labelledby="admin-totals" className="space-y-3">
          <h2 id="admin-totals" className="text-lg font-semibold">
            Totals
          </h2>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label="Users" value={stats.users} />
            <Stat label="New this week" value={stats.new_7d} />
            <Stat label="New in 30 days" value={stats.new_30d} />
            <Stat label="Signed in this week" value={stats.active_7d} />
            <Stat label="Saved charts" value={stats.charts} />
            <Stat label="Banned" value={stats.banned} />
            <Stat label="Paid readings" value={stats.paid_readings} />
            <Stat label="Revenue (₱)" value={stats.revenue_pesos} />
          </dl>
          {stats.signups_by_day.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer font-medium">Sign-ups by day (30 days)</summary>
              <table className="mt-2 w-full text-left">
                <thead>
                  <tr className="text-xs text-slate-600 dark:text-slate-400">
                    <th className="py-1 font-medium">Day</th>
                    <th className="py-1 text-right font-medium">Sign-ups</th>
                  </tr>
                </thead>
                <tbody>
                  {[...stats.signups_by_day].reverse().map((d) => (
                    <tr key={d.day} className="border-t border-slate-100 dark:border-dusk">
                      <td className="py-1">{fmt(d.day)}</td>
                      <td className="py-1 text-right tabular-nums">{d.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
        </section>
      )}

      {client && <DailyReport client={client} />}

      <section aria-labelledby="admin-users" className="space-y-3">
        <h2 id="admin-users" className="text-lg font-semibold">
          Users <span className="font-normal text-slate-600 dark:text-slate-400">({total})</span>
        </h2>
        <form onSubmit={onSearch} role="search" className="flex gap-2">
          <label htmlFor="admin-search" className="sr-only">
            Search by email
          </label>
          <input
            id="admin-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email"
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-transparent px-3 dark:border-dusk"
          />
          <button type="submit" className={`${btn} border-slate-300 dark:border-dusk`}>
            Search
          </button>
        </form>

        {users?.length === 0 && <p className="text-sm">No users found.</p>}
        <ul className="space-y-3">
          {users?.map((u) => (
            <li
              key={u.id}
              className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-dusk"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="font-medium break-all">{u.email}</h3>
                <span className={`${chip} bg-slate-100 dark:bg-dusk`}>
                  {u.provider === 'google' ? 'Google' : 'Email'}
                </span>
                {u.is_admin && <span className={`${chip} bg-gold/20`}>Admin</span>}
                {u.banned && (
                  <span
                    className={`${chip} bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200`}
                  >
                    Banned
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Joined {fmt(u.created_at)} · Last sign-in {fmt(u.last_sign_in_at)} · {u.charts}{' '}
                {u.charts === 1 ? 'chart' : 'charts'}
              </p>
              {!u.is_admin &&
                (confirm?.user.id === u.id ? (
                  <div
                    role="alertdialog"
                    aria-label={
                      confirm.action === 'delete' ? `Delete ${u.email}?` : `Ban ${u.email}?`
                    }
                    className="space-y-2 rounded-lg bg-red-50 p-3 text-sm dark:bg-red-950/40"
                  >
                    <p>
                      {confirm.action === 'delete'
                        ? 'Delete this account and all its charts and readings? This can’t be undone.'
                        : 'Ban this account? They are signed out and can’t sign in until you unban them.'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void act(u, confirm.action)}
                        className="min-h-11 rounded-lg bg-red-700 px-4 font-semibold text-white disabled:opacity-60"
                      >
                        {confirm.action === 'delete' ? 'Delete' : 'Ban'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirm(null)}
                        className={`${btn} border-slate-300 dark:border-dusk`}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {u.banned ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void act(u, 'unban')}
                        aria-label={`Unban ${u.email}`}
                        className={`${btn} border-slate-300 dark:border-dusk`}
                      >
                        Unban
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirm({ user: u, action: 'ban' })}
                        aria-label={`Ban ${u.email}`}
                        className={`${btn} border-slate-300 dark:border-dusk`}
                      >
                        Ban
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirm({ user: u, action: 'delete' })}
                      aria-label={`Delete ${u.email}`}
                      className={`${btn} border-red-700 text-red-700 dark:border-red-400 dark:text-red-400`}
                    >
                      Delete
                    </button>
                  </div>
                ))}
            </li>
          ))}
        </ul>

        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center justify-between gap-2 text-sm">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              className={`${btn} border-slate-300 disabled:opacity-40 dark:border-dusk`}
            >
              Previous
            </button>
            <span>
              Page {page + 1} of {pages}
            </span>
            <button
              type="button"
              disabled={page + 1 >= pages}
              onClick={() => setPage(page + 1)}
              className={`${btn} border-slate-300 disabled:opacity-40 dark:border-dusk`}
            >
              Next
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}
