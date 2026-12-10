// Divisão de um item de OV entre duas NEs (quando o saldo de uma não cobre o item).
const r2 = (v) => Math.round(v * 100) / 100;
const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));

// Valor do item que ainda vai sair de empenho (o que não chegou), igual à visão v_ov_linha_reserva.
function valorPendente(l) {
  if (!['aguardando', 'parcial', undefined, null].includes(l.situacao) || !(l.total_brl > 0) || !(l.quantidade > 0)) return 0;
  return Math.max(r2(l.total_brl * (1 - (Number(l.qtd_entregue) || 0) / l.quantidade)), 0);
}

// Quanto deste item está reservado hoje na NE informada.
export function reservaDoItemNaNE(l, empenhoId) {
  if (!empenhoId || !['aguardando', 'parcial'].includes(l.situacao)) return 0;
  const reservado = valorPendente(l);
  const fracao = l.empenho_complemento_id ? Math.min(Number(l.valor_no_principal) || 0, l.total_brl) / l.total_brl : 1;
  const principal = l.empenho_complemento_id ? r2(reservado * fracao) : reservado;
  if (empenhoId === l.empenho_reservado_id) return principal;
  if (empenhoId === l.empenho_complemento_id) return r2(reservado - principal);
  return 0;
}

// Saldo futuro da NE se o item (o que falta chegar) ficar todo nela.
export function saldoDepois(l, empenhoId, saldoFuturo) {
  return r2((Number(saldoFuturo) || 0) + reservaDoItemNaNE(l, empenhoId) - valorPendente(l));
}

// Quanto cabe na NE, quanto sobra para a 2ª NE e o valor a gravar na 1ª NE (na escala do total do item).
export function sugerirDivisao(l, empenhoId, saldoFuturo) {
  if (!(l.total_brl > 0)) return null;
  const pend = valorPendente(l);
  const disponivel = r2((Number(saldoFuturo) || 0) + reservaDoItemNaNE(l, empenhoId));
  const cabe = r2(Math.max(0, Math.min(pend, disponivel)));
  const resto = r2(pend - cabe);
  const valorNoPrincipal = pend > 0 ? r2((l.total_brl * cabe) / pend) : r2(l.total_brl);
  return { cabe, resto, precisaDividir: resto > 0, valorNoPrincipal };
}

// Total em R$ do item pelo que está digitado (mesma regra do banco).
export function totalBRLDoFormulario(f, moeda, ptax) {
  const informado = num(f.total_brl_informado);
  if (informado != null) return informado;
  const totalMoeda = num(f.total_moeda) ?? (num(f.quantidade) != null && num(f.preco_unit_moeda) != null ? num(f.quantidade) * num(f.preco_unit_moeda) : null);
  if (totalMoeda == null) return null;
  const taxa = moeda === 'BRL' ? 1 : num(ptax);
  return taxa == null ? null : r2(totalMoeda * taxa);
}
