-- 021 — Nada obrigatório: pode cadastrar com campos em branco e completar depois.
-- Ficam só as regras que impedem valor negativo/zero digitado e as opções fixas de listas.
alter table public.empenhos alter column numero drop not null, alter column data drop not null, alter column natureza drop not null,
  alter column valor_inicial drop not null, alter column fornecedor_id drop not null;
alter table public.empenhos drop constraint empenhos_numero_check, drop constraint empenhos_natureza_check, drop constraint empenhos_subelemento_check;
alter table public.celulas_credito alter column ptres drop not null, alter column fonte drop not null, alter column natureza drop not null,
  alter column valor drop not null, alter column esfera drop not null, alter column ugr drop not null;
alter table public.celulas_credito drop constraint celulas_credito_fonte_check, drop constraint celulas_credito_natureza_check,
  drop constraint celulas_credito_ugr_check, drop constraint celulas_credito_pi_check;
alter table public.notas_fiscais alter column numero drop not null, alter column fornecedor_id drop not null, alter column valor drop not null, alter column tipo drop not null;
alter table public.notas_fiscais drop constraint notas_fiscais_chave_acesso_check;
alter table public.ov_linhas alter column quantidade drop not null, alter column preco_unit_moeda drop not null;
alter table public.ov_linhas drop constraint ov_linhas_check;
alter table public.ovs alter column numero drop not null, alter column fornecedor_id drop not null;
alter table public.ovs drop constraint ovs_tem_numero;
alter table public.solemps alter column codigo drop not null;
alter table public.cps alter column numero drop not null, alter column data drop not null;
alter table public.itens alter column nomenclatura drop not null;
alter table public.contratos alter column numero drop not null;

-- OV sem fornecedor continua aparecendo nas listas
do $$ declare v text; d text; begin
  foreach v in array array['v_ov_planilha', 'v_ov_resumo', 'v_item_historico'] loop
    d := pg_get_viewdef(('public.' || v)::regclass, true);
    d := replace(d, '     JOIN fornecedores f ON', '     LEFT JOIN fornecedores f ON');
    execute format('create or replace view public.%I with (security_invoker = true) as %s', v, d);
  end loop;
end $$;
