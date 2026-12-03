-- 019 — Quem assina os documentos (fica no banco, atrás do login; os modelos não têm nomes nem CPFs)
create table public.assinantes (
  id uuid primary key default gen_random_uuid(),
  funcao text not null unique,
  rotulo text not null,
  nome text,
  posto text,
  cpf text,
  cargo text,
  ordem int not null default 0
);
select public.fn_preparar_tabela('assinantes');
insert into public.assinantes (funcao, rotulo, nome, posto, cargo, ordem) values
 ('ordenador', 'Ordenador de Despesas', 'RODRIGO CATALDO MATOS', 'Capitão de Fragata', 'Ordenador de Despesas', 1),
 ('fiscal_tecnico', 'Fiscal Técnico do contrato (TERD)', 'LEONARDO GOULART DA COSTA', 'Primeiro-Tenente', 'Fiscal Técnico', 2),
 ('gestor_contrato', 'Gestor do Contrato (TERD)', 'BRUNO MARQUES SARAIVA', 'Capitão de Corveta', 'Gestor do Contrato', 3),
 ('agente_fiscal_omap', 'Agente Fiscal da OMAP (certificado de serviço)', 'DANILO FERREIRA DA CUNHA', 'Capitão de Fragata', 'Agente Fiscal', 4),
 ('fiel_armazenagem', 'Fiel de Armazenagem (certificado de bens)', 'ANDERSON CHAVES CORDEIRO', '2ºSG-MC', null, 5),
 ('fiel_suprimento', 'Fiel de Suprimento (certificado de bens)', 'LUCAS KALSINGER', '3°SG-MR', null, 6),
 ('fiel_material', 'Fiel de Material (certificado de bens)', 'THIAGO LOPES GOMES', '1ºSG-AV-VN', null, 7),
 ('gestor_bens', 'Gestor de Bens Patrimoniais (certificado de bens)', 'PABLO OLIVEIRA DA CUNHA', 'SO-PL', null, 8),
 ('agente_financeiro', 'Agente Financeiro da UGE', 'CARLOS DAVID TINOCO DE CARVALHO JR.', 'Capitão Tenente (IM)', 'Agente Financeiro', 9),
 ('agente_fiscal_uge', 'Agente Fiscal da UGE', 'FELIPE SILVA DOS SANTOS', 'Capitão de Corveta (IM)', 'Agente Fiscal', 10),
 ('responsavel', 'Quem assina a Justificativa', 'ALEX MOURA DO VALE', 'Terceiro-Sargento', 'Auxiliar da Divisão de Material', 11);
update public.contratos set objeto = 'Contratação da empresa Helicópteros do Brasil S/A – Helibras LTDA para aquisição de sobressalentes e prestação de serviços de 2°, 3° e 4° nível em componentes das aeronaves AS 350BA.'
 where numero = '85810/2022-002/00' and objeto is null;
update public.contratos set objeto = 'Contratação da empresa SAFRAN HELICOPTER ENGINES INDÚSTRIA E COMÉRCIO DO BRASIL LTDA, para aquisição de sobressalentes a execução de serviços nos motores ARRIEL 1B que equipam as aeronaves UH-12 e treinamento em manutenção nos motores ARRIEL 1B.'
 where numero = '85810/2022-01/00' and objeto is null;
