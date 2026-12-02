-- 005 — Visões de saldo (respeitam as regras de acesso de quem consulta)

create view public.v_ov_linha_reserva with (security_invoker = true) as
select l.id as ov_linha_id, l.empenho_reservado_id as empenho_id, l.situacao,
       coalesce(e.qtd, 0) as qtd_entregue,
       case when l.situacao in ('aguardando', 'parcial')
            then greatest(round(l.total_brl * (1 - coalesce(e.qtd, 0) / l.quantidade), 2), 0)
            else 0 end as reservado
from public.ov_linhas l
left join (select ov_linha_id, sum(quantidade) as qtd from public.nota_linhas group by ov_linha_id) e
  on e.ov_linha_id = l.id;

create view public.v_empenho_saldo with (security_invoker = true) as
with lanc as (
  select empenho_id, sum(case when tipo = 'reforco' then valor else -valor end) as ajuste
  from public.empenho_lancamentos group by empenho_id),
res as (select empenho_id, sum(reservado) as reservado from public.v_ov_linha_reserva where empenho_id is not null group by empenho_id),
pag as (select empenho_id, sum(valor) as pago from public.nota_rateios group by empenho_id)
select e.id as empenho_id, e.numero, e.data, e.tipo, e.natureza, e.situacao, e.fornecedor_id, e.finalidade,
       e.valor_inicial + coalesce(lanc.ajuste, 0) as valor_atual,
       coalesce(res.reservado, 0) as reservado,
       coalesce(pag.pago, 0) as pago,
       e.valor_inicial + coalesce(lanc.ajuste, 0) - coalesce(pag.pago, 0) as saldo_real,
       e.valor_inicial + coalesce(lanc.ajuste, 0) - coalesce(pag.pago, 0) - coalesce(res.reservado, 0) as saldo_futuro
from public.empenhos e
left join lanc on lanc.empenho_id = e.id
left join res on res.empenho_id = e.id
left join pag on pag.empenho_id = e.id;

-- Pago e reservado de cada empenho são repartidos entre suas células na proporção do valor ligado.
create view public.v_celula_saldo with (security_invoker = true) as
with ligacoes as (
  select ec.celula_id, ec.empenho_id, ec.valor,
         ec.valor / nullif(sum(ec.valor) over (partition by ec.empenho_id), 0) as fracao
  from public.empenho_celulas ec)
select c.id as celula_id, c.esfera, c.ptres, p.acao, p.descricao as ptres_descricao, c.fonte, c.natureza, c.ugr, c.pi,
       c.origem_id, o.nome as origem, c.recebido_em,
       c.valor as recebido,
       coalesce(sum(l.valor), 0) as empenhado,
       c.valor - coalesce(sum(l.valor), 0) as disponivel,
       coalesce(round(sum(s.reservado * l.fracao), 2), 0) as reservado,
       coalesce(round(sum(s.pago * l.fracao), 2), 0) as pago
from public.celulas_credito c
join public.ptres p on p.codigo = c.ptres
left join public.origens o on o.id = c.origem_id
left join ligacoes l on l.celula_id = c.id
left join public.v_empenho_saldo s on s.empenho_id = l.empenho_id
group by c.id, p.acao, p.descricao, o.nome;

create view public.v_saldo_por_origem with (security_invoker = true) as
select coalesce(origem, 'Sem origem') as origem, origem_id,
       sum(recebido) as recebido, sum(empenhado) as empenhado, sum(disponivel) as disponivel,
       sum(reservado) as reservado, sum(pago) as pago
from public.v_celula_saldo group by origem, origem_id;

create view public.v_saldo_por_ptres with (security_invoker = true) as
select ptres, acao, ptres_descricao as descricao,
       sum(recebido) as recebido, sum(empenhado) as empenhado, sum(disponivel) as disponivel,
       sum(reservado) as reservado, sum(pago) as pago
from public.v_celula_saldo group by ptres, acao, ptres_descricao;

create view public.v_nota_situacao with (security_invoker = true) as
select n.id as nota_id, n.numero, n.fornecedor_id, n.tipo, n.cp_id, n.valor,
       coalesce(sum(r.valor), 0) as rateado,
       case when abs(n.valor - coalesce(sum(r.valor), 0)) <= 0.01 then 'completo'
            when coalesce(sum(r.valor), 0) > n.valor then 'excedido'
            else 'incompleto' end as situacao_rateio
from public.notas_fiscais n
left join public.nota_rateios r on r.nota_id = n.id
group by n.id;

create view public.v_item_historico with (security_invoker = true) as
select i.pn, i.nomenclatura, o.numero as ov, o.data, f.nome_curto as fornecedor, o.moeda, o.ptax,
       l.quantidade, l.preco_unit_moeda,
       round(l.preco_unit_moeda * case when o.moeda = 'BRL' then 1 else o.ptax end, 2) as preco_unit_brl,
       l.total_brl, l.situacao,
       (select string_agg(n.numero, ', ') from public.nota_linhas nl join public.notas_fiscais n on n.id = nl.nota_id
         where nl.ov_linha_id = l.id) as notas
from public.ov_linhas l
join public.ovs o on o.id = l.ov_id
join public.fornecedores f on f.id = o.fornecedor_id
join public.itens i on i.id = l.item_id;

grant select on public.v_ov_linha_reserva, public.v_empenho_saldo, public.v_celula_saldo,
  public.v_saldo_por_origem, public.v_saldo_por_ptres, public.v_nota_situacao, public.v_item_historico to authenticated;

-- CP só pode ser enviada ou paga com todas as notas de rateio completo.
create function public.fn_cp_conferir() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.situacao in ('enviada', 'paga') and exists (
      select 1 from public.v_nota_situacao where cp_id = new.id and situacao_rateio <> 'completo') then
    raise exception 'Há nota nesta CP cujo rateio entre empenhos não fecha com o valor da nota.';
  end if;
  return new;
end $$;
create trigger cps_conferir before update on public.cps
  for each row execute function public.fn_cp_conferir();
