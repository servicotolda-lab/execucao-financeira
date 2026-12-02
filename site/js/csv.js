// CSV que abre direto no Excel/Planilhas em português.
function celula(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return String(v).replace('.', ',');
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function paraCSV(linhas) {
  if (!linhas.length) return '﻿';
  const colunas = Object.keys(linhas[0]);
  const corpo = linhas.map((l) => colunas.map((c) => celula(l[c])).join(';')).join('\r\n');
  return `﻿${colunas.join(';')}\r\n${corpo}\r\n`;
}
