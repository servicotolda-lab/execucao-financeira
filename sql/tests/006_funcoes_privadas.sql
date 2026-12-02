begin;
set local role anon;
do $$ begin
  perform public.fn_usuario_ativo();
  raise exception 'FALHOU: anon executou fn_usuario_ativo';
exception when insufficient_privilege then null;
end $$;
reset role;
set local role authenticated;
do $$ begin
  perform public.fn_auditar();
  raise exception 'FALHOU: authenticated executou fn_auditar';
exception when insufficient_privilege then null;
          when feature_not_supported then raise exception 'FALHOU: authenticated tem EXECUTE em fn_auditar';
end $$;
reset role;
select 'OK 006_funcoes_privadas' as resultado;
rollback;
