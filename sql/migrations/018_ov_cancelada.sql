-- 018 — OV com todos os itens cancelados fica cancelada; com tudo entregue fica concluída
create or replace view public.v_ov_resumo with (security_invoker = true) as
select o.id as ov_id, o.numero, o.numero_cotacao, o.numero_ov, o.etapa, o.data, o.validade, o.moeda, o.ptax, o.fornecedor_id, f.nome_curto as fornecedor, o.obs,
       coalesce(substring(o.obs from 'aba ([^)]+)'), to_char(coalesce(o.data, o.criado_em::date), 'YYYY')) as aba,
       count(p.ov_linha_id) filter (where p.situacao <> 'cancelado') as itens,
       coalesce(sum(p.quantidade) filter (where p.situacao <> 'cancelado'), 0) as qtd_pedida,
       coalesce(sum(p.quantidade - p.qtd_falta) filter (where p.situacao <> 'cancelado'), 0) as qtd_entregue,
       coalesce(sum(p.total_moeda) filter (where p.situacao <> 'cancelado'), 0) as total_moeda,
       sum(p.total_brl) filter (where p.situacao <> 'cancelado') as total_brl,
       coalesce(sum(p.valor_notas), 0) as valor_entregue,
       count(*) filter (where p.dias_atraso > 0) as itens_atrasados,
       min(p.previsao_entrega) filter (where p.situacao in ('aguardando', 'parcial')) as proxima_entrega,
       case when sum(p.quantidade) filter (where p.situacao <> 'cancelado') > 0
            then round(100 * sum(p.quantidade - p.qtd_falta) filter (where p.situacao <> 'cancelado') / sum(p.quantidade) filter (where p.situacao <> 'cancelado'), 1) else 0 end as perc_qtd,
       case when sum(p.total_brl) filter (where p.situacao <> 'cancelado') > 0
            then least(round(100 * coalesce(sum(p.valor_notas), 0) / sum(p.total_brl) filter (where p.situacao <> 'cancelado'), 1), 100) else 0 end as perc_valor,
       o.criado_em,
       case when count(p.ov_linha_id) > 0 and count(p.ov_linha_id) filter (where p.situacao <> 'cancelado') = 0 then 'cancelada'
            when count(p.ov_linha_id) filter (where p.situacao <> 'cancelado') > 0 and count(p.ov_linha_id) filter (where p.qtd_falta > 0) = 0 then 'concluida'
            else 'aberta' end as situacao_ov,
       count(p.ov_linha_id) filter (where p.situacao = 'cancelado') as itens_cancelados
from public.ovs o
join public.fornecedores f on f.id = o.fornecedor_id
left join public.v_ov_planilha p on p.ov_id = o.id
group by o.id, f.nome_curto;
