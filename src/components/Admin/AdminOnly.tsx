import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from '../../hooks/useAuth.ts';
import { isAdmin } from '../../lib/admin.ts';

/**
 * Shows its children only to signed-in admins. A visibility gate for team-only pages that hold
 * no private data; anything sensitive must still be checked by the server (require_admin()).
 */
export function AdminOnly({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const client = auth.status === 'signed-in' ? auth.client : null;
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    if (!client) return;
    let live = true;
    void isAdmin(client).then((ok) => {
      if (live) setAllowed(ok);
    });
    return () => {
      live = false;
    };
  }, [client]);

  if (auth.status === 'unavailable') return <Navigate to="/start" replace />;
  if (auth.status === 'signed-out') return <Navigate to="/login" replace />;
  if (auth.status === 'loading' || allowed === null) {
    return <p className="text-center text-sm">Loading…</p>;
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
  return <>{children}</>;
}
