-- Morning report email: every day at 08:00 Philippine time (00:00 UTC) pg_cron asks the
-- daily-report Edge Function to send yesterday's numbers to the owner.
--
-- The function URL and its token live in Supabase Vault (set once, outside git):
--   select vault.create_secret('<function url>', 'daily_report_url');
--   select vault.create_secret('<token>', 'daily_report_token');   -- = DAILY_REPORT_TOKEN secret
-- Until both exist the job does nothing (so local stacks never call production).
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'astroverse-daily-report',
  '0 0 * * *',
  $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'daily_report_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets
                                     where name = 'daily_report_token')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  )
  where exists (select 1 from vault.decrypted_secrets where name = 'daily_report_url')
    and exists (select 1 from vault.decrypted_secrets where name = 'daily_report_token');
  $job$
);
