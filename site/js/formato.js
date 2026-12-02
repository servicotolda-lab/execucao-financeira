// Leitura e exibição de números e datas no formato brasileiro.

const SIMBOLOS = { BRL: 'R$', USD: 'US$', EUR: '€' };

export function lerNumeroBR(texto) {
  if (texto === null || texto === undefined) return null;
  if (typeof texto === 'number') return Number.isFinite(texto) ? texto : null;
  let s = String(texto).replace(/R\$|US\$|€/g, '').replace(/\s/g, '');
  if (!s) return null;
  if (!/^-?[\d.,]+$/.test(s)) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function formatarNumero(valor, casas = 2) {
  if (valor === null || valor === undefined || valor === '') return '';
  return Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

export function formatarMoeda(valor, moeda = 'BRL') {
  if (valor === null || valor === undefined || valor === '') return '';
  const n = Number(valor);
  const texto = `${SIMBOLOS[moeda] || moeda} ${formatarNumero(Math.abs(n), 2)}`;
  return n < 0 ? `-${texto}` : texto;
}

export function lerDataBR(texto) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(texto || '').trim());
  if (!m) return null;
  const [, d, mes, a] = m;
  const data = new Date(Date.UTC(+a, +mes - 1, +d));
  if (data.getUTCFullYear() !== +a || data.getUTCMonth() !== +mes - 1 || data.getUTCDate() !== +d) return null;
  return `${a}-${mes}-${d}`;
}

export function formatarData(iso) {
  if (!iso) return '';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}
