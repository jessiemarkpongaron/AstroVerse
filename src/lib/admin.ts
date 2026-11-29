import type { AppSupabaseClient } from './supabase.ts';

/**
 * Owner admin page data (supabase/migrations/20261129000000_admin.sql). Every function checks
 * on the server that the caller is listed in public.admins; nothing here grants access.
 * Account metadata and chart counts only, never birth details.
 */
export interface AdminStats {
  users: number;
  new_7d: number;
  new_30d: number;
  active_7d: number;
  banned: number;
  charts: number;
  readings: number;
  pending_payments: number;
  paid_readings: number;
  revenue_pesos: number;
  signups_by_day: { day: string; count: number }[];
}

export interface AdminUser {
  id: string;
  email: string;
  provider: string;
  created_at: string;
  last_sign_in_at: string | null;
  banned: boolean;
  is_admin: boolean;
  charts: number;
}

export const ADMIN_PAGE_SIZE = 50;

export class AdminError extends Error {
  override name = 'AdminError';
}

function fail(error: { code?: string; message?: string }): never {
  if (error.code === '42501') {
    if (error.message?.includes('admin')) {
      throw new AdminError(
        error.message.includes('cannot')
          ? 'Admin accounts can’t be banned or deleted here.'
          : 'This page is for AstroVerse admins only.',
      );
    }
    throw new AdminError('Please sign in again.');
  }
  if (error.code === 'P0002') throw new AdminError('That user no longer exists.');
  throw new AdminError('We couldn’t reach the server. Please try again.');
}

/** False on any error: the page then shows nothing (the server enforces access anyway). */
export async function isAdmin(client: AppSupabaseClient): Promise<boolean> {
  try {
    const { data, error } = await client.rpc('is_admin');
    return !error && data === true;
  } catch {
    return false;
  }
}

export async function adminStats(client: AppSupabaseClient): Promise<AdminStats> {
  const { data, error } = await client.rpc('admin_stats');
  if (error) fail(error);
  return data as unknown as AdminStats;
}

export async function adminListUsers(
  client: AppSupabaseClient,
  search: string,
  page: number,
): Promise<{ users: AdminUser[]; total: number }> {
  const q = search.trim();
  const { data, error } = await client.rpc('admin_list_users', {
    ...(q ? { p_search: q } : {}),
    p_limit: ADMIN_PAGE_SIZE,
    p_offset: page * ADMIN_PAGE_SIZE,
  });
  if (error) fail(error);
  const rows = data ?? [];
  return {
    users: rows.map((r) => ({
      id: r.id,
      email: r.email,
      provider: r.provider,
      created_at: r.created_at,
      last_sign_in_at: r.last_sign_in_at,
      banned: r.banned,
      is_admin: r.is_admin,
      charts: Number(r.charts),
    })),
    total: Number(rows[0]?.total ?? 0),
  };
}

export async function adminSetBanned(
  client: AppSupabaseClient,
  userId: string,
  banned: boolean,
): Promise<void> {
  const { error } = await client.rpc('admin_set_banned', { p_user: userId, p_banned: banned });
  if (error) fail(error);
}

export async function adminDeleteUser(client: AppSupabaseClient, userId: string): Promise<void> {
  const { error } = await client.rpc('admin_delete_user', { p_user: userId });
  if (error) fail(error);
}
