begin;
insert into public.ovs (id, numero_cotacao, fornecedor_id, moeda) select '0a000000-0000-0000-0000-000000000041', 'C-41', id, 'USD' from public.fornecedores where nome_curto = 'Helibras';
insert into public.ov_linhas (id, ov_id, item_numero, descricao, ref_confirmada, quantidade, preco_unit_moeda, total_moeda) values
 ('0b000000-0000-0000-0000-000000000041', '0a000000-0000-0000-0000-000000000041', '10', 'JUNTA', 'R18-20B9', 2, 50, 100);
do $$ begin
  if (select etapa || '|' || numero from public.ovs where id = '0a000000-0000-0000-0000-000000000041') <> 'cotacao|C-41' then raise exception 'FALHOU: cotação sem OV'; end if;
  if (select total_brl from public.ov_linhas where id = '0b000000-0000-0000-0000-000000000041') is not null then raise exception 'FALHOU: sem PTAX o total em reais fica vazio'; end if;
end $$;
update public.ovs set numero_ov = 'O-41', ptax = 5 where id = '0a000000-0000-0000-0000-000000000041';
do $$ begin
  if (select etapa || '|' || numero from public.ovs where id = '0a000000-0000-0000-0000-000000000041') <> 'ov|C-41 - O-41' then raise exception 'FALHOU: virar OV'; end if;
  if (select total_brl from public.ov_linhas where id = '0b000000-0000-0000-0000-000000000041') <> 500 then raise exception 'FALHOU: PTAX novo recalcula o item'; end if;
end $$;
update public.ov_linhas set total_brl_informado = 480 where id = '0b000000-0000-0000-0000-000000000041';
insert into public.notas_fiscais (id, numero, fornecedor_id, valor, tipo) select 'f0000000-0000-0000-0000-000000000041', 'NF-41', id, 240, 'material' from public.fornecedores where nome_curto = 'Helibras';
insert into public.nota_linhas (nota_id, ov_linha_id, quantidade, valor) values ('f0000000-0000-0000-0000-000000000041', '0b000000-0000-0000-0000-000000000041', 1, 240);
do $$ declare r record; o record; begin
  select * into r from public.v_ov_planilha where ov_linha_id = '0b000000-0000-0000-0000-000000000041';
  if r.total_brl <> 480 or r.qtd_falta <> 1 or r.perc_entregue <> 50 or r.ref_confirmada <> 'R18-20B9' or r.item_numero <> '10' then raise exception 'FALHOU: item %', r; end if;
  select * into o from public.v_ov_resumo where ov_id = '0a000000-0000-0000-0000-000000000041';
  if o.itens <> 1 or o.qtd_pedida <> 2 or o.qtd_entregue <> 1 or o.perc_qtd <> 50 or o.total_brl <> 480 or o.valor_entregue <> 240 or o.perc_valor <> 50 then raise exception 'FALHOU: resumo %', o; end if;
end $$;
do $$ begin
  if exists (select 1 from pg_trigger where tgname in ('cps_conferir', 'empenhos_exige_solemp')) then raise exception 'FALHOU: travas ainda existem'; end if;
  if (select numero_cotacao || '|' || numero_ov from public.ovs where numero = '21530321 - 6800785') <> '21530321|6800785' then raise exception 'FALHOU: separar CT e OV antigas'; end if;
  perform celula_id from public.solemps limit 1;
end $$;
update public.ov_linhas set situacao = 'entregue' where id = '0b000000-0000-0000-0000-000000000041';
do $$ begin
  if (select perc_qtd from public.v_ov_resumo where ov_id = '0a000000-0000-0000-0000-000000000041') <> 100 then raise exception 'FALHOU: item marcado Entregue à mão conta 100%%'; end if;
end $$;
select 'OK 014_cotacao_ov' as resultado;
rollback;
