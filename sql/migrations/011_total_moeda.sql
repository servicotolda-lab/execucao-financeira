-- 011 — Total na moeda informado direto (como na planilha: Total U$ / Total R$)
alter table public.ov_linhas add column if not exists total_moeda numeric(14,2) check (total_moeda >= 0);

create or replace function public.fn_ov_linha_total() returns trigger language plpgsql set search_path to '' as $$
declare v_moeda text; v_ptax numeric; v_taxa numeric;
begin
  select moeda, ptax into v_moeda, v_ptax from public.ovs where id = new.ov_id;
  v_taxa := case when v_moeda = 'BRL' then 1 else v_ptax end;
  if new.total_moeda is not null then
    new.total_brl := round(new.total_moeda * v_taxa, 2);
  else
    new.total_brl := public.fn_total_linha(new.quantidade, new.preco_unit_moeda, new.impostos_moeda, v_moeda, v_ptax);
  end if;
  return new;
end $$;
