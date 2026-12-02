-- 010 — A planilha antiga não registra a data da OV.
alter table public.ovs alter column data drop not null;
