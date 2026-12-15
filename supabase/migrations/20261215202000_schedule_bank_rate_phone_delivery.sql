-- Project Cron uses UTC. 06:30/06:40 UTC are 09:30/09:40 in Istanbul.
-- A second delivery attempt does not repeat already delivered alerts.
select cron.schedule(
  'send-bank-rate-phone-alerts',
  '30,40 6 * * *',
  $cron$
  select net.http_post(
    url := 'https://zlvezpwheycdvzsszrqu.supabase.co/functions/v1/send-bank-rate-alerts',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name='cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $cron$
);
