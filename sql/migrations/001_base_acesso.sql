-- 001 — Perfis, auditoria e regras de acesso
-- Ninguém sem login lê nada; usuário desativado não lê nem grava.

revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon, public;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke execute on functions from anon, public;

create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text not null,
  papel text not null default 'editor' check (papel in ('admin', 'editor')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create function public.fn_usuario_ativo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where id = auth.uid() and ativo);
$$;

create function public.fn_eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where id = auth.uid() and ativo and papel = 'admin');
$$;

grant execute on function public.fn_usuario_ativo(), public.fn_eh_admin() to authenticated;

alter table public.perfis enable row level security;
create policy perfis_ler on public.perfis for select to authenticated using (public.fn_usuario_ativo());
create policy perfis_admin_inserir on public.perfis for insert to authenticated with check (public.fn_eh_admin());
create policy perfis_admin_alterar on public.perfis for update to authenticated using (public.fn_eh_admin()) with check (public.fn_eh_admin());
create policy perfis_admin_excluir on public.perfis for delete to authenticated using (public.fn_eh_admin());
grant select, insert, update, delete on public.perfis to authenticated;

create table public.auditoria (
  id bigint generated always as identity primary key,
  tabela text not null,
  registro_id text,
  acao text not null,
  antes jsonb,
  depois jsonb,
  usuario uuid default auth.uid(),
  em timestamptz not null default now()
);
alter table public.auditoria enable row level security;
create policy auditoria_ler on public.auditoria for select to authenticated using (public.fn_usuario_ativo());
grant select on public.auditoria to authenticated;

create function public.fn_auditar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.auditoria (tabela, registro_id, acao, antes, depois, usuario)
  values (tg_table_name,
          coalesce((to_jsonb(new) ->> 'id'), (to_jsonb(old) ->> 'id')),
          tg_op,
          case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end,
          auth.uid());
  return coalesce(new, old);
end $$;

create function public.fn_carimbar() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.criado_por := auth.uid();
    new.criado_em := now();
  else
    new.criado_por := old.criado_por;
    new.criado_em := old.criado_em;
  end if;
  new.alterado_por := auth.uid();
  new.alterado_em := now();
  return new;
end $$;

-- Prepara uma tabela de negócio: colunas de carimbo, RLS para usuário ativo, gatilhos.
create function public.fn_preparar_tabela(nome text) returns void
language plpgsql set search_path = '' as $$
begin
  execute format('alter table public.%I
    add column if not exists criado_por uuid,
    add column if not exists criado_em timestamptz not null default now(),
    add column if not exists alterado_por uuid,
    add column if not exists alterado_em timestamptz not null default now()', nome);
  execute format('alter table public.%I enable row level security', nome);
  execute format('create policy %I on public.%I for select to authenticated using (public.fn_usuario_ativo())', nome || '_ler', nome);
  execute format('create policy %I on public.%I for insert to authenticated with check (public.fn_usuario_ativo())', nome || '_inserir', nome);
  execute format('create policy %I on public.%I for update to authenticated using (public.fn_usuario_ativo()) with check (public.fn_usuario_ativo())', nome || '_alterar', nome);
  execute format('create policy %I on public.%I for delete to authenticated using (public.fn_usuario_ativo())', nome || '_excluir', nome);
  execute format('grant select, insert, update, delete on public.%I to authenticated', nome);
  execute format('revoke all on public.%I from anon', nome);
  execute format('create trigger %I before insert or update on public.%I for each row execute function public.fn_carimbar()', nome || '_carimbo', nome);
  execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.fn_auditar()', nome || '_auditoria', nome);
end $$;
revoke execute on function public.fn_preparar_tabela(text) from authenticated;

create trigger perfis_auditoria after insert or update or delete on public.perfis
  for each row execute function public.fn_auditar();
