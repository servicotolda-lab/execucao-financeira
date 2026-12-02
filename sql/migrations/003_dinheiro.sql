-- 003 — Células de crédito, SOLEMP, empenhos

create table public.celulas_credito (
  id uuid primary key default gen_random_uuid(),
  esfera smallint not null default 1,
  ptres text not null references public.ptres(codigo),
  fonte text not null check (fonte ~ '^\d{10}$'),
  natureza text not null check (natureza ~ '^\d{6}$'),
  ugr text not null default '785900' check (ugr ~ '^\d{6}$'),
  pi text check (char_length(pi) <= 11),
  valor numeric(14,2) not null check (valor >= 0),
  recebido_em date,
  origem_id uuid references public.origens(id),
  obs text
);
select public.fn_preparar_tabela('celulas_credito');

-- Sugere a origem pela última célula com o mesmo PTRES, fonte e PI.
create function public.fn_sugerir_origem(p_ptres text, p_fonte text, p_pi text) returns uuid
language sql stable set search_path = '' as $$
  select origem_id from public.celulas_credito
  where ptres = p_ptres and fonte = p_fonte and coalesce(pi, '') = coalesce(p_pi, '') and origem_id is not null
  order by criado_em desc limit 1;
$$;
grant execute on function public.fn_sugerir_origem(text, text, text) to authenticated;

create table public.solemps (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  data date not null default current_date,
  tipo_empenho text not null default 'global' check (tipo_empenho in ('global', 'ordinario', 'estimativo')),
  modalidade text,
  fornecedor_id uuid references public.fornecedores(id),
  contrato_id uuid references public.contratos(id),
  ptres text references public.ptres(codigo),
  meta_par text,
  finalidade text,
  valor numeric(14,2) check (valor >= 0),
  situacao text not null default 'rascunho'
    check (situacao in ('rascunho', 'gerente_credito', 'imediato', 'centro_intendencia', 'empenhada')),
  certidoes jsonb not null default '[]'::jsonb,
  obs text
);
select public.fn_preparar_tabela('solemps');

create table public.empenhos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique check (numero ~ '^\d{4}NE\d{6}$'),
  data date not null,
  tipo text not null default 'global' check (tipo in ('global', 'ordinario', 'estimativo')),
  natureza text not null check (natureza ~ '^\d{6}$'),
  subelemento text check (subelemento ~ '^\d{2}$'),
  valor_inicial numeric(14,2) not null check (valor_inicial >= 0),
  fornecedor_id uuid not null references public.fornecedores(id),
  contrato_id uuid references public.contratos(id),
  solemp_id uuid references public.solemps(id),
  projeto_id uuid references public.projetos(id),
  finalidade text,
  codigo_modalidade text,
  doc_origem text,
  situacao text not null default 'ativo' check (situacao in ('ativo', 'anulado', 'encerrado')),
  obs text
);
select public.fn_preparar_tabela('empenhos');

create table public.empenho_celulas (
  id uuid primary key default gen_random_uuid(),
  empenho_id uuid not null references public.empenhos(id) on delete cascade,
  celula_id uuid not null references public.celulas_credito(id),
  valor numeric(14,2) not null check (valor > 0),
  unique (empenho_id, celula_id)
);
select public.fn_preparar_tabela('empenho_celulas');

create table public.empenho_lancamentos (
  id uuid primary key default gen_random_uuid(),
  empenho_id uuid not null references public.empenhos(id) on delete cascade,
  tipo text not null check (tipo in ('reforco', 'anulacao')),
  valor numeric(14,2) not null check (valor > 0),
  data date not null default current_date,
  motivo text not null check (char_length(trim(motivo)) > 0)
);
select public.fn_preparar_tabela('empenho_lancamentos');
