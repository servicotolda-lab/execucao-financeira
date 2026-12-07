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

const ORDEM_TIPO = { material: 1, servico: 2, outros: 3, permanente: 4 };
export function rotuloTipo(natureza) {
  const t = tipoDaNatureza(natureza);
  return { material: 'Sobressalentes (30)', servico: 'Serviço (39)', permanente: 'Permanente (52)' }[t] || `Natureza ${natureza}`;
}

// Um cartão por empresa e tipo de empenho (ex.: Helibras Serviço 39, Helibras Sobressalentes 30).
// Permanente (52) só aparece quando ainda tem saldo.
export function saldosPorEmpresaTipo(empenhos, fornecedores) {
  const nome = Object.fromEntries(fornecedores.map((f) => [f.id, f.nome_curto]));
  const grupos = new Map();
  for (const e of empenhos) {
    const tipo = tipoDaNatureza(e.natureza);
    const chave = `${e.fornecedor_id}|${tipo === 'outros' ? e.natureza : tipo}`;
    if (!grupos.has(chave)) grupos.set(chave, { fornecedor_id: e.fornecedor_id, empresa: nome[e.fornecedor_id] || 'Sem fornecedor', tipo, natureza: e.natureza, rotulo: rotuloTipo(e.natureza), ...vazio() });
    somar(grupos.get(chave), e);
  }
  return [...grupos.values()]
    .filter((g) => g.tipo !== 'permanente' || g.saldo_real > 0)
    .sort((a, b) => a.empresa.localeCompare(b.empresa) || ORDEM_TIPO[a.tipo] - ORDEM_TIPO[b.tipo] || String(a.natureza).localeCompare(String(b.natureza)));
}

// Chegou = valor das notas pelo mês de emissão. Pago = notas que já estão em CP enviada ou paga, pelo mês da CP.
export function chegouEPagoPorMes(notas, cps, ano) {
  const r = { chegou: Array(12).fill(0), pago: Array(12).fill(0) };
  const cp = Object.fromEntries(cps.map((c) => [c.id, c]));
  for (const n of notas) {
    if (n.emissao && n.emissao.startsWith(String(ano))) { const m = Number(n.emissao.slice(5, 7)) - 1; r.chegou[m] = arred(r.chegou[m] + Number(n.valor || 0)); }
    const c = cp[n.cp_id];
    if (c && ['enviada', 'paga'].includes(c.situacao) && c.data && c.data.startsWith(String(ano))) { const m = Number(c.data.slice(5, 7)) - 1; r.pago[m] = arred(r.pago[m] + Number(n.valor || 0)); }
  }
  return r;
}

// Lista de empenhos: por empresa; dentro dela por ano (mais novo primeiro) e tipo (30, 39, outros, 52).
export function agruparEmpenhos(empenhos, nomePorId) {
  const empresas = new Map();
  for (const e of empenhos) {
    const empresa = nomePorId[e.fornecedor_id] || 'Sem fornecedor';
    if (!empresas.has(empresa)) empresas.set(empresa, { empresa, soma: vazio(), grupos: new Map() });
    const emp = empresas.get(empresa);
    const ano = e.numero ? String(e.numero).slice(0, 4) : 'Sem número', tipo = tipoDaNatureza(e.natureza);
    const chave = `${ano}|${tipo === 'outros' ? e.natureza : tipo}`;
    if (!emp.grupos.has(chave)) emp.grupos.set(chave, { ano, tipo, rotulo: rotuloTipo(e.natureza), empenhos: [], soma: vazio() });
    const g = emp.grupos.get(chave);
    g.empenhos.push(e); somar(g.soma, e); somar(emp.soma, e);
  }
  return [...empresas.values()].sort((a, b) => a.empresa.localeCompare(b.empresa)).map((emp) => ({ ...emp,
    grupos: [...emp.grupos.values()].sort((a, b) => b.ano.localeCompare(a.ano) || ORDEM_TIPO[a.tipo] - ORDEM_TIPO[b.tipo]) }));
}
