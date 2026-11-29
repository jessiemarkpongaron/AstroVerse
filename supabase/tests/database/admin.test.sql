-- Admin functions: only listed admins can use them; no birth data; admins are protected.
-- Run: npx supabase test db   (requires the local stack: npx supabase start)
begin;
create extension if not exists pgtap with schema extensions;

select plan(20);

-- Ada (admin) = 000000ad-…, Uma (user) = 000000e1-…, Vic (user) = 000000e2-…
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data, aud, role)
values
  ('000000ad-0000-0000-0000-000000000001', 'ada@test.local', '{}', '{"provider":"email"}', 'authenticated', 'authenticated'),
  ('000000e1-0000-0000-0000-000000000002', 'uma_1@test.local', '{}', '{"provider":"google"}', 'authenticated', 'authenticated'),
  ('000000e2-0000-0000-0000-000000000003', 'vic@test.local', '{}', '{"provider":"email"}', 'authenticated', 'authenticated');
insert into public.admins (user_id) values ('000000ad-0000-0000-0000-000000000001');
insert into public.charts (user_id, label, birth_date, time_accuracy, place_name, lat, lon, tz, is_self)
values ('000000e1-0000-0000-0000-000000000002', 'Me', '1990-05-31', 'unknown', 'Manila', 14.6, 121, 'Asia/Manila', true);

-- ---------------------------------------------------------------- anon
set local role anon;
select throws_ok($$ select public.admin_stats() $$, '42501', null, 'anon cannot call admin_stats');
select throws_ok($$ select public.is_admin() $$, '42501', null, 'anon cannot call is_admin');
reset role;

-- ---------------------------------------------------------------- a normal user (Uma)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"000000e1-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is(public.is_admin(), false, 'Uma is not an admin');
select throws_ok($$ select public.admin_stats() $$, '42501', 'admins only', 'Uma cannot read stats');
select throws_ok($$ select * from public.admin_list_users() $$, '42501', 'admins only', 'Uma cannot list users');
select throws_ok($$ select public.admin_delete_user('000000e2-0000-0000-0000-000000000003') $$, '42501', 'admins only', 'Uma cannot delete users');
select throws_ok($$ select public.admin_set_banned('000000e2-0000-0000-0000-000000000003', true) $$, '42501', 'admins only', 'Uma cannot ban users');
select throws_ok($$ insert into public.admins (user_id) values ('000000e1-0000-0000-0000-000000000002') $$, '42501', null, 'Uma cannot make herself admin');
select throws_ok($$ select public.require_admin() $$, '42501', null, 'require_admin is not callable directly');
reset role;

-- ---------------------------------------------------------------- the admin (Ada)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"000000ad-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is(public.is_admin(), true, 'Ada is an admin');
select ok((public.admin_stats() ->> 'users')::int >= 3, 'Ada sees the user total');
select is(
  (select row(email, provider, charts, banned, total)::text from public.admin_list_users('uma_1')),
  row('uma_1@test.local', 'google', 1::bigint, false, 1::bigint)::text,
  'search by email finds Uma with provider, chart count and status');
select is((select count(*)::int from public.admin_list_users('vi_')), 0,
  'underscore in the search is literal, not a wildcard');
select ok(
  not exists (
    select 1 from unnest(array['birth_date', 'birth_time', 'place_name', 'lat', 'lon']) col
    where col = any (
      select unnest(proargnames) from pg_proc where proname = 'admin_list_users'
    )
  ), 'admin_list_users returns no birth-data columns');

select lives_ok($$ select public.admin_set_banned('000000e1-0000-0000-0000-000000000002', true) $$, 'Ada can ban Uma');
select is((select banned from public.admin_list_users('uma_1')), true, 'Uma shows as banned');
select throws_ok($$ select public.admin_set_banned('000000ad-0000-0000-0000-000000000001', true) $$, '42501', 'cannot ban an admin', 'admins cannot be banned');
select throws_ok($$ select public.admin_delete_user('000000ad-0000-0000-0000-000000000001') $$, '42501', 'cannot delete an admin', 'admins cannot be deleted (not even themselves)');
select lives_ok($$ select public.admin_delete_user('000000e1-0000-0000-0000-000000000002') $$, 'Ada can delete Uma');
reset role;
select is((select count(*)::int from public.charts where user_id = '000000e1-0000-0000-0000-000000000002'),
  0, 'Uma''s charts went with her');

select * from finish();
rollback;
