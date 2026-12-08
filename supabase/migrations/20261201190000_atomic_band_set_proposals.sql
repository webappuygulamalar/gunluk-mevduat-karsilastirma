-- Tek bir doğrulanmış tablo değişikliği, mevcut create/update/disable
-- talepleriyle görünür; bir ürünün grup üyeleri ayrı ayrı yayımlanamaz.
create table if not exists public.automation_band_set_groups (
  id uuid primary key default gen_random_uuid(),
  bank_id uuid not null references public.banks(id),
  target jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.automation_band_set_groups enable row level security;
revoke all on public.automation_band_set_groups from public, anon, authenticated, service_role;

alter table public.rate_change_requests
  add column if not exists change_group_id uuid references public.automation_band_set_groups(id),
  add column if not exists change_group_ordinal integer;
create unique index if not exists rate_change_requests_group_ordinal
  on public.rate_change_requests(change_group_id, change_group_ordinal)
  where change_group_id is not null;
create unique index if not exists rate_change_requests_group_rate
  on public.rate_change_requests(change_group_id, bank_rate_id)
  where change_group_id is not null and bank_rate_id is not null;

create or replace function public.automation_band_set_snapshot(p_bank_id uuid, p_include_id boolean)
returns jsonb
language sql
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'alt_limit', r.alt_limit, 'ust_limit', r.ust_limit,
      'vadesizde_kalacak', r.vadesizde_kalacak, 'yillik_brut_oran', r.yillik_brut_oran,
      'note', r.note, 'gerekli_fon_bakiyesi', r.gerekli_fon_bakiyesi,
      'vadesiz_hesaplama_tipi', r.vadesiz_hesaplama_tipi, 'vadesiz_oran', r.vadesiz_oran
    ) || case when p_include_id then jsonb_build_object('id', r.id) else '{}'::jsonb end
    order by r.alt_limit, r.id
  ), '[]'::jsonb)
  from public.bank_rates r
  where r.bank_id = p_bank_id and r.is_active;
$$;
revoke all on function public.automation_band_set_snapshot(uuid, boolean) from public, anon, authenticated, service_role;

