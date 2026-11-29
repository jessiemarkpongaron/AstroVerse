-- admin_daily_report: admins only, Philippine days, correct counts. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;

select plan(11);

insert into auth.users (id, email, raw_user_meta_data, aud, role, created_at) values
  ('000000d1-0000-0000-0000-000000000001', 'boss@test.local', '{}', 'authenticated', 'authenticated', now() - interval '10 days'),
  ('000000d1-0000-0000-0000-000000000002', 'rae@test.local', '{}', 'authenticated', 'authenticated', now() - interval '10 days');
insert into public.admins (user_id) values ('000000d1-0000-0000-0000-000000000001');

-- Yesterday (Philippine time), at noon Manila: one chart, one reading, one approved ₱99 payment.
create temp table t as
  select (((now() at time zone 'Asia/Manila')::date - 1) + time '12:00') at time zone 'Asia/Manila' as yesterday_noon;
insert into public.charts (id, user_id, label, birth_date, time_accuracy, place_name, lat, lon, tz, is_self, created_at)
select 'c00000d1-0000-0000-0000-000000000001', '000000d1-0000-0000-0000-000000000002', 'Me', '1990-05-31',
       'unknown', 'Manila', 14.6, 121, 'Asia/Manila', true, yesterday_noon from t;
insert into public.readings (chart_id, kind, input_hash, content, model, prompt_version, created_at)
select 'c00000d1-0000-0000-0000-000000000001', 'natal', repeat('b', 64), '{}', 'test', 'v1', yesterday_noon from t;
insert into public.payments (user_id, chart_id, amount_pesos, reference, status, created_at, reviewed_at)
select '000000d1-0000-0000-0000-000000000002', 'c00000d1-0000-0000-0000-000000000001', 99, 'DAILY12345', 'approved',
       yesterday_noon, yesterday_noon + interval '1 hour' from t;

-- ---------------------------------------------------------------- non-admin
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"000000d1-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok($$ select * from public.admin_daily_report(7) $$, '42501', 'admins only', 'non-admins are refused');
reset role;

set local role anon;
select throws_ok($$ select * from public.admin_daily_report(7) $$, '42501', null, 'anon is refused');
reset role;

-- ---------------------------------------------------------------- admin
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"000000d1-0000-0000-0000-000000000001","role":"authenticated"}', true);

select is((select count(*)::int from public.admin_daily_report(7)), 7, '7 days → 7 rows');
select is((select count(*)::int from public.admin_daily_report(500)), 90, 'capped at 90 days');
select is((select day from public.admin_daily_report(7) limit 1), (now() at time zone 'Asia/Manila')::date,
  'newest first, starting today (Philippine time)');
select is(
  (select row(charts, ai_readings, payments_sent, payments_approved, revenue_pesos)::text
   from public.admin_daily_report(7) where day = (now() at time zone 'Asia/Manila')::date - 1),
  row(1::bigint, 1::bigint, 1::bigint, 1::bigint, 99::bigint)::text,
  'yesterday: 1 chart, 1 AI reading, 1 payment sent and approved, ₱99');
select is(
  (select sum(signups)::int from public.admin_daily_report(30)
   where day = (now() at time zone 'Asia/Manila')::date - 10), 2, 'sign-ups land on their day');
select is(
  (select sum(revenue_pesos)::int from public.admin_daily_report(7)
   where day = (now() at time zone 'Asia/Manila')::date), 0, 'nothing today');
reset role;

-- The morning email's numbers are service-role only.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"000000d1-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok($$ select public.report_summary() $$, '42501', null,
  'report_summary is not callable from the browser, even by admins');
reset role;
select is((select json_array_length(public.report_summary() -> 'days')), 8, 'report_summary has 8 days');
select is((select schedule from cron.job where jobname = 'astroverse-daily-report'), '0 0 * * *',
  'the report runs daily at 00:00 UTC (08:00 Philippine time)');

select * from finish();
rollback;
