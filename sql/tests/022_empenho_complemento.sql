-- Item de R$ 1.500 dividido: R$ 1.000 na NE 1 e o resto na NE 2. Esperado: saldo futuro 0,00 e 4.500,00.
begin;
insert into public.empenhos (id, numero, valor_inicial, situacao) values ('00000000-0000-0000-0000-0000000000a1','2026NE900001',1000,'ativo'),('00000000-0000-0000-0000-0000000000a2','2026NE900002',5000,'ativo');
insert into public.ovs (id, numero_ov, moeda) values ('00000000-0000-0000-0000-0000000000b1','T1','BRL');
insert into public.ov_linhas (id, ov_id, quantidade, preco_unit_moeda, empenho_reservado_id, empenho_complemento_id, valor_no_principal) values ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000b1',10,150,'00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2',1000);
select numero, saldo_futuro from public.v_empenho_saldo where empenho_id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2') order by numero;
rollback;