create or replace function public.ensure_automation_band_set_requests(
  p_bank_id uuid,
  p_expected_previous jsonb,
  p_target jsonb,
  p_operations jsonb
)
returns uuid[]
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_group uuid;
  v_op jsonb;
  v_kind text;
  v_rate_id uuid;
  v_request_id uuid;
  v_result uuid[] := '{}';
  v_previous public.bank_rates;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Bu işlem yalnızca otomasyon servisine açıktır.';
  end if;
  if jsonb_typeof(p_operations) is distinct from 'array'
     or jsonb_typeof(p_expected_previous) is distinct from 'array'
     or jsonb_typeof(p_target) is distinct from 'array' then
    raise exception 'Geçersiz bant grubu.';
  end if;
  if jsonb_array_length(p_operations) not between 1 and 32
     or jsonb_array_length(p_target) not between 1 and 32 then
    raise exception 'Geçersiz bant grubu boyutu.';
  end if;

  -- Ürün kilidi ikinci bir üreticiye karşı; oran satırları toplu onaydaki
  -- kilit sırasıyla aynı. Bu işlem canlı oranlara yazmaz.
  perform 1 from public.banks b
    where b.id = p_bank_id and b.is_enabled and b.name in (
      'ING Hoş geldin', 'ING ilk defa müşteri kampanyası',
      'Fibabanka Kiraz Hoş Geldin', 'Fibabanka Fonlu Kiraz'
    ) for no key update;
  if not found then raise exception 'Bu ürün için bant grubu desteklenmiyor.'; end if;
  perform 1 from public.bank_rates
    where bank_id = p_bank_id and is_active order by id for update;
  if public.automation_band_set_snapshot(p_bank_id, true) is distinct from p_expected_previous then
    raise exception 'Bantlar kontrol sırasında değişti; kaynağı yeniden kontrol edin.';
  end if;
  if public.automation_band_set_snapshot(p_bank_id, false) = p_target then
    raise exception 'Önerilen bant grubu zaten yayında.';
  end if;

  select g.id into v_group
    from public.automation_band_set_groups g
    where g.bank_id = p_bank_id and g.target = p_target
      and exists (select 1 from public.rate_change_requests r where r.change_group_id = g.id and r.status = 'pending')
    order by g.created_at desc limit 1;
  if v_group is not null then
    select array_agg(id order by change_group_ordinal) into v_result
      from public.rate_change_requests where change_group_id = v_group and status = 'pending';
    if cardinality(v_result) <> jsonb_array_length(p_operations) then
      raise exception 'Bekleyen bant grubu güncel planla uyuşmuyor.';
    end if;
    return v_result;
  end if;
  if exists (select 1 from public.rate_change_requests where bank_id = p_bank_id and status = 'pending') then
    raise exception 'Üründe başka bekleyen talepler var; önce mevcut talepleri inceleyin.';
  end if;

  insert into public.automation_band_set_groups (bank_id, target) values (p_bank_id, p_target) returning id into v_group;
  for v_op in select value from jsonb_array_elements(p_operations) loop
    v_kind := v_op->>'change_type';
    v_rate_id := (v_op->>'bank_rate_id')::uuid;
    if v_kind is null or v_kind not in ('create','update','disable')
       or (v_kind = 'create') <> (v_rate_id is null)
       or jsonb_typeof(v_op->'proposed_data') is distinct from 'object' then
      raise exception 'Geçersiz bant işlemi.';
    end if;
    v_previous := null;
    if v_rate_id is not null then
      select * into strict v_previous from public.bank_rates
        where id = v_rate_id and bank_id = p_bank_id and is_active;
    end if;
    insert into public.rate_change_requests (
      bank_id, bank_rate_id, change_type, proposed_data, previous_data, source,
      change_group_id, change_group_ordinal
    ) values (
      p_bank_id, v_rate_id, v_kind, v_op->'proposed_data',
      case when v_rate_id is not null then to_jsonb(v_previous) else null end,
      'automation', v_group, cardinality(v_result) + 1
    ) returning id into v_request_id;
    v_result := array_append(v_result, v_request_id);
  end loop;
  return v_result;
end;
$$;
revoke all on function public.ensure_automation_band_set_requests(uuid,jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.ensure_automation_band_set_requests(uuid,jsonb,jsonb,jsonb) to service_role;

create or replace function public.guard_automation_band_set_insert()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if (new.change_group_id is null) <> (new.change_group_ordinal is null)
     or (new.change_group_id is not null and (
       auth.role() is distinct from 'service_role' or new.source is distinct from 'automation'
       or new.status is distinct from 'pending' or new.change_group_ordinal < 1
     )) then
    raise exception 'Bu talep bant grubuna eklenemez.';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_automation_band_set_insert on public.rate_change_requests;
create trigger guard_automation_band_set_insert
  before insert on public.rate_change_requests
  for each row when (new.change_group_id is not null or new.change_group_ordinal is not null)
  execute function public.guard_automation_band_set_insert();

create or replace function public.check_automation_band_set_resolution()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_group public.automation_band_set_groups;
begin
  if exists (
    select 1 from public.rate_change_requests
    where change_group_id = new.change_group_id and status is distinct from new.status
  ) then
    raise exception 'Bant yapısı topluca değişiyor. Bu ürün için Tümünü seç ile bütün grubu birlikte onaylayın veya reddedin.';
  end if;
  if new.status = 'approved' then
    select * into strict v_group from public.automation_band_set_groups where id = new.change_group_id;
    if public.automation_band_set_snapshot(v_group.bank_id, false) is distinct from v_group.target then
      raise exception 'Yayımlanacak bantlar doğrulanmış tabloyla birebir eşleşmedi; hiçbir değişiklik yapılmadı.';
    end if;
  end if;
  return null;
end;
$$;
revoke all on function public.check_automation_band_set_resolution() from public, anon, authenticated;
drop trigger if exists check_automation_band_set_resolution on public.rate_change_requests;
create constraint trigger check_automation_band_set_resolution
  after update on public.rate_change_requests
  deferrable initially deferred
  for each row when (old.status = 'pending' and new.status <> 'pending' and new.change_group_id is not null)
  execute function public.check_automation_band_set_resolution();
