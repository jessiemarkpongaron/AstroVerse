-- Owner admin page (/admin). Admins are listed in public.admins, which only the database owner
-- can change (SQL Editor): no API role can insert, update or delete rows.
-- The admin functions show account metadata and chart COUNTS only, never birth details.

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- True when the signed-in user is an admin. Safe for anyone to call (reveals only their own status).
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Raises unless the caller is an admin. Used at the top of every admin function.
create function public.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
end;
$$;
revoke execute on function public.require_admin() from public, anon, authenticated;

-- Totals for the dashboard.
create function public.admin_stats()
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
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

-- One page of users, newest first, optionally filtered by part of the email.
create function public.admin_list_users(p_search text default null, p_limit int default 50, p_offset int default 0)
returns table (
  id uuid,
  email text,
  provider text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  banned boolean,
  is_admin boolean,
  charts bigint,
  total bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  select
    u.id,
    u.email::text,
    coalesce(u.raw_app_meta_data ->> 'provider', 'email'),
    u.created_at,
    u.last_sign_in_at,
    coalesce(u.banned_until > now(), false),
    exists (select 1 from public.admins a where a.user_id = u.id),
    (select count(*) from public.charts c where c.user_id = u.id),
    count(*) over ()
  from auth.users u
  where p_search is null or btrim(p_search) = ''
     or u.email ilike '%' || replace(replace(replace(btrim(p_search), '\', '\\'), '%', '\%'), '_', '\_') || '%'
  order by u.created_at desc
  limit least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0);
end;
$$;
revoke execute on function public.admin_list_users(text, int, int) from public, anon;
grant execute on function public.admin_list_users(text, int, int) to authenticated;

-- Ban (signs them out everywhere) or unban a user. Admins can't ban themselves or other admins.
create function public.admin_set_banned(p_user uuid, p_banned boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if exists (select 1 from public.admins where user_id = p_user) then
    raise exception 'cannot ban an admin' using errcode = '42501';
  end if;
  update auth.users
  -- 100 years, not 'infinity': the auth server can't read an infinite timestamp.
  set banned_until = case when p_banned then now() + interval '100 years' else null end
  where id = p_user;
  if not found then
    raise exception 'user not found' using errcode = 'P0002';
  end if;
  if p_banned then
    delete from auth.sessions where user_id = p_user;
  end if;
end;
$$;
revoke execute on function public.admin_set_banned(uuid, boolean) from public, anon;
grant execute on function public.admin_set_banned(uuid, boolean) to authenticated;

-- Delete a user and everything they own (same cascade as delete_my_account). Not admins.
create function public.admin_delete_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if exists (select 1 from public.admins where user_id = p_user) then
    raise exception 'cannot delete an admin' using errcode = '42501';
  end if;
  delete from auth.users where id = p_user;
  if not found then
    raise exception 'user not found' using errcode = 'P0002';
  end if;
end;
$$;
revoke execute on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;
