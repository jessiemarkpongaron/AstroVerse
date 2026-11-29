-- Paid AI readings via the owner's GCash/InstaPay QR, approved by hand on the admin page.
-- One approved payment unlocks AI readings for one chart. The price is set here, never by the
-- browser. Users can read their own payments; all writes go through the functions below.

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  chart_id uuid not null references public.charts (id) on delete cascade,
  product text not null default 'ai-reading' check (product in ('ai-reading')),
  amount_pesos integer not null check (amount_pesos > 0),
  -- GCash / bank reference number as typed by the user (spaces removed, upper-case).
  reference text not null check (reference ~ '^[A-Z0-9]{6,30}$'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index payments_user_idx on public.payments (user_id);
create index payments_chart_idx on public.payments (chart_id);
create index payments_pending_idx on public.payments (created_at) where status = 'pending';
-- A reference number can be used once (a rejected one may be re-entered).
create unique index payments_reference_key on public.payments (reference) where status <> 'rejected';
-- At most one open (pending or approved) payment per chart.
create unique index payments_chart_open_key on public.payments (chart_id) where status <> 'rejected';

alter table public.payments enable row level security;
revoke all on public.payments from anon, authenticated;
grant select on public.payments to authenticated;
create policy "Users read their own payments" on public.payments
  for select to authenticated using (user_id = auth.uid());

-- Current price of one AI reading, in pesos.
create function public.ai_reading_price()
returns integer
language sql
immutable
set search_path = ''
as $$ select 99 $$;
grant execute on function public.ai_reading_price() to anon, authenticated;

-- The user says they paid for `p_chart` with reference `p_reference`. Returns the payment id.
create function public.request_reading_unlock(p_chart uuid, p_reference text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  ref text := upper(regexp_replace(coalesce(p_reference, ''), '[\s-]', '', 'g'));
  new_id uuid;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if not exists (select 1 from public.charts where id = p_chart and user_id = me) then
    raise exception 'chart not found' using errcode = 'P0002';
  end if;
  if ref !~ '^[A-Z0-9]{6,30}$' then
    raise exception 'invalid reference' using errcode = '22023';
  end if;
  if exists (select 1 from public.payments where chart_id = p_chart and status <> 'rejected') then
    raise exception 'already requested' using errcode = '23505', detail = 'chart';
  end if;
  -- Light abuse guard: at most 5 open requests per user.
  if (select count(*) from public.payments where user_id = me and status = 'pending') >= 5 then
    raise exception 'too many pending' using errcode = '54000';
  end if;
  begin
    insert into public.payments (user_id, chart_id, amount_pesos, reference)
    values (me, p_chart, public.ai_reading_price(), ref)
    returning id into new_id;
  exception
    when unique_violation then
      -- A concurrent request for the same chart, or a reference someone already used.
      raise exception 'reference already used' using errcode = '23505', detail = 'reference';
  end;
  return new_id;
end;
$$;
revoke execute on function public.request_reading_unlock(uuid, text) from public, anon;
grant execute on function public.request_reading_unlock(uuid, text) to authenticated;

-- Used by the generate-reading Edge Function (service role): may this user write a new AI
-- reading for this chart? Yes with an approved payment for the chart, or for admins.
create function public.ai_reading_unlocked(p_user uuid, p_chart uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = p_user)
      or exists (select 1 from public.payments
                 where chart_id = p_chart and user_id = p_user and status = 'approved');
$$;
revoke execute on function public.ai_reading_unlocked(uuid, uuid) from public, anon, authenticated;
grant execute on function public.ai_reading_unlocked(uuid, uuid) to service_role;

-- ---------------------------------------------------------------- admin
create function public.admin_list_payments(p_status text default 'pending')
returns table (
  id uuid,
  email text,
  reference text,
  amount_pesos integer,
  status text,
  created_at timestamptz,
  reviewed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  select p.id, u.email::text, p.reference, p.amount_pesos, p.status, p.created_at, p.reviewed_at
  from public.payments p
  join auth.users u on u.id = p.user_id
  where p_status is null or p.status = p_status
  order by p.created_at desc
  limit 200;
end;
$$;
revoke execute on function public.admin_list_payments(text) from public, anon;
grant execute on function public.admin_list_payments(text) to authenticated;

create function public.admin_review_payment(p_payment uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.payments
  set status = case when p_approve then 'approved' else 'rejected' end,
      reviewed_at = now()
  where id = p_payment and status = 'pending';
  if not found then
    raise exception 'payment not found or already reviewed' using errcode = 'P0002';
  end if;
end;
$$;
revoke execute on function public.admin_review_payment(uuid, boolean) from public, anon;
grant execute on function public.admin_review_payment(uuid, boolean) to authenticated;

-- admin_stats gains payment totals.
create or replace function public.admin_stats()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return json_build_object(
    'users', (select count(*) from auth.users),
    'new_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'new_30d', (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'active_7d', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'banned', (select count(*) from auth.users where banned_until > now()),
    'charts', (select count(*) from public.charts),
    'readings', (select count(*) from public.readings),
    'pending_payments', (select count(*) from public.payments where status = 'pending'),
    'paid_readings', (select count(*) from public.payments where status = 'approved'),
    'revenue_pesos', (select coalesce(sum(amount_pesos), 0) from public.payments where status = 'approved'),
    'signups_by_day', (
      select coalesce(json_agg(json_build_object('day', d.day, 'count', d.n) order by d.day), '[]'::json)
      from (
        select (created_at at time zone 'Asia/Manila')::date as day, count(*) as n
        from auth.users
        where created_at > now() - interval '30 days'
        group by 1
      ) d
    )
  );
end;
$$;
