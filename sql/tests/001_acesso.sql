-- Teste de acesso: rodar inteiro; termina em ROLLBACK, nada persiste.
-- Falha = exceção com a mensagem 'FALHOU: ...'.
begin;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@teste.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000e1', 'editor@teste.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000e2', 'inativo@teste.local', 'authenticated', 'authenticated');
insert into public.perfis (id, nome, email, papel, ativo) values
  ('00000000-0000-0000-0000-0000000000a1', 'Admin', 'admin@teste.local', 'admin', true),
  ('00000000-0000-0000-0000-0000000000e1', 'Editor', 'editor@teste.local', 'editor', true),
  ('00000000-0000-0000-0000-0000000000e2', 'Inativo', 'inativo@teste.local', 'editor', false);

-- 1) anon não lê nada
set local role anon;
do $$ begin
  perform count(*) from public.perfis;
  raise exception 'FALHOU: anon conseguiu ler perfis';
exception when insufficient_privilege then null;
end $$;
reset role;

-- 2) editor ativo lê perfis
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
do $$ begin
  if (select count(*) from public.perfis) < 1 then raise exception 'FALHOU: editor ativo não lê perfis'; end if;
end $$;

-- 3) editor não se promove a admin
update public.perfis set papel = 'admin' where id = '00000000-0000-0000-0000-0000000000e1';
do $$ begin
  if (select papel from public.perfis where id = '00000000-0000-0000-0000-0000000000e1') <> 'editor'
  then raise exception 'FALHOU: editor mudou o próprio papel'; end if;
end $$;

-- 4) inativo não lê nada
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true);
do $$ begin
  if (select count(*) from public.perfis) <> 0 then raise exception 'FALHOU: inativo leu perfis'; end if;
  if (select count(*) from public.auditoria) <> 0 then raise exception 'FALHOU: inativo leu auditoria'; end if;
end $$;
reset role;

select 'OK 001_acesso' as resultado;
rollback;
