-- 009 — A nota fiscal tem os próprios itens; cada item pode vir de qualquer OV do fornecedor ou de nenhuma.
alter table public.nota_linhas alter column ov_linha_id drop not null;
alter table public.nota_linhas
  add column if not exists item_id uuid references public.itens(id),
  add column if not exists descricao text,
  add column if not exists valor_unitario numeric(14,4);
alter table public.nota_linhas add constraint nota_linhas_identifica_item
  check (ov_linha_id is not null or item_id is not null or descricao is not null);
-- Notas antigas importadas podem não ter a data de emissão registrada.
alter table public.notas_fiscais alter column emissao drop not null;

create or replace function public.fn_atualizar_situacao_linha() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_linha uuid;
begin
  foreach v_linha in array array[new.ov_linha_id, old.ov_linha_id] loop
    if v_linha is not null then
      update public.ov_linhas l
         set situacao = case when e.qtd >= l.quantidade then 'entregue' when e.qtd > 0 then 'parcial' else 'aguardando' end
        from (select coalesce(sum(quantidade), 0) as qtd from public.nota_linhas where ov_linha_id = v_linha) e
       where l.id = v_linha and l.situacao <> 'cancelado';
    end if;
  end loop;
  return null;
end $$;
revoke execute on function public.fn_atualizar_situacao_linha() from public, anon, authenticated;
