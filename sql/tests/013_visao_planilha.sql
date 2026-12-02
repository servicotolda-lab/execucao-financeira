begin;
insert into public.ovs (id, numero, fornecedor_id, moeda, ptax) select '0a000000-0000-0000-0000-000000000031', 'OV-P', id, 'USD', 5 from public.fornecedores where nome_curto = 'Helibras';
insert into public.itens (id, pn, nomenclatura) values ('10000000-0000-0000-0000-000000000031', 'PN-P', 'ITEM P');
insert into public.ov_linhas (id, ov_id, item_id, quantidade, preco_unit_moeda, total_moeda, empenho_reservado_id, previsao_entrega) values
 ('0b000000-0000-0000-0000-000000000031', '0a000000-0000-0000-0000-000000000031', '10000000-0000-0000-0000-000000000031', 4, 10, 40,
  (select id from public.empenhos where numero = '2024NE002013'), current_date - 10);
insert into public.notas_fiscais (id, numero, fornecedor_id, valor, tipo, emissao)
select 'f0000000-0000-0000-0000-000000000031', 'NF-P1', id, 60, 'material', '2026-11-01' from public.fornecedores where nome_curto = 'Helibras';
insert into public.nota_linhas (nota_id, ov_linha_id, quantidade, valor) values ('f0000000-0000-0000-0000-000000000031', '0b000000-0000-0000-0000-000000000031', 1, 60);
insert into public.nota_rateios (nota_id, empenho_id, valor) values ('f0000000-0000-0000-0000-000000000031', (select id from public.empenhos where numero = '2025NE002943'), 60);
do $$ declare r record; begin
  select * into r from public.v_ov_planilha where ov_linha_id = '0b000000-0000-0000-0000-000000000031';
  if r.pn <> 'PN-P' or r.nomenclatura <> 'ITEM P' or r.ov_numero <> 'OV-P' then raise exception 'FALHOU: identificação %', r; end if;
  if r.total_moeda <> 40 or r.unit_brl <> 50 or r.total_brl <> 200 then raise exception 'FALHOU: valores % % %', r.total_moeda, r.unit_brl, r.total_brl; end if;
  if r.ne_prevista <> '2024NE002013' or r.ne_utilizada <> '2025NE002943' then raise exception 'FALHOU: NEs % %', r.ne_prevista, r.ne_utilizada; end if;
  if r.qtd_entregue <> 1 or r.notas <> 'NF-P1' or r.valor_notas <> 60 or r.data_nota <> '2026-11-01' or r.valor_restante <> 140 then raise exception 'FALHOU: entregas %', r; end if;
  if r.dias_atraso <> 10 then raise exception 'FALHOU: atraso %', r.dias_atraso; end if;
end $$;
select 'OK 013_visao_planilha' as resultado;
rollback;
