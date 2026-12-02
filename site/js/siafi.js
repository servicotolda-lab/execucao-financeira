// Lê uma linha da consulta >CONRAZAO (conta 622110000) copiada do terminal do SIAFI:
// [N] esfera PTRES fonte natureza UGR PI saldo [C]
export function lerLinhaContaCorrente(texto) {
  const m = /(?:^|\s)N?\s*(\d)\s+(\d{6})\s+(\d{10})\s+(\d{6})\s+(\d{6})\s+([A-Z0-9]{1,11})\s+([\d.]+,\d{2})/i.exec(String(texto || ''));
  if (!m) return null;
  return {
    esfera: Number(m[1]), ptres: m[2], fonte: m[3], natureza: m[4], ugr: m[5], pi: m[6].toUpperCase(),
    valor: Number(m[7].replace(/\./g, '').replace(',', '.')),
  };
}
