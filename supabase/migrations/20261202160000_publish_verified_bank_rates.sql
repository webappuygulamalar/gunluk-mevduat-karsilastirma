-- Otomatik yayın yalnızca Edge Function servis rolüne açıktır. Bir ürünün
-- tamamı tek transaction'da, taze kontrol ve canlı anlık görüntüyle yazılır.
alter table public.audit_log alter column actor_id drop not null;
alter table public.audit_log add constraint audit_log_system_actor_guard check (
  actor_id is not null or (
    action in ('auto_publish_bank_rates', 'auto_supersede_rate_requests')
    and coalesce(diff->>'actor', '') = 'automation'
  )
);
alter table public.rate_check_findings drop constraint rate_check_findings_finding_type_check;
alter table public.rate_check_findings add constraint rate_check_findings_finding_type_check
  check (finding_type in ('no_change', 'rate_changed', 'rate_auto_published', 'unreachable', 'parse_error', 'manual_required', 'accepted_difference'));

create or replace function public.publish_verified_bank_rates(
  p_run_id uuid,
  p_source_id uuid,
  p_expected jsonb,
  p_target jsonb,
  p_evidence jsonb
)
returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare
  v_bank_id uuid;
  v_url text;
  v_live jsonb;
  v_target_row public.bank_rates;
  v_old public.bank_rates;
  v_new jsonb;
  v_rate_id uuid;
  v_request_id uuid;
  v_actions jsonb := '[]';
  v_superseded jsonb := '[]';
  v_updated integer := 0;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Otomatik yayın yalnızca kontrol servisine açıktır.';
  end if;
  if not exists (select 1 from public.rate_check_runs
    where id=p_run_id and not is_test and not dry_run and status='running'
      and started_at between now()-interval '10 minutes' and now()) then
    raise exception 'Otomatik yayın için güncel ve gerçek bir kontrol gerekir.';
  end if;
  select s.bank_id,s.source_url into v_bank_id,v_url
    from public.bank_sources s join public.banks b on s.bank_id=b.id
    where s.id=p_source_id and not s.requires_manual_check and b.is_enabled
    for update of b;
  if v_bank_id is null then raise exception 'Kaynak otomatik yayına açık değil.'; end if;

  -- Kilit sırası, mevcut toplu onayla aynı: önce bekleyen kayıtlar, sonra
  -- canlı bantlar. Editörün elle açtığı talepler hiçbir zaman çözülmez.
  perform 1 from public.rate_change_requests
    where bank_id=v_bank_id and status='pending' order by id for update;
  perform 1 from public.bank_rates where bank_id=v_bank_id and is_active order by id for update;
  if public.automation_band_set_snapshot(v_bank_id,true) is distinct from p_expected then
    raise exception 'Bantlar kontrol sırasında değişti; otomatik yayın yapılmadı.';
  end if;
  v_live := public.automation_band_set_snapshot(v_bank_id,false);

  if jsonb_typeof(p_target) is distinct from 'array' or jsonb_typeof(p_evidence) is distinct from 'object' then
    raise exception 'Doğrulanmış bant verisi eksik.';
  end if;
  if jsonb_array_length(p_target) not between 1 and 64 then
    raise exception 'Doğrulanan bant sayısı güvenli sınır dışında.';
  end if;
  if (p_evidence->>'source_url') is distinct from v_url or
     coalesce(p_evidence->>'normalized_digest','') !~ '^[0-9a-f]{64}$' then
    raise exception 'Kaynağın doğrulama izi eksik veya uyumsuz.';
  end if;

  if p_target is distinct from v_live then
    if (p_evidence->>'observations') is distinct from '2' then
      raise exception 'Bir değişikliği yayımlamak için iki eşleşen okuma gerekir.';
    end if;
    if exists (
      select 1 from (
        select x.*, lag(x.ust_limit) over(order by x.alt_limit) as prior_upper
        from jsonb_populate_recordset(null::public.bank_rates,p_target) x
      ) b where b.alt_limit is null or b.ust_limit is null or b.alt_limit<0 or b.ust_limit<b.alt_limit
        or b.alt_limit<>round(b.alt_limit,2) or b.ust_limit<>round(b.ust_limit,2)
        or (b.prior_upper is not null and b.alt_limit-b.prior_upper<>0.01)
        or b.yillik_brut_oran is null or b.yillik_brut_oran not between .03 and 1.20
        or b.note is null or b.vadesizde_kalacak is null or b.vadesizde_kalacak<0
        or b.vadesiz_hesaplama_tipi is null or b.vadesiz_hesaplama_tipi not in ('sabit','yuzde')
        or (b.vadesiz_hesaplama_tipi='sabit' and (b.vadesiz_oran is not null or b.vadesizde_kalacak>b.ust_limit))
        or (b.vadesiz_hesaplama_tipi='yuzde' and (b.vadesiz_oran is null or b.vadesiz_oran not between 0 and 99.99))
        or b.gerekli_fon_bakiyesi<0
    ) then raise exception 'Doğrulanan bantlar çakışıyor, boşluk içeriyor veya bir değer geçersiz.'; end if;

    -- Eşit alt limit kimliğini koru. Sınırı taşınan/eski değerler arşivde
    -- pasif kalır; eski denetim ve talep bağlantıları kaybolmaz.
    for v_old in select * from public.bank_rates r where r.bank_id=v_bank_id and r.is_active
      and not exists (select 1 from jsonb_populate_recordset(null::public.bank_rates,p_target) t where t.alt_limit=r.alt_limit)
    loop
      update public.bank_rates set is_active=false,updated_by=null where id=v_old.id;
      insert into public.rate_change_requests(bank_id,bank_rate_id,change_type,proposed_data,previous_data,source,status,reviewed_at,review_note)
      values(v_bank_id,v_old.id,'disable','{}',to_jsonb(v_old),'automation','approved',now(),'Resmî kaynaktan otomatik yayımlandı')
      returning id into v_request_id;
      v_actions := v_actions || jsonb_build_array(jsonb_build_object('request_id',v_request_id,'change_type','disable','before',to_jsonb(v_old),'after',null));
      v_updated := v_updated+1;
    end loop;

    for v_new in select value from jsonb_array_elements(p_target) loop
      select * into v_target_row from jsonb_populate_record(null::public.bank_rates,v_new);
      select * into v_old from public.bank_rates where bank_id=v_bank_id and is_active and alt_limit=v_target_row.alt_limit;
      if v_old.id is null then
        insert into public.bank_rates(bank_id,alt_limit,ust_limit,vadesizde_kalacak,yillik_brut_oran,note,gerekli_fon_bakiyesi,vadesiz_hesaplama_tipi,vadesiz_oran)
          values(v_bank_id,v_target_row.alt_limit,v_target_row.ust_limit,v_target_row.vadesizde_kalacak,v_target_row.yillik_brut_oran,
            v_target_row.note,v_target_row.gerekli_fon_bakiyesi,v_target_row.vadesiz_hesaplama_tipi,v_target_row.vadesiz_oran)
          returning id into v_rate_id;
      elsif (to_jsonb(v_old) - array['id','bank_id','is_active','effective_from','updated_at','updated_by']) @> v_new then
        continue;
      else
        update public.bank_rates set ust_limit=v_target_row.ust_limit,vadesizde_kalacak=v_target_row.vadesizde_kalacak,
          yillik_brut_oran=v_target_row.yillik_brut_oran,note=v_target_row.note,gerekli_fon_bakiyesi=v_target_row.gerekli_fon_bakiyesi,
          vadesiz_hesaplama_tipi=v_target_row.vadesiz_hesaplama_tipi,vadesiz_oran=v_target_row.vadesiz_oran,updated_by=null
          where id=v_old.id returning id into v_rate_id;
      end if;
      insert into public.rate_change_requests(bank_id,bank_rate_id,change_type,proposed_data,previous_data,source,status,reviewed_at,review_note)
      values(v_bank_id,v_rate_id,case when v_old.id is null then 'create' else 'update' end,v_new,
        case when v_old.id is null then null else to_jsonb(v_old) end,'automation','approved',now(),'Resmî kaynaktan otomatik yayımlandı')
      returning id into v_request_id;
      v_actions := v_actions || jsonb_build_array(jsonb_build_object('request_id',v_request_id,
        'change_type',case when v_old.id is null then 'create' else 'update' end,
        'before',case when v_old.id is null then null else to_jsonb(v_old) end,'after',v_new));
      v_updated := v_updated+1;
    end loop;
    perform public.assert_band_integrity(v_bank_id,null,'validate',null,null,null,null);
    if public.automation_band_set_snapshot(v_bank_id,false) is distinct from p_target then
      raise exception 'Yayındaki nihai bantlar doğrulanan tabloyla eşleşmedi.';
    end if;
  end if;

  -- Yalnızca otomasyonun eski önerileri. Yeni veriyi eski kuyruğa
  -- dayanarak yayımlamıyoruz; kuyruk, yukarıdaki taze doğrulamayla kapanır.
  with closed as (
    update public.rate_change_requests set status='rejected',reviewed_at=now(),
      review_note='Otomatik kontrol bu önerinin yerini aldı; eski öneri uygulanmadı.'
      where bank_id=v_bank_id and status='pending' and source='automation'
      returning id
  ) select coalesce(jsonb_agg(id),'[]') into v_superseded from closed;

  if v_updated>0 or jsonb_array_length(v_superseded)>0 then
    insert into public.audit_log(actor_id,action,entity_table,entity_id,diff)
      values(null,case when v_updated>0 then 'auto_publish_bank_rates' else 'auto_supersede_rate_requests' end,
        'banks',v_bank_id,jsonb_build_object('actor','automation','run_id',p_run_id,'source_id',p_source_id,
        'evidence',p_evidence,'changes',v_actions,'superseded_requests',v_superseded));
  end if;
  insert into public.rate_check_findings(run_id,bank_source_id,bank_id,finding_type,evidence_url,current_value,observed_value,detail)
    values(p_run_id,p_source_id,v_bank_id,case when v_updated>0 then 'rate_auto_published' else 'no_change' end,
      v_url,v_live,p_target,case when v_updated>0 then format('%s bant işlemi resmî kaynaktan otomatik yayımlandı.',v_updated)
        else 'Resmî kaynak güncel bantlarla eşleşiyor; oran yazılmadı.' end);
  return jsonb_build_object('published',v_updated,'superseded',jsonb_array_length(v_superseded));
end;
$$;
revoke all on function public.publish_verified_bank_rates(uuid,uuid,jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.publish_verified_bank_rates(uuid,uuid,jsonb,jsonb,jsonb) to service_role;
