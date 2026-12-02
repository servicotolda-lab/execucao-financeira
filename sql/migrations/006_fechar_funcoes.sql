-- 006 — Funções internas não podem ser chamadas pela internet
revoke execute on function public.fn_usuario_ativo(), public.fn_eh_admin(),
  public.fn_auditar(), public.fn_carimbar(), public.fn_atualizar_situacao_linha(),
  public.fn_ov_linha_total(), public.fn_ov_recalcular(), public.fn_cp_conferir(),
  public.fn_preparar_tabela(text), public.fn_sugerir_origem(text, text, text),
  public.fn_total_linha(numeric, numeric, numeric, text, numeric)
  from public, anon;
revoke execute on function public.fn_auditar(), public.fn_carimbar(), public.fn_atualizar_situacao_linha(),
  public.fn_ov_linha_total(), public.fn_ov_recalcular(), public.fn_cp_conferir(), public.fn_preparar_tabela(text)
  from authenticated;
grant execute on function public.fn_usuario_ativo(), public.fn_eh_admin(), public.fn_sugerir_origem(text, text, text),
  public.fn_total_linha(numeric, numeric, numeric, text, numeric) to authenticated;
