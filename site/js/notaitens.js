// Monta um item da nota fiscal: vindo de uma linha de OV (de qualquer OV) ou digitado livre.
const arred = (n) => Math.round(n * 100) / 100;

export function montarItemNota({ ovLinhaId, pn, descricao, quantidade, valorUnitario, valorTotal }, itens = []) {
  const pnLimpo = (pn || '').trim();
  const desc = (descricao || '').trim();
  if (!ovLinhaId && !pnLimpo && !desc) return { erro: 'Escolha um item de OV ou informe o PN ou a descrição.' };
  if (!(quantidade > 0)) return { erro: 'Informe a quantidade do item.' };
  let valor = valorTotal ?? null;
  if ((valor === null || valor === undefined) && valorUnitario != null) valor = arred(quantidade * valorUnitario);
  if (valor === null || valor === undefined) return { erro: 'Informe o valor unitário ou o valor total do item.' };
  const unitario = valorUnitario ?? arred((valor / quantidade) * 100) / 100;
  let item_id = null;
  let novoItem;
  if (pnLimpo) {
    const achado = itens.find((i) => i.pn.toUpperCase() === pnLimpo.toUpperCase());
    if (achado) item_id = achado.id;
    else if (!desc) return { erro: 'PN novo: informe a nomenclatura para cadastrar o item.' };
    else novoItem = { pn: pnLimpo, nomenclatura: desc };
  }
  const registro = { ov_linha_id: ovLinhaId || null, item_id, descricao: item_id || novoItem ? null : desc || null,
    quantidade, valor_unitario: unitario, valor: arred(valor) };
  return novoItem ? { registro, novoItem } : { registro };
}
