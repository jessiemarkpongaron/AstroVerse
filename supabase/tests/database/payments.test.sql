-- Paid AI readings: request → admin review → unlock. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;

select plan(22);

-- Owner (admin) = 0000000a-…-a1, Pia = 0000000b-…-b1, Quin = 0000000b-…-b2
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('0000000a-0000-0000-0000-0000000000a1', 'owner@test.local', '{}', 'authenticated', 'authenticated'),
  ('0000000b-0000-0000-0000-0000000000b1', 'pia@test.local', '{}', 'authenticated', 'authenticated'),
  ('0000000b-0000-0000-0000-0000000000b2', 'quin@test.local', '{}', 'authenticated', 'authenticated');
insert into public.admins (user_id) values ('0000000a-0000-0000-0000-0000000000a1');
insert into public.charts (id, user_id, label, birth_date, time_accuracy, place_name, lat, lon, tz, is_self) values
  ('c0000000-0000-0000-0000-0000000000b1', '0000000b-0000-0000-0000-0000000000b1', 'Me', '1990-05-31', 'unknown', 'Manila', 14.6, 121, 'Asia/Manila', true),
  ('c0000000-0000-0000-0000-0000000000b2', '0000000b-0000-0000-0000-0000000000b2', 'Me', '1991-01-01', 'unknown', 'Cebu', 10.3, 123.9, 'Asia/Manila', true),
  ('c0000000-0000-0000-0000-0000000000a1', '0000000a-0000-0000-0000-0000000000a1', 'Me', '1985-02-02', 'unknown', 'Davao', 7.1, 125.6, 'Asia/Manila', true);

-- ---------------------------------------------------------------- anon
set local role anon;
select throws_ok($$ select public.request_reading_unlock('c0000000-0000-0000-0000-0000000000b1', '1234567890123') $$,
  '42501', null, 'anon cannot request an unlock');
select is(public.ai_reading_price(), 99, 'anyone can read the price');
reset role;

-- ---------------------------------------------------------------- Pia
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"0000000b-0000-0000-0000-0000000000b1","role":"authenticated"}', true);

select throws_ok($$ insert into public.payments (user_id, chart_id, amount_pesos, reference, status)
  values ('0000000b-0000-0000-0000-0000000000b1', 'c0000000-0000-0000-0000-0000000000b1', 1, 'ABC123', 'approved') $$,
  '42501', null, 'Pia cannot insert a payment directly (e.g. pre-approved or ₱1)');
select throws_ok($$ select public.request_reading_unlock('c0000000-0000-0000-0000-0000000000b2', '1234567890123') $$,
  'P0002', 'chart not found', 'Pia cannot pay for Quin''s chart');
select throws_ok($$ select public.request_reading_unlock('c0000000-0000-0000-0000-0000000000b1', '12-3') $$,
  '22023', 'invalid reference', 'a too-short reference is rejected');
select lives_ok($$ select public.request_reading_unlock('c0000000-0000-0000-0000-0000000000b1', ' 1234 5678 90123 ') $$,
  'Pia submits a reference (spaces allowed)');
select is((select row(reference, amount_pesos, status)::text from public.payments where chart_id = 'c0000000-0000-0000-0000-0000000000b1'),
  row('1234567890123', 99, 'pending')::text, 'stored cleaned, at the server price, pending');
select throws_ok($$ select public.request_reading_unlock('c0000000-0000-0000-0000-0000000000b1', '9999999999999') $$,
  '23505', 'already requested', 'one open request per chart');
select throws_ok($$ update public.payments set status = 'approved' $$, '42501', null, 'Pia cannot approve her own payment');
select throws_ok($$ select public.admin_review_payment((select id from public.payments limit 1), true) $$,
  '42501', 'admins only', 'Pia cannot use the admin review');
select throws_ok($$ select * from public.admin_list_payments() $$, '42501', 'admins only', 'Pia cannot list payments');
reset role;

-- ---------------------------------------------------------------- Quin reuses Pia's reference
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"0000000b-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select throws_ok($$ select public.request_reading_unlock('c0000000-0000-0000-0000-0000000000b2', '1234567890123') $$,
  '23505', 'reference already used', 'a reference number can be used only once');
select is((select count(*)::int from public.payments), 0, 'Quin sees none of Pia''s payments');
reset role;

-- ---------------------------------------------------------------- unlock check (service role)
select is(public.ai_reading_unlocked('0000000b-0000-0000-0000-0000000000b1', 'c0000000-0000-0000-0000-0000000000b1'),
  false, 'pending does not unlock');
select is(public.ai_reading_unlocked('0000000a-0000-0000-0000-0000000000a1', 'c0000000-0000-0000-0000-0000000000a1'),
  true, 'admins are always unlocked');

-- ---------------------------------------------------------------- the owner reviews
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"0000000a-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select row(email, reference, amount_pesos)::text from public.admin_list_payments('pending')),
  row('pia@test.local', '1234567890123', 99)::text, 'the owner sees the pending payment with email and reference');
select is((public.admin_stats() ->> 'pending_payments')::int, 1, 'stats count pending payments');
select lives_ok($$ select public.admin_review_payment((select id from public.admin_list_payments('pending') limit 1), true) $$,
  'the owner approves it');
select throws_ok($$ select public.admin_review_payment((select id from public.admin_list_payments('approved') limit 1), false) $$,
  'P0002', null, 'an approved payment cannot be reviewed again');
select is((public.admin_stats() ->> 'revenue_pesos')::int, 99, 'revenue counts approved payments');
reset role;

select is(public.ai_reading_unlocked('0000000b-0000-0000-0000-0000000000b1', 'c0000000-0000-0000-0000-0000000000b1'),
  true, 'approved payment unlocks Pia''s chart');
select is(public.ai_reading_unlocked('0000000b-0000-0000-0000-0000000000b2', 'c0000000-0000-0000-0000-0000000000b2'),
  false, 'Quin''s chart stays locked');

select * from finish();
rollback;
