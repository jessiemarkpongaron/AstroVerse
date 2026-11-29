-- Admin daily report: one row per Philippine day, newest first. Counts only (no personal data).
-- Counts what is still in the database: deleted charts/accounts no longer count on their day.

-- The numbers. Internal: called by admin_daily_report (admins) and report_summary (the
-- daily-report Edge Function, service role). Not callable from the browser.
create function public.report_daily_rows(p_days integer default 30)
returns table (
  day date,
  signups bigint,
  charts bigint,
  ai_readings bigint,
  payments_sent bigint,
  payments_approved bigint,
  revenue_pesos bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  n integer := least(greatest(coalesce(p_days, 30), 1), 90);
  today date := (now() at time zone 'Asia/Manila')::date;
begin
  return query
  with days as (
    select (today - g)::date as d from generate_series(0, n - 1) g
  )
  select
    days.d,
    (select count(*) from auth.users u
      where (u.created_at at time zone 'Asia/Manila')::date = days.d),
    (select count(*) from public.charts c
      where (c.created_at at time zone 'Asia/Manila')::date = days.d),
    (select count(*) from public.readings r
      where (r.created_at at time zone 'Asia/Manila')::date = days.d),
    (select count(*) from public.payments p
      where (p.created_at at time zone 'Asia/Manila')::date = days.d),
    (select count(*) from public.payments p
      where p.status = 'approved' and (p.reviewed_at at time zone 'Asia/Manila')::date = days.d),
    (select coalesce(sum(p.amount_pesos), 0)::bigint from public.payments p
      where p.status = 'approved' and (p.reviewed_at at time zone 'Asia/Manila')::date = days.d)
  from days
  order by days.d desc;
end;
$$;
revoke execute on function public.report_daily_rows(integer) from public, anon, authenticated;
grant execute on function public.report_daily_rows(integer) to service_role;

-- For the admin page.
create function public.admin_daily_report(p_days integer default 30)
returns table (
  day date,
  signups bigint,
  charts bigint,
  ai_readings bigint,
  payments_sent bigint,
  payments_approved bigint,
  revenue_pesos bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query select * from public.report_daily_rows(p_days);
end;
$$;
revoke execute on function public.admin_daily_report(integer) from public, anon;
grant execute on function public.admin_daily_report(integer) to authenticated;

-- For the morning email (service role only): the last 8 days (today + 7 full days), payments
-- waiting for approval, and the user total.
create function public.report_summary()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'days', (select coalesce(json_agg(r order by r.day desc), '[]'::json)
             from public.report_daily_rows(8) r),
    'pending_payments', (select count(*) from public.payments where status = 'pending'),
    'users_total', (select count(*) from auth.users)
  );
$$;
revoke execute on function public.report_summary() from public, anon, authenticated;
grant execute on function public.report_summary() to service_role;
