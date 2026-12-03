-- 015 — Quem informa só o "numero" (telas antigas, testes) continua funcionando: vira o número da OV
create or replace function public.fn_ov_numero() returns trigger language plpgsql set search_path to '' as $$
begin
  if coalesce(trim(new.numero_cotacao), '') = '' and coalesce(trim(new.numero_ov), '') = '' and coalesce(trim(new.numero), '') <> '' then
    new.numero_ov := trim(new.numero);
  end if;
  new.numero := nullif(concat_ws(' - ', nullif(trim(new.numero_cotacao), ''), nullif(trim(new.numero_ov), '')), '');
  return new;
end $$;
revoke execute on function public.fn_ov_numero() from public, anon, authenticated;
