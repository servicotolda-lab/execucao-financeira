begin;
-- Dados do cenário
insert into public.celulas_credito (id, ptres, fonte, natureza, pi, valor, recebido_em, origem_id)
select 'c0000000-0000-0000-0000-000000000001', '236885', '3000000000', '339030', 'OGS7015000', 5000, '2026-01-10', id
from public.origens where nome = 'Taquari';

insert into public.empenhos (id, numero, data, tipo, natureza, valor_inicial, fornecedor_id)
select 'e0000000-0000-0000-0000-00000000000a', '2026NE000001', '2026-02-01', 'global', '339030', 1000, id from public.fornecedores where nome_curto = 'Helibras';
insert into public.empenhos (id, numero, data, tipo, natureza, valor_inicial, fornecedor_id)
select 'e0000000-0000-0000-0000-00000000000b', '2026NE000002', '2026-02-01', 'global', '339030', 300, id from public.fornecedores where nome_curto = 'Helibras';
insert into public.empenho_celulas (empenho_id, celula_id, valor) values
 ('e0000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000001', 1000),
 ('e0000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-000000000001', 300);
insert into public.empenho_lancamentos (empenho_id, tipo, valor, motivo) values
 ('e0000000-0000-0000-0000-00000000000a', 'reforco', 200, 'teste'),
 ('e0000000-0000-0000-0000-00000000000a', 'anulacao', 100, 'teste');

insert into public.itens (id, pn, nomenclatura) values ('10000000-0000-0000-0000-000000000001', 'PN-T1', 'ITEM TESTE');
insert into public.ovs (id, numero, fornecedor_id, data, moeda, ptax)
select '0a000000-0000-0000-0000-000000000001', 'OV-T1', id, '2026-03-01', 'USD', 5.15 from public.fornecedores where nome_curto = 'Helibras';
insert into public.ov_linhas (id, ov_id, item_id, quantidade, preco_unit_moeda, impostos_moeda, empenho_reservado_id)
values ('0b000000-0000-0000-0000-000000000001', '0a000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 2, 100, 10, 'e0000000-0000-0000-0000-00000000000a');

do $$ begin
  if (select valor_atual from public.v_empenho_saldo where numero = '2026NE000001') <> 1100 then raise exception 'FALHOU: valor_atual'; end if;
  if (select total_brl from public.ov_linhas where id = '0b000000-0000-0000-0000-000000000001') <> 1081.50 then raise exception 'FALHOU: total_brl pelo PTAX'; end if;
  if (select reservado from public.v_empenho_saldo where numero = '2026NE000001') <> 1081.50 then raise exception 'FALHOU: reservado'; end if;
  if (select saldo_futuro from public.v_empenho_saldo where numero = '2026NE000001') <> 18.50 then raise exception 'FALHOU: saldo_futuro antes do pagamento'; end if;
  if (select recebido from public.v_saldo_por_origem where origem = 'Taquari') <> 5000 then raise exception 'FALHOU: recebido por origem'; end if;
  if (select empenhado from public.v_saldo_por_ptres where ptres = '236885') <> 1300 then raise exception 'FALHOU: empenhado por PTRES'; end if;
end $$;

-- Nota 1.200 rateada 700 (A) + 500 (B), entregando a linha toda
insert into public.notas_fiscais (id, numero, fornecedor_id, cnpj_emissor, emissao, valor, tipo)
select 'f0000000-0000-0000-0000-000000000001', '999001', id, '20367629000181', '2026-04-01', 1200, 'material' from public.fornecedores where nome_curto = 'Helibras';
insert into public.nota_linhas (nota_id, ov_linha_id, quantidade, valor) values ('f0000000-0000-0000-0000-000000000001', '0b000000-0000-0000-0000-000000000001', 2, 1200);
insert into public.nota_rateios (nota_id, empenho_id, valor) values
 ('f0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-00000000000a', 700),
 ('f0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-00000000000b', 500);

do $$ begin
  if (select situacao from public.ov_linhas where id = '0b000000-0000-0000-0000-000000000001') <> 'entregue' then raise exception 'FALHOU: linha não ficou entregue'; end if;
  if (select pago from public.v_empenho_saldo where numero = '2026NE000001') <> 700 then raise exception 'FALHOU: pago A'; end if;
  if (select saldo_real from public.v_empenho_saldo where numero = '2026NE000001') <> 400 then raise exception 'FALHOU: saldo_real A'; end if;
  if (select reservado from public.v_empenho_saldo where numero = '2026NE000001') <> 0 then raise exception 'FALHOU: reservado após entrega'; end if;
  if (select saldo_real from public.v_empenho_saldo where numero = '2026NE000002') <> -200 then raise exception 'FALHOU: saldo negativo de B'; end if;
  if (select situacao_rateio from public.v_nota_situacao where nota_id = 'f0000000-0000-0000-0000-000000000001') <> 'completo' then raise exception 'FALHOU: rateio completo'; end if;
  if (select pago from public.v_saldo_por_origem where origem = 'Taquari') <> 1200 then raise exception 'FALHOU: pago por origem'; end if;
  if (select count(*) from public.v_item_historico where pn = 'PN-T1') <> 1 then raise exception 'FALHOU: histórico do item'; end if;
end $$;

-- Nota com rateio que não fecha não deixa a CP ser enviada
insert into public.cps (id, numero, data, situacao) values ('0c000000-0000-0000-0000-000000000001', '99/2026', '2026-04-05', 'montando');
insert into public.notas_fiscais (id, numero, fornecedor_id, emissao, valor, tipo, cp_id)
select 'f0000000-0000-0000-0000-000000000002', '999002', id, '2026-04-02', 1200, 'material', '0c000000-0000-0000-0000-000000000001' from public.fornecedores where nome_curto = 'Helibras';
insert into public.nota_rateios (nota_id, empenho_id, valor) values
 ('f0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-00000000000a', 700),
 ('f0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-00000000000b', 400);
do $$ begin
  if (select situacao_rateio from public.v_nota_situacao where nota_id = 'f0000000-0000-0000-0000-000000000002') <> 'incompleto' then raise exception 'FALHOU: rateio incompleto'; end if;
  update public.cps set situacao = 'enviada' where id = '0c000000-0000-0000-0000-000000000001';
  raise exception 'FALHOU: CP enviada com rateio incompleto';
exception when raise_exception then
  if sqlerrm like 'FALHOU%' then raise; end if;
end $$;

-- OV em euro sem PTAX é recusada
do $$ begin
  insert into public.ovs (numero, fornecedor_id, data, moeda) select 'OV-T2', id, '2026-03-01', 'EUR' from public.fornecedores limit 1;
  raise exception 'FALHOU: aceitou OV em euro sem PTAX';
exception when check_violation then null;
end $$;

-- Usuário inativo não vê as visões
insert into auth.users (id, email, aud, role) values ('00000000-0000-0000-0000-0000000000e2', 'inativo@teste.local', 'authenticated', 'authenticated');
insert into public.perfis (id, nome, email, papel, ativo) values ('00000000-0000-0000-0000-0000000000e2', 'Inativo', 'inativo@teste.local', 'editor', false);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true);
do $$ begin
  if (select count(*) from public.v_empenho_saldo) <> 0 then raise exception 'FALHOU: inativo viu saldos'; end if;
end $$;
reset role;

select 'OK 003_saldos' as resultado;
rollback;
