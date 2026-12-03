-- 020 — Marcação do passo a passo de cada SOLEMP, nota fiscal e CP
alter table public.solemps add column passos jsonb not null default '{}';
alter table public.notas_fiscais add column passos jsonb not null default '{}';
alter table public.cps add column passos jsonb not null default '{}';
