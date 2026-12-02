-- 007 — Todo empenho novo (a partir de 2026) nasce ligado à sua SOLEMP; a SOLEMP passa a "empenhada".
alter table public.solemps
  add column if not exists plano_contas text,
  add column if not exists celula_credito text,
  add column if not exists itens jsonb not null default '[]'::jsonb;

create unique index if not exists empenhos_uma_ne_por_solemp on public.empenhos (solemp_id) where solemp_id is not null;

create function public.fn_empenho_exige_solemp() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.solemp_id is null and new.data >= date '2026-01-01' then
    raise exception 'Todo empenho a partir de 2026 precisa estar ligado à sua SOLEMP.';
  end if;
  return new;
end $$;
create trigger empenhos_exige_solemp before insert on public.empenhos
  for each row execute function public.fn_empenho_exige_solemp();

create function public.fn_solemp_empenhada() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.solemp_id is not null then
    update public.solemps set situacao = 'empenhada' where id = new.solemp_id and situacao <> 'empenhada';
  end if;
  return null;
end $$;
create trigger empenhos_solemp_empenhada after insert or update of solemp_id on public.empenhos
  for each row execute function public.fn_solemp_empenhada();

revoke execute on function public.fn_empenho_exige_solemp(), public.fn_solemp_empenhada() from public, anon, authenticated;
