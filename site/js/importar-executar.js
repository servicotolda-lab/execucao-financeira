// Grava no banco o que o leitor da planilha montou. Executa em ordem e devolve um relatório.
import { sb, erroPT } from './api.js';

const MARCA = 'Importado da planilha';
async function inserir(tabela, linhas, campos = 'id') {
  if (!linhas.length) return [];
  const { data, error } = await sb.from(tabela).insert(linhas).select(campos);
  if (error) throw new Error(`${tabela}: ${erroPT(error)}`);
  return data;
}

export async function jaImportado() {
  const { count } = await sb.from('ovs').select('id', { count: 'exact', head: true }).like('obs', `${MARCA}%`);
  return (count || 0) > 0;
}

export async function executarImportacao(leitura, progresso = () => {}) {
  const avisos = [];
  const [{ data: fornecedores }, { data: empenhos }, { data: itens }] = await Promise.all([
    sb.from('fornecedores').select('id, nome_curto'), sb.from('empenhos').select('id, numero'), sb.from('itens').select('id, pn')]);
  const idFornecedor = Object.fromEntries(fornecedores.map((f) => [f.nome_curto, f.id]));
  const idEmpenho = Object.fromEntries(empenhos.map((e) => [e.numero, e.id]));
  const idItem = new Map(itens.map((i) => [i.pn.toUpperCase(), i.id]));

  progresso('Cadastrando itens (PN)…');
  const novos = new Map();
  for (const ov of leitura.ovs) for (const l of ov.linhas)
    if (l.pn && !idItem.has(l.pn.toUpperCase()) && !novos.has(l.pn.toUpperCase())) novos.set(l.pn.toUpperCase(), { pn: l.pn, nomenclatura: l.nomenclatura });
  for (const i of await inserir('itens', [...novos.values()], 'id, pn')) idItem.set(i.pn.toUpperCase(), i.id);

  progresso('Criando CPs…');
  const idCP = {};
  for (const c of leitura.cps) {
    const [r] = await inserir('cps', [{ numero: c.numero, nup: c.nup, ...(c.data ? { data: c.data } : {}), situacao: 'enviada', obs: MARCA }]);
    idCP[c.numero] = r.id;
  }

  progresso('Criando OVs e itens…');
  const idLinha = {};
  for (const [k, ov] of leitura.ovs.entries()) {
    const [o] = await inserir('ovs', [{ numero: ov.numero, fornecedor_id: idFornecedor[ov.fornecedor], data: null, moeda: ov.moeda,
      ptax: ov.moeda === 'BRL' ? null : ov.ptax, obs: `${MARCA} (aba ${ov.aba})` }]);
    const linhas = ov.linhas.map((l) => {
      if (l.empenho && !idEmpenho[l.empenho]) avisos.push(`OV ${ov.numero} (${l.nomenclatura}): empenho ${l.empenho} não cadastrado; reserva não ligada.`);
      return { ov_id: o.id, item_id: l.pn ? idItem.get(l.pn.toUpperCase()) : null, descricao: l.pn ? null : l.nomenclatura,
        quantidade: l.quantidade, preco_unit_moeda: l.preco_unit_moeda, impostos_moeda: 0, total_moeda: l.total_moeda,
        empenho_reservado_id: l.empenho ? idEmpenho[l.empenho] || null : null, situacao: l.situacao,
        previsao_entrega: l.previsao_entrega, obs: l.obs };
    });
    const criadas = await inserir('ov_linhas', linhas);
    criadas.forEach((c, j) => { idLinha[`${ov.aba}|${ov.linhas[j].linha}`] = c.id; });
    if (k % 10 === 0) progresso(`Criando OVs e itens… ${k + 1} de ${leitura.ovs.length}`);
  }

  progresso('Criando notas fiscais, itens e rateios…');
  let notasCriadas = 0;
  for (const n of leitura.notas) {
    if (!(n.valor > 0)) continue;
    let nota;
    try {
      [nota] = await inserir('notas_fiscais', [{ numero: n.numero, fornecedor_id: idFornecedor[n.fornecedor], emissao: n.emissao, valor: n.valor,
        tipo: n.tipo, cp_id: n.cp ? idCP[n.cp] || null : null, obs: MARCA }]);
    } catch (e) { avisos.push(`Nota ${n.numero}: ${e.message}`); continue; }
    notasCriadas++;
    const itensNota = n.itens.filter((i) => i.quantidade > 0 && idLinha[`${i.aba}|${i.linha}`])
      .map((i) => ({ nota_id: nota.id, ov_linha_id: idLinha[`${i.aba}|${i.linha}`], quantidade: i.quantidade, valor: i.valor }));
    await inserir('nota_linhas', itensNota).catch((e) => avisos.push(`Itens da nota ${n.numero}: ${e.message}`));
    const rateios = n.rateios.filter((r) => idEmpenho[r.empenho]).map((r) => ({ nota_id: nota.id, empenho_id: idEmpenho[r.empenho], valor: r.valor }));
    await inserir('nota_rateios', rateios).catch((e) => avisos.push(`Rateio da nota ${n.numero}: ${e.message}`));
  }
  return { itens: novos.size, cps: leitura.cps.length, ovs: leitura.ovs.length, notas: notasCriadas, avisos };
}
