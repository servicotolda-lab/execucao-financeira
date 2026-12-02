begin;
insert into public.solemps (id, codigo, data, valor, situacao) values ('50000000-0000-0000-0000-000000000001', '85900-9999/2026', '2026-05-01', 1000, 'centro_intendencia');
do $$ begin
  insert into public.empenhos (numero, data, natureza, valor_inicial, fornecedor_id)
  select '2026NE999991', '2026-05-07', '339030', 1000, id from public.fornecedores limit 1;
  raise exception 'FALHOU: aceitou empenho de 2026 sem SOLEMP';
exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if;
end $$;
insert into public.empenhos (numero, data, natureza, valor_inicial, fornecedor_id, solemp_id)
select '2026NE999992', '2026-05-07', '339030', 1000, id, '50000000-0000-0000-0000-000000000001' from public.fornecedores limit 1;
do $$ begin
  if (select situacao from public.solemps where codigo = '85900-9999/2026') <> 'empenhada' then raise exception 'FALHOU: SOLEMP não ficou empenhada'; end if;
end $$;
do $$ begin
  insert into public.empenhos (numero, data, natureza, valor_inicial, fornecedor_id, solemp_id)
  select '2026NE999993', '2026-05-07', '339030', 1000, id, '50000000-0000-0000-0000-000000000001' from public.fornecedores limit 1;
  raise exception 'FALHOU: aceitou duas NEs para a mesma SOLEMP';
exception when unique_violation then null;
end $$;
insert into public.empenhos (numero, data, natureza, valor_inicial, fornecedor_id)
select '2024NE999994', '2024-05-07', '339030', 1000, id from public.fornecedores limit 1;
select 'OK 008_empenho_solemp' as resultado;
rollback;
