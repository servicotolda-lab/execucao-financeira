begin;
insert into public.ovs (id, numero, fornecedor_id, moeda, ptax) select '0a000000-0000-0000-0000-000000000011', 'OV-A', id, 'USD', 5 from public.fornecedores where nome_curto = 'Helibras';
insert into public.ovs (id, numero, fornecedor_id, moeda, ptax) select '0a000000-0000-0000-0000-000000000012', 'OV-B', id, 'USD', 5 from public.fornecedores where nome_curto = 'Helibras';
insert into public.ov_linhas (id, ov_id, descricao, quantidade, preco_unit_moeda) values
 ('0b000000-0000-0000-0000-000000000011', '0a000000-0000-0000-0000-000000000011', 'ITEM A', 2, 10),
 ('0b000000-0000-0000-0000-000000000012', '0a000000-0000-0000-0000-000000000012', 'ITEM B', 1, 10);
insert into public.notas_fiscais (id, numero, fornecedor_id, valor, tipo)
select 'f0000000-0000-0000-0000-000000000011', 'NF-T', id, 300, 'material' from public.fornecedores where nome_curto = 'Helibras';
insert into public.itens (id, pn, nomenclatura) values ('10000000-0000-0000-0000-000000000011', 'PN-LIVRE', 'ITEM SEM OV');
insert into public.nota_linhas (nota_id, ov_linha_id, quantidade, valor) values
 ('f0000000-0000-0000-0000-000000000011', '0b000000-0000-0000-0000-000000000011', 1, 100),
 ('f0000000-0000-0000-0000-000000000011', '0b000000-0000-0000-0000-000000000012', 1, 50);
insert into public.nota_linhas (nota_id, item_id, quantidade, valor_unitario, valor) values
 ('f0000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000011', 3, 50, 150);
do $$ begin
  if (select situacao from public.ov_linhas where id = '0b000000-0000-0000-0000-000000000011') <> 'parcial' then raise exception 'FALHOU: linha A deveria ficar parcial'; end if;
  if (select situacao from public.ov_linhas where id = '0b000000-0000-0000-0000-000000000012') <> 'entregue' then raise exception 'FALHOU: linha B deveria ficar entregue'; end if;
  if (select count(*) from public.nota_linhas where nota_id = 'f0000000-0000-0000-0000-000000000011') <> 3 then raise exception 'FALHOU: itens da nota'; end if;
end $$;
do $$ begin
  insert into public.nota_linhas (nota_id, quantidade, valor) values ('f0000000-0000-0000-0000-000000000011', 1, 10);
  raise exception 'FALHOU: aceitou item sem OV, sem PN e sem descrição';
exception when check_violation then null;
end $$;
delete from public.nota_linhas where ov_linha_id = '0b000000-0000-0000-0000-000000000012';
do $$ begin
  if (select situacao from public.ov_linhas where id = '0b000000-0000-0000-0000-000000000012') <> 'aguardando' then raise exception 'FALHOU: ao apagar a entrega, linha B deveria voltar a aguardando'; end if;
end $$;
select 'OK 009_nota_itens' as resultado;
rollback;
