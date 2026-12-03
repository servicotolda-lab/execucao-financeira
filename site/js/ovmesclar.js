// Junta os itens lidos do PDF com os itens que a OV já tem, casando pelo Item nº.
// Ex.: a cotação vira OV e o PDF da OV traz quantidade, preço e previsão novos para os mesmos itens.

export function mesclarItens(existentes, lidos) {
  const porNumero = new Map(existentes.filter((e) => e.item_numero).map((e) => [String(e.item_numero), e]));
  const vistos = new Set();
  const atualizar = [], novos = [];
  for (const l of lidos) {
    const e = l.item_numero ? porNumero.get(String(l.item_numero)) : null;
    if (!e) { novos.push(l); continue; }
    vistos.add(String(l.item_numero));
    const campos = { quantidade: l.quantidade, preco_unit_moeda: l.preco_unit, total_moeda: l.montante ?? l.total_sem_impostos, previsao_entrega: l.previsao, ref_confirmada: l.ref_confirmada };
    const mudou = Object.entries(campos).some(([k, v]) => v !== null && v !== undefined && String(v) !== String(e[k] ?? ''));
    if (mudou) atualizar.push({ id: e.ov_linha_id, ...campos });
  }
  const semCorrespondente = [...porNumero.keys()].filter((n) => !vistos.has(n));
  return { atualizar, novos, semCorrespondente };
}
