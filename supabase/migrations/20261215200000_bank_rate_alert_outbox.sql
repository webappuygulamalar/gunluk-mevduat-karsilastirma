-- Server-side exception collection; no private data is exposed by PostgREST.
-- Delivery is intentionally separate and no messages are sent here.
create schema if not exists bank_rate_ops;
revoke all on schema bank_rate_ops from public, anon, authenticated;

create table if not exists bank_rate_ops.alert_outbox (
  id bigint generated always as identity primary key,
  issue_key text not null,
  product text not null,
  kind text not null,
  detail text not null,
  source_url text,
  opened_at timestamptz not null,
  last_seen_at timestamptz not null,
  resolved_at timestamptz
);
revoke all on table bank_rate_ops.alert_outbox from public, anon, authenticated;

create unique index if not exists bank_rate_alert_open_key
  on bank_rate_ops.alert_outbox (issue_key) where resolved_at is null;

create or replace function bank_rate_ops.current_exceptions(p_now timestamptz default now())
returns table(issue_key text, product text, kind text, detail text, source_url text)
language sql stable
set search_path = pg_catalog, pg_temp
as $sql$
  with morning_window as (
    select ((p_now at time zone 'Europe/Istanbul')::date + time '09:00')
      at time zone 'Europe/Istanbul' as morning
  ), latest as (
    select r.* from public.rate_check_runs r cross join morning_window w
    where not r.is_test and not r.dry_run and r.status <> 'skipped'
      and r.started_at between w.morning and p_now
    order by r.started_at desc, r.id desc limit 1
  ), sources as (
    select b.id as bank_id, b.name, s.id, s.source_url
    from public.banks b left join public.bank_sources s on s.bank_id=b.id where b.is_enabled
  ), source_issues as (
    select 'bank:' || s.bank_id::text || ':source_missing' as issue_key, s.name as product,
      'source_missing'::text as kind, 'Etkin üründe resmî kaynak kaydı yok.'::text as detail, s.source_url
    from sources s where s.id is null
    union all
    select 'source:' || s.id::text || ':' || coalesce(f.finding_type, 'finding_missing'), s.name,
      coalesce(f.finding_type, 'finding_missing'), coalesce(f.detail, 'Etkin kaynak için doğrulanmış sonuç yok.'),
      s.source_url
    from sources s cross join latest l
    left join lateral (
      select finding_type, detail from public.rate_check_findings f
      where f.run_id=l.id and f.bank_source_id=s.id
        and f.finding_type in ('parse_error', 'unreachable', 'manual_required', 'rate_changed')
      order by created_at desc, id desc limit 1
    ) f on true
    where s.id is not null and l.status in ('success','partial_failure')
      and (f.finding_type is not null or not exists (
        select 1 from public.rate_check_findings good where good.run_id=l.id and good.bank_source_id=s.id
          and good.finding_type in ('no_change','rate_auto_published','accepted_difference')
      ))
  ), issues as (
    select * from source_issues
    union all
    select 'morning_run:' || coalesce(l.status,'missing'), 'Sabah oran kontrolü',
      coalesce(l.status, 'run_missing'),
      case when l.id is null then 'Bugünkü sabah kontrolüne ait kayıt yok.'
        when l.status='running' then 'Bugünkü son kontrol henüz tamamlanmadı.'
        when l.status='failure' then coalesce(l.error_summary, 'Son kontrol başarısız.')
        else 'Son kontrol tamamlanamadı; ürün düzeyinde hata kaydı bulunamadı.' end,
      null::text
    from morning_window w left join latest l on true
    where l.id is null or l.status not in ('success', 'partial_failure')
      or (l.status='partial_failure' and not exists (select 1 from source_issues))
      or coalesce(l.sources_checked,0)=0
  )
  select i.issue_key, i.product, i.kind, left(i.detail,1200), i.source_url
  from issues i cross join morning_window w
  where p_now >= w.morning + interval '25 minutes';
$sql$;
revoke all on function bank_rate_ops.current_exceptions(timestamptz) from public, anon, authenticated;

create or replace function bank_rate_ops.collect_alerts(p_now timestamptz default now())
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $sql$
declare
  v_issues jsonb;
begin
  if (p_now at time zone 'Europe/Istanbul')::time < time '09:25' then return; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('bank_rate_ops.collect_alerts'));
  select coalesce(jsonb_agg(to_jsonb(e)), '[]') into v_issues from bank_rate_ops.current_exceptions(p_now) e;
  -- A missing/failed run tells us nothing about older source failures.
  -- Keep them open until a completed source scan confirms recovery.
  update bank_rate_ops.alert_outbox o set resolved_at=p_now
  where o.resolved_at is null and o.last_seen_at <= p_now
    and (o.issue_key like 'morning_run:%' or not exists (
      select 1 from jsonb_array_elements(v_issues) e where e->>'issue_key' like 'morning_run:%'
    ))
    and not exists (select 1 from jsonb_array_elements(v_issues) e where e->>'issue_key'=o.issue_key);
  insert into bank_rate_ops.alert_outbox (issue_key,product,kind,detail,source_url,opened_at,last_seen_at)
  select e.issue_key,e.product,e.kind,e.detail,e.source_url,p_now,p_now
  from jsonb_to_recordset(v_issues) as e(issue_key text,product text,kind text,detail text,source_url text)
  on conflict (issue_key) where resolved_at is null do update set
    last_seen_at=excluded.last_seen_at,detail=excluded.detail,product=excluded.product,source_url=excluded.source_url
    where bank_rate_ops.alert_outbox.last_seen_at <= excluded.last_seen_at;
end
$sql$;
revoke all on function bank_rate_ops.collect_alerts(timestamptz) from public, anon, authenticated;
