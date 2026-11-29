#!/usr/bin/env bash
# One-time setup for the morning report email (run in your own terminal, from the project root).
# Creates a random token, stores it as the DAILY_REPORT_TOKEN function secret and, with the
# function URL, in Supabase Vault for the 8 AM pg_cron job, then sends one test email.
# The token is never printed. Running it is your confirmation (--yes) for these production changes.
set -euo pipefail
REF=gvnaqtxohqrblmxmyofs
URL="https://$REF.supabase.co/functions/v1/daily-report"
TOKEN=$(openssl rand -hex 32)

npx supabase secrets set "DAILY_REPORT_TOKEN=$TOKEN" --project-ref "$REF" --yes >/dev/null
echo "✓ DAILY_REPORT_TOKEN secret set"

# Replace any earlier values, then store the current ones.
npx supabase db query --linked --yes "
  delete from vault.secrets where name in ('daily_report_url', 'daily_report_token');
  select vault.create_secret('$URL', 'daily_report_url');
  select vault.create_secret('$TOKEN', 'daily_report_token');
" >/dev/null
unset TOKEN
echo "✓ Vault entries saved"

# Give the function a moment to pick up the new secret, then run the 8 AM job once now.
sleep 15
npx supabase db query --linked --yes "
  do \$\$ begin
    execute (select command from cron.job where jobname = 'astroverse-daily-report');
  end \$\$;
" >/dev/null
echo "✓ Test report requested. Check your REPORT_EMAIL inbox (and spam) in a minute."
