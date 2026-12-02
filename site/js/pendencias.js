// Pendências mostradas no painel.
const dias = (de, ate) => Math.round((Date.parse(ate) - Date.parse(de)) / 86400000);

export function entregasAtrasadas(linhas, hoje) {
  return linhas
    .filter((l) => ['aguardando', 'parcial'].includes(l.situacao))
    .map((l) => ({ ...l, previsao: l.previsao_entrega || l.ovs?.previsao_entrega || null }))
    .filter((l) => l.previsao && l.previsao < hoje)
    .map((l) => ({ ...l, dias: dias(l.previsao, hoje) }))
    .sort((a, b) => b.dias - a.dias);
}

export function notasParadas(notas, hoje, limite = 10) {
  return notas.filter((n) => !n.cp_id && dias(n.emissao, hoje) > limite);
}
