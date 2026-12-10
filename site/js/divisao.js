// Divisão de um item de OV entre duas NEs (quando o saldo de uma não cobre o item).
const r2 = (v) => Math.round(v * 100) / 100;

// Quanto deste item está reservado hoje na NE informada (mesma conta da visão v_ov_linha_reserva).
export function reservaDoItemNaNE(l, empenhoId) {
  if (!empenhoId || !['aguardando', 'parcial'].includes(l.situacao) || !(l.total_brl > 0) || !(l.quantidade > 0)) return 0;
  const reservado = Math.max(r2(l.total_brl * (1 - (Number(l.qtd_entregue) || 0) / l.quantidade)), 0);
  const fracao = l.empenho_complemento_id ? Math.min(Number(l.valor_no_principal) || 0, l.total_brl) / l.total_brl : 1;
  const principal = l.empenho_complemento_id ? r2(reservado * fracao) : reservado;
  if (empenhoId === l.empenho_reservado_id) return principal;
  if (empenhoId === l.empenho_complemento_id) return r2(reservado - principal);
  return 0;
}

// Quanto do item cabe na NE (pelo saldo futuro dela) e quanto sobra para a 2ª NE.
export function sugerirDivisao(l, empenhoId, saldoFuturo) {
  if (!(l.total_brl > 0)) return null;
  const disponivel = r2((Number(saldoFuturo) || 0) + reservaDoItemNaNE(l, empenhoId));
  const cabe = r2(Math.max(0, Math.min(l.total_brl, disponivel)));
  const resto = r2(l.total_brl - cabe);
  return { cabe, resto, precisaDividir: resto > 0 };
}
