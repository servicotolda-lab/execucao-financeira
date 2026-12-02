-- 002 — Cadastros e cargas iniciais

create table public.origens (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  exige_docs_taquari boolean not null default false,
  obs text
);
select public.fn_preparar_tabela('origens');
insert into public.origens (nome, exige_docs_taquari) values ('PMGA', false), ('PUP', false), ('Taquari', true);

create table public.ptres (
  codigo text primary key check (codigo ~ '^\d{6}$'),
  acao text not null,
  descricao text not null,
  texto_finalidade text
);
select public.fn_preparar_tabela('ptres');
insert into public.ptres (codigo, acao, descricao, texto_finalidade) values
 ('174672','2000','Manutenção Geral',null),
 ('174713','212B','Alimentação de Militares Ativos em Rancho',null),
 ('236885','21A0','Aprestamento das Forças Navais','APRESTAMENTO DAS FORÇAS NAVAIS'),
 ('236856','21A0','Logística de Manutenção e Suprimento de Combustíveis e Lubrificantes',null),
 ('236855','21B0','Produção de Auxílios à Navegação e Salvaguarda da Vida Humana no Mar','SALVAGUARDA DA VIDA HUMANA NO MAR'),
 ('216820','2004','Atendimento Médico-Hospitalar – Participação do Militar',null),
 ('216821','2004','Assistência Social aos Militares e seus Dependentes',null),
 ('216838','2004','Assistência Médica e Odontológica de Militares – Complementação da União',null),
 ('228330','2004','Exames Periódicos – Civis',null),
 ('228715','20X7','Operações nas Áreas de Fronteira',null),
 ('236935','2E97','(sem descrição no documento)',null),
 ('236877','20XR','Formação, Aperfeiçoamento e Especialização de Militares e Civis da Marinha',null),
 ('259971','21I8','Apoio ao Programa Forças no Esporte (PROFESP)',null),
 ('260052','2872','Adequação de Instalação para o Serviço Militar',null),
 ('229043','2872','Mobilização para o Serviço Militar Obrigatório',null),
 ('260888','21I8','Apoio a Projetos Sociais, Educacionais e de Qualificação Profissional – Despesas Diversas (emenda parlamentar)',null),
 ('268510','21A0','Aprestamento das Forças – Manutenção da Prontidão (emenda parlamentar)',null),
 ('268685','219D','Adequação de Ativos de Infraestrutura das Organizações Militares – Despesas Diversas (emenda parlamentar)',null),
 ('268665','219D','Adequação de Ativos de Infraestrutura das Organizações Militares – Despesas Diversas (emenda parlamentar)',null),
 ('237119','2510','Ensino Profissional Marítimo',null),
 ('251067','21GN','Fundo de Desenvolvimento do Ensino Profissional Marítimo – Comando do 5º Distrito Naval',null);

create table public.fornecedores (
  id uuid primary key default gen_random_uuid(),
  razao_social text not null,
  nome_curto text not null unique
);
select public.fn_preparar_tabela('fornecedores');

create table public.fornecedor_cnpjs (
  id uuid primary key default gen_random_uuid(),
  fornecedor_id uuid not null references public.fornecedores(id) on delete cascade,
  cnpj text not null unique check (cnpj ~ '^\d{14}$'),
  tipo text not null default 'matriz' check (tipo in ('matriz', 'filial'))
);
select public.fn_preparar_tabela('fornecedor_cnpjs');

create table public.contratos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique,
  fornecedor_id uuid not null references public.fornecedores(id),
  nup text,
  modalidade text,
  objeto text,
  obs text
);
select public.fn_preparar_tabela('contratos');

create table public.projetos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  obs text
);
select public.fn_preparar_tabela('projetos');

create table public.itens (
  id uuid primary key default gen_random_uuid(),
  pn text not null unique,
  nomenclatura text not null,
  unidade text not null default 'UN'
);
select public.fn_preparar_tabela('itens');

with h as (insert into public.fornecedores (razao_social, nome_curto) values ('HELICOPTEROS DO BRASIL S/A', 'Helibras') returning id),
     s as (insert into public.fornecedores (razao_social, nome_curto) values ('SAFRAN HELICOPTER ENGINES INDUSTRIA E COMERCIO DO BRASIL LTDA', 'Safran') returning id),
     c as (insert into public.fornecedor_cnpjs (fornecedor_id, cnpj, tipo)
           select id, '20367629000181', 'matriz' from h union all
           select id, '20367629000696', 'filial' from h union all
           select id, '48090120000153', 'matriz' from s returning 1)
insert into public.contratos (numero, fornecedor_id, nup, modalidade, objeto)
select '85810/2022-002/00', id, '63408.000743/2022-31', 'Inexigibilidade',
       'Contratação da empresa Helicópteros do Brasil S/A – Helibras LTDA para aquisição de sobressalentes e prestação de serviços de 2°, 3° e 4° nível em componentes das aeronaves AS 350BA.' from h
union all
select '85810/2022-01/00', id, null, 'Inexigibilidade',
       'Contratação da empresa SAFRAN HELICOPTER ENGINES INDÚSTRIA E COMÉRCIO DO BRASIL LTDA, para aquisição de sobressalentes e execução de serviços nos motores ARRIEL 1B que equipam as aeronaves UH-12 e treinamento em manutenção nos motores ARRIEL 1B.' from s;

insert into public.projetos (nome) values ('PMGA'), ('Revisão CTT'), ('Módulo 01');
