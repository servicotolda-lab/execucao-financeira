begin;
insert into auth.users (id, email, aud, role) values ('00000000-0000-0000-0000-0000000000e1', 'editor@teste.local', 'authenticated', 'authenticated');
insert into public.perfis (id, nome, email, papel, ativo) values ('00000000-0000-0000-0000-0000000000e1', 'Editor', 'editor@teste.local', 'editor', true);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
insert into public.ovs (id, numero, fornecedor_id, moeda, ptax) select '0a000000-0000-0000-0000-000000000009', 'OV-X', id, 'USD', 5 from public.fornecedores limit 1;
insert into public.ov_linhas (ov_id, descricao, quantidade, preco_unit_moeda) values ('0a000000-0000-0000-0000-000000000009', 'X', 1, 10);
do $$ begin
  if (select total_brl from public.ov_linhas where ov_id = '0a000000-0000-0000-0000-000000000009') <> 50 then raise exception 'FALHOU: gatilho de total como editor'; end if;
  if (select criado_por from public.ovs where id = '0a000000-0000-0000-0000-000000000009') <> '00000000-0000-0000-0000-0000000000e1' then raise exception 'FALHOU: carimbo'; end if;
  if (select count(*) from public.auditoria where tabela = 'ovs') < 1 then raise exception 'FALHOU: auditoria'; end if;
end $$;
reset role;
select 'OK gatilhos como editor' as resultado;
rollback;
