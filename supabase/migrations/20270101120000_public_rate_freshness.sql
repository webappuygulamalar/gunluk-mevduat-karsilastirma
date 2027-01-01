-- Public, read-only freshness indicator. Never expose run logs or source details.
create or replace function public.public_rate_freshness()
returns table (product text, verified boolean)
language sql stable security definer
set search_path = pg_catalog, pg_temp
as $$
  with cycle as (
    -- Until the normal check + retry window has elapsed, yesterday's
    -- result still applies. A newer completed result always takes precedence.
    select (((now() at time zone 'Europe/Istanbul') - interval '9 hours 20 minutes')::date
      + time '09:00') at time zone 'Europe/Istanbul' as since
  ), latest as (
    select r.id, r.status
    from public.rate_check_runs r cross join cycle c
    where r.started_at between c.since and now()
      and r.finished_at <= now()
      and not r.is_test and not r.dry_run
      and r.status in ('success', 'partial_failure', 'failure')
    order by r.started_at desc, r.id desc
    limit 1
  ), checked as (
    select f.bank_source_id, bool_and(f.finding_type in
      ('no_change', 'rate_auto_published', 'accepted_difference')) as verified
    from public.rate_check_findings f join latest l on l.id = f.run_id
    where l.status in ('success', 'partial_failure')
    group by f.bank_source_id
  )
  select b.name::text, coalesce(bool_and(coalesce(c.verified, false)), false)
  from public.banks b
  left join public.bank_sources s on s.bank_id = b.id
  left join checked c on c.bank_source_id = s.id
  where b.is_enabled
  group by b.id, b.name
  order by b.name;
$$;
revoke all on function public.public_rate_freshness() from public;
grant execute on function public.public_rate_freshness() to anon, authenticated;
