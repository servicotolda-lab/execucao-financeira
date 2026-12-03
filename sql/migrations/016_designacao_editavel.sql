-- 016 — A designação digitada no item vale mais que o nome do cadastro do PN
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
       case when l.situacao = 'cancelado' then 0 else greatest(l.quantidade - coalesce(n.qtd, 0), 0) end as qtd_falta,
       least(round(100 * coalesce(n.qtd, 0) / l.quantidade, 1), 100) as perc_entregue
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

