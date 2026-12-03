// Contas do painel: totais por tipo de despesa (30, 39, 52) e por empresa.
const arred = (n) => Math.round(n * 100) / 100;

export function tipoDaNatureza(natureza) {
  const n = String(natureza || '');
  if (n.endsWith('30')) return 'material';
  if (n.endsWith('39')) return 'servico';
  if (n.endsWith('52')) return 'permanente';
  return 'outros';
}

const vazio = () => ({ empenhado: 0, pago: 0, reservado: 0, saldo_real: 0, saldo_futuro: 0, qtd: 0 });
function somar(alvo, e) {
  alvo.empenhado = arred(alvo.empenhado + Number(e.valor_atual || 0));
  for (const k of ['pago', 'reservado', 'saldo_real', 'saldo_futuro']) alvo[k] = arred(alvo[k] + Number(e[k] || 0));
  alvo.qtd += 1;
}

export function totaisPorTipo(empenhos) {
  const t = { material: vazio(), servico: vazio(), permanente: vazio(), outros: vazio(), total: vazio() };
  for (const e of empenhos) { somar(t[tipoDaNatureza(e.natureza)], e); somar(t.total, e); }
  return t;
}

export function totaisPorEmpresa(empenhos, fornecedores) {
  const nome = Object.fromEntries(fornecedores.map((f) => [f.id, f.nome_curto]));
  const porEmpresa = new Map();
  for (const e of empenhos) {
    const chave = e.fornecedor_id || 'sem';
    if (!porEmpresa.has(chave)) porEmpresa.set(chave, { fornecedor_id: e.fornecedor_id, empresa: nome[e.fornecedor_id] || 'Sem fornecedor', ...totaisPorTipo([]) });
    const linha = porEmpresa.get(chave);
    somar(linha[tipoDaNatureza(e.natureza)], e); somar(linha.total, e);
  }
  return [...porEmpresa.values()].sort((a, b) => b.total.empenhado - a.total.empenhado);
}

export function notasPorMes(notas, ano) {
  const r = { material: Array(12).fill(0), servico: Array(12).fill(0) };
  for (const n of notas) {
    if (!n.emissao || !n.emissao.startsWith(String(ano))) continue;
    const m = Number(n.emissao.slice(5, 7)) - 1;
    const tipo = n.tipo === 'servico' ? 'servico' : 'material';
    r[tipo][m] = arred(r[tipo][m] + Number(n.valor || 0));
  }
  return r;
}
