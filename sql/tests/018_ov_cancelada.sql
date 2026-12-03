begin;
insert into public.ovs (id, numero_ov, fornecedor_id, moeda, ptax) select '0a000000-0000-0000-0000-000000000051', 'O-51', id, 'USD', 5 from public.fornecedores where nome_curto = 'Helibras';
insert into public.ov_linhas (id, ov_id, descricao, quantidade, preco_unit_moeda) values ('0b000000-0000-0000-0000-000000000051', '0a000000-0000-0000-0000-000000000051', 'A', 1, 10), ('0b000000-0000-0000-0000-000000000052', '0a000000-0000-0000-0000-000000000051', 'B', 1, 10);
do $$ begin
  if (select situacao_ov from v_ov_resumo where ov_id = '0a000000-0000-0000-0000-000000000051') <> 'aberta' then raise exception 'FALHOU: aberta'; end if;
  update ov_linhas set situacao = 'cancelado' where id = '0b000000-0000-0000-0000-000000000051';
  update ov_linhas set situacao = 'entregue' where id = '0b000000-0000-0000-0000-000000000052';
  if (select situacao_ov from v_ov_resumo where ov_id = '0a000000-0000-0000-0000-000000000051') <> 'concluida' then raise exception 'FALHOU: concluída'; end if;
  update ov_linhas set situacao = 'cancelado' where id = '0b000000-0000-0000-0000-000000000052';
  if (select situacao_ov || itens_cancelados from v_ov_resumo where ov_id = '0a000000-0000-0000-0000-000000000051') <> 'cancelada2' then raise exception 'FALHOU: cancelada'; end if;
end $$;
select 'OK 018_ov_cancelada' as resultado;
rollback;
