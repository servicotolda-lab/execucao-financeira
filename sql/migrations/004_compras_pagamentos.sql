-- 004 — OVs, notas fiscais, rateio e CP

create table public.ovs (
  id uuid primary key default gen_random_uuid(),
  numero text not null,
  fornecedor_id uuid not null references public.fornecedores(id),
  data date not null default current_date,
  moeda text not null default 'USD' check (moeda in ('BRL', 'USD', 'EUR')),
  ptax numeric(10,4),
  previsao_entrega date,
  projeto_id uuid references public.projetos(id),
  obs text,
  constraint ovs_ptax_obrigatorio check (moeda = 'BRL' or (ptax is not null and ptax > 0))
);
select public.fn_preparar_tabela('ovs');

create table public.ov_linhas (
  id uuid primary key default gen_random_uuid(),
  ov_id uuid not null references public.ovs(id) on delete cascade,
  item_id uuid references public.itens(id),
  descricao text,
  quantidade numeric(14,3) not null check (quantidade > 0),
  preco_unit_moeda numeric(14,4) not null check (preco_unit_moeda >= 0),
  impostos_moeda numeric(14,4) not null default 0 check (impostos_moeda >= 0),
  total_brl numeric(14,2) not null default 0,
  empenho_reservado_id uuid references public.empenhos(id),
  situacao text not null default 'aguardando' check (situacao in ('aguardando', 'parcial', 'entregue', 'cancelado')),
  previsao_entrega date,
  obs text,
  check (item_id is not null or descricao is not null)
);
select public.fn_preparar_tabela('ov_linhas');

create function public.fn_total_linha(p_qtd numeric, p_preco numeric, p_imp numeric, p_moeda text, p_ptax numeric)
returns numeric language sql immutable set search_path = '' as $$
  select round((p_qtd * p_preco + coalesce(p_imp, 0)) * case when p_moeda = 'BRL' then 1 else p_ptax end, 2);
$$;

create function public.fn_ov_linha_total() returns trigger
language plpgsql set search_path = '' as $$
declare v_moeda text; v_ptax numeric;
begin
  select moeda, ptax into v_moeda, v_ptax from public.ovs where id = new.ov_id;
  new.total_brl := public.fn_total_linha(new.quantidade, new.preco_unit_moeda, new.impostos_moeda, v_moeda, v_ptax);
  return new;
end $$;
create trigger ov_linhas_total before insert or update on public.ov_linhas
  for each row execute function public.fn_ov_linha_total();

-- Mudou moeda ou PTAX da OV: recalcula as linhas.
create function public.fn_ov_recalcular() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.moeda is distinct from old.moeda or new.ptax is distinct from old.ptax then
    update public.ov_linhas set quantidade = quantidade where ov_id = new.id;
  end if;
  return new;
end $$;
create trigger ovs_recalcular after update on public.ovs
  for each row execute function public.fn_ov_recalcular();

create table public.cps (
  id uuid primary key default gen_random_uuid(),
  numero text not null,
  nup text,
  data date not null default current_date,
  situacao text not null default 'montando' check (situacao in ('montando', 'em_assinatura', 'enviada', 'paga')),
  obs text
);
select public.fn_preparar_tabela('cps');

create table public.notas_fiscais (
  id uuid primary key default gen_random_uuid(),
  numero text not null,
  fornecedor_id uuid not null references public.fornecedores(id),
  cnpj_emissor text references public.fornecedor_cnpjs(cnpj),
  emissao date not null,
  chave_acesso text check (chave_acesso ~ '^\d{44}$'),
  valor numeric(14,2) not null check (valor > 0),
  tipo text not null check (tipo in ('material', 'servico')),
  cp_id uuid references public.cps(id) on delete set null,
  documentos jsonb not null default '{}'::jsonb,
  obs text,
  unique (fornecedor_id, numero)
);
select public.fn_preparar_tabela('notas_fiscais');

create table public.nota_linhas (
  id uuid primary key default gen_random_uuid(),
  nota_id uuid not null references public.notas_fiscais(id) on delete cascade,
  ov_linha_id uuid not null references public.ov_linhas(id),
  quantidade numeric(14,3) not null check (quantidade > 0),
  valor numeric(14,2) check (valor >= 0)
);
select public.fn_preparar_tabela('nota_linhas');

create table public.nota_rateios (
  id uuid primary key default gen_random_uuid(),
  nota_id uuid not null references public.notas_fiscais(id) on delete cascade,
  empenho_id uuid not null references public.empenhos(id),
  valor numeric(14,2) not null check (valor > 0),
  unique (nota_id, empenho_id)
);
select public.fn_preparar_tabela('nota_rateios');

-- Situação da linha da OV acompanha as entregas (cancelada não muda).
create function public.fn_atualizar_situacao_linha() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_linha uuid; v_entregue numeric; v_qtd numeric;
begin
  v_linha := coalesce(new.ov_linha_id, old.ov_linha_id);
  select coalesce(sum(quantidade), 0) into v_entregue from public.nota_linhas where ov_linha_id = v_linha;
  select quantidade into v_qtd from public.ov_linhas where id = v_linha;
  update public.ov_linhas
     set situacao = case when v_entregue >= v_qtd then 'entregue' when v_entregue > 0 then 'parcial' else 'aguardando' end
   where id = v_linha and situacao <> 'cancelado';
  if tg_op = 'UPDATE' and old.ov_linha_id <> new.ov_linha_id then
    select coalesce(sum(quantidade), 0) into v_entregue from public.nota_linhas where ov_linha_id = old.ov_linha_id;
    update public.ov_linhas
       set situacao = case when v_entregue >= quantidade then 'entregue' when v_entregue > 0 then 'parcial' else 'aguardando' end
     where id = old.ov_linha_id and situacao <> 'cancelado';
  end if;
  return null;
end $$;
create trigger nota_linhas_situacao after insert or update or delete on public.nota_linhas
  for each row execute function public.fn_atualizar_situacao_linha();
