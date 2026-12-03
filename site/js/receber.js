// Busca, pelo PN que veio na nota fiscal, os itens de OV que ainda faltam chegar.
const limpar = (s) => String(s || '').toUpperCase().replace(/[\s\-./\\]/g, '');

export function pendentesDoPN(linhas, termo) {
  const t = limpar(termo);
  if (!t) return [];
  return linhas
    .filter((l) => l.qtd_falta > 0 && (limpar(l.pn).includes(t) || limpar(l.ref_confirmada).includes(t)))
    .sort((a, b) => String(a.previsao_entrega || '9999').localeCompare(String(b.previsao_entrega || '9999')));
}
