-- 017 — Item marcado como "Entregue" à mão conta como 100% chegado (nem tudo vem pela nota)
create or replace view public.v_ov_planilha with (security_invoker = true) as
select l.id as ov_linha_id, l.ov_id, o.numero as ov_numero, o.moeda, o.ptax, o.fornecedor_id, f.nome_curto as fornecedor, o.data as ov_data,
       coalesce(substring(o.obs from 'aba ([^)]+)'), to_char(coalesce(o.data, o.criado_em::date), 'YYYY')) as aba,
       i.pn, coalesce(l.descricao, i.nomenclatura) as nomenclatura, l.item_id, l.quantidade, l.preco_unit_moeda,
       coalesce(l.total_moeda, round(l.quantidade * l.preco_unit_moeda + coalesce(l.impostos_moeda, 0), 2)) as total_moeda,
       round(l.preco_unit_moeda * case when o.moeda = 'BRL' then 1 else o.ptax end, 2) as unit_brl,
       l.total_brl, l.empenho_reservado_id, e.numero as ne_prevista,
       coalesce(n.qtd, 0) as qtd_entregue, n.notas, coalesce(n.valor, 0) as valor_notas, n.data_nota,
       round(l.total_brl - coalesce(n.valor, 0), 2) as valor_restante, u.ne_utilizada, n.cps,
       l.previsao_entrega,
       case when l.situacao in ('aguardando', 'parcial') and l.previsao_entrega < current_date then current_date - l.previsao_entrega end as dias_atraso,
       l.situacao, l.obs, l.criado_em,
       l.item_numero, l.ref_confirmada, l.total_brl_informado, o.etapa, o.numero_cotacao, o.numero_ov,
       case when l.situacao in ('cancelado', 'entregue') then 0 else greatest(l.quantidade - coalesce(n.qtd, 0), 0) end as qtd_falta,
       case when l.situacao = 'entregue' then 100 else least(round(100 * coalesce(n.qtd, 0) / l.quantidade, 1), 100) end as perc_entregue
from public.ov_linhas l
join public.ovs o on o.id = l.ov_id
join public.fornecedores f on f.id = o.fornecedor_id
left join public.itens i on i.id = l.item_id
left join public.empenhos e on e.id = l.empenho_reservado_id
left join lateral (
  select sum(nl.quantidade) as qtd, sum(nl.valor) as valor, string_agg(distinct nf.numero, ' / ') as notas,
         max(nf.emissao) as data_nota, string_agg(distinct c.numero, ' / ') as cps
  from public.nota_linhas nl join public.notas_fiscais nf on nf.id = nl.nota_id left join public.cps c on c.id = nf.cp_id
  where nl.ov_linha_id = l.id) n on true
left join lateral (
  select string_agg(distinct e2.numero, ' / ') as ne_utilizada
  from public.nota_linhas nl join public.nota_rateios r on r.nota_id = nl.nota_id join public.empenhos e2 on e2.id = r.empenho_id
  where nl.ov_linha_id = l.id) u on true;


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
       o.criado_em
from public.ovs o
join public.fornecedores f on f.id = o.fornecedor_id
left join public.v_ov_planilha p on p.ov_id = o.id
group by o.id, f.nome_curto;
