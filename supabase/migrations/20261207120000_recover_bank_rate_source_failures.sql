-- Fibabanka removed the two legacy Kiraz paths. The new official page
-- contains both the TL welcome table and the separate funded tier table.
update public.bank_sources s
set source_url = 'https://www.fibabanka.com.tr/mevduat/kiraz-hesap-hos-geldin-faizi'
from public.banks b
where s.bank_id = b.id
  and b.name in ('Fibabanka Kiraz Hoş Geldin', 'Fibabanka Fonlu Kiraz')
  and s.source_url in (
    'https://www.fibabanka.com.tr/mevduat/kiraz-hesap',
    'https://www.fibabanka.com.tr/mevduat/kiraz-hesap?tab=5'
  );

-- The existing 09:10 schedule used to consider a partially failed primary
-- run sufficient. Retry once when an automatic source did not verify.
create or replace function public.decide_retry_run(p_now timestamptz default now())
returns table(action text, run_id uuid, reason text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_day date := (p_now at time zone 'Europe/Istanbul')::date;
  v_primary public.rate_check_runs;
  v_id uuid := gen_random_uuid();
  v_reason text;
  v_should_run boolean := false;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Planlı tekrar yalnızca kontrol servisine açıktır.';
  end if;
  if not pg_try_advisory_xact_lock(hashtext('check-bank-rates-retry-decision')) then
    v_reason := 'concurrent_call_in_progress';
  elsif exists (
    select 1 from public.rate_check_runs r
    where r.triggered_by='retry' and not r.dry_run and not r.is_test and r.status<>'skipped' and r.started_at<=p_now
      and (r.started_at at time zone 'Europe/Istanbul')::date=v_day
  ) then
    v_reason := 'retry_already_ran_today';
  else
    select r.* into v_primary from public.rate_check_runs r
    where r.triggered_by='cron' and not r.dry_run and not r.is_test and r.started_at<=p_now
      and (r.started_at at time zone 'Europe/Istanbul')::date=v_day
    order by r.started_at desc limit 1;

    if v_primary.id is null then
      v_reason := 'primary_run_missing';
      v_should_run := true;
    elsif v_primary.status='failure' then
      v_reason := 'primary_run_failed';
      v_should_run := true;
    elsif v_primary.status='running' and v_primary.started_at > p_now - interval '5 minutes' then
      v_reason := 'primary_run_still_recent';
    elsif coalesce(v_primary.sources_checked,0)=0 then
      v_reason := 'primary_run_checked_zero_products';
      v_should_run := true;
    elsif coalesce(v_primary.sources_unreachable,0)>0 or exists (
      select 1 from public.rate_check_findings f
      where f.run_id=v_primary.id and f.finding_type in ('unreachable','parse_error')
    ) then
      v_reason := 'primary_run_has_unverified_sources';
      v_should_run := true;
    elsif v_primary.status='success' or (v_primary.status='partial_failure' and exists (
      select 1 from public.rate_check_findings f
      where f.run_id=v_primary.id and f.finding_type='manual_required'
    )) then
      v_reason := 'primary_run_already_completed';
    else
      v_reason := 'primary_run_unexpected_state';
      v_should_run := true;
    end if;
  end if;

  insert into public.rate_check_runs
    (id,status,triggered_by,dry_run,sources_checked,retry_reason,notes,started_at,finished_at,duration_ms)
  values (v_id,case when v_should_run then 'running' else 'skipped' end,'retry',false,0,v_reason,
    format('Planlı tekrar; gerekçe: %s.',v_reason),p_now,
    case when not v_should_run then p_now end,case when not v_should_run then 0 end);
  return query select case when v_should_run then 'run' else 'skip' end,v_id,v_reason;
end;
$$;
revoke all on function public.decide_retry_run(timestamptz) from public,anon,authenticated;
grant execute on function public.decide_retry_run(timestamptz) to service_role;
