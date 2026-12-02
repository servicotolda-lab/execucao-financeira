// Cálculos espelhados do banco, para mostrar o valor na tela antes de salvar.

const arred = (n) => Math.round(n * 100) / 100;

export function totalLinhaOV({ quantidade, preco_unit_moeda, impostos_moeda = 0, total_moeda = null, ptax, moeda }) {
  const taxa = moeda === 'BRL' ? 1 : Number(ptax);
  if (!taxa || !Number.isFinite(taxa)) return null;
  if (total_moeda !== null && total_moeda !== undefined && total_moeda !== '') return arred(Number(total_moeda) * taxa);
  return arred((Number(quantidade) * Number(preco_unit_moeda) + Number(impostos_moeda || 0)) * taxa);
}

export function somaRateio(rateios) {
  return arred((rateios || []).reduce((s, r) => s + Number(r.valor || 0), 0));
}

export function situacaoRateio(valorNota, rateios) {
  const soma = somaRateio(rateios);
  if (Math.abs(Number(valorNota) - soma) <= 0.01) return 'completo';
  return soma > Number(valorNota) ? 'excedido' : 'incompleto';
}
