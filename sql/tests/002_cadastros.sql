begin;
do $$ begin
  if (select count(*) from public.ptres) <> 21 then raise exception 'FALHOU: catálogo PTRES não tem 21 linhas'; end if;
  if (select texto_finalidade from public.ptres where codigo = '236885') <> 'APRESTAMENTO DAS FORÇAS NAVAIS' then raise exception 'FALHOU: finalidade 236885'; end if;
  if not (select exige_docs_taquari from public.origens where nome = 'Taquari') then raise exception 'FALHOU: Taquari não exige documentos'; end if;
  if (select count(*) from public.fornecedor_cnpjs) <> 3 then raise exception 'FALHOU: CNPJs iniciais'; end if;
  if (select count(*) from public.contratos) <> 2 then raise exception 'FALHOU: contratos iniciais'; end if;
end $$;
do $$ begin
  insert into public.fornecedor_cnpjs (fornecedor_id, cnpj) select id, '1234567890123' from public.fornecedores limit 1;
  raise exception 'FALHOU: aceitou CNPJ com 13 dígitos';
exception when check_violation then null;
end $$;
insert into public.itens (pn, nomenclatura) values ('PN-TESTE-1', 'ITEM A');
do $$ begin
  insert into public.itens (pn, nomenclatura) values ('PN-TESTE-1', 'ITEM B');
  raise exception 'FALHOU: aceitou PN repetido';
exception when unique_violation then null;
end $$;
select 'OK 002_cadastros' as resultado;
rollback;
