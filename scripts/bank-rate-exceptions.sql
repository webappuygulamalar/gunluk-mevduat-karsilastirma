-- Read-only health check for the 09:30 Istanbul notification.
-- The 09:00 run and its 09:10 retry are not triggered by this query.
with clock as (
  select now() as as_of
), scope as (
  select as_of, ((as_of at time zone 'Europe/Istanbul')::date + time '09:00')
    at time zone 'Europe/Istanbul' as morning_start
  from clock
), latest as (
  select r.* from public.rate_check_runs r cross join scope t
  where not r.is_test and not r.dry_run and r.status <> 'skipped'
    and r.started_at between t.morning_start and t.as_of
  order by r.started_at desc, r.id desc limit 1
), active_sources as (
  select b.name, s.id as source_id, s.source_url
  from public.banks b left join public.bank_sources s on s.bank_id = b.id
  where b.is_enabled
), source_issues as (
  select s.name, 'source_missing'::text as kind, 'Etkin ürün için resmî kaynak kaydı yok.'::text as detail, s.source_url
  from active_sources s
  where s.source_id is null
  union all
  select s.name, coalesce(f.finding_type, 'finding_missing'),
    coalesce(f.detail, 'Etkin kaynak için doğrulanmış sonuç yok.'), s.source_url
  from active_sources s cross join latest l
  left join lateral (
    select finding_type, detail from public.rate_check_findings f
    where f.run_id = l.id and f.bank_source_id = s.source_id
      and f.finding_type in ('parse_error', 'unreachable', 'manual_required', 'rate_changed')
    order by created_at desc limit 1
  ) f on true
  where s.source_id is not null and l.status in ('success', 'partial_failure')
    and (f.finding_type is not null or not exists (
      select 1 from public.rate_check_findings good
      where good.run_id = l.id and good.bank_source_id = s.source_id
        and good.finding_type in ('no_change', 'rate_auto_published', 'accepted_difference')
    ))
), issues as (
  select * from source_issues
  union all
  select 'Sabah oran kontrolü', coalesce(l.status, 'run_missing'),
    case when l.id is null then 'Bugünkü sabah kontrolü ve tekrar denemesi için kayıt yok.'
      when l.status = 'running' then 'Bugünkü son kontrol henüz tamamlanmamış.'
      when l.status = 'failure' then coalesce(l.error_summary, 'Son kontrol başarısız.')
      else 'Son kontrol eksik; ürün düzeyinde ayrıntı kaydı yok.' end,
    null
  from scope t left join latest l on true
  where t.as_of >= t.morning_start + interval '25 minutes'
    and (l.id is null or l.status not in ('success', 'partial_failure')
      or (l.status = 'partial_failure' and not exists (select 1 from source_issues))
      or coalesce(l.sources_checked, 0) = 0)
), result as (
  select t.as_of, t.morning_start, l.started_at, l.status, l.verified_products, l.sources_checked
  from scope t left join latest l on true
)
select as_of at time zone 'Europe/Istanbul' as checked_at,
  started_at at time zone 'Europe/Istanbul' as last_run_at,
  case when as_of < morning_start + interval '25 minutes' then 'retry_window_open'
    when exists (select 1 from issues) then 'unresolved' else 'healthy' end as health,
  status as last_run_status, verified_products, sources_checked,
  case when as_of >= morning_start + interval '25 minutes'
    then coalesce((select jsonb_agg(to_jsonb(i) order by i.name, i.kind) from issues i), '[]'::jsonb)
    else '[]'::jsonb end as exceptions
from result;
