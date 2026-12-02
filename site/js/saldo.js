// Monta a explicação do saldo de um empenho, na mesma regra da visão v_empenho_saldo.
const arred = (n) => Math.round(n * 100) / 100;

export function explicarSaldo({ valor_inicial, lancamentos = [], rateios = [], reservas = [] }) {
  const linhas = [{ texto: 'Valor inicial do empenho', valor: Number(valor_inicial), grupo: 'valor' }];
  for (const l of lancamentos)
    linhas.push({ texto: `${l.tipo === 'reforco' ? 'Reforço' : 'Anulação'} — ${l.motivo}`, valor: l.tipo === 'reforco' ? Number(l.valor) : -Number(l.valor), grupo: 'valor' });
  for (const r of rateios) linhas.push({ texto: `Pago — NF ${r.nota}${r.cp ? ` (CP ${r.cp})` : ''}`, valor: -Number(r.valor), grupo: 'pago' });
  for (const r of reservas) linhas.push({ texto: `Reservado — ${r.descricao}`, valor: -Number(r.reservado), grupo: 'reservado' });
  const soma = (g) => arred(linhas.filter((l) => l.grupo === g).reduce((s, l) => s + l.valor, 0));
  const valor_atual = soma('valor');
  const pago = -soma('pago');
  const reservado = -soma('reservado');
  return {
    linhas, valor_atual, pago, reservado,
    saldo_real: arred(valor_atual - pago),
    saldo_futuro: arred(valor_atual - pago - reservado),
  };
}
