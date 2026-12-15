create table if not exists bank_rate_ops.push_devices (
  id bigint generated always as identity primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  device_id uuid not null,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  registered_at timestamptz not null default now(),
  unique(owner_id, device_id)
);

create table if not exists bank_rate_ops.push_deliveries (
  issue_id bigint not null references bank_rate_ops.alert_outbox(id) on delete cascade,
  device_id bigint not null references bank_rate_ops.push_devices(id) on delete cascade,
  lease_id uuid not null,
  claimed_at timestamptz not null,
  attempts int not null,
  outcome text not null check (outcome in ('claimed','sent','retry','invalid')),
  primary key (issue_id, device_id)
);
revoke all on table bank_rate_ops.push_devices, bank_rate_ops.push_deliveries from public, anon, authenticated;

create or replace function public.set_rate_push_device(p_device_id uuid, p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
  if not public.is_admin() or p_device_id is null then raise exception 'Admin gerekli'; end if;
  perform pg_advisory_xact_lock(hashtext('bank-rate-push:' || auth.uid()::text));
  if p_endpoint is null then
    delete from bank_rate_ops.push_devices d where d.owner_id=auth.uid() and d.device_id=p_device_id;
    return;
  end if;
  if length(p_endpoint) > 2048
    or p_endpoint !~ '^https://(fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com|web[.]push[.]apple[.]com|[a-z0-9-]+[.]push[.]apple[.]com)/[A-Za-z0-9._~/?%+&=:-]+$'
    or coalesce(p_p256dh,'') !~ '^[A-Za-z0-9_-]{87}$'
    or coalesce(p_auth,'') !~ '^[A-Za-z0-9_-]{22}$' then
    raise exception 'Bildirim aboneliği geçersiz';
  end if;
  if exists (select 1 from bank_rate_ops.push_devices d where d.endpoint=p_endpoint and d.owner_id<>auth.uid()) then
    raise exception 'Bu abonelik başka bir hesaba bağlı';
  end if;
  if exists (select 1 from bank_rate_ops.push_devices d
    where d.owner_id=auth.uid() and d.device_id=p_device_id and d.endpoint<>p_endpoint) then
    delete from bank_rate_ops.push_devices d where d.owner_id=auth.uid() and d.device_id=p_device_id;
  end if;
  if (select count(*) from bank_rate_ops.push_devices d where d.owner_id=auth.uid()) >= 12
     and not exists (select 1 from bank_rate_ops.push_devices d where d.endpoint=p_endpoint and d.owner_id=auth.uid())
  then raise exception 'Telefon bildirimi cihaz sınırına ulaşıldı'; end if;
  insert into bank_rate_ops.push_devices(owner_id,device_id,endpoint,p256dh,auth_key)
  values(auth.uid(),p_device_id,p_endpoint,p_p256dh,p_auth)
  on conflict(endpoint) do update set device_id=excluded.device_id,p256dh=excluded.p256dh,auth_key=excluded.auth_key
  where bank_rate_ops.push_devices.owner_id=auth.uid();
  if not found then raise exception 'Bu abonelik başka bir hesaba bağlı'; end if;
end;
$$;
create or replace function public.rate_push_device_enabled(p_device_id uuid)
returns boolean
language sql stable security definer
set search_path = pg_catalog, pg_temp
as $$
  select public.is_admin() and exists (select 1 from bank_rate_ops.push_devices d
    where d.owner_id=auth.uid() and d.device_id=p_device_id);
$$;
revoke all on function public.set_rate_push_device(uuid,text,text,text), public.rate_push_device_enabled(uuid) from public, anon;
grant execute on function public.set_rate_push_device(uuid,text,text,text), public.rate_push_device_enabled(uuid) to authenticated;

-- A transaction-level lock + per-device lease prevent overlapping cron runs
-- from sending the same currently open issue more than once.
create or replace function public.claim_rate_push_batch()
returns table(device_id bigint, lease_id uuid, endpoint text, p256dh text, auth_key text, issue_count integer)
language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_now timestamptz := now();
  v_morning timestamptz := (((now() at time zone 'Europe/Istanbul')::date + time '09:25') at time zone 'Europe/Istanbul');
  v_lease uuid := gen_random_uuid();
begin
  if auth.role() is distinct from 'service_role' then raise exception 'Sadece bildirim servisi'; end if;
  if v_now < v_morning or not pg_try_advisory_xact_lock(hashtext('bank-rate-push-dispatch')) then return; end if;
  perform bank_rate_ops.collect_alerts(v_now);
  return query
  with candidates as (
    select o.id as iid, d.id as did
    from bank_rate_ops.alert_outbox o
    cross join bank_rate_ops.push_devices d
    join public.profiles p on p.id=d.owner_id and p.role='admin'
    left join bank_rate_ops.push_deliveries l on l.issue_id=o.id and l.device_id=d.id
    where o.resolved_at is null and o.last_seen_at = v_now
      and (l.issue_id is null or (l.outcome in ('claimed','retry') and l.attempts < 3
           and l.claimed_at < v_now - interval '5 minutes'))
    order by o.id, d.id
    limit 480
  ), claimed as (
    insert into bank_rate_ops.push_deliveries as l(issue_id,device_id,lease_id,claimed_at,attempts,outcome)
    select c.iid,c.did,v_lease,v_now,1,'claimed' from candidates c
    on conflict on constraint push_deliveries_pkey do update
      set lease_id=excluded.lease_id, claimed_at=excluded.claimed_at, attempts=l.attempts+1, outcome='claimed'
    returning l.device_id
  )
  select d.id,v_lease,d.endpoint,d.p256dh,d.auth_key,count(*)::int
  from claimed c join bank_rate_ops.push_devices d on d.id=c.device_id
  group by d.id;
end;
$$;

create or replace function public.finish_rate_push_batch(p_device_id bigint, p_lease_id uuid, p_outcome text)
returns void
language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
begin
  if auth.role() is distinct from 'service_role' or coalesce(p_outcome,'') not in ('sent','retry','invalid')
    then raise exception 'Sadece bildirim servisi'; end if;
  if p_outcome='invalid' and exists (select 1 from bank_rate_ops.push_deliveries l
    where l.device_id=p_device_id and l.lease_id=p_lease_id and l.outcome='claimed') then
    delete from bank_rate_ops.push_devices where id=p_device_id;
  else
    update bank_rate_ops.push_deliveries set outcome=p_outcome
      where device_id=p_device_id and lease_id=p_lease_id and outcome='claimed';
  end if;
end;
$$;
revoke all on function public.claim_rate_push_batch(), public.finish_rate_push_batch(bigint,uuid,text) from public, anon, authenticated;
grant execute on function public.claim_rate_push_batch(), public.finish_rate_push_batch(bigint,uuid,text) to service_role;
